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

test('the five languages of supertext.com, under its codes', async () => {
  const { SITE_LANGUAGES, LOCALES, DEFAULT_LOCALE, formatLocale, langTag, cmsLocale, LOCALE_PREFIX } = await import('../src/lib/i18n.js');
  assert.deepEqual(LOCALES, ['en', 'de-DE', 'de-CH', 'fr', 'it']);
  assert.equal(DEFAULT_LOCALE, 'de-CH');
  for (const l of SITE_LANGUAGES) {
    assert.ok(STRING_TABLES[l.strings], `${l.code}: table ${l.strings}`);
    assert.equal(langTag(l.code), l.code, 'html lang and hreflang are the code');
    assert.doesNotThrow(() => new Intl.DateTimeFormat(formatLocale(l.code)), `${l.code}: date format`);
    assert.equal(`/${l.code}/pricing`.match(LOCALE_PREFIX)?.[1], l.code);
  }
  assert.deepEqual(LOCALES.map((l) => cmsLocale(l)), ['en', 'de', 'de', 'fr', 'it'], 'both German versions read the German content');
});

test('formats and og:locale', async () => {
  const { LOCALES, formatLocale, ogLocale, baseLanguage } = await import('../src/lib/i18n.js');
  assert.deepEqual(LOCALES.map(formatLocale), ['en-CH', 'de-DE', 'de-CH', 'fr-CH', 'it-CH']);
  assert.deepEqual(LOCALES.map(ogLocale), ['en_US', 'de_DE', 'de_CH', 'fr_CH', 'it_CH']);
  assert.deepEqual(LOCALES.map(baseLanguage), ['en', 'de', 'de', 'fr', 'it']);
});

test('hreflang: the five codes and x-default (English, else the default language)', async () => {
  const { LOCALES, hreflangs } = await import('../src/lib/i18n.js');
  const all = hreflangs(LOCALES, (l) => `/${l}`);
  assert.deepEqual(all, { en: '/en', 'de-DE': '/de-DE', 'de-CH': '/de-CH', fr: '/fr', it: '/it', 'x-default': '/en' });
  // A German-only article
  assert.deepEqual(hreflangs(['de-CH', 'de-DE'], (l) => `/${l}`), { 'de-DE': '/de-DE', 'de-CH': '/de-CH', 'x-default': '/de-CH' });
});

test('old codes and other spellings lead to today\'s codes', async () => {
  const { localeFor, localizeHref, LOCALE_PREFIX } = await import('../src/lib/i18n.js');
  const moved = { de: 'de-CH', 'de-ch': 'de-CH', 'DE-ch': 'de-CH', 'de-de': 'de-DE', 'de-at': 'de-DE', 'gsw-zh': 'de-CH', 'gsw-be': 'de-CH', 'fr-ch': 'fr', 'fr-fr': 'fr', FR: 'fr', es: 'en', bg: 'en', EN: 'en' };
  for (const [old, now] of Object.entries(moved)) assert.equal(localeFor(old), now, old);
  assert.equal(localeFor('pricing'), null);
  assert.equal(localeFor('integrations'), null);
  // Links in CMS texts, whatever code they were written with
  assert.equal(localizeHref('/en/pricing', 'de-DE'), '/de-DE/pricing');
  assert.equal(localizeHref('/de-ch/pricing?x=1', 'fr'), '/fr/pricing?x=1');
  assert.equal(localizeHref('/de/news/abc', 'it'), '/it/news/abc');
  assert.equal(localizeHref('/fr-ch', 'en'), '/en');
  assert.equal(localizeHref('/italy', 'en'), '/italy', 'not a language');
  assert.equal(localizeHref('https://example.com/en/x', 'fr'), 'https://example.com/en/x');
  assert.equal('/design'.match(LOCALE_PREFIX), null);
});

test('an address without a language: the remembered one, the browser\'s, else Swiss German (as on supertext.com)', async () => {
  const { preferredLocale } = await import('../src/lib/i18n.js');
  const cases = { de: 'de-DE', 'de-AT,de;q=0.9': 'de-DE', 'de-DE,de;q=0.9,en;q=0.8': 'de-DE', 'de-CH,de;q=0.9': 'de-CH', 'fr-CH,fr;q=0.9': 'fr', 'it-IT': 'it', 'en-GB,en;q=0.9': 'en', es: 'de-CH', '': 'de-CH', 'es,en;q=0.5': 'en', 'en;q=0.5,fr;q=0.9': 'fr', '*': 'de-CH' };
  for (const [header, locale] of Object.entries(cases)) assert.equal(preferredLocale(header), locale, header);
  assert.equal(preferredLocale('de-DE', 'it'), 'it', 'the remembered language wins');
  assert.equal(preferredLocale('fr', 'de-ch'), 'fr', 'an unknown cookie value is ignored');
});

test('the language menu lists German once, as on supertext.com', async () => {
  const { menuLanguages, germanFor } = await import('../src/lib/i18n.js');
  assert.deepEqual(menuLanguages('en', 'de-DE').map((l) => [l.code, l.name]), [['en', 'English'], ['de-DE', 'Deutsch'], ['fr', 'Français'], ['it', 'Italiano']]);
  assert.deepEqual(menuLanguages('de-CH', 'de-DE').map((l) => l.code), ['en', 'de-CH', 'fr', 'it'], 'a German reader stays in their German');
  assert.deepEqual(menuLanguages('de-DE').filter((l) => l.current).map((l) => l.code), ['de-DE']);
  assert.equal(germanFor('en-US,en;q=0.9'), 'de-CH');
  assert.equal(germanFor('en-GB,de;q=0.8'), 'de-DE');
  assert.equal(germanFor('fr-CH,de;q=0.8'), 'de-CH');
  assert.equal(germanFor('en,de-AT;q=0.8'), 'de-DE');
  assert.equal(germanFor('en-DE'), 'de-DE');
  assert.equal(germanFor('en', 'de-DE'), 'de-DE', 'the remembered German wins');
  assert.equal(germanFor(null), 'de-CH');
});

test('language menu: an article missing in a language links that language\'s news list', async () => {
  const { languagePath } = await import('../src/lib/i18n.js');
  const gaps = { 'joomla-automatisch-uebersetzen': ['de-DE', 'de-CH'] };
  assert.equal(languagePath('fr', '/news/joomla-automatisch-uebersetzen', gaps), '/fr/news');
  assert.equal(languagePath('de-DE', '/news/joomla-automatisch-uebersetzen', gaps), '/de-DE/news/joomla-automatisch-uebersetzen');
  assert.equal(languagePath('fr', '/news/everywhere', gaps), '/fr/news/everywhere');
  assert.equal(languagePath('it', '/pricing', gaps), '/it/pricing');
});

test('German for Germany: every text of the Swiss table, in Germany\'s spelling', async () => {
  const { strings } = await import('../src/lib/i18n.js');
  const swiss = strings('de-CH');
  const germany = strings('de-DE');
  assert.deepEqual(Object.keys(germany), Object.keys(swiss));
  for (const key of Object.keys(swiss)) {
    assert.doesNotMatch(germany[key], /[«»‹›]/, `${key}: German quotation marks`);
    assert.deepEqual(placeholders(germany[key]), placeholders(swiss[key]), `${key}: placeholders`);
    assert.deepEqual(urls(germany[key]), urls(swiss[key]), `${key}: links`);
    assert.doesNotMatch(swiss[key], /ß/, `${key}: Swiss spelling has no ß`);
  }
  assert.notDeepEqual(germany, swiss);
  for (const locale of ['en', 'fr', 'it']) assert.equal(Object.keys(strings(locale)).length, Object.keys(swiss).length, locale);
});

test('links in texts: an article the language lacks, and full addresses with an old code', async () => {
  const { existingArticleHref, currentSiteUrl } = await import('../src/lib/i18n.js');
  const gaps = { 'kotlin-sdk': ['en'], 'contao-uebersetzen': ['de-DE', 'de-CH'] };
  assert.equal(existingArticleHref('/fr/news/kotlin-sdk#install', 'fr', gaps), '/en/news/kotlin-sdk#install');
  assert.equal(existingArticleHref('/it/news/contao-uebersetzen', 'it', gaps), '/de-DE/news/contao-uebersetzen');
  assert.equal(existingArticleHref('/de-CH/news/contao-uebersetzen', 'de-CH', gaps), '/de-CH/news/contao-uebersetzen');
  assert.equal(existingArticleHref('/fr/news/everywhere', 'fr', gaps), '/fr/news/everywhere');
  assert.equal(existingArticleHref('/fr/pricing', 'fr', gaps), '/fr/pricing');
  assert.equal(currentSiteUrl('https://integrations.supertext.com/de-ch/sdk'), 'https://integrations.supertext.com/de-CH/sdk');
  assert.equal(currentSiteUrl('https://integrations.supertext.com/de-de'), 'https://integrations.supertext.com/de-DE');
  assert.equal(currentSiteUrl('https://integrations.supertext.com/llms.txt'), 'https://integrations.supertext.com/llms.txt');
  assert.equal(currentSiteUrl('https://www.supertext.com/de-ch/x'), 'https://www.supertext.com/de-ch/x');
});
