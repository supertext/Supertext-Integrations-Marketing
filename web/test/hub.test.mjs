// The start page's groups, the search and what it says when nothing was found (lib/hub.js).
import test from 'node:test';
import assert from 'node:assert';
import { groupOf, heroLogos, hubGroups, relatedTo, searchTerms, unlisted } from '../src/lib/hub.js';
import { knownSystems } from '../src/lib/search-labels.js';

const LIST = [
  { slug: 'typo3', system: 'TYPO3', category: 'cms', stage: 'live' },
  { slug: 'akeneo', system: 'Akeneo', category: 'pim' },
  { slug: 'shopify', system: 'Shopify', category: 'ecommerce', stage: 'live' },
  { slug: 'wix', system: 'Wix', category: 'cms', stage: 'in_development' },
  { slug: 'figma', system: 'Figma', category: 'design', stage: 'roadmap' },
  { slug: 'notion', system: 'Notion', category: 'docs', stage: 'request' },
];
const slugs = (items) => items.map((i) => i.slug);

test('groups: featured first, shops and catalogues together, in development last, the rest not listed', () => {
  const groups = hubGroups(LIST);
  assert.deepStrictEqual(groups.map((g) => g.id), ['featured', 'cms', 'shop', 'development']);
  assert.deepStrictEqual(slugs(groups[0].items), ['typo3', 'shopify']);
  assert.deepStrictEqual(slugs(groups[2].items), ['akeneo', 'shopify']);
  assert.deepStrictEqual(slugs(groups[3].items), ['wix']);
  assert.ok(!groups.flatMap((g) => slugs(g.items)).some((slug) => ['figma', 'notion'].includes(slug)));
});

test('a page with one category shows only that group', () => {
  assert.deepStrictEqual(hubGroups(LIST, 'cms').map((g) => [g.id, slugs(g.items)]), [['cms', ['typo3']], ['development', ['wix']]]);
  assert.strictEqual(groupOf('pim'), 'shop');
  assert.strictEqual(groupOf('cms'), 'cms');
});

test('search words: lower case, without accents', () => {
  assert.deepStrictEqual(searchTerms('  Élan, PHP shop '), ['elan', 'php', 'shop']);
  assert.deepStrictEqual(searchTerms(' '), []);
});

test('nothing found: a known system by its name, else the name as typed', () => {
  const known = knownSystems(LIST, ['roadmap', 'request']);
  assert.deepStrictEqual(known, [['Figma', 'roadmap', 'figma'], ['Notion', 'request', 'notion']]);
  assert.deepStrictEqual(unlisted('figm', known), { name: 'Figma', state: 'roadmap', slug: 'figma' });
  assert.deepStrictEqual(unlisted('  Acme   CMS ', known), { name: 'Acme CMS' });
  assert.deepStrictEqual(unlisted('fi', known), { name: 'fi' }, 'two letters are too few to guess');
  assert.strictEqual(unlisted('x'.repeat(80)).name.length, 40);
});

test('logos of the opening: the preferred ones first, missing ones are skipped', () => {
  assert.deepStrictEqual(slugs(heroLogos(LIST, ['shopify', 'gone', 'typo3'], 3)), ['shopify', 'typo3', 'akeneo']);
});

test('related integrations: same category, similar ones first, in development last', () => {
  const cms = (slug, searchTerms, stage = 'live') => ({ slug, system: slug, category: 'cms', stage, searchTerms });
  const strapi = cms('strapi', 'headless, node');
  const all = [strapi, cms('typo3', 'php'), cms('beta', 'headless, node', 'in_development'), cms('directus', 'headless, node'), cms('planned', 'headless', 'roadmap'), LIST[2]];
  assert.deepStrictEqual(slugs(relatedTo(strapi, all, 3)), ['directus', 'typo3', 'beta']);
});
