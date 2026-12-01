'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { LOCALE_PREFIX, SITE_LANGUAGES } from '@/lib/i18n';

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
