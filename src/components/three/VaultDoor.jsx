import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { modelUrl } from '../../data/models';

const { damp, smoothstep, lerp } = THREE.MathUtils;
const SCALE = 0.0135;
const HINGE = -121;                    // x of the hinge pins, see blender/vault_door.py
const RIBS = [-45, -95, -145];         // rings along the chamber
const Z = new THREE.Vector3(0, 0, 1);
const turn = new THREE.Quaternion();

/* Vault door from blender/vault_door.py. `drive.current` holds { build, open }:
   build 0 to 1 puts the scattered parts together, open 0 to 1 turns the wheel,
   pulls the bolts back and swings the door. */
export default function VaultDoor({ drive, apiRef, x = 0 }) {
  const { scene } = useGLTF(modelUrl('vault-door'), false, true);
  const { invalidate, size } = useThree();
  const root = useRef();
  const pivot = useRef();
  const lamp = useRef();
  const room = useRef();
  const now = useRef(null);

  const { frame, leaf, parts } = useMemo(() => {
    const model = scene.clone(true);
    const frame = new THREE.Group();
    const leaf = new THREE.Group();
    leaf.position.x = -HINGE;
    const parts = model.children.filter((node) => node.userData.ex).map((node) => ({ node, ...node.userData, home: node.position.clone(), base: node.quaternion.clone() }));
    parts.forEach(({ node, door }) => (door ? leaf : frame).add(node));
    return { frame, leaf, parts };
  }, [scene]);

  useEffect(() => {
    apiRef.current = invalidate;
    invalidate();
    return () => { apiRef.current = null; };
  }, [apiRef, invalidate, size, x]);

  useFrame((state, delta) => {
    const to = drive.current;
    const dt = Math.min(delta, 0.05);
    if (!now.current) now.current = { ...to, px: 0, py: 0 };
    const n = now.current;
    n.build = damp(n.build, to.build, 6, dt);
    // The mechanism works at an even pace, no matter how the target jumps
    n.open += Math.sign(to.open - n.open) * Math.min(Math.abs(to.open - n.open), dt / 2.6);
    n.px = damp(n.px, state.pointer.x, 4, dt);
    n.py = damp(n.py, state.pointer.y, 4, dt);

    const apart = 1 - n.build;
    const wheel = smoothstep(n.open, 0, 0.5) * Math.PI * 1.5 + apart * 2.4;
    const bolts = smoothstep(n.open, 0.22, 0.52);
    const swing = smoothstep(n.open, 0.5, 1);

    parts.forEach(({ node, ex, win, home, base, slide, spin, turn: screw }) => {
      const e = smoothstep(apart, win[0], win[1]);
      const b = slide ? bolts : 0;
      node.position.set(
        home.x + ex[0] * e + (slide ? slide[0] * b : 0),
        home.y + ex[1] * e + (slide ? slide[1] * b : 0),
        home.z + ex[2] * e + (slide ? slide[2] * b : 0),
      );
      const angle = spin ? wheel * spin : screw ? e * screw * Math.PI : 0;
      if (angle || spin || screw) node.quaternion.copy(turn.setFromAxisAngle(Z, angle)).multiply(base);
    });

    pivot.current.rotation.y = -swing * 1.75;
    room.current.visible = n.open > 0.45;
    lamp.current.intensity = swing * 9;
    const narrow = Math.min(1, size.width / size.height / (x ? 1.75 : 0.95));
    root.current.scale.setScalar(SCALE * narrow * lerp(1, 0.78, apart));
    root.current.rotation.y = lerp(0.32, 0.75, apart) - swing * 0.1 + n.px * 0.1;
    root.current.position.x = x + swing * (x ? 0.35 : 0);
    root.current.rotation.x = lerp(0.03, 0.2, apart) - n.py * 0.06;

    const moving = Math.abs(n.build - to.build) + Math.abs(n.open - to.open) + Math.abs(n.px - state.pointer.x) + Math.abs(n.py - state.pointer.y);
    if (moving > 0.001) invalidate();
  });

  return (
    <group ref={root} position-x={x}>
      <primitive object={frame} />
      <group ref={pivot} position-x={HINGE}><primitive object={leaf} /></group>
      {/* The chamber behind the door, lit as soon as it opens */}
      <group ref={room} visible={false}>
        <mesh rotation-x={Math.PI / 2} position-z={-95}>
          <cylinderGeometry args={[93, 93, 190, 96, 1, true]} />
          <meshStandardMaterial color="#8d8f95" metalness={0.55} roughness={0.42} side={THREE.BackSide} />
        </mesh>
        {RIBS.map((z) => (
          <mesh key={z} position-z={z}>
            <torusGeometry args={[91, 2.6, 14, 96]} />
            <meshStandardMaterial color="#c79a5b" metalness={0.85} roughness={0.3} />
          </mesh>
        ))}
        <mesh position-z={-189}>
          <circleGeometry args={[93, 96]} />
          <meshStandardMaterial color="#74767c" metalness={0.5} roughness={0.5} />
        </mesh>
      </group>
      <pointLight ref={lamp} position={[0, 40, -90]} color="#ffe2b8" intensity={0} distance={9} decay={1.6} />
    </group>
  );
}
