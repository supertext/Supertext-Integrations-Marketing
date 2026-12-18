import Link from 'next/link';

/** Shown by the search (ListSearch.js, which fills in the texts) when nothing matches. */
export default function NoResults({ locale, t }) {
  return (
    <div className="no-results" data-no-results="" role="status" hidden>
      <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
        <rect x="14" y="16" width="64" height="64" rx="16" fill="#fff" stroke="#8fd3b0" strokeWidth="2" strokeDasharray="5 6" />
        <text x="46" y="58" fontSize="26" fill="#288d89" textAnchor="middle">?</text>
        <path d="M80 48h22M118 48h22" stroke="#2fd47f" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="102" cy="48" r="4" fill="#2fd47f" />
        <circle cx="118" cy="48" r="4" fill="#2fd47f" />
        <rect x="142" y="16" width="64" height="64" rx="16" fill="#003230" />
        <use href="/supertext-symbol.svg#symbol" fill="#78ffaf" transform="translate(157.36 32) scale(1.3312)" />
      </svg>
      <h2> </h2>
      <p> </p>
      <div className="btn-row">
        <a className="btn btn-small btn-primary" href={`/${locale}/support?kind=request`}>{t.searchRequest}</a>
        <Link className="btn btn-small btn-secondary" href={`/${locale}/sdk`}>{t.emptySdk}</Link>
      </div>
    </div>
  );
}
