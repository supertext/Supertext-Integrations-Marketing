import Link from 'next/link';
import { integrationHref } from '../IntegrationCard';
import ListSearch from '../ListSearch';
import Mark from '../Mark';
import NoResults from '../NoResults';
import SearchHero from '../SearchHero';
import Split from '../Split';
import { heroLogos } from '@/lib/hub';
import { format, formatLocale, localizeHref } from '@/lib/i18n';
import { knownSystems, searchLabels } from '@/lib/search-labels';
import { getRequestCounts, getRoadmapItems } from '@/lib/strapi';

const LIST_ID = 'list';
const CATEGORIES = ['cms', 'pim', 'ecommerce', 'email', 'design', 'docs', 'support', 'pm', 'code', 'automation', 'language', 'analytics', 'ai'];
const RECENT_DAYS = 120;
const HERO_LOGOS = ['webflow', 'contentful', 'figma', 'sanity', 'mailchimp', 'wix', 'github', 'zendesk', 'n8n', 'sitecore'];
const HERO_PLACES = [[6, 26, 48], [15.5, 30, 74], [24.5, 62, 80], [6.5, 70, 54], [16, 82, 50], [94, 27, 48], [84.5, 30, 76], [75.5, 62, 78], [93, 70, 54], [84, 83, 50]];

const countLabel = (t, n) => (n === 1 ? t.requestCountOne : format(t, 'requestCountMany', { n }));

/** One system in a column: logo, name (leads to its page), a line below it and something on the right. */
function System({ item, note, locale, children }) {
  return (
    <li id={item.slug} data-search={item.searchTerms || ''}>
      <Mark slug={item.slug} name={item.system} logo={item.logoUrl} />
      <div>
        <h3><Link href={integrationHref(item, locale)}>{item.system}</Link></h3>
        <p>{note}</p>
      </div>
      {children}
    </li>
  );
}

/** Other plans than a new system (CMS collection "roadmap items"). */
function Plan({ item, locale }) {
  return (
    <li data-search="">
      <div>
        <h3>{item.url ? <Link href={localizeHref(item.url, locale)}>{item.title}</Link> : item.title}</h3>
        {item.description && <p>{item.description}</p>}
      </div>
    </li>
  );
}

/**
 * The roadmap, with the hero above it: search, then what was just released, what is in development and
 * what comes next, and the systems people can request, most requested first.
 */
export default async function Roadmap({ hero, block, integrations, locale, t }) {
  const requests = block.showRequests !== false;
  const [items, counts] = await Promise.all([getRoadmapItems(locale), requests ? getRequestCounts() : {}]);
  const inStage = (stage) => integrations.filter((i) => i.stage === stage);
  const plans = (phase) => items.filter((i) => i.phase === phase).map((i) => <Plan key={i.documentId} item={i} locale={locale} />);

  const since = Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000;
  const released = block.showReleases === false
    ? []
    : integrations
        .filter((i) => i.stage === 'live' && i.release?.releasedAt && new Date(i.release.releasedAt) >= since)
        .sort((a, b) => new Date(b.release.releasedAt) - new Date(a.release.releasedAt))
        .slice(0, 8);
  const day = new Intl.DateTimeFormat(formatLocale(locale), { day: 'numeric', month: 'long' });
  const category = (item) => t[`category_${item.category}`];
  const note = (item) => (counts[item.slug] > 0 ? `${category(item)} · ${countLabel(t, counts[item.slug])}` : category(item));

  const columns = [
    {
      id: 'released', title: t.roadmapReleased, text: t.roadmapReleasedText,
      list: released.map((item) => (
        <System key={item.slug} item={item} note={format(t, 'versionNumber', { version: item.release.version })} locale={locale}>
          <time dateTime={item.release.releasedAt}>{day.format(new Date(item.release.releasedAt))}</time>
        </System>
      )),
    },
    {
      id: 'now', title: t.roadmapNow, text: t.roadmapNowText,
      list: [...plans('now'), ...inStage('in_development').map((item) => <System key={item.slug} item={item} note={category(item)} locale={locale} />)],
    },
    {
      id: 'next', title: t.roadmapNext, text: t.roadmapNextText,
      list: [...plans('next'), ...inStage('roadmap').map((item) => (
        <System key={item.slug} item={item} note={note(item)} locale={locale}>
          {/* A request for a planned system counts too, and its sender hears when work starts. */}
          <Link className="track-request" href={`/${locale}/support?kind=request&platform=${item.slug}`}>{t.roadmapNeed}<span className="visually-hidden">: {item.system}</span></Link>
        </System>
      ))],
    },
    { id: 'later', title: t.roadmapLater, text: t.roadmapLaterText, list: plans('later') },
  ].filter((column) => column.list.length);

  const byCount = (a, b) => (counts[b.slug] || 0) - (counts[a.slug] || 0);
  const requestable = CATEGORIES
    .map((name) => ({ name, list: inStage('request').filter((i) => i.category === name).sort(byCount) }))
    .filter((group) => group.list.length);
  const title = hero?.title || block.title;
  const text = hero?.subtitle || block.subtitle;

  return (
    <>
      {title && (
        <SearchHero wide title={title} text={text} heading={hero ? 'h1' : 'h2'} places={HERO_PLACES}
          logos={heroLogos(integrations.filter((i) => ['in_development', 'roadmap'].includes(i.stage)), HERO_LOGOS, 10)}
        >
          <ListSearch listId={LIST_ID} locale={locale} labels={searchLabels(t, t.roadmapSearchLabel, t.roadmapSearchPlaceholder)} known={knownSystems(integrations, ['live'])} />
        </SearchHero>
      )}
      <div id={LIST_ID}>
        <NoResults locale={locale} t={t} />
        {columns.length > 0 && (
          <div className="track" data-group="">
            {columns.map((column) => (
              <section key={column.id} className={`track-${column.id}`} data-group="">
                <h2>{column.title}</h2>
                <p>{column.text}</p>
                <ul>{column.list}</ul>
              </section>
            ))}
          </div>
        )}
        {requests && requestable.length > 0 && (
          <div data-group="">
            <Split id="request" title={t.roadmapRequests} text={t.roadmapRequestsText}
              aside={<div className="btn-row"><Link className="btn btn-primary" href={`/${locale}/support?kind=request`}>{t.requestOther}</Link></div>}
            >
              {requestable.map(({ name, list }) => (
                <div key={name} className="request-group" data-group="">
                  <h3>{t[`category_${name}`]}</h3>
                  <ul className="link-list">
                    {list.map((item) => (
                      <li key={item.slug} id={item.slug} data-search={`${category(item)} ${item.searchTerms || ''}`}>
                        <Link href={integrationHref(item, locale)}>{item.system}</Link>
                        {counts[item.slug] > 0 && <small title={countLabel(t, counts[item.slug])}>{counts[item.slug]}</small>}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </Split>
          </div>
        )}
      </div>
    </>
  );
}
