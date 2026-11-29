import 'server-only';
import { siteLanguage, strings, STRING_TABLES } from './i18n';
import { strapi } from './strapi';

const PLACEHOLDERS = /\{\w+\}/g;
const LINKS = /\]\(\{?[\w:/.-]+\}?\)|https?:\/\/[^\s)"']+/g; // Markdown link targets and bare URLs
const same = (a, b) => JSON.stringify([...(a || [])].sort()) === JSON.stringify([...(b || [])].sort());

/**
 * The interface texts of a site language. German (Switzerland), French (Switzerland), Italian and
 * English have reviewed tables in lib/i18n.js; the regional variants get the Supertext
 * translations the CMS keeps (content type "Interface texts", cms/src/interface-texts.js), over
 * English. A translation whose placeholders ({system}) or links differ from the English text is
 * left out, so a page never shows a broken text; nor is anything missing while the CMS is still
 * translating (English is shown then).
 */
export async function getStrings(locale) {
  if (siteLanguage(locale).strings) return strings(locale);
  const english = STRING_TABLES.en;
  let entries = [];
  try {
    entries = (await strapi('/interface-text', { locale, populate: { entries: true } }))?.entries || [];
  } catch {
    // CMS not reachable: English
  }
  const translated = {};
  for (const { key, text } of entries) {
    const source = english[key];
    if (typeof source !== 'string' || !text) continue;
    if (!same(source.match(PLACEHOLDERS), text.match(PLACEHOLDERS)) || !same(source.match(LINKS), text.match(LINKS))) continue;
    translated[key] = text;
  }
  return { ...english, ...translated };
}
