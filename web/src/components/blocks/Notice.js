import Markdown from '../Markdown';

export default function Notice({ block, locale }) {
  return (
    <section className="section">
      <div className={`notice ${block.tone || 'info'}`}>
        <Markdown locale={locale}>{block.text}</Markdown>
      </div>
    </section>
  );
}
