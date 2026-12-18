import Link from 'next/link';
import PageHero from '@/components/PageHero';
import { format, isLocale } from '@/lib/i18n';
import { notFound } from 'next/navigation';
import { getStrings } from '@/lib/interface-texts';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getStrings(locale);
  return { title: t.thanksTitle, robots: { index: false, follow: false } };
}

async function summary(sessionId) {
  if (!sessionId) return null;
  const base = (process.env.STRAPI_URL || 'http://localhost:1337').replace(/\/$/, '');
  try {
    const res = await fetch(`${base}/api/shop/session?session_id=${encodeURIComponent(sessionId)}`, { cache: 'no-store' });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export default async function Thanks({ params, searchParams }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { session_id: sessionId } = await searchParams;
  const t = await getStrings(locale);
  const data = await summary(sessionId);
  const portal = process.env.STRIPE_PORTAL_URL;
  return (
    <PageHero title={t.thanksTitle} text={data?.email ? format(t, 'thanksText', { email: data.email }) : t.thanksTextNoEmail}>
      <Link className="btn btn-primary" href={`/${locale}`}>{t.backHome}</Link>
      {portal && <a className="btn btn-secondary" href={portal} target="_blank" rel="noopener">{t.manageSubscription}</a>}
    </PageHero>
  );
}
