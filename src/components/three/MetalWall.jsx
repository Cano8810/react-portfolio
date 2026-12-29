import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { createParts, grainTexture } from './metalParts';

/* The machine turns into the anthracite wall of the projects: hundreds of metal parts leave it, travel on
   straight rails, fold over and lock into place. Real metal of three.js (reflections of a studio, shadows),
   only the way of the parts is calculated in the vertex shader. One unit is one CSS pixel at depth 0. */
const { smoothstep } = THREE.MathUtils;

/* Splits the screen again and again until about `count` rectangles are left. */
const partition = (width, height, count) => {
  const random = (() => { let a = 7; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
  const rects = [[-width / 2, -height / 2, width, height]];
  while (rects.length < count) {
    let pick = 0;
    for (let k = 0; k < 5; k += 1) {
      const other = Math.floor(random() * rects.length);
      if (rects[other][2] * rects[other][3] > rects[pick][2] * rects[pick][3]) pick = other;
    }
    const [x, y, w, h] = rects[pick];
    const cut = [0.5, 0.38, 0.62, 0.3][Math.floor(random() * 4)];
    if (w > h * (0.8 + random() * 0.7)) rects.splice(pick, 1, [x, y, w * cut, h], [x + w * cut, y, w * (1 - cut), h]);
    else rects.splice(pick, 1, [x, y, w, h * cut], [x, y + h * cut, w, h * (1 - cut)]);
  }
  return { rects, random };
};

const WAY = /* glsl */ `
  uniform float uP;
  uniform vec2 uSource;
  uniform float uReach;
  attribute vec4 rect;
  attribute vec4 seed;
  attribute vec2 anchor;
  attribute vec3 info;
  float seg(float t, float a, float b) { t = clamp((t - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  struct Part { vec3 p; vec3 n; vec3 tx; vec3 ty; vec2 flat2; float lock; float t; };
  Part way(vec3 offset, vec3 n) {
    Part o;
    // Parts near the machine go first, so the change spreads out from it
    float delay = (length(rect.xy - uSource) / uReach * 0.78 + seed.x * 0.22) * 0.55;
    float t = clamp((uP - delay) / 0.45, 0.0, 1.0);
    float slideX = seg(t, 0.0, 0.34), slideY = seg(t, 0.24, 0.54);
    float flip = seg(t, 0.46, 0.84), press = seg(t, 0.84, 1.0);
    if (info.z > 0.5) {
      mat2 w = rot((1.0 - t) * 9.0 * (seed.w < 0.5 ? 1.0 : -1.0));
      offset.xy = w * offset.xy; n.xy = w * n.xy;
    }
    offset.xy *= mix(1.0, min(rect.z, rect.w), info.y);
    vec3 p = vec3(anchor * rect.zw + offset.xy, offset.z);
    o.flat2 = p.xy;
    vec3 tx = vec3(1.0, 0.0, 0.0), ty = vec3(0.0, 1.0, 0.0);
    // Folded over one edge like a flap
    float side = seed.z < 0.5 ? -0.5 : 0.5;
    mat2 r = rot(3.14159 * (1.0 - flip) * (seed.z < 0.5 ? 1.0 : -1.0));
    if (seed.y < 0.5) { float e = side * rect.z; p.x -= e; p.xz = r * p.xz; p.x += e; n.xz = r * n.xz; tx.xz = r * tx.xz; ty.xz = r * ty.xz; }
    else { float e = side * rect.w; p.y -= e; p.yz = r * p.yz; p.y += e; n.yz = r * n.yz; tx.yz = r * tx.yz; ty.yz = r * ty.yz; }
    // Quarter turns while it travels on straight rails, first sideways, then up or down
    mat2 q = rot(1.5708 * (1.0 - slideY) * (seed.w < 0.5 ? 1.0 : -1.0));
    p.xy = q * p.xy; n.xy = q * n.xy; tx.xy = q * tx.xy; ty.xy = q * ty.xy;
    mat2 q2 = rot(1.5708 * (1.0 - slideX));
    p.yz = q2 * p.yz; n.yz = q2 * n.yz; tx.yz = q2 * tx.yz; ty.yz = q2 * ty.yz;
    p *= seg(t, 0.0, 0.16) * mix(0.55, 1.0, slideY);
    vec2 start = uSource + (seed.wy - 0.5) * vec2(520.0, 420.0);
    vec3 place = vec3(mix(start.x, rect.x, slideX), mix(start.y, rect.y, slideY), 0.0);
    place.z = mix(90.0 + 260.0 * seed.x, 0.0, slideY) + 34.0 * (1.0 - press) * slideY + (seed.z - 0.5) * 5.0;
    o.p = place + p; o.n = n; o.tx = tx; o.ty = ty; o.lock = press; o.t = t;
    return o;
  }
`;

const HIDE = 'if (part.t <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);';

const FRAGMENT_HEAD = /* glsl */ `
  uniform float uSeal;
  uniform sampler2D uGrain;
  varying vec2 vFlat;
  varying vec2 vSize;
  varying vec4 vSeed;
  varying vec3 vInfo;
  varying vec3 vShape;
  varying vec3 vTx;
  varying vec3 vTy;
  varying float vLock;
`;

/* What the part is made of: burnished steel, milled steel, aluminium, a little brass. */
const SURFACE = /* glsl */ `
  vec2 along = vSeed.z < 0.5 ? vFlat : vFlat.yx;
  vec4 grain = texture2D(uGrain, along / vec2(520.0, 74.0) + vSeed.xy * 7.0);
  vec4 stain = texture2D(uGrain, vFlat / 330.0 + vSeed.zw * 5.0);
  float make = vSeed.w;
  vec3 metal = mix(vec3(0.085, 0.09, 0.1), vec3(0.17, 0.176, 0.19), vSeed.x);
  float rough = 0.36 + 0.14 * vSeed.y;
  if (make > 0.62) { metal = vec3(0.4, 0.405, 0.415); rough = 0.3; }
  if (make > 0.86) { metal = vec3(0.66, 0.665, 0.67); rough = 0.34; }
  if (vSeed.y > 0.955) { metal = vec3(0.7, 0.5, 0.25); rough = 0.27; }
  bool steel = vInfo.x > 0.5;
  if (steel) { metal = vec3(0.56, 0.565, 0.575); rough = 0.2; }
  float edge = smoothstep(0.08, 0.4, 1.0 - abs(vShape.z)) * smoothstep(0.02, 0.3, abs(vShape.z));
  if (!steel) {
    metal = mix(metal, max(metal * 1.7, vec3(0.42, 0.425, 0.435) * (0.75 + 0.5 * grain.r)), edge * 0.55);   // worn edges are bright
    metal *= 0.86 + 0.28 * stain.g;
  }
  rough += (grain.r - 0.5) * 0.14 + (stain.g - 0.5) * 0.16 - edge * 0.08;
  // Contact shadows around the screws and along the joints
  float shade = 1.0;
  if (!steel && vShape.z > 0.5) {
    float small = min(vSize.x, vSize.y);
    vec2 c = abs(vFlat) - (vSize * 0.5 - 9.0);
    if (small > 32.0) shade *= mix(0.35, 1.0, smoothstep(3.4, 7.5, length(c)));
    vec2 e = vSize * 0.5 - abs(vFlat);
    shade *= mix(0.72, 1.0, smoothstep(0.0, 6.0, min(e.x, e.y)));
  }
  if (!steel && vShape.z < -0.5) {
    // Underside: a milled pocket and the holes of the screws
    float small = min(vSize.x, vSize.y);
    vec2 e = vSize * 0.5 - abs(vFlat);
    float d = min(e.x, e.y) - min(9.0, small * 0.16);
    metal *= mix(1.0, 0.5, smoothstep(-0.6, 0.6, d));
    shade *= 1.0 - 0.7 * (1.0 - smoothstep(0.4, 1.6, abs(d))) - 0.3 * smoothstep(0.0, 1.0, d) * (1.0 - smoothstep(1.0, 9.0, d));
    if (small > 32.0) { float hole = smoothstep(2.6, 3.6, length(abs(vFlat) - (vSize * 0.5 - 9.0))); metal *= hole; rough = mix(0.8, rough, hole); }
  }
  if (vInfo.x > 1.5) { metal = vec3(0.02); rough = 0.7; }
`;

function patch(material, uniforms) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${WAY}\nvarying vec2 vFlat; varying vec2 vSize; varying vec4 vSeed; varying vec3 vInfo; varying vec3 vShape; varying vec3 vTx; varying vec3 vTy; varying float vLock;`)
      .replace('#include <beginnormal_vertex>', 'Part part = way(position, normal); vec3 objectNormal = part.n;')
      .replace('#include <begin_vertex>', `vec3 transformed = part.p;
        vFlat = part.flat2; vSize = rect.zw; vSeed = seed; vInfo = info; vShape = normal; vLock = part.lock;
        vTx = normalize(normalMatrix * part.tx); vTy = normalize(normalMatrix * part.ty);`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${HIDE}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_HEAD}`)
      .replace('#include <color_fragment>', `${SURFACE}\ndiffuseColor.rgb = metal;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rough, 0.12, 0.9);')
      // Grooves break the reflection, and no plate is perfectly flat: both keep it from looking drawn
      .replace('#include <normal_fragment_maps>', `
        float groove = (grain.r - 0.5) * (steel ? 0.02 : 0.06);
        vec2 bow = steel ? vec2(0.0) : vFlat / max(vSize, vec2(1.0)) * 0.3 + (vSeed.xy - 0.5) * 0.22;
        vec2 lean = bow * step(0.5, abs(vShape.z)) + (vSeed.z < 0.5 ? vec2(0.0, groove) : vec2(groove, 0.0));
        normal = normalize(normal + (vTx * lean.x + vTy * lean.y) * (gl_FrontFacing ? 1.0 : -1.0));`)
      .replace('#include <opaque_fragment>', 'outgoingLight *= shade;\n#include <opaque_fragment>')
      .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = 1.0 - exp(-gl_FragColor.rgb * 1.3);')
      .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(28.0, 29.0, 32.0) / 255.0, max(uSeal, vLock * 0.22));`);
  };
  return material;
}

function depthOf(uniforms) {
  const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${WAY}`)
      .replace('#include <begin_vertex>', 'Part part = way(position, vec3(0.0, 0.0, 1.0)); vec3 transformed = part.p;')
      .replace('#include <project_vertex>', `#include <project_vertex>\n${HIDE}`);
  };
  return material;
}

const CASTS = ['plate', 'fins', 'gear', 'bearing'];

export default function MetalWall({ drive }) {
  const { size, gl, scene, camera } = useThree();
  const warm = useRef(0);                    // frames left that draw the parts before anyone sees them
  const root = useRef();
  const light = useRef();
  const phone = size.width < 700;

  const { parts, material, depth, uniforms, grain } = useMemo(() => {
    const { rects, random } = partition(size.width + 8, size.height + 8, phone ? 300 : 700);
    const wide = size.width > 860;
    const source = new THREE.Vector2(wide ? size.width * 0.16 : 0, wide ? 0 : size.height * 0.16);
    const grain = grainTexture(random);
    const uniforms = {
      uP: { value: 0 }, uSeal: { value: 0 }, uSource: { value: source }, uGrain: { value: grain },
      uReach: { value: Math.hypot(size.width / 2 + Math.abs(source.x), size.height / 2 + Math.abs(source.y)) },
    };
    return {
      parts: createParts(rects, random),
      material: patch(new THREE.MeshStandardMaterial({ metalness: 1, envMapIntensity: 1.25 }), uniforms),
      depth: depthOf(uniforms),
      uniforms,
      grain,
    };
  }, [size.width, size.height, phone]);
  useEffect(() => () => { parts.forEach(({ geometry }) => geometry.dispose()); material.dispose(); depth.dispose(); grain.dispose(); }, [parts, material, depth, grain]);

  // The light follows the size of the window, so the shadow map always covers exactly the screen
  useEffect(() => {
    const { camera } = light.current.shadow;
    const reach = Math.hypot(size.width, size.height) / 2 + 60;
    Object.assign(camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 200, far: 3000 });
    camera.updateProjectionMatrix();
  }, [size.width, size.height]);

  // Shaders and shapes are prepared while the machine is still on show, or the change starts with a stall.
  // At the start of the way every part is outside the picture, so the first frames draw nothing visible.
  useEffect(() => {
    let alive = true;
    gl.compileAsync(root.current, camera, scene).catch(() => {}).then(() => { if (alive) warm.current = 2; });
    return () => { alive = false; };
  }, [gl, camera, scene, parts]);

  useFrame(() => {
    const { build } = drive.current;
    const on = (build > 0 && build < 1) || (build <= 0 && warm.current > 0);
    warm.current -= 1;
    root.current.visible = on;
    gl.shadowMap.autoUpdate = on;
    if (!on) return;
    uniforms.uP.value = Math.min(1, build / 0.9);
    uniforms.uSeal.value = smoothstep(build, 0.86, 0.99);
    scene.environmentRotation.set(0.25 * build, build * 1.5 - 0.7, 0);      // the reflections glide over the metal
  });

  return (
    <>
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#08090b']} />
        <Lightformer intensity={7} position={[-3, 5, 5]} scale={[7, 1.6, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={5} position={[4, 1, 6.5]} scale={[0.8, 6, 1]} target={[0, 0, 0]} color="#ffe6c8" />
        <Lightformer intensity={3} position={[-5, -1, 5]} scale={[0.9, 6, 1]} target={[0, 0, 0]} color="#d8e6ff" />
        <Lightformer intensity={0.22} position={[0, 0, 8]} scale={[9, 5, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={2} position={[0, -5, 4]} scale={[8, 0.8, 1]} target={[0, 0, 0]} />
      </Environment>
      {/* Outside the group: the light has to count while the hidden parts are prepared */}
      <directionalLight
        ref={light}
        position={[-620, 820, 1100]}
        intensity={1.7}
        color="#fff6ea"
        castShadow
        shadow-mapSize={phone ? [1024, 1024] : [2048, 2048]}
        shadow-normalBias={1.6}
        shadow-bias={-0.0006}
        shadow-radius={3}
      />
      <group ref={root}>
        {parts.map(({ name, geometry }) => (
          <mesh key={name} geometry={geometry} material={material} customDepthMaterial={depth} castShadow={CASTS.includes(name)} receiveShadow frustumCulled={false} />
        ))}
      </group>
    </>
  );
}
