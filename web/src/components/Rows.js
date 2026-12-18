import Markdown from './Markdown';
import { nameAndText } from '@/lib/rich-text';

/** A list in two columns: a short name and what it means. Points without a name span both. */
export default function Rows({ items, locale }) {
  return (
    <ul className="rows">
      {items.map((item, i) => {
        const { name, text } = typeof item === 'string' ? nameAndText(item) : item;
        return (
          <li key={i} className={name ? undefined : 'single'}>
            {name && <b>{name}</b>}
            <Markdown locale={locale} className="row-text">{text}</Markdown>
          </li>
        );
      })}
    </ul>
  );
}
