import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import Stage3D from '../three/Stage3D';
import { LabFrame, Readout, Segmented } from './ui';
import s from './labs.module.css';

/* 215 notes in 16 modules with 1,300 links, as in the project. The arrangement itself is generated. */
const NODES = 215;
const HUBS = 16;
const LINKS = 1300;

function buildGraph() {
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const nodes = [{ hub: 0, p: new THREE.Vector3(), size: 0.11 }];
  for (let i = 0; i < HUBS; i += 1) {
    const y = 1 - ((i + 0.5) / HUBS) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    nodes.push({ hub: i + 1, p: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(1.35), size: 0.075 });
  }
  while (nodes.length < NODES) {
    const hub = 1 + (nodes.length % HUBS);
    const jitter = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(0.25 + rnd() * 0.5);
    nodes.push({ hub, p: nodes[hub].p.clone().multiplyScalar(1.12).add(jitter), size: 0.022 + rnd() * 0.02 });
  }
  const links = [];
  const seen = new Set();
  const add = (a, b) => {
    const id = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (a === b || seen.has(id)) return;
    seen.add(id);
    links.push([a, b]);
  };
  for (let i = 1; i <= HUBS; i += 1) add(0, i);
  for (let i = HUBS + 1; i < NODES; i += 1) add(nodes[i].hub, i);
  while (links.length < LINKS) {
    const a = 1 + Math.floor(rnd() * (NODES - 1));
    let b = 1 + Math.floor(rnd() * (NODES - 1));
    if (rnd() < 0.72) for (let k = 0; k < 40 && nodes[b].hub !== nodes[a].hub; k += 1) b = 1 + Math.floor(rnd() * (NODES - 1));
    add(a, b);
  }
  return { nodes, links };
}

function Graph({ hub, onHub, lazy, dark, still }) {
  const { invalidate, gl } = useThree();
  const mesh = useRef();
  const group = useRef();
  const { nodes, links } = useMemo(buildGraph, []);
  const lines = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(links.length * 6);
    links.forEach(([a, b], i) => { nodes[a].p.toArray(pos, i * 6); nodes[b].p.toArray(pos, i * 6 + 3); });
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(links.length * 6), 3));
    return g;
  }, [links, nodes]);
  useEffect(() => () => lines.dispose(), [lines]);

  useEffect(() => {
    const m = new THREE.Matrix4();
    nodes.forEach((n, i) => mesh.current.setMatrixAt(i, m.makeScale(n.size, n.size, n.size).setPosition(n.p)));
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [nodes]);

  useEffect(() => {
    const on = new THREE.Color(dark ? '#e2bd86' : '#8a5c1f');
    const core = new THREE.Color(dark ? '#ffffff' : '#111110');
    const off = new THREE.Color(dark ? '#34322f' : '#d3d1cd');
    const lineOff = new THREE.Color(dark ? '#1a1918' : '#ecebe9');
    const lineOn = new THREE.Color(dark ? '#7b6545' : '#b99a70');
    const lit = (n, i) => i === 0 || !lazy || n.hub === hub;
    nodes.forEach((n, i) => mesh.current.setColorAt(i, i === 0 ? core : lit(n, i) ? on : off));
    mesh.current.instanceColor.needsUpdate = true;
    const c = lines.attributes.color;
    links.forEach(([a, b], i) => {
      const active = lit(nodes[a], a) && lit(nodes[b], b);
      const col = active ? lineOn : lineOff;
      c.setXYZ(i * 2, col.r, col.g, col.b);
      c.setXYZ(i * 2 + 1, col.r, col.g, col.b);
    });
    c.needsUpdate = true;
    invalidate();
  }, [hub, lazy, dark, nodes, links, lines, invalidate]);

  useFrame((_, delta) => {
    if (still) return;
    group.current.rotation.y += Math.min(delta, 0.05) * 0.12;
    invalidate();
  });

  const pick = (event) => {
    event.stopPropagation();
    const id = nodes[event.instanceId]?.hub;
    if (id) onHub(id);
  };
  return (
    <group ref={group}>
      <lineSegments geometry={lines}><lineBasicMaterial vertexColors transparent opacity={0.8} /></lineSegments>
      <instancedMesh ref={mesh} args={[undefined, undefined, NODES]} onClick={pick} onPointerOver={() => { gl.domElement.style.cursor = 'pointer'; }} onPointerOut={() => { gl.domElement.style.cursor = ''; }}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial roughness={0.5} />
      </instancedMesh>
    </group>
  );
}

const TXT = {
  de: { title: 'Wissensnetz mit 215 Notizen', src: 'Anordnung schematisch, Zahlen aus dem Projekt', mode: 'Ladeverhalten', all: 'Alles laden', lazy: 'Nur bei Bedarf', next: 'Anderes Modul öffnen', tok: 'Eingabe-Token pro Nachricht, geschätzt', cost: 'Kosten pro Nachricht, geschätzt', c1: '17 bis 20 ¢', hintL: 'In der Mitte liegt der kurze Kern, den der Agent immer kennt. Bei Bedarf öffnet er ein Modul dazu. Ein Klick auf einen Knoten wählt sein Modul.' },
  en: { title: 'Knowledge network with 215 notes', src: 'Schematic layout, figures from the project', mode: 'Loading behaviour', all: 'Load everything', lazy: 'Only when needed', next: 'Open another module', tok: 'input tokens per message, estimated', cost: 'cost per message, estimated', c1: '17 to 20 ¢', hintL: 'In the middle is the short core the agent always knows. When needed it opens one module as well. Click a node to choose its module.' },
};

export default function GraphLab() {
  const { language } = useLanguage();
  const { theme } = useTheme();
  const t = TXT[language] || TXT.en;
  const de = language === 'de';
  const [lazy, setLazy] = useState(true);
  const [hub, setHub] = useState(4);
  const still = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  return (
    <LabFrame title={t.title} source={t.src}>
      <div className={s.stage}>
        <Stage3D camera={{ position: [0, 0.8, 5], fov: 44 }} label={t.title}>
          <Graph hub={hub} onHub={(id) => { setHub(id); setLazy(true); }} lazy={lazy} dark={theme === 'dark'} still={still} />
        </Stage3D>
      </div>
      <div className={s.controls}>
        <Segmented label={t.mode} value={lazy} onChange={setLazy} options={[[false, t.all], [true, t.lazy]]} />
        <button type="button" className={s.button} onClick={() => { setLazy(true); setHub((h) => (h % HUBS) + 1); }}>{t.next}</button>
        <div className={s.readouts}>
          <Readout label={t.cost}>{lazy ? (de ? '≈ 3,3 ¢' : '≈ 3.3 ¢') : t.c1}</Readout>
          <Readout label={t.tok}>{lazy ? (de ? '≈ 11.400' : '≈ 11,400') : (de ? '≈ 14.000' : '≈ 14,000')}</Readout>
        </div>
        <p className={s.hint}>{t.hintL}</p>
      </div>
    </LabFrame>
  );
}
