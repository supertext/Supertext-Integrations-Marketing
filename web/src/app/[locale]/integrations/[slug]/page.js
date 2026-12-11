import Image from 'next/image';
import { IN_SUBSCRIPTION } from '@/lib/inSubscription';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Blocks from '@/components/Blocks';
import SectionHead from '@/components/blocks/SectionHead';
import Markdown from '@/components/Markdown';
import Mark from '@/components/Mark';
import IntegrationCard from '@/components/IntegrationCard';
import NewsCard, { articleSystems } from '@/components/NewsCard';
import PlannedIntegration from '@/components/PlannedIntegration';
import { Check } from '@/components/Icons';
import VideoPlayer from '@/components/VideoPlayer';
import { posterFor, youtubeId } from '@/lib/video';
import { getArticles, getIntegration, getIntegrations, getRequestCounts, hasPlugin, imageProps, mediaUrl, translatedLocales } from '@/lib/strapi';
import { ogCard } from '@/lib/og-cards';
import { JsonLd, ORG, SITE_URL, alternates, brandTitle, metaDescription, social, robotsFor, translatedBy } from '@/lib/seo';
import { plainText } from '@/lib/page';
import { faqJsonLd } from '@/lib/page';
import { localizeVersions } from '@/lib/versions';
import { ACCOUNT_URL, KEY_PAGE_URL, format, isLocale, formatLocale, langTag } from '@/lib/i18n';
import { getStrings } from '@/lib/interface-texts';

/** The main button's label, by where it leads. */
function linkLabel(url, t) {
  const host = (() => { try { return new URL(url).hostname; } catch { return ''; } })();
  if (host === 'github.com') return t.viewOnGitHub;
  if (host.endsWith('marketplace.microsoft.com')) return t.viewOnMarketplace;
  if (host.endsWith('drupal.org')) return t.viewOnDrupal;
  return t.viewMore;
}

/** Systems with two plugins: each page points to the other one. */
const SIBLINGS = {
  'wordpress-polylang': { slug: 'wordpress-wpml', key: 'siblingWpml' },
  'wordpress-wpml': { slug: 'wordpress-polylang', key: 'siblingPolylang' },
  drupal: { slug: 'drupal-v2', key: 'siblingDrupalV2' },
  'drupal-v2': { slug: 'drupal', key: 'siblingDrupalAi' },
};

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const item = await getIntegration(slug, locale).catch(() => null);
  if (!item) return {};
  const t = await getStrings(locale);
  const planned = !hasPlugin(item);
  // Systems without a plugin yet: their own title and description, about the plugin to come.
  const system = { system: item.system };
  const roadmap = item.stage === 'roadmap';
  const title =
    item.seo?.metaTitle ||
    brandTitle(planned ? format(t, roadmap ? 'plannedMetaTitleRoadmap' : 'plannedMetaTitleRequest', system) : format(t, 'integrationTitle', system));
  // Name the system in the description (summaries often don't), and fill short ones from the description text.
  const named = (text) => (text && !text.toLowerCase().includes(item.system.toLowerCase()) ? `${item.system}: ${text}` : text);
  const firstSentence = (md) => plainText(md || '').match(/^.*?[.!?](\s|$)/)?.[0]?.trim();
  const description = item.seo?.metaDescription
    ? metaDescription([item.seo.metaDescription])
    : planned
      ? metaDescription([format(t, 'plannedMetaDescription', system), format(t, roadmap ? 'plannedMetaRoadmap' : 'plannedMetaRequest', system)])
      : metaDescription([named(item.summary), localizeVersions(item.supportedVersions, locale), firstSentence(item.description)], t.metaTail);
  const alt = alternates(locale, `/integrations/${slug}`, await translatedLocales('/integrations', slug));
  // An image set in the CMS wins; then the plugin's card (its GitHub social preview); then its screenshot.
  const image = mediaUrl(item.seo?.ogImage) || ogCard(item.repo) || mediaUrl(item.screenshot);
  return {
    title: { absolute: title },
    description,
    alternates: alt,
    robots: robotsFor(locale, item.seo?.noIndex),
    ...social({ title, description, path: alt.canonical, locale, image }),
  };
}

const dateFormat = (iso, locale) =>
  new Intl.DateTimeFormat(formatLocale(locale), { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));

export default async function IntegrationPage({ params }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const [item, all] = await Promise.all([getIntegration(slug, locale), getIntegrations(locale)]);
  if (!item) notFound();
  const t = await getStrings(locale);
  // No plugin yet: a page about the plugin to come, with the request button.
  if (!hasPlugin(item)) {
    const counts = await getRequestCounts();
    const cards = all.map((i) => ({ ...i, logoUrl: mediaUrl(i.logo), screenshot: imageProps(i.screenshot) }));
    return <PlannedIntegration item={{ ...item, logoUrl: mediaUrl(item.logo) }} locale={locale} t={t} all={cards} requests={counts[item.slug] || 0} />;
  }
  const listed = all.find((i) => i.slug === slug);
  const release = listed?.release;
  // Demo and install videos (English, on YouTube), shared by all languages.
  const videos = [
    { id: youtubeId(listed?.demoVideo ?? item.demoVideo), label: t.videoDemo, poster: posterFor(slug, 'demo') },
    { id: youtubeId(listed?.installVideo ?? item.installVideo), label: t.videoInstall, poster: posterFor(slug, 'install') },
  ].filter((v) => v.id);
  const related = all.filter((i) => i.category === item.category && i.slug !== slug && hasPlugin(i)).slice(0, 4)
    .map((i) => ({ ...i, logoUrl: mediaUrl(i.logo), screenshot: imageProps(i.screenshot) }));
  // News about this integration: every article that lists it in its systems, newest first.
  const systems = all.map((i) => ({ slug: i.slug, system: i.system, logoUrl: mediaUrl(i.logo), screenshot: imageProps(i.screenshot) }));
  const news = (await getArticles(locale).catch(() => []))
    .filter((a) => articleSystems(a, systems).some((m) => m.slug === slug))
    .slice(0, 3);
  const screenshot = imageProps(item.screenshot);
  const pageUrl = `${SITE_URL}/${locale}/integrations/${slug}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        '@id': `${pageUrl}#software`,
        name: format(t, 'integrationName', { system: item.system }),
        description: item.summary,
        url: pageUrl,
        applicationCategory: 'BusinessApplication',
        applicationSubCategory: 'Translation plugin',
        inLanguage: langTag(locale),
        ...(item.supportedVersions && { softwareRequirements: item.supportedVersions }),
        ...(release?.version && { softwareVersion: release.version }),
        ...(release?.releasedAt && { datePublished: release.releasedAt }),
        ...(item.license && { license: item.license }),
        ...(item.url && { downloadUrl: item.url }),
        ...(screenshot && { screenshot: screenshot.src, image: screenshot.src }),
        ...(item.features?.length && { featureList: item.features.map((f) => f.text) }),
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'CHF' },
        publisher: ORG,
        ...translatedBy(locale),
        dateModified: item.updatedAt,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Supertext', item: `${SITE_URL}/${locale}` },
          { '@type': 'ListItem', position: 2, name: t.allIntegrations, item: `${SITE_URL}/${locale}/integrations` },
          { '@type': 'ListItem', position: 3, name: item.system, item: pageUrl },
        ],
      },
    ],
  };
  const faq = faqJsonLd(item.blocks, locale);
  const docs = item.repo ? `https://github.com/${item.repo}/blob/main/docs` : null;

  return (
    <>
      <JsonLd data={jsonLd} />
      {faq && <JsonLd data={faq} />}
      <section className="hero hero-compact">
        <div className="container">
          <p style={{ marginBottom: 24 }}>
            <Link href={`/${locale}/integrations`} className="btn btn-text">← {t.allIntegrations}</Link>
          </p>
          <div className="integration-hero">
            <Mark slug={item.slug} name={item.system} logo={mediaUrl(item.logo)} large />
            <div style={{ display: 'grid', gap: 16 }}>
              <h1 className="display">
                <span className="h1-kicker">{t.integrationHeading}</span> {item.system}
              </h1>
              <p className="hero-sub">{item.summary}</p>
              <div className="integration-meta">
                {item.stage === 'in_development' ? (
                  <Link href={`/${locale}/roadmap`} className="status dev">{t.inDevelopment}</Link>
                ) : (
                  <span className="status live">{t.stage_live}</span>
                )}
                <span className="tag">{t[`category_${item.category}`]}</span>
                {release?.version && <a className="tag version" href={release.url} target="_blank" rel="noopener">v{release.version}</a>}
              </div>
              {SIBLINGS[item.slug] && (
                <p className="sibling-plugin">
                  {t[`${SIBLINGS[item.slug].key}Text`]}{' '}
                  <Link href={`/${locale}/integrations/${SIBLINGS[item.slug].slug}`}>{t[`${SIBLINGS[item.slug].key}Link`]} →</Link>
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container detail">
          <div style={{ display: 'grid', gap: 24 }}>
            {screenshot && (
              <figure className="screenshot">
                <Image src={screenshot.src} alt={screenshot.alt} width={screenshot.width} height={screenshot.height} sizes="(max-width: 960px) 100vw, 860px" preload fetchPriority="high" />
              </figure>
            )}
            {item.description && (
              <section className="card detail-section">
                <h2>{t.howItWorks}</h2>
                <Markdown locale={locale}>{item.description}</Markdown>
              </section>
            )}
            {videos.length > 0 && (
              <section className="card detail-section">
                <h2 className="video-title">
                  {t.videosTitle}
                  {locale !== 'en' && <span className="video-lang">{t.videoEnglish}</span>}
                </h2>
                <div className={`videos${videos.length === 1 ? ' single' : ''}`}>
                  {videos.map((v) => (
                    <VideoPlayer key={v.id} id={v.id} label={v.label} poster={v.poster} playLabel={t.videoPlay} title={format(t, 'videoFrameTitle', { system: item.system, video: v.label })} />
                  ))}
                </div>
                <p className="video-note">{t.videoPrivacy}</p>
              </section>
            )}
            {item.features?.length > 0 && (
              <section className="card detail-section">
                <h2>{format(t, 'whatItDoes', { system: item.system })}</h2>
                <ul className="check-list">
                  {item.features.map((f, i) => (
                    <li key={f.id ?? i}><Check /><span>{f.text}</span></li>
                  ))}
                </ul>
              </section>
            )}
            {item.aboutSystem && (
              <section className="card detail-section">
                <h2>{format(t, 'aboutSystem', { system: item.system })}</h2>
                <Markdown locale={locale}>{item.aboutSystem}</Markdown>
              </section>
            )}
            {item.fileExport && (
              <section className="card detail-section">
                <h2>{t.filesTeaserTitle}</h2>
                <p>{format(t, 'filesTeaserText', { formats: localizeVersions(item.fileFormats, locale) })}</p>
                <p><Link href={`/${locale}/integrations/${slug}/files`} className="btn btn-text">{/html/i.test(item.fileFormats || '') ? t.filesTeaserLink : t.filesTeaserLinkXliff} →</Link></p>
              </section>
            )}
            {item.builtInTranslation && (
              <section className="card detail-section">
                <h2>{t.comparedWithBuiltIn}</h2>
                <Markdown locale={locale}>{item.builtInTranslation}</Markdown>
                <p><Link href={`/${locale}/compare`} className="btn btn-text">{t.compareLink} →</Link></p>
              </section>
            )}
            {item.security && (
              <section className="card detail-section" id="security">
                <h2>{t.securityTitle}</h2>
                <Markdown locale={locale}>{item.security}</Markdown>
              </section>
            )}
            <div className="notice highlight" style={{ margin: 0, maxWidth: 'none' }}>
              <h2 style={{ fontSize: 20, marginBottom: 8 }}>{t.gettingStarted}</h2>
              <Markdown locale={locale}>{format(t, IN_SUBSCRIPTION.has(item.slug) ? 'gettingStartedSignIn' : 'gettingStartedText', { account: ACCOUNT_URL, apiKey: KEY_PAGE_URL })}</Markdown>
            </div>
          </div>
          <aside className="facts">
            <div className="card">
              <dl>
                <div>
                  <dt>{t.status}</dt>
                  <dd>
                    {item.stage === 'in_development' ? (
                      <><Link href={`/${locale}/roadmap`}>{t.inDevelopment}</Link>{' · '}{t.statusDevText}</>
                    ) : (
                      <>{t.stage_live}{' · '}{t.statusLiveText}</>
                    )}
                  </dd>
                </div>
                {item.integrationType && (<div><dt>{t.typeOfIntegration}</dt><dd>{item.integrationType}</dd></div>)}
                {item.supportedVersions && (<div><dt>{t.supportedVersions}</dt><dd>{localizeVersions(item.supportedVersions, locale)}</dd></div>)}
                {item.technology && (<div><dt>{t.technology}</dt><dd>{item.technology}</dd></div>)}
                {item.license && (<div><dt>{t.license}</dt><dd>{item.license}</dd></div>)}
                {release?.version && (
                  <div>
                    <dt>{t.latestRelease}</dt>
                    <dd><a href={release.url} target="_blank" rel="noopener">v{release.version}</a>{release.releasedAt && ` · ${dateFormat(release.releasedAt, locale)}`}</dd>
                  </div>
                )}
              </dl>
              <div style={{ display: 'grid', gap: 8, marginTop: 20 }}>
                {item.url && <a className="btn btn-primary btn-block" href={item.url} target="_blank" rel="noopener">{linkLabel(item.url, t)}</a>}
                {docs && <a className="btn btn-secondary btn-block" href={`${docs}/INSTALLATION.md`} target="_blank" rel="noopener">{t.installationGuide}</a>}
                {docs && <a className="btn btn-secondary btn-block" href={`${docs}/USER_GUIDE.md`} target="_blank" rel="noopener">{t.userGuide}</a>}
              </div>
            </div>
            <div className="card" style={{ background: 'var(--dark-green)', color: 'var(--solid-white)', borderColor: 'var(--dark-green)', display: 'grid', gap: 12 }}>
              {IN_SUBSCRIPTION.has(item.slug) ? (
                <>
                  <h2 style={{ fontSize: 20 }}>{t.inSubscriptionTitle}</h2>
                  <p style={{ color: '#c9d4d3', fontSize: 14 }}>{format(t, 'inSubscriptionText', { system: item.system })}</p>
                  <a className="btn btn-mint" href={`https://www.supertext.com/${locale}/subscriptions`} target="_blank" rel="noopener">{t.seeSubscriptions}</a>
                </>
              ) : (
                <>
                  <h2 style={{ fontSize: 20 }}>{format(t, 'supportForPlatform', { system: item.system })}</h2>
                  <p style={{ color: '#c9d4d3', fontSize: 14 }}>{t.supportForPlatformText}</p>
                  <Link className="btn btn-mint" href={`/${locale}/pricing?platform=${item.slug}`}>{t.seePlans}</Link>
                </>
              )}
              <Link className="btn btn-text support-link" href={`/${locale}/support?platform=${item.slug}`}>{t.supportLink} →</Link>
            </div>
          </aside>
        </div>
      </section>

      <Blocks blocks={item.blocks} locale={locale} t={t} />

      {news.length > 0 && (
        <section className="section">
          <div className="container">
            <SectionHead title={format(t, 'integrationNews', { system: item.system })} />
            <div className="news-grid">
              {news.map((a) => <NewsCard key={a.slug} article={a} locale={locale} t={t} systems={systems} />)}
            </div>
            <p className="roadmap-link"><Link href={`/${locale}/news`} className="btn btn-text">{t.allNewsLink} →</Link></p>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="section">
          <div className="container">
            <SectionHead title={t.moreIntegrations} subtitle={t[`category_${item.category}`]} />
            <div className="integrations">
              {related.map((r) => <IntegrationCard key={r.slug} item={r} locale={locale} t={t} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
