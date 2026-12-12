import Image from 'next/image';
import Link from 'next/link';
import Mark from './Mark';
import { imageProps } from '@/lib/strapi';
import { articleHref, formatLocale } from '@/lib/i18n';

export const newsDate = (iso, locale) =>
  new Intl.DateTimeFormat(formatLocale(locale), { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));

/** Integration slugs of an article ("typo3,contao") → { slug, system, logoUrl } from the list. */
export const articleSystems = (article, systems) =>
  (article.systems || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((slug) => systems.find((i) => i.slug === slug))
    .filter(Boolean);

/**
 * One article in the news list: cover image (else a screenshot of its first system, else the logos), date, title, excerpt.
 * `position` (0, 1, …) in a list at the top of the page: the first cover is the page's main image (loaded first,
 * high priority), the next two load right away instead of lazily.
 */
export default function NewsCard({ article, locale, t, systems = [], featured = false, position }) {
  const marks = articleSystems(article, systems);
  const own = imageProps(article.cover);
  const cover = own || marks.find((m) => m.screenshot)?.screenshot || null;
  return (
    <Link href={articleHref(locale, article.slug)} className={`tile news-card${featured ? ' featured' : ''}`}>
      <div className={`news-visual cat-${article.category}`} aria-hidden="true">
        {cover ? (
          <>
            <Image
              src={cover.src}
              alt=""
              width={cover.width}
              height={cover.height}
              sizes="(max-width: 720px) 100vw, 600px"
              {...(position === 0 ? { preload: true, fetchPriority: 'high' } : position < 3 ? { loading: 'eager' } : {})}
            />
            {/* Logos over a borrowed screenshot; an article's own cover shows what it needs. */}
            {!own && marks.length > 1 && (
              <span className="news-marks overlay">
                {marks.slice(0, 6).map((m) => <Mark key={m.slug} slug={m.slug} name={m.system} logo={m.logoUrl} />)}
              </span>
            )}
          </>
        ) : marks.length ? (
          <span className="news-marks">
            {marks.slice(0, 6).map((m) => <Mark key={m.slug} slug={m.slug} name={m.system} logo={m.logoUrl} large={marks.length <= 3} />)}
          </span>
        ) : (
          <span className="news-word">{t[`newsCat_${article.category}`]}</span>
        )}
      </div>
      <div className="news-text">
        <p className="news-meta">
          <time dateTime={article.date}>{newsDate(article.date, locale)}</time> · {t[`newsCat_${article.category}`]}
        </p>
        <h2>{article.title}</h2>
        <p>{article.excerpt}</p>
      </div>
    </Link>
  );
}
