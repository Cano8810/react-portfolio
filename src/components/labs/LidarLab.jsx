import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import Stage3D from '../three/Stage3D';
import { LabFrame, Readout, Segmented, Slider, fmt } from './ui';
import s from './labs.module.css';

const FIELD = 3; // metres

function Scans({ scans, shown, world, dark }) {
  const { invalidate } = useThree();
  const mix = useRef(world ? 1 : 0);
  const robots = useRef([]);

  const data = useMemo(() => {
    const count = scans.reduce((n, scan) => n + scan.p.length / 2, 0);
    const a = new Float32Array(count * 2); // map frame
    const b = new Float32Array(count * 2); // as the sensor sees it, drawn around the centre of the field
    const ends = [];
    let k = 0;
    scans.forEach((scan) => {
      const angle = (-scan.a * Math.PI) / 180;
      const [c, si] = [Math.cos(angle), Math.sin(angle)];
      for (let i = 0; i < scan.p.length; i += 2) {
        const x = scan.p[i] / 1000;
        const y = scan.p[i + 1] / 1000;
        a[k] = x;
        a[k + 1] = y;
        b[k] = (x - scan.x) * c - (y - scan.y) * si + FIELD / 2;
        b[k + 1] = (x - scan.x) * si + (y - scan.y) * c + FIELD / 2;
        k += 2;
      }
      ends.push(k / 2);
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 6), 3));
    const colors = new Float32Array(count * 6);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 20);
    return { a, b, ends, count, geometry, colors };
  }, [scans]);
  useEffect(() => () => data.geometry.dispose(), [data]);

  /* Newest scan bright, older ones calmer */
  useEffect(() => {
    const fresh = new THREE.Color(dark ? '#ffd9a0' : '#8a4f08');
    const old = new THREE.Color(dark ? '#a97c43' : '#b98a4a');
    let scan = 0;
    for (let i = 0; i < data.count; i += 1) {
      if (i >= data.ends[scan]) scan += 1;
      const c = scan === shown - 1 ? fresh : old;
      const f = dark ? 0.25 : 1;
      c.toArray(data.colors, i * 6);
      data.colors[i * 6 + 3] = c.r * f;
      data.colors[i * 6 + 4] = c.g * f;
      data.colors[i * 6 + 5] = c.b * f;
    }
    data.geometry.attributes.color.needsUpdate = true;
    data.geometry.setDrawRange(0, data.ends[shown - 1] * 2);
    invalidate();
  }, [data, shown, dark, world, invalidate]);

  const drawn = useRef(-1);
  useFrame((_, delta) => {
    const target = world ? 1 : 0;
    mix.current = THREE.MathUtils.damp(mix.current, target, 4.5, Math.min(delta, 0.05));
    if (Math.abs(mix.current - target) < 0.001) mix.current = target;
    const m = mix.current;
    if (m === drawn.current) return;
    drawn.current = m;
    const pos = data.geometry.attributes.position;
    for (let i = 0; i < data.count; i += 1) {
      const x = data.b[i * 2] + (data.a[i * 2] - data.b[i * 2]) * m - FIELD / 2;
      const z = -(data.b[i * 2 + 1] + (data.a[i * 2 + 1] - data.b[i * 2 + 1]) * m - FIELD / 2);
      pos.setXYZ(i * 2, x, 0.32, z);
      pos.setXYZ(i * 2 + 1, x, 0, z);
    }
    pos.needsUpdate = true;
    scans.forEach((scan, i) => {
      const node = robots.current[i];
      if (!node) return;
      node.position.set((scan.x - FIELD / 2) * m, 0, -(scan.y - FIELD / 2) * m);
      node.rotation.y = ((scan.a * Math.PI) / 180) * m;
    });
    if (m !== target) invalidate();
  });

  return (
    <>
      <lineSegments geometry={data.geometry}>
        <lineBasicMaterial vertexColors transparent opacity={dark ? 0.9 : 0.75} />
      </lineSegments>
      {scans.slice(0, shown).map((scan, i) => (
        <group key={i} ref={(node) => { robots.current[i] = node; if (node) { node.position.set((scan.x - FIELD / 2) * mix.current, 0, -(scan.y - FIELD / 2) * mix.current); node.rotation.y = ((scan.a * Math.PI) / 180) * mix.current; } }}>
          <mesh position-y={0.05}>
            <cylinderGeometry args={[0.07, 0.07, 0.1, 28]} />
            <meshStandardMaterial color={i === shown - 1 ? '#5b8fd6' : '#77746f'} roughness={0.5} />
          </mesh>
          <mesh position={[0.11, 0.05, 0]} rotation-z={-Math.PI / 2}>
            <coneGeometry args={[0.04, 0.09, 16]} />
            <meshStandardMaterial color={i === shown - 1 ? '#5b8fd6' : '#77746f'} roughness={0.5} />
          </mesh>
        </group>
      ))}
      <gridHelper args={[FIELD, 6, dark ? '#3d3b38' : '#cbc9c5', dark ? '#262523' : '#e0dfdc']} position-y={-0.002} />
    </>
  );
}

const TXT = {
  de: { title: 'LiDAR-Karte des Spielfelds', src: 'Eigene Messdaten, zehn Scans', view: 'Koordinatensystem', sensor: 'Sicht des Sensors', world: 'Weltkoordinaten', n: 'Scans', pts: 'Messpunkte im Bild', pose: 'Pose des letzten Scans', load: 'Messdaten werden geladen', err: 'Die Messdaten konnten nicht geladen werden.' },
  en: { title: 'LiDAR map of the field', src: 'Our own measurements, ten scans', view: 'Coordinate system', sensor: 'Sensor view', world: 'World coordinates', n: 'Scans', pts: 'points shown', pose: 'pose of the latest scan', load: 'Loading measurements', err: 'The measurements could not be loaded.' },
};

export default function LidarLab() {
  const { language } = useLanguage();
  const { theme } = useTheme();
  const t = TXT[language] || TXT.en;
  const [scans, setScans] = useState(null);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(10);
  const [world, setWorld] = useState(false);

  useEffect(() => {
    let alive = true;
    let timer;
    fetch('/cases/lidar.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((json) => {
        if (!alive) return;
        setScans(json);
        timer = setTimeout(() => setWorld(true), 1400);
      })
      .catch(() => alive && setFailed(true));
    return () => { alive = false; clearTimeout(timer); };
  }, []);

  const last = scans?.[shown - 1];
  const points = scans ? scans.slice(0, shown).reduce((n, scan) => n + scan.p.length / 2, 0) : 0;
  return (
    <LabFrame title={t.title} source={t.src}>
      <div className={s.stage}>
        {scans ? (
          <Stage3D camera={{ position: [0.6, 3.1, 3.3], fov: 42 }} controlProps={{ maxPolarAngle: Math.PI / 2.15 }} label={t.title}>
            <Scans scans={scans} shown={shown} world={world} dark={theme === 'dark'} />
          </Stage3D>
        ) : (
          <div className={s.poster}>{failed ? t.err : t.load}</div>
        )}
      </div>
      <div className={s.controls}>
        <Segmented label={t.view} value={world} onChange={setWorld} options={[[false, t.sensor], [true, t.world]]} />
        <Slider label={t.n} value={shown} min={1} max={10} onChange={setShown} />
        <div className={s.readouts}>
          <Readout label={t.pts}>{fmt(points, language)}</Readout>
          {last && <Readout label={t.pose}>{fmt(last.x, language, 1)} m, {fmt(last.y, language, 1)} m, {last.a}°</Readout>}
        </div>
      </div>
    </LabFrame>
  );
}
