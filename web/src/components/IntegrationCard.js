import Link from 'next/link';
import Mark from './Mark';

/** Every integration has its page, also the ones without a plugin yet (with the request button). */
export function integrationHref(item, locale) {
  return `/${locale}/integrations/${item.slug}`;
}

/**
 * One integration in a list: logo, name and what it does; the whole card is the link. `search` holds
 * only the words that aren't visible on the card: the search adds the card's text (ListSearch.js).
 */
export default function IntegrationCard({ item, locale, t, search, plain, heading: Heading = 'h3' }) {
  const live = !item.stage || item.stage === 'live';
  return (
    <article className="app-card" data-search={search}>
      <Mark slug={item.slug} name={item.system} logo={item.logoUrl} />
      <div>
        <Heading><Link href={integrationHref(item, locale)}>{item.system}</Link></Heading>
        <p>{item.summary}</p>
      </div>
      {/* The same link once more, above the card's link area, so the button reacts only to a pointer on
          itself; out of the tab order and hidden from screen readers (the name is the link). */}
      {!plain && live && <Link href={integrationHref(item, locale)} className="app-card-action" tabIndex={-1} aria-hidden="true" prefetch={false}>{t.integrate}</Link>}
      {item.stage === 'in_development' && <span className="app-card-note">{t.inDevelopment}</span>}
    </article>
  );
}
