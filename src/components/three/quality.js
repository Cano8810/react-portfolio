import { useSyncExternalStore } from 'react';

/* Sharpness of all 3D canvases. It starts as sharp as the screen allows and drops one step whenever a
   canvas cannot keep up, for all canvases at once and for the rest of the visit. */
const STEPS = [1.5, 1.25, 1];
const PIXELS = 4e6;            // more than this in one canvas is too much for built-in graphics
let step = 0;
const listeners = new Set();

const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };
const sharpness = () => Math.max(1, Math.min(window.devicePixelRatio || 1, STEPS[step], Math.sqrt(PIXELS / (window.innerWidth * window.innerHeight))));

export const useSharpness = () => useSyncExternalStore(subscribe, sharpness);

export function lessSharp() {
  const before = sharpness();
  while (step < STEPS.length - 1 && sharpness() === before) step += 1;
  if (sharpness() !== before) listeners.forEach((listener) => listener());
}
