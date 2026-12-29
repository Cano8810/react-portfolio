import { useEffect, useRef } from 'react';
import styles from './ParticleTextTitle.module.css';

const DEFAULT_LINES = ['DESIGN', 'X', 'ENGINEERING'];

const FONT_SIZE = 145;
const LINE_GAP = 30;
const fontOf = (size) => `400 ${size}px "Sand", "Space Grotesk", "Inter", sans-serif`;

const FRAME_MS = 1000 / 60;
const PULL = 0.01;
const DAMPING = 0.92;
const POINTER_FORCE = 7000;
const POINTER_IDLE_MS = 250;

// Packed as ABGR for a little-endian Uint32Array.
const abgr = (r, g, b) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
// #d2b48c, slightly brightened. The light page uses anthracite, larger grains and a tighter grid.
const LOOK = {
  dark: { color: abgr(255, 219, 168), size: 1, gap: 2 },
  light: { color: abgr(24, 25, 28), size: 2, gap: 2 },
};

/** Rasterises the text and returns the [x, y, x, y, ...] home position of every particle,
    moved by the place of the text box on the stage. */
const sampleText = (lines, width, height, gap, left, top) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  // Shrink the text when the stage is too small for the full size.
  ctx.font = fontOf(FONT_SIZE);
  const widest = Math.max(...lines.map((line) => ctx.measureText(line).width), 1);
  const fullHeight = lines.length * FONT_SIZE + (lines.length - 1) * LINE_GAP;
  const scale = Math.min(1, (width - 24) / widest, height / fullHeight);
  const lineHeight = (FONT_SIZE + LINE_GAP) * scale;

  ctx.font = fontOf(FONT_SIZE * scale);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const firstLineY = height / 2 - ((lines.length - 1) * lineHeight) / 2 - 10 * scale;
  lines.forEach((line, i) => ctx.fillText(line, width / 2, firstLineY + i * lineHeight));

  const { data } = ctx.getImageData(0, 0, width, height);
  const spacing = scale < 0.6 ? Math.min(gap + 1, 2) : gap + 1;
  const points = [];
  for (let x = 0; x < width; x += spacing) {
    for (let y = 0; y < height; y += spacing) {
      if (data[(y * width + x) * 4 + 3] > 0) points.push(x + left, y + top);
    }
  }
  return points;
};

/* The text belongs to `box`, but the canvas covers the whole `stage`: particles fly up to the
   edge of the page. The canvas itself lets every click through. */
const createParticleField = (canvas, box, stage, { lines, size, gap, color }) => {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let count = 0;
  let image = null;
  let pixels = null;
  let baseAmp = 0;
  let layout = '';
  let dirtyTop = 0;
  let dirtyBottom = 0;
  let homeX, homeY, x, y, vx, vy, phase, speed, amp;

  let frame = 0;
  let lastFrame = 0;
  let pointerX = -1;
  let pointerY = -1;
  let lastPointerMove = 0;

  const build = () => {
    const area = stage.getBoundingClientRect();
    const place = box.getBoundingClientRect();
    const nextWidth = Math.round(stage.clientWidth);
    const nextHeight = Math.round(area.height);
    const left = Math.round(place.left - area.left);
    const top = Math.round(place.top - area.top);
    const textWidth = Math.round(place.width);
    const textHeight = Math.round(place.height);
    if (!ctx || !nextWidth || !nextHeight || !textWidth || !textHeight) return;
    const next = [nextWidth, nextHeight, left, top, textWidth, textHeight].join();
    if (next === layout) return;
    layout = next;
    canvas.style.left = `${-left}px`;
    canvas.style.top = `${-top}px`;
    canvas.style.width = `${nextWidth}px`;
    canvas.style.height = `${nextHeight}px`;

    width = nextWidth;
    height = nextHeight;
    dirtyTop = 0;
    dirtyBottom = 0;
    canvas.width = width;
    canvas.height = height;
    image = ctx.createImageData(width, height);
    pixels = new Uint32Array(image.data.buffer);
    baseAmp = Math.max(0.6, Math.min(textWidth, textHeight) * 0.0035);

    const points = sampleText(lines, textWidth, textHeight, gap, left, top);
    const nextCount = points.length / 2;
    const grow = (previous, init) => {
      const next = new Float32Array(nextCount);
      for (let i = 0; i < nextCount; i++) next[i] = i < count ? previous[i] : init();
      return next;
    };

    x = grow(x, () => Math.random() * width);
    y = grow(y, () => Math.random() * height);
    vx = grow(vx, () => Math.random() * 10 - 5);
    vy = grow(vy, () => Math.random() * 10 - 5);
    phase = grow(phase, () => Math.random() * Math.PI * 2);
    speed = grow(speed, () => 0.55 + Math.random() * 0.95);
    amp = grow(amp, () => baseAmp * (0.45 + Math.random() * 0.65));
    homeX = new Float32Array(nextCount);
    homeY = new Float32Array(nextCount);
    for (let i = 0; i < nextCount; i++) {
      homeX[i] = points[i * 2];
      homeY[i] = points[i * 2 + 1];
    }
    count = nextCount;
  };

  const step = (now) => {
    const t = now * 0.001;
    const pushing = pointerX >= 0 && now - lastPointerMove <= POINTER_IDLE_MS;

    for (let i = 0; i < count; i++) {
      // Every particle hovers around its home position.
      const p = phase[i] + t * speed[i];
      const targetX = homeX[i] + Math.cos(p * 1.31) * amp[i];
      const targetY =
        homeY[i] + Math.sin(p * 1.67) * amp[i] + Math.sin(homeX[i] * 0.009 + t * 1.05) * baseAmp * 0.2;

      const dx = targetX - x[i];
      const dy = targetY - y[i];
      if (dx * dx + dy * dy < 1) {
        x[i] = targetX + 0.25;
        y[i] = targetY + 0.25;
      }

      let forceX = dx * PULL;
      let forceY = dy * PULL;
      if (pushing) {
        const px = x[i] - pointerX;
        const py = y[i] - pointerY;
        const distSq = Math.max(px * px + py * py, 1);
        const push = POINTER_FORCE / (distSq * Math.sqrt(distSq));
        forceX += px * push;
        forceY += py * push;
      }

      vx[i] = (vx[i] + forceX) * DAMPING;
      vy[i] = (vy[i] + forceY) * DAMPING;
      x[i] += vx[i];
      y[i] += vy[i];
    }
  };

  // Only the rows between the highest and the lowest particle are cleared and copied
  const draw = () => {
    pixels.fill(0, dirtyTop * width, dirtyBottom * width);
    const [oldTop, oldBottom] = [dirtyTop, dirtyBottom];
    dirtyTop = height;
    dirtyBottom = 0;
    for (let i = 0; i < count; i++) {
      const left = x[i] | 0;
      const top = y[i] | 0;
      if (left < 0 || top < 0 || left >= width || top >= height) continue;
      const right = Math.min(left + size, width);
      const bottom = Math.min(top + size, height);
      if (top < dirtyTop) dirtyTop = top;
      if (bottom > dirtyBottom) dirtyBottom = bottom;
      for (let py = top; py < bottom; py++) {
        for (let px = left; px < right; px++) pixels[py * width + px] = color;
      }
    }
    if (dirtyTop > dirtyBottom) dirtyTop = dirtyBottom;
    const from = Math.min(oldTop, dirtyTop);
    ctx.putImageData(image, 0, 0, 0, from, width, Math.max(oldBottom, dirtyBottom) - from);
  };

  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    const elapsed = now - lastFrame;
    if (!count || elapsed < FRAME_MS - 1) return;
    lastFrame = now - (elapsed % FRAME_MS);
    step(now);
    draw();
  };

  const onPointerMove = (event) => {
    const area = canvas.getBoundingClientRect();
    pointerX = event.clientX - area.left;
    pointerY = event.clientY - area.top;
    lastPointerMove = performance.now();
  };
  const onPointerLeave = () => {
    pointerX = -1;
    pointerY = -1;
  };
  // A click sends every particle to a new random spot within the text.
  const onClick = (event) => {
    if (event.target.closest('a, button')) return;
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [homeX[i], homeX[j]] = [homeX[j], homeX[i]];
      [homeY[i], homeY[j]] = [homeY[j], homeY[i]];
    }
  };

  stage.addEventListener('pointermove', onPointerMove, { passive: true });
  stage.addEventListener('pointerleave', onPointerLeave);
  stage.addEventListener('click', onClick);

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  return {
    build,
    start: () => {
      if (!frame) frame = requestAnimationFrame(tick);
    },
    stop,
    destroy: () => {
      stop();
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerleave', onPointerLeave);
      stage.removeEventListener('click', onClick);
    }
  };
};

const ParticleTextTitle = ({ lines = DEFAULT_LINES, theme = 'dark', className = '' }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const box = canvas.parentElement;
    const stage = box.closest('section');
    const field = createParticleField(canvas, box, stage, {
      lines,
      ...LOOK[theme],
    });
    let mounted = true;

    // Rebuild on resize, but only once the display font can be measured.
    const resizeObserver = new ResizeObserver(field.build);
    const fontLoaded = document.fonts?.load
      ? document.fonts.load(fontOf(FONT_SIZE)).catch(() => {})
      : Promise.resolve();
    fontLoaded.then(() => {
      if (!mounted) return;
      resizeObserver.observe(stage);
      resizeObserver.observe(box);
    });

    // No work while the title is scrolled out of view.
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) field.start();
      else field.stop();
    });
    visibilityObserver.observe(canvas);

    return () => {
      mounted = false;
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      field.destroy();
    };
  }, [lines, theme]);

  return (
    <div className={`${styles.wrapper} ${className}`}>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
    </div>
  );
};

export default ParticleTextTitle;
