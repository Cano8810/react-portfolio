import { lazy, useCallback, useEffect, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { IconArrowRight, IconLock } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { ACCESS_CODE, entries } from '../../data/vault';
import useOnScreen from '../../hooks/useOnScreen';
import useSoon from '../../hooks/useSoon';
import { scrollToSection } from '../../hooks/useSmoothScroll';
import EyeToggle from '../ui/EyeToggle';
import Safe from '../ui/Safe';
import ArrowText from '../ui/ArrowText';
import s from './PrivateArea.module.css';

const Stage3D = lazy(() => import('../three/Stage3D'));
const VaultDoor = lazy(() => import('../three/VaultDoor'));
const GLYPHS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*+-=';
const CAMERA = { position: [0, 0, 8.6], fov: 32 };

const TXT = {
  de: { title: 'Privater Bereich', lead: 'Diese Tür öffnet sich nur mit Zugangscode. Sie bekommen ihn von mir persönlich.', code: 'Zugangscode', open: 'Tür öffnen', wrong: 'Dieser Code passt nicht. Bitte prüfen Sie die Eingabe.', show: 'Code anzeigen', hide: 'Code verbergen', welcome: 'Willkommen', empty: 'Die Tür ist offen. Hier liegen noch keine Unterlagen bereit. Sagen Sie mir, was Sie brauchen.', filled: 'Die Tür ist offen. Diese Unterlagen sind für Sie:', close: 'Tür schließen', aria: 'Runde Tresortür, die sich beim Scrollen aus ihren Einzelteilen zusammensetzt' },
  en: { title: 'Private area', lead: 'This door only opens with an access code. You get it from me in person.', code: 'Access code', open: 'Open door', wrong: 'This code does not fit. Please check your input.', show: 'Show code', hide: 'Hide code', welcome: 'Welcome', empty: 'The door is open. There are no documents here yet. Tell me what you need.', filled: 'The door is open. These documents are for you:', close: 'Close door', aria: 'Round vault door that assembles from its parts while scrolling' },
  tr: { title: 'Özel alan', lead: 'Bu kapı yalnızca erişim koduyla açılır. Kodu benden kişisel olarak alırsınız.', code: 'Erişim kodu', open: 'Kapıyı aç', wrong: 'Bu kod uymuyor. Lütfen girişinizi kontrol edin.', show: 'Kodu göster', hide: 'Kodu gizle', welcome: 'Hoş geldiniz', empty: 'Kapı açık. Burada henüz belge yok. Neye ihtiyacınız olduğunu bana yazın.', filled: 'Kapı açık. Bu belgeler sizin için:', close: 'Kapıyı kapat', aria: 'Kaydırdıkça parçalarından birleşen yuvarlak kasa kapısı' },
};

/* The parts of a vault door fly together and form the entrance to the private area. */
export default function PrivateArea() {
  const { language, l, t: tr } = useLanguage();
  const t = TXT[language];
  const still = useReducedMotion();
  const wrap = useRef(null);
  const input = useRef(null);
  const heading = useRef(null);
  const [near, close] = useOnScreen('900px');
  const visible = useSoon(3500, true) || close;
  const drive = useRef({ build: still ? 1 : 0, open: 0 });
  const api = useRef(null);
  const [wide] = useState(() => window.matchMedia('(min-width: 861px)').matches);
  const [code, setCode] = useState('');
  const [plain, setPlain] = useState(false);
  const [error, setError] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [scramble, setScramble] = useState(null);
  const timer = useRef(0);
  const moved = useRef(false);

  useEffect(() => () => clearInterval(timer.current), []);

  /* The characters shuffle for a moment and settle from left to right (or dissolve when hiding) */
  const toggle = () => {
    if (scramble !== null) return false;
    const show = !plain;
    if (still || !code) {
      setPlain(show);
      return true;
    }
    let step = 0;
    setPlain(true);
    const tick = () => {
      step += 1;
      if (step > 15) {
        clearInterval(timer.current);
        setScramble(null);
        setPlain(show);
        return;
      }
      const done = Math.floor((step / 15) * code.length);
      setScramble([...code].map((char, i) => ((i < done) === show ? char : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(''));
    };
    tick();
    timer.current = setInterval(tick, 50);
    return true;
  };

  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start 60%', 'end end'] });
  const build = useCallback((p) => {
    drive.current.build = still ? 1 : Math.min(1, p / 0.72);
    api.current?.();
  }, [still]);
  useMotionValueEvent(scrollYProgress, 'change', build);

  // The text waits until the flying parts have left its place
  const opacity = useTransform(scrollYProgress, [0.34, 0.52], [0, 1]);

  // Keep keyboard and screen reader users where the content changed
  useEffect(() => {
    drive.current.open = unlocked ? 1 : 0;
    api.current?.();
    if (!moved.current) return;
    (unlocked ? heading : input).current?.focus({ preventScroll: true });
  }, [unlocked]);

  const submit = (event) => {
    event.preventDefault();
    if (scramble !== null) return;
    if (code.trim() !== ACCESS_CODE) {
      setError(true);
      input.current.select();
      return;
    }
    moved.current = true;
    setError(false);
    setCode('');
    setUnlocked(true);
  };

  return (
    <section ref={wrap} id="vault" data-theme="dark" data-dark-zone="" data-enter={still ? 0 : 1.15} className={s.section}>
      <div ref={near} className={s.pin}>
        <div className={s.stage}>
          {visible && (
            <Safe broken={<img className={s.still} src="/models/vault-door.webp" alt={t.aria} />}>
              <Stage3D camera={CAMERA} controls={false} label={t.aria}>
                <VaultDoor drive={drive} apiRef={api} x={wide ? -1.38 : 0} />
              </Stage3D>
            </Safe>
          )}
        </div>

        <motion.div className={s.copy} style={wide && !still ? { opacity } : undefined}>
          {unlocked ? (
            <div key="open" className={s.view}>
              <h2 ref={heading} tabIndex={-1} className="section-title">{t.welcome}</h2>
              <p className="section-lead">{entries.length ? t.filled : t.empty}</p>
              {entries.length > 0 && (
                <ul className={s.entries}>
                  {entries.map((entry, i) => (
                    <li key={i}>
                      <a href={entry.href}><ArrowText text={l(entry.title)} size={18} /></a>
                      <p>{l(entry.text)}</p>
                    </li>
                  ))}
                </ul>
              )}
              <div className={s.actions}>
                <button type="button" className="btn btn-primary" onClick={() => scrollToSection('contact')}>{tr('contactTitle')}</button>
                <button type="button" className="btn" onClick={() => setUnlocked(false)}><IconLock size={18} aria-hidden="true" /> {t.close}</button>
              </div>
            </div>
          ) : (
            <div key="closed" className={s.view}>
              <h2 className="section-title">{t.title}</h2>
              <p className="section-lead">{t.lead}</p>
              <form onSubmit={submit} className={s.form}>
                <label htmlFor="vault-code">{t.code}</label>
                <div className={s.field} data-error={error}>
                  <input
                    ref={input}
                    id="vault-code"
                    type={plain ? 'text' : 'password'}
                    value={scramble ?? code}
                    readOnly={scramble !== null}
                    onChange={(event) => { setCode(event.target.value); setError(false); }}
                    autoComplete="off"
                    required
                    aria-invalid={error}
                    aria-describedby="vault-error"
                  />
                  <EyeToggle shown={plain} onToggle={toggle} label={plain ? t.hide : t.show} />
                </div>
                <p id="vault-error" className={s.error} role="alert">{error ? t.wrong : ''}</p>
                <button type="submit" className="btn btn-primary">{t.open} <IconArrowRight size={19} aria-hidden="true" /></button>
              </form>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
