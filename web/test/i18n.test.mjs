import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STRING_TABLES } from '../src/lib/i18n.js';

const placeholders = (s) => (s.match(/\{\w+\}/g) || []).sort();
const urls = (s) => (s.match(/\]\(\{?[\w:/.-]+\}?\)/g) || []).sort(); // Markdown link targets

test('every language has the same keys, placeholders and links as English', () => {
  const en = STRING_TABLES.en;
  for (const [locale, table] of Object.entries(STRING_TABLES)) {
    assert.deepEqual(Object.keys(table).sort(), Object.keys(en).sort(), `${locale}: keys`);
    for (const key of Object.keys(en)) {
      assert.deepEqual(placeholders(table[key]), placeholders(en[key]), `${locale}.${key}: placeholders`);
      assert.deepEqual(urls(table[key]), urls(en[key]), `${locale}.${key}: links`);
    }
  }
});

test('the CMS translates the current English texts (cms/src/seed/interface-texts.json)', async () => {
  const { readFile } = await import('node:fs/promises');
  const seed = JSON.parse(await readFile(new URL('../../cms/src/seed/interface-texts.json', import.meta.url), 'utf8'));
  assert.deepEqual(seed, STRING_TABLES.en, 'run node web/scripts/export-interface-texts.mjs');
});

test('site languages: unique codes, existing tables, news from a language with news', async () => {
  const { SITE_LANGUAGES, NEWS_LOCALES, formatLocale, LOCALE_PREFIX } = await import('../src/lib/i18n.js');
  const codes = SITE_LANGUAGES.map((l) => l.code);
  assert.equal(new Set(codes).size, codes.length);
  assert.equal(new Set(SITE_LANGUAGES.map((l) => l.cms)).size, codes.length, 'one CMS locale per site language');
  for (const l of SITE_LANGUAGES) {
    if (l.strings) assert.ok(STRING_TABLES[l.strings], `${l.code}: table ${l.strings}`);
    if (l.news) assert.ok(NEWS_LOCALES.includes(l.news), `${l.code}: news from ${l.news}`);
    assert.doesNotThrow(() => new Intl.DateTimeFormat(formatLocale(l.code)), `${l.code}: date format`);
    assert.equal(`/${l.code}/pricing`.match(LOCALE_PREFIX)?.[1], l.code);
  }
  assert.equal('/de/pricing'.match(LOCALE_PREFIX)?.[1], 'de', 'old addresses are recognised too');
});

test('per-language texts (supertext.com menu, og:locale) find every site language', async () => {
  const { SITE_LANGUAGES, baseLanguage, ogLocale } = await import('../src/lib/i18n.js');
  for (const l of SITE_LANGUAGES) {
    assert.ok(['en', 'de', 'fr', 'it'].includes(baseLanguage(l.code)), `${l.code}: base language`);
    assert.match(ogLocale(l.code), /^[a-z]{2,3}_[A-Z]{2}$/, `${l.code}: og:locale`);
  }
});

test('languages outside Switzerland: their own formats, og:locale with their country, English base', async () => {
  const { formatLocale, ogLocale, baseLanguage, newsLocale } = await import('../src/lib/i18n.js');
  assert.equal(formatLocale('bg'), 'bg');
  assert.equal(formatLocale('it'), 'it-CH');
  assert.equal(formatLocale('en'), 'en-CH');
  assert.equal(ogLocale('bg'), 'bg_BG');
  assert.equal(ogLocale('de-ch'), 'de_CH');
  assert.equal(ogLocale('gsw-zh'), 'gsw_CH');
  assert.equal(ogLocale('it'), 'it_CH');
  assert.equal(baseLanguage('bg'), 'en');
  assert.equal(newsLocale('bg'), 'en');
  assert.equal(formatLocale('cs'), 'cs');
  assert.equal(ogLocale('cs'), 'cs_CZ');
  assert.equal(baseLanguage('cs'), 'en');
  assert.equal(newsLocale('cs'), 'en');
  assert.equal(formatLocale('da'), 'da');
  assert.equal(ogLocale('da'), 'da_DK');
  assert.equal(baseLanguage('da'), 'en');
  assert.equal(newsLocale('da'), 'en');
  assert.equal(formatLocale('el'), 'el');
  assert.equal(ogLocale('el'), 'el_GR');
  assert.equal(baseLanguage('el'), 'en');
  assert.equal(newsLocale('el'), 'en');
  assert.equal(formatLocale('es'), 'es');
  assert.equal(ogLocale('es'), 'es_ES');
  assert.equal(baseLanguage('es'), 'en');
  assert.equal(newsLocale('es'), 'en');
});

test('hreflang: no Swiss German (Google has no code for it), de and fr catch-alls, x-default', async () => {
  const { LOCALES, NEWS_LOCALES, hreflangs, hreflangTag } = await import('../src/lib/i18n.js');
  const all = hreflangs(LOCALES, (l) => `/${l}`);
  assert.equal(hreflangTag('gsw-zh'), null);
  assert.ok(!Object.keys(all).some((tag) => tag.startsWith('gsw')));
  assert.equal(all.de, '/de-de');
  assert.equal(all.fr, '/fr-fr');
  assert.equal(all['x-default'], '/en');
  assert.equal(all['de-CH'], '/de-ch');
  // Only Google's codes: ISO 639-1 language, optional ISO 15924 script, optional ISO 3166-1 region.
  for (const tag of Object.keys(all)) assert.match(tag, /^([a-z]{2}(-[A-Z][a-z]{3})?(-[A-Z]{2})?|x-default)$/);
  // News exists in de-ch and fr-ch only: the catch-alls go there.
  const news = hreflangs(NEWS_LOCALES, (l) => `/${l}`);
  assert.equal(news.de, '/de-ch');
  assert.equal(news.fr, '/fr-ch');
});

test('the Swiss German dialects are kept out of search, everything else is indexed', async () => {
  const { INDEXED_LOCALES, LOCALES, indexedLanguage } = await import('../src/lib/i18n.js');
  assert.equal(indexedLanguage('gsw-zh'), false);
  assert.equal(indexedLanguage('gsw-be'), false);
  assert.deepEqual(INDEXED_LOCALES, LOCALES.filter((l) => !l.startsWith('gsw')));
});
