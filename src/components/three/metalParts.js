import * as THREE from 'three';

/* Shapes of the machine parts in the transition to the projects. Every plate of the wall has its own
   size, so the shapes are not scaled: each vertex hangs on an anchor of the plate (-0.5 to 0.5) and keeps
   its distance to it in pixels. Chamfers, screws and fins stay the same size on every plate.
   `kind`: 0 plate, 1 bright steel, 2 dark hollow. `rel`: 1 when the offset counts in plate sizes.
   `whirl`: 1 for wheels that turn. */
export const HALF = 8;                       // half the thickness of a plate

class Shape {
  constructor() { this.position = []; this.normal = []; this.anchor = []; this.info = []; this.index = []; }

  add(position, normal, anchor = [0, 0], kind = 0, rel = 0, whirl = 0) {
    this.position.push(...position); this.normal.push(...normal); this.anchor.push(...anchor); this.info.push(kind, rel, whirl);
    return this.position.length / 3 - 1;
  }

  /* Rounded, chamfered bar. half: anchors of its corners around `at`, inset: pixels inwards from there. */
  slab({ at = [0, 0], half = [0.5, 0.5], inset = [0, 0], from = -HALF, to = HALF, round = 3, bevel = 2, kind = 0, back = true }) {
    const corner = 3;
    const outline = [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].flatMap(([sx, sy, start]) => Array.from({ length: corner + 1 }, (_, i) => {
      const a = THREE.MathUtils.degToRad(start + (90 * i) / corner);
      return { sx, sy, x: Math.cos(a), y: Math.sin(a) };
    }));
    const ring = (inwards, z, tilt) => outline.map(({ sx, sy, x, y }) => this.add(
      [-sx * (inset[0] + round) + x * (round - inwards), -sy * (inset[1] + round) + y * (round - inwards), z],
      [x * Math.cos(tilt), y * Math.cos(tilt), Math.sin(tilt)],
      [at[0] + sx * half[0], at[1] + sy * half[1]], kind,
    ));
    const rings = [];
    for (let i = 0; i <= 3; i += 1) { const a = (Math.PI / 2) * (1 - i / 3); rings.push(ring(bevel * (1 - Math.cos(a)), to - bevel * (1 - Math.sin(a)), a)); }
    if (back) for (let i = 0; i <= 2; i += 1) { const a = (Math.PI / 2) * (i / 2); rings.push(ring(bevel * (1 - Math.cos(a)), from + bevel * (1 - Math.sin(a)), -a)); }
    else rings.push(ring(0, from, 0));
    rings.slice(1).forEach((low, r) => low.forEach((_, i) => {
      const j = (i + 1) % low.length;
      this.index.push(rings[r][i], low[i], low[j], rings[r][i], low[j], rings[r][j]);
    }));
    const cap = (edge, z, up) => {
      const middle = this.add([0, 0, z], [0, 0, up], at, kind);
      edge.forEach((v, i) => { const w = edge[(i + 1) % edge.length]; this.index.push(middle, ...(up > 0 ? [v, w] : [w, v])); });
    };
    cap(rings[0], to, 1);
    if (back) cap(rings.at(-1), from, -1);
    return this;
  }

  /* Any geometry of three.js, moved to an anchor. */
  put(geometry, { anchor, kind = 1, rel = 0, whirl = 0, move = [0, 0, 0] }) {
    const { position, normal } = geometry.attributes;
    const base = this.position.length / 3;
    for (let i = 0; i < position.count; i += 1) {
      this.add([position.getX(i) + move[0], position.getY(i) + move[1], position.getZ(i) + move[2]], [normal.getX(i), normal.getY(i), normal.getZ(i)], anchor, kind, rel, whirl);
    }
    if (geometry.index) geometry.index.array.forEach((v) => this.index.push(base + v));
    else for (let i = 0; i < position.count; i += 1) this.index.push(base + i);
    geometry.dispose();
    return this;
  }

  /* One copy per plate in `list`, each { rect, seed }. */
  build(list) {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3));
    geometry.setAttribute('anchor', new THREE.Float32BufferAttribute(this.anchor, 2));
    geometry.setAttribute('info', new THREE.Float32BufferAttribute(this.info, 3));
    geometry.setIndex(this.index);
    geometry.setAttribute('rect', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((one) => one.rect)), 4));
    geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((one) => one.seed)), 4));
    geometry.instanceCount = list.length;
    return geometry;
  }
}

/* Turned part standing on the plate: points [radius, height], sharp edges stay sharp.
   Listed from the inside out; three.js wants the other way round, or the faces look inwards. */
const turned = (points, segments) => {
  const flat = points.slice(1).flatMap((p, i) => [points[i], p]);
  const parts = [];
  for (let i = 0; i < flat.length; i += 2) parts.push(new THREE.LatheGeometry([new THREE.Vector2(...flat[i + 1]), new THREE.Vector2(...flat[i])], segments).rotateX(Math.PI / 2));
  return parts;
};

const plate = () => {
  const shape = new Shape().slab({});
  // Square sheet inside the plate: closes the gaps that rounded corners leave between neighbours
  const [a, b, c, d] = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map((anchor) => shape.add([0, 0, 0.5 - HALF], [0, 0, 1], anchor, 2));
  shape.index.push(a, b, c, a, c, d);
  return shape;
};

const screws = () => {
  const shape = new Shape();
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([x, y]) => {
    const spot = { anchor: [x / 2, y / 2], move: [-x * 9, -y * 9, HALF] };
    turned([[1.9, 2.4], [3.4, 2.4], [4, 1.8], [4, 0]], 18).forEach((g) => shape.put(g, spot));
    turned([[0, 0.6], [1.9, 0.6], [1.9, 2.4]], 6).forEach((g) => shape.put(g, { ...spot, kind: 2 }));
  });
  return shape;
};

const pad = () => new Shape().slab({ inset: [16, 16], from: HALF - 1, to: HALF + 3, round: 4, bevel: 1.6, back: false });

const fins = () => {
  const shape = new Shape();
  for (let i = -2; i <= 2; i += 1) shape.slab({ at: [0, i * 0.145], half: [0.5, 0], inset: [17, -1.9], from: HALF - 1, to: HALF + 6, round: 1.6, bevel: 1.1, back: false });
  return shape;
};

/* Radii of wheel and bearing count in plate sizes, so both always fit. */
const bearing = () => {
  const shape = new Shape();
  const spot = { anchor: [0, 0], rel: 1 };
  const z = HALF;
  turned([[0.215, z - 1], [0.215, z + 4.4], [0.225, z + 5], [0.275, z + 5], [0.288, z + 4], [0.288, z - 1]], 40).forEach((g) => shape.put(g, spot));
  turned([[0.105, z - 1], [0.105, z + 4], [0.115, z + 5], [0.148, z + 5], [0.155, z + 4.4], [0.155, z - 1]], 32).forEach((g) => shape.put(g, spot));
  turned([[0, z + 0.3], [0.105, z + 0.3]], 32).forEach((g) => shape.put(g, { ...spot, kind: 2 }));
  turned([[0.155, z + 0.6], [0.215, z + 0.6]], 32).forEach((g) => shape.put(g, { ...spot, kind: 2 }));
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    const ball = new THREE.SphereGeometry(1, 10, 7).scale(0.029, 0.029, 2.4);
    ball.computeVertexNormals();
    // The sphere keeps its round normals although the height counts in pixels
    const p = ball.attributes.position; const n = ball.attributes.normal;
    for (let k = 0; k < p.count; k += 1) n.setXYZ(k, p.getX(k) / 0.029, p.getY(k) / 0.029, p.getZ(k) / 2.4);
    shape.put(ball, { ...spot, whirl: 1, move: [Math.cos(a) * 0.185, Math.sin(a) * 0.185, z + 2.4] });
  }
  return shape;
};

const gear = () => {
  const shape = new Shape();
  const teeth = 18;
  const outline = new THREE.Shape();
  for (let i = 0; i < teeth; i += 1) {
    [[0, 0.262], [0.22, 0.27], [0.36, 0.318], [0.56, 0.318], [0.7, 0.27], [0.92, 0.262]].forEach(([k, r], j) => {
      const a = ((i + k) / teeth) * Math.PI * 2;
      outline[i + j ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    });
  }
  outline.closePath();
  const spot = { anchor: [0, 0], rel: 1, whirl: 1 };
  outline.holes.push(new THREE.Path().absarc(0, 0, 0.21, 0, Math.PI * 2, true));
  shape.put(new THREE.ExtrudeGeometry(outline, { depth: 6, bevelEnabled: false, curveSegments: 20 }), { ...spot, move: [0, 0, HALF] });
  turned([[0.09, HALF + 3], [0.21, HALF + 3], [0.21, HALF + 6]], 32).forEach((g) => shape.put(g, spot));
  turned([[0.055, HALF + 7], [0.085, HALF + 7], [0.095, HALF + 6], [0.095, HALF + 3]], 28).forEach((g) => shape.put(g, spot));
  turned([[0, HALF + 1], [0.055, HALF + 1], [0.055, HALF + 7]], 6).forEach((g) => shape.put(g, { ...spot, kind: 2 }));
  return shape;
};

/* Knurled knob with a turned face */
const knob = () => {
  const shape = new Shape();
  const spot = { anchor: [0, 0], rel: 1 };
  const outline = new THREE.Shape();
  for (let i = 0; i < 72; i += 1) {
    const a = (i / 72) * Math.PI * 2;
    outline[i ? 'lineTo' : 'moveTo'](Math.cos(a) * (i % 2 ? 0.25 : 0.262), Math.sin(a) * (i % 2 ? 0.25 : 0.262));
  }
  outline.closePath();
  outline.holes.push(new THREE.Path().absarc(0, 0, 0.225, 0, Math.PI * 2, true));
  shape.put(new THREE.ExtrudeGeometry(outline, { depth: 7, bevelEnabled: false, curveSegments: 28 }), { ...spot, move: [0, 0, HALF] });
  turned([[0, HALF + 5.6], [0.07, HALF + 5.6], [0.085, HALF + 7.6], [0.21, HALF + 7.6], [0.226, HALF + 6.6]], 40).forEach((g) => shape.put(g, spot));
  return shape;
};

/* Field of small bores, each with a bright countersink */
const bores = () => {
  const shape = new Shape();
  for (let x = -2; x <= 2; x += 1) for (let y = -1; y <= 1; y += 1) {
    const spot = { anchor: [x * 0.13, y * 0.19], move: [0, 0, HALF + 0.15] };
    turned([[2.1, 0], [3.1, 0.5], [3.4, 0]], 16).forEach((g) => shape.put(g, { ...spot, kind: 0 }));
    turned([[0, 0], [2.2, 0]], 14).forEach((g) => shape.put(g, { ...spot, kind: 2 }));
  }
  return shape;
};

/* Hexagon bolt on a washer */
const bolt = () => {
  const shape = new Shape();
  const spot = { anchor: [0, 0], rel: 1 };
  turned([[0.1, HALF + 1.6], [0.2, HALF + 1.6], [0.21, HALF + 0.9], [0.21, HALF - 1]], 36).forEach((g) => shape.put(g, spot));
  turned([[0, HALF + 7], [0.115, HALF + 7], [0.145, HALF + 5.8], [0.145, HALF + 1.6]], 6).forEach((g) => shape.put(g, spot));
  return shape;
};

/* Decides which plate carries what and returns one geometry per shape. */
export function createParts(rects, random) {
  const lists = { plate: [], screws: [], pad: [], fins: [], bearing: [], gear: [], knob: [], bores: [], bolt: [] };
  rects.forEach(([x, y, w, h]) => {
    const one = { rect: [x + w / 2, y + h / 2, w, h], seed: [random(), random(), random(), random()] };
    const pick = random();
    const small = Math.min(w, h);
    lists.plate.push(one);
    if (small > 32) lists.screws.push(one);
    if (small > 42 && pick < 0.17) lists.bearing.push(one);
    else if (small > 42 && pick < 0.32) lists.gear.push(one);
    else if (small > 36 && pick < 0.42) lists.knob.push(one);
    else if (small > 40 && w > 58 && pick < 0.56) lists.fins.push(one);
    else if (small > 40 && w > 54 && pick < 0.68) lists.bores.push(one);
    else if (small > 36 && pick < 0.78) lists.bolt.push(one);
    else if (small > 46 && pick < 0.88) lists.pad.push(one);
  });
  const shapes = { plate, screws, pad, fins, bearing, gear, knob, bores, bolt };
  return Object.keys(lists).filter((name) => lists[name].length).map((name) => ({ name, geometry: shapes[name]().build(lists[name]) }));
}

/* Traces of the tool: R long fine grooves, G soft stains. Repeats without a seam. */
export function grainTexture(random) {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const soft = Array.from({ length: 64 }, random);
  const stain = (x, y) => {
    const [fx, fy] = [(x / size) * 8, (y / size) * 8];
    const [ix, iy] = [Math.floor(fx), Math.floor(fy)];
    const [u, v] = [fx - ix, fy - iy].map((k) => k * k * (3 - 2 * k));
    const at = (a, b) => soft[(a % 8) + (b % 8) * 8];
    return (at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - v) + (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * v;
  };
  const row = new Float32Array(size);
  for (let y = 0; y < size; y += 1) {
    let value = random();
    for (let x = 0; x < size; x += 1) { if (random() < 0.035) value = value * 0.45 + random() * 0.55; row[x] = value; }
    for (let x = 0; x < size; x += 1) {
      const seam = Math.max(0, (x - size + 24) / 24);
      const i = (y * size + x) * 4;
      data[i] = 255 * (row[x] * (1 - seam) + row[0] * seam);
      data[i + 1] = 255 * stain(x, y);
      data[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
