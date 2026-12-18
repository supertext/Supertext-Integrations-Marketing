import { notFound } from 'next/navigation';
import { cookies, draftMode, headers } from 'next/headers';
import { Archivo, Inter } from 'next/font/google';
import { preload } from 'react-dom';
import Announcement from '@/components/Announcement';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PreviewListener from '@/components/PreviewListener';
import { getGlobal, getNewsGaps } from '@/lib/strapi';
import { siteNavigation } from '@/lib/navigation';
import { LOCALES, germanFor, isLocale, langTag } from '@/lib/i18n';
import { JsonLd, ORG, SITE_URL, metaDescription, robotsFor, translatedBy } from '@/lib/seo';
import '../globals.css';
import { getStrings } from '@/lib/interface-texts';

// display 'optional': if a font isn't there within ~100 ms (slow first visit), the page keeps the
// size-matched fallback instead of re-drawing all text when it arrives; the next page has it cached.
// Only the Latin files are preloaded: latin-ext, Cyrillic and Greek still load through their
// unicode-range when a page uses them, instead of ~200 KB of fonts on every first visit.
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'optional' });
// Stand-in for ABC Ginto Nord (the neo heading font) until its files are added.
// Only a fallback for characters Ginto Nord lacks, so never preloaded.
const archivo = Archivo({ subsets: ['latin', 'latin-ext'], axes: ['wdth'], variable: '--font-archivo', display: 'optional', preload: false });

export const generateStaticParams = () => LOCALES.map((locale) => ({ locale }));

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const global = await getGlobal(locale).catch(() => null);
  const seo = global?.defaultSeo;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: seo?.metaTitle || 'Supertext integrations', template: '%s | Supertext' },
    description: seo?.metaDescription ? metaDescription([seo.metaDescription]) : undefined,
    applicationName: 'Supertext',
    // Same icon as Supertext Plugin Health (web/public/favicon.svg; PNG and ICO rendered from it).
    icons: {
      icon: [
        { url: '/favicon.svg', type: 'image/svg+xml' },
        { url: '/favicon.ico', sizes: '48x48' },
      ],
      apple: { url: '/apple-touch-icon.png', sizes: '180x180' },
    },
    robots: robotsFor(locale),
    // Search engines' ownership checks (meta tag method): GOOGLE_SITE_VERIFICATION, BING_SITE_VERIFICATION.
    verification: {
      ...(process.env.GOOGLE_SITE_VERIFICATION && { google: process.env.GOOGLE_SITE_VERIFICATION.split(',').map((s) => s.trim()) }),
      ...(process.env.BING_SITE_VERIFICATION && { other: { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } }),
    },
  };
}

export default async function LocaleLayout({ children, params }) {
  // The heading font (CSS @font-face): fetched with the page, not only once the CSS has loaded.
  preload('/fonts/ABCGintoNord-Regular.woff2', { as: 'font', type: 'font/woff2', crossOrigin: '' });
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [{ isEnabled: preview }, global, newsGaps] = await Promise.all([draftMode(), getGlobal(locale).catch(() => null), getNewsGaps().catch(() => ({}))]);
  const t = await getStrings(locale);
  // The German version the language menu offers a reader of another language.
  // The German last read (cookie set by proxy.js), else the browser's.
  const german = germanFor((await headers()).get('accept-language'), (await cookies()).get('NEXT_LOCALE_GERMAN')?.value);
  const navigation = siteNavigation(global?.navigation);
  const strapiOrigin = (process.env.STRAPI_PUBLIC_URL || process.env.STRAPI_URL || 'http://localhost:1337').replace(/\/$/, '');
  return (
    <html lang={langTag(locale)} className={`${inter.variable} ${archivo.variable}`}>
      <body>
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@graph': [
              ORG,
              {
                '@type': 'WebSite',
                '@id': `${SITE_URL}/#website`,
                url: `${SITE_URL}/${locale}`,
                name: 'Supertext integrations',
                inLanguage: langTag(locale),
                publisher: { '@id': ORG['@id'] },
                // The start page's search opens filled in from ?q= (ListSearch.js).
                potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/${locale}?q={search_term_string}` }, 'query-input': 'required name=search_term_string' },
                ...translatedBy(locale),
              },
            ],
          }}
        />
        {preview && (
          <div className="preview-bar" data-behind-menu="">
            {t.previewMode}
            <a href={`/api/exit-preview?url=/${locale}`}>{t.exitPreview}</a>
            <PreviewListener strapiOrigin={new URL(strapiOrigin).origin} />
          </div>
        )}
        <a className="skip-link" href="#main" data-behind-menu="">{t.skipToContent}</a>
        <Announcement announcement={global?.announcement} locale={locale} />
        <div className="app">
          <Header global={global} navigation={navigation} locale={locale} german={german} newsGaps={newsGaps} t={t} />
          <div className="page" data-behind-menu="">
            <main id="main" tabIndex={-1}>{children}</main>
            <Footer global={global} navigation={navigation} locale={locale} german={german} t={t} newsGaps={newsGaps} />
          </div>
        </div>
      </body>
    </html>
  );
}
