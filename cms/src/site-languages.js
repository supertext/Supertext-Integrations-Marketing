'use strict';
// The website's language codes (path segments, web/src/lib/i18n.js → SITE_LANGUAGES) as far as the
// CMS needs them: links back to the site, and the base language for emails and Stripe.
// The five languages of www.supertext.com, under the same codes.
const SITE_CODES = ['en', 'de-DE', 'de-CH', 'fr', 'it'];
// Codes the site used before December 2026 (lower case) and where they went.
const MOVED = { de: 'de-CH', 'de-at': 'de-DE', 'gsw-zh': 'de-CH', 'gsw-be': 'de-CH', 'fr-ch': 'fr', 'fr-fr': 'fr' };

/** A site code from a request (in any spelling, old codes included), else English. */
function siteCode(code) {
  const value = String(code || '').toLowerCase();
  return SITE_CODES.find((c) => c.toLowerCase() === value) || MOVED[value] || 'en';
}

/** en, de, fr or it: the language of emails and of Stripe's checkout page. */
const baseLanguage = (code) => siteCode(code).split('-')[0];

module.exports = { SITE_CODES, siteCode, baseLanguage };
