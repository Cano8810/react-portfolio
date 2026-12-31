import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import MetalWall from './MetalWall';
import setUpCanvas from './setUpCanvas';
import KeepUp from './KeepUp';
import { useSharpness } from './quality';

/* One canvas for two things: the metal parts that fold together into the anthracite wall (MetalWall),
   and the ring of project pictures in front of it. One unit is one CSS pixel at depth 0.
   The ring writes its colours directly as sRGB, so it matches the page colour exactly. */
const { clamp, damp, smoothstep } = THREE.MathUtils;
const DEPTH = 1500;
const SLOTS = 10;                         // cards on the ring, every project appears twice
const ANGLE = (Math.PI * 2) / SLOTS;
export const RATIO = 0.82;                // width of a card by its height

const FLOOR = 0.585;                      // floor below the middle of the cards, by their height

/** Size of the front card for a stage of the given size, shared with the link above it. */
export const cardSize = (width, height) => {
  const h = Math.min(height * (width > 860 ? 0.53 : 0.42), (width * 0.7) / RATIO);
  return [h * RATIO, h];
};

const CARD_VERTEX = /* glsl */ `
  uniform vec2 uSize;
  uniform float uRadius;
  uniform float uSpeed;
  varying vec2 vUv2;
  varying float vTurn;
  void main() {
    vUv2 = uv;
    vec2 p = position.xy * uSize;
    float y = uv.y - 0.5;
    p.x -= uSpeed * (1.0 - 4.0 * y * y) * uSize.x * 0.16;             // the middle leads, the edges follow
    float a = p.x / uRadius;
    vec3 q = vec3(sin(a) * uRadius, p.y, (cos(a) - 1.0) * uRadius);
    q.z += abs(uSpeed) * cos(y * 3.14159) * uSize.x * 0.12;
    vec4 view = modelViewMatrix * vec4(q, 1.0);
    vTurn = normalize(normalMatrix * vec3(sin(a), 0.0, cos(a))).z;
    gl_Position = projectionMatrix * view;
  }
`;

const CARD_FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uSize;
  uniform vec2 uFit;
  uniform float uPaper;
  uniform float uFade;
  uniform float uZoom;
  varying vec2 vUv2;
  varying float vTurn;
  const vec3 WALL = vec3(28.0, 29.0, 32.0) / 255.0;
  void main() {
    vec2 p = abs((vUv2 - 0.5) * uSize) - uSize * 0.5 + 16.0;
    float d = length(max(p, 0.0)) + min(max(p.x, p.y), 0.0) - 16.0;
    float alpha = 1.0 - smoothstep(-0.8, 0.8, d);
    if (alpha < 0.02) discard;
    vec2 uv = (vUv2 - 0.5) * uFit / uZoom + 0.5;
    vec3 col = texture2D(uMap, uv).rgb;
    if (uPaper > 0.5) {
      vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
      col = mix(vec3(0.985, 0.985, 0.98), col, inside.x * inside.y);
    }
    float lit = gl_FrontFacing ? mix(0.3, 1.0, smoothstep(0.1, 0.96, vTurn)) : 0.16;
    gl_FragColor = vec4(mix(WALL, col, lit), alpha * uFade);
  }
`;

/* Soft shadows of the cards on an invisible floor below the ring. Calculated, not rendered: every card is
   an arc [angle, radius, strength, height above the floor], the further away the softer. */
const FLOOR_VERTEX = /* glsl */ `
  uniform float uReach;
  varying vec2 vFloor;
  void main() {
    vFloor = position.xz * uReach;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FLOOR_FRAGMENT = /* glsl */ `
  uniform vec4 uCards[${SLOTS}];
  uniform float uWidth;
  varying vec2 vFloor;
  void main() {
    float light = 1.0;
    float far = length(vFloor);
    float angle = atan(vFloor.x, vFloor.y);
    for (int i = 0; i < ${SLOTS}; i++) {
      vec4 card = uCards[i];
      float turn = angle - card.x;
      turn -= 6.28318 * floor(turn / 6.28318 + 0.5);
      float soft = uWidth * (0.13 + card.w);
      float along = 1.0 - smoothstep(uWidth * 0.5 - soft * 1.5, uWidth * 0.5 + soft * 0.7, abs(turn) * card.y);
      float across = (far - card.y) / (soft * 1.25);
      float core = (far - card.y) / (soft * 0.42);
      light *= 1.0 - along * card.z * (0.5 * exp(-across * across) + 0.24 * exp(-core * core));
    }
    // A little noise, or the dark gradient shows steps
    float noise = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    gl_FragColor = vec4(vec3(0.012, 0.013, 0.018), clamp((1.0 - light) * 0.95 + noise / 90.0 * step(light, 0.995), 0.0, 1.0));
  }
`;

function Ring({ drive, items }) {
  const { size } = useThree();
  const root = useRef();
  const meshes = useRef([]);
  const floor = useRef();
  const textures = useTexture(items.map((item) => `/cases/${item.cover}.webp`));
  const [w, h] = cardSize(size.width, size.height);
  const radius = w * 1.84;
  const now = useRef({ pos: null, speed: 0, px: 0, py: 0, zoom: 1 });

  const { geometry, materials, shadow, ground } = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(1, 1, 28, 12);
    const materials = Array.from({ length: SLOTS }, (_, i) => {
      const item = items[i % items.length];
      const map = textures[i % items.length];
      map.anisotropy = 8;
      const image = map.image.width / map.image.height;
      // Photos fill the card, documents stay complete on white paper
      const fit = item.light
        ? new THREE.Vector2(Math.max(1, RATIO / image), Math.max(1, image / RATIO)).multiplyScalar(1.12)
        : new THREE.Vector2(Math.min(1, RATIO / image), Math.min(1, image / RATIO));
      return new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX,
        fragmentShader: CARD_FRAGMENT,
        uniforms: {
          uMap: { value: map }, uSize: { value: new THREE.Vector2() }, uRadius: { value: 1 }, uSpeed: { value: 0 },
          uFit: { value: fit }, uPaper: { value: item.light ? 1 : 0 }, uFade: { value: 0 }, uZoom: { value: 1 },
        },
        side: THREE.DoubleSide,
        transparent: true,
        toneMapped: false,
      });
    });
    const shadow = new THREE.ShaderMaterial({
      vertexShader: FLOOR_VERTEX,
      fragmentShader: FLOOR_FRAGMENT,
      uniforms: { uCards: { value: Array.from({ length: SLOTS }, () => new THREE.Vector4()) }, uWidth: { value: 1 }, uReach: { value: 1 } },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
    });
    return { geometry, materials, shadow, ground: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2) };
  }, [items, textures]);
  useEffect(() => () => { [geometry, ground, shadow, ...materials].forEach((one) => one.dispose()); }, [geometry, ground, shadow, materials]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const { pos, enter, hover } = drive.current;
    const n = now.current;
    if (n.pos === null) n.pos = pos;
    root.current.visible = enter > 0;
    const before = n.pos;
    n.pos = damp(n.pos, pos, 9, dt);
    if (enter <= 0) return;
    n.speed = damp(n.speed, clamp((n.pos - before) / Math.max(dt, 0.001) / 3.2, -1, 1), 7, dt);
    n.px = damp(n.px, state.pointer.x, 3, dt);
    n.py = damp(n.py, state.pointer.y, 3, dt);
    n.zoom = damp(n.zoom, hover ? 1.05 : 1, 7, dt);
    const time = state.clock.elapsedTime;
    const sway = Math.sin(time * 0.55) * 0.045;                  // the ring never stands completely still

    // Tilted around its front card, so that one always stays where the link lies
    const tilt = 0.1 - n.py * 0.05;
    const reach = (radius + w) * 2;
    floor.current.scale.set(reach, 1, reach);
    floor.current.position.y = -h * FLOOR;
    shadow.uniforms.uWidth.value = w;
    shadow.uniforms.uReach.value = reach;
    root.current.position.set(0, size.height * (size.width > 860 ? 0.035 : 0.13) + Math.sin(tilt) * radius, -Math.cos(tilt) * radius);
    root.current.rotation.set(tilt, n.px * 0.07 + sway, 0);
    meshes.current.forEach((mesh, i) => {
      const slot = ((i - n.pos) % SLOTS + SLOTS * 1.5) % SLOTS - SLOTS / 2;
      const own = smoothstep(enter, Math.abs(slot) * 0.09, 0.5 + Math.abs(slot) * 0.09);
      const a = slot * ANGLE * own;
      const r = radius * (0.35 + 0.65 * own);
      mesh.position.set(Math.sin(a) * r, Math.sin(time * 0.8 + i * 1.9) * 5 + (1 - own) * -size.height * 0.3, Math.cos(a) * r);
      const lift = mesh.position.y / h;
      shadow.uniforms.uCards.value[i].set(a, r, own * own * own * (Math.abs(slot) < 0.5 ? 1 : 0.86), Math.max(0, lift) * 0.8);
      mesh.rotation.y = a + (1 - own) * Math.PI;
      mesh.scale.setScalar(Math.max(0.001, own));
      mesh.renderOrder = Math.round(Math.cos(a) * 100);
      const u = mesh.material.uniforms;
      u.uSize.value.set(w, h);
      u.uRadius.value = radius;
      u.uSpeed.value = n.speed;
      u.uFade.value = own;
      u.uZoom.value = Math.abs(slot) < 0.5 ? n.zoom : 1;
    });
  });

  return (
    <group ref={root}>
      <mesh ref={floor} geometry={ground} material={shadow} renderOrder={-1000} frustumCulled={false} />
      {materials.map((material, i) => <mesh key={i} ref={(el) => { meshes.current[i] = el; }} geometry={geometry} material={material} frustumCulled={false} />)}
    </group>
  );
}

function Lens() {
  const { camera, size } = useThree();
  useEffect(() => {
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(size.height / 2 / DEPTH));
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

/* `drive.current` holds { build, enter, pos, hover } and changes without rendering React. */
export default function WorkStage({ drive, items, active, source }) {
  const dpr = useSharpness();
  return (
    <Canvas
      style={{ position: 'absolute', inset: 0 }}
      flat
      shadows
      dpr={dpr}
      frameloop={active ? 'always' : 'never'}
      camera={{ position: [0, 0, DEPTH], near: 200, far: 6000 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      eventSource={source}
      eventPrefix="client"
      onCreated={setUpCanvas}
      aria-hidden="true"
    >
      <Lens />
      <KeepUp />
      <MetalWall drive={drive} />
      <Ring drive={drive} items={items} />
    </Canvas>
  );
}
