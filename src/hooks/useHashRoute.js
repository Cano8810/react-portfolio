import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

/* Tiny hash router: '' is the home page, '#/fallstudie/<slug>' a case study.
   Hash based, so the build runs on any static host without rewrite rules. */
const listeners = new Set();
let snapshot = window.location.hash;

/* Where the visitor left the home page, so that "back" returns to the same spot. */
export const homeScroll = { current: 0 };
const isCase = (hash) => hash.startsWith('#/fallstudie/');
window.history.scrollRestoration = 'manual';

const emit = () => {
  if (!isCase(snapshot) && isCase(window.location.hash)) homeScroll.current = window.scrollY;
  snapshot = window.location.hash;
  listeners.forEach((fn) => fn());
};
window.addEventListener('hashchange', () => {
  if (snapshot !== window.location.hash) emit();
});

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export const casePath = (slug) => `#/fallstudie/${slug}`;

export default function useHashRoute() {
  const hash = useSyncExternalStore(subscribe, () => snapshot);
  const match = /^#\/fallstudie\/([a-z0-9-]+)/.exec(hash);
  return { slug: match ? match[1] : null };
}

/* Cross-fades between pages where the browser supports view transitions.
   `sourceEl` (e.g. a card image) morphs into the header image of the case. */
export function navigate(hash, sourceEl) {
  const go = () => {
    if (hash) window.history.pushState(null, '', hash);
    else window.history.pushState(null, '', window.location.pathname + window.location.search);
    flushSync(emit);
  };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduced) {
    go();
    return;
  }
  if (sourceEl) {
    // From case to case the old header image still carries the name, and it may exist only once
    const old = document.querySelector('[data-case-cover]');
    if (old) old.style.viewTransitionName = 'none';
    sourceEl.style.viewTransitionName = 'case-cover';
  }
  const transition = document.startViewTransition(() => {
    if (sourceEl) sourceEl.style.viewTransitionName = '';
    go();
  });
  // An aborted transition (fast double navigation) is not an error for us.
  transition.ready.catch(() => {});
  transition.finished.catch(() => {});
}
