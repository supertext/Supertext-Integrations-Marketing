import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isHiddenLink, withoutHiddenLinks } from '../src/lib/hidden-links.js';

test('pricing links are left out of the menus in every form', () => {
  for (const url of ['/pricing', '/en/pricing', '/de-CH/pricing', '/de-ch/pricing', '/de-DE/pricing?platform=x', 'https://integrations.supertext.com/fr/pricing'])
    assert.ok(isHiddenLink(url), url);
  for (const url of ['/integrations', '/en/sdk', '/en/pricing-faq', 'https://www.supertext.com/en/pricing']) assert.ok(!isHiddenLink(url), url);
  const nav = [{ label: 'Integrations', url: '/integrations', links: [{ url: '/integrations/joomla' }, { url: '/pricing' }] }, { label: 'Pricing', url: '/pricing' }, { label: 'SDK', url: '/sdk' }];
  assert.deepEqual(withoutHiddenLinks(nav).map((g) => g.label), ['Integrations', 'SDK']);
  assert.deepEqual(withoutHiddenLinks(nav)[0].links, [{ url: '/integrations/joomla' }]);
});

test('emptying HIDDEN_PATHS brings the links back', async () => {
  const mod = await import('../src/lib/hidden-links.js');
  const saved = [...mod.HIDDEN_PATHS];
  mod.HIDDEN_PATHS.length = 0;
  assert.ok(!mod.isHiddenLink('/en/pricing'));
  mod.HIDDEN_PATHS.push(...saved);
});
