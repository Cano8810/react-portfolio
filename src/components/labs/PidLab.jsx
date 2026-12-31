import { useMemo, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { LabFrame, Readout, Segmented, Slider, fmt } from './ui';
import LineChart from './LineChart';
import s from './labs.module.css';

const END = 20;
const DT = 0.005;
const T1 = 0.6; // three equal lags of 0.6 s

/* PT3 plant with PID, actuator limit and optional anti-windup (clamped integrator) */
function simulate({ kp, ki, kd, limit, windup }) {
  let a = 0, b = 0, y = 0, integral = 0, last = 0, dFilter = 0;
  const x = [], out = [], u = [];
  let peak = 0, settled = 0;
  for (let i = 0; i <= END / DT; i += 1) {
    const time = i * DT;
    const e = 1 - y;
    dFilter += (DT / 0.05) * ((last - y) / DT - dFilter);
    last = y;
    const raw = kp * e + integral + kd * dFilter;
    const act = Math.min(limit, Math.max(0, raw));
    const saturated = raw !== act && Math.sign(e) === Math.sign(raw - act);
    if (!(windup && saturated)) integral += ki * e * DT;
    a += (DT / T1) * (act - a);
    b += (DT / T1) * (a - b);
    y += (DT / T1) * (b - y);
    peak = Math.max(peak, y);
    if (Math.abs(1 - y) > 0.02) settled = time;
    if (i % 10 === 0) { x.push(time); out.push(y); u.push(act); }
  }
  return { x, y: out, u, peak, settled };
}

const TXT = {
  de: { title: 'PID-Regler an einer PT3-Strecke', src: 'Simulation im Browser', y: 'Istwert', yoff: 'Vergleich ohne Anti-Windup', chart: 'Sprungantwort, Sollwert 1', u: 'Stellsignal', limit: 'Stellgrenze', aw: 'Anti-Windup', on: 'Anti-Windup an', off: 'Anti-Windup aus', time: 'Zeit in s', over: 'Überschwingen', settle: 'Ausregelzeit (± 2 %)', never: 'nicht erreicht', set: 'Sollwert' },
  en: { title: 'PID controller on a third-order plant', src: 'Simulated in the browser', y: 'Output', yoff: 'Comparison without anti-windup', chart: 'Step response, setpoint 1', u: 'Actuator signal', limit: 'Actuator limit', aw: 'Anti-windup', on: 'Anti-windup on', off: 'Anti-windup off', time: 'Time in s', over: 'Overshoot', settle: 'Settling time (± 2%)', never: 'not reached', set: 'Setpoint' },
};

export default function PidLab() {
  const { language } = useLanguage();
  const t = TXT[language] || TXT.en;
  const [p, setP] = useState({ kp: 2.4, ki: 1.6, kd: 0.9, limit: 1.25 });
  const [windup, setWindup] = useState(true);
  const set = (name) => (value) => setP((old) => ({ ...old, [name]: value }));

  const main = useMemo(() => simulate({ ...p, windup }), [p, windup]);
  const off = useMemo(() => simulate({ ...p, windup: false }), [p]);
  const series = useMemo(() => {
    const list = [{ name: t.y, color: 'var(--chart-1)', x: main.x, y: main.y }];
    if (windup) list.push({ name: t.yoff, color: 'var(--chart-2)', x: off.x, y: off.y });
    return list;
  }, [main, off, windup, t]);
  const uSeries = useMemo(() => [{ name: t.u, color: 'var(--chart-1)', x: main.x, y: main.u }], [main, t]);
  const over = Math.max(0, (main.peak - 1) * 100);

  return (
    <LabFrame title={t.title} source={t.src}>
      <div className={s.body}>
        <LineChart title={t.chart} series={series} xDomain={[0, END]} yDomain={[0, 1.8]} xLabel={t.time} xUnit="s" height={270} language={language} refLine={{ y: 1, label: t.set }} />
        <LineChart title={t.u} series={uSeries} xDomain={[0, END]} yDomain={[0, 4]} xLabel={t.time} xUnit="s" height={150} language={language} refLine={{ y: p.limit, label: t.limit }} />
        <div className={s.readouts}>
          <Readout label={t.over}>{fmt(over, language, 1)} %</Readout>
          <Readout label={t.settle}>{main.settled > END - 0.1 ? t.never : `${fmt(main.settled, language, 1)} s`}</Readout>
        </div>
      </div>
      <div className={s.controls}>
        <Slider label="Kp" value={p.kp} display={fmt(p.kp, language, 1)} min={0.2} max={9} step={0.1} onChange={set('kp')} />
        <Slider label="Ki" value={p.ki} display={fmt(p.ki, language, 1)} min={0} max={4} step={0.1} onChange={set('ki')} />
        <Slider label="Kd" value={p.kd} display={fmt(p.kd, language, 1)} min={0} max={3} step={0.1} onChange={set('kd')} />
        <Slider label={t.limit} value={p.limit} display={fmt(p.limit, language, 2)} min={1.05} max={4} step={0.05} onChange={set('limit')} />
        <Segmented label={t.aw} value={windup} onChange={setWindup} options={[[true, t.on], [false, t.off]]} />
      </div>
    </LabFrame>
  );
}
