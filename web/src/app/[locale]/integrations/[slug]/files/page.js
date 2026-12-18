import Link from 'next/link';
import { notFound } from 'next/navigation';
import DetailHero from '@/components/DetailHero';
import Facts from '@/components/Facts';
import Markdown from '@/components/Markdown';
import Split from '@/components/Split';
import { getIntegration, mediaUrl, translatedLocales } from '@/lib/strapi';
import { JsonLd, SITE_URL, alternates, brandTitle, metaDescription, social, robotsFor, translatedBy } from '@/lib/seo';
import { format, isLocale } from '@/lib/i18n';
import { localizeVersions } from '@/lib/versions';
import { ogCard } from '@/lib/og-cards';
import { getStrings } from '@/lib/interface-texts';

// /integrations/<slug>/files: translating with your own agency or CAT tool through the plugin's
// XLIFF and HTML export and import. Only for integrations whose fileExport is filled in.

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const item = await getIntegration(slug, locale).catch(() => null);
  if (!item?.fileExport) return {};
  const t = await getStrings(locale);
  const xliffOnly = !/html/i.test(item.fileFormats || '');
  // Search results cut titles at about 60 characters; long ones drop the brand suffix instead.
  const title = brandTitle(format(t, xliffOnly ? 'filesMetaTitleXliff' : 'filesMetaTitle', { system: item.system }).replace(/\s*\|\s*Supertext$/, ''));
  const description = metaDescription([item.fileIntro]);
  const alt = alternates(locale, `/integrations/${slug}/files`, await translatedLocales('/integrations', slug));
  return {
    title: { absolute: title },
    description,
    alternates: alt,
    robots: robotsFor(locale),
    ...social({ title, description, path: alt.canonical, locale, image: ogCard(item.repo) || mediaUrl(item.screenshot) }),
  };
}

export default async function FilesPage({ params }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const item = await getIntegration(slug, locale);
  if (!item?.fileExport) notFound();
  const t = await getStrings(locale);
  const formats = localizeVersions(item.fileFormats, locale);
  const html = /html/i.test(item.fileFormats || '');
  const kicker = html ? t.filesKicker : t.filesKickerXliff;
  const linkLabel = html ? t.filesTeaserLink : t.filesTeaserLinkXliff;
  const guide = item.repo && item.fileDocs ? `https://github.com/${item.repo}/blob/main/${item.fileDocs}` : null;
  const pageUrl = `${SITE_URL}/${locale}/integrations/${slug}/files`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'HowTo',
        ...translatedBy(locale),
        name: `${kicker} ${item.system}`,
        description: item.fileIntro,
        step: [
          { '@type': 'HowToStep', name: t.filesStep1, text: item.fileExport },
          { '@type': 'HowToStep', name: t.filesStep2, text: t.filesStep2Text },
          { '@type': 'HowToStep', name: t.filesStep3, text: item.fileImport },
        ],
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Supertext', item: `${SITE_URL}/${locale}` },
          { '@type': 'ListItem', position: 2, name: t.allIntegrations, item: `${SITE_URL}/${locale}/integrations` },
          { '@type': 'ListItem', position: 3, name: item.system, item: `${SITE_URL}/${locale}/integrations/${slug}` },
          { '@type': 'ListItem', position: 4, name: linkLabel, item: pageUrl },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <DetailHero
        back={{ href: `/${locale}/integrations/${slug}`, label: format(t, 'filesBack', { system: item.system }) }}
        item={{ slug: item.slug, system: item.system, logoUrl: mediaUrl(item.logo) }}
        title={`${kicker} ${item.system}`}
        text={item.fileIntro}
      >
        {guide && <a className="btn btn-primary" href={guide} target="_blank" rel="noopener">{t.filesGuide}</a>}
      </DetailHero>
      <Facts
        items={[
          [t.filesFormats, formats],
          [t.filesAvailability, item.fileReleased ? t.filesAvailable : t.filesNextRelease],
          [t.help, <Link key="h" href={`/${locale}/support?platform=${slug}`}>{t.supportNav}</Link>],
        ]}
      />

      <Split title={t.filesStep1}><Markdown locale={locale} t={t}>{item.fileExport}</Markdown></Split>
      <Split title={t.filesStep2}><p className="muted">{t.filesStep2Text}{html ? ` ${t.filesStep2Html}` : ''}</p></Split>
      {item.fileImport && <Split title={t.filesStep3}><Markdown locale={locale} t={t}>{item.fileImport}</Markdown></Split>}
      {item.fileKeeps && <Split title={t.filesKeeps}><Markdown locale={locale}>{item.fileKeeps}</Markdown></Split>}
      {item.fileLimits && <Split title={t.filesLimits}><Markdown locale={locale}>{item.fileLimits}</Markdown></Split>}
      <div className="box after-page">
        <p>{format(t, 'filesOrSupertext', { system: item.system })}</p>
        <Link className="btn btn-small btn-secondary" href={`/${locale}/integrations/${slug}`}>{format(t, 'filesBack', { system: item.system })}</Link>
      </div>
    </>
  );
}
