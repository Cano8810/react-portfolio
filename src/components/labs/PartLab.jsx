import { useEffect, useMemo, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { IconAlertTriangle, IconCheck } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import Stage3D from '../three/Stage3D';
import { LabFrame, fmt } from './ui';
import s from './labs.module.css';

/* Plate 150 mm, rebuilt from the CAD view. Three 18 mm holes, pocket with a curved floor. */
const HALF = 75;
const T = 30;
const HOLES = { corner: [-55, 52], a: [-41, 0], b: [41, 0] };

const outline = (notch) => {
  const r = 12;
  const h = HALF;
  const shape = new THREE.Shape();
  shape.moveTo(-h + r, -h);
  if (notch) { shape.lineTo(-4, -h); shape.lineTo(-4, -h + 6); shape.lineTo(4, -h + 6); shape.lineTo(4, -h); }
  shape.lineTo(h - r, -h);
  shape.absarc(h - r, -h + r, r, -Math.PI / 2, 0);
  shape.lineTo(h, h - r);
  shape.absarc(h - r, h - r, r, 0, Math.PI / 2);
  if (notch) { shape.lineTo(4, h); shape.lineTo(4, h - 6); shape.lineTo(-4, h - 6); shape.lineTo(-4, h); }
  shape.lineTo(-h + r, h);
  shape.absarc(-h + r, h - r, r, Math.PI / 2, Math.PI);
  shape.lineTo(-h, -h + r);
  shape.absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5);
  Object.values(HOLES).forEach(([x, y]) => {
    const hole = new THREE.Path();
    hole.absarc(x, y, 9, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  });
  return shape;
};

const pocketPath = () => {
  const [w, l, r] = [25, 42, 8];
  const path = new THREE.Path();
  path.moveTo(-w + r, -l);
  path.lineTo(w - r, -l);
  path.absarc(w - r, -l + r, r, -Math.PI / 2, 0);
  path.lineTo(w, l - r);
  path.absarc(w - r, l - r, r, 0, Math.PI / 2);
  path.lineTo(-w + r, l);
  path.absarc(-w + r, l - r, r, Math.PI / 2, Math.PI);
  path.lineTo(-w, -l + r);
  path.absarc(-w + r, -l + r, r, Math.PI, Math.PI * 1.5);
  return path;
};

function Part({ feature, colour }) {
  const { invalidate } = useThree();
  const geo = useMemo(() => {
    const opts = { bevelEnabled: false, curveSegments: 32 };
    const low = new THREE.ExtrudeGeometry(outline(false), { ...opts, depth: 8 });
    const upperShape = outline(true);
    upperShape.holes.push(pocketPath());
    const up = new THREE.ExtrudeGeometry(upperShape, { ...opts, depth: T - 8 });
    up.translate(0, 0, 8);
    const floor = new THREE.PlaneGeometry(50, 84, 1, 48);
    const pos = floor.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const v = pos.getY(i) / 42;
      pos.setZ(i, 9 + 15 * v * v + 3 * Math.sin(v * Math.PI));
    }
    floor.computeVertexNormals();
    return { low, up, floor, top: new THREE.ShapeGeometry(upperShape, 32), bore: new THREE.CylinderGeometry(9.2, 9.2, T + 0.6, 40, 1, true), rim: new THREE.TorusGeometry(10.4, 1, 12, 48), thread: new THREE.CircleGeometry(3.4, 24) };
  }, []);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);
  useEffect(() => { invalidate(); }, [feature, colour, invalidate]);

  const mark = <meshBasicMaterial color={colour} side={THREE.DoubleSide} />;
  const bore = (key) => (
    <group position={[...HOLES[key], 0]}>
      <mesh geometry={geo.bore} rotation-x={Math.PI / 2} position-z={T / 2}>{mark}</mesh>
      <mesh geometry={geo.rim} position-z={T}>{mark}</mesh>
    </group>
  );
  return (
    <group scale={0.026} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, 0]}>
      {[geo.low, geo.up, geo.floor].map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#b4b9bf" metalness={0.85} roughness={i === 2 ? 0.22 : 0.36} side={i === 2 ? THREE.DoubleSide : THREE.FrontSide} />
        </mesh>
      ))}
      {[-22, 22].map((y) => (
        <mesh key={y} geometry={geo.thread} position={[HALF + 0.2, y, 15]} rotation-y={Math.PI / 2}><meshBasicMaterial color="#2a2a2b" /></mesh>
      ))}
      {feature === 'flat' && <mesh geometry={geo.top} position-z={T + 0.3}><meshBasicMaterial color={colour} transparent opacity={0.55} /></mesh>}
      {feature === 'dist' && (
        <group position-z={T + 8}>
          <mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[0.9, 0.9, 82, 12]} />{mark}</mesh>
          {[-41, 41].map((x) => <mesh key={x} position={[x, 0, -5]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.9, 0.9, 16, 12]} />{mark}</mesh>)}
        </group>
      )}
      {feature === 'round' && <group position={[...HOLES.corner, 0]}>{[8, 16, 24, 30].map((z) => <mesh key={z} geometry={geo.rim} scale={z === 30 ? 1 : 0.88} position-z={z}>{mark}</mesh>)}</group>}
      {feature === 'cyl' && bore('corner')}
      {feature === 'h7a' && bore('a')}
      {feature === 'h7b' && bore('b')}
    </group>
  );
}

const TXT = {
  de: { title: 'Prüfmerkmale am Frästeil', src: 'Messwerte Zeiss MICURA, 04.07.2024', ok: 'in Toleranz', bad: 'zu groß', note: 'Vereinfachtes Modell nach unserer CAD-Ansicht, Merkmale schematisch zugeordnet. Zwei weitere Merkmale lagen ebenfalls in der Toleranz.' },
  en: { title: 'Inspected features on the milled part', src: 'Measured on a Zeiss MICURA, 4 July 2024', ok: 'within tolerance', bad: 'oversized', note: 'Simplified model based on our CAD view, features placed schematically. Two further features were also within tolerance.' },
};

export default function PartLab() {
  const { language } = useLanguage();
  const lang = TXT[language] ? language : 'en';
  const t = TXT[lang];
  const de = lang === 'de';
  const [feature, setFeature] = useState('h7a');
  const n = (v) => fmt(v, lang, 3);
  const rows = [
    ['flat', de ? 'Ebenheit der Oberseite' : 'Flatness of the top face', `${n(0.038)} mm`, de ? 'Toleranz 0,1 mm' : 'Tolerance 0.1 mm', true],
    ['dist', de ? 'Lochabstand' : 'Hole distance', `${n(81.992)} mm`, de ? 'Sollmaß 82 ± 0,02 mm' : 'Nominal 82 ± 0.02 mm', true],
    ['round', de ? 'Rundheit' : 'Roundness', `${n(0.022)} mm`, de ? 'Abweichung vom idealen Kreis' : 'Deviation from an ideal circle', true],
    ['cyl', de ? 'Zylinderform' : 'Cylindricity', `${n(0.019)} mm`, de ? 'Abweichung vom idealen Zylinder' : 'Deviation from an ideal cylinder', true],
    ['h7a', de ? 'Erste Bohrung Ø 18 H7' : 'First bore Ø 18 H7', '+ 5 µm', de ? 'über dem oberen Grenzmaß' : 'above the upper limit', false],
    ['h7b', de ? 'Zweite Bohrung Ø 18 H7' : 'Second bore Ø 18 H7', '+ 24 µm', de ? 'über dem oberen Grenzmaß' : 'above the upper limit', false],
  ];
  const good = rows.find((r) => r[0] === feature)[4];
  return (
    <LabFrame title={t.title} source={t.src}>
      <div className={s.split}>
        <div className={s.stage}>
          <Stage3D camera={{ position: [2.6, 4.4, 4.6], fov: 36 }} controlProps={{ maxPolarAngle: Math.PI / 2.1 }} label={t.title}>
            <Part feature={feature} colour={good ? '#5b8fd6' : '#d08a2e'} />
          </Stage3D>
        </div>
        <div className={s.features}>
          {rows.map(([id, name, value, detail, ok]) => (
            <button key={id} type="button" className={s.feature} aria-pressed={feature === id} onClick={() => setFeature(id)} onPointerEnter={(e) => e.pointerType === 'mouse' && setFeature(id)}>
              <span>{name}</span>
              <b>{value}</b>
              <small>{detail}</small>
              <small className={s.verdict}>
                {ok ? <IconCheck size={15} stroke={2} /> : <IconAlertTriangle size={15} stroke={2} />}
                {ok ? t.ok : t.bad}
              </small>
            </button>
          ))}
        </div>
      </div>
      <div className={s.controls}><p className={s.hint}>{t.note}</p></div>
    </LabFrame>
  );
}
