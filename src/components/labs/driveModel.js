/* Field, laser scanner, map and path planning of the driving experiment. Units: metres, origin in the
   middle of the field. Obstacles are boxes { x, z, w, d }. */
export const FIELD = 3;
const HALF = FIELD / 2;
export const ROBOT = 0.17;                // radius that has to stay free
export const CELL = 0.03;
export const MAP = Math.round(FIELD / CELL);
const STEP = 0.06;
const N = Math.round(FIELD / STEP);

/** Distance from a point along a direction to the next wall or box. */
export function cast(x, z, dx, dz, boxes) {
  let best = Math.min(dx > 0 ? (HALF - x) / dx : dx < 0 ? (-HALF - x) / dx : 99, dz > 0 ? (HALF - z) / dz : dz < 0 ? (-HALF - z) / dz : 99);
  for (const b of boxes) {
    const ax = (b.x - b.w / 2 - x) / (dx || 1e-9);
    const bx = (b.x + b.w / 2 - x) / (dx || 1e-9);
    const az = (b.z - b.d / 2 - z) / (dz || 1e-9);
    const bz = (b.z + b.d / 2 - z) / (dz || 1e-9);
    const near = Math.max(Math.min(ax, bx), Math.min(az, bz));
    const far = Math.min(Math.max(ax, bx), Math.max(az, bz));
    if (near <= far && near > 0 && near < best) best = near;
  }
  return best;
}

/** One turn of the scanner: marks free cells along every ray and the cell that was hit. */
export function scan(map, x, z, heading, boxes, rays = 180) {
  const ends = new Float32Array(rays * 2);
  const index = (v) => Math.min(MAP - 1, Math.max(0, Math.floor((v + HALF) / CELL)));
  const hits = [];
  for (let i = 0; i < rays; i += 1) {
    const a = heading + (i / rays) * Math.PI * 2;
    const dx = Math.sin(a);
    const dz = Math.cos(a);
    const far = cast(x, z, dx, dz, boxes);
    for (let r = 0.1; r < far - CELL * 1.6; r += CELL) map[index(z + dz * r) * MAP + index(x + dx * r)] = 0;
    ends[i * 2] = x + dx * far;
    ends[i * 2 + 1] = z + dz * far;
    hits.push(index(ends[i * 2 + 1]) * MAP + index(ends[i * 2]));
  }
  hits.forEach((k) => { map[k] = 1; });
  return ends;
}

export const free = (x, z, boxes, margin = ROBOT) =>
  Math.abs(x) <= HALF - margin && Math.abs(z) <= HALF - margin &&
  boxes.every((b) => Math.hypot(Math.max(0, Math.abs(x - b.x) - b.w / 2), Math.max(0, Math.abs(z - b.z) - b.d / 2)) >= margin);

const clear = (a, b, boxes) => {
  const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.03);
  for (let i = 1; i < steps; i += 1) if (!free(a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps, boxes)) return false;
  return true;
};

/** A* on a 6 cm grid, afterwards every detour with a free line of sight is cut. Null: no way. */
export function plan(from, to, boxes) {
  if (!free(to[0], to[1], boxes)) return null;
  const at = (k) => [(k % N + 0.5) * STEP - HALF, (Math.floor(k / N) + 0.5) * STEP - HALF];
  const key = ([x, z]) => Math.min(N - 1, Math.max(0, Math.floor((z + HALF) / STEP))) * N + Math.min(N - 1, Math.max(0, Math.floor((x + HALF) / STEP)));
  const open = new Uint8Array(N * N);
  for (let k = 0; k < N * N; k += 1) open[k] = free(...at(k), boxes) ? 1 : 0;
  const start = key(from);
  const goal = key(to);
  open[start] = 1;
  open[goal] = 1;
  const cost = new Float32Array(N * N).fill(Infinity);
  const rank = new Float32Array(N * N).fill(Infinity);
  const parent = new Int32Array(N * N).fill(-1);
  const done = new Uint8Array(N * N);
  const guess = (k) => Math.hypot((k % N) - (goal % N), Math.floor(k / N) - Math.floor(goal / N));
  const queue = [start];
  cost[start] = 0;
  rank[start] = guess(start);
  while (queue.length) {
    let pick = 0;
    for (let i = 1; i < queue.length; i += 1) if (rank[queue[i]] < rank[queue[pick]]) pick = i;
    const k = queue.splice(pick, 1)[0];
    if (k === goal) break;
    if (done[k]) continue;
    done[k] = 1;
    const cx = k % N;
    const cz = Math.floor(k / N);
    for (let dz = -1; dz <= 1; dz += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const x = cx + dx;
        const z = cz + dz;
        if ((!dx && !dz) || x < 0 || z < 0 || x >= N || z >= N) continue;
        const next = z * N + x;
        if (!open[next] || done[next] || (dx && dz && (!open[cz * N + x] || !open[z * N + cx]))) continue;
        const c = cost[k] + Math.hypot(dx, dz);
        if (c >= cost[next]) continue;
        cost[next] = c;
        rank[next] = c + guess(next);
        parent[next] = k;
        queue.push(next);
      }
    }
  }
  if (goal !== start && parent[goal] < 0) return null;
  const raw = [to];
  for (let k = parent[goal]; k >= 0 && k !== start; k = parent[k]) raw.unshift(at(k));
  const path = [];
  let here = from;
  while (raw.length) {
    let i = raw.length - 1;
    while (i > 0 && !clear(here, raw[i], boxes)) i -= 1;
    here = raw[i];
    path.push(here);
    raw.splice(0, i + 1);
  }
  return path;
}

/** Moves the robot by one time step: turn towards the next point, drive faster the better the heading. */
export function drive(pose, path, dt) {
  if (!path.length) return { v: 0, w: 0 };
  const [tx, tz] = path[0];
  const distance = Math.hypot(tx - pose.x, tz - pose.z);
  if (distance < (path.length > 1 ? 0.05 : 0.015)) {
    path.shift();
    return { v: 0, w: 0 };
  }
  let error = Math.atan2(tx - pose.x, tz - pose.z) - pose.a;
  error = Math.atan2(Math.sin(error), Math.cos(error));
  const w = Math.max(-2.8, Math.min(2.8, error * 5));
  const v = Math.abs(error) > 0.35 ? 0 : Math.min(0.55, distance * 2.2 + 0.05) * Math.cos(error);
  pose.a += w * dt;
  pose.x += Math.sin(pose.a) * v * dt;
  pose.z += Math.cos(pose.a) * v * dt;
  return { v, w };
}
