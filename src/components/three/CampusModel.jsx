import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { modelUrl } from '../../data/models';
import { leavesOf, plantGrass, reflectSky } from './campusLook';

const { damp, smoothstep, lerp } = THREE.MathUtils;
const SCALE = 0.0128;
const FRONT = Math.PI / 2;            // turns the side with the entrance towards the visitor

/* Campus from blender/campus.py. `drive.current` runs from 0 to 1: the ground comes first, then the
   storeys settle on top of each other, trees and cars last. The whole plate turns meanwhile.
   From COMPLETE on nothing moves any more: the finished campus stays as it is. */
const COMPLETE = 0.84;                 // the same value as in StudiesIntro
export default function CampusModel({ drive, apiRef }) {
  const { scene } = useGLTF(modelUrl('campus'), false, true);
  const { invalidate, size } = useThree();
  const root = useRef();
  const now = useRef(null);

  const { model, parts } = useMemo(() => {
    const model = scene.clone(true);
    model.traverse((node) => {
      if (!node.isMesh) return;
      const { material } = node;
      const glass = material.name.startsWith('glass');
      node.receiveShadow = true;
      node.castShadow = !glass;
      material.envMapIntensity = 0.8;
      if (glass) reflectSky(material);
      if (material.name.startsWith('foliage')) leavesOf(node);
      ['map', 'normalMap', 'roughnessMap'].forEach((key) => { if (material[key]) material[key].anisotropy = 8; });
    });
    const ground = model.children.find((node) => node.userData.lawn0);
    if (ground) ground.add(plantGrass(ground, window.matchMedia('(max-width: 860px)').matches ? 5000 : 15000));
    const parts = model.children.filter((node) => node.userData.ex).map((node) => ({ node, ...node.userData, home: node.position.clone(), base: node.scale.x }));
    return { model, parts };
  }, [scene]);

  useEffect(() => {
    apiRef.current = invalidate;
    invalidate();
    return () => { apiRef.current = null; };
  }, [apiRef, invalidate, size]);

  useFrame((_, delta) => {
    const target = drive.current;
    if (now.current === null) now.current = target;
    now.current = damp(now.current, target, 7, Math.min(delta, 0.05));
    const p = now.current;
    const done = Math.min(1, p / COMPLETE);
    const built = 1 - Math.min(1, done / 0.94);

    parts.forEach(({ node, ex, win, home, base, grow }) => {
      const e = smoothstep(built, win[0], win[1]);
      if (grow) {
        const k = 1 - smoothstep(built, win[0], win[1]);
        node.scale.setScalar(base * Math.max(0.0001, k));
        node.visible = k > 0.001;
      } else {
        node.position.set(home.x + ex[0] * e, home.y + ex[1] * e, home.z + ex[2] * e);
      }
    });

    const narrow = Math.min(1, size.width / size.height / 1.45);
    const size3d = lerp(1, 0.56, smoothstep(built, 0, 1));
    root.current.scale.setScalar(SCALE * narrow * size3d);
    root.current.rotation.y = lerp(FRONT - 1.45, FRONT, smoothstep(done, 0, 1) * 0.5 + done * 0.5);
    root.current.position.x = lerp(0, 0.75, smoothstep(done, 0.1, 1)) * narrow;   // the building, not the plan, ends in the middle
    root.current.position.y = lerp(-3.3, -1.15, smoothstep(done, 0.08, 0.9)) * narrow;
    if (Math.abs(p - target) > 0.0004) invalidate();
  });

  return (
    <>
      <hemisphereLight args={['#b9d3f2', '#8d8468', 0.75]} />
      <group ref={root}><primitive object={model} /></group>
    </>
  );
}
