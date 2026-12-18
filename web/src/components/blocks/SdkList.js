import CmsLink from '../CmsLink';
import Markdown from '../Markdown';
import Split from '../Split';

/** What each SDK needs and where its documentation is: the CMS cards without the install line (SdkHero.js shows it). */
export default function SdkList({ block, locale }) {
  return (
    <Split id="languages" title={block.title} text={block.subtitle}>
      <ul className="rows">
        {block.cards.map((card) => (
          <li key={card.id ?? card.title}>
            <b>{card.title}</b>
            <div>
              <Markdown locale={locale} className="row-text">{card.text.split(/\n\s*\n/).slice(1).join('\n\n')}</Markdown>
              {card.link && <CmsLink link={card.link} locale={locale} className="text-link" />}
            </div>
          </li>
        ))}
      </ul>
    </Split>
  );
}
