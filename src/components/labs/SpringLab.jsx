import { useMemo, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { LabFrame, Readout, Slider, fmt } from './ui';
import LineChart from './LineChart';
import s from './labs.module.css';

const W0 = 50;
const D = 0.1;
const END = 0.6;
const STATIC = 1000 / (W0 * W0); // deflection in mm for a force of 1 N and 1 kg

const exact = (time) => {
  const wd = W0 * Math.sqrt(1 - D * D);
  return STATIC * (1 - Math.exp(-D * W0 * time) * (Math.cos(wd * time) + (D * W0 / wd) * Math.sin(wd * time)));
};
const EX = Array.from({ length: 601 }, (_, i) => (i / 600) * END);
const EY = EX.map(exact);

function euler(h) {
  const x = [], y = [];
  let pos = 0, vel = 0, err = 0;
  for (let i = 0; i * h <= END + 1e-9; i += 1) {
    x.push(i * h);
    y.push(pos);
    err = Math.max(err, Math.abs(pos - exact(i * h)));
    const acc = 1000 - 2 * D * W0 * vel - W0 * W0 * pos;
    pos += h * vel;
    vel += h * acc;
  }
  return { x, y, err };
}

const TXT = {
  de: { title: 'Feder-Masse-Dämpfer, Kraftsprung 1 N', src: 'Nachgerechnet im Browser', ex: 'Exakte Lösung', num: 'Euler-Verfahren', chart: 'Auslenkung in mm', x: 'Zeit in s', h: 'Schrittweite', err: 'größte Abweichung', state: 'Verhalten', ok: 'genau', rough: 'ungenau', bad: 'instabil', hint: 'Oberhalb von 4 ms wächst der Rechenfehler mit jedem Schritt, obwohl das echte System gedämpft ist.' },
  en: { title: 'Spring-mass-damper, 1 N force step', src: 'Recalculated in the browser', ex: 'Exact solution', num: 'Euler method', chart: 'Displacement in mm', x: 'Time in s', h: 'Step size', err: 'largest deviation', state: 'behaviour', ok: 'accurate', rough: 'inaccurate', bad: 'unstable', hint: 'Above 4 ms the numerical error grows with every step, although the real system is damped.' },
};

export default function SpringLab() {
  const { language } = useLanguage();
  const t = TXT[language] || TXT.en;
  const [h, setH] = useState(2);
  const num = useMemo(() => euler(h / 1000), [h]);
  const series = useMemo(
    () => [
      { name: t.ex, color: 'var(--chart-2)', x: EX, y: EY },
      { name: t.num, color: 'var(--chart-1)', x: num.x, y: num.y },
    ],
    [num, t]
  );
  const state = h > 4 ? t.bad : num.err > 0.03 ? t.rough : t.ok;
  return (
    <LabFrame title={t.title} source={t.src}>
      <div className={s.body}>
        <LineChart title={t.chart} series={series} xDomain={[0, END]} yDomain={[-0.4, 1.2]} xLabel={t.x} xUnit="s" yUnit="mm" digits={3} xDigits={3} height={300} language={language} />
        <div className={s.readouts} aria-live="polite">
          <Readout label={t.err}>{num.err > 100 ? '> 100' : fmt(num.err, language, 3)} mm</Readout>
          <Readout label={t.state}>{state}</Readout>
        </div>
        <p className={s.hint}>{t.hint}</p>
      </div>
      <div className={s.controls}>
        <Slider label={t.h} value={h} display={`${fmt(h, language, 1)} ms`} min={0.1} max={6} step={0.1} onChange={setH} />
      </div>
    </LabFrame>
  );
}
