'use client';

import { useEffect } from 'react';

/** Marks the link of the group on screen in a menu of #links (`navId`). */
export default function ScrollSpy({ navId }) {
  useEffect(() => {
    const links = [...document.getElementById(navId).querySelectorAll('a')];
    const groups = links.map((link) => document.getElementById(link.hash.slice(1)));
    const update = () => {
      const shown = groups.filter((group) => group && !group.hidden);
      const atEnd = window.innerHeight + window.scrollY >= document.body.scrollHeight - 4 && window.scrollY > 0;
      const current = atEnd ? shown.at(-1) : shown.filter((group) => group.getBoundingClientRect().top < 200).at(-1) || shown[0];
      links.forEach((link, i) => {
        if (groups[i] === current) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    };
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [navId]);
  return null;
}
