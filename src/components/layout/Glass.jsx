import { useEffect, useRef, useState } from 'react';
import styles from './Sidebar.module.css';

const RIM = 16;      // width of the bent edge in px
const RADIUS = 24;
const BEND = -52;    // strength of the refraction

/* Red moves the backdrop sideways, blue up and down. The neutral centre leaves it untouched,
   so only the rim acts like the edge of a thick lens. */
const lens = (w, h) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">
<defs><linearGradient id="r" x1="1" x2="0"><stop stop-color="#000"/><stop offset="1" stop-color="red"/></linearGradient>
<linearGradient id="b" x2="0" y2="1"><stop stop-color="#000"/><stop offset="1" stop-color="blue"/></linearGradient></defs>
<rect width="${w}" height="${h}"/><rect width="${w}" height="${h}" rx="${RADIUS}" fill="url(#r)"/>
<rect width="${w}" height="${h}" rx="${RADIUS}" fill="url(#b)" style="mix-blend-mode:difference"/>
<rect x="${RIM / 2}" y="${RIM / 2}" width="${w - RIM}" height="${h - RIM}" rx="${RADIUS - RIM / 2}" fill="hsl(0 0% 50%/.94)" style="filter:blur(7px)"/></svg>`)}`;

/* Only Chromium accepts an SVG filter as backdrop; the others get the blurred glass. */
const canBend = () => Boolean(window.chrome) && CSS.supports('backdrop-filter', 'url(#a)');

export default function Glass() {
  const pane = useRef(null);
  const map = useRef(null);
  const [bend, setBend] = useState(false);

  useEffect(() => {
    if (!canBend()) return undefined;
    setBend(true);
    let last = '';
    const observer = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width);
      const h = Math.round(entry.contentRect.height);
      if (!w || !h || last === `${w}x${h}`) return;
      last = `${w}x${h}`;
      map.current.setAttribute('href', lens(w, h));
    });
    observer.observe(pane.current);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={pane} className={styles.glass} data-bend={bend} />
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <filter id="nav-glass" colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
          <feImage ref={map} x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale={BEND} xChannelSelector="R" yChannelSelector="B" />
        </filter>
      </svg>
    </>
  );
}
