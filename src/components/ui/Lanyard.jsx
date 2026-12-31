/* eslint-disable react/no-unknown-property */
import { memo, useEffect, useRef, useState } from 'react';
import { Canvas, extend, useFrame, useThree } from '@react-three/fiber';
import { useGLTF, Text, RoundedBox, Environment, Lightformer } from '@react-three/drei';
import { BallCollider, CuboidCollider, Physics, RigidBody, useRopeJoint, useSphericalJoint } from '@react-three/rapier';
import { MeshLineGeometry, MeshLineMaterial } from 'meshline';
import * as THREE from 'three';
import setUpCanvas from '../three/setUpCanvas';
import KeepUp from '../three/KeepUp';
import WarmUp from '../three/WarmUp';
import { useSharpness } from '../three/quality';
import { modelUrl } from '../../data/models';

extend({ MeshLineGeometry, MeshLineMaterial });

const DEFAULT_FRONT = ['CAN', 'YILDIZ'];
const DEFAULT_BACK = ['ROBOTIK', '& KI'];
const GRAVITY = [0, -40, 0];
const FOV = 30;
const CLIP = 1.5;                 // the strap holds the card this far above its centre
const SLACK = 4.35;               // up to this length the strap hangs loosely, then it stretches
const layer = { position: 'fixed', inset: 0, zIndex: 3 };

/* The badge lives on a canvas over the whole window, so it can be pulled to every corner of the page.
   The canvas never blocks anything: only a grab at the card itself is caught.
   `slot` is the element the strap comes out of. The camera follows it while the page scrolls. */
function Lanyard({ slot, active = true, front = DEFAULT_FRONT, back = DEFAULT_BACK }) {
  const dpr = useSharpness();
  return (
    <Canvas
      style={{ ...layer, visibility: active ? 'visible' : 'hidden' }}
      camera={{ fov: FOV, position: [0, 0, 13] }}
      dpr={dpr}
      frameloop={active ? 'always' : 'never'}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      flat
      onCreated={setUpCanvas}
      eventSource={document.body}
      eventPrefix="client"
      aria-hidden="true"
    >
      <Follow slot={slot} />
      <KeepUp />
      <ambientLight intensity={Math.PI} />
      <Physics gravity={GRAVITY} timeStep={1 / 60}>
        <Band front={front} back={back} active={active} />
      </Physics>
      <Environment blur={0.5}>
        <Lightformer intensity={2} color="white" position={[0, -1, 5]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={3} color="white" position={[-1, -1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={3} color="white" position={[1, 1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={10} color="white" position={[-10, 0, 14]} rotation={[0, Math.PI / 2, Math.PI / 3]} scale={[100, 10, 1]} />
      </Environment>
      <WarmUp />
    </Canvas>
  );
}

export default memo(Lanyard);

/* World zero is the slot. One unit has the same size in pixels in every window. */
function Follow({ slot }) {
  useFrame(({ camera, size }) => {
    if (!slot.current) return;
    const box = slot.current.getBoundingClientRect();
    const unit = Math.min(760, Math.max(560, size.height * 0.82)) / 7.7;
    camera.position.set(
      (size.width / 2 - box.left - box.width / 2) / unit,
      (box.top + box.height / 2 - size.height / 2) / unit,
      size.height / unit / 2 / Math.tan((FOV * Math.PI) / 360)
    );
    camera.updateMatrixWorld();
  }, -1);
  return null;
}

/* Plain black woven strap: a fine twill and a seam on both edges, nothing printed on it. */
function strapTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d');
  c.fillStyle = '#17181a';
  c.fillRect(0, 0, 64, 64);
  c.strokeStyle = '#202124';
  c.lineWidth = 2.5;
  for (let x = -64; x < 128; x += 8) { c.beginPath(); c.moveTo(x, 64); c.lineTo(x + 64, 0); c.stroke(); }
  c.fillStyle = '#2b2c30';
  c.fillRect(0, 0, 64, 3);
  c.fillRect(0, 61, 64, 3);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 16;
  return texture;
}

const segment = { type: 'dynamic', canSleep: true, colliders: false, angularDamping: 4, linearDamping: 4 };
const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const ray = new THREE.Raycaster();
const vec = new THREE.Vector3();
const goal = new THREE.Vector3();
const clip = new THREE.Vector3();
const point = new THREE.Vector3();
const ndc = new THREE.Vector2();

// While the card is held, nothing below it reacts: no text selection, no focus, no click
const block = (event) => { event.preventDefault(); event.stopPropagation(); };
const shield = (on) => ['mousedown', 'click', 'selectstart'].forEach((type) => window[on ? 'addEventListener' : 'removeEventListener'](type, block, true));

function Band({ maxSpeed = 50, active, front, back }) {
  const band = useRef();
  const fixed = useRef();
  const j1 = useRef();
  const j2 = useRef();
  const j3 = useRef();
  const card = useRef();
  const hook = useRef();
  const grab = useRef(null);      // { x, y, dx, dy } while the card is held, `back` on its way home
  const { nodes, materials } = useGLTF(modelUrl('card'), false, true);
  const { size } = useThree();
  const [texture] = useState(strapTexture);
  useEffect(() => () => texture.dispose(), [texture]);
  const [curve] = useState(() => new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]));
  const smooth = useRef(null);
  const [held, setHeld] = useState(false);
  const [hovered, hover] = useState(false);

  useRopeJoint(fixed, j1, [[0, 0, 0], [0, 0, 0], 1.5]);
  useRopeJoint(j1, j2, [[0, 0, 0], [0, 0, 0], 1.5]);
  useRopeJoint(j2, j3, [[0, 0, 0], [0, 0, 0], 1.5]);
  useSphericalJoint(j3, card, [[0, 0, 0], [0, CLIP, 0]]);

  useEffect(() => {
    if (!hovered || document.body.classList.contains('has-global-cursor')) return undefined;
    document.body.style.cursor = held ? 'grabbing' : 'grab';
    return () => { document.body.style.cursor = ''; };
  }, [hovered, held]);

  useEffect(() => {
    if (!held) return undefined;
    const move = (event) => { if (!grab.current.back) { grab.current.x = event.clientX; grab.current.y = event.clientY; } };
    const drop = () => {
      if (grab.current) grab.current.back = true;
      setTimeout(() => shield(false), 0);
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', drop);
    window.addEventListener('pointercancel', drop);
    return () => {
      shield(false);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', drop);
      window.removeEventListener('pointercancel', drop);
    };
  }, [held]);

  const onGrab = (event) => {
    if (!active || event.nativeEvent.button !== 0 || event.nativeEvent.target.closest('[data-over], dialog')) return;
    event.stopPropagation();
    shield(true);                   // right now: mousedown follows before React renders again
    ray.setFromCamera(event.pointer, event.camera);
    ray.ray.intersectPlane(plane, vec);
    const at = card.current.translation();
    grab.current = { x: event.clientX, y: event.clientY, dx: vec.x - at.x, dy: vec.y - at.y, back: false };
    setHeld(true);
  };

  useFrame(({ camera }, delta) => {
    if (!fixed.current || !card.current || !hook.current) return;
    const dt = Math.min(delta, 0.05);
    const hold = grab.current;
    if (held && hold) {
      [card, j1, j2, j3].forEach((body) => body.current.wakeUp());
      const at = card.current.translation();
      if (hold.back) {
        // Let go far away: the strap pulls the card in like a badge reel, then it swings freely
        goal.set(0, -CLIP, 0);
        const reach = Math.hypot(at.x, at.y + CLIP);
        if (reach < SLACK) {
          const pull = Math.min(14, (hold.speed || 0) * 0.7);
          const [nx, ny] = [-at.x / Math.max(reach, 0.01), -(at.y + CLIP) / Math.max(reach, 0.01)];
          grab.current = null;
          setHeld(false);
          requestAnimationFrame(() => card.current?.setLinvel({ x: nx * pull, y: ny * pull, z: 0 }, true));
        } else {
          hold.speed = Math.min(60, (hold.speed || 0) + 140 * dt);
          const share = Math.min(1, (hold.speed * dt) / reach);
          card.current.setNextKinematicTranslation({ x: at.x + (goal.x - at.x) * share, y: at.y + (goal.y - at.y) * share, z: at.z * (1 - share) });
        }
      } else {
        ndc.set((hold.x / size.width) * 2 - 1, 1 - (hold.y / size.height) * 2);
        ray.setFromCamera(ndc, camera);
        if (ray.ray.intersectPlane(plane, vec)) card.current.setNextKinematicTranslation({ x: vec.x - hold.dx, y: vec.y - hold.dy, z: 0 });
      }
    }

    // The end of the strap is the hook of the card as it is drawn in this very frame
    hook.current.updateWorldMatrix(true, false);
    clip.setFromMatrixPosition(hook.current.matrixWorld);
    const length = clip.length();
    const tight = THREE.MathUtils.smoothstep(length, SLACK - 0.6, SLACK + 0.2);
    if (held && length > SLACK) {
      [j1, j2, j3].forEach((body, i) => {
        body.current.setTranslation(point.copy(clip).multiplyScalar([1 / 3, 2 / 3, 1][i]), true);
        body.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
      });
    }
    if (!smooth.current) smooth.current = [j1, j2].map((body) => new THREE.Vector3().copy(body.current.translation()));
    [j1, j2].forEach((body, i) => {
      const at = smooth.current[i];
      const gap = Math.max(0.1, Math.min(1, at.distanceTo(body.current.translation())));
      at.lerp(body.current.translation(), Math.min(1, dt * gap * maxSpeed));
      curve.points[2 - i].copy(at).lerp(point.copy(clip).multiplyScalar((i + 1) / 3), tight);
    });
    curve.points[0].copy(clip);
    curve.points[3].set(0, 0, 0);
    band.current.geometry.setPoints(curve.getPoints(96));
    if (!held) {
      const spin = card.current.angvel();
      card.current.setAngvel({ x: spin.x, y: spin.y - card.current.rotation().y * 0.25, z: spin.z }, false);
    }
  });

  curve.curveType = 'chordal';
  if (materials.base?.map) {
    materials.base.map.anisotropy = 16;
    materials.base.map.minFilter = THREE.LinearMipmapLinearFilter;
    materials.base.map.magFilter = THREE.LinearFilter;
  }

  return (
    <>
      <group>
        <RigidBody ref={fixed} {...segment} type="fixed" />
        <RigidBody position={[0.5, 0, 0]} ref={j1} {...segment}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[1, 0, 0]} ref={j2} {...segment}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[1.5, 0, 0]} ref={j3} {...segment}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[2, 0, 0]} ref={card} {...segment} type={held ? 'kinematicPosition' : 'dynamic'}>
          <CuboidCollider args={[0.8, 1.125, 0.01]} />
          <group ref={hook} position={[0, CLIP, 0]} />
          <group
            scale={2.25}
            position={[0, -1.2, -0.05]}
            rotation={[0, 0, 0]}
            onPointerOver={() => hover(true)}
            onPointerOut={() => hover(false)}
            onPointerDown={onGrab}
          >
            <mesh geometry={nodes.card.geometry}>
              <meshPhysicalMaterial
                color="#0a0a0a"
                clearcoat={1}
                clearcoatRoughness={0.15}
                roughness={0.4}
                metalness={0.5}
              />
            </mesh>
            {/* White card insert - front side */}
            <RoundedBox args={[0.68, 0.85, 0.005]} radius={0.03} smoothness={4} position={[0, 0.48, 0.005]}>
              <meshStandardMaterial color="#ffffff" roughness={0.9} metalness={0} side={THREE.DoubleSide} />
            </RoundedBox>
            <Text
              position={[0, 0.53, 0.012]}
              fontSize={0.07}
              font="/PressStart2P.ttf"
              letterSpacing={0.05}
              color="#0a0a0a"
              anchorX="center"
              anchorY="middle"
            >
              {front[0]}
            </Text>
            <Text
              position={[0, 0.41, 0.012]}
              fontSize={0.07}
              font="/PressStart2P.ttf"
              letterSpacing={0.05}
              color="#0a0a0a"
              anchorX="center"
              anchorY="middle"
            >
              {front[1]}
            </Text>
            {/* White card insert */}
            <RoundedBox args={[0.68, 0.85, 0.005]} radius={0.03} smoothness={4} position={[0, 0.48, -0.005]}>
              <meshStandardMaterial color="#ffffff" roughness={0.9} metalness={0} side={THREE.DoubleSide} />
            </RoundedBox>
            <Text
              position={[0, 0.52, -0.012]}
              fontSize={0.05}
              font="/PressStart2P.ttf"
              letterSpacing={0.05}
              color="#0a0a0a"
              anchorX="center"
              anchorY="middle"
              rotation={[0, Math.PI, 0]}
            >
              {back[0]}
            </Text>
            <Text
              position={[0, 0.42, -0.012]}
              fontSize={0.05}
              font="/PressStart2P.ttf"
              letterSpacing={0.05}
              color="#0a0a0a"
              anchorX="center"
              anchorY="middle"
              rotation={[0, Math.PI, 0]}
            >
              {back[1]}
            </Text>
            <mesh geometry={nodes.clip.geometry} material={materials.metal} material-roughness={0.3} />
            <mesh geometry={nodes.clamp.geometry} material={materials.metal} />
          </group>
        </RigidBody>
      </group>
      <mesh ref={band} frustumCulled={false}>
        <meshLineGeometry />
        <meshLineMaterial
          color="white"
          depthTest={false}
          resolution={[size.width, size.height]}
          useMap
          map={texture}
          repeat={[-24, 1]}
          lineWidth={0.5}
        />
      </mesh>
    </>
  );
}
