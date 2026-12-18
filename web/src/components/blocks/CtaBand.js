import CmsLink from '../CmsLink';
import Mark from '../Mark';
import { isHiddenLink } from '@/lib/hidden-links';

/**
 * A call to action: one line with its buttons, and some logos when it leads to the integrations.
 * Left out while all its buttons lead to hidden pages (lib/hidden-links.js).
 */
export default function CtaBand({ block, locale, logos }) {
  const ctas = [block.primaryCta, block.secondaryCta].filter((cta) => cta?.url);
  if (ctas.length && ctas.every((cta) => isHiddenLink(cta.url))) return null;
  return (
    <section className="strip">
      <div>
        <h2>{block.title}</h2>
        {block.text && <p>{block.text}</p>}
      </div>
      {logos?.length > 0 && (
        <div className="strip-logos" aria-hidden="true">
          {logos.map((i) => <Mark key={i.slug} slug={i.slug} name={i.system} logo={i.logoUrl} />)}
        </div>
      )}
      <div className="strip-actions">
        <CmsLink link={block.primaryCta} locale={locale} style="primary" />
        <CmsLink link={block.secondaryCta} locale={locale} style="secondary" />
      </div>
    </section>
  );
}
