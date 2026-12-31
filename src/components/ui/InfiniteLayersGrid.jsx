import { useEffect, useRef, useCallback } from 'react';
import gsap from 'gsap';
import styles from './InfiniteLayersGrid.module.css';

/**
 * Infinite parallax draggable grid.
 * Adapted from JorgeCapillo/infinite-layers-grid (Codrops).
 *
 * Uses container dimensions (not window) so it works inside modals.
 * Caption text uses a manual line-mask reveal animation.
 */
export default function InfiniteLayersGrid({
  items = [],
  layout = [],
  originalSize = { w: 1522, h: 1238 },
  onItemClick,
}) {
  const containerRef = useRef(null);
  const gridRef = useRef(null);

  const destroy = useCallback(() => {
    if (gridRef.current) {
      gridRef.current.destroy();
      gridRef.current = null;
    }
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || items.length === 0) return;

    const scroll = {
      ease: 0.06,
      current: { x: 0, y: 0 },
      target: { x: 0, y: 0 },
      last: { x: 0, y: 0 },
      delta: { x: { c: 0, t: 0 }, y: { c: 0, t: 0 } },
    };

    let isDragging = false;
    const drag = { startX: 0, startY: 0, scrollX: 0, scrollY: 0 };
    const mouse = {
      x: { t: 0.5, c: 0.5 },
      y: { t: 0.5, c: 0.5 },
      press: { t: 0, c: 0 },
    };

    // Use container bounds, not window
    let cW = 0;
    let cH = 0;
    let cRect = { left: 0, top: 0 };
    let tileSize = { w: 0, h: 0 };
    let gridItems = [];
    let rafId = null;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.remove(styles.captionHidden);
          entry.target.classList.add(styles.captionVisible);
        } else {
          entry.target.classList.remove(styles.captionVisible);
          entry.target.classList.add(styles.captionHidden);
        }
      });
    });

    function buildCaptionWithLineMasks(captionHTML) {
      const caption = document.createElement('small');
      caption.className = styles.captionHidden;

      const lines = captionHTML.split(/<br\s*\/?>/gi);
      lines.forEach((lineText, i) => {
        const mask = document.createElement('span');
        mask.className = styles.lineMask;
        mask.style.display = 'block';
        mask.style.transitionDelay = `${i * 0.15}s`;

        const lineEl = document.createElement('span');
        lineEl.className = styles.line;
        lineEl.style.transitionDelay = `${i * 0.15}s`;
        lineEl.textContent = lineText.trim();

        mask.appendChild(lineEl);
        caption.appendChild(mask);
      });

      return caption;
    }

    function build() {
      el.innerHTML = '';

      // Measure container, not window
      const rect = el.getBoundingClientRect();
      cW = rect.width;
      cH = rect.height;
      cRect = { left: rect.left, top: rect.top };

      tileSize = {
        w: cW,
        h: cW * (originalSize.h / originalSize.w),
      };

      scroll.current = { x: 0, y: 0 };
      scroll.target = { x: 0, y: 0 };
      scroll.last = { x: 0, y: 0 };

      const scaleX = tileSize.w / originalSize.w;
      const scaleY = tileSize.h / originalSize.h;

      const baseItems = layout.map((d, i) => {
        const source = items[i % items.length];
        return {
          src: source.src,
          caption: source.caption || '',
          x: d.x * scaleX,
          y: d.y * scaleY,
          w: d.w * scaleX,
          h: d.h * scaleY,
          index: i % items.length,
        };
      });

      gridItems = [];
      const repsX = [0, tileSize.w];
      const repsY = [0, tileSize.h];

      baseItems.forEach((base) => {
        repsX.forEach((offsetX) => {
          repsY.forEach((offsetY) => {
            const itemEl = document.createElement('div');
            itemEl.className = styles.item;
            itemEl.style.width = `${base.w}px`;

            const wrapper = document.createElement('div');
            wrapper.className = styles.itemWrapper;
            itemEl.appendChild(wrapper);

            const imageWrap = document.createElement('div');
            imageWrap.className = styles.itemImage;
            imageWrap.style.width = `${base.w}px`;
            imageWrap.style.height = `${base.h}px`;
            wrapper.appendChild(imageWrap);

            const img = new Image();
            img.src = base.src;
            img.alt = base.caption.replace(/<br\s*\/?>/gi, ' ');
            img.loading = 'lazy';
            imageWrap.appendChild(img);

            if (base.caption) {
              const caption = buildCaptionWithLineMasks(base.caption);
              wrapper.appendChild(caption);
              observer.observe(caption);
            }

            if (onItemClick) {
              wrapper.style.cursor = 'pointer';
              wrapper.addEventListener('click', () => onItemClick(base.index));
            }

            el.appendChild(itemEl);

            gridItems.push({
              el: itemEl,
              wrapper,
              img,
              x: base.x + offsetX,
              y: base.y + offsetY,
              w: base.w,
              h: base.h,
              extraX: 0,
              extraY: 0,
              rect: itemEl.getBoundingClientRect(),
              ease: Math.random() * 0.5 + 0.5,
            });
          });
        });
      });

      tileSize.w *= 2;
      tileSize.h *= 2;

      scroll.current.x = scroll.target.x = scroll.last.x = -cW * 0.1;
      scroll.current.y = scroll.target.y = scroll.last.y = -cH * 0.1;
    }

    function initIntro() {
      const visible = [...el.querySelectorAll(`.${styles.itemWrapper}`)].filter(
        (w) => {
          const r = w.getBoundingClientRect();
          return (
            r.x > cRect.left - r.width &&
            r.x < cRect.left + cW + r.width &&
            r.y > cRect.top - r.height &&
            r.y < cRect.top + cH + r.height
          );
        }
      );
      const centerX = cRect.left + cW * 0.5;
      const centerY = cRect.top + cH * 0.5;
      visible.forEach((w) => {
        const r = w.getBoundingClientRect();
        gsap.set(w, {
          x: -(r.x - centerX + r.width * 0.5),
          y: -(r.y - centerY + r.height * 0.5),
        });
      });
      gsap.to(visible.reverse(), {
        duration: 2,
        ease: 'expo.inOut',
        x: 0,
        y: 0,
        stagger: 0.05,
      });
    }

    function onWheel(e) {
      e.preventDefault();
      e.stopPropagation();
      scroll.target.x -= e.deltaX * 0.4;
      scroll.target.y -= e.deltaY * 0.4;
    }
    function onMouseDown(e) {
      e.preventDefault();
      isDragging = true;
      el.classList.add(styles.dragging);
      mouse.press.t = 1;
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.scrollX = scroll.target.x;
      drag.scrollY = scroll.target.y;
    }
    function onMouseUp() {
      isDragging = false;
      el.classList.remove(styles.dragging);
      mouse.press.t = 0;
    }
    function onMouseMove(e) {
      // Normalize mouse position relative to container
      mouse.x.t = (e.clientX - cRect.left) / cW;
      mouse.y.t = (e.clientY - cRect.top) / cH;
      if (isDragging) {
        scroll.target.x = drag.scrollX + (e.clientX - drag.startX);
        scroll.target.y = drag.scrollY + (e.clientY - drag.startY);
      }
    }
    function onTouchStart(e) {
      const t = e.touches[0];
      isDragging = true;
      mouse.press.t = 1;
      drag.startX = t.clientX;
      drag.startY = t.clientY;
      drag.scrollX = scroll.target.x;
      drag.scrollY = scroll.target.y;
    }
    function onTouchMove(e) {
      const t = e.touches[0];
      mouse.x.t = (t.clientX - cRect.left) / cW;
      mouse.y.t = (t.clientY - cRect.top) / cH;
      if (isDragging) {
        scroll.target.x = drag.scrollX + (t.clientX - drag.startX);
        scroll.target.y = drag.scrollY + (t.clientY - drag.startY);
      }
    }
    function onTouchEnd() {
      isDragging = false;
      mouse.press.t = 0;
    }
    function onResize() {
      observer.disconnect();
      build();
      initIntro();
    }

    function render() {
      scroll.current.x += (scroll.target.x - scroll.current.x) * scroll.ease;
      scroll.current.y += (scroll.target.y - scroll.current.y) * scroll.ease;

      scroll.delta.x.t = scroll.current.x - scroll.last.x;
      scroll.delta.y.t = scroll.current.y - scroll.last.y;
      scroll.delta.x.c += (scroll.delta.x.t - scroll.delta.x.c) * 0.04;
      scroll.delta.y.c += (scroll.delta.y.t - scroll.delta.y.c) * 0.04;
      mouse.x.c += (mouse.x.t - mouse.x.c) * 0.04;
      mouse.y.c += (mouse.y.t - mouse.y.c) * 0.04;
      mouse.press.c += (mouse.press.t - mouse.press.c) * 0.04;

      const dirX = scroll.current.x > scroll.last.x ? 'right' : 'left';
      const dirY = scroll.current.y > scroll.last.y ? 'down' : 'up';

      gridItems.forEach((item) => {
        const newX =
          5 * scroll.delta.x.c * item.ease +
          (mouse.x.c - 0.5) * item.rect.width * 0.6;
        const newY =
          5 * scroll.delta.y.c * item.ease +
          (mouse.y.c - 0.5) * item.rect.height * 0.6;

        const posX = item.x + scroll.current.x + item.extraX + newX;
        const posY = item.y + scroll.current.y + item.extraY + newY;

        // Use container dimensions for wrapping
        if (dirX === 'right' && posX > cW) item.extraX -= tileSize.w;
        if (dirX === 'left' && posX + item.rect.width < 0) item.extraX += tileSize.w;
        if (dirY === 'down' && posY > cH) item.extraY -= tileSize.h;
        if (dirY === 'up' && posY + item.rect.height < 0) item.extraY += tileSize.h;

        const fx = item.x + scroll.current.x + item.extraX + newX;
        const fy = item.y + scroll.current.y + item.extraY + newY;

        item.el.style.transform = `translate(${fx}px, ${fy}px)`;
        item.img.style.transform = `scale(${1.2 + 0.2 * mouse.press.c * item.ease}) translate(${-mouse.x.c * item.ease * 10}%, ${-mouse.y.c * item.ease * 10}%)`;
      });

      scroll.last.x = scroll.current.x;
      scroll.last.y = scroll.current.y;

      rafId = requestAnimationFrame(render);
    }

    // --- init --------------------------------------------------------------
    build();
    initIntro();

    window.addEventListener('resize', onResize);
    // Attach wheel to container element (not window) to prevent modal scroll interference
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('mousemove', onMouseMove);
    el.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd);

    rafId = requestAnimationFrame(render);

    gridRef.current = {
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);
        observer.disconnect();
        window.removeEventListener('resize', onResize);
        el.removeEventListener('wheel', onWheel);
        window.removeEventListener('mousemove', onMouseMove);
        el.removeEventListener('mousedown', onMouseDown);
        window.removeEventListener('mouseup', onMouseUp);
        el.removeEventListener('touchstart', onTouchStart);
        el.removeEventListener('touchmove', onTouchMove);
        window.removeEventListener('touchend', onTouchEnd);
      },
    };

    return destroy;
  }, [items, layout, originalSize, onItemClick, destroy]);

  return <div ref={containerRef} className={styles.grid} />;
}
