import Image from 'next/image';

/**
 * The dark panel a page opens with: heading, a sentence or two and its buttons (children), with an
 * image ({ src, alt, width, height }) on the right when there is one.
 */
export default function PageHero({ eyebrow, title, text, image, children }) {
  return (
    <section className={`dark-panel page-hero${image ? ' with-image' : ''}`}>
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {text && <p className="lede">{text}</p>}
        {children && <div className="btn-row">{children}</div>}
      </div>
      {image && <Image src={image.src} alt={image.alt} width={image.width} height={image.height} sizes="(max-width: 1000px) 100vw, 720px" preload fetchPriority="high" />}
    </section>
  );
}
