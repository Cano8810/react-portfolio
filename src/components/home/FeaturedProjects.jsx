import { lazy, useEffect, useRef, useState } from 'react';
import { useMotionValueEvent, useScroll } from 'framer-motion';
import { IconArrowLeft, IconArrowRight } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { cases, featured, findCase } from '../../data/cases';
import { ENTER, HOLD, LEAD, PINNED, STEP } from '../../data/assembly';
import { getLenis, scrollToSection, scrollToTarget } from '../../hooks/useSmoothScroll';
import useInView from '../../hooks/useInView';
import useOnScreen from '../../hooks/useOnScreen';
import CaseCover from '../case/CaseCover';
import CaseLink from '../case/CaseLink';
import ArrowText from '../ui/ArrowText';
import Safe from '../ui/Safe';
import s from './FeaturedProjects.module.css';

const WorkStage = lazy(() => import('../three/WorkStage'));

const TXT = {
  de: { title: 'Projekte, bis ins Detail dokumentiert', all: `Alle ${cases.length} Fallstudien`, back: 'Vorheriges Projekt', next: 'Nächstes Projekt' },
  en: { title: 'Projects, documented in detail', all: `All ${cases.length} case studies`, back: 'Previous project', next: 'Next project' },
  tr: { title: 'Ayrıntısına kadar belgelenmiş projeler', all: `${cases.length} vaka çalışmasının tümü`, back: 'Önceki proje', next: 'Sonraki proje' },
};

const items = featured.map(findCase);
const last = items.length - 1;
const HEIGHT = LEAD + ENTER + last * STEP + HOLD + 200;
const ease = (t) => { const k = Math.min(1, Math.max(0, (t - 0.16) / 0.68)); return k * k * (3 - 2 * k); };
const part = (value, from, to) => Math.min(1, Math.max(0, (value - from) / (to - from)));

function Fail({ onFail }) {
  useEffect(onFail, [onFail]);
  return null;
}

/* Without the pinned stage: a row of projects to swipe through. */
function Row({ t }) {
  const { l } = useLanguage();
  const [room] = useState(() => window.matchMedia(PINNED).matches);
  return (
    <section id="work" data-theme="dark" data-dark-zone="" data-room={room} className={`${s.section} ${s.plain}`}>
      <header className={s.intro}><h2 className="section-title">{t.title}</h2></header>
      <ul className={s.panels} data-lenis-prevent="">
        {items.map((item, i) => (
          <li key={item.slug} className={s.panel}>
            <CaseLink slug={item.slug}>
              <span data-cover className={s.frame}><CaseCover item={item} eager={i === 0} className={s.cover} /></span>
              <span className={s.text}>
                <strong><ArrowText text={l(item.title)} size={24} /></strong>
                <span>{l(item.teaser)}</span>
              </span>
            </CaseLink>
          </li>
        ))}
      </ul>
      <div className={s.intro}><button type="button" className="btn" onClick={() => scrollToSection('fallstudien')}>{t.all}</button></div>
    </section>
  );
}

/* The parts of the machine above fold into the surface of this section. Then the projects circle
   on a ring: by scrolling, dragging, or with the arrows. Scrolling is the only source of the position. */
function Stage({ t, onFail }) {
  const { l, t: tr } = useLanguage();
  const section = useRef(null);
  const stage = useRef(null);
  const link = useRef(null);
  const [near, visible] = useOnScreen('900px');
  const inView = useInView(section, '0px');
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const drive = useRef({ build: 0, enter: 0, pos: 0, hover: false });
  const drag = useRef(null);

  const unit = () => section.current.offsetHeight / HEIGHT;         // pixels per percent of the screen
  const { scrollY } = useScroll();
  const apply = () => {
    if (!section.current?.offsetHeight) return;
    const way = -section.current.getBoundingClientRect().top / unit();
    const raw = Math.min(last, Math.max(0, (way - LEAD - ENTER) / STEP));
    const index = Math.floor(raw);
    drive.current.build = part(way, 0, LEAD - 8);
    drive.current.enter = part(way, LEAD - 8, LEAD + ENTER);
    drive.current.pos = index + ease(raw - index);
    setActive(Math.round(drive.current.pos));
    setReady(drive.current.build >= 1);
  };
  useMotionValueEvent(scrollY, 'change', apply);
  useEffect(apply, []);                                            // eslint-disable-line react-hooks/exhaustive-deps

  const topOf = (index) => section.current.getBoundingClientRect().top + window.scrollY + (LEAD + ENTER + index * STEP + (index ? 0 : 2)) * unit();
  const goTo = (index, options) => scrollToTarget(topOf(Math.min(last, Math.max(0, index))), options);

  const onPointerDown = (event) => {
    if (!ready || event.button !== 0 || event.target.closest('button')) return;
    drag.current = { x: event.clientX, y: event.clientY, from: window.scrollY, moved: false, speed: 0, at: event.timeStamp, lastX: event.clientX };
  };
  useEffect(() => {
    const move = (event) => {
      const d = drag.current;
      if (!d) return;
      const dx = event.clientX - d.x;
      if (!d.moved) {
        if (Math.abs(event.clientY - d.y) > 12 && Math.abs(event.clientY - d.y) > Math.abs(dx)) { drag.current = null; return; }
        if (Math.abs(dx) < 7) return;
        d.moved = true;
        stage.current.dataset.drag = 'true';
      }
      d.speed = (event.clientX - d.lastX) / Math.max(1, event.timeStamp - d.at);
      d.lastX = event.clientX;
      d.at = event.timeStamp;
      const [low, high] = [topOf(0), topOf(last)];
      const y = Math.min(high, Math.max(low, d.from - (dx / (link.current.offsetWidth * 1.1)) * STEP * unit()));
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(y, { immediate: true });
      else window.scrollTo(0, y);
    };
    const up = () => {
      const d = drag.current;
      drag.current = null;
      if (!d?.moved) return;
      delete stage.current.dataset.drag;
      stage.current.dataset.dragged = 'true';                       // swallow the click that follows
      setTimeout(() => { if (stage.current) delete stage.current.dataset.dragged; }, 60);
      const raw = (window.scrollY - topOf(0)) / (STEP * unit());
      goTo(Math.round(raw - Math.max(-0.7, Math.min(0.7, d.speed * 0.6))), { duration: 0.8 });
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  });

  const item = items[active];
  const hover = (on) => () => { drive.current.hover = on; };
  return (
    <section ref={section} id="work" data-theme="dark" data-enter={(LEAD + ENTER + 2) / 100} className={`${s.section} ${s.pinned}`} style={{ '--height': HEIGHT, '--lead': -100 - LEAD }}>
      <i className={s.zone} style={{ '--from': LEAD * 0.62 + 50 }} data-dark-zone="" aria-hidden="true" />
      <div ref={near} className={s.pin}>
        <div
          ref={stage}
          className={s.stage}
          data-ready={ready}
          onPointerDown={onPointerDown}
          onClickCapture={(event) => { if (stage.current.dataset.dragged) { event.preventDefault(); event.stopPropagation(); } }}
          onDragStart={(event) => event.preventDefault()}
        >
          {visible && <Safe broken={<Fail onFail={onFail} />}><WorkStage drive={drive} items={items} active={inView} source={stage} /></Safe>}
          <div className={s.over} inert={ready ? undefined : ''}>
            <h2 className={`section-title ${s.title}`}>{t.title}</h2>
            <CaseLink ref={link} slug={item.slug} className={s.front} aria-label={l(item.title)} tabIndex={-1} onPointerEnter={hover(true)} onPointerLeave={hover(false)} />
            <div className={s.info}>
              <div key={item.slug} className={s.project} aria-live="polite">
                <h3>{l(item.title)}</h3>
                <p>{l(item.teaser)}</p>
              </div>
              <div className={s.controls}>
                <CaseLink slug={item.slug} className="btn btn-primary">{tr('readCase')}</CaseLink>
                <button type="button" className={s.arrow} disabled={active === 0} onClick={() => goTo(active - 1)} aria-label={t.back}><IconArrowLeft size={20} aria-hidden="true" /></button>
                <button type="button" className={s.arrow} disabled={active === last} onClick={() => goTo(active + 1)} aria-label={t.next}><IconArrowRight size={20} aria-hidden="true" /></button>
                <button type="button" className={s.all} onClick={() => scrollToSection('fallstudien')}><ArrowText text={t.all} /></button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function FeaturedProjects() {
  const { language } = useLanguage();
  const [pinned, setPinned] = useState(() => window.matchMedia(PINNED).matches);
  const [fail] = useState(() => () => setPinned(false));
  return pinned ? <Stage t={TXT[language]} onFail={fail} /> : <Row t={TXT[language]} />;
}
