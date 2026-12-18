'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from './Icons';
import { groupOf, searchTerms, unlisted } from '@/lib/hub';
import { normalize } from '@/lib/normalize';

// What an item is found by: its visible text plus the extra words in data-search (worked out once per item).
const wordsOf = (item) => (item._words ??= normalize(`${item.textContent} ${item.dataset.search}`));

/**
 * The search of a list rendered on the server (start page, roadmap). It only shows and hides: items
 * ([data-search]) that have all the words, the groups around them ([data-group]), and the panel that
 * says nothing was found (NoResults.js) with a link to the request form, the name filled in. The words
 * go into the address (?q=); ?category= scrolls to that group.
 */
export default function ListSearch({ listId, labels, known, locale }) {
  const [query, setQuery] = useState('');
  const input = useRef(null);
  const id = useId();

  function apply(next) {
    const list = document.getElementById(listId);
    const terms = searchTerms(next);
    for (const item of list.querySelectorAll('[data-search]')) item.hidden = !terms.every((term) => wordsOf(item).includes(term));
    const found = (el) => Boolean(el.querySelector('[data-search]:not([hidden])'));
    for (const group of list.querySelectorAll('[data-group]')) group.hidden = terms.length > 0 && !found(group);
    const any = !terms.length || found(list);
    for (const el of list.querySelectorAll('[data-when-found]')) el.hidden = !any;
    const panel = list.querySelector('[data-no-results]');
    if (!any) explain(panel, next);
    panel.hidden = any;

    const url = new URL(window.location.href);
    if (terms.length) url.searchParams.set('q', next.trim());
    else url.searchParams.delete('q');
    window.history.replaceState(null, '', url);
  }

  function explain(panel, next) {
    const { name, state, slug } = unlisted(next, known);
    const named = (text) => text.replace('{system}', name);
    const [title, text] = state === 'live'
      ? [labels.emptyLive, '']
      : state === 'roadmap' ? [labels.emptyRoadmap, labels.emptyRoadmapText] : [labels.emptyTitle, labels.emptyText];
    panel.querySelector('h2').textContent = named(title);
    panel.querySelector('p').textContent = text;
    const link = panel.querySelector('a');
    link.textContent = state === 'live' ? labels.integrate : name.length > 24 ? labels.searchRequest : named(labels.emptyRequest);
    link.href = state === 'live' ? `/${locale}/integrations/${slug}` : `/${locale}/support?kind=request&${slug ? `platform=${slug}` : `system=${encodeURIComponent(name)}`}`;
  }

  function change(next) {
    setQuery(next);
    apply(next);
  }

  // A shared link with ?q= opens with the search filled in; ?category= (links of older pages) at its group.
  useEffect(() => {
    const params = new URL(window.location.href).searchParams;
    const q = params.get('q');
    if (q) change(q);
    else if (params.get('category')) document.getElementById(groupOf(params.get('category')))?.scrollIntoView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <form
      className="search-field"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        document.getElementById(listId).scrollIntoView();
      }}
    >
      <Icon name="search" />
      <label className="visually-hidden" htmlFor={id}>{labels.searchLabel}</label>
      <input
        ref={input}
        id={id}
        type="search"
        value={query}
        placeholder={labels.searchPlaceholder}
        autoComplete="off"
        spellCheck="false"
        enterKeyHint="search"
        maxLength={80}
        onChange={(event) => change(event.target.value)}
        onKeyDown={(event) => event.key === 'Escape' && change('')}
      />
      {query && (
        <button type="button" className="search-clear" aria-label={labels.clearSearch} onClick={() => { change(''); input.current.focus(); }}>
          <Icon name="close" />
        </button>
      )}
    </form>
  );
}

