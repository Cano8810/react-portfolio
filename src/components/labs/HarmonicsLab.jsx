import { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { LabFrame, Readout, Slider, fmt } from './ui';
import s from './labs.module.css';

const TXT = {
  de: { title: 'Frequenzen der Trommel', src: 'Berechnet aus der Drehzahl', rpm: 'Drehzahl', f: 'Grundfrequenz', h9: '9. Harmonische', h12: '12. Harmonische', axis: 'Frequenz in Hz', hint: 'Hervorgehoben sind die beiden Harmonischen, die in unserer Messung bei 1.400 Umdrehungen dominierten. Die Linien zeigen die Lage der Frequenzen, keine Lautstärke.', real: 'Messung einstellen', unit: 'U/min' },
  en: { title: 'Frequencies of the drum', src: 'Calculated from the speed', rpm: 'Speed', f: 'Fundamental', h9: '9th harmonic', h12: '12th harmonic', axis: 'Frequency in Hz', hint: 'Highlighted are the two harmonics that dominated our measurement at 1,400 revolutions. The lines show where the frequencies lie, not how loud they are.', real: 'Set to measurement', unit: 'rpm' },
};

export default function HarmonicsLab() {
  const { language } = useLanguage();
  const t = TXT[language] || TXT.en;
  const [rpm, setRpm] = useState(1406);
  const f = rpm / 60;
  const x = (hz) => 40 + (hz / 340) * 660;
  return (
    <LabFrame title={t.title} source={t.src}>
      <div className={s.body}>
        <svg viewBox="0 0 720 210" role="img" aria-label={t.title} style={{ width: '100%', height: 'auto' }}>
          <g className={s.axis}>
            {[0, 50, 100, 150, 200, 250, 300].map((v) => (
              <g key={v}>
                <line x1={x(v)} x2={x(v)} y1="20" y2="170" stroke="var(--line)" />
                <text x={x(v)} y="188" textAnchor="middle">{v}</text>
              </g>
            ))}
            <text x="700" y="206" textAnchor="end">{t.axis}</text>
            {Array.from({ length: 14 }, (_, i) => i + 1).map((k) => {
              const strong = k === 9 || k === 12;
              return (
                <g key={k} style={{ transform: `translateX(${x(k * f)}px)`, transition: 'transform 120ms linear' }}>
                  <line y1={strong ? 34 : 90} y2="170" stroke={strong ? 'var(--chart-1)' : 'var(--ink-2)'} strokeWidth={strong ? 4 : 2} strokeLinecap="round" opacity={strong ? 1 : 0.45} />
                  <text y={strong ? 24 : 80} textAnchor="middle" style={strong ? { fill: 'var(--ink)', fontWeight: 600 } : undefined}>{k}</text>
                </g>
              );
            })}
          </g>
        </svg>
        <div className={s.readouts}>
          <Readout label={t.f}>{fmt(f, language, 2)} Hz</Readout>
          <Readout label={t.h9}>{fmt(9 * f, language)} Hz</Readout>
          <Readout label={t.h12}>{fmt(12 * f, language)} Hz</Readout>
        </div>
        <p className={s.hint}>{t.hint}</p>
      </div>
      <div className={s.controls}>
        <Slider label={t.rpm} value={rpm} display={`${fmt(rpm, language)} ${t.unit}`} min={400} max={1600} onChange={setRpm} />
        <button type="button" className={s.button} onClick={() => setRpm(1406)}>{t.real}</button>
      </div>
    </LabFrame>
  );
}
