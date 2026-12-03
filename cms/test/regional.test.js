'use strict';

// Reviewed wording for the regional variants (seed/translations/<locale>.json).
const test = require('node:test');
const assert = require('node:assert');
const { dictionary } = require('../src/translate-site');

const REGIONAL = ['de-DE', 'de-AT', 'fr-FR', 'gsw-u-sd-chzh', 'gsw-u-sd-chbe'];
const marks = (text) => (text.match(/\{\w+\}|\]\([^)\s]+\)|https?:\/\/[^\s)"']+|`[^`\n]+`/g) || []).sort();

test('every regional variant has reviewed wording', () => {
  for (const locale of REGIONAL) assert.ok(Object.keys(dictionary(locale) || {}).length > 100, locale);
  assert.strictEqual(dictionary('en'), null);
});

test('reviewed wording keeps placeholders, links and code of the English text', () => {
  for (const locale of REGIONAL) {
    for (const [english, text] of Object.entries(dictionary(locale))) {
      assert.deepStrictEqual(marks(text), marks(english), `${locale}: ${english.slice(0, 60)}`);
    }
  }
});

test('German (Germany) uses ß and German quotation marks, Swiss spelling only in examples', () => {
  const texts = Object.values(dictionary('de-DE')).join('\n');
  assert.ok(!texts.includes('«'));
  assert.match(texts, /außerdem/);
  assert.doesNotMatch(texts, /\binnert\b/);
  assert.match(texts, /„Straße“ statt „Strasse“/);
});

test('the two Swiss German dialects differ', () => {
  const zurich = dictionary('gsw-u-sd-chzh');
  const bern = dictionary('gsw-u-sd-chbe');
  const shared = Object.keys(zurich).filter((english) => bern[english]);
  const different = shared.filter((english) => zurich[english] !== bern[english] && /\s/.test(english));
  const sentences = shared.filter((english) => /\s/.test(english));
  assert.ok(different.length / sentences.length > 0.6, `${different.length} of ${sentences.length} differ`);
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
