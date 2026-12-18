const { test } = require('node:test');
const assert = require('node:assert/strict');
const integrations = require('../src/seed/integrations');
const { previewPath } = require('../src/preview');

test('seed integrations have unique slugs, valid categories and repos', () => {
  const slugs = integrations.map((i) => i.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  const schema = require('../src/api/integration/content-types/integration/schema.json').attributes;
  for (const i of integrations) {
    assert.ok(schema.category.enum.includes(i.category), i.system);
    assert.ok(schema.stage.enum.includes(i.stage), i.system);
    assert.ok(i.repo === null || /^Supertext\/[\w.-]+$/.test(i.repo), i.system);
    // Systems without a plugin yet have no repo or link.
    assert.ok(i.summary && (i.url || ['roadmap', 'request'].includes(i.stage)), i.system);
  }
});

test('systems without a plugin yet', () => {
  const planned = integrations.filter((i) => ['roadmap', 'request'].includes(i.stage));
  assert.ok(planned.length > 0);
  for (const i of planned) assert.ok(!i.repo && !i.url && i.summary.length <= 90, i.slug);
  // Not the same system twice under another name.
  const names = new Set(integrations.filter((i) => !planned.includes(i)).map((i) => i.slug));
  for (const i of planned) assert.ok(!names.has(i.slug), i.slug);
});

test('preview paths', () => {
  assert.equal(previewPath('api::page.page', { slug: 'home' }, 'de'), '/de-CH');
  assert.equal(previewPath('api::page.page', { slug: 'pricing' }, 'en'), '/en/pricing');
  assert.equal(previewPath('api::integration.integration', { slug: 'strapi' }, 'fr'), '/fr/integrations/strapi');
  assert.equal(previewPath('api::article.article', { slug: 'roadmap' }, 'de'), '/de-CH/news/roadmap');
  assert.equal(previewPath('api::page.page', { slug: 'faq' }, 'it'), '/it/faq');
  assert.equal(previewPath('api::page.page', { slug: 'home' }, undefined), '/en');
  assert.equal(previewPath('api::subscription.subscription', {}, 'en'), null);
});

test('preview of locales the site no longer reads shows the language that replaced them', () => {
  assert.equal(previewPath('api::page.page', { slug: 'home' }, 'de-AT'), '/de-DE');
  assert.equal(previewPath('api::page.page', { slug: 'home' }, 'de-DE'), '/de-DE');
  assert.equal(previewPath('api::page.page', { slug: 'home' }, 'gsw-u-sd-chzh'), '/de-CH');
  assert.equal(previewPath('api::page.page', { slug: 'home' }, 'fr-FR'), '/fr');
  assert.equal(previewPath('api::page.page', { slug: 'home' }, 'fi'), '/en');
});

test('every screenshot source belongs to a seeded integration with a repo', () => {
  const screenshots = require('../src/seed/screenshots');
  const bySlug = new Map(integrations.map((i) => [i.slug, i]));
  for (const [slug, source] of Object.entries(screenshots)) {
    assert.ok(bySlug.get(slug)?.repo, `${slug} has a repo`);
    assert.match(source, /^docs\/[\w./-]+\.(png|jpe?g)$/, slug);
  }
});

test('every seeded plugin has details', () => {
  for (const i of integrations.filter((x) => ['live', 'in_development'].includes(x.stage))) {
    assert.ok(i.technology && i.aboutSystem && i.description, `${i.slug}: technology, about, description`);
    assert.ok(i.features.length >= 3, `${i.slug}: features`);
  }
});

test('every video belongs to a seeded integration with a plugin and is a YouTube id', () => {
  const videos = require('../src/seed/videos');
  const { YOUTUBE_ID } = require('../src/videos');
  const bySlug = new Map(integrations.map((i) => [i.slug, i]));
  for (const [slug, ids] of Object.entries(videos)) {
    assert.ok(bySlug.get(slug)?.repo, `${slug} has a plugin`);
    assert.equal(ids.length, 2, `${slug}: [demo, install]`);
    for (const id of ids) assert.ok(id === null || YOUTUBE_ID.test(id), `${slug}: ${id}`);
  }
});

test('news articles load, have unique slugs and refer to known integrations', () => {
  // A backtick left unescaped in an article's body breaks the whole file (and every news update with it).
  const news = require('../src/seed/news');
  const slugs = news.map((a) => a.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  const known = new Set(integrations.map((i) => i.slug));
  for (const a of news) {
    assert.ok(a.title && a.body && a.excerpt, a.slug);
    for (const s of String(a.systems || '').split(',').filter(Boolean)) assert.ok(known.has(s), `${a.slug}: ${s}`);
  }
  const fs = require('fs');
  assert.ok(fs.existsSync(require('path').join(__dirname, '../src/seed/covers/hubspot-links-follow-the-language.png')));
});

test("news articles fit the CMS's systems field (255 characters)", () => {
  for (const a of require('../src/seed/news')) assert.ok(String(a.systems).length <= 255, `${a.slug}: ${String(a.systems).length}`);
});

test('the Go-Live Check page only uses the page schema\'s blocks and stays out of search until launch', () => {
  const { goLiveCheckPage } = require('../src/seed/go-live-check');
  const schema = require('../src/api/page/content-types/page/schema.json').attributes;
  assert.match(goLiveCheckPage.slug, new RegExp(schema.slug.regex));
  assert.equal(goLiveCheckPage.seo.noIndex, true);
  assert.ok(goLiveCheckPage.seo.metaTitle.length <= 120 && goLiveCheckPage.seo.metaDescription.length <= 320);
  for (const block of goLiveCheckPage.blocks) {
    assert.ok(schema.blocks.components.includes(block.__component), block.__component);
    const attributes = require(`../src/components/${block.__component.replace('.', '/')}.json`).attributes;
    for (const key of Object.keys(block).filter((k) => k !== '__component')) assert.ok(attributes[key], `${block.__component}.${key}`);
    if (block.__component === 'blocks.comparison-table') {
      for (const row of block.rows) assert.equal(row.cells.split('\n').length, block.columns.length, row.label);
    }
  }
});
