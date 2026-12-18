import Image from 'next/image';
import Markdown from '../Markdown';
import CmsLink from '../CmsLink';
import SectionHead from './SectionHead';
import { mediaUrl } from '@/lib/strapi';

export default function FeatureCards({ block, locale }) {
  return (
    <section className="section">
      <SectionHead title={block.title} subtitle={block.subtitle} />
      <div className={`features columns-${block.columns || 'three'}`}>
        {(block.cards || []).map((card, i) => (
          <article key={card.id ?? i}>
            {card.image && <Image src={mediaUrl(card.image)} alt={card.image.alternativeText || ''} width={640} height={400} />}
            <h3>{card.title}</h3>
            <Markdown locale={locale}>{card.text}</Markdown>
            {card.link && <CmsLink link={card.link} locale={locale} className="text-link" />}
          </article>
        ))}
      </div>
    </section>
  );
}
