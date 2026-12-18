'use client';

import { useEffect, useRef, useState } from 'react';

// Example texts written for this demo, not translations by Supertext; the page says so under the demo.
const ENTRY = {
  en: { name: 'English (en)', title: 'Swiss chocolate, shipped worldwide', summary: 'How a small family business in Bern brings hand-made pralines to customers in 40 countries.' },
  de: { name: 'German (de-CH)', title: 'Schweizer Schokolade, weltweit geliefert', summary: 'Wie ein kleiner Familienbetrieb in Bern handgemachte Pralinen zu Kundinnen und Kunden in 40 Ländern bringt.' },
  fr: { name: 'French (fr-CH)', title: 'Chocolat suisse, livré dans le monde entier', summary: 'Comment une petite entreprise familiale de Berne livre ses pralines faites main à des clients dans 40 pays.' },
  it: { name: 'Italian (it-CH)', title: 'Cioccolato svizzero, spedito in tutto il mondo', summary: 'Come una piccola azienda familiare di Berna porta le sue praline artigianali a clienti in 40 Paesi.' },
};
const TARGETS = ['de', 'fr', 'it'];

/**
 * The Supertext panel in Strapi's Content Manager, to try out. The panel's own texts stay English,
 * like the ones in the plugin. Nothing is sent anywhere.
 */
export default function StrapiDemo() {
  const [picked, setPicked] = useState(['de', 'fr']);
  const [done, setDone] = useState([]);
  const [shown, setShown] = useState('en');
  const [working, setWorking] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  function translate() {
    setWorking(true);
    timer.current = setTimeout(() => {
      setDone([...picked, 'en']);
      setShown(picked[0]);
      setWorking(false);
    }, 900);
  }

  const entry = ENTRY[shown];
  return (
    <div className="strapi-demo" lang="en">
      <div className="strapi-box">
        <div aria-live="polite">
          <h3 lang={shown}>{entry.title}</h3>
          <span className="strapi-badge">Draft · {entry.name}</span>
        </div>
        <small>summary</small>
        <p lang={shown}>{entry.summary}</p>
      </div>
      <div className="strapi-box">
        <small>SUPERTEXT TRANSLATION</small>
        <p className="strapi-hint">Translate the saved English (en) version into:</p>
        {TARGETS.map((code) => (
          <label key={code}>
            <input type="checkbox" checked={picked.includes(code)} onChange={() => setPicked(TARGETS.filter((c) => (c === code ? !picked.includes(c) : picked.includes(c))))} />
            {ENTRY[code].name}
          </label>
        ))}
        <button type="button" className="strapi-go" disabled={working || !picked.length} onClick={translate}>{working ? 'Translating…' : 'Translate with Supertext'}</button>
        {done.length > 0 && (
          <div className="strapi-results">
            {done.map((code) => (
              <button key={code} type="button" aria-pressed={shown === code} onClick={() => setShown(code)}>
                {ENTRY[code].name}<em>{code === 'en' ? 'Original' : 'Draft'}</em>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
