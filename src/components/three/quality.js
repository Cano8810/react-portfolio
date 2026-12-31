import { useEffect, useState } from 'react';

/* Sharpness of all 3D canvases. It starts as sharp as the screen allows and drops one step whenever a
   canvas cannot keep up, for all canvases and for the rest of the visit. A new size means new memory on the
   graphics card, so they change one after the other: all at once would stop the page for a moment. */
const STEPS = [1.5, 1.25, 1];
const PIXELS = 4e6;            // more than this in one canvas is too much for built-in graphics
const PAUSE = 160;             // milliseconds between two canvases
let step = 0;
const listeners = new Set();

const sharpness = () => Math.max(1, Math.min(window.devicePixelRatio || 1, STEPS[step], Math.sqrt(PIXELS / (window.innerWidth * window.innerHeight))));

export function useSharpness() {
  const [value, setValue] = useState(sharpness);
  useEffect(() => {
    const update = () => setValue(sharpness());
    update();                                            // it may have changed before this canvas was there
    listeners.add(update);
    return () => listeners.delete(update);
  }, []);
  return value;
}

export function lessSharp() {
  const before = sharpness();
  while (step < STEPS.length - 1 && sharpness() === before) step += 1;
  if (sharpness() === before) return;
  [...listeners].forEach((listener, i) => window.setTimeout(() => { if (listeners.has(listener)) listener(); }, i * PAUSE));
}
