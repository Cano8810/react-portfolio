import { useEffect } from 'react';
import Lenis from '@studio-freight/lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let lenisInstance = null;
let ownWay = 0;          // when the page last started to move by itself
let finger = false;      // a finger lies on the screen
let handAt = -1;         // when the visitor last scrolled down by wheel, key or finger

export function getLenis() {
  return lenisInstance;
}

export function scrollToTarget(target, options = {}) {
  ownWay = performance.now();
  if (lenisInstance) {
    lenisInstance.scrollTo(target, { duration: 1.2, easing: (t) => 1 - Math.pow(1 - t, 3), ...options });
    return;
  }
  const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: y, behavior: 'smooth' });
}

/* Changes the position without animation, e.g. after a page change. */
export function jumpTo(y) {
  ownWay = performance.now();
  if (lenisInstance) {
    lenisInstance.resize();
    lenisInstance.scrollTo(y, { immediate: true, force: true });
  } else {
    window.scrollTo(0, y);
  }
}

/* True while the page moves down because the visitor wants it to, not on the way to a menu target. */
export const scrollsByHand = () => handAt > ownWay && performance.now() - handAt < 1600;

/* While a finger holds the page, the browser moves it and nothing else can. */
export const fingerDown = () => finger;

/* Draws the page down to `y` like something heavy that gains speed and lands softly.
   Scrolling up lets go at once, and so does a finger: then `onHold` is called. */
export function pullTo(y, duration, onHold) {
  if (!lenisInstance) return;
  const lenis = lenisInstance;
  const byTouch = window.matchMedia('(pointer: coarse)').matches;
  let waiting = 0;
  const release = (event) => {
    if (event.type === 'wheel' && event.deltaY >= 0) return;
    window.clearTimeout(waiting);
    document.body.style.overflowY = '';
    lenis.isLocked = false;
    lenis.reset();
    done();
    if (event.type === 'touchstart') onHold?.();
  };
  const done = () => {
    window.removeEventListener('wheel', release, { capture: true });
    window.removeEventListener('touchstart', release, { capture: true });
  };
  const start = () => {
    document.body.style.overflowY = '';
    scrollToTarget(y, { duration, lock: true, force: true, easing: (t) => (t < 0.45 ? 2.2222 * t * t : 1 - (1 - t) ** 3 * 3.3058), onComplete: done });
  };
  window.addEventListener('wheel', release, { capture: true, passive: true });
  window.addEventListener('touchstart', release, { capture: true, passive: true });
  if (!byTouch) { start(); return; }
  // A swipe keeps rolling after the finger has left. A page that cannot scroll for a moment stops that.
  document.body.style.overflowY = 'hidden';
  waiting = window.setTimeout(start, 60);
}

/* Every section arrives in its own chunk, in any order. */
const SECTIONS = ['about', 'maschine', 'work', 'studies', 'roboter', 'lab', 'profile', 'vault', 'contact'];

// data-enter: how many screens the entrance animation of a section takes
const positionOf = (el) => (el.id === 'hero' ? 0 : el.getBoundingClientRect().top + window.scrollY + Number(el.dataset.enter || 0) * window.innerHeight);

function travelTo(el, corrections) {
  lenisInstance?.resize();
  const y = positionOf(el);
  scrollToTarget(y, {
    // Something above may have grown on the way. Not called when the visitor scrolls in between.
    // One frame later, because Lenis stops whatever is running right after this call.
    onComplete: () => requestAnimationFrame(() => {
      if (corrections > 0 && el.isConnected && Math.abs(positionOf(el) - y) > 4) travelTo(el, corrections - 1);
    }),
  });
}

/* Waits until the target and everything that moves it are there, also on a slow line.
   Gives up as soon as the visitor scrolls on their own. */
export function scrollToSection(id, until = performance.now() + 15000, from = null) {
  const el = document.getElementById(id);
  const complete = SECTIONS.every((name) => document.getElementById(name));
  const late = performance.now() > until;
  if (el && (complete || late || id === 'hero')) travelTo(el, 2);
  else if (!late) requestAnimationFrame(() => {
    if (from === null || Math.abs(window.scrollY - from) < 40) scrollToSection(id, until, window.scrollY);
  });
}

export default function useSmoothScroll() {
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (prefersReducedMotion) return undefined;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.5,
    });

    lenisInstance = lenis;

    let touchY = 0;
    const onWheel = (event) => { if (event.deltaY > 0) handAt = performance.now(); else handAt = -1; };
    const onKey = (event) => { if (['ArrowDown', 'PageDown', ' '].includes(event.key)) handAt = performance.now(); };
    const onTouchStart = (event) => { finger = true; touchY = event.touches[0].clientY; };
    const onTouchMove = (event) => { handAt = event.touches[0].clientY < touchY ? performance.now() : -1; touchY = event.touches[0].clientY; };
    const onTouchEnd = (event) => { finger = event.touches.length > 0; };
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { capture: true, passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { capture: true, passive: true });

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd, { capture: true });
      window.removeEventListener('touchcancel', onTouchEnd, { capture: true });
      lenis.destroy();
      lenisInstance = null;
    };
  }, []);
}
