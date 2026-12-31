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
    place.z = mix(90.0 + 260.0 * seed.x, 0.0, slideY) + 34.0 * (1.0 - press) * slideY + (seed.z - 0.5) * 13.0;
    o.p = place + p; o.n = n; o.tx = tx; o.ty = ty; o.lock = press; o.t = t;
    return o;
  }
`;

const HIDE = 'if (part.t <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);';

const FRAGMENT_HEAD = /* glsl */ `
  uniform float uSeal;
  uniform sampler2D uGrain;
  uniform vec3 uLampA;
  uniform vec3 uLampB;
  varying vec2 vFlat;
  varying vec2 vSize;
  varying vec4 vSeed;
  varying vec3 vInfo;
  varying vec3 vShape;
  varying vec3 vTx;
  varying vec3 vTy;
  varying vec2 vLock;                      // locked in place, distance from the machine
  // Light on grooves: narrow along the groove, drawn out across it. This makes the streaks of brushed
  // sheet and the turning fans of a lathe, and every part catches the lamp at its own moment.
  float streak(vec3 lamp, vec3 at, vec3 n, vec3 t, float fine) {
    vec3 l = lamp - at;
    float away = dot(l, l) / 810000.0;
    vec3 h = normalize(normalize(l) + normalize(-at));
    vec3 b = cross(n, t);
    float nh = max(dot(n, h), 0.05);
    float a = dot(t, h) / fine, c = dot(b, h) / 0.42;
    return exp(-(a * a + c * c) / (nh * nh)) * exp(-away);
  }
`;

/* What the part is made of (burnished steel, milled steel, aluminium, a little brass)
   and how it was machined: brushed, turned, face-milled, blasted or polished. */
const SURFACE = /* glsl */ `
  bool steel = vInfo.x > 0.5;
  float small = min(vSize.x, vSize.y);
  float cut = fract(vSeed.x * 7.31 + vSeed.y * 3.77);
  vec2 corner = sign(vFlat) * (vSize * 0.5 - 9.0);
  vec2 middle = steel && vInfo.y < 0.5 ? corner : vec2(0.0);
  vec2 spoke = vFlat - middle;
  float ring = length(spoke);
  bool turnedPart = steel || (cut > 0.4 && cut < 0.62 && small > 30.0);
  bool milled = !steel && cut >= 0.62 && cut < 0.78;
  bool blasted = !steel && cut >= 0.78 && cut < 0.88;
  bool polished = !steel && cut >= 0.88;

  // Direction of the traces and their depth at this point
  vec2 groove2 = vSeed.z < 0.5 ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec2 trace = (vSeed.z < 0.5 ? vFlat : vFlat.yx) / vec2(520.0, 74.0);
  if (turnedPart) { groove2 = vec2(-spoke.y, spoke.x) / max(ring, 0.5); trace = vec2(0.31, ring / 46.0); }
  if (milled) {
    vec2 q = vSeed.z < 0.5 ? vFlat : vFlat.yx;
    float r = max(vSize.x, vSize.y) * 0.8;
    float reach = sqrt(max(r * r - q.y * q.y, 1.0));
    vec2 arc = vec2(-q.y, reach) / r;
    groove2 = vSeed.z < 0.5 ? arc : arc.yx;
    trace = vec2(0.6, (q.x - reach) / 58.0);
  }
  vec4 grain = texture2D(uGrain, trace + vSeed.xy * 7.0);
  vec4 stain = texture2D(uGrain, vFlat / 330.0 + vSeed.zw * 5.0);
  float dust = texture2D(uGrain, vFlat / 19.0 + vSeed.yz * 3.0).r;
  float turn = vSeed.w * 6.28;
  vec2 across = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * vFlat;
  float scratch = smoothstep(0.86, 0.97, texture2D(uGrain, across / vec2(610.0, 150.0) + vSeed.wx * 3.0).r) * (0.4 + 0.6 * stain.g);

  float make = vSeed.w;
  vec3 metal = mix(vec3(0.085, 0.09, 0.1), vec3(0.17, 0.176, 0.19), vSeed.x);
  float rough = 0.32 + 0.12 * vSeed.y;
  if (make > 0.58) { metal = vec3(0.4, 0.405, 0.415); rough = 0.28; }
  if (make > 0.84) { metal = vec3(0.66, 0.665, 0.67); rough = 0.3; }
  if (vSeed.y > 0.962) { metal = vec3(0.7, 0.5, 0.25); rough = 0.25; }
  if (blasted) rough = 0.52;
  if (polished) { rough = 0.13; metal *= 1.25; }
  if (steel) { metal = vec3(0.56, 0.565, 0.575); rough = 0.17; }
  float edge = smoothstep(0.08, 0.4, 1.0 - abs(vShape.z)) * smoothstep(0.02, 0.3, abs(vShape.z));
  if (!steel) {
    metal = mix(metal, max(metal * 1.7, vec3(0.46, 0.465, 0.475) * (0.7 + 0.6 * dust)), edge * 0.6);   // worn edges are bright
    metal *= 0.86 + 0.28 * stain.g;
    metal = mix(metal, metal * 1.5 + 0.03, scratch * 0.5);
  }
  rough += (grain.r - 0.5) * (polished ? 0.04 : 0.14) + (stain.g - 0.5) * (polished ? 0.07 : 0.16) - edge * 0.08 + (blasted ? (dust - 0.5) * 0.2 : 0.0);
  // Contact shadows around the screws and along the joints
  float shade = 1.0;
  float notch = 0.0;
  if (!steel && vShape.z > 0.5) {
    vec2 e = vSize * 0.5 - abs(vFlat);
    float rim = min(e.x, e.y);
    if (small > 32.0) {
      float d = length(vFlat - corner);
      shade *= mix(0.3, 1.0, smoothstep(3.6, 7.0, d));
      metal = mix(metal, metal * 1.6 + 0.02, (1.0 - smoothstep(0.35, 1.0, abs(d - 6.2))) * 0.5);      // counterbore
    }
    shade *= mix(0.62, 1.0, smoothstep(0.0, 5.0, rim));
    // Engraved frame on the larger plates
    if (small > 54.0 && vSeed.x > 0.45) {
      float line = rim - 15.5;
      notch = clamp(line / 0.9, -1.0, 1.0) * (1.0 - smoothstep(0.9, 1.6, abs(line)));
      shade *= 1.0 - 0.6 * (1.0 - smoothstep(0.3, 1.1, abs(line)));
    }
  }
  if (!steel && vShape.z < -0.5) {
    // Underside: a milled pocket and the holes of the screws
    vec2 e = vSize * 0.5 - abs(vFlat);
    float d = min(e.x, e.y) - min(9.0, small * 0.16);
    metal *= mix(1.0, 0.55, smoothstep(-0.6, 0.6, d));
    shade *= 1.0 - 0.7 * (1.0 - smoothstep(0.4, 1.6, abs(d))) - 0.3 * smoothstep(0.0, 1.0, d) * (1.0 - smoothstep(1.0, 9.0, d));
    if (small > 32.0) { float hole = smoothstep(2.6, 3.6, length(vFlat - corner)); metal *= hole; rough = mix(0.8, rough, hole); }
  }
  bool hollow = vInfo.x > 1.5;
  if (hollow) { metal = vec3(0.02); rough = 0.7; }
`;

function patch(material, uniforms) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${WAY}\nvarying vec2 vFlat; varying vec2 vSize; varying vec4 vSeed; varying vec3 vInfo; varying vec3 vShape; varying vec3 vTx; varying vec3 vTy; varying vec2 vLock;`)
      .replace('#include <beginnormal_vertex>', 'Part part = way(position, normal); vec3 objectNormal = part.n;')
      .replace('#include <begin_vertex>', `vec3 transformed = part.p;
        vFlat = part.flat2; vSize = rect.zw; vSeed = seed; vInfo = info; vShape = normal; vLock = vec2(part.lock, length(rect.xy - uSource) / uReach);
        vTx = normalize(normalMatrix * part.tx); vTy = normalize(normalMatrix * part.ty);`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${HIDE}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_HEAD}`)
      .replace('#include <color_fragment>', `${SURFACE}\ndiffuseColor.rgb = metal;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rough, 0.09, 0.9);')
      // Grooves break the reflection, and no plate is perfectly flat: both keep it from looking drawn
      .replace('#include <normal_fragment_maps>', `
        float top = step(0.5, abs(vShape.z));
        float depth = polished || hollow ? 0.0 : steel ? 0.035 : blasted ? 0.02 : 0.07;
        vec2 cross2 = vec2(-groove2.y, groove2.x);
        vec2 bow = steel ? vec2(0.0) : vFlat / max(vSize, vec2(1.0)) * (polished ? 0.42 : 0.3) + (vSeed.xy - 0.5) * 0.26;
        vec2 lean = bow * top + cross2 * ((grain.r - 0.5) * depth) + (blasted ? vec2(dust - 0.5, grain.r - 0.5) * 0.09 : vec2(0.0));
        lean += (abs(vFlat.x) * vSize.y > abs(vFlat.y) * vSize.x ? vec2(sign(vFlat.x), 0.0) : vec2(0.0, sign(vFlat.y))) * notch * 0.5;
        normal = normalize(normal + (vTx * lean.x + vTy * lean.y) * (gl_FrontFacing ? 1.0 : -1.0));`)
      .replace('#include <opaque_fragment>', `
        if (!hollow && !blasted) {
          vec3 t = normalize(vTx * groove2.x + vTy * groove2.y);
          t = normalize(t - normal * dot(t, normal));
          float fine = polished ? 0.1 : turnedPart ? 0.13 : 0.16;
          vec3 at = -vViewPosition;
          float lift = (polished ? 0.5 : 0.35 + 1.1 * grain.r) * mix(0.35, 1.0, top) * (1.0 + 1.4 * vLock.x * (1.0 - vLock.x) * 4.0);
          vec3 bright = metal * 1.5 + 0.05;
          outgoingLight += bright * lift * (vec3(1.0, 0.94, 0.85) * 2.1 * streak(uLampA, at, normal, t, fine) + vec3(0.8, 0.89, 1.0) * 1.5 * streak(uLampB, at, normal, t, fine));
        }
        outgoingLight *= shade;
        #include <opaque_fragment>`)
      .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = 1.0 - exp(-gl_FragColor.rgb * 1.3);')
      .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(28.0, 29.0, 32.0) / 255.0, smoothstep(0.0, 1.0, clamp(uSeal * 1.7 - vLock.y * 0.5 - vSeed.x * 0.2, 0.0, 1.0)));`);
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

const CASTS = ['plate', 'fins', 'gear', 'bearing', 'knob', 'bolt'];

export default function MetalWall({ drive }) {
  const { size, gl, scene, camera } = useThree();
  const warm = useRef(0);                    // frames left that draw the parts before anyone sees them
  const root = useRef();
  const light = useRef();
  const phone = size.width < 700;

  const { parts, material, depth, uniforms, grain } = useMemo(() => {
    const { rects, random } = partition(size.width + 8, size.height + 8, phone ? 340 : 880);
    const wide = size.width > 860;
    const source = new THREE.Vector2(wide ? size.width * 0.16 : 0, wide ? 0 : size.height * 0.16);
    const grain = grainTexture(random);
    const uniforms = {
      uP: { value: 0 }, uSeal: { value: 0 }, uLampA: { value: new THREE.Vector3() }, uLampB: { value: new THREE.Vector3() }, uSource: { value: source }, uGrain: { value: grain },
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
    uniforms.uSeal.value = smoothstep(build, 0.84, 0.995);
    // Two lamps pass over the parts in opposite directions, in the space of the camera
    const { width, height } = size;
    uniforms.uLampA.value.set(width * (1.15 * build - 0.55), height * (0.55 - 0.5 * build), 430 - camera.position.z);
    uniforms.uLampB.value.set(width * (0.6 - 1.2 * build), height * (0.75 * build - 0.55), 380 - camera.position.z);
    scene.environmentRotation.set(0.25 * build, build * 1.5 - 0.7, 0);      // the reflections glide over the metal
  });

  return (
    <>
      {/* Many narrow panels instead of a few large ones: every part mirrors its own cut-out of the studio */}
      <Environment resolution={phone ? 256 : 512} frames={1}>
        <color attach="background" args={['#07080a']} />
        {[-3.6, -1.2, 1.2, 3.6].map((x) => <Lightformer key={x} intensity={7} position={[x - 2, 5, 5]} scale={[2, 1.5, 1]} target={[0, 0, 0]} />)}
        <Lightformer intensity={9} position={[4, 1, 6.5]} scale={[0.5, 6, 1]} target={[0, 0, 0]} color="#ffe6c8" />
        <Lightformer intensity={5} position={[5.4, 1, 5.4]} scale={[0.22, 6, 1]} target={[0, 0, 0]} color="#ffe6c8" />
        <Lightformer intensity={5} position={[-5, -1, 5]} scale={[0.6, 6, 1]} target={[0, 0, 0]} color="#d8e6ff" />
        <Lightformer intensity={4} position={[-2.2, 0.5, 7]} scale={[0.16, 5, 1]} target={[0, 0, 0]} color="#d8e6ff" />
        <Lightformer intensity={0.3} position={[1.4, 1.2, 8]} scale={[4, 2.4, 1]} target={[0, 0, 0]} />
        {[-3, 0, 3].map((x) => <Lightformer key={x} intensity={3} position={[x, -5, 4]} scale={[2.3, 0.6, 1]} target={[0, 0, 0]} />)}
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
