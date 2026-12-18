'use strict';

const { siteCode } = require('./site-languages');

/**
 * The site's language code for a CMS locale: de is German (Switzerland), the site's /de-CH/ (its
 * /de-DE/ is derived from the same content). Locales the site no longer reads (de-AT, gsw-…,
 * fr-FR, bg …) show the language that replaced them.
 */
const siteLanguage = (locale) => (/^gsw\b/i.test(locale || '') ? 'de-CH' : siteCode(locale));

/** Front-end path of a document, used by the admin's preview pane. Null = no preview. */
function previewPath(uid, document, locale) {
  const lang = siteLanguage(locale);
  if (!document) return null;
  switch (uid) {
    case 'api::page.page':
      return document.slug === 'home' ? `/${lang}` : `/${lang}/${document.slug}`;
    case 'api::integration.integration':
      return `/${lang}/integrations/${document.slug}`;
    case 'api::article.article':
      return `/${lang}/news/${document.slug}`;
    case 'api::service-plan.service-plan':
      return `/${lang}/pricing`;
    case 'api::global.global':
      return `/${lang}`;
    default:
      return null;
  }
}

module.exports = { previewPath, siteLanguage };
