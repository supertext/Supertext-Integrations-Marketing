'use strict';

// Translation of the site into its other languages with the Supertext plugin.
// Runs in the background after start-up (translating takes a while and must not hold up the
// health check). Each entry and language is translated once: a published language version
// that wasn't made here (an editor's translation) is never touched; unpublished drafts are replaced. Progress is kept in
// the CMS store, so a restart carries on where it stopped. Turn it off with AUTO_TRANSLATE=false.
//
// The plugin translates every text field, so afterwards the parts that must stay as they are
// get the English value back: slugs, link targets, code blocks and inline code.

// The languages the website reads besides English: German (Switzerland), the site's /de-CH/ and
// the source of its /de-DE/, French and Italian. The locales used before December 2026 (de-DE,
// de-AT, gsw-…, fr-FR, bg, cs, da, el, es, fi) are no longer translated.
const TARGETS = ['de', 'fr', 'it'];
// Interface texts: German (Switzerland), French (Switzerland) and Italian have reviewed tables in
// the website code, so only languages without one need them translated (none at the moment).
const REVIEWED_INTERFACE = new Set(['de', 'fr', 'it']);
/** The languages the interface texts are translated into. */
const INTERFACE_TARGETS = TARGETS.filter((l) => !REVIEWED_INTERFACE.has(l));
// Service plans before pages: a pricing page's plan cards link to the plans in its own language.
const TYPES = ['api::interface-text.interface-text', 'api::global.global', 'api::service-plan.service-plan', 'api::page.page', 'api::integration.integration', 'api::roadmap-item.roadmap-item', 'api::article.article'];
const KEEP = new Set(['slug', 'url', 'key']);
// Pages that stay English only for now (not launched yet): never translated in the background.
const ENGLISH_ONLY_PAGES = new Set(['go-live-check']);
const SKIP = new Set(['id', 'documentId', 'locale', 'createdAt', 'updatedAt', 'publishedAt', 'createdBy', 'updatedBy', 'localizations']);

/**
 * Populate everything: components, dynamic zones and media, nested, and the relations inside
 * components (documentId and locale only: the plans of a plan-cards block), so that writing a
 * dynamic zone back keeps them. Top-level relations are never written back here.
 */
function populateAll(strapi, attributes, depth = 0) {
  const populate = {};
  for (const [name, attribute] of Object.entries(attributes)) {
    if (attribute.type === 'media') populate[name] = true;
    else if (attribute.type === 'relation' && depth > 0) populate[name] = { fields: ['documentId', 'locale'] };
    else if (attribute.type === 'component' && depth < 5) {
      const nested = populateAll(strapi, strapi.components[attribute.component].attributes, depth + 1);
      populate[name] = Object.keys(nested).length ? { populate: nested } : true;
    } else if (attribute.type === 'dynamiczone' && depth < 5) {
      populate[name] = {
        on: Object.fromEntries(
          attribute.components.map((uid) => {
            const nested = populateAll(strapi, strapi.components[uid].attributes, depth + 1);
            return [uid, Object.keys(nested).length ? { populate: nested } : true];
          })
        ),
      };
    }
  }
  return populate;
}

/** Puts back the nth match of `pattern` from the source, when both texts have the same number. */
function restoreMatches(source, target, pattern) {
  const original = source.match(pattern) || [];
  if (!original.length || (target.match(pattern) || []).length !== original.length) return target;
  let index = 0;
  return target.replace(pattern, () => original[index++]);
}

/** Edit distance, for matching a mangled link target to the original (short strings only). */
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

const LINK = /\]\(([^)\s]+)\)/g;

/**
 * A link target the English text doesn't have was changed by the translation (a slug translated,
 * the language segment dropped): it gets the most similar target of the English text. Runs when
 * the number of links differs, so restoreMatches couldn't put them back in order.
 */
function restoreLinkTargets(source, target) {
  const original = [...source.matchAll(LINK)].map((m) => m[1]);
  if (!original.length) return target;
  const known = new Set(original);
  return target.replace(LINK, (whole, href) => {
    if (known.has(href)) return whole;
    const best = original.reduce((a, b) => (distance(href, b) < distance(href, a) ? b : a));
    return `](${best})`;
  });
}

/** Heading levels (# … ######) come back from the English text when both have the same headings. */
function restoreHeadings(source, target) {
  const pattern = /^(#{1,6})(?= )/gm;
  return restoreMatches(source, target, pattern);
}

/**
 * A space the translation put into a Markdown link breaks it: `[SDK] (/en/sdk)` and
 * `[more](/en/integrations ?category=cms)` are joined again. Only where English has links too.
 */
function joinLinks(source, target) {
  if (!source.match(LINK)) return target;
  return target
    .replace(/\][ \t\u00a0]+\((?=(?:\/|https?:\/\/|mailto:|#)[^)\n]*\))/g, '](')
    .replace(/\]\(([^)\s]+)[ \t\u00a0]+([?#][^)\s]+)\)/g, ']($1$2)');
}

/**
 * Placeholders ({system}, {n}) the translation renamed ({sistema}) get their English name back:
 * with one unknown and one missing it is clear which, with more they are taken in order. A text
 * that lost a placeholder altogether stays as it is (the website then shows the English text).
 */
function restorePlaceholders(source, target) {
  const original = source.match(/\{\w+\}/g);
  if (!original) return target;
  const pattern = /\{[^{}\n]{1,40}\}/g;
  const found = target.match(pattern) || [];
  const missing = original.filter((name) => !found.includes(name));
  const unknown = found.filter((name) => !original.includes(name));
  if (!missing.length || missing.length !== unknown.length) return target;
  return target.replace(pattern, (name) => (original.includes(name) ? name : missing.shift()));
}

/** Code, link targets, heading levels and placeholders come back from the English text. */
function restoreText(source, target) {
  let text = restoreMatches(source, target, /```[\s\S]*?```/g);
  text = restoreMatches(source, text, /`[^`\n]+`/g);
  text = joinLinks(source, text);
  text = restoreMatches(source, text, /\]\([^)\s]+\)/g);
  text = restoreLinkTargets(source, text);
  text = restoreHeadings(source, text);
  text = restorePlaceholders(source, text);
  return text;
}

/** Walks source and translation side by side and restores what must not change. */
function restore(source, target) {
  if (Array.isArray(source) && Array.isArray(target)) {
    return target.map((item, i) => restore(source[i], item));
  }
  if (source && target && typeof source === 'object' && typeof target === 'object') {
    const out = { ...target };
    for (const [key, value] of Object.entries(target)) {
      if (KEEP.has(key) && typeof source[key] === 'string') out[key] = source[key];
      else if (typeof value === 'string' && typeof source[key] === 'string') out[key] = restoreText(source[key], value);
      else out[key] = restore(source[key], value);
    }
    return out;
  }
  return target;
}

/** Populated content → data the Document Service accepts (no ids, media as ids). */
function toData(value) {
  if (Array.isArray(value)) return value.map(toData);
  if (value && typeof value === 'object') {
    if (value.mime && value.url) return value.id;
    // A related document (relation inside a component): the reference only.
    if (typeof value.documentId === 'string' && !value.__component) {
      return value.locale ? { documentId: value.documentId, locale: value.locale } : { documentId: value.documentId };
    }
    return Object.fromEntries(Object.entries(value).filter(([k]) => k !== 'id').map(([k, v]) => [k, toData(v)]));
  }
  return value;
}

/**
 * Relations inside components (the plans of a plan-cards block) that `data` lacks get the English
 * version's, pointing at the same documents in `locale`. Updating a dynamic zone replaces its
 * components, so a relation left out is lost: until December 2026 every translated pricing page
 * lost its plans this way. Walks `data` alongside the English `source`, item by item.
 */
function linkRelations(strapi, attributes, source, data, locale) {
  if (!source || !data) return data;
  for (const [name, attribute] of Object.entries(attributes)) {
    if (SKIP.has(name)) continue;
    const src = source[name];
    if (attribute.type === 'relation') {
      const current = data[name];
      if (Array.isArray(src) && src.length && !(Array.isArray(current) && current.length)) {
        data[name] = src.map((item) => ({ documentId: item.documentId, locale }));
      } else if (src && !Array.isArray(src) && src.documentId && !current) {
        data[name] = { documentId: src.documentId, locale };
      }
    } else if (attribute.type === 'component' && src && data[name]) {
      const attrs = strapi.components[attribute.component].attributes;
      if (attribute.repeatable) {
        if (Array.isArray(src) && Array.isArray(data[name]) && src.length === data[name].length) {
          data[name].forEach((item, i) => linkRelations(strapi, attrs, src[i], item, locale));
        }
      } else linkRelations(strapi, attrs, src, data[name], locale);
    } else if (attribute.type === 'dynamiczone' && Array.isArray(src) && Array.isArray(data[name])) {
      data[name].forEach((item, i) => {
        if (src[i]?.__component === item?.__component) linkRelations(strapi, strapi.components[item.__component].attributes, src[i], item, locale);
      });
    }
  }
  return data;
}

async function translateEntry(strapi, uid, documentId, locale) {
  const model = strapi.contentType(uid);
  const [result] = await strapi.plugin('supertext').service('translator').translate({
    uid,
    documentId,
    sourceLocale: 'en',
    targetLocales: [locale],
  });
  if (result?.status === 'error') {
    const error = new Error(result.error);
    error.code = result.code;
    throw error;
  }
  const populate = populateAll(strapi, model.attributes);
  const documents = strapi.documents(uid);
  const [source, target] = await Promise.all([
    documents.findOne({ documentId, locale: 'en', status: 'draft', populate }),
    documents.findOne({ documentId, locale, status: 'draft', populate }),
  ]);
  const fixed = restore(source, target);
  const data = {};
  for (const [name, attribute] of Object.entries(model.attributes)) {
    if (SKIP.has(name) || attribute.type === 'relation') continue;
    // Shared fields (slug, category …) are the same in every language; Strapi wants them on each save.
    const value = attribute.pluginOptions?.i18n?.localized === false ? source[name] : fixed[name];
    if (value !== undefined) data[name] = toData(value);
  }
  linkRelations(strapi, model.attributes, source, data, locale);
  await documents.update({ documentId, locale, data });
  // Publish the language version when the English one is published.
  const published = await documents.findOne({ documentId, locale: 'en', status: 'published', fields: ['id'] });
  if (published) await documents.publish({ documentId, locale });
}

/**
 * Reviewed wording (seed/translations/<locale>.json: English text → translation, written by
 * translators) replaces the machine translation text by text, matched by the English original.
 * Texts without a reviewed version keep the machine translation. Returns the localized data.
 */
/**
 * The translated item that belongs to an English item of a repeatable component: the one with the
 * same key or address (url, key, slug), else the one at the same position when both lists are
 * equally long. When the English list gained or lost items since the translation (a footer link
 * added in between), position would pair an item with its neighbour's translation.
 */
function matchingItem(item, index, source, target) {
  if (!Array.isArray(target)) return null;
  for (const field of ['key', 'url', 'slug']) {
    if (item?.[field] !== undefined && item[field] !== null) return target.find((t) => t?.[field] === item[field]) || null;
  }
  return source.length === target.length ? target[index] : null;
}

function reviewedData(strapi, attributes, source, target, dict, top = true) {
  const data = {};
  for (const [name, attribute] of Object.entries(attributes)) {
    if (SKIP.has(name) || attribute.type === 'relation') continue;
    const src = source?.[name];
    const tgt = target?.[name];
    if (src === undefined || src === null) {
      if (src === null) data[name] = null;
      continue;
    }
    if (top && attribute.pluginOptions?.i18n?.localized === false) data[name] = toData(src);
    else if (['string', 'text', 'richtext'].includes(attribute.type)) {
      data[name] = KEEP.has(name) ? src : dict[src] ?? (typeof tgt === 'string' && tgt ? tgt : src);
    } else if (attribute.type === 'component') {
      const attrs = strapi.components[attribute.component].attributes;
      data[name] = attribute.repeatable
        ? src.map((item, i) => reviewedData(strapi, attrs, item, matchingItem(item, i, src, tgt), dict, false))
        : reviewedData(strapi, attrs, src, tgt, dict, false);
    } else if (attribute.type === 'dynamiczone') {
      data[name] = src.map((item, i) => ({
        __component: item.__component,
        ...reviewedData(strapi, strapi.components[item.__component].attributes, item, tgt?.[i]?.__component === item.__component ? tgt[i] : null, dict, false),
      }));
    } else data[name] = toData(src);
  }
  return data;
}

async function applyReviewed(strapi, uid, documentId, locale, dict) {
  const model = strapi.contentType(uid);
  const populate = populateAll(strapi, model.attributes);
  const documents = strapi.documents(uid);
  const [source, target] = await Promise.all([
    documents.findOne({ documentId, locale: 'en', status: 'draft', populate }),
    documents.findOne({ documentId, locale, status: 'draft', populate }),
  ]);
  if (!source || !target) return false;
  const data = linkRelations(strapi, model.attributes, source, reviewedData(strapi, model.attributes, source, target, dict), locale);
  await documents.update({ documentId, locale, data });
  const published = await documents.findOne({ documentId, locale: 'en', status: 'published', fields: ['id'] });
  if (published) await documents.publish({ documentId, locale });
  return true;
}

/** Reviewed wording for a locale (seed/translations/<locale>.json), or null when there is none. */
const dictionary = (locale) => {
  if (!TARGETS.includes(locale)) return null;
  try {
    return require(`./seed/translations/${locale}.json`);
  } catch {
    return null;
  }
};

/** Machine translations made here get the reviewed wording (once; unpublished edits are left alone). */
async function reviewTranslations(strapi, state, save) {
  let reviewed = 0;
  for (const [key, value] of Object.entries(state)) {
    if (value !== 'done') continue;
    const parts = key.split(':'); // api::type.type:documentId:locale
    const locale = parts.pop();
    if (!dictionary(locale)) continue;
    const documentId = parts.pop();
    const uid = parts.join(':');
    const target = await strapi.documents(uid).findOne({ documentId, locale, status: 'draft', fields: ['updatedAt'] });
    const live = await strapi.documents(uid).findOne({ documentId, locale, status: 'published', fields: ['updatedAt'] });
    if (target && live && new Date(target.updatedAt) - new Date(live.updatedAt) > 1000) continue; // an editor is working on it
    try {
      if (await applyReviewed(strapi, uid, documentId, locale, dictionary(locale))) reviewed++;
      state[key] = 'reviewed';
      await save();
    } catch (error) {
      strapi.log.warn(`[translate] Reviewed wording for ${key}: ${error.message}`);
    }
  }
  if (reviewed) strapi.log.info(`[translate] Applied the reviewed wording to ${reviewed} language versions`);
}

async function translateSite(strapi) {
  if (process.env.AUTO_TRANSLATE === 'false' || !strapi.plugin('supertext')) return;
  const store = strapi.store({ type: 'plugin', name: 'site-setup' });
  const state = (await store.get({ key: 'autoTranslations' })) || {};
  const save = () => store.set({ key: 'autoTranslations', value: state });
  let translated = 0;
  // Reviewed wording for what is translated already first (quick, no API calls), then the rest.
  await reviewTranslations(strapi, state, save);
  if (!strapi.plugin('supertext').service('translator').status().configured) return;

  for (const uid of TYPES) {
    const isPage = uid === 'api::page.page';
    const entries = await strapi.documents(uid).findMany({ locale: 'en', status: 'draft', fields: isPage ? ['documentId', 'slug'] : ['documentId'], limit: 500 });
    for (const { documentId, slug } of entries) {
      if (isPage && ENGLISH_ONLY_PAGES.has(slug)) continue;
      // Language versions that are live already (published) are an editor's translation.
      const live = new Set(
        (await strapi.db.query(uid).findMany({ where: { documentId, publishedAt: { $notNull: true } }, select: ['locale'] })).map(
          (row) => row.locale
        )
      );
      for (const locale of TARGETS) {
        if (uid === 'api::interface-text.interface-text' && REVIEWED_INTERFACE.has(locale)) continue;
        const key = `${uid}:${documentId}:${locale}`;
        if (['done', 'reviewed', 'skipped'].includes(state[key])) continue;
        // Published already and not started here: an editor's translation, leave it.
        // (An unpublished draft was never live and is replaced.)
        if (live.has(locale) && state[key] !== 'started') {
          state[key] = 'skipped';
          await save();
          continue;
        }
        state[key] = 'started';
        await save();
        try {
          await translateEntry(strapi, uid, documentId, locale);
          state[key] = 'done';
          // Reviewed wording right away, so the page is right before the whole run ends.
          const dict = dictionary(locale);
          if (dict && (await applyReviewed(strapi, uid, documentId, locale, dict))) state[key] = 'reviewed';
          await save();
          translated++;
        } catch (error) {
          strapi.log.warn(`[translate] ${uid} ${documentId} → ${locale}: ${error.message}`);
          // Out of credit or no key: stop for now, the next start carries on.
          if (['limitExceeded', 'notConfigured', 'authentication_failure'].includes(error.code)) return;
        }
      }
    }
  }
  if (translated) strapi.log.info(`[translate] Translated ${translated} language versions`);
  await reviewTranslations(strapi, state, save);
}

module.exports = { TARGETS, ENGLISH_ONLY_PAGES, INTERFACE_TARGETS, populateAll, linkRelations, toData, translateSite, restore, restoreText, reviewedData, applyReviewed, dictionary };
