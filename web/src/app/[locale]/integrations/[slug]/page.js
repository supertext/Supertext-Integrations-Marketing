import { Fragment } from 'react';
import { IN_SUBSCRIPTION } from '@/lib/inSubscription';
import { PLATFORM_ONLY, PLATFORM_OPTION } from '@/lib/platformApi';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isHiddenLink } from '@/lib/hidden-links';
import Blocks from '@/components/Blocks';
import { DEMOS } from '@/components/demos';
import DetailHero from '@/components/DetailHero';
import Facts from '@/components/Facts';
import { Icon } from '@/components/Icons';
import Markdown from '@/components/Markdown';
import IntegrationCard from '@/components/IntegrationCard';
import NewsCard, { articleSystems } from '@/components/NewsCard';
import PlannedIntegration from '@/components/PlannedIntegration';
import Rows from '@/components/Rows';
import Split from '@/components/Split';
import VideoPlayer from '@/components/VideoPlayer';
import { posterFor, youtubeId } from '@/lib/video';
import { getArticles, getIntegration, getIntegrations, getRequestCounts, hasPlugin, imageProps, mediaUrl, translatedLocales } from '@/lib/strapi';
import { ogCard } from '@/lib/og-cards';
import { JsonLd, ORG, SITE_URL, alternates, brandTitle, metaDescription, social, robotsFor, translatedBy } from '@/lib/seo';
import { plainText } from '@/lib/page';
import { faqJsonLd } from '@/lib/page';
import { CATEGORY_NAMES, groupOf, relatedTo } from '@/lib/hub';
import { localizeVersions } from '@/lib/versions';
import { format, isLocale, formatLocale, langTag } from '@/lib/i18n';
import { getStrings } from '@/lib/interface-texts';
import { CLASSIC_ACCOUNT_URL, CLASSIC_KEY_URL, localizeSupertextUrl, neoKeyUrl, neoSignupUrl } from '@/lib/supertextMenu';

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
  // Lead with what people search for ("Shopify AI translation plugin: …") where the summary doesn't name
  // the system; fill short ones from the description text.
  // French puts a (non-breaking) space before the colon.
  const colon = locale === 'fr' ? '\u00a0: ' : ': ';
  const named = (text) => (text && !text.toLowerCase().includes(item.system.toLowerCase()) ? `${format(t, 'integrationTitle', system)}${colon}${text}` : text);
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
  const related = relatedTo(item, all, 3).map((i) => ({ ...i, logoUrl: mediaUrl(i.logo) }));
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
        // A plugin runs inside its system: that is its platform for search engines.
        operatingSystem: item.system,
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
  const main = docs
    ? { href: `${docs}/INSTALLATION.md`, label: item.stage === 'in_development' ? t.installationGuide : t.installPlugin }
    : item.url && { href: item.url, label: linkLabel(item.url, t) };
  const system = { system: item.system };
  const sibling = SIBLINGS[item.slug];
  const demo = DEMOS[item.slug];

  return (
    <>
      <JsonLd data={jsonLd} />
      {faq && <JsonLd data={faq} />}
      <DetailHero
        back={{ href: `/${locale}/integrations#${groupOf(item.category)}`, label: format(t, 'groupIntegrations', { category: t[CATEGORY_NAMES[groupOf(item.category)] || `category_${item.category}`] }) }}
        item={{ ...item, logoUrl: mediaUrl(item.logo) }}
        title={`${t.integrationHeading} ${item.system}`}
        text={item.summary}
        image={screenshot}
      >
        {main && <a className="btn btn-primary" href={main.href} target="_blank" rel="noopener">{main.label}</a>}
        {docs && <a className="btn btn-secondary" href={`${docs}/USER_GUIDE.md`} target="_blank" rel="noopener">{t.userGuide}</a>}
      </DetailHero>
      <Facts
        items={[
          item.stage === 'in_development' && [t.status, <Link key="s" href={`/${locale}/roadmap`}>{t.inDevelopment}</Link>],
          [t.worksWith, localizeVersions(item.supportedVersions, locale)],
          release?.version && [t.statsColVersion, <a key="v" className="quiet" href={release.url} target="_blank" rel="noopener">{release.version}{release.releasedAt && `, ${dateFormat(release.releasedAt, locale)}`}</a>],
          [t.price, IN_SUBSCRIPTION.has(item.slug) ? t.inSubscriptionTitle : item.license ? format(t, 'priceOpenSource', { license: item.license }) : t.free],
          [t.help, (
            <Fragment key="h">
              {item.url && item.url !== main?.href && <a href={item.url} target="_blank" rel="noopener">{linkLabel(item.url, t)}</a>}
              <Link href={`/${locale}/support?platform=${item.slug}`}>{t.supportNav}</Link>
            </Fragment>
          )],
        ]}
      />

      {demo && (
        <Split
          id="try"
          title={t.demoTitle}
          aside={<ol className="steps">{demo.steps.map(([name, text]) => <li key={name}><div><b>{t[name]}</b>{t[text]}</div></li>)}</ol>}
        >
          <demo.Demo />
          <p className="caption">{format(t, 'demoCaption', system)}</p>
        </Split>
      )}
      {item.features?.length > 0 && (
        <Split title={format(t, 'whatItDoes', system)}>
          <Rows items={item.features.map((f) => f.text)} locale={locale} />
        </Split>
      )}
      {item.description && (
        <Split id="how" title={t.howItWorks} text={[item.integrationType, item.technology].filter(Boolean).map((line) => <span key={line} className="line">{line}</span>)}>
          <Markdown locale={locale}>{item.description}</Markdown>
          {sibling && (
            <div className="box">
              <p>{t[`${sibling.key}Text`]}</p>
              <Link className="btn btn-small btn-secondary" href={`/${locale}/integrations/${sibling.slug}`}>{t[`${sibling.key}Link`]}</Link>
            </div>
          )}
        </Split>
      )}
      {videos.length > 0 && (
        <Split id="videos" title={locale === 'en' ? t.videosTitle : `${t.videosTitle} ${t.videoEnglish}`} text={t.videoPrivacy}>
          <div className={`videos${videos.length === 1 ? ' single' : ''}`}>
            {videos.map((v) => (
              <VideoPlayer key={v.id} id={v.id} label={v.label} poster={v.poster} playLabel={t.videoPlay} title={format(t, 'videoFrameTitle', { system: item.system, video: v.label })} />
            ))}
          </div>
        </Split>
      )}
      {item.fileExport && (
        <Split id="files" title={t.filesTeaserTitle}>
          <p className="muted">{format(t, 'filesTeaserText', { formats: localizeVersions(item.fileFormats, locale) })}</p>
          <p><Link href={`/${locale}/integrations/${slug}/files`} className="text-link">{/html/i.test(item.fileFormats || '') ? t.filesTeaserLink : t.filesTeaserLinkXliff}</Link></p>
        </Split>
      )}
      {item.builtInTranslation && (
        <Split id="compared" title={t.comparedWithBuiltIn}>
          <Markdown locale={locale}>{item.builtInTranslation}</Markdown>
          <p><Link href={`/${locale}/compare`} className="text-link">{t.compareLink}</Link></p>
        </Split>
      )}
      {item.security && <Split id="security" title={t.securityTitle}><Markdown locale={locale}>{item.security}</Markdown></Split>}
      {item.aboutSystem && <Split id="about" title={format(t, 'aboutSystem', system)}><Markdown locale={locale}>{item.aboutSystem}</Markdown></Split>}
      <Split id="start" title={t.gettingStarted}>
        {PLATFORM_ONLY.has(item.slug) ? (
          <Markdown locale={locale}>{format(t, 'gettingStartedPlatform', { account: neoSignupUrl(locale), apiKey: neoKeyUrl(locale) })}</Markdown>
        ) : (
          <Markdown locale={locale} classic>{format(t, IN_SUBSCRIPTION.has(item.slug) ? 'gettingStartedSignIn' : 'gettingStartedText', { account: CLASSIC_ACCOUNT_URL, apiKey: CLASSIC_KEY_URL })}</Markdown>
        )}
        {PLATFORM_OPTION.has(item.slug) && (
          <Markdown locale={locale} className="prose more">{format(t, 'gettingStartedPlatformOption', { account: neoSignupUrl(locale), apiKey: neoKeyUrl(locale) })}</Markdown>
        )}
        {IN_SUBSCRIPTION.has(item.slug) ? (
          <div className="box">
            <div><b>{t.inSubscriptionTitle}</b><p>{format(t, 'inSubscriptionText', system)}</p></div>
            <a className="btn btn-small btn-secondary" href={localizeSupertextUrl('https://www.supertext.com/en/subscriptions', locale)} target="_blank" rel="noopener">{t.seeSubscriptions}</a>
          </div>
        ) : (
          <div className="box">
            <div><b>{format(t, 'supportForPlatform', system)}</b><p>{t.supportForPlatformText}</p></div>
            {isHiddenLink('/pricing')
              ? <Link className="btn btn-small btn-secondary" href={`/${locale}/support?platform=${item.slug}`}>{t.supportLink}</Link>
              : <Link className="btn btn-small btn-secondary" href={`/${locale}/pricing?platform=${item.slug}`}>{t.seePlans}</Link>}
          </div>
        )}
      </Split>

      <Blocks blocks={item.blocks} locale={locale} t={t} platform={item.slug} />

      {news.length > 0 && (
        <section className="section" id="news">
          <div className="section-head">
            <h2>{format(t, 'integrationNews', system)}</h2>
            <Link className="arrow-link" href={`/${locale}/news`}>{t.newsAll}<Icon name="arrow" /></Link>
          </div>
          <div className="news-grid">
            {news.map((a) => <NewsCard key={a.slug} article={a} locale={locale} t={t} systems={systems} />)}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="section">
          <h2>{t.moreIntegrations}</h2>
          <div className="card-grid three">
            {related.map((r) => <IntegrationCard key={r.slug} item={r} locale={locale} t={t} />)}
          </div>
        </section>
      )}
    </>
  );
}
