import { useState } from 'react';
import { fmt } from './ui';
import s from './labs.module.css';

/* Horizontal bars, one or two series, value at the tip. */
export default function Bars({ title, rows, series, max, digits = 0, unit = '', language }) {
  const [active, setActive] = useState(null);
  const H = 14;
  const rowH = series.length * (H + 2) + 18;
  const L = 170;
  const W = 720;
  const scale = (v) => (v / max) * (W - L - 70);
  return (
    <div className={s.chart}>
      {title && <p className={s.chartTitle}>{title}</p>}
      {series.length > 1 && (
        <div className={s.legend}>
          {series.map((item) => (
            <span key={item.name}><i style={{ background: item.color, height: 10, width: 10, borderRadius: 3 }} />{item.name}</span>
          ))}
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${rows.length * rowH}`} role="img" aria-label={title} onPointerLeave={() => setActive(null)}>
        {rows.map((row, i) => (
          <g key={row.name} transform={`translate(0 ${i * rowH})`} className={s.axis} onPointerEnter={() => setActive(i)} opacity={active === null || active === i ? 1 : 0.45} style={{ transition: 'opacity 180ms' }}>
            <rect width={W} height={rowH} fill="transparent" />
            <text x={L - 12} y={rowH / 2 + 2} textAnchor="end" style={{ fill: 'var(--ink)' }}>{row.name}</text>
            {row.values.map((value, k) => {
              const w = scale(value);
              const y = 6 + k * (H + 2);
              return (
                <g key={series[k].name}>
                  <path d={`M${L} ${y}h${w - 4}a4 4 0 0 1 4 4v${H - 8}a4 4 0 0 1 -4 4h${-(w - 4)}z`} fill={series[k].color} />
                  <text x={L + w + 8} y={y + H - 3}>{fmt(value, language, digits)}{unit}</text>
                </g>
              );
            })}
          </g>
        ))}
      </svg>
    </div>
  );
}
