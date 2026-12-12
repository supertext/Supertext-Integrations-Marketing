const { test } = require('node:test');
const assert = require('node:assert/strict');
const { goLiveCheckPage, TECHNICAL_V1, SEO_V1 } = require('../src/seed/go-live-check');
const { goLiveCheckCards } = require('../src/content-updates');

/** A stand-in for strapi.documents() holding one page: the seed with the given card texts. */
function fakeStrapi(texts, { edited = false } = {}) {
  const blocks = JSON.parse(JSON.stringify(goLiveCheckPage.blocks)).map((b, i) => ({ id: i + 1, ...b }));
  const cards = blocks.find((b) => b.title === 'What we check').cards;
  for (const [title, text] of Object.entries(texts)) cards.find((c) => c.title === title).text = text;
  const calls = { update: null, publish: 0, populate: null };
  const page = { documentId: 'd1', updatedAt: edited ? '2026-12-12T12:00:10Z' : '2026-12-12T12:00:00Z', blocks };
  const strapi = {
    log: { info() {} },
    contentType: () => require('../src/api/page/content-types/page/schema.json'),
    components: new Proxy({}, { get: (_, uid) => require(`../src/components/${String(uid).replace('.', '/')}.json`) }),
    documents: () => ({
      findFirst: async ({ populate }) => ((calls.populate = populate), page),
      findOne: async () => ({ updatedAt: '2026-12-12T12:00:00Z' }),
      update: async ({ data }) => (calls.update = data),
      publish: async () => calls.publish++,
    }),
  };
  return { strapi, calls };
}

const seedCard = (title) => goLiveCheckPage.blocks.find((b) => b.title === 'What we check').cards.find((c) => c.title === title).text;

test('Go-Live Check cards: old texts become the current ones, published, whole page populated', async () => {
  const { strapi, calls } = fakeStrapi({ Technical: TECHNICAL_V1, SEO: SEO_V1 });
  await goLiveCheckCards(strapi, { Technical: [TECHNICAL_V1], SEO: SEO_V1 });
  assert.ok(calls.populate.blocks, 'blocks are populated');
  const cards = calls.update.blocks.find((b) => b.title === 'What we check').cards;
  assert.equal(cards.find((c) => c.title === 'Technical').text, seedCard('Technical'));
  assert.equal(cards.find((c) => c.title === 'SEO').text, seedCard('SEO'));
  assert.match(seedCard('SEO'), /Brotli/);
  assert.equal(calls.publish, 1);
  // Other blocks are written back with their nested parts (the package buttons).
  const table = calls.update.blocks.find((b) => b.__component === 'blocks.comparison-table');
  assert.equal(table.columns[0].cta.label, 'Book a call');
});

test('Go-Live Check cards: an edited card or an edited draft is left alone', async () => {
  const mine = fakeStrapi({ Technical: 'Our own wording', SEO: SEO_V1 });
  await goLiveCheckCards(mine.strapi, { Technical: [TECHNICAL_V1], SEO: SEO_V1 });
  const cards = mine.calls.update.blocks.find((b) => b.title === 'What we check').cards;
  assert.equal(cards.find((c) => c.title === 'Technical').text, 'Our own wording');
  const draft = fakeStrapi({ SEO: SEO_V1 }, { edited: true });
  await goLiveCheckCards(draft.strapi, { SEO: SEO_V1 });
  assert.equal(draft.calls.publish, 0, 'unpublished edits: saved, not published');
  const none = fakeStrapi({});
  await goLiveCheckCards(none.strapi, { Technical: [TECHNICAL_V1], SEO: SEO_V1 });
  assert.equal(none.calls.update, null, 'nothing to change');
});
