import Link from 'next/link';
import { notFound } from 'next/navigation';
import NewsCard from '@/components/NewsCard';
import ShowMore from '@/components/ShowMore';
import { getArticles, getIntegrations, imageProps, mediaUrl } from '@/lib/strapi';
import { articleHref, format, isLocale, langTag, LOCALES } from '@/lib/i18n';
import { JsonLd, SITE_URL, alternates, social, robotsFor, translatedBy } from '@/lib/seo';
import { getStrings } from '@/lib/interface-texts';

const CATEGORIES = ['plugins', 'guides', 'website', 'roadmap'];
// Posts shown before "Show more": two wide ones and three rows of three
const FIRST = 11;

export async function generateMetadata({ params }) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getStrings(locale);
  const alt = alternates(locale, '/news', LOCALES);
  return {
    title: { absolute: t.newsMetaTitle },
    description: t.newsMetaDescription,
    alternates: { ...alt, types: { 'application/rss+xml': `${SITE_URL}/${locale}/news/feed.xml` } },
    robots: robotsFor(locale),
    ...social({ title: t.newsMetaTitle, description: t.newsMetaDescription, path: alt.canonical, locale }),
  };
}

export default async function NewsPage({ params, searchParams }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { category } = await searchParams;
  const t = await getStrings(locale);
  const [articles, integrations] = await Promise.all([getArticles(locale), getIntegrations(locale).catch(() => [])]);
  const systems = integrations.map((i) => ({ slug: i.slug, system: i.system, logoUrl: mediaUrl(i.logo), screenshot: imageProps(i.screenshot) }));
  const chosen = CATEGORIES.includes(category) ? category : null;
  const shown = chosen ? articles.filter((a) => a.category === chosen) : articles;
  // All news: the newest post opens the page, the others follow below it.
  const lead = chosen ? null : shown[0];
  const posts = lead ? shown.slice(1) : shown;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    ...translatedBy(locale),
    name: t.newsTitle,
    url: `${SITE_URL}/${locale}/news`,
    inLanguage: langTag(locale),
    blogPost: articles.slice(0, 20).map((a) => ({
      '@type': 'BlogPosting',
      headline: a.title,
      datePublished: a.date,
      url: `${SITE_URL}${articleHref(locale, a.slug)}`,
    })),
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <header className="news-head">
        <h1>{t.newsTitle}</h1>
        <nav className="pills" aria-label={t.newsFilter}>
          <Link href={`/${locale}/news`} replace scroll={false} aria-current={chosen ? undefined : 'true'}>{t.all}</Link>
          {CATEGORIES.filter((c) => articles.some((a) => a.category === c)).map((c) => (
            <Link key={c} href={`/${locale}/news?category=${c}`} replace scroll={false} aria-current={chosen === c ? 'true' : undefined}>{t[`newsCat_${c}`]}</Link>
          ))}
        </nav>
        <p className="visually-hidden" role="status">{shown.length === 1 ? t.newsCountOne : format(t, 'newsCountMany', { n: shown.length })}</p>
      </header>
      {lead && <NewsCard article={lead} locale={locale} t={t} systems={systems} lead heading="h2" />}
      {posts.length > 0 ? (
        <ShowMore key={chosen || 'all'} className="news-grid" initial={FIRST} step={12} label={t.newsShowMore}>
          {posts.map((a, i) => (
            <NewsCard key={a.slug} article={a} locale={locale} t={t} systems={systems} wide={i < 2} first={!lead && i === 0} heading={lead ? 'h3' : 'h2'} />
          ))}
        </ShowMore>
      ) : !lead && <p className="news-empty">{t.newsEmpty}</p>}
      <p className="news-feed"><a href={`/${locale}/news/feed.xml`} className="text-link">{t.newsFeed}</a></p>
    </>
  );
}
