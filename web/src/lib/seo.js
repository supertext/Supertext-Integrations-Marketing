import { LOCALES, hreflangTag, hreflangs, indexedLanguage, newsLocale, ogLocale } from './i18n';
import { DEFAULT_CARD } from './og-cards';

export const SITE_URL = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

/**
 * Search engines and AI crawlers may index the site only when ALLOW_INDEXING=true
 * (set it once the site runs on its real domain with final prices).
 */
export const indexingAllowed = () => process.env.ALLOW_INDEXING === 'true';

/**
 * robots metadata for a page: noindex (links still followed) before launch, in languages kept out
 * of search (indexedLanguage) and where the CMS entry says so (`noIndex`, then nofollow too).
 */
export const robotsFor = (locale, noIndex = false) =>
  noIndex || !indexingAllowed() || !indexedLanguage(locale) ? { index: false, follow: !noIndex } : undefined;

export const ORG = {
  '@type': 'Organization',
  '@id': 'https://www.supertext.com/#organization',
  name: 'Supertext',
  legalName: 'Supertext AG',
  url: 'https://www.supertext.com',
  logo: `${SITE_URL}/icon-512.png`,
  sameAs: [
    'https://www.linkedin.com/company/supertext-ag',
    'https://www.youtube.com/@supertext',
    'https://mastodon.social/@supertext',
    'https://github.com/Supertext',
  ],
};

/**
 * canonical + hreflang for a path that exists in `locales` (translated versions).
 * A locale without its own version shows the English text, so its canonical is the English page
 * (news: the parent language's article). hreflang keys are language tags (de-CH, plus the de/fr
 * catch-alls; none for Swiss German), paths use the site's codes (/de-ch/).
 * `path` is the part after the locale ('' for the start page, '/pricing', …).
 */
export function alternates(locale, path, locales = LOCALES) {
  // An article in a regional variant is its parent language's (de-de shows de-ch's article).
  const parent = path.startsWith('/news/') ? newsLocale(locale) : null;
  const own = locales.includes(locale) ? locale : parent && locales.includes(parent) ? parent : 'en';
  // Swiss German pages carry no hreflang (Google has no code for them, hreflangTag), so they
  // aren't part of the set; every other version lists the set without them.
  const languages = hreflangTag(locale) ? hreflangs(locales, (l) => `/${l}${path}`) : {};
  return { canonical: `/${own}${path}`, languages };
}

/**
 * schema.org `translator` for structured data: every language but English is a translation of the
 * English site, made with Supertext. `original: false` for a text written in that language (news
 * articles without an English version).
 */
export const translatedBy = (locale, original = true) =>
  locale === 'en' || !original ? {} : { translator: { '@id': ORG['@id'] } };

/** "Title | Supertext", without the suffix when that would pass the ~60 characters search results show. */
export function brandTitle(title, max = 60) {
  if (!title) return title;
  const base = title.replace(/\s*\|\s*Supertext\s*$/i, '');
  if (/supertext/i.test(base)) return base;
  const full = `${base} | Supertext`;
  return full.length <= max ? full : base;
}

const absolute = (url) => (/^https?:\/\//.test(url) ? url : `${SITE_URL}${url}`);

/** Open Graph / Twitter defaults for one page. */
export function social({ title, description, path, locale, image }) {
  // Without an own image: the site's card (lib/og-cards.js), the same as the repo's GitHub social preview.
  const images = [{ url: absolute(image || DEFAULT_CARD), width: image ? undefined : 1280, height: image ? undefined : 640 }];
  return {
    openGraph: {
      type: 'website',
      siteName: 'Supertext',
      title,
      description,
      url: `${SITE_URL}${path}`,
      locale: ogLocale(locale),
      images,
    },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

/** A <script type="application/ld+json"> element. */
export function JsonLd({ data }) {
  return (
    <script
      type="application/ld+json"
      // nosemgrep: react-dangerouslysetinnerhtml -- JSON-LD: JSON.stringify with < escaped can't close the script element
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} // eslint-disable-line react/no-danger
    />
  );
}

/**
 * Meta description from parts ("summary", "versions"): sentences joined until about 155
 * characters, cut at a word boundary, with `tail` (a short call to action) added when
 * the text would otherwise be short.
 */
export function metaDescription(parts, tail = '', max = 155) {
  const sentences = parts.filter(Boolean).map((p) => p.trim().replace(/[.\s]+$/, '') + '.');
  let text = sentences[0] || '';
  for (const next of sentences.slice(1)) if (`${text} ${next}`.length <= max) text = `${text} ${next}`;
  if (tail && text.length < 120 && `${text} ${tail}`.length <= max) text = `${text} ${tail}`;
  if (text.length > max) text = `${text.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[,;:·\s]+$/, '')}…`;
  return text;
}
