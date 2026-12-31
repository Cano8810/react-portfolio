import { useState, useEffect, useRef } from 'react';

/**
 * Returns true once the element enters the viewport (with optional rootMargin).
 * Once visible, stays true (no unloading).
 */
export default function useOnScreen(rootMargin = '200px') {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || isVisible) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin, isVisible]);

  return [ref, isVisible];
}
