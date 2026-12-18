'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Small screens: the menu button in the top bar, as on supertext.com. It opens the menu below the
 * bar over the whole screen (styles/shell.css, `.menu-open` on <html>); its two lines turn into a
 * cross. While the menu is open the page behind it neither scrolls nor takes the focus
 * (`data-behind-menu` elements are inert); Escape, a link in the menu and a wider window close it.
 */
export default function MenuButton({ label, closeLabel, menuId }) {
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('menu-open', open);
    document.querySelectorAll('[data-behind-menu]').forEach((el) => { el.inert = open; });
    if (!open) return undefined;
    // The menu starts where the bar ends, which depends on the announcement above it and the scroll.
    const bar = button.current?.closest('header');
    const place = () => root.style.setProperty('--menu-top', `${Math.max(0, bar?.getBoundingClientRect().bottom ?? 64)}px`);
    place();
    const observer = new ResizeObserver(place);
    if (bar) observer.observe(bar);
    const wide = window.matchMedia('(min-width: 1101px)');
    const onKey = (event) => {
      if (event.key !== 'Escape' || document.querySelector(`#${menuId} details[open]`)) return;
      setOpen(false);
      button.current?.focus({ preventScroll: true });
    };
    const onWide = () => setOpen(false);
    // A click on a link to the page that is already open changes no pathname: close on any link.
    const onLink = (event) => { if (event.target.closest('a[href]')) setOpen(false); };
    const menu = document.getElementById(menuId);
    // overflow:hidden on <html> doesn't stop a finger or a wheel on the bar (iOS Safari, Chrome on
    // Android): only the menu itself scrolls, and only when it is longer than the screen.
    const hold = (event) => {
      const inMenu = menu?.contains(event.target);
      if (!inMenu || menu.scrollHeight <= menu.clientHeight) event.preventDefault();
    };
    document.addEventListener('wheel', hold, { passive: false });
    document.addEventListener('touchmove', hold, { passive: false });
    // Capture: runs before the language menu closes its list, so Escape closes only that list first.
    document.addEventListener('keydown', onKey, true);
    wide.addEventListener('change', onWide);
    menu?.addEventListener('click', onLink);
    return () => {
      observer.disconnect();
      document.removeEventListener('keydown', onKey, true);
      wide.removeEventListener('change', onWide);
      menu?.removeEventListener('click', onLink);
      document.removeEventListener('wheel', hold);
      document.removeEventListener('touchmove', hold);
    };
  }, [open, menuId]);

  return (
    <button
      ref={button}
      type="button"
      className="menu-button"
      aria-label={open ? closeLabel : label}
      aria-expanded={open}
      aria-controls={menuId}
      onClick={() => setOpen(!open)}
    >
      <span aria-hidden="true"><span /><span /></span>
    </button>
  );
}
