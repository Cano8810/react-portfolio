import { useId } from 'react';
import s from './labs.module.css';

export const fmt = (value, language, digits = 0) =>
  value.toLocaleString(language === 'en' ? 'en-GB' : 'de-DE', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

export function LabFrame({ title, source, children }) {
  return (
    <div className={s.lab}>
      <div className={s.head}>
        <span className={s.title}>{title}</span>
        {source && <span className={s.source}>{source}</span>}
      </div>
      {children}
    </div>
  );
}

export function Slider({ label, value, display, min, max, step = 1, onChange }) {
  const id = useId();
  return (
    <div className={s.slider}>
      <div className={s.sliderTop}>
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id}>{display ?? value}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--fill': `${((value - min) / (max - min)) * 100}%` }}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className={s.segmented} role="group" aria-label={label}>
      {options.map(([id, text]) => (
        <button key={String(id)} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export const Readout = ({ label, children }) => (
  <div className={s.readout}>
    <strong>{children}</strong>
    {label}
  </div>
);
