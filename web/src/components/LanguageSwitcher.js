'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { LOCALE_PREFIX, languagePath, menuLanguages, siteLanguage } from '@/lib/i18n';

/**
 * The language menu, as on supertext.com: a button with the current language that opens a list of
 * the four languages (German once; `german` is the German version for this visitor, lib/i18n.js →
 * germanFor). Real links in a <details>, so search engines find the versions in the HTML and it
 * works without JavaScript. Each link goes to the same page in that language (an article's news
 * list where it has no version, `newsGaps`); the list closes on Escape and on a click outside.
 * `down`: in the phone menu, where the list opens downwards and the button shows the language's
 * name (supertext.com's footer button shows the short code, its phone menu the name).
 */
export default function LanguageSwitcher({ locale, german, label, newsGaps, down }) {
  const ref = useRef(null);
  // No query string: useSearchParams would keep the menu out of the server-rendered HTML.
  const rest = (usePathname() || '/').replace(LOCALE_PREFIX, '');
  useEffect(() => {
    const close = (event) => {
      const menu = ref.current;
      if (!menu?.open) return;
      if (event.type === 'keydown' ? event.key === 'Escape' : !menu.contains(event.target)) menu.open = false;
    };
    document.addEventListener('click', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', close);
    };
  }, []);
  const current = siteLanguage(locale);
  return (
    <details className={down ? 'lang-switch lang-down' : 'lang-switch'} ref={ref}>
      <summary aria-label={`${label}: ${current.name}`}>
        <svg aria-hidden="true" focusable="false"><use href="/footer-icons.svg#globe" /></svg>
        {down ? current.name : current.short}
      </summary>
      <nav className="lang-panel" aria-label={label}>
        <ul>
          {menuLanguages(locale, german).map(({ code, name, current: own }) => (
            <li key={code}>
              <a href={languagePath(code, rest, newsGaps)} lang={code} hrefLang={code} aria-current={own ? 'true' : undefined}>{name}</a>
            </li>
          ))}
        </ul>
      </nav>
    </details>
  );
}
