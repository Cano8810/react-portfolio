import { useState, useEffect } from 'react';

/**
 * Tracks whether the element is currently near the viewport.
 * Unlike useOnScreen this turns false again, so running effects can pause.
 */
export default function useInView(ref, rootMargin = '100px') {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return inView;
}
