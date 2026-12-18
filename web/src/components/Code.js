import { highlight } from '@/lib/highlight';

/** The coloured lines of a code example (inside <pre>). */
export default function Code({ code, language }) {
  return (
    <code>
      {highlight(code, language).map(([type, text], i) => (type ? <span key={i} className={`code-${type}`}>{text}</span> : text))}
    </code>
  );
}
