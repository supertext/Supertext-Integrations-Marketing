import CmsLink from '../CmsLink';
import Markdown from '../Markdown';
import SectionHead from './SectionHead';

export default function ComparisonTable({ block, locale }) {
  const columns = block.columns || [];
  const rows = (block.rows || []).map((row) => ({ ...row, values: (row.cells || '').split('\n') }));
  return (
    <section className="section">
      <SectionHead title={block.title} />
      {/* Focusable, so that it can be scrolled with the keyboard */}
      <div className="table-wrap" tabIndex={0} role="group" aria-label={block.title || undefined}>
        <table className="table compare">
          <thead>
            <tr>
              <td />
              {columns.map((col, i) => (
                <th key={col.id ?? i} scope="col" className={col.highlight ? 'highlight' : undefined}>
                  {col.badge && <span className="badge">{col.badge}</span>}
                  <strong>{col.heading}</strong>
                  {col.price && <span className="price">{col.price}</span>}
                  {col.subheading && <span>{col.subheading}</span>}
                  {col.cta && <CmsLink link={col.cta} locale={locale} className="btn btn-small btn-secondary" />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={row.id ?? r}>
                <th scope="row">{row.label}</th>
                {columns.map((col, c) => <td key={c} className={col.highlight ? 'highlight' : undefined}>{row.values[c] ?? ''}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {block.footnote && <Markdown locale={locale} className="row-text caption">{block.footnote}</Markdown>}
    </section>
  );
}
