import { normalize } from './normalize.js';

/** Integration categories in the order they are listed (the CMS field's values). */
export const CATEGORIES = ['cms', 'pim', 'ecommerce', 'email', 'design', 'docs', 'support', 'pm', 'code', 'automation', 'language', 'analytics', 'ai'];

// The first group of the list: well-known systems from different categories. One that isn't live
// (any more) is left out. New entries: the integration's slug.
const FEATURED = ['wordpress-wpml', 'typo3', 'shopify', 'microsoft-365', 'strapi', 'claude-chatgpt-and-copilot'];

/** Interface text keys of the groups that are named differently from their category. */
export const CATEGORY_NAMES = { shop: 'hubShop', docs: 'hubDocs' };

/** The id of the group a category's live integrations are in: shops and product catalogues share one. */
export const groupOf = (category) => (category === 'pim' || category === 'ecommerce' ? 'shop' : category);

/**
 * The integrations that exist (live and in development) in the groups of the start page, in order:
 * { id, items, name, text } with the interface text keys of its heading and line. Empty groups are
 * left out; the ones in development close the list, whatever their category.
 */
export function hubGroups(integrations, category) {
  const live = integrations.filter((i) => !i.stage || i.stage === 'live');
  const inGroup = (id) => live.filter((i) => groupOf(i.category) === id);
  const texts = { cms: 'hubCmsText', shop: 'hubShopText', design: 'hubDesignText', docs: 'hubDocsText', ai: 'hubAiText' };
  const ids = category ? [groupOf(category)] : [...new Set(CATEGORIES.map(groupOf))];
  return [
    !category && { id: 'featured', name: 'hubFeatured', text: 'hubFeaturedText', items: FEATURED.map((slug) => live.find((i) => i.slug === slug)).filter(Boolean) },
    ...ids.map((id) => ({ id, name: CATEGORY_NAMES[id] || `category_${id}`, text: texts[id], items: inGroup(id) })),
    { id: 'development', name: 'inDevelopment', text: 'hubDevelopmentText', items: integrations.filter((i) => i.stage === 'in_development' && (!category || i.category === category)) },
  ].filter((group) => group && group.items.length);
}

/** `count` logos for the opening panel: the preferred systems first (in this order), then others from the list. */
export function heroLogos(integrations, preferred, count) {
  const first = preferred.map((slug) => integrations.find((i) => i.slug === slug)).filter(Boolean);
  return [...first, ...integrations.filter((i) => !first.includes(i))].slice(0, count);
}

/** The words of a search: lower case, without accents. */
export const searchTerms = (query) => normalize(query).split(/[\s,]+/).filter(Boolean);

/**
 * What to say when nothing was found: `known` lists the systems not on the page ([name, state, slug],
 * state "live", "roadmap" or "request"). Returns { name, state, slug } of the first one whose name has
 * the words, or only the name as typed.
 */
export function unlisted(query, known = []) {
  const typed = query.trim().replace(/\s+/g, ' ').slice(0, 40);
  const wanted = normalize(typed);
  const match = wanted.length > 2 && known.find(([name]) => normalize(name).includes(wanted));
  return match ? { name: match[0], state: match[1], slug: match[2] } : { name: typed };
}

/**
 * Integrations to point to from one: the same category, live before in development, and among them
 * first the ones that share most of its search words and technology (the other headless CMSs for Strapi).
 */
export function relatedTo(item, integrations, count) {
  const words = (i) => new Set(normalize(`${i.searchTerms || ''},${(i.technology || '').split('·')[0]}`).split(',').map((w) => w.trim()).filter(Boolean));
  const own = words(item);
  const shared = (i) => [...words(i)].filter((w) => own.has(w)).length;
  const live = (i) => (!i.stage || i.stage === 'live' ? 1 : 0);
  return integrations
    .filter((i) => i.category === item.category && i.slug !== item.slug && (live(i) || i.stage === 'in_development'))
    .map((i) => [i, live(i), shared(i)])
    .sort(([, liveA, a], [, liveB, b]) => liveB - liveA || b - a)
    .slice(0, count)
    .map(([i]) => i);
}
