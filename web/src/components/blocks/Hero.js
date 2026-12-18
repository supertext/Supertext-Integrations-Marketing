import CmsLink from '../CmsLink';
import PageHero from '../PageHero';
import { mediaUrl } from '@/lib/strapi';
import { isHiddenLink } from '@/lib/hidden-links';

export default function Hero({ block, locale }) {
  const src = mediaUrl(block.image);
  const image = src && { src, alt: block.image.alternativeText || '', width: block.image.width || 1280, height: block.image.height || 720 };
  const ctas = [block.primaryCta, block.secondaryCta].filter((cta) => cta?.url && !isHiddenLink(cta.url));
  return (
    <PageHero eyebrow={block.eyebrow} title={block.title} text={block.subtitle} image={image}>
      {ctas.length > 0 && ctas.map((cta, i) => <CmsLink key={cta.id ?? i} link={cta} locale={locale} />)}
    </PageHero>
  );
}
