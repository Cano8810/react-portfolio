import { useEffect, useState } from 'react';

/* Turns true some milliseconds after the page is on show. The 3D stages use it to set themselves up one after
   the other right after the intro: a new canvas in the middle of scrolling can hold the page for a second.
   Phones have less memory, so `wideOnly` leaves a stage there until someone comes near it. */
export default function useSoon(delay, wideOnly = false) {
  const [soon, setSoon] = useState(false);
  useEffect(() => {
    if (!delay || navigator.connection?.saveData) return undefined;
    if (wideOnly && !window.matchMedia('(min-width: 861px)').matches) return undefined;
    const timer = window.setTimeout(() => setSoon(true), delay);
    return () => window.clearTimeout(timer);
  }, [delay, wideOnly]);
  return soon;
}
