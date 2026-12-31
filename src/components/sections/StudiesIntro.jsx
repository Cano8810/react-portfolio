import { lazy, useEffect, useRef } from 'react';
import { useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';
import { fingerDown, pullTo, scrollsByHand } from '../../hooks/useSmoothScroll';
import useOnScreen from '../../hooks/useOnScreen';
import useSoon from '../../hooks/useSoon';
import Safe from '../ui/Safe';
import styles from './StudiesIntro.module.css';

const Stage3D = lazy(() => import('../three/Stage3D'));
const CampusModel = lazy(() => import('../three/CampusModel'));
const CAMERA = { position: [0, 6.4, 15.5], fov: 33 };
const COMPLETE = 0.84;                                 // the same value as in CampusModel, which loads later

const ARIA = {
  de: 'Modell des Campus, dessen Gebäude sich beim Scrollen Geschoss für Geschoss zusammensetzen',
  en: 'Model of the campus whose buildings assemble storey by storey while scrolling',
  tr: 'Kaydırdıkça binaları kat kat birleşen kampüs modeli',
};

const StudiesIntro = () => {
  const { t, language } = useLanguage();
  const still = useReducedMotion();
  const wrap = useRef(null);
  const [near, close] = useOnScreen('900px');
  const visible = useSoon(1900) || close;
  const drive = useRef(still ? COMPLETE : 0);
  const api = useRef(null);

  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start 35%', 'end end'] });
  useMotionValueEvent(scrollYProgress, 'change', (p) => {
    if (still) return;
    drive.current = p;
    api.current?.();
  });

  // As soon as the heading shows while scrolling down, the page is drawn to the finished campus.
  // Once per visit from above: after that, scrolling builds the model by hand.
  // On a phone the finger holds it back: it starts when the finger leaves, and again after a stop on the way.
  const armed = useRef(true);
  const { scrollY } = useScroll();
  const pull = () => {
    if (still || !wrap.current?.offsetHeight) return;
    const vh = window.innerHeight;
    const { top, height } = wrap.current.getBoundingClientRect();
    if (top > vh * 0.95) armed.current = true;
    if (!armed.current || top > vh * 0.7) return;
    if (fingerDown()) return;
    armed.current = false;
    const way = height - vh * 0.65;                    // the same way that useScroll measures above
    const left = top - vh * 0.35 + way * COMPLETE;     // still to go until the campus is complete
    const touch = window.matchMedia('(pointer: coarse)').matches;
    if ((touch ? left < vh * 0.04 : top < -vh * 0.2) || !scrollsByHand()) return;
    // A swipe may already have come far, so the rest takes less time
    pullTo(window.scrollY + left, touch ? 0.8 + Math.min(1.1, left / vh) : 1.9, () => { armed.current = true; });
  };
  useMotionValueEvent(scrollY, 'change', pull);
  const latest = useRef(pull);
  latest.current = pull;
  useEffect(() => {
    // After the shared listener, which has just noted that the finger is gone
    const lift = () => latest.current();
    window.addEventListener('touchend', lift, { passive: true });
    return () => window.removeEventListener('touchend', lift);
  }, []);

  return (
    <div ref={wrap} className={styles.wrap}>
      <div ref={near} className={styles.pin}>
        <h2 className={styles.title}>{t('studiesIntroTitle')}</h2>
        <div className={styles.stage}>
          {visible && (
            <Safe broken={<img className={styles.still} src="/models/campus.webp" alt={ARIA[language]} />}>
              <Stage3D camera={CAMERA} controls={false} shadows label={ARIA[language]}>
                <CampusModel drive={drive} apiRef={api} />
              </Stage3D>
            </Safe>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudiesIntro;
