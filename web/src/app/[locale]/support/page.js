import { notFound } from 'next/navigation';
import Mark from '@/components/Mark';
import SupportForm from '@/components/SupportForm';
import { getIntegrations, hasPlugin } from '@/lib/strapi';
import { isLocale, LOCALES } from '@/lib/i18n';
import { alternates, social, robotsFor } from '@/lib/seo';
import { getStrings } from '@/lib/interface-texts';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getStrings(locale);
  const alt = alternates(locale, '/support', LOCALES);
  return {
    title: { absolute: t.supportMetaTitle },
    description: t.supportMetaDescription,
    alternates: alt,
    robots: robotsFor(locale),
    ...social({ title: t.supportMetaTitle, description: t.supportMetaDescription, path: alt.canonical, locale }),
  };
}

// The strings the form needs; it runs in the browser, so it gets no others.
const FORM_STRINGS = /^(f[A-Z]|kind|err|send|sent|support(Heading|Intro|PublicNote|Details)|request(Note|SentText)|optional|chooseFiles)/;

export default async function SupportPage({ params, searchParams }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { platform, kind, system } = await searchParams;
  const t = await getStrings(locale);
  const all = (await getIntegrations(locale).catch(() => [])).map(({ slug, system, stage, logoUrl }) => ({ slug, system, stage, logoUrl }));
  all.sort((a, b) => a.system.localeCompare(b.system, locale));
  const options = (list) => list.map(({ slug, system }) => ({ slug, system }));
  // Questions and problems are about existing plugins; requests about systems without one yet.
  const platforms = all.filter(hasPlugin);
  const requestable = all.filter((i) => !hasPlugin(i));
  return (
    <SupportForm
      locale={locale}
      t={Object.fromEntries(Object.entries(t).filter(([key]) => FORM_STRINGS.test(key)))}
      platforms={options(platforms)}
      logos={Object.fromEntries(platforms.map((p) => [p.slug, <Mark key={p.slug} slug={p.slug} name={p.system} logo={p.logoUrl} />]))}
      requestable={options(requestable)}
      initialKind={kind === 'request' || requestable.some((p) => p.slug === platform) ? 'request' : ['bug', 'feature'].includes(kind) ? kind : 'question'}
      initialPlatform={all.some((p) => p.slug === platform) ? platform : ''}
      initialSystem={typeof system === 'string' ? system.slice(0, 80) : ''}
      turnstileSiteKey={process.env.TURNSTILE_SITE_KEY || null}
      aside={(
        <aside className="support-next">
          <h2>{t.nextTitle}</h2>
          {['nextReply', 'nextGitHub', 'nextSecrets'].map((key) => <p key={key}><b>{t[key]}</b>{t[`${key}Text`]}</p>)}
        </aside>
      )}
    />
  );
}
