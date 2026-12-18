import Image from 'next/image';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Icon } from '@/components/Icons';
import IntegrationCard from '@/components/IntegrationCard';
import Markdown from '@/components/Markdown';
import NewsCard, { PostMeta, articleSystems } from '@/components/NewsCard';
import { getArticle, getArticles, getIntegrations, hasPlugin, imageProps, mediaUrl, translatedLocales } from '@/lib/strapi';
import { JsonLd, ORG, SITE_URL, alternates, brandTitle, metaDescription, social, robotsFor, translatedBy } from '@/lib/seo';
import { articleHref, isLocale, langTag } from '@/lib/i18n';
import { getStrings } from '@/lib/interface-texts';
import { DEFAULT_CARD } from '@/lib/og-cards';

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const article = await getArticle(slug, locale).catch(() => null);
  if (!article) return {};
  const seo = article.seo || {};
  const title = seo.metaTitle || article.title;
  const description = metaDescription([seo.metaDescription || article.excerpt]);
  const alt = alternates(locale, `/news/${slug}`, await translatedLocales('/articles', slug));
  const image = mediaUrl(seo.ogImage) || mediaUrl(article.cover);
  const base = social({ title, description, path: alt.canonical, locale, image });
  return {
    title: { absolute: brandTitle(title) },
    description,
    alternates: alt,
    robots: robotsFor(locale, seo.noIndex),
    ...base,
    openGraph: { ...base.openGraph, type: 'article', publishedTime: article.date },
  };
}

export default async function ArticlePage({ params }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const [article, articles, integrations, versions] = await Promise.all([
    getArticle(slug, locale),
    getArticles(locale, 20),
    getIntegrations(locale).catch(() => []),
    translatedLocales('/articles', slug).catch(() => []),
  ]);
  // An article written in one language only (German-only news): the language menu links every
  // language to the same address, so the others land on their news list instead of a 404.
  if (!article) {
    if (versions.length) redirect(`/${locale}/news`);
    notFound();
  }
  const t = await getStrings(locale);
  const all = integrations.map((i) => ({ ...i, logoUrl: mediaUrl(i.logo), screenshot: imageProps(i.screenshot) }));
  const systems = articleSystems(article, all);
  const cards = systems.filter(hasPlugin);
  const more = articles.filter((a) => a.slug !== slug).slice(0, 3);
  const cover = imageProps(article.cover);
  const pageUrl = `${SITE_URL}${articleHref(locale, slug)}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'NewsArticle',
        headline: article.title,
        description: article.excerpt,
        datePublished: article.date,
        dateModified: article.updatedAt || article.date,
        inLanguage: langTag(locale),
        // Translated from English, unless the article was written in its language (no English version).
        ...translatedBy(locale, versions.includes('en')),
        mainEntityOfPage: pageUrl,
        // Google wants an image for an article: without a cover, the site's card (as in og:image).
        image: [cover ? cover.src : `${SITE_URL}${DEFAULT_CARD}`],
        author: { '@type': 'Organization', name: 'Supertext', url: ORG.url },
        publisher: ORG,
        ...(systems.length && { about: systems.map((s) => ({ '@type': 'SoftwareApplication', name: s.system })) }),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Supertext', item: `${SITE_URL}/${locale}` },
          { '@type': 'ListItem', position: 2, name: t.newsTitle, item: `${SITE_URL}/${locale}/news` },
          { '@type': 'ListItem', position: 3, name: article.title, item: pageUrl },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <article>
        <header className={`dark-panel article-hero${cover ? '' : ' plain'}`}>
          <div>
            <Link className="back-link" href={`/${locale}/news`}><Icon name="arrow" />{t.newsTitle}</Link>
            <PostMeta article={article} locale={locale} t={t} />
            <h1>{article.title}</h1>
            <p className="lede">{article.excerpt}</p>
          </div>
          {cover && (
            <figure>
              <Image src={cover.src} alt={cover.alt || ''} width={cover.width} height={cover.height} sizes="(max-width: 1000px) 100vw, 640px" preload fetchPriority="high" />
            </figure>
          )}
        </header>
        <Markdown locale={locale} t={t} className="prose article-body">{article.body}</Markdown>
      </article>

      {cards.length > 0 && (
        <section className="section" id="integrations">
          <h2>{t.newsInArticle}</h2>
          <div className="card-grid three">
            {cards.map((item) => <IntegrationCard key={item.slug} item={item} locale={locale} t={t} />)}
          </div>
        </section>
      )}

      {more.length > 0 && (
        <section className="section more-news">
          <div className="section-head">
            <h2>{t.newsMore}</h2>
            <Link className="arrow-link" href={`/${locale}/news`}>{t.newsAll}<Icon name="arrow" /></Link>
          </div>
          <div className="news-grid">
            {more.map((a) => <NewsCard key={a.slug} article={a} locale={locale} t={t} systems={all} />)}
          </div>
        </section>
      )}
    </>
  );
}
