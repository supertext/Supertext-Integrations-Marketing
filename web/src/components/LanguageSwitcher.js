'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { LOCALE_PREFIX, SITE_LANGUAGES } from '@/lib/i18n';

// Variants of one language (Deutsch (Schweiz), Deutsch (Deutschland) …) under one heading.
const GROUPS = [
  { label: 'English', codes: ['en'] },
  { label: 'Deutsch', codes: SITE_LANGUAGES.filter((l) => /^(de|gsw)/.test(l.code)).map((l) => l.code) },
  { label: 'Français', codes: SITE_LANGUAGES.filter((l) => l.code.startsWith('fr')).map((l) => l.code) },
  { label: 'Italiano', codes: SITE_LANGUAGES.filter((l) => l.code.startsWith('it')).map((l) => l.code) },
];
const NAMES = Object.fromEntries(SITE_LANGUAGES.map((l) => [l.code, l.name]));

export default function LanguageSwitcher({ locale, label }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const change = (event) => {
    const next = event.target.value;
    const rest = pathname.replace(LOCALE_PREFIX, '');
    const query = search.toString();
    router.push(`/${next}${rest}${query ? `?${query}` : ''}`);
  };
  return (
    <select className="lang-select" value={locale} onChange={change} aria-label={label}>
      {GROUPS.map((group) =>
        group.codes.length === 1 ? (
          <option key={group.codes[0]} value={group.codes[0]}>{NAMES[group.codes[0]]}</option>
        ) : (
          <optgroup key={group.label} label={group.label}>
            {group.codes.map((code) => (
              <option key={code} value={code}>{NAMES[code]}</option>
            ))}
          </optgroup>
        )
      )}
    </select>
  );
}
