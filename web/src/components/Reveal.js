'use client';

import { useEffect, useRef } from 'react';

/**
 * Marks its element `data-reveal="shown"` once a third of it has scrolled into view (once, never again),
 * so CSS can play an entrance (the statistics bars grow, see "Motion" in globals.css). The server renders
 * `pending`; the collapsed start state only applies with scripting on, so without JavaScript nothing hides.
 */
export default function Reveal({ as: Tag = 'div', children, ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!('IntersectionObserver' in window)) {
      el.dataset.reveal = 'shown';
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        el.dataset.reveal = 'shown';
        observer.disconnect();
      }
    }, { threshold: 0.3 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return <Tag ref={ref} data-reveal="pending" {...props}>{children}</Tag>;
}
