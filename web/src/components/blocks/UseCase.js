import Image from 'next/image';
import Split from '../Split';
import { mediaUrl } from '@/lib/strapi';

export default function UseCase({ block }) {
  const image = mediaUrl(block.image);
  return (
    <Split title={block.title} text={block.intro}>
      {block.storyTitle && <h3 className="use-case-title">{block.storyTitle}</h3>}
      <ul className="line-items">
        {(block.items || []).map((item, i) => (
          <li key={item.id ?? i}>
            <span>{item.label}{item.detail && <small>{item.detail}</small>}</span>
            {item.value && <span className="value">{item.value}</span>}
          </li>
        ))}
      </ul>
      {block.footnote && <p className="caption">{block.footnote}</p>}
      {image && <Image className="use-case-image" src={image} alt={block.image.alternativeText || ''} width={block.image.width || 960} height={block.image.height || 640} />}
    </Split>
  );
}
