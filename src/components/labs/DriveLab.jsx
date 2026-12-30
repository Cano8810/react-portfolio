import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import Stage3D from '../three/Stage3D';
import { modelUrl } from '../../data/models';
import { CELL, FIELD, MAP, ROBOT, drive, free, plan, scan } from './driveModel';
import FitView from './FitView';
import useDrag from './useDrag';
import { LabFrame, Readout, fmt } from './ui';
import s from './labs.module.css';

const RAYS = 360;                      // every second one is drawn
const SCALE = 0.0013;                  // the Blender model is in millimetres
const TALL = 0.26;
const START = () => [
  { x: -0.35, z: 0.35, w: 0.36, d: 0.36 },
  { x: 0.55, z: -0.35, w: 0.3, d: 0.62 },
  { x: -0.6, z: -0.75, w: 0.62, d: 0.26 },
];
/* Black parts would vanish on the dark field */
const LIGHTER = { plate: '#8d9097', black: '#74777e', rubber: '#4b4d52', screw: '#8d9097', seal: '#5a5c61', socket: '#3a3b40' };
const X = new THREE.Vector3(1, 0, 0);
const dummy = new THREE.Object3D();
const turn = new THREE.Quaternion();

const newRun = () => ({ pose: { x: -1.1, z: 1.1, a: 2.4 }, boxes: START(), target: [1, 0.85], path: null, stale: true, map: new Uint8Array(MAP * MAP), clock: 1, left: 0, right: 0, say: 0 });

function Field({ run, dark, onStatus, apiRef }) {
  const { scene } = useGLTF(modelUrl('robot'), false, true);
  const { invalidate } = useThree();
  const startDrag = useDrag();
  const robot = useRef();
  const cells = useRef();
  const flag = useRef();
  const crates = useRef([]);

  const { model, lift, wheels } = useMemo(() => {
    const model = scene.clone(true);
    model.traverse((mesh) => {
      if (!mesh.isMesh || !dark || !LIGHTER[mesh.material.name]) return;
      mesh.material = mesh.material.clone();
      mesh.material.color.set(LIGHTER[mesh.material.name]);
    });
    const wheels = ['wheel_l', 'wheel_r'].map((name) => { const node = model.getObjectByName(name); return { node, base: node.quaternion.clone() }; });
    return { model, wheels, lift: -new THREE.Box3().setFromObject(model).min.y };
  }, [scene, dark]);

  const rays = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAYS * 3), 3));
    return geometry;
  }, []);
  const route = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 3), 3));
    return geometry;
  }, []);
  useEffect(() => () => { rays.dispose(); route.dispose(); }, [rays, route]);
  useEffect(() => { apiRef.current = invalidate; invalidate(); }, [apiRef, invalidate, dark]);

  const drawMap = (sim) => {
    let n = 0;
    for (let k = 0; k < sim.map.length && n < 3000; k += 1) {
      if (!sim.map[k]) continue;
      dummy.position.set(((k % MAP) + 0.5) * CELL - FIELD / 2, 0.05, (Math.floor(k / MAP) + 0.5) * CELL - FIELD / 2);
      dummy.updateMatrix();
      cells.current.setMatrixAt(n, dummy.matrix);
      n += 1;
    }
    cells.current.count = n;
    cells.current.instanceMatrix.needsUpdate = true;
  };

  useFrame((_, delta) => {
    const sim = run.current;
    const dt = Math.min(delta, 0.05);
    if (sim.stale) {
      sim.stale = false;
      sim.path = plan([sim.pose.x, sim.pose.z], sim.target, sim.boxes);
      sim.blocked = !sim.path;
      sim.path ||= [];
    }
    const { v, w } = drive(sim.pose, sim.path, dt);
    sim.left += ((v - w * 0.08) / 0.039) * dt;
    sim.right += ((v + w * 0.08) / 0.039) * dt;
    wheels.forEach(({ node, base }, i) => node.quaternion.copy(turn.setFromAxisAngle(X, i ? sim.right : sim.left)).multiply(base));
    const { x, z, a } = sim.pose;
    robot.current.position.set(x, 0, z);
    robot.current.rotation.y = a;
    flag.current.position.set(sim.target[0], 0, sim.target[1]);
    crates.current.forEach((crate, i) => crate?.position.set(sim.boxes[i].x, TALL / 2, sim.boxes[i].z));

    sim.clock += dt;
    if (sim.clock > 0.09) {
      sim.clock = 0;
      const ends = scan(sim.map, x, z, a, sim.boxes, RAYS);
      const pos = rays.attributes.position;
      for (let i = 0; i < RAYS; i += 2) {
        const [ex, ez] = [ends[i * 2], ends[i * 2 + 1]];
        const near = 0.2 / Math.max(0.2, Math.hypot(ex - x, ez - z));      // leaves the robot itself clear
        pos.setXYZ(i, x + (ex - x) * near, 0.21, z + (ez - z) * near);
        pos.setXYZ(i + 1, ex, 0.21, ez);
      }
      pos.needsUpdate = true;
      drawMap(sim);
    }
    const line = route.attributes.position;
    line.setXYZ(0, x, 0.012, z);
    sim.path.slice(0, 62).forEach(([px, pz], i) => line.setXYZ(i + 1, px, 0.012, pz));
    route.setDrawRange(0, sim.path.length ? Math.min(63, sim.path.length + 1) : 0);
    line.needsUpdate = true;

    let rest = 0;
    let from = [x, z];
    sim.path.forEach((p) => { rest += Math.hypot(p[0] - from[0], p[1] - from[1]); from = p; });
    sim.say -= dt;
    const state = sim.blocked ? 'blocked' : sim.path.length ? 'driving' : 'arrived';
    if (sim.say <= 0 || state !== sim.last) {
      sim.say = 0.2;
      sim.last = state;
      let seen = 0;
      for (let k = 0; k < sim.map.length; k += 1) seen += sim.map[k];
      onStatus({ state, rest, speed: v, seen });
    }
    if (sim.path.length || sim.clock > 0) invalidate();
  });

  const send = (event) => {
    if (event.delta > 6) return;
    event.stopPropagation();
    const edge = FIELD / 2 - ROBOT;
    run.current.target = [THREE.MathUtils.clamp(event.point.x, -edge, edge), THREE.MathUtils.clamp(event.point.z, -edge, edge)];
    run.current.stale = true;
    invalidate();
  };

  const grab = (i) => (event) => {
    const box = run.current.boxes[i];
    const offset = [box.x - event.point.x, box.z - event.point.z];
    startDrag(event, {
      height: event.point.y,
      onMove: (p) => {
        const x = THREE.MathUtils.clamp(p.x + offset[0], -FIELD / 2 + box.w / 2, FIELD / 2 - box.w / 2);
        const z = THREE.MathUtils.clamp(p.z + offset[1], -FIELD / 2 + box.d / 2, FIELD / 2 - box.d / 2);
        const { pose } = run.current;
        if (!free(pose.x, pose.z, [{ ...box, x, z }], ROBOT)) return;       // never onto the robot
        box.x = x;
        box.z = z;
        run.current.stale = true;
        invalidate();
      },
    });
  };

  const wall = dark ? '#3a3b40' : '#c9cacd';
  const accent = dark ? '#d2b48c' : '#8a5a1c';
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} onClick={send}>
        <planeGeometry args={[FIELD, FIELD]} />
        <meshStandardMaterial color={dark ? '#1f2023' : '#f1f1f2'} roughness={0.95} />
      </mesh>
      <gridHelper args={[FIELD, 6, dark ? '#3a3b40' : '#c9cacd', dark ? '#2b2c30' : '#dfe0e2']} position-y={0.002} />
      {[[0, -1, 1], [0, 1, 1], [-1, 0, 0], [1, 0, 0]].map(([wx, wz, flat], i) => (
        <mesh key={i} position={[wx * (FIELD / 2 + 0.02), 0.045, wz * (FIELD / 2 + 0.02)]}>
          <boxGeometry args={flat ? [FIELD + 0.08, 0.09, 0.04] : [0.04, 0.09, FIELD]} />
          <meshStandardMaterial color={wall} roughness={0.7} />
        </mesh>
      ))}
      {run.current.boxes.map((box, i) => (
        <mesh key={i} ref={(el) => { crates.current[i] = el; }} position={[box.x, TALL / 2, box.z]} onPointerDown={grab(i)} onClick={(e) => e.stopPropagation()}>
          <boxGeometry args={[box.w, TALL, box.d]} />
          <meshStandardMaterial color={dark ? '#6d7077' : '#8d9097'} roughness={0.55} metalness={0.2} />
        </mesh>
      ))}
      <instancedMesh ref={cells} args={[undefined, undefined, 3000]} frustumCulled={false}>
        <boxGeometry args={[CELL * 0.8, 0.1, CELL * 0.8]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </instancedMesh>
      <lineSegments geometry={rays} frustumCulled={false}>
        <lineBasicMaterial color={accent} transparent opacity={dark ? 0.2 : 0.16} depthWrite={false} />
      </lineSegments>
      <line geometry={route} frustumCulled={false}>
        <lineBasicMaterial color={dark ? '#f2f2f2' : '#18191c'} />
      </line>
      <group ref={flag}>
        <mesh rotation-x={-Math.PI / 2} position-y={0.008}>
          <ringGeometry args={[0.1, 0.13, 40]} />
          <meshBasicMaterial color={dark ? '#f2f2f2' : '#18191c'} toneMapped={false} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={0.008}>
          <circleGeometry args={[0.03, 24]} />
          <meshBasicMaterial color={dark ? '#f2f2f2' : '#18191c'} toneMapped={false} />
        </mesh>
      </group>
      <group ref={robot}><primitive object={model} scale={SCALE} position-y={lift * SCALE} /></group>
    </>
  );
}

const TXT = {
  de: { title: 'Autonom ans Ziel', src: 'Vereinfachte Simulation, rechnet live', hint: 'Tippen oder klicken Sie auf das Feld, um ein Ziel zu setzen. Verschieben Sie die Blöcke, auch während der Fahrt: Der Roboter plant sofort neu, und seine LiDAR-Karte wächst mit.', random: 'Zufälliges Ziel', reset: 'Neu beginnen', status: 'Zustand', driving: 'fährt', arrived: 'am Ziel', blocked: 'kein Weg frei', rest: 'Restweg', speed: 'Geschwindigkeit', seen: 'Kartenzellen belegt' },
  en: { title: 'Driving to the target on its own', src: 'Simplified simulation, computed live', hint: 'Tap or click the field to set a target. Move the blocks, even while it drives: the robot replans at once and its LiDAR map grows along the way.', random: 'Random target', reset: 'Start over', status: 'state', driving: 'driving', arrived: 'arrived', blocked: 'no free path', rest: 'distance left', speed: 'speed', seen: 'occupied map cells' },
  tr: { title: 'Hedefe otonom sürüş', src: 'Sadeleştirilmiş simülasyon, canlı hesaplanır', hint: 'Hedef belirlemek için alana dokunun veya tıklayın. Blokları sürüş sırasında bile taşıyın: robot yolunu hemen yeniden planlar, LiDAR haritası da büyür.', random: 'Rastgele hedef', reset: 'Baştan başla', status: 'durum', driving: 'sürüyor', arrived: 'hedefte', blocked: 'yol kapalı', rest: 'kalan yol', speed: 'hız', seen: 'dolu harita hücresi' },
};

export default function DriveLab() {
  const { language } = useLanguage();
  const { theme } = useTheme();
  const t = TXT[language] || TXT.en;
  const run = useRef(null);
  run.current ||= newRun();
  const api = useRef(null);
  const [status, setStatus] = useState({ state: 'driving', rest: 0, speed: 0, seen: 0 });

  const random = () => {
    const sim = run.current;
    for (let i = 0; i < 80; i += 1) {
      const spot = [Math.random() * 2.6 - 1.3, Math.random() * 2.6 - 1.3];
      if (free(...spot, sim.boxes) && Math.hypot(spot[0] - sim.pose.x, spot[1] - sim.pose.z) > 1) { sim.target = spot; break; }
    }
    sim.stale = true;
    api.current?.();
  };
  const reset = () => { Object.assign(run.current, newRun()); api.current?.(); };

  return (
    <LabFrame title={t.title} source={t.src}>
      <div className={s.stage} data-drive="">
        <Stage3D camera={{ position: [0.3, 3, 2.9], fov: 42 }} controlProps={{ maxPolarAngle: Math.PI / 2.3 }} label={t.title}>
          <FitView aspect={1.4} />
          <Field run={run} dark={theme === 'dark'} onStatus={setStatus} apiRef={api} />
        </Stage3D>
      </div>
      <div className={s.controls}>
        <p className={s.hint}>{t.hint}</p>
        <button type="button" className={`${s.button} ${s.primary}`} onClick={random}>{t.random}</button>
        <button type="button" className={s.button} onClick={reset}>{t.reset}</button>
        <div className={s.readouts}>
          <Readout label={t.status}><span role="status">{t[status.state]}</span></Readout>
          <Readout label={t.rest}>{fmt(status.rest, language, 2)} m</Readout>
          <Readout label={t.speed}>{fmt(status.speed, language, 2)} m/s</Readout>
          <Readout label={t.seen}>{fmt(status.seen, language)}</Readout>
        </div>
      </div>
    </LabFrame>
  );
}
