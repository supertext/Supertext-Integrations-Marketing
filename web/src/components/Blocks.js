import { Suspense } from 'react';
import Hero from './blocks/Hero';
import FeatureCards from './blocks/FeatureCards';
import UseCase from './blocks/UseCase';
import ComparisonTable from './blocks/ComparisonTable';
import Faq from './blocks/Faq';
import CtaBand from './blocks/CtaBand';
import RichText from './blocks/RichText';
import Markdown from './Markdown';
import Notice from './blocks/Notice';
import LogoStrip from './blocks/LogoStrip';
import Hub from './blocks/Hub';
import SdkHero, { isSdkList } from './blocks/SdkHero';
import SdkList from './blocks/SdkList';
import PlanCards from './blocks/PlanCards';
import Roadmap from './blocks/Roadmap';
import Statistics from './blocks/Statistics';
import { heroLogos } from '@/lib/hub';
import { format } from '@/lib/i18n';
import { sections } from '@/lib/rich-text';
import { getIntegrations, mediaUrl } from '@/lib/strapi';

// Client components get only the strings they use: everything passed to them is sent to the browser.
const PLAN_STRINGS = ['annual', 'billedAnnually', 'checkoutFailed', 'choosePlatform', 'free', 'learnMore', 'monthly', 'notBuyable', 'perMonth', 'platform', 'redirecting', 'subscribe'];
const pick = (t, keys) => Object.fromEntries(keys.map((k) => [k, t[k]]));
// "/month" without its slash: the client component adds it. A string starting with "/" in the
// page's data looks like a link to Google ("/måned" showed up as a 404 in Search Console).
const planStrings = (t) => ({ ...pick(t, PLAN_STRINGS), perMonth: String(t.perMonth || '').replace(/^\s*\/\s*/, '') });

const STATIC = {
  'blocks.hero': Hero,
  'blocks.feature-cards': FeatureCards,
  'blocks.use-case': UseCase,
  'blocks.comparison-table': ComparisonTable,
  'blocks.faq': Faq,
  'blocks.cta-band': CtaBand,
  'blocks.rich-text': RichText,
  'blocks.notice': Notice,
  'blocks.logo-strip': LogoStrip,
};

// These open with the hero above them, as one panel.
const WITH_HERO = ['blocks.integration-grid', 'blocks.roadmap'];
const NEEDS_INTEGRATIONS = ['blocks.integration-grid', 'blocks.plan-cards', 'blocks.roadmap', 'blocks.statistics'];
const BAND_LOGOS = ['wordpress-wpml', 'typo3', 'shopify', 'adobe-indesign', 'hubspot', 'joomla'];
const leadsTo = (link, path) => Boolean(link?.url) && String(link.url).replace(/\/$/, '').endsWith(path);

/** Renders a Strapi dynamic zone. Unknown block types are skipped. `platform`: the integration whose page it is on. */
export default async function Blocks({ blocks, locale, t, platform }) {
  if (!blocks?.length) return null;
  const bandWithLogos = (b) => b.__component === 'blocks.cta-band' && leadsTo(b.primaryCta, '/integrations');
  const integrations = blocks.some((b) => NEEDS_INTEGRATIONS.includes(b.__component) || bandWithLogos(b))
    ? (await getIntegrations(locale)).map((i) => ({
        slug: i.slug, system: i.system, category: i.category, stage: i.stage, summary: i.summary, supportedVersions: i.supportedVersions, repo: i.repo,
        integrationType: i.integrationType, technology: i.technology, searchTerms: i.searchTerms,
        logoUrl: mediaUrl(i.logo), release: i.release ? { version: i.release.version, releasedAt: i.release.releasedAt || null } : null,
      }))
    : [];
  const live = integrations.filter((i) => !i.stage || i.stage === 'live');
  const sdkList = blocks.find(isSdkList);

  return blocks.map((block, index) => {
    const key = `${block.__component}-${block.id}`;
    const [before, after] = [blocks[index - 1], blocks[index + 1]];
    const hero = before?.__component === 'blocks.hero' ? before : null;
    if (block.__component === 'blocks.hero' && (WITH_HERO.includes(after?.__component) || (after && after === sdkList))) return null;
    // The list ends with a box about the SDKs: a band that says the same right after it is left out.
    if (block.__component === 'blocks.cta-band' && before?.__component === 'blocks.integration-grid' && leadsTo(block.primaryCta, '/sdk')) return null;

    if (sdkList) {
      if (block === sdkList && hero) return <SdkHero key={key} hero={hero} block={block} locale={locale} t={t} />;
      // "Getting started" is said by the three steps under the opening.
      if (block.__component === 'blocks.notice') return null;
      if (block.__component === 'blocks.rich-text') return <SdkText key={key} hero={blocks[0]} block={block} list={sdkList} locale={locale} t={t} />;
    }
    if (block.__component === 'blocks.integration-grid') {
      return <Hub key={key} hero={hero} block={block} integrations={integrations} locale={locale} t={t} />;
    }
    if (block.__component === 'blocks.statistics') {
      return <Statistics key={key} block={block} integrations={integrations} locale={locale} t={t} />;
    }
    if (block.__component === 'blocks.roadmap') {
      return <Roadmap key={key} hero={hero} block={block} integrations={integrations} locale={locale} t={t} />;
    }
    if (block.__component === 'blocks.plan-cards') {
      return (
        <Suspense key={key}>
          <PlanCards block={block} integrations={integrations.map(({ slug, system, stage }) => ({ slug, system, stage }))} locale={locale} t={planStrings(t)} />
        </Suspense>
      );
    }
    if (bandWithLogos(block)) return <CtaBand key={key} block={block} locale={locale} logos={heroLogos(live, BAND_LOGOS, 6)} />;
    const Component = STATIC[block.__component];
    return Component ? <Component key={key} block={block} locale={locale} t={t} platform={platform} /> : null;
  });
}

/** The SDK page's text: without the parts that are only a code example (the window has it), then the languages. */
function SdkText({ hero, block, list, locale, t }) {
  const guide = [hero.primaryCta, hero.secondaryCta].find((cta) => cta?.url?.includes('integration-guide'))?.url;
  const body = sections(block.body)
    .filter((s) => !/^```[\s\S]*```$/.test(s.body))
    .map((s) => `${s.title ? `## ${s.title}\n\n` : ''}${s.body}`)
    .join('\n\n');
  return (
    <>
      <RichText block={{ body }} locale={locale} heads={[guide && <Markdown key="guide" locale={locale} className="row-text">{format(t, 'sdkGuideText', { guide })}</Markdown>]} />
      <SdkList block={list} locale={locale} />
    </>
  );
}
