import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { drillHead } from '../../data/machines';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import Stage3D from '../three/Stage3D';
import FitView from './FitView';
import useDrag from './useDrag';
import { LabFrame, Readout, fmt } from './ui';
import s from './labs.module.css';

/* Four spindle units wait beside the drive. Each one can be dragged onto any free seat.
   As soon as it meshes with the central gear, it turns along. */
const { damp, clamp } = THREE.MathUtils;
const SCALE = 0.0178;
const SEATS = [[40, 0], [0, -40], [-40, 0], [0, 40]];
const TRAY = [[150, 62], [150, -62], [-150, -62], [-150, 62]];
const CATCH = 30;                     // mm around a seat in which a unit snaps in
const LIFT = 52;
const PARTS = ['spindle', 'spindle_gear', 'spindle_bearing_top', 'spindle_bearing_low', 'spindle_nut', 'spindle_seal'];
const DRIVE = ['drive_shaft', 'drive_gear', 'drive_bearing_top', 'drive_bearing_low', 'drive_nut', 'drive_seal'];
const PLATE = ['lid_bottom_back', 'lid_bottom_front'];
const SPINS = /^(spindle|spindle_gear|drive_shaft|drive_gear|spindle_nut|drive_nut)(_\d)?$/;
const Y = new THREE.Vector3(0, 1, 0);
const LIGHTER = { plate: '#7c7f86', black: '#5d6067', rubber: '#3a3b3d', screw: '#6a6d73', seal: '#4a4b4e', socket: '#2a2b2d' };
const turn = new THREE.Quaternion();
const eye = new THREE.Vector3();

const newBench = () => ({ units: TRAY.map(([x, z]) => ({ x, z, y: 0, seat: null, held: false, goal: [x, z] })), angle: 0, speed: 0, wish: 0, wheel: null });

function Gearbox({ bench, dark, onSeats, onSpeed, apiRef }) {
  const { scene } = useGLTF(drillHead.url, false, true);
  const { invalidate, camera } = useThree();
  const startDrag = useDrag();
  const root = useRef();
  const nodes = useRef([]);
  const rings = useRef([]);
  const told = useRef({ at: 0, value: 0 });

  const { base, drive, units, spinners, top } = useMemo(() => {
    const spinners = [];
    const tints = new Map();
    const pick = (names, [ox, oz] = [0, 0], unit = -1) => names.map((name) => {
      const node = scene.getObjectByName(name)?.clone(true);
      if (!node) return null;
      node.traverse((mesh) => {
        if (!mesh.isMesh) return;
        const key = mesh.material.name;
        if (!tints.has(key)) {
          const copy = mesh.material.clone();
          if (dark && LIGHTER[key]) copy.color.set(LIGHTER[key]);
          tints.set(key, copy);
        }
        mesh.material = tints.get(key);
      });
      node.position.x -= ox;
      node.position.z -= oz;
      if (SPINS.test(name)) spinners.push({ node, base: node.quaternion.clone(), unit });
      return node;
    }).filter(Boolean);
    const units = SEATS.map((seat, i) => pick(PARTS.map((name) => `${name}_${i}`), seat, i));
    const base = pick(PLATE);
    const top = Math.max(...base.map((node) => new THREE.Box3().setFromObject(node).max.y));
    return { base, drive: pick(DRIVE), units, spinners, top };
  }, [scene, dark]);

  useEffect(() => { apiRef.current = invalidate; invalidate(); }, [apiRef, invalidate, dark]);

  const tell = () => onSeats(bench.current.units.filter((unit) => unit.seat !== null).length);

  const grab = (i) => (event) => {
    const unit = bench.current.units[i];
    const at = root.current.worldToLocal(event.point.clone());
    const offset = [unit.x - at.x, unit.z - at.z];
    unit.held = true;
    unit.seat = null;
    unit.aim = null;
    tell();
    // Free seat under the unit or under the pointer: the lifted unit hides what it is held over
    const target = (local) => {
      root.current.worldToLocal(eye.copy(camera.position));
      const k = (eye.y - top) / (eye.y - local.y);
      const spots = [unit.goal, [eye.x + (local.x - eye.x) * k, eye.z + (local.z - eye.z) * k]];
      const taken = bench.current.units.map((other) => other.seat);
      const free = SEATS.map(([x, z], seat) => ({ seat, away: Math.min(...spots.map(([a, b]) => Math.hypot(a - x, b - z))) }))
        .filter(({ seat, away }) => !taken.includes(seat) && away < CATCH);
      return free.sort((a, b) => a.away - b.away)[0]?.seat ?? null;
    };
    startDrag(event, {
      height: event.point.y,
      onMove: (p) => {
        const local = root.current.worldToLocal(p.clone());
        unit.goal = [clamp(local.x + offset[0], -190, 190), clamp(local.z + offset[1], -120, 130)];
        unit.aim = target(local);
        invalidate();
      },
      onEnd: () => {
        unit.held = false;
        const seat = unit.aim;
        if (seat !== null) { unit.seat = seat; unit.goal = SEATS[seat]; }
        else if (Math.hypot(...unit.goal) < 118) unit.goal = TRAY[i];     // on the plate, but not on a seat
        tell();
        invalidate();
      },
    });
  };

  // The central gear can be turned by hand
  const crank = (event) => {
    const start = root.current.worldToLocal(event.point.clone());
    let last = Math.atan2(start.x, start.z);
    let time = event.nativeEvent.timeStamp;
    bench.current.wheel = true;
    bench.current.wish = 0;
    onSpeed(0, true);
    startDrag(event, {
      height: event.point.y,
      onMove: (p, e) => {
        const local = root.current.worldToLocal(p.clone());
        const now = Math.atan2(local.x, local.z);
        const step = Math.atan2(Math.sin(now - last), Math.cos(now - last));
        bench.current.angle += step;
        bench.current.speed = clamp(step / Math.max(0.008, (e.timeStamp - time) / 1000), -14, 14);
        last = now;
        time = e.timeStamp;
        invalidate();
      },
      onEnd: () => { bench.current.wheel = null; invalidate(); },
    });
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const b = bench.current;
    let moving = false;
    b.units.forEach((unit, i) => {
      const seated = unit.seat !== null;
      const [gx, gz] = unit.goal;
      unit.x = damp(unit.x, gx, unit.held ? 30 : 11, dt);
      unit.z = damp(unit.z, gz, unit.held ? 30 : 11, dt);
      const off = Math.hypot(unit.x - gx, unit.z - gz);
      // Held units float above the plate, then sink onto their seat
      const height = unit.held || (seated && off > 1.5) ? LIFT : seated ? 0 : 8;
      unit.y = damp(unit.y, height, 12, dt);
      if (off > 0.05 || Math.abs(unit.y - height) > 0.05) moving = true;
      nodes.current[i].position.set(unit.x, unit.y, unit.z);
    });
    if (!b.wheel) {
      b.speed = damp(b.speed, b.wish, b.wish ? 2.4 : 1.1, dt);
      if (!b.wish && Math.abs(b.speed) < 0.02) b.speed = 0;
      b.angle += b.speed * dt;
    } else {
      b.speed = damp(b.speed, 0, 6, dt);
    }
    spinners.forEach(({ node, base: rest, unit }) => {
      const seat = unit < 0 ? null : b.units[unit];
      if (seat && (seat.seat === null || seat.y > 14)) return;
      node.quaternion.copy(turn.setFromAxisAngle(Y, unit < 0 ? b.angle : -b.angle)).multiply(rest);
    });
    const held = b.units.find((unit) => unit.held);
    rings.current.forEach((ring, k) => {
      if (!ring) return;
      ring.visible = !b.units.some((unit) => unit.seat === k);
      ring.material.opacity = held ? (held.aim === k ? 1 : 0.6) : 0.45;
      ring.scale.setScalar(held && held.aim === k ? 1.18 : 1);
    });
    told.current.at += dt;
    if (told.current.at > 0.12 && Math.abs(told.current.value - b.speed) > 0.01) {
      told.current = { at: 0, value: b.speed };
      onSpeed(b.speed);
    }
    if (moving || b.speed || b.wish || b.wheel) state.invalidate();
  });

  const accent = dark ? '#d2b48c' : '#8a5a1c';
  return (
    <group ref={root} scale={SCALE} position-y={-0.25}>
      {base.map((node) => <primitive key={node.uuid} object={node} />)}
      <group onPointerDown={crank}>{drive.map((node) => <primitive key={node.uuid} object={node} />)}</group>
      {units.map((parts, i) => (
        <group key={i} ref={(el) => { nodes.current[i] = el; }} position={[bench.current.units[i].x, bench.current.units[i].y, bench.current.units[i].z]} onPointerDown={grab(i)}>
          {parts.map((node) => <primitive key={node.uuid} object={node} />)}
          <mesh visible={false}><cylinderGeometry args={[21, 21, 100, 12]} /></mesh>
        </group>
      ))}
      {SEATS.map(([x, z], k) => (
        <mesh key={k} ref={(el) => { rings.current[k] = el; }} rotation-x={-Math.PI / 2} position={[x, top + 0.6, z]}>
          <ringGeometry args={[15.5, 18.5, 48]} />
          <meshBasicMaterial color={accent} transparent toneMapped={false} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

const TXT = {
  de: { title: 'Vier Spindeln, ein Antrieb', src: '3D-Modell des Bohrkopfs, 32 Zähne je Rad', hint: 'Ziehen Sie die vier Spindeln auf die markierten Sitze. Drehen Sie dann das mittlere Zahnrad mit der Maus oder dem Finger, oder starten Sie den Motor.', next: 'Spindel einsetzen', apart: 'Zerlegen', on: 'Motor starten', off: 'Motor stoppen', seats: 'Spindeln eingesetzt', drive: 'Antrieb', spindle: 'Spindeln', unit: 'U/min' },
  en: { title: 'Four spindles, one drive', src: '3D model of the drill head, 32 teeth per gear', hint: 'Drag the four spindles onto the marked seats. Then turn the central gear with the mouse or your finger, or start the motor.', next: 'Insert a spindle', apart: 'Take apart', on: 'Start motor', off: 'Stop motor', seats: 'spindles in place', drive: 'drive', spindle: 'spindles', unit: 'rpm' },
  tr: { title: 'Dört mil, tek tahrik', src: 'Matkap başlığının 3B modeli, dişli başına 32 diş', hint: 'Dört mili işaretli yuvalara sürükleyin. Sonra ortadaki dişliyi fareyle veya parmağınızla çevirin ya da motoru çalıştırın.', next: 'Mil yerleştir', apart: 'Sök', on: 'Motoru çalıştır', off: 'Motoru durdur', seats: 'yerleştirilen mil', drive: 'tahrik', spindle: 'miller', unit: 'dev/dk' },
};

export default function GearLab() {
  const { language } = useLanguage();
  const { theme } = useTheme();
  const t = TXT[language] || TXT.en;
  const bench = useRef(null);
  bench.current ||= newBench();
  const api = useRef(null);
  const [seats, setSeats] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [motor, setMotor] = useState(false);

  const insert = () => {
    const { units } = bench.current;
    const unit = units.find((u) => u.seat === null && !u.held);
    if (!unit) return;
    // The nearest free seat
    const seat = SEATS.map((_, k) => k).filter((k) => !units.some((u) => u.seat === k)).sort((a, b) => Math.hypot(unit.x - SEATS[a][0], unit.z - SEATS[a][1]) - Math.hypot(unit.x - SEATS[b][0], unit.z - SEATS[b][1]))[0];
    unit.seat = seat;
    unit.goal = SEATS[seat];
    setSeats(units.filter((u) => u.seat !== null).length);
    api.current?.();
  };
  const run = (on) => { bench.current.wish = on ? 3.2 : 0; setMotor(on); api.current?.(); };
  const apart = () => {
    bench.current.units.forEach((unit, i) => { unit.seat = null; unit.goal = TRAY[i]; });
    setSeats(0);
    run(false);
  };
  const rpm = Math.round((speed * 60) / (2 * Math.PI));

  return (
    <LabFrame title={t.title} source={t.src}>
      <div className={s.stage}>
        <Stage3D camera={{ position: [0, 4.4, 5.6], fov: 40 }} controlProps={{ maxPolarAngle: Math.PI / 2.1 }} label={t.title}>
          <FitView aspect={1.3} />
          <Gearbox bench={bench} dark={theme === 'dark'} onSeats={setSeats} onSpeed={(value, byHand) => { setSpeed(value); if (byHand) setMotor(false); }} apiRef={api} />
        </Stage3D>
      </div>
      <div className={s.controls}>
        <p className={s.hint}>{t.hint}</p>
        <button type="button" className={`${s.button} ${s.primary}`} onClick={seats < 4 ? insert : apart}>{seats < 4 ? t.next : t.apart}</button>
        <button type="button" className={s.button} aria-pressed={motor} onClick={() => run(!motor)}>{motor ? t.off : t.on}</button>
        <div className={s.readouts}>
          <Readout label={t.seats}><span role="status">{seats} / 4</span></Readout>
          <Readout label={t.drive}>{fmt(rpm, language)} {t.unit}</Readout>
          <Readout label={t.spindle}>{fmt(seats ? -rpm || 0 : 0, language)} {t.unit}</Readout>
        </div>
      </div>
    </LabFrame>
  );
}
