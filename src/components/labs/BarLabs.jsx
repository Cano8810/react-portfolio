import { useLanguage } from '../../context/LanguageContext';
import { LabFrame } from './ui';
import Bars from './Bars';
import s from './labs.module.css';

export function AucLab() {
  const { language } = useLanguage();
  const de = language === 'de';
  return (
    <LabFrame title={de ? 'Die vier stärksten Klassifikatoren' : 'The four strongest classifiers'} source={de ? 'Ergebnisse aus dem Bericht' : 'Results from the report'}>
      <div className={s.body}>
        <Bars
          title={de ? 'Fläche unter der ROC-Kurve, 1 wäre perfekt, 0,5 wäre Raten' : 'Area under the ROC curve, 1 would be perfect, 0.5 would be guessing'}
          rows={[
            { name: 'Naive Bayes', values: [0.97] },
            { name: 'Random Forest', values: [0.943] },
            { name: de ? 'k nächste Nachbarn' : 'k nearest neighbours', values: [0.933] },
            { name: de ? 'Neuronales Netz' : 'Neural network', values: [0.93] },
          ]}
          series={[{ name: 'AUC', color: 'var(--chart-1)' }]}
          max={1}
          digits={2}
          language={language}
        />
      </div>
    </LabFrame>
  );
}

/* Frames per second, headless Chrome on Intel Iris Xe, 144 Hz */
export const FPS = [
  ['Start', 'Home', 69, 143],
  ['Beyond the Blueprint', 'Beyond the Blueprint', 74, 141],
  ['Studium', 'Studies', 64, 144],
  ['Kontakt', 'Contact', 56, 137],
  ['Beim Scrollen', 'While scrolling', 37, 106],
];

export function FpsLab() {
  const { language } = useLanguage();
  const de = language === 'de';
  return (
    <LabFrame title={de ? 'Bilder pro Sekunde' : 'Frames per second'} source={de ? 'Eigene Messung' : 'Own measurement'}>
      <div className={s.body}>
        <Bars
          rows={FPS.map(([d, e, a, b]) => ({ name: de ? d : e, values: [a, b] }))}
          series={[{ name: de ? 'Vorher' : 'Before', color: 'var(--chart-2)' }, { name: de ? 'Nachher' : 'After', color: 'var(--chart-1)' }]}
          max={150}
          language={language}
        />
      </div>
    </LabFrame>
  );
}
