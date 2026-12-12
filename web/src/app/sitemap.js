import { INDEXED_LOCALES as LOCALES, NEWS_LOCALES, hreflangTag, hreflangs } from '@/lib/i18n';
import { SITE_URL } from '@/lib/seo';
import { listAll, listPublicPages } from '@/lib/strapi';

// Built on request (the CMS isn't reachable during the build); Strapi responses are cached for a minute.
export const dynamic = 'force-dynamic';

/** hreflang alternates for a URL; Swiss German URLs have none (see hreflangTag). */
const alternatesFor = (code, languages) => (hreflangTag(code) ? { alternates: { languages } } : {});

/** Every page and integration in each language it's translated into, with hreflang alternates.
 * Pages marked noIndex in the CMS aren't listed.
 * Languages kept out of search (the Swiss German dialects) aren't listed: INDEXED_LOCALES. */
export default async function sitemap() {
  const entries = [];
  for (const [path, base] of [['/pages', ''], ['/integrations', '/integrations']]) {
    const fields = path === '/integrations' ? ['slug', 'updatedAt', 'fileFormats'] : ['slug', 'updatedAt'];
    const perLocale = Object.fromEntries(await Promise.all(LOCALES.map(async (l) => [l, await (path === '/pages' ? listPublicPages(l, fields) : listAll(path, l, fields))])));
    const slugs = new Set(Object.values(perLocale).flat().map((d) => d.slug));
    for (const slug of slugs) {
      const suffix = path === '/pages' && slug === 'home' ? '' : `${base}/${slug}`;
      const locales = LOCALES.filter((l) => perLocale[l].some((d) => d.slug === slug));
      const languages = hreflangs(locales, (l) => `${SITE_URL}/${l}${suffix}`);
      for (const l of locales) {
        const doc = perLocale[l].find((d) => d.slug === slug);
        entries.push({
          url: `${SITE_URL}/${l}${suffix}`,
          lastModified: doc?.updatedAt,
          changeFrequency: 'weekly',
          priority: suffix === '' ? 1 : base ? 0.7 : 0.8,
          ...alternatesFor(l, languages),
        });
        // The integration's XLIFF and HTML export page.
        if (base && doc?.fileFormats) {
          const files = Object.fromEntries(Object.entries(languages).map(([k, v]) => [k, `${v}/files`]));
          entries.push({ url: `${SITE_URL}/${l}${suffix}/files`, lastModified: doc.updatedAt, changeFrequency: 'monthly', priority: 0.6, ...alternatesFor(l, files) });
        }
      }
    }
  }
  // News: the list in every language, each article in the languages it's translated into.
  const newsLanguages = hreflangs(LOCALES, (l) => `${SITE_URL}/${l}/news`);
  for (const l of LOCALES) entries.push({ url: `${SITE_URL}/${l}/news`, changeFrequency: 'weekly', priority: 0.6, ...alternatesFor(l, newsLanguages) });
  // Articles only in the languages with news of their own (the regional variants show those).
  const articles = Object.fromEntries(await Promise.all(NEWS_LOCALES.map(async (l) => [l, (await listAll('/articles', l, ['slug', 'updatedAt', 'date'])).filter((a) => !a.date || new Date(a.date) <= new Date())])));
  for (const slug of new Set(Object.values(articles).flat().map((a) => a.slug))) {
    const locales = NEWS_LOCALES.filter((l) => articles[l].some((a) => a.slug === slug));
    const languages = hreflangs(locales, (l) => `${SITE_URL}/${l}/news/${slug}`);
    for (const l of locales) {
      const doc = articles[l].find((a) => a.slug === slug);
      entries.push({ url: `${SITE_URL}/${l}/news/${slug}`, lastModified: doc?.updatedAt, changeFrequency: 'monthly', priority: 0.5, alternates: { languages } });
    }
  }
  // The support page is part of the website (not the CMS) and exists in every language.
  const languages = hreflangs(LOCALES, (l) => `${SITE_URL}/${l}/support`);
  for (const l of LOCALES) entries.push({ url: `${SITE_URL}/${l}/support`, changeFrequency: 'monthly', priority: 0.5, ...alternatesFor(l, languages) });
  return entries;
}
