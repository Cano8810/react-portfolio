import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

const GlobalCursor = () => {
  const cursorRef = useRef(null);
  const scaleRef = useRef(1);
  const frameRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0, dirty: false });
  const visibleRef = useRef(false);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;
    if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return;

    document.body.classList.add('has-global-cursor');

    const scaleMap = {
      default: 1,
      heading: 1.45,
      selectable: 2.2,
      media: 6.4
    };

    const setCursor = (x, y, scale) => {
      cursor.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${scale})`;
    };

    // Guard against duplicates (e.g. dev strict mode / hot reload artifacts)
    const cursors = Array.from(document.querySelectorAll('.global-cursor'));
    cursors.forEach((el) => {
      if (el !== cursor) el.remove();
    });

    const flush = () => {
      frameRef.current = 0;
      const p = pointerRef.current;
      if (!p.dirty) return;
      p.dirty = false;
      setCursor(p.x, p.y, scaleRef.current);
    };

    const queueFlush = () => {
      if (frameRef.current) return;
      frameRef.current = window.requestAnimationFrame(flush);
    };

    const resolveType = (target) => {
      if (!target?.closest) return 'default';
      if (target.closest('[data-cursor="media"], img, video')) return 'media';
      if (target.closest('[data-cursor="heading"], h1, h2, h3, h4, h5, h6')) return 'heading';
      if (target.closest('[data-cursor="selectable"], a, button, [role="button"], input, textarea, select')) return 'selectable';
      return 'default';
    };

    const onMove = (event) => {
      pointerRef.current.x = event.clientX;
      pointerRef.current.y = event.clientY;
      pointerRef.current.dirty = true;
      queueFlush();
      if (!visibleRef.current) {
        visibleRef.current = true;
        cursor.style.opacity = '1';
      }
    };

    const onPointerOver = (event) => {
      const type = resolveType(event.target);
      const nextScale = scaleMap[type] || scaleMap.default;
      if (nextScale === scaleRef.current) return;
      scaleRef.current = nextScale;
      pointerRef.current.dirty = true;
      queueFlush();
    };

    const onPointerLeaveViewport = () => {
      visibleRef.current = false;
      cursor.style.opacity = '0';
      scaleRef.current = scaleMap.default;
    };
    const onMouseOut = (event) => {
      if (event.relatedTarget || event.toElement) return;
      const leftViewport =
        event.clientX <= 0 ||
        event.clientY <= 0 ||
        event.clientX >= window.innerWidth ||
        event.clientY >= window.innerHeight;
      if (leftViewport) onPointerLeaveViewport();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerover', onPointerOver, { passive: true });
    window.addEventListener('mouseout', onMouseOut);
    window.addEventListener('blur', onPointerLeaveViewport);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerover', onPointerOver);
      window.removeEventListener('mouseout', onMouseOut);
      window.removeEventListener('blur', onPointerLeaveViewport);
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
      document.body.classList.remove('has-global-cursor');
    };
  }, []);

  if (typeof document === 'undefined') return null;

  return createPortal(<div ref={cursorRef} className="global-cursor" aria-hidden="true" />, document.body);
};

export default GlobalCursor;
