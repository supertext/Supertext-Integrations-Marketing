// Derives the reviewed wording for German (Germany), German (Austria) and French (France) from the
// reviewed Swiss versions (cms/src/seed/translations/de.json and fr.json, plus the interface texts
// in web/src/lib/i18n.js) and writes cms/src/seed/translations/{de-DE,de-AT,fr-FR}.json.
// Run after the Swiss wording changes:   node web/scripts/regional-translations.mjs
//
// What changes:
// - German: ss → ß where standard German spells it with ß (the word list below, checked against a
//   German dictionary), «» → „“ and ‹› → ‚‘, Swiss words (innert, verrechnet, Personendaten).
//   Quoted words are left alone: they're the examples explaining Swiss spelling („Straße“ statt „Strasse“).
// - French: e-shops → boutiques en ligne. Typography is the same in both (espaces insécables).
// German (Austria) is the same as German (Germany) for now: none of the texts uses a word that
// differs in Austria.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STRING_TABLES } from '../src/lib/i18n.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'cms', 'src', 'seed', 'translations');
const read = (name) => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));

// Swiss spelling → standard German. Compounds are matched as word parts.
const SHARP_S = [
  ['Anschliess', 'Anschließ'], ['anschliess', 'anschließ'], ['ausschliess', 'ausschließ'], ['schliesst', 'schließt'],
  ['Ausserdem', 'Außerdem'], ['ausserdem', 'außerdem'], ['ausserhalb', 'außerhalb'], ['ausser', 'außer'],
  ['Fliess', 'Fließ'], ['fliess', 'fließ'], ['Fuss', 'Fuß'], ['Gross', 'Groß'], ['gross', 'groß'],
  ['Grösse', 'Größe'], ['grösse', 'größe'], ['Schriftgrössen', 'Schriftgrößen'],
  ['Massgeschneidert', 'Maßgeschneidert'], ['massgeschneidert', 'maßgeschneidert'],
  ['mässig', 'mäßig'], ['gemäss', 'gemäß'], ['Strasse', 'Straße'],
];
const WORD = /[A-Za-zÄÖÜäöüß]+/g;
const sharpS = (word) => {
  for (const [from, to] of SHARP_S) if (word.includes(from)) return word.replace(from, to);
  return word;
};

/** Applies `fn` to the plain text only: code, links, URLs and quoted examples stay as they are. */
function outsideProtected(text, fn) {
  const protectedParts = /```[\s\S]*?```|`[^`\n]*`|\]\([^)]*\)|https?:\/\/[^\s)"']+|„[^“\n]*“|«[^»\n]*»|‹[^›\n]*›|"[^"\n]*"|\{[a-zA-Z]+\}/g;
  let out = '';
  let last = 0;
  for (const match of text.matchAll(protectedParts)) {
    out += fn(text.slice(last, match.index)) + match[0];
    last = match.index + match[0].length;
  }
  return out + fn(text.slice(last));
}

function toGermany(text) {
  const out = outsideProtected(text, (t) =>
    t
      .replace(WORD, sharpS)
      .replace(/\binnert\b/g, 'innerhalb von')
      .replace(/\bverrechnet\b/g, 'abgerechnet')
      .replace(/\bkeine Personendaten\b/g, 'keine personenbezogenen Daten')
      .replace(/\bPersonendaten\b/g, 'personenbezogene Daten')
  );
  // Quotation marks: German style, also around the protected examples.
  return out.replace(/«([^»\n]*)»/g, '„$1“').replace(/‹([^›\n]*)›/g, '‚$1‘');
}

const toFrance = (text) => text.replace(/\be-shops\b/g, 'boutiques en ligne').replace(/\be-shop\b/g, 'boutique en ligne');

/** English → reviewed text: page content plus the interface texts (matched by their English text). */
function regional(base, strings, convert) {
  const out = {};
  for (const [english, text] of Object.entries(base)) out[english] = convert(text);
  for (const [key, english] of Object.entries(STRING_TABLES.en)) {
    if (strings[key]) out[english] = convert(strings[key]);
  }
  return out;
}

const write = (name, data) => {
  fs.writeFileSync(path.join(dir, name), `${JSON.stringify(data, null, 2)}\n`);
  console.log(`${Object.keys(data).length} texts → ${name}`);
};

const germany = regional(read('de.json'), STRING_TABLES.de, toGermany);
write('de-DE.json', germany);
write('de-AT.json', germany);
write('fr-FR.json', regional(read('fr.json'), STRING_TABLES.fr, toFrance));
