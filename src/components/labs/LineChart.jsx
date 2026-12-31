import { useMemo, useRef, useState } from 'react';
import { fmt } from './ui';
import s from './labs.module.css';

const W = 720;
const PAD = { l: 52, r: 16, t: 12, b: 34 };

const ticksFor = (min, max, count = 5) => {
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((v) => v >= raw);
  const out = [];
  for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-6; v += step) out.push(+v.toPrecision(12));
  return out;
};

/* Small SVG line chart: one y axis, crosshair with tooltip, legend from two series on.
   series: [{ name, color, x: [], y: [], dash, points }] */
export default function LineChart({ title, series, xDomain, yDomain, xLabel, xUnit = '', yUnit = '', digits = 2, xDigits = 2, height = 260, language, refLine }) {
  const svgRef = useRef(null);
  const [hover, setHover] = useState(null);
  const [x0, x1] = xDomain;
  const [y0, y1] = yDomain;
  const sx = (v) => PAD.l + ((v - x0) / (x1 - x0)) * (W - PAD.l - PAD.r);
  const sy = (v) => height - PAD.b - ((v - y0) / (y1 - y0)) * (height - PAD.t - PAD.b);

  const paths = useMemo(
    () =>
      series.map((line) => {
        let d = '';
        for (let i = 0; i < line.x.length; i += 1) {
          const y = Math.max(y0 - (y1 - y0), Math.min(y1 + (y1 - y0), line.y[i]));
          d += `${i ? 'L' : 'M'}${sx(line.x[i]).toFixed(1)} ${sy(y).toFixed(1)}`;
        }
        return d;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [series, x0, x1, y0, y1, height]
  );

  const xt = ticksFor(x0, x1, 6);
  const yt = ticksFor(y0, y1, 4);
  const tickDigits = (list) => Math.min(4, Math.max(0, ...list.map((v) => (String(+v.toPrecision(6)).split('.')[1] || '').length)));

  const onMove = (event) => {
    const box = svgRef.current.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * W;
    const v = Math.max(x0, Math.min(x1, x0 + ((px - PAD.l) / (W - PAD.l - PAD.r)) * (x1 - x0)));
    const rows = series.map((line) => {
      let lo = 0;
      for (let i = 1; i < line.x.length; i += 1) if (Math.abs(line.x[i] - v) < Math.abs(line.x[lo] - v)) lo = i;
      return { name: line.name, color: line.color, x: line.x[lo], y: line.y[lo] };
    });
    setHover({ x: rows[0].x, rows });
  };

  const clipId = `clip-${useMemo(() => Math.random().toString(36).slice(2), [])}`;
  const left = hover ? (sx(hover.x) / W) * 100 : 0;

  return (
    <div className={s.chart}>
      {title && <p className={s.chartTitle}>{title}</p>}
      {series.length > 1 && (
        <div className={s.legend}>
          {series.map((line) => (
            <span key={line.name}>
              <i style={{ background: line.color }} />
              {line.name}
            </span>
          ))}
        </div>
      )}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${height}`}
        role="img"
        aria-label={title || xLabel}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <clipPath id={clipId}>
          <rect x={PAD.l} y={PAD.t - 4} width={W - PAD.l - PAD.r} height={height - PAD.t - PAD.b + 8} />
        </clipPath>
        <g className={s.axis}>
          {yt.map((v) => (
            <g key={v}>
              <line x1={PAD.l} x2={W - PAD.r} y1={sy(v)} y2={sy(v)} stroke="var(--line)" />
              <text x={PAD.l - 8} y={sy(v) + 4} textAnchor="end">{fmt(v, language, tickDigits(yt))}</text>
            </g>
          ))}
          {xt.map((v) => (
            <text key={v} x={sx(v)} y={height - PAD.b + 18} textAnchor="middle">{fmt(v, language, tickDigits(xt))}</text>
          ))}
          <text x={W - PAD.r} y={height - 2} textAnchor="end">{xLabel}</text>
        </g>
        {refLine && (
          <g className={s.axis}>
            <line x1={PAD.l} x2={W - PAD.r} y1={sy(refLine.y)} y2={sy(refLine.y)} stroke="var(--ink-2)" strokeWidth="1.5" strokeDasharray="6 4" />
            <text x={W - PAD.r} y={sy(refLine.y) - 6} textAnchor="end">{refLine.label}</text>
          </g>
        )}
        <g clipPath={`url(#${clipId})`} fill="none" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
          {series.map((line, i) =>
            line.points ? null : <path key={line.name} d={paths[i]} stroke={line.color} />
          )}
        </g>
        {series.map((line) =>
          line.points
            ? line.x.map((x, i) => (
                <circle key={`${line.name}-${x}`} cx={sx(x)} cy={sy(line.y[i])} r="5" fill={line.color} stroke="var(--panel)" strokeWidth="2" />
              ))
            : null
        )}
        {hover && (
          <g pointerEvents="none">
            <line x1={sx(hover.x)} x2={sx(hover.x)} y1={PAD.t} y2={height - PAD.b} stroke="var(--line-strong)" />
            {hover.rows.map((row) =>
              row.y >= y0 && row.y <= y1 ? (
                <circle key={row.name} cx={sx(row.x)} cy={sy(row.y)} r="5" fill={row.color} stroke="var(--panel)" strokeWidth="2" />
              ) : null
            )}
          </g>
        )}
      </svg>
      {hover && (
        <div className={s.tooltip} style={{ left: `${left}%`, transform: `translate(${left > 60 ? 'calc(-100% - 12px)' : '12px'}, 24px)` }}>
          {fmt(hover.x, language, xDigits)} {xUnit}
          {hover.rows.map((row) => (
            <div key={row.name}>
              <i style={{ background: row.color }} />
              {row.name}: <b>{Math.abs(row.y) > 1e5 ? '> 100.000' : fmt(row.y, language, digits)} {yUnit}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
