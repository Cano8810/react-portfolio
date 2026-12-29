import { useEffect, useMemo, useRef, useState } from 'react';
import { useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { PINNED } from '../../data/assembly';
import useOnScreen from '../../hooks/useOnScreen';
import Stage3D from '../three/Stage3D';
import ExplodeModel from '../three/ExplodeModel';
import Safe from '../ui/Safe';
import CaseLink from '../case/CaseLink';
import s from './MachineStory.module.css';

const at = (keys, p) => {
  const i = Math.max(1, keys.findIndex(([pos]) => pos >= p));
  const [a, from] = keys[i - 1];
  const [b, to] = keys[i];
  const k = Math.min(1, Math.max(0, (p - a) / (b - a)));
  return Object.fromEntries(Object.keys(from).map((name) => [name, from[name] + (to[name] - from[name]) * k]));
};

/* A pinned stage: scrolling cuts the machine open and pulls it apart, back and forth.
   `tail`: screens in percent the finished stage stays, while the next section builds up over it.
   `early`: sets the stage up right after the intro instead of shortly before it scrolls into view. */
export default function MachineStory({ machine, tail: wanted = 0, early = false }) {
  const { l, t } = useLanguage();
  const { theme } = useTheme();
  const still = useReducedMotion();
  const [tail] = useState(() => (window.matchMedia(PINNED).matches ? wanted : 0));
  const wrap = useRef(null);
  const [near, close] = useOnScreen('900px');
  const [ready, setReady] = useState(false);
  const visible = close || ready;
  const [step, setStep] = useState(0);
  const labelRefs = useRef([]);
  const api = useRef(null);
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 861px)').matches);
  const shift = wide ? (machine.side === 'left' ? 1.35 : -1.35) : 0;
  const drive = useRef({ ...at(machine.keys, still ? 1 : 0), x: shift });

  useEffect(() => {
    const query = window.matchMedia('(min-width: 861px)');
    const apply = () => setWide(query.matches);
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, []);

  useEffect(() => {
    drive.current.x = shift;
    api.current?.();
  }, [shift]);

  // The curtain of the intro takes 1.15 s. It stays smooth when the work starts behind it.
  useEffect(() => {
    if (!early || navigator.connection?.saveData) return undefined;
    const timer = window.setTimeout(() => setReady(true), 1200);
    return () => window.clearTimeout(timer);
  }, [early]);

  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start start', 'end end'] });
  const own = machine.steps.length * 105 - 100;
  const update = (raw) => {
    if (still) return;
    const p = Math.min(1, (raw * (own + tail)) / own);
    drive.current = { ...at(machine.keys, p), x: drive.current.x };
    api.current?.();
    setStep(Math.min(machine.steps.length - 1, Math.floor(p * machine.steps.length)));
  };
  useMotionValueEvent(scrollYProgress, 'change', update);

  const focus = still ? null : machine.steps[step].focus || null;
  const last = machine.steps.length - 1;
  const camera = useMemo(() => machine.camera, [machine]);

  return (
    <section ref={wrap} id={machine.id} className={`${s.story} ${still ? s.still : ''}`} style={{ '--steps': machine.steps.length, '--tail': tail }} data-side={machine.side}>
      <div ref={near} className={s.pin}>
        <div className={s.stage}>
          {visible && (
            <Safe><Stage3D camera={camera} controls={false} label={l(machine.aria)}>
              <ExplodeModel
                url={machine.url}
                drive={drive}
                focus={focus}
                dark={theme === 'dark'}
                fit={machine.fit}
                centre={machine.centre} aspect={machine.aspect}
                apiRef={api}
                labels={machine.labels}
                labelRefs={labelRefs}
              />
            </Stage3D></Safe>
          )}
          <div className={s.labels} aria-hidden="true" data-on={step === last || still}>
            {machine.labels.map((label, i) => (
              <span key={label.node} ref={(el) => { labelRefs.current[i] = el; }} data-side={label.side}><b>{l(label.text)}</b></span>
            ))}
          </div>
        </div>

        <div className={s.copy}>
          {machine.steps.map((entry, i) => (
            <div key={i} className={s.step} data-state={still || i === step ? 'on' : i < step ? 'past' : 'next'}>
              <h2>{l(entry.h)}</h2>
              <p>{l(entry.p)}</p>
              {i === last && (
                <CaseLink slug={machine.slug} className="btn btn-primary" tabIndex={still || step === last ? 0 : -1}>{t('readCase')}</CaseLink>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
