/**
 * Pages whose links are hidden for the time being: left out of the header and footer menus, whatever
 * the CMS's navigation lists, and their buttons in page content (CMS buttons through CmsLink, the
 * integration pages' "See plans") aren't shown. The pages themselves stay reachable.
 * Empty the list to bring everything back.
 * December 2026: Pricing (`/pricing`).
 */
export const HIDDEN_PATHS = ['/pricing'];

const pathOf = (url) => String(url || '').replace(/^https?:\/\/integrations\.supertext\.com/, '').replace(/^\/[a-z]{2,3}(-[a-z]{2})?(?=\/|$)/i, '').replace(/[?#].*$/, '') || '/';

/** Whether a link (CMS url, with or without language and query) points to a hidden page. */
export const isHiddenLink = (url) => HIDDEN_PATHS.includes(pathOf(url));

/** Menu groups or footer columns without the hidden links (and groups that only were one). */
export function withoutHiddenLinks(groups = []) {
  return groups
    .filter((group) => !(isHiddenLink(group.url) && !group.links?.length))
    .map((group) => ({
      ...group,
      ...(group.url && isHiddenLink(group.url) && { url: null }),
      ...(group.links && { links: group.links.filter((link) => !isHiddenLink(link.url)) }),
    }));
}
