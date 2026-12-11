'use strict';
// The website's language codes (path segments, web/src/lib/i18n.js → SITE_LANGUAGES) as far as the
// CMS needs them: links back to the site, and the base language for emails and Stripe.
const SITE_CODES = ['en', 'de-ch', 'de-de', 'de-at', 'gsw-zh', 'gsw-be', 'fr-ch', 'fr-fr', 'it', 'bg', 'cs', 'da', 'el', 'es'];

/** A site code from a request, else English. Old codes (de, fr) map to the Swiss versions. */
function siteCode(code) {
  const value = String(code || '').toLowerCase();
  if (SITE_CODES.includes(value)) return value;
  return { de: 'de-ch', fr: 'fr-ch' }[value] || 'en';
}

/** en, de, fr or it: the language of emails and of Stripe's checkout page (Swiss German → de). */
function baseLanguage(code) {
  const language = siteCode(code).split('-')[0];
  if (language === 'gsw') return 'de';
  return ['de', 'fr', 'it'].includes(language) ? language : 'en';
}

module.exports = { SITE_CODES, siteCode, baseLanguage };
