import { notFound } from 'next/navigation';
import Blocks from '@/components/Blocks';
import { getPage, mediaUrl, translatedLocales } from './strapi';
import { isLocale } from './i18n';
import { JsonLd, alternates, brandTitle, metaDescription, social, robotsFor, translatedBy } from './seo';
import { getStrings } from './interface-texts';

const pathOf = (slug) => (slug === 'home' ? '' : `/${slug}`);

/** "| Supertext" is added only where it fits, and never twice. */
const titleOf = (text) => ({ absolute: brandTitle(text) });

/** Metadata of a CMS page. A search (?q=, filled in by ListSearch) is the same page: canonical to it, and not indexed itself. */
export async function pageMetadata(slug, locale, searchParams = {}) {
  const page = await getPage(slug, locale).catch(() => null);
  if (!page) return {};
  const seo = page.seo || {};
  const title = seo.metaTitle || page.title;
  // Translations run longer than English: cut to search-result length at a word.
  const description = seo.metaDescription ? metaDescription([seo.metaDescription]) : undefined;
  const path = pathOf(slug);
  const locales = await translatedLocales('/pages', slug);
  const alt = alternates(locale, path, locales);
  return {
    title: titleOf(title),
    description,
    robots: searchParams.q ? { index: false, follow: true } : robotsFor(locale, seo.noIndex),
    alternates: alt,
    ...social({ title, description, path: alt.canonical, locale, image: mediaUrl(seo.ogImage) }),
  };
}

/** Markdown answer → plain text for structured data (links keep their text, list items become sentences). */
export const plainText = (md = '') =>
  md
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`]/g, '')
    .split('\n')
    .map((line) => line.replace(/^\s*[-*]\s+/, '').trim())
    .filter(Boolean)
    .map((line) => (/[.!?:]$/.test(line) ? line : `${line}.`))
    .join(' ');

/** FAQ blocks as schema.org FAQPage, so search and answer engines can quote them. */
export function faqJsonLd(blocks, locale = 'en') {
  const items = (blocks || []).filter((b) => b.__component === 'blocks.faq').flatMap((b) => b.items || []);
  if (!items.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    ...translatedBy(locale),
    mainEntity: items.map((i) => ({ '@type': 'Question', name: i.question, acceptedAnswer: { '@type': 'Answer', text: plainText(i.answer) } })),
  };
}

/** A CMS page: its blocks, top to bottom. */
export async function CmsPage({ slug, locale, searchParams }) {
  if (!isLocale(locale)) notFound();
  const page = await getPage(slug, locale);
  if (!page) notFound();
  const faq = faqJsonLd(page.blocks, locale);
  return (
    <>
      {faq && <JsonLd data={faq} />}
      <Blocks blocks={page.blocks} locale={locale} t={await getStrings(locale)} searchParams={searchParams} />
    </>
  );
}
