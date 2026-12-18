'use strict';

// One-time changes to existing content (the seed only fills an empty site).
// Each update runs once; the CMS remembers it in its store, so editors can change
// or remove the result afterwards without it coming back.
const { sdkAnnouncement, sdkNavLink, SDK_REPO } = require('./seed/announcements');
const { sdkPage, homeSdkBlock, navSdk, footerSdk, PACKAGES, NOTICE_OLD_PACKAGES, packagesNotice } = require('./seed/sdk');
const { faqPage, faqLinkQuestion, footerFaq } = require('./seed/faq');
const { goLiveCheckPage, TECHNICAL_V1, TECHNICAL_V2, SEO_V1 } = require('./seed/go-live-check');

const GLOBAL = 'api::global.global';
const PAGE = 'api::page.page';

/** Media objects → ids, so populated content can be written back. */
const mediaToIds = (value) =>
  Array.isArray(value)
    ? value.map(mediaToIds)
    : value && typeof value === 'object'
      ? value.mime && value.url
        ? value.id
        : Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mediaToIds(v)]))
      : value;

const INTEGRATION = 'api::integration.integration';

/**
 * The locales the website reads (en and translate-site.js's TARGETS: de, fr, it) that exist in this
 * CMS. The ones used before December 2026 (de-DE, gsw-…, fr-FR, bg …) are left as they are.
 */
async function siteLocales(strapi) {
  const { TARGETS } = require('./translate-site');
  const existing = new Set((await strapi.plugin('i18n').service('locales').find()).map((l) => l.code));
  return ['en', ...TARGETS].filter((code) => existing.has(code));
}

/** Technology, versions, licence, about text, features and description: only fills empty fields. */
async function addIntegrationDetails(strapi) {
  const DETAILS = require('./seed/integration-details.json');
  const items = await strapi.documents(INTEGRATION).findMany({ locale: 'en', status: 'draft', populate: ['features'], limit: 500 });
  let changed = 0;
  for (const item of items) {
    const d = DETAILS[item.slug];
    if (!d) continue;
    const data = {};
    for (const key of ['technology', 'supportedVersions', 'license', 'aboutSystem', 'description']) {
      if (!item[key] && d[key]) data[key] = d[key];
    }
    if (!(item.features || []).length && d.features?.length) data.features = d.features.map((text) => ({ text, included: true }));
    if (!Object.keys(data).length) continue;
    const published = await strapi.documents(INTEGRATION).findOne({ documentId: item.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
    const edited = !published || new Date(item.updatedAt) - new Date(published.updatedAt) > 1000;
    await strapi.documents(INTEGRATION).update({ documentId: item.documentId, locale: 'en', data });
    if (!edited) await strapi.documents(INTEGRATION).publish({ documentId: item.documentId, locale: 'en' });
    changed++;
  }
  strapi.log.info(`[setup] Added details to ${changed} integrations`);
  return true;
}

/** HubSpot: new integration in the CMS category, between Grav and Joomla (published, live). */
async function addHubSpot(strapi) {
  const seed = require('./seed/integrations').find((i) => i.slug === 'hubspot');
  const [grav, joomla] = await Promise.all(
    ['grav', 'joomla'].map((slug) => strapi.documents(INTEGRATION).findFirst({ locale: 'en', filters: { slug }, fields: ['order'] }))
  );
  const order = grav?.order && joomla?.order ? Math.round((grav.order + joomla.order) / 2) : seed.order;
  const existing = await strapi.documents(INTEGRATION).findFirst({ locale: 'en', status: 'draft', filters: { slug: 'hubspot' }, fields: ['category', 'stage', 'order'] });
  if (!existing && seed) {
    await strapi.documents(INTEGRATION).create({ locale: 'en', data: { ...seed, order }, status: 'published' });
    strapi.log.info('[setup] Created the HubSpot integration');
  } else if (existing && existing.category !== 'cms') {
    // An earlier version of this update put it under Email marketing.
    await strapi.documents(INTEGRATION).update({ documentId: existing.documentId, locale: 'en', data: { category: 'cms', stage: 'live', order, integrationType: seed.integrationType, summary: seed.summary, description: seed.description } });
    await strapi.documents(INTEGRATION).publish({ documentId: existing.documentId, locale: 'en' });
  }
  return updateGlobal(strapi, (global) => {
    const navigation = stripIds(global.navigation || []);
    for (const group of navigation) {
      for (const l of group.links || []) {
        if (/category=email$/.test(l.url) && l.label === 'Marketing') Object.assign(l, { label: 'Email marketing', description: 'Mailchimp' });
        if (/category=cms$/.test(l.url) && l.description === 'WordPress, TYPO3, Strapi and 17 more') l.description = 'WordPress, TYPO3, Strapi, HubSpot and 17 more';
      }
    }
    return { navigation };
  });
}

const usesSdkLink = (value) => JSON.stringify(value || null).includes('"/en/sdk"');

/** Every block type, populated one level deep (enough for the start page's blocks). */
function blocksPopulate(strapi) {
  const zone = strapi.contentType(PAGE).attributes.blocks.components;
  return { on: Object.fromEntries(zone.map((uid) => [uid, { populate: '*' }])) };
}

async function addSdkPage(strapi) {
  const existing = await strapi.documents(PAGE).findFirst({ locale: 'en', filters: { slug: 'sdk' }, fields: ['id'] });
  if (!existing) {
    await strapi.documents(PAGE).create({ locale: 'en', data: sdkPage, status: 'published' });
    strapi.log.info('[setup] Created the SDK page');
  }

  // Start page: the SDK section right after the integration grid.
  const home = await strapi.documents(PAGE).findFirst({
    locale: 'en',
    status: 'draft',
    filters: { slug: 'home' },
    populate: { blocks: blocksPopulate(strapi) },
  });
  if (home && !usesSdkLink(home.blocks)) {
    const published = await strapi.documents(PAGE).findOne({ documentId: home.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
    const edited = !published || new Date(home.updatedAt) - new Date(published.updatedAt) > 1000;
    const blocks = mediaToIds(home.blocks);
    const grid = blocks.findIndex((b) => b.__component === 'blocks.integration-grid');
    blocks.splice(grid >= 0 ? grid + 1 : blocks.length, 0, homeSdkBlock);
    await strapi.documents(PAGE).update({ documentId: home.documentId, locale: 'en', data: { blocks } });
    if (!edited) await strapi.documents(PAGE).publish({ documentId: home.documentId, locale: 'en' });
  }

  // Menu, footer and announcement point to the SDK page.
  return updateGlobal(strapi, (global) => {
    const navigation = stripIds(global.navigation || []);
    if (!navigation.some((g) => g.url === navSdk.url)) {
      const pricing = navigation.findIndex((g) => /\/pricing$/.test(g.url || ''));
      navigation.splice(pricing >= 0 ? pricing + 1 : navigation.length, 0, { ...navSdk });
    }
    for (const group of navigation) {
      for (const l of group.links || []) if (l.url === SDK_REPO) Object.assign(l, { url: sdkNavLink.url });
    }
    const footerColumns = stripIds(global.footerColumns || []);
    const column = footerColumns.find((c) => (c.links || []).some((l) => /\/integrations$/.test(l.url)));
    if (column && !usesSdkLink(column.links)) column.links = [...column.links, { ...footerSdk }];
    const announcement = global.announcement ? stripIds(global.announcement) : null;
    if (announcement?.link?.url === SDK_REPO) announcement.link = { ...announcement.link, url: '/en/sdk', newTab: false };
    return { navigation, footerColumns, ...(announcement && { announcement }) };
  });
}

const stripIds = (value) =>
  Array.isArray(value)
    ? value.map(stripIds)
    : value && typeof value === 'object'
      ? Object.fromEntries(Object.entries(value).filter(([k]) => k !== 'id').map(([k, v]) => [k, stripIds(v)]))
      : value;

async function updateGlobal(strapi, change) {
  const draft = await strapi.documents(GLOBAL).findFirst({
    locale: 'en',
    status: 'draft',
    populate: { announcement: { populate: '*' }, navigation: { populate: '*' }, footerColumns: { populate: '*' } },
  });
  if (!draft) return false;
  const published = await strapi.documents(GLOBAL).findFirst({ locale: 'en', status: 'published', fields: ['updatedAt'] });
  const editedSincePublish = !published || new Date(draft.updatedAt) - new Date(published.updatedAt) > 1000;
  const data = change(draft);
  if (!data) return true;
  await strapi.documents(GLOBAL).update({ documentId: draft.documentId, locale: 'en', data });
  // Publish right away unless an editor has unpublished changes waiting.
  if (!editedSincePublish) await strapi.documents(GLOBAL).publish({ documentId: draft.documentId, locale: 'en' });
  return true;
}


// SEO pass (October 2026): titles, descriptions and H1s around how people search, with
// Supertext in every title. Only values that are still the seed's are changed.
const SEO_PAGES = {
  home: {
    'seo.metaTitle': ['Supertext integrations', 'AI translation plugins for CMS, PIM and shops | Supertext'],
    'seo.metaDescription': [
      'Supertext AI translation inside the CMS, PIM, shop and design tools you already use.',
      'Supertext AI translation inside TYPO3, WordPress, Shopify, Strapi and 25+ other systems. Swiss quality, free plugins, optional support and localization.',
    ],
    hero: ['Translate where your content lives', 'AI translation where your content lives'],
  },
  integrations: {
    'seo.metaTitle': ['Integrations | Supertext', 'Translation plugins for CMS, PIM and shops | Supertext'],
    'seo.metaDescription': [
      'All Supertext plugins for CMS, PIM, e-commerce, email marketing and design files.',
      'All Supertext translation plugins: TYPO3, WordPress, Drupal, Shopify, Magento, Akeneo, HubSpot and more. Free and open source, translate in your system.',
    ],
    hero: ['All Supertext integrations', 'All Supertext translation plugins'],
  },
  pricing: {
    'seo.metaTitle': ['Plans | Supertext integrations', 'Plugin support and localization plans | Supertext'],
    'seo.metaDescription': [
      'Support and localization subscriptions for the Supertext plugins.',
      'Support and localization subscriptions for the Supertext translation plugins: setup, update checks and answers for your platform. The plugins stay free.',
    ],
    faq: [
      {
        question: 'Which platforms does a subscription cover?',
        answer: 'One subscription covers one platform: choose it at checkout from the Supertext integrations. Running several platforms? [Talk to us](https://www.supertext.com/en/contact) about a plan for all of them.',
      },
      {
        question: 'What happens to the plugin if I cancel?',
        answer: 'It keeps working. The plugins are free and open source; only the support and services of your plan end.',
      },
    ],
  },
  sdk: {
    'seo.metaTitle': ['Supertext SDKs and integration guide', 'Translation API SDKs and integration guide | Supertext'],
  },
};

async function seoPages(strapi) {
  for (const [slug, change] of Object.entries(SEO_PAGES)) {
    const page = await strapi.documents(PAGE).findFirst({
      locale: 'en',
      status: 'draft',
      filters: { slug },
      populate: { seo: { populate: '*' }, blocks: blocksPopulate(strapi) },
    });
    if (!page) continue;
    const published = await strapi.documents(PAGE).findOne({ documentId: page.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
    const edited = !published || new Date(page.updatedAt) - new Date(published.updatedAt) > 1000;
    const seo = page.seo ? stripIds(mediaToIds(page.seo)) : {};
    const blocks = stripIds(mediaToIds(page.blocks || []));
    let changed = false;
    for (const field of ['metaTitle', 'metaDescription']) {
      const pair = change[`seo.${field}`];
      if (pair && seo[field] === pair[0]) { seo[field] = pair[1]; changed = true; }
    }
    const hero = blocks.find((b) => b.__component === 'blocks.hero');
    if (change.hero && hero?.title === change.hero[0]) { hero.title = change.hero[1]; changed = true; }
    const faq = blocks.find((b) => b.__component === 'blocks.faq');
    if (change.faq && faq) {
      const known = new Set((faq.items || []).map((i) => i.question));
      const add = change.faq.filter((i) => !known.has(i.question));
      if (add.length) { faq.items = [...(faq.items || []), ...add]; changed = true; }
    }
    if (!changed) continue;
    await strapi.documents(PAGE).update({ documentId: page.documentId, locale: 'en', data: { seo, blocks } });
    if (!edited) await strapi.documents(PAGE).publish({ documentId: page.documentId, locale: 'en' });
  }
  return true;
}

/** Supertext's list of languages (its FAQ, "Which languages does Supertext translate into?"), one link per language. */
const LANGUAGE_LIST = {
  en: '[See all languages on supertext.com](https://www.supertext.com/en/faq).',
  de: '[Alle Sprachen auf supertext.com](https://www.supertext.com/de-CH/faq).',
  fr: '[Toutes les langues sur supertext.com](https://www.supertext.com/fr/foire-aux-questions).',
  it: '[Tutte le lingue su supertext.com](https://www.supertext.com/it/domande-frequenti).',
};

/** Integrations that come with a Supertext subscription and a login, not an open-source plugin and an API key. */
const IN_SUBSCRIPTION = new Set(['microsoft-365']);

/**
 * Questions only some integrations get, after the generated ones (HubSpot, November 2026: asked by a
 * prospect localizing several hundred Knowledge Base articles).
 */
/**
 * The *Security and privacy* section of an integration page (field `security`, Markdown), from the
 * plugin's docs and code. English; the other languages are translated automatically.
 */
const SECURITY = {
  hubspot: `### Who can use the app

- **Only people from your HubSpot account.** You log in with HubSpot, and HubSpot only lets people through who may install apps in your account (usually Super Admins).
- **Everyone has their own session.** The app shows who is logged in and records who started each translation. *Log out* ends your session.
- **Sessions end after 7 days.** Then you log in with HubSpot again. Someone you remove from your HubSpot account, such as a colleague who left, loses access to the app within 7 days at the latest.
- **Disconnect ends every session** and removes the app from your HubSpot account.
- Everyone who is logged in has the same rights: translating, the settings and *Disconnect*.

### What the app may do in HubSpot

It reads your pages, posts, emails and knowledge base articles and creates their language versions, as drafts unless you turn on *Publish translations right away*. It never sends an email, and it never changes the original.

### Your data

- **Stored per HubSpot account:** your settings, the HubSpot access and your Supertext API key (both encrypted with AES-256), which language versions belong together, and the history of translations (names and results). Not your content, and no contacts.
- **Texts to translate** go to the Supertext API in Switzerland and are deleted there right after the translation is downloaded. With *Translation review* on, they go through Supertext's review service, which keeps them so your reviewers can correct them.
- **Hosting:** the app and its database run in the EU (Amsterdam).
- **Deleting:** *Disconnect* deletes everything right away. If you uninstall the app in HubSpot instead, it notices within a day and deletes your data 30 days later; connecting again before that keeps everything.

### How it is protected

Encrypted connections only, a separate signed session per person, protection against forged requests on every change, a strict Content-Security-Policy, and pages that can't be shown inside other websites. Every request only reaches the HubSpot account of your session. The app is open source ([GitHub](https://github.com/Supertext/HubSpot-Supertext-Translation)), so anyone can review the code. Found a security problem? Report it privately on GitHub or to support@supertext.com.`,
};

/** Fills an integration's empty `security` field (SECURITY), publishes it if nobody edited the page, and starts its translations. */
async function addSecurity(strapi, slug) {
  const docs = strapi.documents(INTEGRATION);
  const doc = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug }, fields: ['security', 'updatedAt'] });
  if (!doc || doc.security || !SECURITY[slug]) return true;
  const live = await docs.findOne({ documentId: doc.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
  const edited = !live || new Date(doc.updatedAt) - new Date(live.updatedAt) > 1000;
  await docs.update({ documentId: doc.documentId, locale: 'en', data: { security: SECURITY[slug] } });
  if (edited) return true;
  await docs.publish({ documentId: doc.documentId, locale: 'en' });
  const store = strapi.store({ type: 'plugin', name: 'site-setup' });
  const state = (await store.get({ key: 'autoTranslations' })) || {};
  for (const locale of ['de', 'fr', 'it']) state[`${INTEGRATION}:${doc.documentId}:${locale}`] = 'started';
  await store.set({ key: 'autoTranslations', value: state });
  strapi.log.info(`[setup] ${slug}: security section added`);
  return true;
}

/**
 * The generic questions the HubSpot page had until November 2026: they moved to the integrations
 * FAQ (seed/faq.js) and are taken off the page (2026-11-hubspot-generic-questions).
 */
const HUBSPOT_GENERIC = [
  {
    question: 'Can translations target a regional variant, such as European Spanish (es-ES) rather than generic or Latin American Spanish?',
    answer:
      'For German, French and Italian, regional variants such as Swiss German (de-CH) are supported out of the box. For other languages, our AI translation produces a neutral variety of the language rather than a regional one. For European Spanish, we can train an engine on your content and terminology. Our human translators work with the locale in mind, so their translations follow the local conventions in vocabulary, spelling and style.',
  },
  {
    question: 'Can we import our company glossary and apply it to all HubSpot translations?',
    answer:
      'Yes. We add your existing glossary to your Supertext account, and every translation made with your account then uses your terms, including everything you translate in HubSpot. Send it to us as a spreadsheet; we help you set it up and keep it up to date as your terminology grows.',
  },
  {
    question: 'What does a large translation project cost?',
    answer: 'That depends on the volume and the languages. See our [pricing](https://www.supertext.com/en/subscriptions) or [talk to our sales team](https://www.supertext.com/en/contact).',
  },
  {
    question: 'Can we get a demo or a trial?',
    answer: 'Absolutely. [Book a demo](https://calendar.app.google/KGTKqfmc7FxoN6Xn7) and we show you the HubSpot integration, Knowledge Base included.',
  },
];

const EXTRA_QUESTIONS = {
  webflow: [
    {
      question: 'Do I need Webflow Localize?',
      answer:
        "Yes. The app translates into your site's secondary locales, which you set up with [Webflow Localize](https://webflow.com/feature/localize) under *Localize panel → Locales*. Without a paid Localize add-on, Webflow lets you add one secondary locale but not publish it, which is enough to try the app. To publish your languages, or to have more than one, the site needs a site plan with the Localize add-on.",
    },
    {
      question: 'Are images and alt texts translated?',
      answer:
        "Partly. Webflow's API can't change images placed on a page, or their alt texts, in another locale, so the app leaves those as they are: change them in the Designer in that locale. Alt texts the app can reach are translated: component properties of the type *Alt Text*, and images inside CMS rich text fields. The images themselves stay the same in every locale.",
    },
    {
      question: 'What does the app not translate?',
      answer:
        "The static text of CMS template pages, form success and error messages, option field names, reference fields, ecommerce products and the 404 and password pages. These aren't in the parts of Webflow's API the app uses, or not yet supported. Your site's primary locale is never changed.",
    },
    {
      question: 'Does the app publish my site?',
      answer:
        "No, never the whole site. Translated pages and components go live with your next site publish. Translated CMS items stay drafts in their locale unless you turn on *Publish CMS item translations right away* under Settings → Translation; then only those items are published, in that locale.",
    },
    {
      question: 'Are the page addresses (slugs) translated?',
      answer:
        "The first time the app translates an item into a language, it also translates its address (`example.com/de-ch/about-us` → `example.com/de-ch/ueber-uns`), if *Translate the addresses (URLs) the first time* is on under Settings → Translation. Webflow only applies translated page slugs with the Localize Advanced or Enterprise add-on, and never for the home page. CMS items get a translated slug when the app adds their version for a locale.",
    },
    {
      question: 'What happens to translations I made by hand in Webflow?',
      answer:
        "The app keeps its own record of what it has translated. An item it translated before is only translated again if you tick *Update existing translations*. Translations you made by hand in Webflow aren't in that record: if you translate such an item with Supertext, the app's translation replaces them.",
    },
    {
      question: 'Why does a large batch take a while?',
      answer:
        "Webflow limits API requests per minute (60 or 120, depending on the site plan). For batches of many items, the app waits when Webflow asks it to and continues on its own; you can leave the page and come back to the result.",
    },
    {
      question: 'Can I install the app from the Webflow App Marketplace?',
      answer:
        "Not yet. The Webflow app is in development, and until Webflow has approved it for the Marketplace, Supertext invites you to try it: write to us through the [support page](/en/support?platform=webflow). Workspaces hosted in Webflow's EU region aren't supported yet.",
    },
  ],
  hubspot: [
    {
      question: 'Is the HubSpot Knowledge Base integration ready for production?',
      answer:
        "Knowledge Base support uses HubSpot's Knowledge Base API, which HubSpot currently offers as a beta: its documentation says it is still under development and may change. HubSpot's knowledge base itself requires Service Hub Professional or Enterprise. We suggest a pilot with a few dozen articles before translating the full set.",
    },
    {
      question: 'Does the integration keep formatting, screenshots, embedded videos, tables, anchors and links?',
      answer:
        "Yes. Headings, lists, tables, bold and italic text, links and anchor links are kept. Screenshots and embedded videos stay exactly as in the original article, so you can replace screenshots in the translated drafts later.",
    },
    {
      question: 'Are translations created as unpublished drafts linked to the original?',
      answer:
        "By default, yes. Each translation is created as an unpublished draft, linked to the original page, post or article, so you can review it before it goes live. If you prefer, turn on *Publish translations right away* in the app's settings: website pages, landing pages, blog posts and Knowledge Base articles are then published as soon as they are translated. Marketing emails are never sent; they always stay drafts. The original is never changed.",
    },
    {
      question: 'What happens when the original article changes later?',
      answer:
        "Translate it again with *Update existing versions*, and the translated drafts are updated. Since version 1.4, localized images stay: an image a translation has of its own, such as a screenshot of the translated interface, is kept as long as the original's image in that place doesn't change. If the original's image is replaced, the translation gets the new one, and the app lists it as *to check* on its Links/Images page. The text is translated again as a whole; with our translation review, texts reviewed before are reused, so your reviewers' corrections carry over. Translating only the changed paragraphs is on our roadmap.",
    },
    {
      question: 'Can we translate many pages or articles at once?',
      answer:
        "Yes. Since version 1.4, you tick up to 50 pages, blog posts, emails or Knowledge Base articles and translate them into all your languages in one go. Search and a *Languages missing* filter show what still needs translating, also in accounts with thousands of items, and the History tab lists every translation with its results.",
    },
    {
      question: 'Do internal links point to the translated pages and articles?',
      answer:
        "Yes, since version 1.3, as a beta you turn on in the app's settings. Links between website pages, landing pages, blog posts and Knowledge Base articles, and from marketing emails to them, point to the version in the same language, in the text and in HubSpot's link fields such as buttons. You can translate in any order: a link to something that isn't translated yet waits and is updated automatically once it is. A list in the app's settings shows every link and the ones still waiting, and lets you keep a link on the original. New versions also get their web address in their language, for example /es/sobre-nosotros for /about-us. [Read more](/en/news/hubspot-links-follow-the-language).",
    },
  ],  // WPML 1.5 (November 2026): links and localized images.
  'wordpress-wpml': [
    {
      question: 'Are translations created as drafts?',
      answer:
        "Yes. A new AI translation is created as a draft, linked to its original in WPML, so you can review it before publishing. *Translate again* updates an existing translation and keeps its status. Professional translations are written back as drafts, or published if your administrator chooses so in the settings. The original is never changed.",
    },
    {
      question: 'What happens when the original page changes later?',
      answer:
        "Click *Translate again* in the Supertext box, and the translation is updated. Since version 1.5, localized images stay: an image a translation has of its own, such as a screenshot of the translated interface, is kept as long as the original's image in that place doesn't change. If the original's image is replaced, the translation gets the new one, and *Supertext → Images* lists it as *to check*. The text is translated again as a whole; with our translation review, texts reviewed before are reused, so your reviewers' corrections carry over.",
    },
    {
      question: 'Do internal links point to the translated pages?',
      answer:
        "Yes, since version 1.5. Links to your own posts and pages point to their translation in the same language, with their anchors kept, in AI translations, professional translations and imported files. A link to a page that isn't translated yet stays on the original. You can turn this off in the plugin's settings.",
    },
  ],
  // Polylang 1.3 (November 2026): links and localized images.
  'wordpress-polylang': [
    {
      question: 'Do internal links point to the translated pages?',
      answer:
        "Yes, since version 1.3. Links to your own posts and pages point to their translation in the same language, with their anchors kept, for example /de/ueber-uns/ for /about-us/, in AI translations, professional translations and imported files. A link to a page that isn't translated yet stays on the original. You can turn this off in the plugin's settings.",
    },
    {
      question: 'What happens when the original page changes later?',
      answer:
        "Update the translation with a new professional translation or an imported translation file. Since version 1.3, localized images stay: an image a translation has of its own, such as a screenshot of the translated interface, is kept as long as the original's image in that place doesn't change. If the original's image is replaced, the translation gets the new one, and *Supertext → Images* lists it as *to check*.",
    },
  ],
  // Craft CMS 1.3 (November 2026): drafts, localized images, links and page addresses.
  'craft-cms': [
    {
      question: 'Are translations saved as drafts or published right away?',
      answer:
        "You choose. By default, a translation is saved straight into the target site's version of the entry, as a new revision, and keeps that site's status: live if it was live. Since version 1.3, turn on *Save translations as drafts* in the plugin's settings: entries are then translated into a draft of each site, such as *Supertext: Deutsch*, for your editors to review and apply, and the live entry doesn't change until then. Categories, global sets and assets have no drafts in Craft and are always saved directly. The original is never changed.",
    },
    {
      question: 'What happens when the original entry changes later?',
      answer:
        "Translate it again with *Overwrite existing translations*, and each site's version is updated. Since version 1.3, localized images stay: an image a site has of its own, such as a screenshot of the translated interface, is kept as long as the original's image in that place doesn't change. If the original's image is replaced, the site gets the new one, and *Utilities → Supertext images* lists it as *to check*. The page's address stays too (see below). The text is translated again as a whole; translating only the changed paragraphs is on our roadmap.",
    },
    {
      question: 'Do internal links point to the translated pages?',
      answer:
        "Yes, since version 1.3. Links to your own entries and categories, in rich text and in Link fields, point to the same page in the target language, also links typed as a full address, with their anchors kept. They point to the page itself, not to its address, so they keep working when a translated page's address changes. You can turn this off in the plugin's settings.",
    },
    {
      question: 'Are the page addresses (URLs) translated too?',
      answer:
        "Yes. The slug is translated with the entry, so /en/articles/swiss-chocolate becomes /de/articles/schweizer-schokolade. By default only the first time: once a site has its own address, translating again keeps it, so links and bookmarks to a live page don't break. Under *Translate page addresses (slugs)* you can choose *Always* or *Never* instead.",
    },
    {
      question: 'Can we translate many entries at once?',
      answer:
        "Yes. Select entries, categories or assets in Craft's index and choose *Translate with Supertext*: they are translated into the sites you pick in the background, skipping sites that already have their own text. Developers can also translate from the command line.",
    },
  ],
  // System-specific questions (November 2026, from each plugin's user guide): how translations are
  // saved and what happens when the original changes. Questions for every integration: seed/faq.js.
  'akeneo-pim': [
    {
      question: 'How are translations saved in Akeneo?',
      answer:
        "As a normal change of the product or product model: the *History* tab shows it with your name, and completeness and the search index are updated as for any edit. Akeneo has no drafts, so check the translated locales like any other change.",
    },
    {
      question: 'What happens when the original text changes later?',
      answer:
        "Locales that already have their own text are kept: the dialog shows *Has its own text*, and translating them again changes nothing. To replace them, for example after the English text changed, tick *Overwrite existing translations*; the dialog names the languages it will replace.",
    },
  ],
  apostrophecms: [
    {
      question: 'Are translations created as drafts?',
      answer:
        "Yes. Supertext translates in Apostrophe's own *Localize…* step, and the translations are saved as drafts in each locale; nothing is published automatically. Review them in the locale, then publish (or submit, if you are a contributor). A new localization gets a translated URL, made from the translated title.",
    },
    {
      question: 'What happens when the original page changes later?',
      answer:
        "Localize it again: the draft in that locale is replaced with a new translation of the source. Apostrophe doesn't ask for confirmation, and unpublished changes in the translated draft are lost; the published version stays as it is until you publish again. The URL of an existing localization is kept.",
    },
  ],
  atropim: [
    {
      question: 'How are translations saved in AtroPIM?',
      answer:
        "Right away, like a change you make yourself: the translation appears in the record's history (*Activities*), and AtroPIM's rules for the fields apply. AtroPIM has no drafts, so read it in each language and change the product's status as you usually do.",
    },
    {
      question: 'What happens when the original text changes later?',
      answer:
        "Translating again keeps every field that already has text in a language, so your corrections are never lost. To translate a changed text again, empty that field in the target language and click *Translate with Supertext*. If your administrator has set up an action that overwrites existing translations, it replaces all target texts.",
    },
    {
      question: 'Can we translate many products at once?',
      answer:
        "Yes. Select the products in the list, open *Actions* and choose *Translate with Supertext*. Each product is translated on its own; large selections run in the background, and AtroPIM notifies you when they are done.",
    },
  ],
  contao: [
    {
      question: 'Are translations created as drafts?',
      answer:
        "New pages are created unpublished in each language's site structure (crossed-out eye), so you can check them before visitors see them. Publish them like any other page. You can translate a single page or, from the website root, a whole website.",
    },
    {
      question: 'What happens when the original page changes later?',
      answer:
        "Translate it again: languages that already have a translation of the page show *translation exists, will be updated*, and those pages are updated in place. This replaces changes made by hand to the translated texts, so make edits in the source language and translate again, or edit only after the last translation.",
    },
  ],
  directus: [
    {
      question: 'Are translations saved right away?',
      answer:
        "No. The translations go into the item's form, into its *Translations* field, where you check and edit them. Nothing is changed until you click *Save*; *Cancel* or leaving the page discards them. After saving, the previous version stays in the item's *Revisions*.",
    },
    {
      question: 'What happens when the original item changes later?',
      answer:
        "Translate it again. Languages that already have a translation are marked *has text — will be replaced*, and Directus asks before replacing them. Translating again replaces the translated fields of those languages, including changes made by hand, so make edits in the source language, or edit only after the last translation.",
    },
  ],
  'django-cms': [
    {
      question: 'Are translations created as drafts?',
      answer:
        "With djangocms-versioning, yes: new languages are created as drafts, which you review and publish as usual. The translated version is a normal django CMS page content, with its title, page title, menu title, meta description and URL slug translated, and all plugins of the source.",
    },
    {
      question: 'What happens when the original page changes later?',
      answer:
        "Languages the page already exists in show *Already translated* and aren't ticked. With *Overwrite existing translations* off, only missing languages are created and your edits are safe; turn it on to translate those languages again (changes made in them are lost). With djangocms-versioning, a published language is only overwritten through a draft.",
    },
  ],
  ghost: [
    {
      question: 'Are translations created as drafts?',
      answer:
        "Yes. Add a tag such as `#translate-de-ch` (or `#translate-all`) to a post or page, and a few seconds later the translation shows up as a draft next to the original, with the translated title. Review it and publish as usual. It keeps the original's authors, public tags, feature image, access and featured flag.",
    },
    {
      question: 'What happens when the original post changes later?',
      answer:
        "Remove the `#translate-…` tag and add it again. A translation that is still an unchanged draft is updated in place; one that someone edited, or that is published, is left alone so nobody's work is lost. To replace it anyway, add `#retranslate-de-ch` (or `#retranslate-all`): a published translation stays published, so check it right after.",
    },
  ],
  grav: [
    {
      question: 'Are translations created as drafts?',
      answer:
        "New translations are saved unpublished, so visitors don't see them until you have checked them (your administrator can change this). To publish one, open its *Options* tab and set *Published* to yes.",
    },
    {
      question: 'What happens when the original page changes later?',
      answer:
        "Its translations are shown as *Source changed since* and ticked automatically: click *Translate* to update them. An updated translation keeps its published state and its options. A translation someone edited after Supertext made it (*Edited after translation*) is never replaced without asking.",
    },
  ],
  joomla: [
    {
      question: 'Are translations created as drafts?',
      answer:
        "Each translation is a new article in that language, linked to the original as an association. It is unpublished (unless your administrator chose otherwise), keeps the original's category, featured setting, access and options, and gets a URL alias from the translated title.",
    },
    {
      question: 'What happens when the original article changes later?',
      answer:
        "Languages that already have a translation are marked *Already translated* and left unticked. Tick one, and Supertext asks whether to *Overwrite existing translations*: with it, the translation is replaced with a fresh translation of the current original, and edits made to it are lost. Its URL alias, category, status and other settings stay as they are.",
    },
    {
      question: 'Can we translate many articles at once?',
      answer:
        "Yes. Tick the articles in *Content → Articles*, click *Supertext* in the toolbar and choose the languages: languages that don't have a translation yet are ticked for you.",
    },
  ],
  magento: [
    {
      question: 'How are translations saved in Magento?',
      answer:
        "Products and categories get the translation as the store view's own values, which show up in that store view right away; the URL key follows the translated name. CMS pages and blocks get a copy for each store view, with the same URL key or identifier and the translated texts. There are no drafts, so check the store view after translating.",
    },
    {
      question: 'What happens when the original text changes later?',
      answer:
        "Without any option, the module only fills fields that are empty or still show the default value in the store view; fields with their own translation are kept. To replace them, tick *Overwrite existing translations*: the page warns you first, because changes made by hand in those store views are lost. A URL key you set by hand is kept.",
    },
  ],
  magnolia: [
    {
      question: 'Are translations published right away?',
      answer:
        "No. The translations are written into the page in each language. Open the page in the page editor, pick the language at the bottom left, check and correct the texts, then publish the page as usual. Tick *Also translate all subpages* to include the pages below it.",
    },
    {
      question: 'What happens when the original page changes later?',
      answer:
        "Without *Overwrite existing translations*, texts that already have a translation are kept, including your corrections; only texts without one (for example a new component) are translated. With it, every text is translated again from the main language and replaces what is there now, including changes made by hand.",
    },
  ],
  mailchimp: [
    {
      question: 'Are translations created as drafts?',
      answer:
        "Yes, one draft campaign per language next to the original, for example *Autumn newsletter · DE*. Each goes to the original's audience, limited to the subscribers with that language. Nothing is sent: check each draft, send a test email, then send or schedule it in Mailchimp.",
    },
    {
      question: 'What happens when the original campaign changes later?',
      answer:
        "In the app, languages that have a draft already are kept; tick *Update existing drafts* to replace them with a fresh translation (the page warns you first, because changes made by hand are lost). Moving the campaign into a Supertext folder again also replaces its drafts. A draft that was sent already is never changed: the next translation makes a new draft.",
    },
  ],
  neos: [
    {
      question: 'Are translations created as drafts?',
      answer:
        "The translation lands in your own workspace, like any other change: visitors don't see it until you publish. When you create a page in another language with *Create and copy*, the package translates it, and any missing parent pages, in one go.",
    },
    {
      question: 'What happens when the original page changes later?',
      answer:
        "The package translates when a page or element is created in another language; it doesn't change language versions that exist already. To update one, export the page under *Management → Supertext*, have the file translated (for example in Supertext's web app) and import it: the texts are written into the language version in your workspace, for you to review and publish.",
    },
  ],
  'orchard-core': [
    {
      question: 'Are translations created as drafts?',
      answer:
        "Yes. Each language is saved as a draft, and the page shows a link to each translation. Check the texts, change what you like, then click *Publish*. The URL is created from the translated title when you save.",
    },
    {
      question: 'What happens when the original page changes later?',
      answer:
        "Translate it again. If a language already has a translation, Supertext asks first: translating again replaces the texts of that translation, including corrections made by hand. The URL and language stay, and the result is a new draft, so the published version stays online until you publish it.",
    },
  ],
  'payload-cms': [
    {
      question: 'Are translations created as drafts?',
      answer:
        "If the collection uses drafts, yes: the translation is saved as a draft, and the published version in that language stays unchanged until you publish it. Without drafts, it is saved immediately. Note that *Publish all locales* releases the drafts of every language at once, including ones nobody has reviewed yet.",
    },
    {
      question: 'What happens when the original document changes later?',
      answer:
        "Translate it again: the earlier translation of the translated fields in that language is overwritten, including any changes made there by hand.",
    },
  ],
  pimcore: [
    {
      question: 'Are translations created as drafts?',
      answer:
        "Yes. A page is translated into an unpublished copy in the target language's tree, under the parent page's translation, and linked to the original as its translation. A data object gets the translation as a new version (a draft): check each language in the editor, then *Save & publish*.",
    },
    {
      question: 'What happens when the original page changes later?',
      answer:
        "Languages that already have a translation show *Already translated* and aren't ticked. With *Overwrite existing translations* off, they are skipped and your edits are safe; turn it on to translate them again (changes made in them are lost). The page's key (URL) stays as it is.",
    },
  ],
  prestashop: [
    {
      question: 'How are translations saved in PrestaShop?',
      answer:
        "Directly into the product, category or CMS page in each language: the translation is live as soon as the item is active in the shop. To check it, open the item and switch the language. The friendly URL follows the translated name while it still is the source language's URL; a friendly URL you set by hand is kept.",
    },
    {
      question: 'What happens when the original text changes later?',
      answer:
        "Without any option, the module only fills fields that are empty or still identical to the source language. To replace existing translations, tick *Overwrite existing translations*: the page warns you first, because changes made by hand in those languages are lost.",
    },
  ],
  shopify: [
    {
      question: 'Where are translations saved?',
      answer:
        "In Shopify's own translation store, the same place Shopify's free *Translate & Adapt* app uses, so you can check and correct them there. Customers see a language only once it is published under *Settings → Languages*.",
    },
    {
      question: 'What happens when the original text changes later?',
      answer:
        "Shopify marks fields whose original changed as outdated, and Supertext always translates those again, so a run without *Overwrite existing translations* brings your translations up to date. Fields with a current translation are kept. With *Overwrite existing translations*, every selected field is translated again, replacing edits made in Translate & Adapt.",
    },
  ],
  silverstripe: [
    {
      question: 'Are translations created as drafts?',
      answer:
        "Yes. The translation is a draft in each Fluent locale: page name, navigation label, meta description, URL segment and all content blocks translated. Switch to the locale, review the page and publish it.",
    },
    {
      question: 'What happens when the original page changes later?',
      answer:
        "Locales the page already exists in show *Already translated* and aren't ticked. With *Overwrite existing translations* off, they are skipped and your edits are safe; turn it on to translate them again (changes made in those locales are lost). The URL segment of an existing locale stays as it is.",
    },
  ],
  strapi: [
    {
      question: 'Are translations created as drafts?',
      answer: 'Yes. Translations are saved as drafts, so nothing goes live unreviewed. Review them in the Content Manager and publish as usual.',
    },
    {
      question: 'What happens when the original entry changes later?',
      answer:
        "Translate it again: languages that already have a translation are marked *(exists)*, and the panel warns you that they will be replaced with a new translation of the current source. A replaced translation keeps its URL slug, so existing links keep working; a new one gets a slug built from its translated title.",
    },
    {
      question: 'Are relations to other entries translated too?',
      answer: 'Relations (links to other entries) are not set on new translations; set them by hand. Existing translations keep theirs.',
    },
  ],
  typo3: [
    {
      question: 'Are translations created as drafts?',
      answer:
        "New translations are hidden, TYPO3's default, so nothing goes live unreviewed. Supertext translates as you localize a page with TYPO3's own *Translate* button; there is no extra step. Check the page and its content elements, then make them visible.",
    },
    {
      question: 'What happens when the original page changes later?',
      answer:
        "Content that already has a translation in that language is never overwritten, so your edits are safe. New or missing content elements are translated from *Language Comparison*: the target language's *Translate* button opens the same wizard. To translate an element again, delete its translation and translate it again.",
    },
  ],
  umbraco: [
    {
      question: 'Are translations created as drafts?',
      answer:
        "Yes. Visitors don't see a translation until you publish it. Umbraco only gives a page a URL in a language when the pages above it are published in that language too, so translate and publish the home page first, then its subpages.",
    },
    {
      question: 'What happens when the original page changes later?',
      answer:
        "The translation is a one-time copy: translate again to update it. A language that already has content is marked *has content*, and Supertext asks first, because its current draft is replaced with a fresh translation of the source. The published version stays online until you publish the new draft.",
    },
  ],
  wagtail: [
    {
      question: 'Are translations created as drafts?',
      answer:
        "Yes. Wagtail creates a draft of the page in each language, and Supertext translates it inside wagtail-localize's editor. Check the texts, change any with *Edit*, then publish the page in that language (or save a draft).",
    },
    {
      question: 'What happens when the original page changes later?',
      answer:
        "Choose *Sync translated pages* in the original's menu, or update the translation. New or changed texts appear untranslated, and *Translate with Supertext* translates only those: texts that already have a translation, including ones you edited, are never overwritten. To translate a text again, clear its translation and click *Translate with Supertext*.",
    },
  ],
  wix: [
    {
      question: 'Do translations go live right away?',
      answer:
        "That's a setting, *Mark translations as ready to publish*, on by default. When it's off, translations wait in Wix's Translation Manager until you mark them ready to publish.",
    },
    {
      question: 'What happens when the original text changes later?',
      answer:
        "Without any option, the app only fills fields that have no translation yet in that language; fields translated already, by you or by the app, are kept. To replace them, tick *Overwrite existing translations*: the page warns you first, because changes made by hand in the Translation Manager are lost.",
    },
  ],
};

/** The integrations that got their system-specific questions in November 2026 (2026-11-system-questions). */
const SYSTEM_QUESTIONS = [
  'akeneo-pim', 'apostrophecms', 'atropim', 'contao', 'directus', 'django-cms', 'ghost', 'grav', 'joomla', 'magento', 'magnolia', 'mailchimp',
  'neos', 'orchard-core', 'payload-cms', 'pimcore', 'prestashop', 'shopify', 'silverstripe', 'strapi', 'typo3', 'umbraco', 'wagtail', 'wix',
];

/** Questions for an integration's page, built from its own fields. */
function integrationFaq(item) {
  const s = item.system;
  const design = item.category === 'design';
  const items = [];
  // "What do I need to use Supertext with X?" and "What does Supertext translate in X?" repeated the facts
  // box, Getting started and "What Supertext does" on the same page, so they aren't asked (removeRepeatedQuestions).
  items.push(
    design
      ? { question: 'Which languages are supported?', answer: 'Any language: the XLIFF 1.2 files work with every CAT tool and translator, and the import puts the translated text back with its formatting.' }
      : {
          question: 'Which languages are supported?',
          answer: `All Supertext languages, with regional variants such as Swiss German (de-CH), French (fr-CH) and Italian (it-CH) and, where the language has one, formal or informal address. Editors review the result in ${s} before publishing. ${LANGUAGE_LIST.en}`,
        }
  );
  if (IN_SUBSCRIPTION.has(item.slug)) {
    items.push({
      question: `Is the ${s} integration free?`,
      answer: 'The add-ins are free to install from Microsoft Marketplace. Translating with them is included in the Supertext Advanced and Enterprise [subscriptions](https://www.supertext.com/en/subscriptions); you sign in with your Supertext account, no API key needed.',
    });
    return { __component: 'blocks.faq', title: `Questions about Supertext for ${s}`, items };
  }
  items.push({
    question: `Is the ${s} plugin free?`,
    answer: [
      `Yes. The plugin is free and open source${item.license ? ` (${item.license})` : ''}.`,
      design ? '' : 'Translations are done with your Supertext account.',
      'Support and localization services are available as [subscriptions](/en/pricing).',
    ].filter(Boolean).join(' '),
  });
  items.push(...(EXTRA_QUESTIONS[item.slug] || []));
  items.push(faqLinkQuestion);
  return { __component: 'blocks.faq', title: `Questions about Supertext for ${s}`, items };
}

async function addIntegrationFaqs(strapi) {
  const zone = strapi.contentType(INTEGRATION).attributes.blocks.components;
  const items = await strapi.documents(INTEGRATION).findMany({
    locale: 'en',
    status: 'draft',
    populate: { features: true, blocks: { on: Object.fromEntries(zone.map((uid) => [uid, { populate: '*' }])) } },
    limit: 500,
  });
  let changed = 0;
  for (const item of items) {
    if ((item.blocks || []).some((b) => b.__component === 'blocks.faq')) continue;
    const published = await strapi.documents(INTEGRATION).findOne({ documentId: item.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
    const edited = !published || new Date(item.updatedAt) - new Date(published.updatedAt) > 1000;
    const blocks = [...stripIds(mediaToIds(item.blocks || [])), integrationFaq(item)];
    await strapi.documents(INTEGRATION).update({ documentId: item.documentId, locale: 'en', data: { blocks } });
    if (!edited) await strapi.documents(INTEGRATION).publish({ documentId: item.documentId, locale: 'en' });
    changed++;
  }
  strapi.log.info(`[setup] Added questions to ${changed} integrations`);
  return true;
}

/** Reviewed translations (English text → translation) for content added after the first translation. */
const translationsFor = (locale) => {
  try {
    return require(`./seed/translations/${locale}.json`);
  } catch {
    return {};
  }
};

/**
 * Comparisons (October 2026): the /compare page, "Compared with built-in translation" on every
 * integration (English and, where the language version exists, its reviewed translation) and a
 * footer link in every language.
 */
async function addComparisons(strapi) {
  const { comparePage, builtIn, footerCompare } = require('./seed/comparison');
  const LOCALES = ['de', 'fr', 'it'];

  if (!(await strapi.documents(PAGE).findFirst({ locale: 'en', filters: { slug: 'compare' }, fields: ['id'] }))) {
    await strapi.documents(PAGE).create({ locale: 'en', data: comparePage, status: 'published' });
    strapi.log.info('[setup] Created the comparison page');
  }

  const items = await strapi.documents(INTEGRATION).findMany({ locale: 'en', status: 'draft', fields: ['slug', 'builtInTranslation', 'updatedAt'], limit: 500 });
  for (const item of items) {
    const text = item.builtInTranslation || builtIn[item.slug];
    if (!text) continue;
    const published = await strapi.documents(INTEGRATION).findOne({ documentId: item.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
    if (!item.builtInTranslation) {
      const edited = !published || new Date(item.updatedAt) - new Date(published.updatedAt) > 1000;
      await strapi.documents(INTEGRATION).update({ documentId: item.documentId, locale: 'en', data: { builtInTranslation: text } });
      if (!edited) await strapi.documents(INTEGRATION).publish({ documentId: item.documentId, locale: 'en' });
    }
    for (const locale of LOCALES) {
      const translated = translationsFor(locale)[text];
      if (!translated) continue;
      const version = await strapi.documents(INTEGRATION).findOne({ documentId: item.documentId, locale, status: 'draft', fields: ['builtInTranslation', 'updatedAt'] });
      if (!version || version.builtInTranslation) continue;
      const live = await strapi.documents(INTEGRATION).findOne({ documentId: item.documentId, locale, status: 'published', fields: ['updatedAt'] });
      const edited = live && new Date(version.updatedAt) - new Date(live.updatedAt) > 1000;
      await strapi.documents(INTEGRATION).update({ documentId: item.documentId, locale, data: { builtInTranslation: translated } });
      if (live && !edited) await strapi.documents(INTEGRATION).publish({ documentId: item.documentId, locale });
    }
  }

  // Footer: the comparison next to the SDK link, in every language that has its own Global.
  for (const locale of ['en', ...LOCALES]) {
    const label = locale === 'en' ? footerCompare.label : translationsFor(locale)[footerCompare.label];
    if (!label) continue;
    const draft = await strapi.documents(GLOBAL).findFirst({ locale, status: 'draft', populate: { footerColumns: { populate: '*' } } });
    if (!draft) continue;
    const footerColumns = stripIds(draft.footerColumns || []);
    const column = footerColumns.find((c) => (c.links || []).some((l) => /\/(integrations|sdk)$/.test(l.url)));
    if (!column || column.links.some((l) => l.url === footerCompare.url)) continue;
    column.links = [...column.links, { label, url: footerCompare.url }];
    const live = await strapi.documents(GLOBAL).findFirst({ locale, status: 'published', fields: ['updatedAt'] });
    const edited = !live || new Date(draft.updatedAt) - new Date(live.updatedAt) > 1000;
    await strapi.documents(GLOBAL).update({ documentId: draft.documentId, locale, data: { footerColumns } });
    if (!edited) await strapi.documents(GLOBAL).publish({ documentId: draft.documentId, locale });
  }
  return true;
}

/** Support (October 2026): "Support" in the main menu (after SDK) and in the footer, every language. */
async function addSupportLinks(strapi) {
  const LABELS = { en: 'Support', de: 'Support', fr: 'Support', it: 'Supporto' };
  const url = '/en/support';
  for (const [locale, label] of Object.entries(LABELS)) {
    const draft = await strapi.documents(GLOBAL).findFirst({
      locale,
      status: 'draft',
      populate: { navigation: { populate: '*' }, footerColumns: { populate: '*' } },
    });
    if (!draft) continue;
    const navigation = stripIds(draft.navigation || []);
    const footerColumns = stripIds(draft.footerColumns || []);
    let changed = false;
    if (!navigation.some((g) => g.url === url)) {
      const sdk = navigation.findIndex((g) => /\/sdk$/.test(g.url || ''));
      navigation.splice(sdk >= 0 ? sdk + 1 : navigation.length, 0, { label, url });
      changed = true;
    }
    const column = footerColumns.find((c) => (c.links || []).some((l) => /integrations\/api|account\/signin/.test(l.url || ''))) || footerColumns[0];
    if (column && !(column.links || []).some((l) => l.url === url)) {
      column.links = [...(column.links || []), { label, url }];
      changed = true;
    }
    if (!changed) continue;
    const live = await strapi.documents(GLOBAL).findFirst({ locale, status: 'published', fields: ['updatedAt'] });
    const edited = !live || new Date(draft.updatedAt) - new Date(live.updatedAt) > 1000;
    await strapi.documents(GLOBAL).update({ documentId: draft.documentId, locale, data: { navigation, footerColumns } });
    if (!edited) await strapi.documents(GLOBAL).publish({ documentId: draft.documentId, locale });
  }
  return true;
}

/**
 * XLIFF and HTML export (October 2026): the fields behind /integrations/<slug>/files, in English
 * and, where the language version exists, its reviewed translation. Only empty fields are filled.
 */
async function addFileExchange(strapi) {
  const FILES = require('./seed/file-exchange.json');
  const SHARED = ['fileFormats', 'fileReleased', 'fileDocs'];
  const TEXTS = ['fileIntro', 'fileExport', 'fileImport', 'fileKeeps', 'fileLimits'];
  const items = await strapi.documents(INTEGRATION).findMany({ locale: 'en', status: 'draft', fields: ['slug', 'updatedAt', ...SHARED, ...TEXTS], limit: 500 });
  for (const item of items) {
    const f = FILES[item.slug];
    if (!f) continue;
    const data = {};
    for (const key of [...SHARED, ...TEXTS]) if ((item[key] === null || item[key] === undefined || item[key] === '') && f[key] !== undefined) data[key] = f[key];
    const published = await strapi.documents(INTEGRATION).findOne({ documentId: item.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
    if (Object.keys(data).length) {
      const edited = !published || new Date(item.updatedAt) - new Date(published.updatedAt) > 1000;
      await strapi.documents(INTEGRATION).update({ documentId: item.documentId, locale: 'en', data });
      if (!edited) await strapi.documents(INTEGRATION).publish({ documentId: item.documentId, locale: 'en' });
    }
    for (const locale of ['de', 'fr', 'it']) {
      const dict = translationsFor(locale);
      const version = await strapi.documents(INTEGRATION).findOne({ documentId: item.documentId, locale, status: 'draft', fields: ['updatedAt', ...TEXTS] });
      if (!version) continue;
      const local = {};
      for (const key of TEXTS) {
        const english = item[key] || f[key];
        if (!version[key] && english && dict[english]) local[key] = dict[english];
      }
      if (!Object.keys(local).length) continue;
      const live = await strapi.documents(INTEGRATION).findOne({ documentId: item.documentId, locale, status: 'published', fields: ['updatedAt'] });
      const edited = live && new Date(version.updatedAt) - new Date(live.updatedAt) > 1000;
      await strapi.documents(INTEGRATION).update({ documentId: item.documentId, locale, data: local });
      if (live && !edited) await strapi.documents(INTEGRATION).publish({ documentId: item.documentId, locale });
    }
  }
  return true;
}

/**
 * Plugin status and roadmap (November 2026): the systems without a plugin yet (on the roadmap
 * or open for requests), the roadmap page, draft roadmap items and a footer link in every language.
 */
async function addRoadmap(strapi) {
  const seeds = require('./seed/integrations').filter((i) => i.stage === 'roadmap' || i.stage === 'request');
  const { roadmapPage, roadmapItems, footerRoadmap } = require('./seed/roadmap');
  let created = 0;
  for (const seed of seeds) {
    if (await strapi.documents(INTEGRATION).findFirst({ locale: 'en', filters: { slug: seed.slug }, fields: ['id'] })) continue;
    await strapi.documents(INTEGRATION).create({ locale: 'en', data: seed, status: 'published' });
    created++;
  }
  if (created) strapi.log.info(`[setup] Added ${created} systems on the roadmap or open for requests`);

  if (!(await strapi.documents(PAGE).findFirst({ locale: 'en', filters: { slug: 'roadmap' }, fields: ['id'] }))) {
    await strapi.documents(PAGE).create({ locale: 'en', data: roadmapPage, status: 'published' });
    strapi.log.info('[setup] Created the roadmap page');
  }

  const ITEM = 'api::roadmap-item.roadmap-item';
  if ((await strapi.documents(ITEM).count({ locale: 'en' })) === 0) {
    // Drafts: an editor publishes the ones that should be public.
    for (const data of roadmapItems) await strapi.documents(ITEM).create({ locale: 'en', data });
  }

  for (const locale of ['en', 'de', 'fr', 'it']) {
    const label = locale === 'en' ? footerRoadmap.label : translationsFor(locale)[footerRoadmap.label] || footerRoadmap.label;
    const draft = await strapi.documents(GLOBAL).findFirst({ locale, status: 'draft', populate: { footerColumns: { populate: '*' } } });
    if (!draft) continue;
    const footerColumns = stripIds(draft.footerColumns || []);
    const column = footerColumns.find((c) => (c.links || []).some((l) => /\/(integrations|sdk|compare)$/.test(l.url)));
    if (!column || column.links.some((l) => l.url === footerRoadmap.url)) continue;
    column.links = [...column.links, { label, url: footerRoadmap.url }];
    const live = await strapi.documents(GLOBAL).findFirst({ locale, status: 'published', fields: ['updatedAt'] });
    const edited = !live || new Date(draft.updatedAt) - new Date(live.updatedAt) > 1000;
    await strapi.documents(GLOBAL).update({ documentId: draft.documentId, locale, data: { footerColumns } });
    if (!edited) await strapi.documents(GLOBAL).publish({ documentId: draft.documentId, locale });
  }
  return true;
}

/**
 * News and the MCP (November 2026): the first news articles, "News" in the menu and footer of
 * every language, and Claude, ChatGPT and Copilot as one live integration (the Supertext
 * Translation MCP) instead of three systems on the roadmap or open for requests.
 */
async function addNewsAndMcp(strapi) {
  const ARTICLE = 'api::article.article';
  for (const slug of ['claude', 'chatgpt', 'microsoft-copilot']) {
    const doc = await strapi.documents(INTEGRATION).findFirst({ locale: 'en', status: 'draft', filters: { slug }, fields: ['stage'] });
    if (doc && (doc.stage === 'roadmap' || doc.stage === 'request')) {
      await strapi.documents(INTEGRATION).delete({ documentId: doc.documentId, locale: '*' });
      strapi.log.info(`[setup] Removed ${slug}: served by the Supertext Translation MCP`);
    }
  }
  const mcp = require('./seed/integrations').find((i) => i.slug === 'claude-chatgpt-and-copilot');
  if (mcp && !(await strapi.documents(INTEGRATION).findFirst({ locale: 'en', filters: { slug: mcp.slug }, fields: ['id'] }))) {
    const data = {
      ...mcp,
      seo: {
        metaTitle: 'Supertext in Claude, ChatGPT and Copilot (MCP) | Supertext',
        metaDescription: 'The Supertext Translation MCP brings your terminology and expert review into Claude, ChatGPT, Copilot and LangDock. Swiss servers, for Supertext Advanced and Enterprise.',
      },
    };
    await strapi.documents(INTEGRATION).create({ locale: 'en', data, status: 'published' });
    strapi.log.info('[setup] Created the Supertext Translation MCP integration');
  }

  let created = 0;
  for (const data of require('./seed/news')) {
    if (await strapi.documents(ARTICLE).findFirst({ locale: 'en', filters: { slug: data.slug }, fields: ['id'] })) continue;
    await strapi.documents(ARTICLE).create({ locale: 'en', data, status: 'published' });
    created++;
  }
  if (created) strapi.log.info(`[setup] Created ${created} news articles`);

  const LABELS = { en: 'News', de: 'News', fr: 'Actualités', it: 'Novità' };
  const url = '/en/news';
  for (const [locale, label] of Object.entries(LABELS)) {
    const draft = await strapi.documents(GLOBAL).findFirst({
      locale,
      status: 'draft',
      populate: { navigation: { populate: '*' }, footerColumns: { populate: '*' } },
    });
    if (!draft) continue;
    const navigation = stripIds(draft.navigation || []);
    const footerColumns = stripIds(draft.footerColumns || []);
    let changed = false;
    if (!navigation.some((g) => g.url === url)) {
      const support = navigation.findIndex((g) => /\/support$/.test(g.url || ''));
      navigation.splice(support >= 0 ? support + 1 : navigation.length, 0, { label, url });
      changed = true;
    }
    const column = footerColumns.find((c) => (c.links || []).some((l) => /\/(integrations|sdk|compare|roadmap)$/.test(l.url || '')));
    if (column && !(column.links || []).some((l) => l.url === url)) {
      column.links = [...column.links, { label, url }];
      changed = true;
    }
    if (!changed) continue;
    const live = await strapi.documents(GLOBAL).findFirst({ locale, status: 'published', fields: ['updatedAt'] });
    const edited = !live || new Date(draft.updatedAt) - new Date(live.updatedAt) > 1000;
    await strapi.documents(GLOBAL).update({ documentId: draft.documentId, locale, data: { navigation, footerColumns } });
    if (!edited) await strapi.documents(GLOBAL).publish({ documentId: draft.documentId, locale });
  }
  return true;
}

/** Roadmap in the menu (November 2026): last link of the Integrations menu, every language. */
async function addRoadmapMenu(strapi) {
  const LINKS = {
    en: { label: 'Roadmap', description: 'In development, planned next, and what you can request' },
    de: { label: 'Roadmap', description: 'In Entwicklung, als Nächstes geplant und was Sie sich wünschen können' },
    fr: { label: 'Feuille de route', description: 'En développement, prévus ensuite et ce que vous pouvez demander' },
    it: { label: 'Roadmap', description: 'In sviluppo, previsti a seguire e ciò che può richiedere' },
  };
  const url = '/en/roadmap';
  for (const [locale, link] of Object.entries(LINKS)) {
    const draft = await strapi.documents(GLOBAL).findFirst({ locale, status: 'draft', populate: { navigation: { populate: '*' } } });
    if (!draft) continue;
    const navigation = stripIds(draft.navigation || []);
    const group = navigation.find((g) => /\/integrations$/.test(g.url || '') && Array.isArray(g.links));
    if (!group || group.links.some((l) => l.url === url)) continue;
    group.links = [...group.links, { ...link, url }];
    const live = await strapi.documents(GLOBAL).findFirst({ locale, status: 'published', fields: ['updatedAt'] });
    const edited = !live || new Date(draft.updatedAt) - new Date(live.updatedAt) > 1000;
    await strapi.documents(GLOBAL).update({ documentId: draft.documentId, locale, data: { navigation } });
    if (!edited) await strapi.documents(GLOBAL).publish({ documentId: draft.documentId, locale });
  }
  return true;
}

/**
 * Pages for systems without a plugin yet (November 2026): "How to translate it today", where still
 * empty. The language versions are queued for the background translation (Supertext), which then
 * re-applies the reviewed wording of the other texts; versions an editor is working on are left alone.
 */
async function addPlannedToday(strapi) {
  const today = require('./seed/planned-today.json');
  const store = strapi.store({ type: 'plugin', name: 'site-setup' });
  const state = (await store.get({ key: 'autoTranslations' })) || {};
  const edited = (draft, live) => !live || new Date(draft.updatedAt) - new Date(live.updatedAt) > 1000;
  const docs = strapi.documents(INTEGRATION);
  for (const [slug, translateToday] of Object.entries(today)) {
    const doc = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug }, fields: ['translateToday', 'updatedAt'] });
    if (!doc || doc.translateToday) continue;
    const live = await docs.findFirst({ locale: 'en', status: 'published', filters: { slug }, fields: ['updatedAt'] });
    const wasEdited = edited(doc, live);
    await docs.update({ documentId: doc.documentId, locale: 'en', data: { translateToday } });
    if (wasEdited) continue;
    await docs.publish({ documentId: doc.documentId, locale: 'en' });
    for (const locale of ['de', 'fr', 'it']) {
      const target = await docs.findOne({ documentId: doc.documentId, locale, status: 'draft', fields: ['updatedAt'] });
      const published = await docs.findOne({ documentId: doc.documentId, locale, status: 'published', fields: ['updatedAt'] });
      if (target && published && edited(target, published)) continue;
      state[`${INTEGRATION}:${doc.documentId}:${locale}`] = 'started';
    }
  }
  await store.set({ key: 'autoTranslations', value: state });
  return true;
}

/**
 * German content (November 2026): the Swiss German page (English and German written separately),
 * German-first guides, two comparison drafts, German titles and descriptions for the main systems.
 */
async function addGermanContent(strapi) {
  const ARTICLE = 'api::article.article';
  const { swissGermanEn, swissGermanDe, footerSwiss, germanArticles, germanDrafts, germanSeo } = require('./seed/german');
  const edited = (draft, live) => !live || new Date(draft.updatedAt) - new Date(live.updatedAt) > 1000;

  // The page: English first, then the German version (published, so the background translation
  // leaves it alone and only French and Italian are machine-translated).
  let page = await strapi.documents(PAGE).findFirst({ locale: 'en', filters: { slug: swissGermanEn.slug }, fields: ['id'] });
  if (!page) page = await strapi.documents(PAGE).create({ locale: 'en', data: swissGermanEn, status: 'published' });
  const de = await strapi.documents(PAGE).findOne({ documentId: page.documentId, locale: 'de', fields: ['id'] });
  if (!de) {
    await strapi.documents(PAGE).update({ documentId: page.documentId, locale: 'de', data: swissGermanDe });
    await strapi.documents(PAGE).publish({ documentId: page.documentId, locale: 'de' });
  }

  // Footer: next to the comparison link.
  for (const locale of ['en', 'de', 'fr', 'it']) {
    const draft = await strapi.documents(GLOBAL).findFirst({ locale, status: 'draft', populate: { footerColumns: { populate: '*' } } });
    if (!draft) continue;
    const footerColumns = stripIds(draft.footerColumns || []);
    const column = footerColumns.find((c) => (c.links || []).some((l) => /\/compare$/.test(l.url)));
    if (!column || column.links.some((l) => l.url === footerSwiss.url)) continue;
    const at = column.links.findIndex((l) => /\/compare$/.test(l.url)) + 1;
    column.links.splice(at, 0, { label: footerSwiss.label[locale], url: footerSwiss.url });
    const live = await strapi.documents(GLOBAL).findFirst({ locale, status: 'published', fields: ['updatedAt'] });
    await strapi.documents(GLOBAL).update({ documentId: draft.documentId, locale, data: { footerColumns } });
    if (!edited(draft, live)) await strapi.documents(GLOBAL).publish({ documentId: draft.documentId, locale });
  }

  // German-only articles: the guides published (each appears on its date), the comparisons as drafts.
  for (const [list, status] of [[germanArticles, 'published'], [germanDrafts, 'draft']]) {
    for (const data of list) {
      if (await strapi.documents(ARTICLE).findFirst({ locale: 'de', filters: { slug: data.slug }, fields: ['id'] })) continue;
      await strapi.documents(ARTICLE).create({ locale: 'de', data, ...(status === 'published' ? { status } : {}) });
    }
  }

  // German titles and descriptions, where the German version has none of its own yet.
  for (const [slug, [metaTitle, metaDescription]] of Object.entries(germanSeo)) {
    const draft = await strapi.documents(INTEGRATION).findFirst({ locale: 'de', status: 'draft', filters: { slug }, populate: { seo: { populate: '*' } } });
    if (!draft || draft.seo?.metaTitle) continue;
    const live = await strapi.documents(INTEGRATION).findFirst({ locale: 'de', status: 'published', filters: { slug }, fields: ['updatedAt'] });
    const seo = { ...mediaToIds(stripIds(draft.seo || {})), metaTitle, metaDescription };
    await strapi.documents(INTEGRATION).update({ documentId: draft.documentId, locale: 'de', data: { seo } });
    if (!edited(draft, live)) await strapi.documents(INTEGRATION).publish({ documentId: draft.documentId, locale: 'de' });
  }
  return true;
}

/** The statistics page (November 2026), linked in the footer next to the roadmap. */
async function addStatisticsPage(strapi) {
  const { statisticsPage, footerStatistics } = require('./seed/statistics');
  if (!(await strapi.documents(PAGE).findFirst({ locale: 'en', filters: { slug: statisticsPage.slug }, fields: ['id'] }))) {
    await strapi.documents(PAGE).create({ locale: 'en', data: statisticsPage, status: 'published' });
  }
  for (const locale of ['en', 'de', 'fr', 'it']) {
    const draft = await strapi.documents(GLOBAL).findFirst({ locale, status: 'draft', populate: { footerColumns: { populate: '*' } } });
    if (!draft) continue;
    const footerColumns = stripIds(draft.footerColumns || []);
    const column = footerColumns.find((c) => (c.links || []).some((l) => /\/roadmap$/.test(l.url)));
    if (!column || column.links.some((l) => l.url === footerStatistics.url)) continue;
    const at = column.links.findIndex((l) => /\/roadmap$/.test(l.url)) + 1;
    column.links.splice(at, 0, { label: footerStatistics.label[locale], url: footerStatistics.url });
    const live = await strapi.documents(GLOBAL).findFirst({ locale, status: 'published', fields: ['updatedAt'] });
    const edited = !live || new Date(draft.updatedAt) - new Date(live.updatedAt) > 1000;
    await strapi.documents(GLOBAL).update({ documentId: draft.documentId, locale, data: { footerColumns } });
    if (!edited) await strapi.documents(GLOBAL).publish({ documentId: draft.documentId, locale });
  }
  return true;
}

/**
 * Fields that are the same in every language (not localized) can drift when they were changed in one
 * language's rows only (the repository renames of November 2026 left the old names in de, fr and it).
 * Copies them from the English rows to the other languages, drafts to drafts and published to published.
 */
async function syncSharedIntegrationFields(strapi) {
  const attributes = strapi.contentType(INTEGRATION).attributes;
  const shared = Object.entries(attributes)
    .filter(([, a]) => a.pluginOptions?.i18n?.localized === false && !['relation', 'media', 'component', 'dynamiczone'].includes(a.type))
    .map(([name]) => name);
  const query = strapi.db.query(INTEGRATION);
  const english = await query.findMany({ where: { locale: 'en' }, select: ['documentId', 'publishedAt', ...shared] });
  let fixed = 0;
  for (const row of english) {
    const data = Object.fromEntries(shared.map((name) => [name, row[name]]));
    const others = await query.findMany({
      where: { documentId: row.documentId, locale: { $ne: 'en' }, publishedAt: row.publishedAt ? { $notNull: true } : { $null: true } },
      select: ['id', ...shared],
    });
    for (const other of others) {
      if (shared.every((name) => JSON.stringify(other[name] ?? null) === JSON.stringify(data[name] ?? null))) continue;
      await query.update({ where: { id: other.id }, data });
      fixed++;
    }
  }
  if (fixed) strapi.log.info(`[setup] Copied the shared integration fields (${shared.join(', ')}) to ${fixed} language versions`);
  return true;
}

/** Statistics page: count test and development installations too, for now (November 2026). */
async function statisticsIncludeLocal(strapi) {
  const answers = {
    en: 'For now, yes: until enough live sites report, the installation figures include test and development installations (localhost, .test and similar). A note on the page says so.',
    de: 'Vorerst ja: Bis genug Live-Websites melden, zählen Test- und Entwicklungsinstallationen (localhost, .test und ähnliche) mit. Ein Hinweis auf der Seite sagt das.',
    fr: 'Pour l’instant, oui : tant que trop peu de sites en production envoient leurs données, les installations de test et de développement (localhost, .test, etc.) sont comptées. Une note sur la page le signale.',
    it: 'Per ora sì: finché i siti in produzione sono pochi, contiamo anche le installazioni di test e di sviluppo (localhost, .test e simili). Una nota sulla pagina lo indica.',
  };
  for (const locale of ['en', 'de', 'fr', 'it']) {
    const draft = await strapi.documents(PAGE).findFirst({ locale, status: 'draft', filters: { slug: 'statistics' }, populate: { seo: { populate: '*' }, blocks: { on: { 'blocks.faq': { populate: '*' }, 'blocks.hero': { populate: '*' }, 'blocks.cta-band': { populate: '*' }, 'blocks.statistics': true } } } });
    if (!draft) continue;
    const blocks = stripIds(draft.blocks || []).map((b) => {
      if (b.__component === 'blocks.statistics') return { ...b, includeLocal: true };
      if (b.__component === 'blocks.faq' && b.items?.length >= 4) return { ...b, items: b.items.map((item, i) => (i === 3 ? { ...item, answer: answers[locale] } : item)) };
      return b;
    });
    await strapi.documents(PAGE).update({ documentId: draft.documentId, locale, data: { blocks: mediaToIds(blocks) } });
    await strapi.documents(PAGE).publish({ documentId: draft.documentId, locale });
  }
  return true;
}

/** Step-by-step guides (November 2026): four news articles, scheduled one a week by their date. */
async function addGuides(strapi) {
  const ARTICLE = 'api::article.article';
  for (const data of require('./seed/guides')) {
    if (await strapi.documents(ARTICLE).findFirst({ locale: 'en', filters: { slug: data.slug }, fields: ['id'] })) continue;
    await strapi.documents(ARTICLE).create({ locale: 'en', data, status: 'published' });
  }
  return true;
}

/** Pages for systems without a plugin yet (November 2026): their "About" text, where still empty. */
async function addPlannedAbout(strapi) {
  const about = require('./seed/planned-about.json');
  for (const [slug, aboutSystem] of Object.entries(about)) {
    const doc = await strapi.documents(INTEGRATION).findFirst({ locale: 'en', status: 'draft', filters: { slug }, fields: ['aboutSystem', 'updatedAt'] });
    if (!doc || doc.aboutSystem) continue;
    const live = await strapi.documents(INTEGRATION).findFirst({ locale: 'en', status: 'published', filters: { slug }, fields: ['updatedAt'] });
    const edited = !live || new Date(doc.updatedAt) - new Date(live.updatedAt) > 1000;
    await strapi.documents(INTEGRATION).update({ documentId: doc.documentId, locale: 'en', data: { aboutSystem } });
    if (edited) continue;
    await strapi.documents(INTEGRATION).publish({ documentId: doc.documentId, locale: 'en' });
    // Existing language versions get the reviewed wording of the new text (unless an editor is on them).
    const { applyReviewed, dictionary } = require('./translate-site');
    for (const locale of ['de', 'fr', 'it']) {
      const target = await strapi.documents(INTEGRATION).findOne({ documentId: doc.documentId, locale, status: 'draft', fields: ['updatedAt'] });
      const published = await strapi.documents(INTEGRATION).findOne({ documentId: doc.documentId, locale, status: 'published', fields: ['updatedAt'] });
      if (!target || (published && new Date(target.updatedAt) - new Date(published.updatedAt) > 1000)) continue;
      await applyReviewed(strapi, INTEGRATION, doc.documentId, locale, dictionary(locale));
    }
  }
  return true;
}

/** The WordPress repo was renamed (November 2026): its integration and the WordPress guide link to the new name. */
async function renameWordPressRepo(strapi) {
  const OLD = ['https://github.com/Supertext/supertext-wordpress-polylang', 'https://github.com/supertext/wordpress-polylang'];
  const NEW = 'https://github.com/Supertext/Wordpress-Polylang-Supertext-Translation';
  const ARTICLE = 'api::article.article';
  const swap = (text) => OLD.reduce((t, old) => t.split(old).join(NEW), text || '');
  // repo and url aren't localized: the English version carries them for all languages.
  for (const status of ['draft', 'published']) {
    const item = await strapi.documents(INTEGRATION).findFirst({ locale: 'en', status, filters: { slug: 'wordpress' }, fields: ['repo', 'url'] });
    if (!item || (item.repo === 'Supertext/Wordpress-Polylang-Supertext-Translation' && item.url === NEW)) continue;
    await strapi.db.query(INTEGRATION).update({ where: { id: item.id }, data: { repo: 'Supertext/Wordpress-Polylang-Supertext-Translation', url: NEW } });
  }
  // Article bodies (every language, draft and published rows), only the link changes.
  const rows = await strapi.db.query(ARTICLE).findMany({ select: ['id', 'body'], limit: 1000 });
  let changed = 0;
  for (const row of rows) {
    const body = swap(row.body);
    if (body === (row.body || '')) continue;
    await strapi.db.query(ARTICLE).update({ where: { id: row.id }, data: { body } });
    changed++;
  }
  strapi.log.info(`[setup] WordPress repo renamed: ${changed} article versions updated`);
  return true;
}

/** The WPML plugin (November 2026, in development): its own integration right after WordPress (Polylang). */
async function addWpml(strapi) {
  const seed = require('./seed/integrations').find((i) => i.slug === 'wordpress-wpml');
  const existing = await strapi.documents(INTEGRATION).findFirst({ locale: 'en', status: 'draft', filters: { slug: 'wordpress-wpml' }, fields: ['id'] });
  if (existing || !seed) return true;
  const wordpress = await strapi.documents(INTEGRATION).findFirst({ locale: 'en', filters: { slug: 'wordpress' }, fields: ['order'] });
  const order = wordpress?.order ? wordpress.order + 5 : seed.order;
  await strapi.documents(INTEGRATION).create({ locale: 'en', data: { ...seed, order, blocks: [integrationFaq(seed)] }, status: 'published' });
  strapi.log.info('[setup] Created the WordPress (WPML) integration');
  return true;
}

/** Hidden search words per integration (all languages in one field): filled where empty, in every row. */
async function addSearchTerms(strapi) {
  const TERMS = require('./seed/search-terms.json');
  const rows = await strapi.db.query(INTEGRATION).findMany({ select: ['id', 'slug', 'searchTerms'], limit: 2000 });
  let changed = 0;
  for (const row of rows) {
    if (row.searchTerms || !TERMS[row.slug]) continue;
    await strapi.db.query(INTEGRATION).update({ where: { id: row.id }, data: { searchTerms: TERMS[row.slug] } });
    changed++;
  }
  strapi.log.info(`[setup] Search words added to ${changed} integration versions`);
  return true;
}

/** WPML 1.0.0 is released (11 November 2026) and its repo dropped "-Public": live, files released, new links. */
async function releaseWpml(strapi) {
  const REPO = 'Supertext/Wordpress-WPML-Supertext-Translation';
  // stage, repo, url and fileReleased aren't localized: every language row gets them.
  const rows = await strapi.db.query(INTEGRATION).findMany({ where: { slug: 'wordpress-wpml' }, select: ['id'], limit: 100 });
  for (const row of rows) {
    await strapi.db.query(INTEGRATION).update({ where: { id: row.id }, data: { stage: 'live', repo: REPO, url: `https://github.com/${REPO}`, fileReleased: true } });
  }
  strapi.log.info(`[setup] WordPress (WPML) is live (${rows.length} versions)`);
  try {
    await strapi.service('api::github-release.github-release').syncAll();
  } catch (error) {
    strapi.log.warn(`[setup] Release sync after the WPML release failed: ${error.message}`);
  }
  return true;
}

/**
 * Microsoft 365 isn't a plan any more (November 2026): the Word, Outlook and PowerPoint add-ins on
 * Microsoft Marketplace make it a live integration. Same page (slug microsoft-365), new texts in English;
 * German, French and Italian are queued for the background translation.
 */
async function liveMicrosoft365(strapi) {
  const seed = require('./seed/integrations').find((i) => i.slug === 'microsoft-365');
  const docs = strapi.documents(INTEGRATION);
  const doc = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug: 'microsoft-365' }, fields: ['id', 'order'] });
  if (!seed) return true;
  if (!doc) {
    await docs.create({ locale: 'en', data: { ...seed, blocks: [integrationFaq(seed)] }, status: 'published' });
    return true;
  }
  const { order, ...data } = seed;
  await docs.update({
    documentId: doc.documentId,
    locale: 'en',
    data: { ...data, translateToday: null, blocks: [integrationFaq(seed)] },
  });
  await docs.publish({ documentId: doc.documentId, locale: 'en' });
  // stage, url, repo and searchTerms aren't localized: every language row gets them now.
  const rows = await strapi.db.query(INTEGRATION).findMany({ where: { slug: 'microsoft-365' }, select: ['id'], limit: 100 });
  for (const row of rows) {
    await strapi.db.query(INTEGRATION).update({ where: { id: row.id }, data: { stage: 'live', repo: null, url: seed.url, searchTerms: seed.searchTerms } });
  }
  const store = strapi.store({ type: 'plugin', name: 'site-setup' });
  const state = (await store.get({ key: 'autoTranslations' })) || {};
  for (const locale of ['de', 'fr', 'it']) state[`${INTEGRATION}:${doc.documentId}:${locale}`] = 'started';
  await store.set({ key: 'autoTranslations', value: state });
  // The roadmap article listed Microsoft 365 among the open requests (same words in every language).
  const ARTICLE = 'api::article.article';
  const articles = await strapi.db.query(ARTICLE).findMany({ where: { body: { $contains: 'Notion, Microsoft 365, SharePoint' } }, select: ['id', 'body'], limit: 100 });
  for (const a of articles) {
    await strapi.db.query(ARTICLE).update({ where: { id: a.id }, data: { body: a.body.replace('Notion, Microsoft 365, SharePoint', 'Notion, SharePoint') } });
  }
  strapi.log.info(`[setup] Microsoft 365 is a live integration (Word, Outlook, PowerPoint); ${articles.length} article versions updated`);
  return true;
}

/**
 * WordPress (Polylang) moves from /integrations/wordpress to /integrations/wordpress-polylang (November
 * 2026), next to wordpress-wpml (no redirect from the old address); links in articles, pages and
 * integration texts are rewritten in every language.
 */
async function renameWordPressSlug(strapi) {
  const rows = await strapi.db.query(INTEGRATION).findMany({ where: { slug: 'wordpress' }, select: ['id'], limit: 100 });
  for (const row of rows) await strapi.db.query(INTEGRATION).update({ where: { id: row.id }, data: { slug: 'wordpress-polylang' } });
  const LINK = /(\/(?:en|de|fr|it)\/integrations\/wordpress)(?![-\w])/g;
  const rewrite = (value) => (typeof value === 'string' ? value.replace(LINK, '$1-polylang') : value);
  const targets = [
    ['api::article.article', ['body', 'excerpt']],
    [INTEGRATION, ['description', 'translateToday', 'aboutSystem']],
  ];
  let changed = 0;
  for (const [uid, fields] of targets) {
    const items = await strapi.db.query(uid).findMany({ select: ['id', ...fields], limit: 5000 });
    for (const item of items) {
      const data = {};
      for (const f of fields) {
        const next = rewrite(item[f]);
        if (next !== item[f]) data[f] = next;
      }
      if (Object.keys(data).length) {
        await strapi.db.query(uid).update({ where: { id: item.id }, data });
        changed++;
      }
    }
  }
  // Texts in blocks (rich text, questions, cards …) are components: every text field of every component.
  for (const [uid, component] of Object.entries(strapi.components)) {
    const fields = Object.entries(component.attributes)
      .filter(([, a]) => ['string', 'text', 'richtext'].includes(a.type))
      .map(([name]) => name);
    if (!fields.length) continue;
    const items = await strapi.db.query(uid).findMany({ select: ['id', ...fields], limit: 10000 });
    for (const item of items) {
      const data = {};
      for (const f of fields) {
        if (typeof item[f] === 'string' && item[f].includes('/integrations/wordpress')) {
          const next = rewrite(item[f]);
          if (next !== item[f]) data[f] = next;
        }
      }
      if (Object.keys(data).length) {
        await strapi.db.query(uid).update({ where: { id: item.id }, data });
        changed++;
      }
    }
  }
  strapi.log.info(`[setup] WordPress (Polylang) is now wordpress-polylang (${rows.length} versions, ${changed} texts with links updated)`);
  return true;
}

/** Microsoft 365's questions said an API key was needed; the add-ins only need a Supertext login. */
async function microsoft365NoApiKey(strapi) {
  const seed = require('./seed/integrations').find((i) => i.slug === 'microsoft-365');
  const docs = strapi.documents(INTEGRATION);
  const doc = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug: 'microsoft-365' }, fields: ['id'] });
  if (!doc || !seed) return true;
  await docs.update({ documentId: doc.documentId, locale: 'en', data: { blocks: [integrationFaq(seed)] } });
  await docs.publish({ documentId: doc.documentId, locale: 'en' });
  const store = strapi.store({ type: 'plugin', name: 'site-setup' });
  const state = (await store.get({ key: 'autoTranslations' })) || {};
  for (const locale of ['de', 'fr', 'it']) state[`${INTEGRATION}:${doc.documentId}:${locale}`] = 'started';
  await store.set({ key: 'autoTranslations', value: state });
  strapi.log.info('[setup] Microsoft 365 questions: no API key needed');
  return true;
}

/** Microsoft 365's questions without the repeats, and "free" answered for an integration in a subscription. */
const microsoft365Questions = (strapi) => microsoft365NoApiKey(strapi);

/**
 * The generated questions repeated the page (November 2026): "What do I need to use Supertext with X?" (the
 * facts box and Getting started) and "What does Supertext translate in X?" (What Supertext does). Removed
 * from every integration in every language; the other questions stay. Languages other than English are
 * matched by position, and only where their questions line up with the English ones.
 */
async function removeRepeatedQuestions(strapi) {
  const zone = strapi.contentType(INTEGRATION).attributes.blocks.components;
  const populate = { blocks: { on: Object.fromEntries(zone.map((uid) => [uid, { populate: '*' }])) } };
  const docs = strapi.documents(INTEGRATION);
  const REPEATED = [/^What do I need to use Supertext with /, /^What does Supertext translate in /];
  const english = await docs.findMany({ locale: 'en', status: 'draft', populate, limit: 500 });
  let changed = 0;
  for (const en of english) {
    if (IN_SUBSCRIPTION.has(en.slug)) continue; // rebuilt by microsoft365Questions
    const faqIndex = (en.blocks || []).findIndex((b) => b.__component === 'blocks.faq' && /^Questions about Supertext for /.test(b.title || ''));
    if (faqIndex < 0) continue;
    const enItems = en.blocks[faqIndex].items || [];
    // nosemgrep: regex_dos -- fixed patterns on short FAQ questions from the seed
    const drop = enItems.map((item, i) => (REPEATED.some((r) => r.test(item.question || '')) ? i : -1)).filter((i) => i >= 0);
    if (!drop.length) continue;
    for (const locale of ['en', 'de', 'fr', 'it']) {
      const draft = locale === 'en' ? en : await docs.findOne({ documentId: en.documentId, locale, status: 'draft', populate });
      if (!draft) continue;
      const faq = (draft.blocks || [])[faqIndex];
      if (!faq || faq.__component !== 'blocks.faq' || (faq.items || []).length !== enItems.length) {
        strapi.log.warn(`[setup] ${en.slug} (${locale}): questions don't line up with English, left as they are`);
        continue;
      }
      const published = await docs.findOne({ documentId: en.documentId, locale, status: 'published', fields: ['updatedAt'] });
      const edited = !published || new Date(draft.updatedAt) - new Date(published.updatedAt) > 1000;
      const blocks = stripIds(mediaToIds(draft.blocks)).map((b, i) => (i === faqIndex ? { ...b, items: b.items.filter((_, j) => !drop.includes(j)) } : b));
      await docs.update({ documentId: en.documentId, locale, data: { blocks } });
      if (!edited) await docs.publish({ documentId: en.documentId, locale });
      changed++;
    }
  }
  strapi.log.info(`[setup] Removed the repeated questions from ${changed} integration versions`);
  return true;
}

/**
 * "Which languages are supported?" links to Supertext's list of languages (November 2026), in every
 * integration and every language. The question is found by its answer, which names de-CH in every language.
 */
async function linkLanguageList(strapi) {
  const zone = strapi.contentType(INTEGRATION).attributes.blocks.components;
  const populate = { blocks: { on: Object.fromEntries(zone.map((uid) => [uid, { populate: '*' }])) } };
  const docs = strapi.documents(INTEGRATION);
  let changed = 0;
  for (const locale of ['en', 'de', 'fr', 'it']) {
    const drafts = await docs.findMany({ locale, status: 'draft', populate, limit: 500 });
    for (const draft of drafts) {
      let touched = false;
      const blocks = stripIds(mediaToIds(draft.blocks || [])).map((b) => {
        if (b.__component !== 'blocks.faq') return b;
        return {
          ...b,
          items: (b.items || []).map((item) => {
            if (!/de-CH/.test(item.answer || '') || /supertext\.com\/(en|de-CH|fr|it)\/(faq|foire|domande)/.test(item.answer)) return item;
            touched = true;
            return { ...item, answer: `${item.answer.trim()} ${LANGUAGE_LIST[locale]}` };
          }),
        };
      });
      if (!touched) continue;
      const published = await docs.findOne({ documentId: draft.documentId, locale, status: 'published', fields: ['updatedAt'] });
      const edited = !published || new Date(draft.updatedAt) - new Date(published.updatedAt) > 1000;
      await docs.update({ documentId: draft.documentId, locale, data: { blocks } });
      if (!edited) await docs.publish({ documentId: draft.documentId, locale });
      changed++;
    }
  }
  strapi.log.info(`[setup] Linked the language list in ${changed} integration versions`);
  return true;
}

/**
 * The sixth SDK (November 2026): Kotlin next to TypeScript, PHP, Python, .NET and Java on the SDK
 * page (a card, the title and texts), the start page's SDK section, the announcement and the menu,
 * in every language. Only the language list changes; editors' other wording stays.
 */
async function addKotlinSdk(strapi) {
  const { populateAll } = require('./translate-site');
  const RULES = {
    en: [[/\.NET and Java\b/g, '.NET, Java and Kotlin'], [/\.NET, Java$/, '.NET, Java, Kotlin'], ['Five languages, one API', 'Six languages, one API']],
    de: [[/\.NET und Java\b/g, '.NET, Java und Kotlin'], [/\.NET, Java$/, '.NET, Java, Kotlin'], ['Fünf Sprachen, eine API', 'Sechs Sprachen, eine API']],
    fr: [[/\.NET et Java\b/g, '.NET, Java et Kotlin'], [/\.NET, Java$/, '.NET, Java, Kotlin'], ['Cinq langages, une seule API', 'Six langages, une seule API']],
    it: [[/\.NET e Java\b/g, '.NET, Java e Kotlin'], [/\.NET, Java$/, '.NET, Java, Kotlin'], ['Cinque linguaggi, un’unica API', 'Sei linguaggi, un’unica API']],
  };
  const card = sdkPage.blocks.find((b) => b.__component === 'blocks.feature-cards').cards.find((c) => c.title === 'Kotlin');
  const swap = (value, rules) =>
    typeof value === 'string'
      ? rules.reduce((t, [a, b]) => t.replace(a, b), value)
      : Array.isArray(value)
        ? value.map((v) => swap(v, rules))
        : value && typeof value === 'object'
          ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, swap(v, rules)]))
          : value;
  const targets = [
    [PAGE, { slug: 'sdk' }],
    [PAGE, { slug: 'home' }],
    [GLOBAL, null],
  ];
  let changed = 0;
  for (const [uid, filters] of targets) {
    const attributes = strapi.contentType(uid).attributes;
    const populate = populateAll(strapi, attributes);
    const fields = Object.keys(attributes).filter((name) => ['component', 'dynamiczone'].includes(attributes[name].type) || ['string', 'text', 'richtext'].includes(attributes[name].type));
    for (const locale of Object.keys(RULES)) {
      const docs = strapi.documents(uid);
      const draft = await docs.findFirst({ locale, status: 'draft', ...(filters && { filters }), populate });
      if (!draft) continue;
      const data = {};
      for (const name of fields) {
        if (draft[name] === undefined || draft[name] === null || name === 'slug') continue;
        const before = stripIds(mediaToIds(draft[name]));
        let after = swap(before, RULES[locale]);
        if (name === 'blocks' && Array.isArray(after)) {
          after = after.map((b) => {
            const cards = b.__component === 'blocks.feature-cards' ? b.cards || [] : null;
            if (!cards || !cards.some((c) => /\/sdk\/java$/.test(c.link?.url || '')) || cards.some((c) => /\/sdk\/kotlin$/.test(c.link?.url || ''))) return b;
            const dict = locale === 'en' ? {} : require(`./seed/translations/${locale}.json`);
            const java = cards.find((c) => /\/sdk\/java$/.test(c.link.url));
            return { ...b, cards: [...cards, { ...card, text: dict[card.text] ?? card.text, link: { ...card.link, label: java.link?.label || card.link.label } }] };
          });
        }
        if (JSON.stringify(after) !== JSON.stringify(before)) data[name] = after;
      }
      if (!Object.keys(data).length) continue;
      const live = await docs.findOne({ documentId: draft.documentId, locale, status: 'published', fields: ['updatedAt'] });
      const edited = !live || new Date(draft.updatedAt) - new Date(live.updatedAt) > 1000;
      await docs.update({ documentId: draft.documentId, locale, data });
      if (!edited) await docs.publish({ documentId: draft.documentId, locale });
      changed++;
    }
  }
  strapi.log.info(`[setup] Kotlin SDK added to ${changed} page and site versions`);
  return true;
}

/**
 * WPML 1.1.0 (13 November 2026) translates ACF blocks: a feature line, a mention in the description and
 * search words; German, French and Italian are queued for the background translation.
 */
async function wpmlAcf(strapi) {
  const seed = require('./seed/integrations').find((i) => i.slug === 'wordpress-wpml');
  const docs = strapi.documents(INTEGRATION);
  const doc = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug: 'wordpress-wpml' }, populate: ['features'] });
  if (!doc || !seed) return true;
  const ACF = 'Translates ACF blocks, repeaters and groups included, following ACF Multilingual\'s field settings';
  const features = stripIds(doc.features || []);
  if (!features.some((f) => /ACF/.test(f.text || ''))) {
    const at = features.findIndex((f) => /custom field settings/.test(f.text || ''));
    features.splice(at >= 0 ? at : features.length, 0, { text: ACF, included: true });
  }
  const description = (doc.description || '').replace('the content block by block, the excerpt,', 'the content block by block (ACF blocks included), the excerpt,');
  const live = await docs.findOne({ documentId: doc.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
  const edited = !live || new Date(doc.updatedAt) - new Date(live.updatedAt) > 1000;
  await docs.update({ documentId: doc.documentId, locale: 'en', data: { features, description } });
  if (edited) return true;
  await docs.publish({ documentId: doc.documentId, locale: 'en' });
  // searchTerms isn't localized: every language row gets it.
  const rows = await strapi.db.query(INTEGRATION).findMany({ where: { slug: 'wordpress-wpml' }, select: ['id'], limit: 100 });
  for (const row of rows) await strapi.db.query(INTEGRATION).update({ where: { id: row.id }, data: { searchTerms: seed.searchTerms } });
  const store = strapi.store({ type: 'plugin', name: 'site-setup' });
  const state = (await store.get({ key: 'autoTranslations' })) || {};
  for (const locale of ['de', 'fr', 'it']) state[`${INTEGRATION}:${doc.documentId}:${locale}`] = 'started';
  await store.set({ key: 'autoTranslations', value: state });
  strapi.log.info('[setup] WPML: ACF blocks added');
  return true;
}

/** The extra questions (EXTRA_QUESTIONS) added to an integration's FAQ, after the ones it has; already asked ones are skipped. */
async function addExtraQuestions(strapi, slug) {
  const zone = strapi.contentType(INTEGRATION).attributes.blocks.components;
  const populate = { blocks: { on: Object.fromEntries(zone.map((uid) => [uid, { populate: '*' }])) } };
  const docs = strapi.documents(INTEGRATION);
  const doc = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug }, populate });
  if (!doc) return true;
  const blocks = stripIds(mediaToIds(doc.blocks || []));
  const faq = blocks.find((b) => b.__component === 'blocks.faq' && /^Questions about Supertext for /.test(b.title || ''));
  if (!faq) return true;
  const asked = new Set((faq.items || []).map((i) => i.question));
  const added = (EXTRA_QUESTIONS[slug] || []).filter((q) => !asked.has(q.question));
  if (!added.length) return true;
  // In the order of EXTRA_QUESTIONS: a new question goes before the next one already on the page.
  const items = [...(faq.items || [])];
  const extra = EXTRA_QUESTIONS[slug] || [];
  for (const question of added) {
    const later = extra.slice(extra.indexOf(question) + 1).map((q) => q.question);
    const at = items.findIndex((item) => later.includes(item.question));
    // Otherwise last, but before the link to the integrations FAQ.
    const link = items.findIndex((item) => item.question === faqLinkQuestion.question);
    if (at !== -1) items.splice(at, 0, question);
    else if (link !== -1) items.splice(link, 0, question);
    else items.push(question);
  }
  faq.items = items;
  const live = await docs.findOne({ documentId: doc.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
  const edited = !live || new Date(doc.updatedAt) - new Date(live.updatedAt) > 1000;
  await docs.update({ documentId: doc.documentId, locale: 'en', data: { blocks } });
  if (edited) return true;
  await docs.publish({ documentId: doc.documentId, locale: 'en' });
  const store = strapi.store({ type: 'plugin', name: 'site-setup' });
  const state = (await store.get({ key: 'autoTranslations' })) || {};
  for (const locale of ['de', 'fr', 'it']) state[`${INTEGRATION}:${doc.documentId}:${locale}`] = 'started';
  await store.set({ key: 'autoTranslations', value: state });
  strapi.log.info(`[setup] ${slug}: ${added.length} questions added`);
  return true;
}

/**
 * Replaces extra questions that changed (EXTRA_QUESTIONS) where the integration still has the old
 * wording: `changes` lists the old question and answer and the new question. An editor's own
 * wording stays.
 */
async function updateExtraQuestions(strapi, slug, changes) {
  const zone = strapi.contentType(INTEGRATION).attributes.blocks.components;
  const populate = { blocks: { on: Object.fromEntries(zone.map((uid) => [uid, { populate: '*' }])) } };
  const docs = strapi.documents(INTEGRATION);
  const doc = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug }, populate });
  if (!doc) return true;
  const blocks = stripIds(mediaToIds(doc.blocks || []));
  const faq = blocks.find((b) => b.__component === 'blocks.faq' && /^Questions about Supertext for /.test(b.title || ''));
  if (!faq) return true;
  let count = 0;
  faq.items = (faq.items || []).map((item) => {
    const change = changes.find((c) => c.question === item.question && c.answer === item.answer);
    const now = change && (EXTRA_QUESTIONS[slug] || []).find((q) => q.question === change.to);
    if (!now) return item;
    count++;
    return { ...item, question: now.question, answer: now.answer };
  });
  if (!count) return true;
  const live = await docs.findOne({ documentId: doc.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
  const edited = !live || new Date(doc.updatedAt) - new Date(live.updatedAt) > 1000;
  await docs.update({ documentId: doc.documentId, locale: 'en', data: { blocks } });
  if (edited) return true;
  await docs.publish({ documentId: doc.documentId, locale: 'en' });
  const store = strapi.store({ type: 'plugin', name: 'site-setup' });
  const state = (await store.get({ key: 'autoTranslations' })) || {};
  for (const locale of ['de', 'fr', 'it']) state[`${INTEGRATION}:${doc.documentId}:${locale}`] = 'started';
  await store.set({ key: 'autoTranslations', value: state });
  strapi.log.info(`[setup] ${slug}: ${count} questions updated`);
  return true;
}

/** An integration's FAQ block (draft, English), its document and blocks; undefined if it has none. */
async function integrationFaqBlock(strapi, slug) {
  const zone = strapi.contentType(INTEGRATION).attributes.blocks.components;
  const populate = { blocks: { on: Object.fromEntries(zone.map((uid) => [uid, { populate: '*' }])) } };
  const doc = await strapi.documents(INTEGRATION).findFirst({ locale: 'en', status: 'draft', filters: { slug }, populate });
  if (!doc) return undefined;
  const blocks = stripIds(mediaToIds(doc.blocks || []));
  const faq = blocks.find((b) => b.__component === 'blocks.faq' && /^Questions about Supertext for /.test(b.title || ''));
  return faq ? { doc, blocks, faq } : undefined;
}

/** Saves an integration's changed blocks; publishes and starts its translations unless an editor has unpublished changes. */
async function saveIntegrationBlocks(strapi, doc, blocks) {
  const docs = strapi.documents(INTEGRATION);
  const live = await docs.findOne({ documentId: doc.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
  const edited = !live || new Date(doc.updatedAt) - new Date(live.updatedAt) > 1000;
  await docs.update({ documentId: doc.documentId, locale: 'en', data: { blocks } });
  if (edited) return;
  await docs.publish({ documentId: doc.documentId, locale: 'en' });
  const store = strapi.store({ type: 'plugin', name: 'site-setup' });
  const state = (await store.get({ key: 'autoTranslations' })) || {};
  for (const locale of ['de', 'fr', 'it']) state[`${INTEGRATION}:${doc.documentId}:${locale}`] = 'started';
  await store.set({ key: 'autoTranslations', value: state });
}

/** The integrations FAQ page (seed/faq.js) and its link in the footer's Integrations column, after Pricing. */
async function addFaqPage(strapi) {
  if (!(await strapi.documents(PAGE).findFirst({ locale: 'en', filters: { slug: faqPage.slug }, fields: ['id'] }))) {
    await strapi.documents(PAGE).create({ locale: 'en', data: faqPage, status: 'published' });
  }
  for (const locale of ['en', 'de', 'fr', 'it']) {
    const draft = await strapi.documents(GLOBAL).findFirst({ locale, status: 'draft', populate: { footerColumns: { populate: '*' } } });
    if (!draft) continue;
    const footerColumns = stripIds(draft.footerColumns || []);
    const column = footerColumns.find((c) => (c.links || []).some((l) => /\/pricing$/.test(l.url)));
    if (!column || column.links.some((l) => l.url === footerFaq.url)) continue;
    const at = column.links.findIndex((l) => /\/pricing$/.test(l.url)) + 1;
    column.links.splice(at, 0, { label: footerFaq.label[locale], url: footerFaq.url });
    const live = await strapi.documents(GLOBAL).findFirst({ locale, status: 'published', fields: ['updatedAt'] });
    const edited = !live || new Date(draft.updatedAt) - new Date(live.updatedAt) > 1000;
    await strapi.documents(GLOBAL).update({ documentId: draft.documentId, locale, data: { footerColumns } });
    if (!edited) await strapi.documents(GLOBAL).publish({ documentId: draft.documentId, locale });
  }
  return true;
}

/** Webflow FAQ: replaces one answer with the current one from EXTRA_QUESTIONS (once it doesn't start with `marker`). */
async function webflowFaqAnswer(strapi, question, marker) {
  const found = await integrationFaqBlock(strapi, 'webflow');
  if (!found) return true;
  const want = EXTRA_QUESTIONS.webflow.find((q) => q.question === question);
  const item = (found.faq.items || []).find((i) => i.question === question);
  if (!want || !item || item.answer.startsWith(marker)) return true;
  item.answer = want.answer;
  await saveIntegrationBlocks(strapi, found.doc, found.blocks);
  strapi.log.info(`[setup] webflow: FAQ answer updated (${question})`);
  return true;
}

/** Webflow FAQ: "Do I need Webflow Localize?" links to Webflow's Localize page. */
async function webflowFaqLocalizeLink(strapi) {
  const found = await integrationFaqBlock(strapi, 'webflow');
  if (!found) return true;
  const want = EXTRA_QUESTIONS.webflow.find((q) => q.question === 'Do I need Webflow Localize?');
  const item = (found.faq.items || []).find((i) => i.question === want.question);
  if (!item || item.answer.includes('webflow.com/feature/localize')) return true;
  item.answer = want.answer;
  await saveIntegrationBlocks(strapi, found.doc, found.blocks);
  strapi.log.info('[setup] webflow: FAQ links to Webflow Localize');
  return true;
}

/** Webflow's own questions (Localize, images, what isn't translated, publishing, slugs, limits, Marketplace), before the FAQ link. */
async function addWebflowFaq(strapi) {
  const found = await integrationFaqBlock(strapi, 'webflow');
  if (!found) return true;
  const { doc, blocks, faq } = found;
  const items = faq.items || [];
  const missing = EXTRA_QUESTIONS.webflow.filter((q) => !items.some((i) => i.question === q.question));
  if (!missing.length) return true;
  const link = items.findIndex((i) => i.question === faqLinkQuestion.question);
  faq.items = link < 0 ? [...items, ...missing] : [...items.slice(0, link), ...missing, ...items.slice(link)];
  await saveIntegrationBlocks(strapi, doc, blocks);
  strapi.log.info(`[setup] webflow: ${missing.length} questions added to the FAQ`);
  return true;
}

/** The Go-Live Localization and SEO Check page (seed/go-live-check.js): published, but not linked and noindex until launch. */
async function addGoLiveCheck(strapi) {
  if (!(await strapi.documents(PAGE).findFirst({ locale: 'en', status: 'draft', filters: { slug: goLiveCheckPage.slug }, fields: ['id'] }))) {
    await strapi.documents(PAGE).create({ locale: 'en', data: goLiveCheckPage, status: 'published' });
    strapi.log.info('[setup] Created the Go-Live Check page');
  }
  return true;
}

/**
 * Go-Live Check: brings the cards of "What we check" up to the seed's text, each only if it still has
 * one of its old texts (`from`: card title → old text or texts), so an editor's change stays. The
 * whole page is populated (populateAll), because saving writes back every block.
 */
async function goLiveCheckCards(strapi, from) {
  const { populateAll } = require('./translate-site');
  const docs = strapi.documents(PAGE);
  const populate = populateAll(strapi, strapi.contentType(PAGE).attributes);
  const page = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug: goLiveCheckPage.slug }, populate });
  if (!page) return true;
  const blocks = stripIds(mediaToIds(page.blocks || []));
  const seed = goLiveCheckPage.blocks.find((b) => b.title === 'What we check').cards;
  let changed = 0;
  for (const card of blocks.flatMap((b) => (b.__component === 'blocks.feature-cards' ? b.cards || [] : []))) {
    const want = seed.find((c) => c.title === card.title);
    const old = [].concat(from[card.title] || []);
    if (want && card.text !== want.text && old.includes(card.text)) {
      card.text = want.text;
      changed++;
    }
  }
  strapi.log.info(`[setup] Go-Live Check: ${changed} cards updated`);
  if (!changed) return true;
  const live = await docs.findOne({ documentId: page.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
  const edited = !live || new Date(page.updatedAt) - new Date(live.updatedAt) > 1000;
  await docs.update({ documentId: page.documentId, locale: 'en', data: { blocks } });
  if (!edited) await docs.publish({ documentId: page.documentId, locale: 'en' });
  return true;
}

/**
 * Go-Live Check: publishes the English draft when its "What we check" cards are exactly the seed's
 * (the two updates above saved them but left the draft unpublished). Logs what it finds otherwise.
 */
async function goLiveCheckPublish(strapi) {
  const docs = strapi.documents(PAGE);
  const populate = { blocks: blocksPopulate(strapi) };
  const cardsOf = (doc) => (doc?.blocks || []).flatMap((b) => (b.__component === 'blocks.feature-cards' ? b.cards || [] : []));
  const draft = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug: goLiveCheckPage.slug }, populate });
  if (!draft) return true;
  const live = await docs.findOne({ documentId: draft.documentId, locale: 'en', status: 'published', populate });
  const seed = goLiveCheckPage.blocks.find((b) => b.title === 'What we check').cards;
  const state = (doc) => seed.map((c) => `${c.title}: ${cardsOf(doc).find((x) => x.title === c.title)?.text === c.text ? 'current' : 'other'}`).join(', ');
  strapi.log.info(`[setup] Go-Live Check cards, draft: ${state(draft)}; published: ${live ? state(live) : 'none'}`);
  const draftCurrent = seed.every((c) => cardsOf(draft).find((x) => x.title === c.title)?.text === c.text);
  const liveCurrent = live && seed.every((c) => cardsOf(live).find((x) => x.title === c.title)?.text === c.text);
  if (draftCurrent && !liveCurrent) {
    await docs.publish({ documentId: draft.documentId, locale: 'en' });
    strapi.log.info('[setup] Published the Go-Live Check page with the current cards');
  }
  return true;
}

/** Go-Live Check: logs how the stored "What we check" cards differ from the seed (diagnosis for the two card updates). */
async function goLiveCheckDiagnose(strapi) {
  const docs = strapi.documents(PAGE);
  const draft = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug: goLiveCheckPage.slug }, populate: { blocks: blocksPopulate(strapi) } });
  if (!draft) return true;
  const blocks = draft.blocks || [];
  strapi.log.info(`[setup] Go-Live Check draft blocks: ${blocks.map((b) => `${b.__component}(${(b.cards || []).length})`).join(' ')}`);
  const seed = goLiveCheckPage.blocks.find((b) => b.title === 'What we check').cards;
  const cards = blocks.flatMap((b) => (b.__component === 'blocks.feature-cards' ? b.cards || [] : []));
  for (const c of seed) {
    const found = cards.find((x) => x.title === c.title);
    if (!found) {
      strapi.log.info(`[setup] Go-Live Check card "${c.title}": not found (titles: ${cards.map((x) => JSON.stringify(x.title)).join(', ')})`);
      continue;
    }
    const text = typeof found.text === 'string' ? found.text : JSON.stringify(found.text);
    let i = 0;
    while (i < text.length && i < c.text.length && text[i] === c.text[i]) i++;
    const codes = (str) => [...str.slice(Math.max(0, i - 3), i + 3)].map((ch) => ch.charCodeAt(0)).join(',');
    strapi.log.info(`[setup] Go-Live Check card "${c.title}": type ${typeof found.text}, stored ${text.length} chars, seed ${c.text.length}, first difference at ${i} (stored ${codes(text)}, seed ${codes(c.text)})`);
  }
  return true;
}

/** Takes HubSpot's generic questions off its page: they are in the integrations FAQ now. */
async function removeHubSpotGeneric(strapi) {
  const found = await integrationFaqBlock(strapi, 'hubspot');
  if (!found) return true;
  const { doc, blocks, faq } = found;
  const before = (faq.items || []).length;
  // By question: an edited answer moved too (the FAQ page has the current one).
  faq.items = (faq.items || []).filter((item) => !HUBSPOT_GENERIC.some((q) => q.question === item.question));
  if (faq.items.length === before) return true;
  await saveIntegrationBlocks(strapi, doc, blocks);
  strapi.log.info(`[setup] hubspot: ${before - faq.items.length} generic questions moved to the FAQ page`);
  return true;
}

/** Every integration's FAQ ends with the link to the integrations FAQ (once). */
async function addFaqLinks(strapi) {
  const items = await strapi.documents(INTEGRATION).findMany({ locale: 'en', status: 'draft', fields: ['slug'], limit: 500 });
  let changed = 0;
  for (const { slug } of items) {
    const found = await integrationFaqBlock(strapi, slug);
    if (!found || (found.faq.items || []).some((i) => i.question === faqLinkQuestion.question)) continue;
    found.faq.items = [...(found.faq.items || []), faqLinkQuestion];
    await saveIntegrationBlocks(strapi, found.doc, found.blocks);
    changed++;
  }
  strapi.log.info(`[setup] FAQ link added to ${changed} integrations`);
  return true;
}

/** News (14 November 2026): WPML with ACF blocks, and the Kotlin SDK. Only these two, so deleted articles stay deleted. */
async function addNovemberNews(strapi) {
  const ARTICLE = 'api::article.article';
  for (const data of require('./seed/news').filter((a) => ['wordpress-wpml', 'kotlin-sdk'].includes(a.slug))) {
    if (await strapi.documents(ARTICLE).findFirst({ locale: 'en', filters: { slug: data.slug }, fields: ['id'] })) continue;
    await strapi.documents(ARTICLE).create({ locale: 'en', data, status: 'published' });
  }
  return true;
}

/** WPML 1.2 (24 November 2026): string translations as a feature, and the news article. */
async function wpmlStrings(strapi) {
  const docs = strapi.documents(INTEGRATION);
  const doc = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug: 'wordpress-wpml' }, populate: ['features'] });
  if (doc) {
    const TEXT = 'Translates form fields and other WPML strings (WPForms, Gravity Forms, Contact Form 7) with AI, a professional order or by hand';
    const features = stripIds(doc.features || []);
    if (!features.some((f) => /WPML strings/.test(f.text || ''))) {
      const at = features.findIndex((f) => /ACF/.test(f.text || ''));
      features.splice(at >= 0 ? at + 1 : features.length, 0, { text: TEXT, included: true });
      const live = await docs.findOne({ documentId: doc.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
      const edited = !live || new Date(doc.updatedAt) - new Date(live.updatedAt) > 1000;
      await docs.update({ documentId: doc.documentId, locale: 'en', data: { features } });
      if (!edited) {
        await docs.publish({ documentId: doc.documentId, locale: 'en' });
        const store = strapi.store({ type: 'plugin', name: 'site-setup' });
        const state = (await store.get({ key: 'autoTranslations' })) || {};
        for (const locale of ['de', 'fr', 'it']) state[`${INTEGRATION}:${doc.documentId}:${locale}`] = 'started';
        await store.set({ key: 'autoTranslations', value: state });
      }
    }
  }
  // searchTerms isn't localized: every language row gets it.
  const seed = require('./seed/integrations').find((i) => i.slug === 'wordpress-wpml');
  if (seed) {
    const rows = await strapi.db.query(INTEGRATION).findMany({ where: { slug: 'wordpress-wpml' }, select: ['id'], limit: 100 });
    for (const row of rows) await strapi.db.query(INTEGRATION).update({ where: { id: row.id }, data: { searchTerms: seed.searchTerms } });
  }
  const ARTICLE = 'api::article.article';
  const data = require('./seed/news').find((a) => a.slug === 'wpml-strings');
  if (data && !(await strapi.documents(ARTICLE).findFirst({ locale: 'en', filters: { slug: data.slug }, fields: ['id'] }))) {
    await strapi.documents(ARTICLE).create({ locale: 'en', data, status: 'published' });
  }
  strapi.log.info('[setup] WPML 1.2: string translations');
  return true;
}

/** Craft CMS 1.1 (25 November 2026): categories, global sets, assets, CKEditor entries, tables, links, SEOmatic */
async function craft11(strapi) {
  const docs = strapi.documents(INTEGRATION);
  const doc = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug: 'craft-cms' }, populate: ['features'] });
  if (doc) {
    const seed = require('./seed/integrations').find((i) => i.slug === 'craft-cms');
    const details = require('./seed/integration-details.json')['craft-cms'] || {};
    const { builtIn } = require('./seed/comparison');
    // Old 1.0 wording → 1.1 wording; texts an editor has changed stay.
    const OLD = {
      integrationType: 'Craft plugin (Composer) with a panel on the entry page.',
      summary: 'Translates entries into your other sites, Matrix and rich text included',
      description: "Editors open an entry in the source site, save it and use the *Translate with Supertext* box in the sidebar to tick the target sites. Supertext translates the title, slug, text and rich-text fields and Matrix content, and saves each result as that site's version of the entry, as a new revision.\n\nSites that already have their own text are skipped unless the editor chooses to overwrite them. Several entries can be translated at once from the entry index, in the background. Editors review and adjust translations in Craft as usual.",
      builtInTranslation: 'Craft CMS has no built-in machine translation: you retype content per site or add a plugin with DeepL, Google or OpenAI. Supertext translates entries into your other sites from the entry page, Matrix and rich text included, with Swiss variants and hosting in Switzerland.',
    };
    const NEW = { integrationType: seed?.integrationType, summary: seed?.summary, description: details.description, builtInTranslation: builtIn['craft-cms'] };
    const data = {};
    for (const [field, old] of Object.entries(OLD)) if (doc[field] === old && NEW[field]) data[field] = NEW[field];
    const FEATURES = {
      'Translates entries into your other sites, right on the entry page': 'Translates entries, categories, global sets and assets into your other sites, right on their edit page',
      'Translates Matrix content and slugs for translated URLs': 'Translates Matrix content, entries nested in CKEditor and slugs for translated URLs',
      'Bulk translation from the entry index, formal or informal tone per site': 'Bulk translation from the entry, category and asset indexes, formal or informal tone per site',
    };
    const ADDED = 'Translates table cells, link labels, image alt texts and SEOmatic texts';
    const features = stripIds(doc.features || []);
    let changed = false;
    for (const f of features) if (FEATURES[f.text]) { f.text = FEATURES[f.text]; changed = true; }
    if (!features.some((f) => f.text === ADDED)) {
      const at = features.findIndex((f) => /Matrix/.test(f.text || ''));
      features.splice(at >= 0 ? at + 1 : features.length, 0, { text: ADDED, included: true });
      changed = true;
    }
    if (changed) data.features = features;
    if (Object.keys(data).length) {
      const live = await docs.findOne({ documentId: doc.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
      const edited = !live || new Date(doc.updatedAt) - new Date(live.updatedAt) > 1000;
      await docs.update({ documentId: doc.documentId, locale: 'en', data });
      if (!edited) {
        await docs.publish({ documentId: doc.documentId, locale: 'en' });
        const store = strapi.store({ type: 'plugin', name: 'site-setup' });
        const state = (await store.get({ key: 'autoTranslations' })) || {};
        for (const locale of ['de', 'fr', 'it']) state[`${INTEGRATION}:${doc.documentId}:${locale}`] = 'started';
        await store.set({ key: 'autoTranslations', value: state });
      }
    }
    // searchTerms isn't localized: every language row gets it.
    if (seed) {
      const rows = await strapi.db.query(INTEGRATION).findMany({ where: { slug: 'craft-cms' }, select: ['id'], limit: 100 });
      for (const row of rows) await strapi.db.query(INTEGRATION).update({ where: { id: row.id }, data: { searchTerms: seed.searchTerms } });
    }
  }
  strapi.log.info('[setup] Craft CMS 1.1: more content types');
  return true;
}

/** The news article on Indonesian, Romanian, Thai and Vietnamese (26 November 2026). */
async function addNewLanguagesNews(strapi) {
  const ARTICLE = 'api::article.article';
  const article = require('./seed/news').find((a) => a.slug === 'new-languages-id-ro-th-vi');
  if (article && !(await strapi.documents(ARTICLE).findFirst({ locale: 'en', filters: { slug: article.slug }, fields: ['id'] }))) {
    await strapi.documents(ARTICLE).create({ locale: 'en', data: article, status: 'published' });
  }
  return true;
}

/**
 * Replaces sentences in a news article's English text where it still has them (an editor's own
 * wording stays), publishes it and translates it again.
 */
async function replaceInArticle(strapi, slug, pairs) {
  const ARTICLE = 'api::article.article';
  const docs = strapi.documents(ARTICLE);
  const doc = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug } });
  if (!doc) return true;
  let body = doc.body || '';
  for (const [from, to] of pairs) body = body.replace(from, to);
  if (body === doc.body) return true;
  const live = await docs.findOne({ documentId: doc.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
  const edited = live && new Date(doc.updatedAt) - new Date(live.updatedAt) > 1000;
  await docs.update({ documentId: doc.documentId, locale: 'en', data: { body } });
  if (edited || !live) return true;
  await docs.publish({ documentId: doc.documentId, locale: 'en' });
  const store = strapi.store({ type: 'plugin', name: 'site-setup' });
  const state = (await store.get({ key: 'autoTranslations' })) || {};
  for (const locale of ['de', 'fr', 'it']) state[`${ARTICLE}:${doc.documentId}:${locale}`] = 'started';
  await store.set({ key: 'autoTranslations', value: state });
  strapi.log.info(`[setup] ${slug}: text updated`);
  return true;
}

/**
 * Links to the site's own language versions as examples (seed/site-examples.js) in the articles
 * about Swiss Standard German and Swiss German, in each of their languages: the guides get a
 * paragraph after the one naming the dialect codes, the German-only articles a sentence in their
 * «Schweizer Hochdeutsch» box. Written per language (no new machine translation); a version an
 * editor is working on, or that has the examples already, is left alone.
 */
async function addSiteExamples(strapi) {
  const ARTICLE = 'api::article.article';
  const examples = require('./seed/site-examples');
  const docs = strapi.documents(ARTICLE);
  const GUIDES = ['guide-typo3-swiss-german', 'guide-wordpress-swiss-german', 'guide-shopify-swiss-german', 'guide-drupal-swiss-german'];
  const GERMAN = ['typo3-automatisch-uebersetzen', 'contao-uebersetzen', 'shopify-shop-uebersetzen', 'wordpress-mehrsprachig', 'joomla-automatisch-uebersetzen'];
  const change = async (slug, locale, edit) => {
    const doc = await docs.findFirst({ locale, status: 'draft', filters: { slug } });
    if (!doc?.body || /integrations\.supertext\.com\/(gsw-zh|de-CH)\b/.test(doc.body)) return;
    const body = edit(doc.body);
    if (!body || body === doc.body) return;
    const live = await docs.findOne({ documentId: doc.documentId, locale, status: 'published', fields: ['updatedAt'] });
    if (live && new Date(doc.updatedAt) - new Date(live.updatedAt) > 1000) return; // unpublished edits
    await docs.update({ documentId: doc.documentId, locale, data: { body } });
    if (live) await docs.publish({ documentId: doc.documentId, locale });
    strapi.log.info(`[setup] ${slug} (${locale}): examples added`);
  };
  const afterDialects = (text) => (body) => {
    const paragraphs = body.split('\n\n');
    const i = paragraphs.findIndex((p) => p.includes('gsw-u-sd-chbe'));
    if (i < 0) return null;
    paragraphs.splice(i + 1, 0, text);
    return paragraphs.join('\n\n');
  };
  for (const slug of GUIDES) {
    for (const [locale, key] of [['en', 'en'], ['de', 'de'], ['fr', 'fr'], ['it', 'it']]) {
      await change(slug, locale, afterDialects(examples[key]));
    }
  }
  for (const slug of GERMAN) {
    await change(slug, 'de', (body) =>
      body.replace(/^(> \*\*Schweizer Hochdeutsch:\*\*.*?)$/m, (line) => line + examples.deBox)
    );
  }
  return true;
}

/**
 * The site examples after the languages changed (December 2026): the Zurich and Bernese German
 * versions are gone, so the articles compare German (Switzerland) with German (Germany). Replaces
 * the November wording where a version still has it, in every language it was written in; versions
 * with unpublished edits are left alone.
 */
async function updateSiteExamples(strapi) {
  const ARTICLE = 'api::article.article';
  const { NOVEMBER, ...current } = require('./seed/site-examples');
  const docs = strapi.documents(ARTICLE);
  const pairs = { en: ['en'], de: ['de', 'deBox'], fr: ['fr'], it: ['it'] };
  for (const [locale, keys] of Object.entries(pairs)) {
    const versions = await docs.findMany({ locale, status: 'draft', fields: ['documentId', 'slug', 'body', 'updatedAt'], limit: 500 });
    for (const doc of versions) {
      if (!doc.body?.includes('integrations.supertext.com/gsw-zh')) continue;
      let body = doc.body;
      for (const key of keys) body = body.replace(NOVEMBER[key], current[key]);
      if (body === doc.body) continue;
      const live = await docs.findOne({ documentId: doc.documentId, locale, status: 'published', fields: ['updatedAt'] });
      if (live && new Date(doc.updatedAt) - new Date(live.updatedAt) > 1000) continue;
      await docs.update({ documentId: doc.documentId, locale, data: { body } });
      if (live) await docs.publish({ documentId: doc.documentId, locale });
      strapi.log.info(`[setup] ${doc.slug} (${locale}): site examples for the five languages`);
    }
  }
  return true;
}

/**
 * Shorter search titles (seo.metaTitle) for news whose title passes 70 characters, so search
 * results don't cut them off. Only where no search title is set yet or it is the long one.
 */
const SHORT_NEWS_TITLES = {
  'craft-1-1': {
    en: 'Craft CMS: translate categories, global sets and SEOmatic',
    de: 'Craft CMS: Kategorien, globale Sets und SEOmatic übersetzen',
    fr: 'Craft CMS\u00a0: traduire catégories, ensembles globaux et SEOmatic',
    it: 'Craft CMS: tradurre categorie, set globali e SEOmatic',
  },
  'hubspot-links-follow-the-language': { de: 'HubSpot übersetzen: Links, die der Sprache folgen' },
  'new-languages-id-ro-th-vi': {
    de: 'Neu: Indonesisch, Rumänisch, Thailändisch und Vietnamesisch',
    fr: 'Nouveau\u00a0: indonésien, roumain, thaï et vietnamien',
    it: 'Novità: indonesiano, rumeno, tailandese e vietnamita',
  },
  'wpml-strings': {
    de: 'WPML-Strings mit Supertext übersetzen: WPForms, Gravity Forms',
    fr: 'Traduire les chaînes WPML (WPForms, Gravity Forms) avec Supertext',
    it: 'Tradurre le stringhe WPML (WPForms, Gravity Forms) con Supertext',
  },
  'plugin-updates-november-2026': {
    fr: 'Plugins Supertext\u00a0: export XLIFF, choix de la langue et plus',
    it: 'Plugin Supertext: esportazione XLIFF, scelta della lingua e altro',
  },
  // December 2026: 73 characters.
  'website-speed': { fr: 'Comment nous avons rendu notre site deux fois plus rapide' },
};

async function shortNewsTitles(strapi, uid = 'api::article.article', table = SHORT_NEWS_TITLES) {
  const docs = strapi.documents(uid);
  for (const [slug, titles] of Object.entries(table)) {
    for (const [locale, metaTitle] of Object.entries(titles)) {
      const doc = await docs.findFirst({ locale, status: 'draft', filters: { slug }, populate: { seo: { populate: '*' } } });
      if (!doc) continue;
      const current = doc.seo?.metaTitle || '';
      if (current && current.length <= 70) continue;
      const live = await docs.findOne({ documentId: doc.documentId, locale, status: 'published', fields: ['updatedAt'] });
      if (live && new Date(doc.updatedAt) - new Date(live.updatedAt) > 1000) continue;
      const seo = { metaTitle, metaDescription: doc.seo?.metaDescription ?? null, noIndex: doc.seo?.noIndex ?? false, ogImage: doc.seo?.ogImage?.id ?? null };
      await docs.update({ documentId: doc.documentId, locale, data: { seo } });
      if (live) await docs.publish({ documentId: doc.documentId, locale });
    }
  }
  return true;
}

/**
 * The Webflow texts' example `/de-ch/about-us` → `/de-ch/ueber-uns` starts with one of this site's
 * language prefixes, so Google tried it here and reported two 404s (December 2026). The examples now
 * carry example.com, in the integrations' FAQ answers and in article text, every language, with or
 * without backticks. Versions with unpublished edits are left alone.
 */
const neutralDeChPaths = (text) =>
  typeof text === 'string' ? text.replace(/(?<![\w.])\/de-ch\/(about-us|ueber-uns)\b/g, 'example.com/de-ch/$1') : text;

async function neutralDeChExamplePaths(strapi) {
  const locales = await siteLocales(strapi);
  const unedited = async (docs, documentId, locale, draft) => {
    const live = await docs.findOne({ documentId, locale, status: 'published', fields: ['updatedAt'] });
    return live && new Date(draft.updatedAt) - new Date(live.updatedAt) <= 1000;
  };
  let changed = 0;
  const articles = strapi.documents('api::article.article');
  for (const locale of locales) {
    for (const doc of await articles.findMany({ locale, status: 'draft', fields: ['body', 'updatedAt'], limit: 500 })) {
      const body = neutralDeChPaths(doc.body);
      if (!body || body === doc.body || !(await unedited(articles, doc.documentId, locale, doc))) continue;
      await articles.update({ documentId: doc.documentId, locale, data: { body } });
      await articles.publish({ documentId: doc.documentId, locale });
      changed++;
    }
  }
  const zone = strapi.contentType(INTEGRATION).attributes.blocks.components;
  const populate = { blocks: { on: Object.fromEntries(zone.map((uid) => [uid, { populate: '*' }])) } };
  const integrations = strapi.documents(INTEGRATION);
  for (const locale of locales) {
    for (const draft of await integrations.findMany({ locale, status: 'draft', populate, limit: 500 })) {
      let touched = false;
      const blocks = stripIds(mediaToIds(draft.blocks || [])).map((b) => {
        if (b.__component !== 'blocks.faq') return b;
        return {
          ...b,
          items: (b.items || []).map((item) => {
            const answer = neutralDeChPaths(item.answer);
            if (answer === item.answer) return item;
            touched = true;
            return { ...item, answer };
          }),
        };
      });
      if (!touched || !(await unedited(integrations, draft.documentId, locale, draft))) continue;
      await integrations.update({ documentId: draft.documentId, locale, data: { blocks } });
      await integrations.publish({ documentId: draft.documentId, locale });
      changed++;
    }
  }
  strapi.log.info(`[setup] /de-ch/ example paths on example.com in ${changed} versions`);
  return true;
}

/**
 * Example paths in article text (`/about-us` → `/de/ueber-uns`) looked like addresses of this site:
 * Google picked them out of the page's script data and reported them as 404s. They now carry a
 * neutral domain (example.com). Every article, every language; versions with unpublished edits
 * are left alone.
 */
async function neutralExamplePaths(strapi) {
  const docs = strapi.documents('api::article.article');
  const swap = (text) =>
    text.replaceAll('`/about-us`', '`example.com/about-us`').replaceAll('`/de/ueber-uns`', '`example.com/de/ueber-uns`');
  const locales = await siteLocales(strapi);
  for (const locale of locales) {
    const list = await docs.findMany({ locale, status: 'draft', fields: ['body', 'updatedAt'], limit: 500 });
    for (const doc of list) {
      if (!doc.body || swap(doc.body) === doc.body) continue;
      const live = await docs.findOne({ documentId: doc.documentId, locale, status: 'published', fields: ['updatedAt'] });
      if (live && new Date(doc.updatedAt) - new Date(live.updatedAt) > 1000) continue;
      await docs.update({ documentId: doc.documentId, locale, data: { body: swap(doc.body) } });
      if (live) await docs.publish({ documentId: doc.documentId, locale });
      strapi.log.info(`[setup] ${doc.documentId} (${locale}): example paths on example.com`);
    }
  }
  return true;
}

/**
 * Footer (December 2026): without the comparison and the Swiss German page (still linked from the
 * menu and the pages), in every language of the site.
 */
async function trimFooterLinks(strapi) {
  const GLOBAL = 'api::global.global';
  const drop = (url) => /\/(compare|swiss-german)$/.test(url || '');
  const locales = await siteLocales(strapi);
  for (const locale of locales) {
    const draft = await strapi.documents(GLOBAL).findFirst({ locale, status: 'draft', populate: { footerColumns: { populate: '*' } } });
    if (!draft) continue;
    const footerColumns = stripIds(draft.footerColumns || []);
    if (!footerColumns.some((c) => (c.links || []).some((l) => drop(l.url)))) continue;
    for (const column of footerColumns) column.links = (column.links || []).filter((l) => !drop(l.url));
    const live = await strapi.documents(GLOBAL).findFirst({ locale, status: 'published', fields: ['updatedAt'] });
    const edited = live && new Date(draft.updatedAt) - new Date(live.updatedAt) > 1000;
    await strapi.documents(GLOBAL).update({ documentId: draft.documentId, locale, data: { footerColumns } });
    if (live && !edited) await strapi.documents(GLOBAL).publish({ documentId: draft.documentId, locale });
  }
  return true;
}

/**
 * Footer (December 2026), supertext.com's layout: the web app adds supertext.com's own Contact,
 * Legal and Company columns (web/src/lib/supertextMenu.js), so the CMS keeps only this site's
 * columns (Integrations, Get started). Then the reviewed wording (supertext.com's terms: FAQ,
 * Documentation API) goes into the reviewed languages.
 */
async function supertextFooter(strapi) {
  const GLOBAL = 'api::global.global';
  const { applyReviewed, dictionary, TARGETS } = require('./translate-site');
  const company = (url) => /^https:\/\/www\.supertext\.com\/en\/(about-supertext|contact|solutions\/security|imprint|gtc|privacy)$/.test(url || '');
  const drop = (column) => (column.links || []).length > 0 && column.links.every((l) => company(l.url));
  const locales = await siteLocales(strapi);
  let documentId;
  for (const locale of locales) {
    const draft = await strapi.documents(GLOBAL).findFirst({ locale, status: 'draft', populate: { footerColumns: { populate: '*' } } });
    if (!draft) continue;
    documentId = draft.documentId;
    const columns = stripIds(draft.footerColumns || []);
    if (!columns.some(drop)) continue;
    const live = await strapi.documents(GLOBAL).findFirst({ locale, status: 'published', fields: ['updatedAt'] });
    const edited = live && new Date(draft.updatedAt) - new Date(live.updatedAt) > 1000;
    await strapi.documents(GLOBAL).update({ documentId: draft.documentId, locale, data: { footerColumns: columns.filter((c) => !drop(c)) } });
    if (live && !edited) await strapi.documents(GLOBAL).publish({ documentId: draft.documentId, locale });
  }
  for (const locale of TARGETS) {
    const dict = dictionary(locale);
    if (dict && documentId && locales.includes(locale)) await applyReviewed(strapi, GLOBAL, documentId, locale, dict);
  }
  return true;
}

/** One news article from the seed, by slug, unless it exists (so a deleted one stays deleted after its update ran). */
async function addNewsArticle(strapi, slug) {
  const ARTICLE = 'api::article.article';
  const article = require('./seed/news').find((a) => a.slug === slug);
  if (article && !(await strapi.documents(ARTICLE).findFirst({ locale: 'en', filters: { slug }, fields: ['id'] }))) {
    await strapi.documents(ARTICLE).create({ locale: 'en', data: article, status: 'published' });
  }
  return true;
}

/** A news article as a draft only (an editor reads it in the preview and publishes it). */
async function addDraftArticle(strapi, slug) {
  const ARTICLE = 'api::article.article';
  const article = require('./seed/news').find((a) => a.slug === slug);
  if (article && !(await strapi.documents(ARTICLE).findFirst({ locale: 'en', status: 'draft', filters: { slug }, fields: ['id'] }))) {
    await strapi.documents(ARTICLE).create({ locale: 'en', data: article });
    strapi.log.info(`[setup] News article ${slug} created as a draft`);
  }
  return true;
}

/**
 * Publishes a news article's English draft as it stands (with an editor's changes). `date`: the new
 * date, set only while the article still has the date it was created with (`from`).
 */
async function publishArticle(strapi, slug, from, date) {
  const docs = strapi.documents('api::article.article');
  const draft = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug }, fields: ['date'] });
  if (!draft) return true;
  if (date && new Date(draft.date).toISOString() === from) await docs.update({ documentId: draft.documentId, locale: 'en', data: { date } });
  await docs.publish({ documentId: draft.documentId, locale: 'en' });
  strapi.log.info(`[setup] News article ${slug} published`);
  return true;
}

/** The Craft CMS 1.1 news article (its own update: 2026-11-craft-1-1 may have run before the article existed). */
async function addCraft11News(strapi) {
  const ARTICLE = 'api::article.article';
  const article = require('./seed/news').find((a) => a.slug === 'craft-1-1');
  if (article && !(await strapi.documents(ARTICLE).findFirst({ locale: 'en', filters: { slug: article.slug }, fields: ['id'] }))) {
    await strapi.documents(ARTICLE).create({ locale: 'en', data: article, status: 'published' });
  }
  return true;
}

/** The WPML 1.2 article's machine translation, with the plugin's own labels (from its .po files) and WPML's terms. */
const WPML_STRINGS_LABELS = {
  de: [
    ['WPML → Zeichenkettenübersetzung', 'WPML → String-Übersetzung'],
    ['Zeichenkettenübersetzungen', 'String-Übersetzungen'],
    ['WPML-Zeichenkettenpakete', 'WPML-String-Pakete'],
    ['Zeichenketten', 'Strings'],
    ['Nur leere Übersetzung anzeigen', 'Nur leere Übersetzungen'],
    [', Suchen oder aktivieren Sie', ', suchen Sie oder aktivieren Sie'],
  ],
  fr: [
    ['chaînes de caractères', 'chaînes'],
    ['Seules les traductions manquantes', 'Traductions vides uniquement'],
    [', Rechercher, ou cochez', ', faites une recherche ou cochez'],
  ],
  it: [
    ['Supertext → Traduzioni di stringhe', 'Supertext → Traduzioni delle stringhe'],
    ['WPML → Traduzioni di stringhe', 'WPML → Traduzione stringhe'],
    ['Traduzione AI di Supertext', 'Traduzione IA Supertext'],
    ['Traduzione umana di Supertext', 'Traduzione umana Supertext'],
    ['Salva traduzioni', 'Salva le traduzioni'],
    [', ricerca, oppure selezionare', ', cercare oppure selezionare'],
    ['con l’AI', 'con l’IA'],
    ['Con l’AI', 'Con l’IA'],
    ['Plugins → Add New Plugin', 'Plugin → Aggiungi nuovo plugin'],
    ['Aggiornarlo alla', 'Lo aggiorni alla'],
    ['Crearlo su', 'Ne crei uno su'],
  ],
};

/**
 * Uploads a file and puts it into a non-localized media field of a document, then publishes the
 * language versions that were published as they were (no pending edits).
 */
async function attachImage(strapi, uid, documentId, field, filepath, name, caption) {
  const fs = require('fs');
  const docs = strapi.documents(uid);
  const republish = [];
  for (const locale of ['en', 'de', 'fr', 'it']) {
    const d = await docs.findOne({ documentId, locale, status: 'draft', fields: ['updatedAt'] });
    const live = d && (await docs.findOne({ documentId, locale, status: 'published', fields: ['updatedAt'] }));
    if (live && new Date(d.updatedAt) - new Date(live.updatedAt) <= 1000) republish.push(locale);
  }
  const [file] = await strapi.plugin('upload').service('upload').upload({
    data: { fileInfo: { name, alternativeText: '', caption } },
    files: { filepath, originalFilename: name, mimetype: 'image/png', size: fs.statSync(filepath).size },
  });
  await docs.update({ documentId, locale: 'en', data: { [field]: file.id } });
  for (const locale of republish) await docs.publish({ documentId, locale });
  return file;
}

/**
 * News covers: images from cms/src/seed/covers/<article slug>.png. Runs on every start, so an
 * article written later (e.g. a scheduled guide) gets its cover too. Remembers each slug with
 * the image's hash (store key coversDone): a new image replaces the cover only while it is
 * still the automatic one (named cover-<slug>.png); an editor's own cover is never replaced,
 * and a cover an editor removed doesn't come back. Made by the scripts in cms/scripts/.
 */
async function articleCovers(strapi) {
  const fs = require('fs');
  const path = require('path');
  const crypto = require('crypto');
  const ARTICLE = 'api::article.article';
  const dir = path.join(__dirname, 'seed', 'covers');
  if (!fs.existsSync(dir)) return true;
  const docs = strapi.documents(ARTICLE);
  const store = strapi.store({ type: 'plugin', name: 'site-setup' });
  const stored = (await store.get({ key: 'coversDone' })) || {};
  // Before November 2026 this was a list of slugs.
  const done = Array.isArray(stored) ? Object.fromEntries(stored.map((slug) => [slug, null])) : stored;
  for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.png'))) {
    const slug = name.slice(0, -4);
    const filepath = path.join(dir, name);
    // nosemgrep: node_sha1, node_timing_attack -- a change check of a bundled image file, not a secret
    const hash = crypto.createHash('sha1').update(fs.readFileSync(filepath)).digest('hex');
    // nosemgrep: node_timing_attack -- compares a file hash with the stored one, not a secret
    if (done[slug] === hash) continue;
    const draft = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug }, populate: ['cover'] });
    if (!draft) continue;
    const seen = slug in done;
    done[slug] = hash;
    await store.set({ key: 'coversDone', value: done });
    const automatic = draft.cover && draft.cover.name === `cover-${name}`;
    // First time: only without a cover. Later: only replace our own automatic cover (not a removed one).
    if (seen ? !automatic : draft.cover) continue;
    await attachImage(strapi, ARTICLE, draft.documentId, 'cover', filepath, `cover-${name}`, draft.title);
    if (automatic) await strapi.plugin('upload').service('upload').remove({ id: draft.cover.id }).catch(() => undefined);
    strapi.log.info(`[setup] Cover for the article ${slug}`);
  }
  return true;
}

/**
 * Integration logos for systems Simple Icons has no icon for: the official logos from
 * cms/src/seed/logos/<slug>.png (sources in that folder's README). Runs on every start, like
 * the news covers: sets a logo where none is set, and replaces it when the file changes while
 * it is still the automatic one (logo-<slug>.png; hashes in the store key logosDone).
 */
async function integrationLogos(strapi) {
  const fs = require('fs');
  const path = require('path');
  const crypto = require('crypto');
  const dir = path.join(__dirname, 'seed', 'logos');
  const store = strapi.store({ type: 'plugin', name: 'site-setup' });
  const done = (await store.get({ key: 'logosDone' })) || {};
  for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.png'))) {
    const slug = name.slice(0, -4);
    const filepath = path.join(dir, name);
    // nosemgrep: node_sha1, node_timing_attack -- a change check of a bundled image file, not a secret
    const hash = crypto.createHash('sha1').update(fs.readFileSync(filepath)).digest('hex');
    // nosemgrep: node_timing_attack -- compares a file hash with the stored one, not a secret
    if (done[slug] === hash) continue;
    const draft = await strapi.documents(INTEGRATION).findFirst({ locale: 'en', status: 'draft', filters: { slug }, populate: ['logo'] });
    if (!draft) continue;
    done[slug] = hash;
    await store.set({ key: 'logosDone', value: done });
    const automatic = draft.logo && draft.logo.name === `logo-${name}`;
    if (draft.logo && !automatic) continue;
    await attachImage(strapi, INTEGRATION, draft.documentId, 'logo', filepath, `logo-${name}`, draft.system);
    if (automatic) await strapi.plugin('upload').service('upload').remove({ id: draft.logo.id }).catch(() => undefined);
    strapi.log.info(`[setup] Logo for ${slug}`);
  }
  return true;
}

/** The Kotlin card on the SDK page (follow-up: the live cards have no links, so the card is found by its title). */
async function addKotlinCard(strapi) {
  const { populateAll } = require('./translate-site');
  const seedCard = sdkPage.blocks.find((b) => b.__component === 'blocks.feature-cards').cards.find((c) => c.title === 'Kotlin');
  const docs = strapi.documents(PAGE);
  const populate = populateAll(strapi, strapi.contentType(PAGE).attributes);
  for (const locale of ['en', 'de', 'fr', 'it']) {
    const draft = await docs.findFirst({ locale, status: 'draft', filters: { slug: 'sdk' }, populate });
    if (!draft) continue;
    const dict = locale === 'en' ? {} : require(`./seed/translations/${locale}.json`);
    let touched = false;
    const blocks = stripIds(mediaToIds(draft.blocks || [])).map((b) => {
      const cards = b.__component === 'blocks.feature-cards' ? b.cards || [] : null;
      if (!cards || !cards.some((c) => c.title === 'Java') || cards.some((c) => c.title === 'Kotlin')) return b;
      const java = cards.find((c) => c.title === 'Java');
      const card = { ...java, title: 'Kotlin', text: dict[seedCard.text] ?? seedCard.text };
      touched = true;
      return { ...b, cards: [...cards, card] };
    });
    if (!touched) continue;
    const live = await docs.findOne({ documentId: draft.documentId, locale, status: 'published', fields: ['updatedAt'] });
    const edited = !live || new Date(draft.updatedAt) - new Date(live.updatedAt) > 1000;
    await docs.update({ documentId: draft.documentId, locale, data: { blocks } });
    if (!edited) await docs.publish({ documentId: draft.documentId, locale });
  }
  return true;
}

/** Editorial calendar (November 2026): the open points of the time as its first entries (only into an empty calendar). */
async function seedCalendar(strapi) {
  const ENTRY = 'api::calendar-entry.calendar-entry';
  if (await strapi.documents(ENTRY).count()) return true;
  const entries = [
    ['improvement', 'in_progress', 'Kotlin SDK: first release', 'Built and on the site (SDK page, news article), but still under Unreleased in the SDK changelog. Release the next SDK version so the jar is attached.'],
    ['improvement', 'idea', 'SDK page: new minimum versions after the next SDK release', 'Next release needs Node 22+, PHP 8.2+, Python 3.11+, .NET 10; the cards still show 0.5.0 (Node 18, PHP 8.1, Python 3.10, .NET 8). The Getting started box links the old repo name (redirects).'],
    ['news', 'idea', 'News: SDK 0.6 – corrections from reviewers', 'pendingCorrections/acknowledgeCorrections in all six SDKs, for Supertext Localization Review. When the release is out.'],
    ['improvement', 'idea', 'German comparison "wpml-alternative": rewrite or drop', 'The draft compares Supertext with WPML as an alternative; now there is a Supertext plugin for WPML.'],
    ['improvement', 'idea', 'Logos for systems without an icon', 'AEM, Magento, Akeneo, Neos, Silverstripe, Magnolia, Microsoft 365, Adobe tools … show initials. Upload official logos in the integration (field Logo).'],
    ['improvement', 'idea', 'Confirm the Ginto Nord webfont licence', 'The site uses ABC Ginto Nord like the new supertext.com; the licence must cover integrations.supertext.com.'],
    ['improvement', 'idea', 'Support: email sending and AI triage', 'Set the SendGrid/SMTP variables on the cms service, GITHUB_WEBHOOK_SECRET and the webhook, and the ANTHROPIC_API_KEY org secret.'],
    ['improvement', 'idea', 'Statistics: stop counting local test installs', 'Turn off "includeLocal" on the statistics block once enough real installations report.'],
    ['improvement', 'idea', 'WPML repo README: status still says 1.0.0', 'Version 1.1.0 is released.'],
  ];
  for (const [type, stage, title, notes] of entries) {
    await strapi.documents(ENTRY).create({ data: { type, stage, title, notes } });
  }
  strapi.log.info(`[setup] Editorial calendar: ${entries.length} first entries`);
  return true;
}

/**
 * German in Switzerland named as Supertext names it (November 2026, cms/src/swiss-terms.js): de-CH is
 * "German (Switzerland)", "Swiss German" the dialect. Every text of articles, pages, integrations and
 * the global settings, in each language; published again where nobody is editing the draft.
 */
async function swissTermsLive(strapi, which = 'RULES', label = 'German (Switzerland) / Swiss German', articleSlug = null) {
  const { populateAll } = require('./translate-site');
  const terms = require('./swiss-terms');
  const rules = typeof which === 'string' ? terms[which] : which;
  let changed = 0;
  for (const uid of articleSlug ? ['api::article.article'] : ['api::article.article', PAGE, INTEGRATION, GLOBAL, 'api::service-plan.service-plan', 'api::roadmap-item.roadmap-item']) {
    const ct = strapi.contentType(uid);
    const populate = populateAll(strapi, ct.attributes);
    const fields = Object.keys(ct.attributes).filter((name) => name !== 'slug' && ['string', 'text', 'richtext', 'component', 'dynamiczone'].includes(ct.attributes[name].type));
    const draftAndPublish = ct.options?.draftAndPublish !== false;
    for (const locale of ['en', 'de', 'fr', 'it']) {
      const docs = strapi.documents(uid);
      const drafts = ct.kind === 'singleType'
        ? [await docs.findFirst({ locale, status: 'draft', populate })].filter(Boolean)
        : await docs.findMany({ locale, status: 'draft', populate, limit: 1000, ...(articleSlug ? { filters: { slug: articleSlug } } : {}) });
      for (const draft of drafts) {
        const data = {};
        for (const name of fields) {
          if (draft[name] === undefined || draft[name] === null) continue;
          const before = stripIds(mediaToIds(draft[name]));
          const after = terms.swissTermsDeep(before, locale, rules);
          if (JSON.stringify(after) !== JSON.stringify(before)) data[name] = after;
        }
        if (!Object.keys(data).length) continue;
        const live = draftAndPublish ? await docs.findOne({ documentId: draft.documentId, locale, status: 'published', fields: ['updatedAt'] }) : null;
        const edited = draftAndPublish && (!live || new Date(draft.updatedAt) - new Date(live.updatedAt) > 1000);
        await docs.update({ documentId: draft.documentId, locale, data });
        if (draftAndPublish && !edited) await docs.publish({ documentId: draft.documentId, locale });
        changed++;
      }
    }
  }
  strapi.log.info(`[setup] ${label}: ${changed} documents updated`);
  return true;
}

const UPDATES = [
  {
    id: '2026-10-sdk-announcement',
    run: (strapi) =>
      updateGlobal(strapi, (global) => {
        const navigation = stripIds(global.navigation || []);
        const resources = navigation.find((g) => /resources/i.test(g.label));
        if (resources && !(resources.links || []).some((l) => l.url === SDK_REPO || l.url === sdkNavLink.url)) {
          resources.links = [{ ...sdkNavLink }, ...(resources.links || [])];
        }
        return { announcement: global.announcement ? stripIds(global.announcement) : sdkAnnouncement, navigation };
      }),
  },
  { id: '2026-10-sdk-page', run: (strapi) => addSdkPage(strapi) },
  { id: '2026-10-integration-details', run: (strapi) => addIntegrationDetails(strapi) },
  { id: '2026-10-hubspot-cms', run: (strapi) => addHubSpot(strapi) },
  { id: '2026-10-seo-pages', run: (strapi) => seoPages(strapi) },
  { id: '2026-10-integration-faq', run: (strapi) => addIntegrationFaqs(strapi) },
  { id: '2026-10-comparisons', run: (strapi) => addComparisons(strapi) },
  { id: '2026-10-support-links', run: (strapi) => addSupportLinks(strapi) },
  { id: '2026-10-file-exchange', run: (strapi) => addFileExchange(strapi) },
  { id: '2026-11-roadmap', run: (strapi) => addRoadmap(strapi) },
  { id: '2026-11-news-mcp', run: (strapi) => addNewsAndMcp(strapi) },
  { id: '2026-11-roadmap-menu', run: (strapi) => addRoadmapMenu(strapi) },
  { id: '2026-11-guides', run: (strapi) => addGuides(strapi) },
  { id: '2026-11-planned-about', run: (strapi) => addPlannedAbout(strapi) },
  { id: '2026-11-planned-today', run: (strapi) => addPlannedToday(strapi) },
  { id: '2026-11-german', run: (strapi) => addGermanContent(strapi) },
  { id: '2026-11-statistics', run: (strapi) => addStatisticsPage(strapi) },
  { id: '2026-11-shared-fields', run: (strapi) => syncSharedIntegrationFields(strapi) },
  { id: '2026-11-statistics-local', run: (strapi) => statisticsIncludeLocal(strapi) },
  { id: '2026-11-wordpress-repo', run: (strapi) => renameWordPressRepo(strapi) },
  { id: '2026-11-wpml', run: (strapi) => addWpml(strapi) },
  { id: '2026-11-search-terms', run: (strapi) => addSearchTerms(strapi) },
  { id: '2026-11-wpml-release', run: (strapi) => releaseWpml(strapi) },
  { id: '2026-11-microsoft-365', run: (strapi) => liveMicrosoft365(strapi) },
  { id: '2026-11-wordpress-polylang-slug', run: (strapi) => renameWordPressSlug(strapi) },
  { id: '2026-11-microsoft-365-no-api-key', run: (strapi) => microsoft365NoApiKey(strapi) },
  { id: '2026-11-faq-no-repeats', run: (strapi) => removeRepeatedQuestions(strapi) },
  { id: '2026-11-microsoft-365-questions', run: (strapi) => microsoft365Questions(strapi) },
  { id: '2026-11-language-list-link', run: (strapi) => linkLanguageList(strapi) },
  { id: '2026-11-kotlin-sdk', run: (strapi) => addKotlinSdk(strapi) },
  { id: '2026-11-wpml-acf', run: (strapi) => wpmlAcf(strapi) },
  { id: '2026-11-news-wpml-kotlin', run: (strapi) => addNovemberNews(strapi) },
  { id: '2026-11-kotlin-card', run: (strapi) => addKotlinCard(strapi) },
  { id: '2026-11-editorial-calendar', run: (strapi) => seedCalendar(strapi) },
  { id: '2026-11-swiss-terms', run: (strapi) => swissTermsLive(strapi) },
  { id: '2026-11-guide-titles', run: (strapi) => swissTermsLive(strapi, 'GUIDE_TITLES', 'Guide titles') },
  { id: '2026-11-swiss-text', run: (strapi) => swissTermsLive(strapi, 'TEXT', 'Swiss Standard German in text') },
  { id: '2026-11-wpml-strings', run: (strapi) => wpmlStrings(strapi) },
  { id: '2026-11-wpml-strings-labels', run: (strapi) => swissTermsLive(strapi, WPML_STRINGS_LABELS, 'WPML 1.2 article labels', 'wpml-strings') },
  { id: '2026-11-craft-1-1', run: (strapi) => craft11(strapi) },
  { id: '2026-11-craft-1-1-news', run: (strapi) => addCraft11News(strapi) },
  { id: '2026-11-new-languages-news', run: (strapi) => addNewLanguagesNews(strapi) },
  { id: '2026-11-hubspot-knowledge-base-questions', run: (strapi) => addExtraQuestions(strapi, 'hubspot') },
  { id: '2026-11-hubspot-links-news', run: (strapi) => addNewsArticle(strapi, 'hubspot-links-follow-the-language') },
  {
    id: '2026-11-hubspot-links-beta',
    run: async (strapi) => {
      await replaceInArticle(strapi, 'hubspot-links-follow-the-language', [
        ['Version 1.3 does it for you.', 'Version 1.3 does it for you, as a beta you can turn on in the settings.'],
        ['Supertext for HubSpot is a hosted app, so you already have version 1.3. Both features are on by default and can be switched off under *Settings → Translation*: *Translate the addresses (URLs) of new versions* and *Point links to the translated pages, posts and articles*.', 'Supertext for HubSpot is a hosted app, so you already have version 1.3. Translated web addresses are on by default (*Translate the addresses (URLs) of new versions*). Links that follow the language are a beta for now: turn them on under *Settings → Translation* → *Point links to the translated pages, posts and articles*, and the **Links** tab shows what they do.'],
      ]);
      return updateExtraQuestions(strapi, 'hubspot', [
        {
          question: 'Do internal links point to the translated pages and articles?',
          answer: "Yes, since version 1.3. Links between website pages, landing pages, blog posts and Knowledge Base articles, and from marketing emails to them, point to the version in the same language, in the text and in HubSpot's link fields such as buttons. You can translate in any order: a link to something that isn't translated yet waits and is updated automatically once it is. A list in the app's settings shows every link and the ones still waiting, and lets you keep a link on the original. New versions also get their web address in their language, for example /es/sobre-nosotros for /about-us. [Read more](/en/news/hubspot-links-follow-the-language).",
          to: 'Do internal links point to the translated pages and articles?',
        },
      ]);
    },
  },
  {
    id: '2026-11-hubspot-cost-answer',
    run: (strapi) =>
      updateExtraQuestions(strapi, 'hubspot', [
        {
          question: 'What does a large translation project cost?',
          answer: 'That depends on the volume and the languages. See our [pricing](/en/pricing) or [talk to our sales team](https://www.supertext.com/en/contact).',
          to: 'What does a large translation project cost?',
        },
      ]),
  },
  {
    id: '2026-11-hubspot-links-answer',
    run: (strapi) =>
      updateExtraQuestions(strapi, 'hubspot', [
        {
          question: 'Do internal links point to the translated articles?',
          answer: "Not yet: links are kept as they are, so internal links still point to the original articles and need to be updated in the translations. We're looking into doing this automatically.",
          to: 'Do internal links point to the translated pages and articles?',
        },
      ]),
  },
  {
    id: '2026-11-hubspot-drafts-answer',
    run: (strapi) =>
      updateExtraQuestions(strapi, 'hubspot', [
        {
          question: 'Are translations created as unpublished drafts linked to the original?',
          answer: 'Yes. Each translation is created as an unpublished draft, linked to the original page, post or article. The app never publishes anything and never changes the original.',
          to: 'Are translations created as unpublished drafts linked to the original?',
        },
      ]),
  },
  {
    // Version 1.4: localized screenshots stay on updates, and batches (a new question).
    id: '2026-11-hubspot-1-4-faq',
    run: async (strapi) => {
      await updateExtraQuestions(strapi, 'hubspot', [
        {
          question: 'What happens when the original article changes later?',
          answer: "Translating an article again replaces the whole translated draft, including changes made by hand in HubSpot, such as replaced screenshots; it doesn't translate only the changed parts. With our translation review, texts translated and reviewed before are reused, so your reviewers' corrections carry over. For articles with localized screenshots, we recommend making small changes by hand or translating again before the screenshots are swapped in. We're working on a way to update only what changed.",
          to: 'What happens when the original article changes later?',
        },
      ]);
      return addExtraQuestions(strapi, 'hubspot');
    },
  },
  // Craft CMS 1.3: questions about drafts, images, links, page addresses and translating many entries.
  { id: '2026-11-craft-1-3-faq', run: (strapi) => addExtraQuestions(strapi, 'craft-cms') },
  // WordPress (WPML 1.5, Polylang 1.3): links and localized images.
  { id: '2026-11-wpml-1-5-faq', run: (strapi) => addExtraQuestions(strapi, 'wordpress-wpml') },
  { id: '2026-11-polylang-1-3-faq', run: (strapi) => addExtraQuestions(strapi, 'wordpress-polylang') },
  // HubSpot: the Security and privacy section (access, sessions, data, deleting, protection).
  { id: '2026-11-hubspot-security', run: (strapi) => addSecurity(strapi, 'hubspot') },
  {
    // "Images", not only screenshots.
    id: '2026-11-hubspot-images-answer',
    run: (strapi) =>
      updateExtraQuestions(strapi, 'hubspot', [
        {
          question: 'What happens when the original article changes later?',
          answer: "Translate it again with *Update existing versions*, and the translated drafts are updated. Since version 1.4, localized screenshots stay: an image a translation has of its own is kept as long as the original's image in that place doesn't change. If the original's screenshot is replaced, the translation gets the new one, and the app lists it as *to check* on its Links/Images page. The text is translated again as a whole; with our translation review, texts reviewed before are reused, so your reviewers' corrections carry over. Translating only the changed paragraphs is on our roadmap.",
          to: 'What happens when the original article changes later?',
        },
      ]),
  },
  // Articles about Swiss Standard German and Swiss German: the site's own language versions as examples.
  { id: '2026-11-site-examples', run: addSiteExamples },
  // News titles over 70 characters get a shorter search title.
  { id: '2026-11-short-news-titles', run: shortNewsTitles },
  // The integrations FAQ (November 2026): questions for every integration on one page (/en/faq,
  // linked in the footer); each integration's page keeps the questions about its own system.
  { id: '2026-11-faq-page', run: addFaqPage },
  { id: '2026-11-hubspot-generic-questions', run: removeHubSpotGeneric },
  {
    id: '2026-11-system-questions',
    run: async (strapi) => {
      for (const slug of SYSTEM_QUESTIONS) await addExtraQuestions(strapi, slug);
      return true;
    },
  },
  // After the questions above, so the link stays the last question.
  { id: '2026-11-faq-links', run: addFaqLinks },
  // Example paths in articles that Google mistook for this site's pages (404s in Search Console).
  { id: '2026-12-neutral-example-paths', run: neutralExamplePaths },
  // Footer without the comparison and the Swiss German page.
  { id: '2026-12-footer-links', run: trimFooterLinks },
  { id: '2026-12-supertext-footer', run: supertextFooter },
  // Plan cards lost their plans in every translated language (fixed in translate-site.js).
  { id: '2026-12-relink-plans', run: relinkPlans },
  // Supertext's own Drupal module (API v2): a page next to the drupal.org module, translated by translate-site.js.
  { id: '2026-12-drupal-v2', run: addDrupalV2 },
  // SDK page: links to the packages on Packagist, PyPI and NuGet.
  { id: '2026-12-sdk-package-links', run: sdkPackageLinks },
  // Xperience by Kentico: a new integration, translated by translate-site.js.
  { id: '2026-12-kentico', run: addKentico },
  { id: '2026-12-kentico-nuget', run: kenticoNuget },
  // Umbraco and Orchard Core: on NuGet since 1.2.0 (December 2026).
  { id: '2026-12-dotnet-nuget', run: dotnetNuget },
  // Drupal (API v2): Verification and Optimisation are now "expert review" and "Optimise your review", as on supertext.com.
  { id: '2026-12-drupal-v2-expert-review', run: drupalV2ExpertReview },
  // Webflow (December 2026, in development): its own integration right after Wagtail.
  { id: '2026-12-webflow', run: addWebflow },
  { id: '2026-12-webflow-faq', run: addWebflowFaq },
  { id: '2026-12-webflow-faq-localize-link', run: webflowFaqLocalizeLink },
  { id: '2026-12-webflow-faq-images', run: (strapi) => webflowFaqAnswer(strapi, 'Are images and alt texts translated?', 'Partly.') },
  { id: '2026-12-webflow-kentico-drupal-news', run: (strapi) => addNewsArticle(strapi, 'webflow-kentico-drupal') },
  { id: '2026-12-go-live-check', run: addGoLiveCheck },
  { id: '2026-12-go-live-check-speed', run: (strapi) => goLiveCheckCards(strapi, { Technical: TECHNICAL_V1 }) },
  { id: '2026-12-go-live-check-brotli', run: (strapi) => goLiveCheckCards(strapi, { Technical: TECHNICAL_V2, SEO: SEO_V1 }) },
  { id: '2026-12-go-live-check-publish', run: goLiveCheckPublish },
  { id: '2026-12-go-live-check-diagnose', run: goLiveCheckDiagnose },
  // The three above read the page without its blocks (populate not under `blocks`) and changed nothing.
  { id: '2026-12-website-speed-article', run: (strapi) => addDraftArticle(strapi, 'website-speed') },
  { id: '2026-12-website-speed-publish', run: (strapi) => publishArticle(strapi, 'website-speed', '2026-12-14T07:00:00.000Z', '2026-12-13T19:30:00.000Z') },
  { id: '2026-12-website-speed-title-fr', run: (strapi) => shortNewsTitles(strapi, undefined, { 'website-speed': SHORT_NEWS_TITLES['website-speed'] }) },
  {
    // Supertext helps with multilingual sites, not with other sites' speed.
    id: '2026-12-website-speed-cta',
    run: (strapi) =>
      replaceInArticle(strapi, 'website-speed', [
        ['Do you want to know how fast your own multilingual website is?', 'Do you want to improve your own multilingual website?'],
      ]),
  },
  { id: '2026-12-neutral-de-ch-example-paths', run: neutralDeChExamplePaths },
  { id: '2026-12-go-live-check-cards', run: (strapi) => goLiveCheckCards(strapi, { Technical: [TECHNICAL_V1, TECHNICAL_V2], SEO: SEO_V1 }) },
  // Kentico and Drupal (API v2) use platform.supertext.com's accounts and workspace keys, not supertext.com → Integrations → API.
  // The site examples in the Swiss German articles: German (Switzerland) and German (Germany) only.
  { id: '2026-12-site-examples-five-languages', run: updateSiteExamples },
  { id: '2026-12-platform-key-links', run: (strapi) => replaceInArticle(strapi, 'webflow-kentico-drupal', [[
    'Generate your API key at [supertext.com → Integrations → API](https://www.supertext.com/en/integrations/api) (requires the Admin role). Missing your system?',
    "Generate your API key at [supertext.com → Integrations → API](https://www.supertext.com/en/integrations/api) (requires the Admin role). Xperience by Kentico and Drupal on API v2 use Supertext's platform API instead: [create an account at platform.supertext.com](https://platform.supertext.com/en/signup) and generate a workspace key at [platform.supertext.com → Settings → Integrations → API keys](https://platform.supertext.com/en/settings/integrations). Missing your system?",
  ]]) },
];

/**
 * Plan cards (December 2026): writing a translated page back dropped the relation inside its
 * plan-cards block, so every language but English showed no plans on /pricing. Links each
 * language version's plan cards to the English version's plans in that language (the plans that
 * exist there). Versions with unpublished edits are left alone.
 */
async function relinkPlans(strapi) {
  const { populateAll, linkRelations, toData } = require('./translate-site');
  const docs = strapi.documents(PAGE);
  const plans = strapi.documents('api::service-plan.service-plan');
  const populate = populateAll(strapi, strapi.contentType(PAGE).attributes);
  const attributes = { blocks: strapi.contentType(PAGE).attributes.blocks };
  const locales = (await siteLocales(strapi)).filter((l) => l !== 'en');
  const pages = await docs.findMany({ locale: 'en', status: 'draft', fields: ['documentId'], limit: 500 });
  for (const { documentId } of pages) {
    const source = await docs.findOne({ documentId, locale: 'en', status: 'draft', populate });
    if (!source?.blocks?.some((b) => b.__component === 'blocks.plan-cards' && b.plans?.length)) continue;
    for (const locale of locales) {
      const target = await docs.findOne({ documentId, locale, status: 'draft', populate });
      if (!target?.blocks) continue;
      const live = await docs.findOne({ documentId, locale, status: 'published', fields: ['updatedAt'] });
      if (live && new Date(target.updatedAt) - new Date(live.updatedAt) > 1000) continue;
      const data = linkRelations(strapi, attributes, source, { blocks: toData(target.blocks) }, locale);
      // Only plans that exist in this language.
      for (const block of data.blocks) {
        if (block.__component !== 'blocks.plan-cards' || !Array.isArray(block.plans)) continue;
        const found = await Promise.all(
          block.plans.map((p) => plans.findOne({ documentId: p.documentId, locale, status: 'draft', fields: ['id'] }))
        );
        block.plans = block.plans.filter((_, i) => found[i]);
      }
      await docs.update({ documentId, locale, data });
      if (live) await docs.publish({ documentId, locale });
      strapi.log.info(`[setup] ${documentId} (${locale}): plan cards linked to the plans`);
    }
  }
  return true;
}

/** Supertext's own Drupal module on the API v2 (December 2026, in development): its own integration right after Drupal. */
async function addDrupalV2(strapi) {
  const seed = require('./seed/integrations').find((i) => i.slug === 'drupal-v2');
  const existing = await strapi.documents(INTEGRATION).findFirst({ locale: 'en', status: 'draft', filters: { slug: 'drupal-v2' }, fields: ['id'] });
  if (existing || !seed) return true;
  const drupal = await strapi.documents(INTEGRATION).findFirst({ locale: 'en', filters: { slug: 'drupal' }, fields: ['order'] });
  const order = drupal?.order ? drupal.order + 5 : seed.order;
  await strapi.documents(INTEGRATION).create({ locale: 'en', data: { ...seed, order, blocks: [integrationFaq(seed)] }, status: 'published' });
  strapi.log.info('[setup] Created the Drupal (API v2) integration');
  return true;
}

/**
 * SDK page (December 2026): the PHP, Python and .NET SDKs are on Packagist, PyPI and NuGet. Their cards link to
 * the package pages and the notice no longer says the packages aren't on the registries. English is changed;
 * the machine-translated language versions are queued for the background translation.
 */
async function sdkPackageLinks(strapi) {
  const docs = strapi.documents(PAGE);
  const draft = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug: 'sdk' }, populate: { blocks: blocksPopulate(strapi) } });
  if (!draft) return true;
  const blocks = stripIds(mediaToIds(draft.blocks || []));
  let changed = false;
  for (const block of blocks) {
    if (block.__component === 'blocks.feature-cards') {
      for (const card of block.cards || []) {
        const dir = (card.link?.url || '').match(/\/sdk\/(\w+)$/)?.[1];
        const pkg = dir && PACKAGES[dir];
        if (!pkg || (card.text || '').includes(pkg[1])) continue;
        card.text = (card.text || '').replace(/^(`[^`]+`)/, `$1 ([${pkg[0]}](${pkg[1]}))`);
        changed = true;
      }
    }
    if (block.__component === 'blocks.notice' && (block.text || '').includes(NOTICE_OLD_PACKAGES)) {
      block.text = packagesNotice;
      changed = true;
    }
  }
  if (!changed) return true;
  const live = await docs.findOne({ documentId: draft.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
  const edited = !live || new Date(draft.updatedAt) - new Date(live.updatedAt) > 1000;
  await docs.update({ documentId: draft.documentId, locale: 'en', data: { blocks } });
  if (edited) return true;
  await docs.publish({ documentId: draft.documentId, locale: 'en' });
  const store = strapi.store({ type: 'plugin', name: 'site-setup' });
  const state = (await store.get({ key: 'autoTranslations' })) || {};
  // Every language version again (de, fr and it also where an editor had translated it).
  const { TARGETS } = require('./translate-site');
  for (const locale of TARGETS) {
    const key = `${PAGE}:${draft.documentId}:${locale}`;
    state[key] = 'started';
  }
  await store.set({ key: 'autoTranslations', value: state });
  strapi.log.info('[setup] SDK page: links to Packagist, PyPI and NuGet');
  return true;
}

/** Xperience by Kentico (December 2026, 1.0.0 on NuGet): its own integration right after WordPress (WPML). */
async function addKentico(strapi) {
  const seed = require('./seed/integrations').find((i) => i.slug === 'xperience-by-kentico');
  const existing = await strapi.documents(INTEGRATION).findFirst({ locale: 'en', status: 'draft', filters: { slug: 'xperience-by-kentico' }, fields: ['id'] });
  if (existing || !seed) return true;
  const wpml = await strapi.documents(INTEGRATION).findFirst({ locale: 'en', filters: { slug: 'wordpress-wpml' }, fields: ['order'] });
  const order = wpml?.order ? wpml.order + 5 : seed.order;
  await strapi.documents(INTEGRATION).create({ locale: 'en', data: { ...seed, order, blocks: [integrationFaq(seed)] }, status: 'published' });
  strapi.log.info('[setup] Created the Xperience by Kentico integration');
  return true;
}

/** Webflow (December 2026, in development): its own integration right after Wagtail. */
async function addWebflow(strapi) {
  const seed = require('./seed/integrations').find((i) => i.slug === 'webflow');
  const existing = await strapi.documents(INTEGRATION).findFirst({ locale: 'en', status: 'draft', filters: { slug: 'webflow' }, fields: ['id'] });
  if (existing || !seed) return true;
  const wagtail = await strapi.documents(INTEGRATION).findFirst({ locale: 'en', filters: { slug: 'wagtail' }, fields: ['order'] });
  const order = wagtail?.order ? wagtail.order + 5 : seed.order;
  await strapi.documents(INTEGRATION).create({ locale: 'en', data: { ...seed, order, blocks: [integrationFaq(seed)] }, status: 'published' });
  strapi.log.info('[setup] Created the Webflow integration');
  return true;
}

/** Xperience by Kentico: the description links the package on NuGet (live sites created it without the link). */
async function kenticoNuget(strapi) {
  const seed = require('./seed/integrations').find((i) => i.slug === 'xperience-by-kentico');
  const docs = strapi.documents(INTEGRATION);
  const doc = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug: 'xperience-by-kentico' }, fields: ['description', 'updatedAt'] });
  if (!doc || !seed || (doc.description || '').includes('nuget.org')) return true;
  const description = (doc.description || '').replace('installed from NuGet into', 'installed from [NuGet](https://www.nuget.org/packages/Supertext.Kentico.Xperience.Translation) into');
  if (description === doc.description) return true;
  const live = await docs.findOne({ documentId: doc.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
  const edited = !live || new Date(doc.updatedAt) - new Date(live.updatedAt) > 1000;
  await docs.update({ documentId: doc.documentId, locale: 'en', data: { description } });
  if (edited) return true;
  await docs.publish({ documentId: doc.documentId, locale: 'en' });
  const store = strapi.store({ type: 'plugin', name: 'site-setup' });
  const state = (await store.get({ key: 'autoTranslations' })) || {};
  const { TARGETS } = require('./translate-site');
  for (const locale of TARGETS) {
    const key = `${INTEGRATION}:${doc.documentId}:${locale}`;
    if (['done', 'reviewed'].includes(state[key])) state[key] = 'started';
  }
  await store.set({ key: 'autoTranslations', value: state });
  strapi.log.info('[setup] Xperience by Kentico: NuGet link');
  return true;
}

/**
 * Umbraco and Orchard Core (December 2026, both on NuGet since 1.2.0): the description ends with the
 * seed's sentence linking the package on NuGet. Only English is changed; the other languages are
 * translated again by translate-site.js. Left alone when an editor has unpublished changes.
 */
async function dotnetNuget(strapi) {
  const details = require('./seed/integration-details.json');
  const docs = strapi.documents(INTEGRATION);
  const store = strapi.store({ type: 'plugin', name: 'site-setup' });
  const { TARGETS } = require('./translate-site');
  for (const slug of ['umbraco', 'orchard-core']) {
    const sentence = (details[slug]?.description || '').split('\n').pop().match(/ The (?:package|module) is installed from \[NuGet\][^]*$/)?.[0];
    const doc = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug }, fields: ['description', 'updatedAt'] });
    if (!doc || !sentence || (doc.description || '').includes(sentence.trim())) continue;
    const live = await docs.findOne({ documentId: doc.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
    if (!live || new Date(doc.updatedAt) - new Date(live.updatedAt) > 1000) continue;
    await docs.update({ documentId: doc.documentId, locale: 'en', data: { description: `${(doc.description || '').trimEnd()}${sentence}` } });
    await docs.publish({ documentId: doc.documentId, locale: 'en' });
    const state = (await store.get({ key: 'autoTranslations' })) || {};
    for (const locale of TARGETS) {
      const key = `${INTEGRATION}:${doc.documentId}:${locale}`;
      if (['done', 'reviewed'].includes(state[key])) state[key] = 'started';
    }
    await store.set({ key: 'autoTranslations', value: state });
    strapi.log.info(`[setup] ${slug}: NuGet link`);
  }
  return true;
}

/**
 * Drupal (API v2), December 2026: the module calls its services AI translation and *Expert review*
 * (with *Optimise your review*), as Supertext's own platform does, instead of Verification and
 * Optimisation. Replaces the summary, the three service features, the description and the comparison
 * text when they are still the old seed's; the other languages are translated again. Left alone when
 * an editor has unpublished changes. searchTerms isn't localized: every language row gets the seed's.
 */
async function drupalV2ExpertReview(strapi) {
  const seed = require('./seed/integrations').find((i) => i.slug === 'drupal-v2');
  const details = require('./seed/integration-details.json')['drupal-v2'];
  const builtIn = require('./seed/comparison').builtIn['drupal-v2'];
  const docs = strapi.documents(INTEGRATION);
  const doc = await docs.findFirst({ locale: 'en', status: 'draft', filters: { slug: 'drupal-v2' }, populate: ['features'] });
  if (!doc || !seed || !details) return true;
  const data = {};
  if (doc.summary === 'AI translation, Verification and Optimisation of TMGMT jobs') data.summary = seed.summary;
  if (/Verification, where a Supertext linguist checks/.test(doc.description || '')) data.description = details.description;
  if (builtIn && /a Supertext linguist into/.test(doc.builtInTranslation || '')) data.builtInTranslation = builtIn;
  const FEATURES = {
    'Three services: AI translation, Verification and Optimisation by a Supertext linguist': details.features[1],
    'Price and delivery date at checkout before you order Verification or Optimisation': details.features[2],
    'Optimisation follows your briefing: tone, audience, terms to use or avoid': details.features[3],
  };
  const features = stripIds(doc.features || []);
  let changed = false;
  for (const f of features) if (FEATURES[f.text]) { f.text = FEATURES[f.text]; changed = true; }
  if (changed) data.features = features;
  if (Object.keys(data).length) {
    const live = await docs.findOne({ documentId: doc.documentId, locale: 'en', status: 'published', fields: ['updatedAt'] });
    if (live && new Date(doc.updatedAt) - new Date(live.updatedAt) <= 1000) {
      await docs.update({ documentId: doc.documentId, locale: 'en', data });
      await docs.publish({ documentId: doc.documentId, locale: 'en' });
      const store = strapi.store({ type: 'plugin', name: 'site-setup' });
      const state = (await store.get({ key: 'autoTranslations' })) || {};
      const { TARGETS } = require('./translate-site');
      for (const locale of TARGETS) {
        const key = `${INTEGRATION}:${doc.documentId}:${locale}`;
        if (['done', 'reviewed'].includes(state[key])) state[key] = 'started';
      }
      await store.set({ key: 'autoTranslations', value: state });
      strapi.log.info('[setup] Drupal (API v2): expert review');
    }
  }
  const terms = require('./seed/search-terms.json')['drupal-v2'];
  if (terms) {
    const rows = await strapi.db.query(INTEGRATION).findMany({ where: { slug: 'drupal-v2' }, select: ['id'], limit: 100 });
    for (const row of rows) await strapi.db.query(INTEGRATION).update({ where: { id: row.id }, data: { searchTerms: terms } });
  }
  return true;
}

async function runContentUpdates(strapi) {
  const store = strapi.store({ type: 'plugin', name: 'site-setup' });
  const done = (await store.get({ key: 'contentUpdates' })) || [];
  for (const update of UPDATES) {
    if (done.includes(update.id)) continue;
    try {
      if (await update.run(strapi)) {
        done.push(update.id);
        await store.set({ key: 'contentUpdates', value: done });
        strapi.log.info(`[setup] Applied content update ${update.id}`);
      }
    } catch (error) {
      strapi.log.warn(`[setup] Content update ${update.id} failed: ${error.message}`);
    }
  }
}

module.exports = { neutralDeChPaths, runContentUpdates, integrationFaq, articleCovers, integrationLogos, goLiveCheckCards };
