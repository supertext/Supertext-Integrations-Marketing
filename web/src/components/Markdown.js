import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Link from 'next/link';
import Code from './Code';
import CopyButton from './CopyButton';
import { currentSiteUrl, existingArticleHref, isExternal, localizeHref } from '@/lib/i18n';
import { getNewsGaps } from '@/lib/strapi';
import { languageName } from '@/lib/highlight';
import { localizeSupertextUrl } from '@/lib/supertextMenu';

/**
 * Strapi rich text (Markdown, with GitHub's tables, task lists and ~~strikethrough~~; a single ~ stays
 * text, as in "~25 KB"). Raw HTML is not rendered. Runs on the server only. With the strings (`t`),
 * code examples get a Copy button. Links are shown in the reader's language (lib/i18n.js → localizeHref);
 * `classic` keeps supertext.com's Classic account and API key links (lib/supertextMenu.js).
 */
export default async function Markdown({ children, locale, t, className = 'prose', classic = false }) {
  if (!children) return null;
  // Links to articles this language doesn't have go to the version there is (only looked up when the text links to news).
  const newsGaps = /\]\(\/[\w-]+\/news\//.test(children) ? await getNewsGaps().catch(() => ({})) : {};
  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[[remarkGfm, { singleTilde: false }]]}
        components={{
          a: ({ href, children: text }) => {
            const url = currentSiteUrl(localizeSupertextUrl(existingArticleHref(localizeHref(href, locale), locale, newsGaps), locale, { classic }));
            return isExternal(url) ? (
              <a href={url} target="_blank" rel="noopener">{text}</a>
            ) : (
              <Link href={url}>{text}</Link>
            );
          },
          // Wide tables scroll sideways on phones instead of widening the page.
          table: ({ children: rows }) => (
            <div className="table-scroll">
              <table>{rows}</table>
            </div>
          ),
          pre: ({ children: example }) => {
            const language = /language-(\S+)/.exec(example.props.className)?.[1];
            const code = String(example.props.children).replace(/\n$/, '');
            return (
              <div className="code">
                {(t || languageName(language)) && (
                  <div className="code-head">
                    <span>{languageName(language)}</span>
                    {t && <CopyButton className="code-copy" text={code} done={t.copied}>{t.copy}</CopyButton>}
                  </div>
                )}
                {/* Focusable, so that long lines can be scrolled with the keyboard */}
                <pre tabIndex={0}><Code code={code} language={language} /></pre>
              </div>
            );
          },
          // A size at the end of the file name (chart-800x420.svg) becomes width and height, so the page
          // doesn't shift when the image arrives.
          img: ({ src, alt }) => {
            const size = /-(\d{2,4})x(\d{2,4})\.[a-z]+$/i.exec(src || '');
            return <img src={src} alt={alt || ''} loading="lazy" decoding="async" {...(size && { width: size[1], height: size[2] })} />;
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
