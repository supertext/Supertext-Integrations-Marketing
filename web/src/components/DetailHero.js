import Image from 'next/image';
import Link from 'next/link';
import { Icon } from './Icons';
import Mark from './Mark';

/**
 * The dark panel of an integration's pages: the way back, the system's logo wired to Supertext's,
 * heading, summary and buttons (children), and its screenshot on the right. Without a screenshot the
 * text has the panel to itself.
 */
export default function DetailHero({ back, item, title, text, image, children }) {
  return (
    <section className={`dark-panel detail-hero${image ? '' : ' plain'}`}>
      <div className="detail-hero-text">
        <Link className="back-link" href={back.href}><Icon name="arrow" />{back.label}</Link>
        <div className="detail-hero-inner">
          <div className="wired" aria-hidden="true">
            <Mark slug={item.slug} name={item.system} logo={item.logoUrl} />
            <i className="wire" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className="mark mark-supertext"><img src="/supertext-symbol.svg" alt="" width="38" height="38" /></span>
          </div>
          <h1>{title}</h1>
          {text && <p className="lede">{text}</p>}
          {children && <div className="btn-row">{children}</div>}
        </div>
      </div>
      {image && (
        <div className="detail-hero-image">
          <Image src={image.src} alt={image.alt} width={image.width} height={image.height} sizes="(max-width: 640px) 680px, (max-width: 1000px) 100vw, 840px" preload fetchPriority="high" />
        </div>
      )}
    </section>
  );
}
