import { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { LabFrame } from './ui';
import s from './labs.module.css';

const TXT = {
  de: { title: 'Merkmale einer Person in einer Stunde', src: 'Aufbau des Datensatzes, keine Patientendaten', k: { s: ['4 feste Angaben', 'Ändern sich während des Aufenthalts nicht.'], t: ['48 zeitabhängige Werte', 'Zum Beispiel Vitalwerte und Laborwerte, stündlich aufbereitet.'], m: ['52 Anzeiger', 'Sagen für jedes Merkmal, ob in dieser Stunde wirklich gemessen wurde.'] } },
  en: { title: 'Features of one person in one hour', src: 'Structure of the dataset, no patient data', k: { s: ['4 fixed entries', 'Do not change during the stay.'], t: ['48 time-dependent values', 'Vital signs and lab values, for example, resampled to one hour.'], m: ['52 indicators', 'State for every feature whether it was actually measured in this hour.'] } },
};
const CELLS = Array.from({ length: 104 }, (_, i) => (i < 4 ? 's' : i < 52 ? 't' : 'm'));

export default function SepsisLab() {
  const { language } = useLanguage();
  const t = TXT[language] || TXT.en;
  const [focus, setFocus] = useState(null);
  return (
    <LabFrame title={t.title} source={t.src}>
      <div className={s.body}>
        <div className={s.waffle} data-focus={focus || undefined} role="img" aria-label="4 + 48 + 52 = 104">
          {CELLS.map((k, i) => <i key={i} data-k={k} />)}
        </div>
      </div>
      <div className={s.controls} style={{ gap: '0.25rem' }}>
        {Object.entries(t.k).map(([k, [name, text]]) => (
          <button key={k} type="button" className={s.feature} style={{ flex: '1 1 200px', gridTemplateColumns: '1fr' }} aria-pressed={focus === k} onPointerEnter={() => setFocus(k)} onPointerLeave={() => setFocus(null)} onClick={() => setFocus(focus === k ? null : k)}>
            <b><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, marginRight: 8, background: { s: 'var(--ink)', t: 'var(--chart-1)', m: 'var(--chart-2)' }[k] }} />{name}</b>
            <small>{text}</small>
          </button>
        ))}
      </div>
    </LabFrame>
  );
}
