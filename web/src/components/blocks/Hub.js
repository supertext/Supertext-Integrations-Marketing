import Link from 'next/link';
import { Icon } from '../Icons';
import IntegrationCard from '../IntegrationCard';
import ListSearch from '../ListSearch';
import NoResults from '../NoResults';
import ScrollSpy from '../ScrollSpy';
import SearchHero from '../SearchHero';
import { heroLogos, hubGroups } from '@/lib/hub';
import { knownSystems, searchLabels } from '@/lib/search-labels';
import { normalize } from '@/lib/normalize';

const LIST_ID = 'list';
const HERO_LOGOS = ['umbraco', 'adobe-indesign', 'wordpress-wpml', 'contao', 'strapi', 'typo3', 'shopify', 'microsoft-365', 'hubspot', 'drupal'];
const ICONS = { featured: 'featured', cms: 'cms', shop: 'shop', design: 'design', docs: 'docs', ai: 'ai', development: 'clock', support: 'support', email: 'news', code: 'sdk' };

/** The words a card is found by beyond its visible text. */
const searchText = (i) => normalize([i.supportedVersions, i.integrationType, i.technology, i.searchTerms].filter(Boolean).join(' '));

/**
 * The integrations (CMS block "integration grid", with the hero above it): search, categories and the
 * cards, rendered on the server. With `block.category` only that category, without search and menu.
 */
export default function Hub({ hero, block, integrations, locale, t }) {
  const category = block.category && block.category !== 'all' ? block.category : null;
  const groups = hubGroups(integrations, category);
  const menu = !category && block.showFilters !== false;
  const search = !category && block.showSearch !== false;
  const title = hero?.title || block.title;
  return (
    <>
      {title && (
        <SearchHero title={title} text={hero?.subtitle || block.subtitle} logos={heroLogos(integrations.filter((i) => !i.stage || i.stage === 'live'), HERO_LOGOS, 10)} heading={hero ? 'h1' : 'h2'}>
          {search && <ListSearch listId={LIST_ID} locale={locale} labels={searchLabels(t, t.searchLabel, t.searchPlaceholder)} known={knownSystems(integrations, ['roadmap', 'request'])} />}
        </SearchHero>
      )}
      <div className={menu ? 'hub' : 'hub hub-plain'} id={LIST_ID}>
        {menu && (
          <div>
            <nav className="hub-nav" id="categories" aria-label={t.categories}>
              {groups.map((group, i) => (
                <a key={group.id} href={`#${group.id}`} aria-current={i === 0 ? 'true' : undefined}>
                  <Icon name={ICONS[group.id] || 'integrations'} />
                  {t[group.name]}
                  <em>{group.items.length}</em>
                </a>
              ))}
            </nav>
            <ScrollSpy navId="categories" />
          </div>
        )}
        <div className="hub-list">
          {groups.map((group) => (
            <section key={group.id} className="hub-group" id={group.id} data-group="">
              <h2>{t[group.name]}</h2>
              {group.text && <p>{t[group.text]}</p>}
              <div className="card-grid">
                {group.items.map((item) => (
                  <IntegrationCard key={item.slug} item={item} locale={locale} t={t} search={group.id === 'featured' ? undefined : searchText(item)} />
                ))}
              </div>
            </section>
          ))}
          <NoResults locale={locale} t={t} />
          <div className="callouts" data-when-found="">
            <div>
              <div>{t.missingTitle}<p>{t.missingText}</p></div>
              <Link className="btn btn-small" href={`/${locale}/support?kind=request`}>{t.missingCta}</Link>
            </div>
            <div>
              <div>{t.sdkCardTitle}<p>{t.sdkCardText}</p></div>
              <Link className="btn btn-small" href={`/${locale}/sdk`}>{t.sdkCardCta}</Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
