// The CMS's menu and footer in the new top bar and footer line (lib/navigation.js).
import test from 'node:test';
import assert from 'node:assert';
import { footerPages, siteNavigation } from '../src/lib/navigation.js';

const NAVIGATION = [
  { label: 'Integrations', url: '/integrations', links: [{ label: 'CMS', url: '/integrations?category=cms' }, { label: 'Roadmap', url: '/roadmap' }] },
  { label: 'SDK', url: '/sdk', links: [{ label: 'API documentation', url: 'https://www.supertext.com/en/documentation/api' }, { label: 'Again', url: '/sdk' }] },
  { label: 'More', links: [{ label: 'API', url: 'https://www.supertext.com/en/documentation/api' }] },
];

test('the menu: pages of the groups, then nested pages; category links stay out, other sites apart', () => {
  const { pages, external } = siteNavigation(NAVIGATION);
  assert.deepStrictEqual(pages.map((p) => p.url), ['/integrations', '/sdk', '/roadmap']);
  assert.deepStrictEqual(external, [{ label: 'API documentation', url: 'https://www.supertext.com/en/documentation/api' }]);
  assert.deepStrictEqual(siteNavigation(undefined), { pages: [], external: [] });
});

test('the footer has every page the menu lacks, once', () => {
  const columns = [
    { title: 'A', links: [{ label: 'SDK', url: '/sdk' }, { label: 'FAQ', url: '/faq' }] },
    { title: 'B', links: [{ label: 'FAQ', url: '/faq' }, { label: 'Statistics', url: '/statistics' }, { label: 'Empty' }] },
  ];
  assert.deepStrictEqual(footerPages(columns, siteNavigation(NAVIGATION)).map((l) => l.label), ['FAQ', 'Statistics']);
});
