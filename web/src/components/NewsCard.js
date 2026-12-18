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

/** "Welcome" in a few languages: the picture of a post without a cover and without systems. */
const WELCOME = ['Selamat datang', 'Bun venit', 'ยินดีต้อนรับ', 'Xin chào'];

/** A post's picture: its cover, else a screenshot of its first system, else the systems' logos, else a few words. */
function Cover({ article, systems, sizes, first }) {
  const marks = articleSystems(article, systems);
  const cover = imageProps(article.cover) || marks.find((m) => m.screenshot)?.screenshot;
  if (cover) return <Image src={cover.src} alt="" width={cover.width} height={cover.height} sizes={sizes} {...(first && { preload: true, fetchPriority: 'high' })} />;
  return (
    <div className="post-words">
      {marks.length
        ? marks.slice(0, 6).map((m) => <Mark key={m.slug} slug={m.slug} name={m.system} logo={m.logoUrl} />)
        : WELCOME.map((word) => <span key={word}>{word}</span>)}
    </div>
  );
}

export const PostMeta = ({ article, locale, t }) => (
  <p className="post-date"><time dateTime={article.date}>{newsDate(article.date, locale)}</time> · {t[`newsCat_${article.category}`]}</p>
);

/**
 * One post in a list: picture, date and category, title. `lead`: the newest one in the dark panel,
 * with its excerpt. `first`: its picture is the page's main image and loads first. `wide`: how many
 * of them share a row (for the size of the picture).
 */
export default function NewsCard({ article, locale, t, systems = [], lead, first, wide, heading: Heading = 'h3' }) {
  const title = <Heading><Link href={articleHref(locale, article.slug)}>{article.title}</Link></Heading>;
  const meta = <PostMeta article={article} locale={locale} t={t} />;
  const sizes = lead ? '(max-width: 1240px) 100vw, 810px' : `(max-width: 640px) 100vw, (max-width: 1000px) 50vw, ${wide ? 670 : 440}px`;
  const picture = <div className="post-image" aria-hidden="true"><Cover article={article} systems={systems} sizes={sizes} first={first || lead} /></div>;
  if (lead) {
    return (
      <article className="dark-panel news-lead">
        {picture}
        <div>{meta}{title}{article.excerpt && <p className="lede">{article.excerpt}</p>}</div>
      </article>
    );
  }
  return <article className="post">{picture}{meta}{title}</article>;
}
