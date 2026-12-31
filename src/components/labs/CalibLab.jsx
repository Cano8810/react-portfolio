import { useMemo, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { LabFrame, Readout, Slider, fmt } from './ui';
import LineChart from './LineChart';
import s from './labs.module.css';

const V = [0.001, 0.105, 0.75, 1.262, 1.762, 2.292, 2.756, 3.3, 3.85, 4.47, 4.67];
const RAW = [12, 900, 5317, 8424, 11818, 14997, 18732, 21988, 25472, 29933, 30650];

/* Least squares line through the eleven measured points */
const n = V.length;
const mx = V.reduce((a, b) => a + b) / n;
const my = RAW.reduce((a, b) => a + b) / n;
const sxy = V.reduce((sum, v, i) => sum + (v - mx) * (RAW[i] - my), 0);
const sxx = V.reduce((sum, v) => sum + (v - mx) ** 2, 0);
const syy = RAW.reduce((sum, r) => sum + (r - my) ** 2, 0);
const slope = sxy / sxx;
const offset = my - slope * mx;
const r2 = (sxy * sxy) / (sxx * syy);

const TXT = {
  de: { title: 'Kalibrierung des Analogeingangs', src: 'Elf Messpunkte aus dem Labor', pts: 'Messpunkte', fit: 'Ausgleichsgerade', chart: 'Rohwert der Steuerung über der Spannung', x: 'Spannung in V', raw: 'Rohwert der SPS', volt: 'entspricht', slope: 'Digits pro Volt', table: 'Messwerte als Tabelle' },
  en: { title: 'Calibration of the analog input', src: 'Eleven points measured in the lab', pts: 'Measured points', fit: 'Fitted line', chart: 'Raw controller value against voltage', x: 'Voltage in V', raw: 'Raw PLC value', volt: 'equals', slope: 'digits per volt', table: 'Measurements as a table' },
};

export default function CalibLab() {
  const { language } = useLanguage();
  const t = TXT[language] || TXT.en;
  const [raw, setRaw] = useState(14997);
  const volt = Math.max(0, (raw - offset) / slope);
  const series = useMemo(
    () => [
      { name: t.fit, color: 'var(--chart-2)', x: Array.from({ length: 51 }, (_, i) => i / 10), y: Array.from({ length: 51 }, (_, i) => offset + (slope * i) / 10) },
      { name: t.pts, color: 'var(--chart-1)', x: V, y: RAW, points: true },
    ],
    [t]
  );
  return (
    <LabFrame title={t.title} source={t.src}>
      <div className={s.body}>
        <LineChart title={t.chart} series={series} xDomain={[0, 5]} yDomain={[0, 35000]} xLabel={t.x} xUnit="V" digits={0} height={300} language={language} />
        <div className={s.readouts}>
          <Readout label={t.volt}>{fmt(volt, language, 3)} V</Readout>
          <Readout label={t.slope}>{fmt(slope, language)}</Readout>
          <Readout label="R²">{fmt(r2, language, 4)}</Readout>
        </div>
        <details className={s.details}>
          <summary>{t.table}</summary>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead><tr><th>V</th><th>{t.raw}</th></tr></thead>
              <tbody>{V.map((v, i) => <tr key={v}><td>{fmt(v, language, 3)}</td><td>{fmt(RAW[i], language)}</td></tr>)}</tbody>
            </table>
          </div>
        </details>
      </div>
      <div className={s.controls}>
        <Slider label={t.raw} value={raw} display={fmt(raw, language)} min={0} max={32000} onChange={setRaw} />
      </div>
    </LabFrame>
  );
}
