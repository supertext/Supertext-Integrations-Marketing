import 'server-only';
import qs from 'qs';
import { draftMode } from 'next/headers';
import { LOCALES, cmsLocale, siteLanguage, strings } from './i18n';
import { germanyContent } from './german';

const STRAPI_URL = (process.env.STRAPI_URL || 'http://localhost:1337').replace(/\/$/, '');
const PUBLIC_URL = (process.env.STRAPI_PUBLIC_URL || STRAPI_URL).replace(/\/$/, '');

/** Absolute URL of an uploaded file (Strapi returns /uploads/… paths for local uploads). */
export function mediaUrl(media) {
  const url = media?.url;
  if (!url) return null;
  return url.startsWith('http') ? url : `${PUBLIC_URL}${url}`;
}

/**
 * A CMS upload as a short path on this site (/cms/…, passed through to the CMS's /uploads/ by a rewrite in
 * next.config.mjs), for images in long lists: the image addresses next/image writes into the page (one per
 * size) get about 50 characters shorter each. Anything else is returned unchanged.
 */
export function shortUploadPath(src) {
  const prefix = `${PUBLIC_URL}/uploads/`;
  return typeof src === 'string' && src.startsWith(prefix) ? `/cms/${src.slice(prefix.length)}` : src;
}

/** What the client components need of an image: url, size and alt text. */
export function imageProps(media) {
  const src = mediaUrl(media);
  if (!src) return null;
  return { src, width: media.width || 1200, height: media.height || 800, alt: media.alternativeText || '' };
}

/**
 * GET from Strapi's REST API with the site's read-only token.
 * In draft mode (the admin's preview pane) drafts are read and nothing is cached.
 */
export async function strapi(path, query = {}) {
  const { isEnabled: draft } = await draftMode();
  // Callers pass the site language (de-CH); Strapi knows its own locale (de). German for Germany
  // reads the same German content and gets Germany's spelling (lib/german.js).
  const locale = query.locale && cmsLocale(query.locale);
  const params = qs.stringify({ ...query, ...(locale && { locale }), ...(draft && { status: 'draft' }) }, { encodeValuesOnly: true });
  const res = await fetch(`${STRAPI_URL}/api${path}${params ? `?${params}` : ''}`, {
    headers: { Authorization: `Bearer ${process.env.STRAPI_API_TOKEN}` },
    ...(draft ? { cache: 'no-store' } : { next: { revalidate: 600, tags: ['strapi'] } }),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Strapi ${res.status} for ${path}`);
  const { data } = await res.json();
  return query.locale && siteLanguage(query.locale).germany ? germanyContent(data) : data;
}

const BLOCK_POPULATE = {
  on: {
    'blocks.hero': { populate: '*' },
    'blocks.plan-cards': { populate: { plans: { populate: ['features', 'platforms'], sort: ['order:asc'] } } },
    'blocks.feature-cards': { populate: { cards: { populate: '*' } } },
    'blocks.use-case': { populate: '*' },
    'blocks.comparison-table': { populate: { columns: { populate: '*' }, rows: true } },
    'blocks.integration-grid': true,
    'blocks.roadmap': true,
    'blocks.statistics': true,
    'blocks.logo-strip': { populate: '*' },
    'blocks.faq': { populate: '*' },
    'blocks.cta-band': { populate: '*' },
    'blocks.rich-text': true,
    'blocks.notice': true,
  },
};

/**
 * One document in the requested language, or null: a page that isn't translated yet doesn't exist
 * in that language (no English text inside another language's pages).
 */
async function localized(path, query, locale) {
  const found = await strapi(path, { ...query, locale });
  return (Array.isArray(found) ? found[0] : found) || null;
}

export const getPage = (slug, locale) =>
  localized('/pages', { filters: { slug: { $eq: slug } }, populate: { seo: { populate: '*' }, blocks: BLOCK_POPULATE } }, locale);

/**
 * The imported screenshots get their alt text once, in English (cms/src/screenshots.js), and an upload
 * has no translations: in the other languages it is said in the reader's language.
 */
function localScreenshot(item, locale) {
  const shot = item?.screenshot;
  if (!shot || !/^Supertext translation in /.test(shot.alternativeText || '')) return item;
  return { ...item, screenshot: { ...shot, alternativeText: strings(locale).screenshotAlt.replace('{system}', item.system) } };
}

export const getIntegration = async (slug, locale) =>
  localScreenshot(await localized('/integrations', { filters: { slug: { $eq: slug } }, populate: { logo: true, screenshot: true, features: true, seo: { populate: '*' }, blocks: BLOCK_POPULATE } }, locale), locale);

/** Menus, footer columns, announcement and default SEO texts. The one text with an English fallback: without it there is no menu. */
export async function getGlobal(locale) {
  const query = { populate: { announcement: { populate: '*' }, navigation: { populate: '*' }, footerColumns: { populate: '*' }, loginLink: true, headerCta: true, defaultSeo: { populate: '*' } } };
  return (await localized('/global', query, locale)) || (locale === 'en' ? null : localized('/global', query, 'en'));
}

/** All integrations of a language, with their latest GitHub release. One that isn't translated yet isn't listed. */
export async function getIntegrations(locale) {
  const query = { populate: { logo: true, screenshot: true }, sort: ['order:asc', 'system:asc'], pagination: { pageSize: 200 } };
  const [own, english, releases] = await Promise.all([
    locale === 'en' ? null : strapi('/integrations', { ...query, locale }),
    strapi('/integrations', { ...query, locale: 'en' }),
    getReleases(),
  ]);
  const bySlug = new Map((own || english || []).map((i) => [i.slug, i]));
  return (english || [])
    .filter((i) => bySlug.has(i.slug))
    .map((i) => {
      const item = bySlug.get(i.slug);
      // Videos are shared by all languages: the English version has the current ones.
      return { ...localScreenshot(item, locale), demoVideo: i.demoVideo, installVideo: i.installVideo, searchTerms: i.searchTerms, release: releases.get(item.repo) || null };
    });
}

/** Site languages in which a page / integration / article has a version, e.g. ['en', 'de-DE', 'de-CH']. */
export async function translatedLocales(path, slug) {
  const found = await Promise.all(
    LOCALES.map(async (locale) => {
      try {
        const list = await strapi(path, { locale, filters: { slug: { $eq: slug } }, fields: ['slug'], pagination: { pageSize: 1 } });
        return list?.length ? locale : null;
      } catch {
        return locale === 'en' ? 'en' : null;
      }
    })
  );
  return found.filter(Boolean);
}

/**
 * Articles missing in some language: slug → the languages that have it (e.g. German-only articles
 * → ['de-DE', 'de-CH']). The language menu links the other languages' news lists instead of an
 * address that only redirects (search engines report those as "Page with redirect").
 */
export async function getNewsGaps() {
  const lists = await Promise.all(LOCALES.map((locale) => listAll('/articles', locale, ['slug']).then((items) => [locale, items])));
  const where = new Map();
  for (const [locale, items] of lists) for (const { slug } of items) where.set(slug, [...(where.get(slug) || []), locale]);
  return Object.fromEntries([...where].filter(([, locales]) => locales.length < LOCALES.length));
}

/** Slugs and last changes of everything in one locale, for the sitemap and llms.txt. */
export async function listAll(path, locale, fields = ['slug', 'updatedAt'], extra = {}) {
  return (await strapi(path, { locale, fields, pagination: { pageSize: 200 }, ...extra }).catch(() => [])) || [];
}

/** Pages listed in the sitemap and llms.txt: those marked noIndex (pages not launched yet) are left out. */
export async function listPublicPages(locale, fields = ['slug', 'updatedAt']) {
  const pages = await listAll('/pages', locale, fields, { populate: { seo: { fields: ['noIndex'] } } });
  return pages.filter((p) => !p.seo?.noIndex);
}

export async function getReleases() {
  try {
    const list = (await strapi('/github-releases', { pagination: { pageSize: 100 } })) || [];
    return new Map(list.filter((r) => r.version).map((r) => [r.repo, r]));
  } catch {
    return new Map(); // release info is a nice-to-have
  }
}

/** Statuses: live and in development have a plugin; roadmap and request don't yet. */
export const hasPlugin = (item) => !item.stage || item.stage === 'live' || item.stage === 'in_development';

/** Published roadmap items of a language. */
export async function getRoadmapItems(locale) {
  try {
    return (await strapi('/roadmap-items', { sort: ['order:asc', 'title:asc'], pagination: { pageSize: 100 }, locale })) || [];
  } catch {
    return [];
  }
}

/** Every repo's release and issue figures (GitHub, synced hourly by the CMS), by repo. */
export async function getRepoStats() {
  try {
    const list = (await strapi('/github-releases', { pagination: { pageSize: 200 } })) || [];
    return new Map(list.map((r) => [r.repo.toLowerCase(), r]));
  } catch {
    return new Map();
  }
}

/** Support totals: { requests, answered, firstReplyHoursMedian } (null when unavailable). */
export async function getSupportStats() {
  try {
    const res = await fetch(`${STRAPI_URL}/api/support/stats`, {
      headers: { Authorization: `Bearer ${process.env.STRAPI_API_TOKEN}` },
      next: { revalidate: 3600 },
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** Plugin requests per system slug, e.g. { figma: 3 } (nice-to-have: {} when unavailable). */
export async function getRequestCounts() {
  try {
    const res = await fetch(`${STRAPI_URL}/api/support/plugin-requests`, {
      headers: { Authorization: `Bearer ${process.env.STRAPI_API_TOKEN}` },
      next: { revalidate: 60 },
    });
    return res.ok ? (await res.json()).counts || {} : {};
  } catch {
    return {};
  }
}

const ARTICLE_LIST = { fields: ['title', 'slug', 'date', 'category', 'excerpt', 'systems'], populate: { cover: true }, sort: ['date:desc'] };

/**
 * Scheduled publishing: an article dated in the future stays off the site until its date
 * (to the minute, so the cached requests stay the same for a minute).
 */
const nowMinute = () => new Date(Math.floor(Date.now() / 60000) * 60000).toISOString();
export const isScheduled = (article) => !!article?.date && new Date(article.date) > new Date();

/** Published news articles of a language, newest first: only those written in or translated into it. */
export async function getArticles(locale, limit = 100) {
  const query = { ...ARTICLE_LIST, filters: { date: { $lte: nowMinute() } }, pagination: { pageSize: limit } };
  return (await strapi('/articles', { ...query, locale }).catch(() => [])) || [];
}

/** One article; a scheduled one only in preview (draft mode). */
export async function getArticle(slug, locale) {
  const article = await localized('/articles', { filters: { slug: { $eq: slug } }, populate: { cover: true, seo: { populate: '*' } } }, locale);
  if (!isScheduled(article)) return article;
  const { isEnabled } = await draftMode();
  return isEnabled ? article : null;
}
