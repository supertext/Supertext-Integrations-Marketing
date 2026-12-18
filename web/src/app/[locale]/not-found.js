import Link from 'next/link';
import { headers } from 'next/headers';
import PageHero from '@/components/PageHero';
import { DEFAULT_LOCALE, isLocale, strings } from '@/lib/i18n';

/** "Page not found" in the language of the address (the proxy passes it on as x-locale). */
export default async function NotFound() {
  const asked = (await headers()).get('x-locale');
  const locale = isLocale(asked) ? asked : DEFAULT_LOCALE;
  const t = strings(locale);
  return (
    <PageHero title={t.notFoundTitle} text={t.notFoundText}>
      <Link className="btn btn-primary" href={`/${locale}`}>{t.backHome}</Link>
    </PageHero>
  );
}
