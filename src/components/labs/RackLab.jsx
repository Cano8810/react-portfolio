import { useEffect, useMemo, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import Stage3D from '../three/Stage3D';
import { LabFrame, Segmented, Slider } from './ui';
import s from './labs.module.css';

const FILMS = ['#d2b48c', '#33373d', '#8c949e', '#7a4b2e', '#e6e4df', '#4f5a4c', '#a8865a'];

function Rack({ rolls, width, films, dark }) {
  const { invalidate } = useThree();
  useEffect(() => { invalidate(); });
  const gap = 0.36;
  const height = rolls * gap + 0.35;
  const plastic = useMemo(() => new THREE.MeshStandardMaterial({ color: '#cf8a3c', roughness: 0.6 }), []);
  const metal = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c3c7cc', roughness: 0.25, metalness: 0.9 }), []);
  const rail = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const holder = useMemo(() => new THREE.TorusGeometry(0.075, 0.03, 10, 24, Math.PI * 1.35), []);
  const scale = Math.min(1.05, 4.3 / Math.max(height, width + 0.8));
  return (
    <group scale={scale} position={[0, (-height / 2) * scale, 0]}>
      <mesh position={[0, height / 2, -0.26]} receiveShadow>
        <planeGeometry args={[width + 1.6, height + 0.9]} />
        <meshStandardMaterial color={dark ? '#1d1c1a' : '#eceae6'} roughness={0.95} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[(side * width) / 2, 0, 0]}>
          <mesh geometry={rail} material={plastic} scale={[0.1, height, 0.09]} position={[0, height / 2, -0.06]} />
          {[0.12, height - 0.12].map((y) => (
            <group key={y} position={[0, y, -0.15]}>
              <mesh geometry={rail} material={plastic} scale={[0.16, 0.09, 0.22]} />
              <mesh geometry={rail} material={plastic} scale={[0.3, 0.16, 0.035]} position={[side * 0.08, 0, -0.09]} />
            </group>
          ))}
          {Array.from({ length: rolls }, (_, i) => (
            <mesh key={i} geometry={holder} material={plastic} position={[0, 0.35 + i * gap, 0.1]} rotation={[0, Math.PI / 2, 0]} />
          ))}
        </group>
      ))}
      {Array.from({ length: rolls }, (_, i) => (
        <group key={i} position={[0, 0.35 + i * gap, 0.1]} rotation-z={Math.PI / 2}>
          <mesh material={metal}><cylinderGeometry args={[0.045, 0.045, width + 0.16, 20]} /></mesh>
          {films && (
            <mesh>
              <cylinderGeometry args={[0.145, 0.145, width - 0.3, 40]} />
              <meshStandardMaterial color={FILMS[i % FILMS.length]} roughness={0.38} metalness={i % 3 === 1 ? 0.5 : 0.1} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

const TXT = {
  de: { title: 'Wandhalter für Folienrollen', src: 'Vereinfachtes Modell', n: 'Rollen', w: 'Breite', wv: ['schmal', 'mittel', 'breit'], on: 'Mit Folien', off: 'Leer', l: 'Folienrollen anzeigen' },
  en: { title: 'Wall rack for film rolls', src: 'Simplified model', n: 'Rolls', w: 'Width', wv: ['narrow', 'medium', 'wide'], on: 'With film', off: 'Empty', l: 'Show film rolls' },
};

export default function RackLab() {
  const { language } = useLanguage();
  const { theme } = useTheme();
  const t = TXT[language] || TXT.en;
  const [rolls, setRolls] = useState(11);
  const [width, setWidth] = useState(3.4);
  const [films, setFilms] = useState(true);
  return (
    <LabFrame title={t.title} source={t.src}>
      <div className={s.stage}>
        <Stage3D camera={{ position: [3.1, 1.6, 6.6], fov: 38 }} controlProps={{ minAzimuthAngle: -1.3, maxAzimuthAngle: 1.3 }} label={t.title}>
          <Rack rolls={rolls} width={width} films={films} dark={theme === 'dark'} />
        </Stage3D>
      </div>
      <div className={s.controls}>
        <Slider label={t.n} value={rolls} min={4} max={14} onChange={setRolls} />
        <Slider label={t.w} value={width} display={t.wv[width < 2.9 ? 0 : width < 3.8 ? 1 : 2]} min={2.2} max={4.6} step={0.1} onChange={setWidth} />
        <Segmented label={t.l} value={films} onChange={setFilms} options={[[true, t.on], [false, t.off]]} />
      </div>
    </LabFrame>
  );
}
