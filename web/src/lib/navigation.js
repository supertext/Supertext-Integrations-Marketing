import { withoutHiddenLinks } from './hidden-links.js';

const pathOf = (url) => String(url || '').replace(/[?#].*$/, '');
const isOwn = (url) => /^\/(?!\/)/.test(String(url || ''));

/**
 * The CMS's navigation (groups with nested links) as the flat menu of the top bar: every group with a
 * page of its own, then the nested pages that aren't in it yet (the roadmap). Links into a page
 * (?category=cms) stay out: that page has its own menu for them. `external` are the nested links to
 * other sites (API documentation, GitHub), shown in the drawer on small screens and in the footer.
 */
export function siteNavigation(navigation) {
  const groups = withoutHiddenLinks(navigation || []);
  const pages = groups.filter((g) => isOwn(g.url)).map(({ label, url }) => ({ label, url: pathOf(url) }));
  const external = [];
  for (const link of groups.flatMap((g) => g.links || [])) {
    const known = (list) => list.some((l) => l.url === link.url);
    if (!isOwn(link.url)) {
      if (!known(external)) external.push({ label: link.label, url: link.url });
    } else if (pathOf(link.url) === link.url && !known(pages)) {
      pages.push({ label: link.label, url: link.url });
    }
  }
  return { pages, external };
}

/** The footer's pages (CMS footer columns) that the menu doesn't have, each once. */
export function footerPages(columns, { pages, external }) {
  const seen = new Set([...pages, ...external].map((l) => l.url));
  return withoutHiddenLinks(columns || [])
    .flatMap((column) => column.links || [])
    .filter((link) => link.url && !seen.has(link.url) && seen.add(link.url))
    .map(({ label, url }) => ({ label, url }));
}
