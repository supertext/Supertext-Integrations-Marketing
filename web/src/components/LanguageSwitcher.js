'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { LOCALE_PREFIX, SITE_LANGUAGES, langTag } from '@/lib/i18n';

// Variants of one language (Deutsch (Schweiz), Deutsch (Deutschland) …) under one heading; a
// family with a single version (and every language not listed here) is a plain option.
const FAMILIES = [
  { label: 'Deutsch', test: /^(de|gsw)(-|$)/ },
  { label: 'Français', test: /^fr(-|$)/ },
  { label: 'Italiano', test: /^it(-|$)/ },
  { label: 'Português', test: /^pt(-|$)/ },
  { label: 'Srpski', test: /^sr(-|$)/ },
  { label: '中文', test: /^zh(-|$)/ },
];
const family = (code) => FAMILIES.find((f) => f.test.test(code));
const GROUPS = [];
for (const { code } of SITE_LANGUAGES) {
  const f = family(code);
  const label = f ? f.label : code;
  const group = GROUPS.find((g) => g.label === label);
  if (group) group.codes.push(code);
  else GROUPS.push({ label, codes: [code] });
}
const NAMES = Object.fromEntries(SITE_LANGUAGES.map((l) => [l.code, l.name]));

/** Every site language as a link (families grouped), the current one marked with aria-current. */
export function LanguageLinks({ locale, href }) {
  const item = (code) => (
    <li key={code}>
      <a href={href(code)} lang={langTag(code)} hrefLang={langTag(code)} aria-current={code === locale ? 'true' : undefined}>
        {NAMES[code]}
      </a>
    </li>
  );
  return (
    <ul>
      {GROUPS.map((group) =>
        group.codes.length === 1 ? (
          item(group.codes[0])
        ) : (
          <li key={group.label} className="lang-group">
            <span>{group.label}</span>
            <ul>{group.codes.map(item)}</ul>
          </li>
        )
      )}
    </ul>
  );
}

/** `/<code>/…`: the current page in another language (no query string, see LanguageSwitcher). */
export function useLanguageHref() {
  const rest = (usePathname() || '/').replace(LOCALE_PREFIX, '');
  return (code) => `/${code}${rest}`;
}

/**
 * The language menu: a button that opens a list of real links (<details> with <a href>), so search
 * engines find every language version of the page in the HTML, and it works without JavaScript.
 * Each link goes to the same page in that language; the list closes on Escape and on a click outside.
 */
export default function LanguageSwitcher({ locale, label, icon }) {
  const ref = useRef(null);
  // No query string: useSearchParams would keep the menu out of the server-rendered HTML.
  const href = useLanguageHref();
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
  return (
    <details className="lang-switch" ref={ref}>
      <summary className="lang-select" aria-label={`${label}: ${NAMES[locale] || locale}`}>
        {icon && (
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.2" />
            <ellipse cx="7" cy="7" rx="2.5" ry="6" stroke="currentColor" strokeWidth="1.2" />
            <path d="M1 7h12" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        )}
        {NAMES[locale] || locale}
      </summary>
      <nav className="lang-panel" aria-label={label}>
        <LanguageLinks locale={locale} href={href} />
      </nav>
    </details>
  );
}
