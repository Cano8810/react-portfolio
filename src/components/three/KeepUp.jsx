import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { lessSharp } from './quality';

const SLOW = 18.5;             // milliseconds per picture, about 54 pictures per second
const COUNT = 45;

/* Measures how long the pictures of a canvas take while it moves and lowers the sharpness if that is too long. */
export default function KeepUp() {
  const m = useRef({ last: 0, sum: 0, n: 0, skip: 20 });
  useFrame(() => {
    const t = m.current;
    const now = performance.now();
    const time = now - t.last;
    t.last = now;
    if (time > 120) { t.sum = 0; t.n = 0; return; }     // it stood still in between
    if (t.skip > 0) { t.skip -= 1; return; }
    t.sum += time;
    t.n += 1;
    if (t.n < COUNT) return;
    if (t.sum / t.n > SLOW) { lessSharp(); t.skip = 20; }
    t.sum = 0;
    t.n = 0;
  });
  return null;
}
