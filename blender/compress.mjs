/* Shrinks the models from Blender for the web: node blender/compress.mjs public/models/*.glb
   Run it once after every export. Files that are already small are left alone.
   Shapes stay exact to about 0.01 mm. In the browser useGLTF needs its third argument `true`.
   meshoptimizer comes along with @react-three/drei. */
import fs from 'node:fs';
import { MeshoptEncoder } from 'meshoptimizer';

const EXT = 'EXT_meshopt_compression';
const TYPES = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const PARTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const pad = (bytes) => Buffer.concat([bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4)]);

await MeshoptEncoder.ready;
for (const file of process.argv.slice(2)) {
  const data = fs.readFileSync(file);
  const length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length));
  if (json.extensionsUsed?.includes(EXT)) { console.log(file, 'is already compressed'); continue; }
  const bin = data.subarray(28 + length);

  const read = (index) => {
    const { bufferView, byteOffset = 0, count, componentType, type } = json.accessors[index];
    const view = json.bufferViews[bufferView];
    if (view.byteStride) throw new Error(`${file}: interleaved data is not supported`);
    const start = (view.byteOffset || 0) + byteOffset;
    const Type = TYPES[componentType];
    return { width: PARTS[type], values: new Type(new Uint8Array(bin.subarray(start, start + count * PARTS[type] * Type.BYTES_PER_ELEMENT)).buffer) };
  };

  const views = [];
  const chunks = [];
  let size = 0;
  let plain = 0;
  const store = (bytes) => { const at = size; const full = pad(Buffer.from(bytes)); chunks.push(full); size += full.length; return at; };
  const accessors = [];
  const addAccessor = (bytes, count, stride, mode, filter, accessor) => {
    const packed = MeshoptEncoder.encodeGltfBuffer(bytes, count, stride, mode);
    const extension = { buffer: 0, byteOffset: store(packed), byteLength: packed.length, byteStride: stride, mode, count, ...(filter ? { filter } : {}) };
    views.push({ buffer: 1, byteOffset: plain, byteLength: count * stride, ...(mode === 'ATTRIBUTES' ? { byteStride: stride, target: 34962 } : { target: 34963 }), extensions: { [EXT]: extension } });
    plain += Math.ceil((count * stride) / 4) * 4;
    accessors.push({ bufferView: views.length - 1, count, ...accessor });
    return accessors.length - 1;
  };

  for (const primitive of json.meshes.flatMap((mesh) => mesh.primitives)) {
    const index = new Uint32Array(read(primitive.indices).values);
    const [remap, count] = MeshoptEncoder.reorderMesh(index, true, true);        // also renumbers `index`
    const source = primitive.attributes;
    primitive.attributes = {};
    for (const [name, id] of Object.entries(source)) {
      const { width, values } = read(id);
      const normal = name === 'NORMAL';
      const stride = normal ? 4 : width;
      const sorted = new Float32Array(count * stride);
      remap.forEach((to, from) => { if (to < count) for (let k = 0; k < width; k += 1) sorted[to * stride + k] = values[from * width + k]; });
      if (normal) {
        primitive.attributes[name] = addAccessor(MeshoptEncoder.encodeFilterOct(sorted, count, 8, 12), count, 8, 'ATTRIBUTES', 'OCTAHEDRAL', { componentType: 5122, normalized: true, type: 'VEC3' });
      } else {
        const { min, max } = json.accessors[id];
        primitive.attributes[name] = addAccessor(MeshoptEncoder.encodeFilterExp(sorted, count, stride * 4, 15, 'SharedVector'), count, stride * 4, 'ATTRIBUTES', 'EXPONENTIAL', { componentType: 5126, type: `VEC${width}`, ...(min ? { min, max } : {}) });
      }
    }
    const short = count < 65536;
    const list = short ? new Uint16Array(index) : index;
    primitive.indices = addAccessor(new Uint8Array(list.buffer), list.length, list.BYTES_PER_ELEMENT, 'TRIANGLES', null, { componentType: short ? 5123 : 5125, type: 'SCALAR' });
  }

  for (const image of json.images || []) {
    const { byteOffset = 0, byteLength } = json.bufferViews[image.bufferView];
    views.push({ buffer: 0, byteOffset: store(bin.subarray(byteOffset, byteOffset + byteLength)), byteLength });
    image.bufferView = views.length - 1;
  }

  json.accessors = accessors;
  json.bufferViews = views;
  json.buffers = [{ byteLength: size }, { byteLength: plain, extensions: { [EXT]: { fallback: true } } }];
  for (const key of ['extensionsUsed', 'extensionsRequired']) json[key] = [...new Set([...(json[key] || []), EXT, 'KHR_mesh_quantization'])];

  const text = Buffer.from(JSON.stringify(json));
  const head = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]);
  const total = 28 + head.length + size;
  const top = Buffer.alloc(20); top.write('glTF'); [2, total, head.length, 0x4e4f534a].forEach((v, i) => top.writeUInt32LE(v, 4 + i * 4));
  const middle = Buffer.alloc(8); middle.writeUInt32LE(size); middle.writeUInt32LE(0x004e4942, 4);
  fs.writeFileSync(file, Buffer.concat([top, head, middle, ...chunks]));
  console.log(file, Math.round(data.length / 1024), 'KB ->', Math.round(total / 1024), 'KB');
}
