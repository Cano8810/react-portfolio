import { forwardRef } from 'react';
import CaseImage from '../ui/CaseImage';
import T from '../../data/T.js';
import { useLanguage } from '../../context/LanguageContext';
import s from './CaseCover.module.css';

/* Projects without a photo of their own show their central figure instead. */
const FIGURES = {
  'sepsis-frueherkennung': [T('63.000', '63,000'), T('Intensivaufenthalte im Datensatz', 'intensive care stays in the data set', 'yoğun bakım yatışı')],
  'waschmaschine-schwingungsanalyse': [T('1.406', '1,406'), T('Umdrehungen pro Minute, gemessen', 'revolutions per minute, measured', 'ölçülen devir/dakika')],
  strompreisprognose: [T('35.083', '35,083'), T('Stundenwerte ausgewertet', 'hourly values analysed', 'saatlik değer incelendi')],
};

const CaseCover = forwardRef(function CaseCover({ item, small, eager, className = '' }, ref) {
  const { l } = useLanguage();
  if (item.cover) {
    return (
      <div ref={ref} className={`${s.cover} ${item.light ? s.paper : ''} ${className}`}>
        <CaseImage name={item.cover} small={small} eager={eager} />
      </div>
    );
  }
  const [value, unit] = FIGURES[item.slug];
  return (
    <div ref={ref} className={`${s.cover} ${s.figure} ${className}`} aria-hidden="true">
      <strong>{l(value)}</strong>
      <span>{l(unit)}</span>
    </div>
  );
});

export default CaseCover;
