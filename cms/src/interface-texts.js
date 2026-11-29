'use strict';
// The website's interface texts (buttons, labels, form texts) for the languages without a
// reviewed table in the website code. English comes from seed/interface-texts.json, written by
// web/scripts/export-interface-texts.mjs from web/src/lib/i18n.js; the background translation
// (translate-site.js) translates it like any other content. When the English texts change, the
// language versions are translated again (an editor's change to them is replaced then).
const crypto = require('crypto');

const UID = 'api::interface-text.interface-text';

async function syncInterfaceTexts(strapi, targets) {
  const english = require('./seed/interface-texts.json');
  const entries = Object.entries(english).map(([key, text]) => ({ key, text }));
  // nosemgrep: node_sha1 -- change detection of our own seed file, not a security hash
  const hash = crypto.createHash('sha1').update(JSON.stringify(entries)).digest('hex');
  const store = strapi.store({ type: 'plugin', name: 'site-setup' });
  // nosemgrep: node_timing_attack -- compares two hashes of a public seed file, no secret involved
  if ((await store.get({ key: 'interfaceTextsHash' })) === hash) return;

  const docs = strapi.documents(UID);
  const current = await docs.findFirst({ locale: 'en', status: 'draft', fields: ['documentId'] });
  const saved = current
    ? await docs.update({ documentId: current.documentId, locale: 'en', data: { entries } })
    : await docs.create({ locale: 'en', data: { entries } });
  await docs.publish({ documentId: saved.documentId, locale: 'en' });

  // Translate every language version again (the state 'started' makes translate-site replace it).
  const state = (await store.get({ key: 'autoTranslations' })) || {};
  for (const locale of targets) state[`${UID}:${saved.documentId}:${locale}`] = 'started';
  await store.set({ key: 'autoTranslations', value: state });
  await store.set({ key: 'interfaceTextsHash', value: hash });
  strapi.log.info(`[setup] Interface texts: ${entries.length} English texts, translations queued`);
}

module.exports = { syncInterfaceTexts, UID };
