import Link from 'next/link';
import Markdown from '../Markdown';
import Split from '../Split';

/** Questions and answers; an integration's page (`platform`) adds a line that opens the form for it. */
export default function Faq({ block, locale, t, platform }) {
  return (
    <Split
      title={block.title}
      text={platform && (
        <>{t.askElse} <Link className="text-link" href={`/${locale}/support?platform=${platform}`}>{t.askUs}</Link>.</>
      )}
    >
      <div className="faq">
        {(block.items || []).map((item, i) => (
          <details key={item.id ?? i}>
            <summary>{item.question}</summary>
            <Markdown locale={locale}>{item.answer}</Markdown>
          </details>
        ))}
      </div>
    </Split>
  );
}
