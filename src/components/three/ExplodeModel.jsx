import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { hatchTexture } from './hatch';

/* Shows a model built in Blender (see /blender) that can be cut open and pulled apart.
   Every part brings its own data: `ex` offset, `win` time window, `grp` group, `spin`, `front`.

   `drive.current` holds the targets { cut, explode, spin, yaw, x }. The parent changes them
   without re-rendering and calls the invalidate function handed out through `apiRef`. */
const { damp, smoothstep } = THREE.MathUtils;
const AXES = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0) };
/* Black parts need a lighter tone on the dark page, otherwise they vanish. */
const ON_DARK = { plate: '#6a6d73', black: '#3f4247', rubber: '#3a3b3d', screw: '#6a6d73', seal: '#4a4b4e', socket: '#2a2b2d' };
const turn = new THREE.Quaternion();
const point = new THREE.Vector3();

/* Loads and unpacks a model before it is shown. */
ExplodeModel.preload = (url) => useGLTF.preload(url, false, true);

export default function ExplodeModel({ url, drive, focus = null, dark = true, fit = [0.02, 0.013], centre = [0, 0], aspect = [0.85, 0.85], apiRef, labels, labelRefs }) {
  const { scene } = useGLTF(url, false, true);
  const { invalidate, size, camera } = useThree();
  const root = useRef();
  const now = useRef({ cut: 0, explode: 0, angle: 0, speed: 0, yaw: null, x: null });

  const { model, parts, materials } = useMemo(() => {
    const model = scene.clone(true);
    const cache = new Map();
    const parts = model.children.filter((node) => node.userData.ex).map((node) => {
      const { ex, win, grp, spin = 0, axis = 'y', front } = node.userData;
      node.traverse((mesh) => {
        if (!mesh.isMesh) return;
        const key = `${mesh.material.name}|${grp}|${front ? 1 : 0}`;
        if (!cache.has(key)) {
          const hatch = mesh.material.name === 'hatch';
          const material = hatch ? new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }) : mesh.material.clone();
          material.transparent = true;
          cache.set(key, { material, grp, front: Boolean(front), hatch, base: material.color.clone(), name: mesh.material.name });
        }
        mesh.material = cache.get(key).material;
      });
      return { node, ex, win, spin, axis: AXES[axis], front: Boolean(front), home: node.position.clone(), base: node.quaternion.clone() };
    });
    return { model, parts, materials: [...cache.values()] };
  }, [scene]);

  useEffect(() => () => materials.forEach(({ material }) => material.dispose()), [materials]);

  // Before the first frame, or the cut faces flash white
  useLayoutEffect(() => {
    const texture = hatchTexture(dark ? '#37332e' : '#ece7df', dark ? '#d2b48c' : '#7a5c3b');
    materials.filter((m) => m.hatch).forEach(({ material }) => { material.map = texture; material.needsUpdate = true; });
    materials.filter((m) => m.name in ON_DARK).forEach(({ material, base, name }) => {
      if (dark) material.color.set(ON_DARK[name]);
      else material.color.copy(base);
    });
    invalidate();
    return () => texture.dispose();
  }, [materials, dark, invalidate]);

  useEffect(() => {
    if (apiRef) apiRef.current = invalidate;
    invalidate();
  }, [apiRef, invalidate, focus, size]);

  /* `at` picks a spot inside the bounding box of the part, from -1 to 1 on each axis. */
  const labelled = useMemo(() => (labels || []).map(({ node: name, side, small = side, at = [0, 0, 0] }) => {
    const node = parts.find((part) => part.node.name === name)?.node;
    if (!node) return null;
    node.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(node);
    const spot = box.getCenter(new THREE.Vector3()).add(box.getSize(new THREE.Vector3()).multiplyScalar(0.5).multiply(new THREE.Vector3(...at)));
    return { node, side: small, spot: node.worldToLocal(spot) };
  }), [labels, parts]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const to = drive.current;
    const n = now.current;
    const yaw = to.yaw ?? 0;
    const x = to.x ?? 0;
    if (n.yaw === null) { n.yaw = yaw; n.x = x; }
    n.cut = damp(n.cut, to.cut, 8, dt);
    n.explode = damp(n.explode, to.explode, 8, dt);
    n.yaw = damp(n.yaw, yaw, 8, dt);
    n.x = damp(n.x, x, 8, dt);
    n.speed = damp(n.speed, to.spin, 4, dt);
    n.angle += n.speed * dt;

    const k = smoothstep(n.explode, 0, 1);
    const narrow = Math.min(1, size.width / size.height / THREE.MathUtils.lerp(aspect[0], aspect[1], k));
    const scale = THREE.MathUtils.lerp(fit[0], fit[1], k) * narrow;
    root.current.scale.setScalar(scale);
    root.current.rotation.y = n.yaw;
    root.current.position.set(n.x, -THREE.MathUtils.lerp(centre[0], centre[1], k) * scale, 0);

    const shell = 1 - smoothstep(n.cut, 0.1, 0.95);
    parts.forEach((part) => {
      const e = smoothstep(n.explode, part.win[0], part.win[1]);
      part.node.position.set(part.home.x + part.ex[0] * e, part.home.y + part.ex[1] * e, part.home.z + part.ex[2] * e + (part.front ? 110 * n.cut : 0));
      if (part.front) part.node.visible = shell > 0.02;
      if (part.spin) part.node.quaternion.copy(turn.setFromAxisAngle(part.axis, n.angle * part.spin)).multiply(part.base);
    });

    let settling = false;
    materials.forEach(({ material, grp, front }) => {
      const target = (focus && !focus.includes(grp) ? 0.1 : 1) * (front ? shell : 1);
      material.opacity = damp(material.opacity, target, 11, dt);
      material.depthWrite = material.opacity > 0.55;
      if (Math.abs(material.opacity - target) > 0.004) settling = true;
    });

    if (labelRefs?.current) {
      const visible = smoothstep(n.explode, 0.82, 1);
      labelled.forEach((label, i) => {
        const el = labelRefs.current[i];
        if (!el || !label) return;
        el.style.opacity = visible;
        if (visible < 0.01) return;
        label.node.localToWorld(point.copy(label.spot)).project(camera);
        const left = ((point.x + 1) / 2) * size.width;
        // Small screens: flip a label that would leave the stage
        const room = el.firstElementChild.offsetWidth + 34;
        if (size.width < 861) el.dataset.side = label.side === 'right' ? (left + room > size.width ? 'left' : 'right') : (left - room < 0 ? 'right' : 'left');
        el.style.transform = `translate3d(${left}px, ${((1 - point.y) / 2) * size.height}px, 0)`;
      });
    }

    const moving = Math.abs(n.cut - to.cut) + Math.abs(n.explode - to.explode) + Math.abs(n.yaw - yaw) + Math.abs(n.x - x);
    if (settling || n.speed > 0.01 || moving > 0.0015) invalidate();
  });

  return <group ref={root}><primitive object={model} /></group>;
}
