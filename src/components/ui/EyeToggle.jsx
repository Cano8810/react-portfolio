import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import s from './EyeToggle.module.css';

const OPEN = 30;
const CLOSED = 70;
const RANGE = 8;
const ALMOND = 'M50,25 C25,25 10,50 10,50 C10,50 25,75 50,75 C75,75 90,50 90,50 C90,50 75,25 50,25 Z';

/* An eye that follows the cursor and blinks. It closes when the code is hidden again. */
export default function EyeToggle({ shown, onToggle, label }) {
  const still = useReducedMotion();
  const svg = useRef(null);
  const pupil = useRef(null);
  const [closed, setClosed] = useState(false);
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    if (closed) {
      pupil.current.style.transform = '';
      return undefined;
    }
    let frame = 0;
    let rest = 0;
    const look = (event) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const box = svg.current?.getBoundingClientRect();
        if (!box) return;
        const dx = event.clientX - box.left - box.width / 2;
        const dy = event.clientY - box.top - box.height / 2;
        const distance = Math.hypot(dx, dy) || 1;
        const reach = Math.min(distance / 200, 1) * RANGE;
        pupil.current.style.transform = `translate(${(dx / distance) * reach}px, ${(dy / distance) * reach}px)`;
        clearTimeout(rest);
        rest = setTimeout(() => { if (pupil.current) pupil.current.style.transform = ''; }, 2000);
      });
    };
    window.addEventListener('pointermove', look, { passive: true });
    return () => {
      window.removeEventListener('pointermove', look);
      cancelAnimationFrame(frame);
      clearTimeout(rest);
    };
  }, [closed]);

  useEffect(() => {
    if (closed || still) return undefined;
    let timer = 0;
    const wink = (times) => {
      setBlink(true);
      timer = setTimeout(() => {
        setBlink(false);
        timer = times > 1 ? setTimeout(() => wink(times - 1), 150) : setTimeout(next, 2000 + Math.random() * 6000);
      }, 75);
    };
    const next = () => wink(Math.random() > 0.5 ? 2 : 1);
    timer = setTimeout(next, 2000 + Math.random() * 4000);
    return () => { clearTimeout(timer); setBlink(false); };
  }, [closed, still]);

  const lid = closed || blink ? CLOSED : OPEN;
  return (
    <button type="button" className={s.eye} aria-label={label} aria-pressed={shown} onClick={() => { if (onToggle() !== false) setClosed(shown); }}>
      <svg ref={svg} viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <clipPath id="eye-shape"><path d={ALMOND} /></clipPath>
        </defs>
        <g clipPath="url(#eye-shape)">
          <g ref={pupil} className={s.pupil}>
            <circle cx="50" cy="50" r="12" fill="currentColor" />
            <circle cx="52" cy="48" r="4" className={s.skin} />
          </g>
        </g>
        <path className={`${s.skin} ${s.lid}`} d={`M0 -5 L100 -5 L100 50 L90 50 Q50 ${lid} 10 50 L0 50 Z`} />
        <path className={s.skin} d="M0 105 L100 105 L100 50 L90 50 Q50 70 10 50 L0 50 Z" />
        <path className={s.line} d={ALMOND} />
        <path className={`${s.line} ${s.lid}`} d={`M10 50 Q50 ${lid} 90 50`} />
        <path className={s.line} d="M10 50 Q50 70 90 50" />
      </svg>
    </button>
  );
}
