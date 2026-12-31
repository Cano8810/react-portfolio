import * as THREE from 'three';
import { SUN } from './Stage3D';

/* What the campus gets in the browser on top of the model from blender/campus.py: panes that mirror the
   sky, crowns lit as a whole and blades of grass. */

const SKY = /* glsl */ `
  uniform vec3 uSun;
  float skyHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float skyNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(skyHash(i), skyHash(i + vec2(1, 0)), f.x), mix(skyHash(i + vec2(0, 1)), skyHash(i + vec2(1, 1)), f.x), f.y);
  }
  // Afternoon sky with clouds above a row of trees
  vec3 skyAt(vec3 r) {
    vec3 c = mix(vec3(.72, .82, .92), vec3(.13, .32, .68), smoothstep(0., .75, r.y));
    vec2 q = r.xz / (max(r.y, 0.) + .28) * 2.1;
    float cloud = skyNoise(q) * .55 + skyNoise(q * 2.3 + 7.) * .3 + skyNoise(q * 5.1) * .15;
    c = mix(c, vec3(1.25, 1.18, 1.08), smoothstep(.48, .72, cloud) * .85);
    float side = atan(r.x, r.z) * 9.;
    float trees = .05 + .13 * skyNoise(vec2(side, 3.)) + .05 * skyNoise(vec2(side * 5., 9.));
    return mix(vec3(.05, .075, .035) * (.6 + skyNoise(vec2(side * 7., r.y * 40.))), c, smoothstep(trees - .012, trees + .012, r.y));
  }
`;

const ready = new WeakSet();          // materials are shared by all copies of the model

export function reflectSky(material) {
  if (ready.has(material)) return;
  ready.add(material);
  const room = material.name === 'glass_room';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSun = { value: new THREE.Vector3(...SUN).normalize() };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${SKY}`)
      .replace('#include <opaque_fragment>', /* glsl */ `
        {
          vec3 toEye = normalize(vViewPosition);
          // No two panes hang exactly alike, so each one shows another piece of the sky
          vec2 pane = ${room ? 'floor(vMapUv * 4.)' : 'vec2(0.)'};
          vec2 tilt = vec2(skyHash(pane), skyHash(pane + 17.)) - .5;
          vec3 n = normalize(normal + vec3(tilt * vec2(.16, .2), 0.));
          vec3 r = inverseTransformDirection(reflect(-toEye, n), viewMatrix);
          r.y += .54;                  // seen from above, panes would only show the lawn
          r = normalize(r);
          float mirror = mix(${room ? 'mix(.16, .5, skyHash(pane + 5.))' : '.42'}, 1., pow(1. - saturate(dot(toEye, normal)), 4.));
          outgoingLight = outgoingLight * (1. - mirror) + skyAt(r) * mirror;
          outgoingLight += vec3(1., .82, .55) * pow(saturate(dot(r, uSun)), 420.) * 7.;
        }
        #include <opaque_fragment>`);
  };
  material.needsUpdate = true;
}

/* Bunches of leaves are flat pictures. Lit by the direction from the middle of the plant they look like one
   round crown; inside and below they get darker. */
const middle = new THREE.Vector3();
const half = new THREE.Vector3();
const point = new THREE.Vector3();

export function leavesOf(mesh) {
  const { geometry, material, parent } = mesh;
  if (!ready.has(geometry)) {
    ready.add(geometry);
    const middles = parent.userData.middles || mesh.userData.middles;
    geometry.computeBoundingBox();
    geometry.boundingBox.getCenter(middle);
    geometry.boundingBox.getSize(half).multiplyScalar(0.5);
    const { position } = geometry.attributes;
    const normals = new Float32Array(position.count * 3);
    const shade = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i += 1) {
      point.fromBufferAttribute(position, i);
      let deep;
      if (middles) {
        let best = Infinity;
        let at = 0;
        for (let k = 0; k < middles.length; k += 3) {
          const d = (point.x - middles[k]) ** 2 + (point.z - middles[k + 2]) ** 2;
          if (d < best) { best = d; at = k; }
        }
        point.set(point.x - middles[at], point.y, point.z - middles[at + 2]);
        deep = Math.min(1, point.y / (half.y * 1.5));
      } else {
        point.sub(middle).divide(half);
        deep = Math.min(1, point.length()) * (0.72 + 0.28 * point.y);
      }
      point.normalize().toArray(normals, i * 3);
      shade.fill(0.55 + 0.65 * Math.max(0, deep), i * 3, i * 3 + 3);
    }
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  }
  if (ready.has(material)) return;
  ready.add(material);
  Object.assign(material, { transparent: false, depthWrite: true, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    // Both sides of a picture belong to the same crown
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);\nnonPerturbedNormal = normal;');
  };
  material.needsUpdate = true;
}

const inside = (x, z, pts) => {
  let hit = false;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    if ((pts[i + 1] > z) !== (pts[j + 1] > z) && x < ((pts[j] - pts[i]) * (z - pts[i + 1])) / (pts[j + 1] - pts[i + 1]) + pts[i]) hit = !hit;
  }
  return hit;
};

/* Tufts of bent blades, spread evenly over all lawns. */
export function plantGrass(ground, count) {
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const position = [];
  const color = [];
  for (let k = 0; k < 6; k += 1) {
    const turn = k * 1.05 + random();
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const [x, z] = [(random() - 0.5) * 4.5, (random() - 0.5) * 4.5];
    const tall = 1.5 + random() * 1.7;
    const lean = 0.5 + random() * 0.9;
    position.push(x - s * 0.42, 0, z + c * 0.42, x + s * 0.42, 0, z - c * 0.42, x + c * lean, tall, z + s * lean);
    color.push(0.42, 0.46, 0.4, 0.42, 0.46, 0.4, 1.25, 1.2, 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const material = new THREE.MeshStandardMaterial({ name: 'grass', roughness: 0.9, side: THREE.DoubleSide, vertexColors: true, envMapIntensity: 0.6 });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);\nnonPerturbedNormal = normal;');
  };

  const lawns = Object.keys(ground.userData).filter((key) => key.startsWith('lawn')).map((key) => {
    const pts = ground.userData[key];
    const xs = pts.filter((_, i) => i % 2 === 0);
    const zs = pts.filter((_, i) => i % 2);
    const box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    return { pts, box, area: (box[1] - box[0]) * (box[3] - box[2]) };
  });
  const total = lawns.reduce((sum, { area }) => sum + area, 0);
  const grass = new THREE.InstancedMesh(geometry, material, count);
  const place = new THREE.Object3D();
  const tone = new THREE.Color();
  let n = 0;
  lawns.forEach(({ pts, box, area }) => {
    const tries = Math.floor((count * area) / total);
    for (let i = 0; i < tries; i += 1) {
      const x = box[0] + random() * (box[1] - box[0]);
      const z = box[2] + random() * (box[3] - box[2]);
      if (!inside(x, z, pts)) continue;
      place.position.set(x, -0.6, z);
      place.rotation.y = random() * 6.28;
      place.scale.setScalar(0.7 + random() * 0.6);
      place.updateMatrix();
      grass.setMatrixAt(n, place.matrix);
      grass.setColorAt(n, tone.setHSL(0.215 + random() * 0.05, 0.42 + random() * 0.16, 0.17 + random() * 0.1));
      n += 1;
    }
  });
  grass.count = n;
  grass.receiveShadow = true;
  grass.frustumCulled = false;
  return grass;
}
