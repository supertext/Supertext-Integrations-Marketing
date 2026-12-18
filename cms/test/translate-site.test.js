'use strict';

// Reviewed wording (seed/translations/<locale>.json) and what restore() puts back after a translation.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { dictionary, TARGETS, INTERFACE_TARGETS } = require('../src/translate-site');

const marks = (text) => (text.match(/\{\w+\}|\]\([^)\s]+\)|https?:\/\/[^\s)"']+|`[^`\n]+`/g) || []).sort();

test('the site is translated into German (Switzerland), French and Italian only', () => {
  assert.deepStrictEqual(TARGETS, ['de', 'fr', 'it']);
  // All three have reviewed interface texts in the website code.
  assert.deepStrictEqual(INTERFACE_TARGETS, []);
  const files = fs.readdirSync(path.join(__dirname, '../src/seed/translations')).map((f) => f.replace(/\.json$/, '')).sort();
  assert.deepStrictEqual(files, ['de', 'fr', 'it']);
});

test('every language has reviewed wording, other locales none', () => {
  for (const locale of TARGETS) assert.ok(Object.keys(dictionary(locale) || {}).length > 100, locale);
  for (const locale of ['en', 'de-DE', 'gsw-u-sd-chzh', 'fr-FR', 'fi']) assert.strictEqual(dictionary(locale), null, locale);
});

test('reviewed wording keeps placeholders, links and code of the English text', () => {
  for (const locale of TARGETS) {
    for (const [english, text] of Object.entries(dictionary(locale))) {
      assert.deepStrictEqual(marks(text), marks(english), `${locale}: ${english.slice(0, 60)}`);
    }
  }
});

test('restore puts back link targets the translation changed, and heading levels', () => {
  const { restoreText } = require('../src/translate-site');
  const english = 'See [the SDK](/en/sdk) and [MCP](/en/integrations/claude-chatgpt-and-copilot).\n\n## Title';
  const translated = 'Lueg [SDK](/sdk), [MCP](/de-de/integrations/claude-chatgpt-und-copilot) und [SDK](/en/sdk).\n\n# Titu';
  assert.strictEqual(
    restoreText(english, translated),
    'Lueg [SDK](/en/sdk), [MCP](/en/integrations/claude-chatgpt-and-copilot) und [SDK](/en/sdk).\n\n## Titu'
  );
});

test('restore puts back placeholders the translation renamed', () => {
  const { restoreText } = require('../src/translate-site');
  assert.strictEqual(restoreText('Support for {system}', 'Soporte para {sistema}'), 'Soporte para {system}');
  assert.strictEqual(restoreText('{system}: {video} (video)', '{vídeo} de {system}'), '{video} de {system}');
  assert.strictEqual(restoreText('{n} of {total}', '{total}: {n}'), '{total}: {n}');
  assert.strictEqual(restoreText('Support for {system}', 'Soporte'), 'Soporte');
});

test('restore joins links the translation broke with a space', () => {
  const { restoreText } = require('../src/translate-site');
  assert.strictEqual(restoreText('Use the [SDKs](/en/sdk).', 'Käytä [SDK:ta] (/en/sdk).'), 'Käytä [SDK:ta](/en/sdk).');
  assert.strictEqual(restoreText('[more](/en/integrations?category=cms)', '[plus](/fr/integrations ?category=cms)'), '[plus](/en/integrations?category=cms)');
  assert.strictEqual(restoreText('Plain [link](/en/sdk)', 'Teksti [1] (katso) [linkki](/en/sdk)'), 'Teksti [1] (katso) [linkki](/en/sdk)');
});

test('reviewed wording pairs list items by address, not by position', () => {
  const { reviewedData } = require('../src/translate-site');
  const link = { label: { type: 'string' }, url: { type: 'string' } };
  const strapi = { components: { 'shared.link': { attributes: link } } };
  const attributes = { links: { type: 'component', repeatable: true, component: 'shared.link' } };
  const source = { links: [{ label: 'Pricing', url: '/en/pricing' }, { label: 'FAQ', url: '/en/faq' }, { label: 'SDK', url: '/en/sdk' }] };
  const target = { links: [{ label: 'Tarifs', url: '/en/pricing' }, { label: 'SDK et guide', url: '/en/sdk' }] };
  const data = reviewedData(strapi, attributes, source, target, {}, true);
  assert.deepStrictEqual(data.links.map((l) => l.label), ['Tarifs', 'FAQ', 'SDK et guide']);
});
