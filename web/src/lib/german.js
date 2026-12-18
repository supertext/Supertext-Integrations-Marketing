// German for Germany (/de-DE) from the Swiss German wording (/de-CH), the one the CMS and the
// interface tables keep: ss → ß where standard German spells it with ß, «» → „“ and ‹› → ‚‘, and
// the few Swiss words the texts use. Everything else is the same text.
// The word list is deliberately short and checked against a dictionary: a word that isn't listed
// keeps its ss (readable, if Swiss), a wrong ß would be a mistake.

// Swiss spelling → standard German. Compounds are matched as word parts.
const SHARP_S = [
  ['Anschliess', 'Anschließ'], ['anschliess', 'anschließ'], ['ausschliess', 'ausschließ'], ['Ausschliess', 'Ausschließ'],
  ['schliess', 'schließ'], ['Schliess', 'Schließ'],
  ['Ausserdem', 'Außerdem'], ['ausserdem', 'außerdem'], ['ausserhalb', 'außerhalb'], ['Ausserhalb', 'Außerhalb'], ['ausser', 'außer'],
  ['äusser', 'äußer'], ['Äusser', 'Äußer'], ['draussen', 'draußen'],
  ['Fliess', 'Fließ'], ['fliess', 'fließ'], ['Fuss', 'Fuß'],
  ['Grösst', 'Größt'], ['grösst', 'größt'], ['Grösse', 'Größe'], ['grösse', 'größe'], ['Gross', 'Groß'], ['gross', 'groß'],
  ['Gruss', 'Gruß'], ['Grüss', 'Grüß'], ['grüss', 'grüß'],
  ['heiss', 'heiß'], ['Heiss', 'Heiß'],
  ['Massgeschneidert', 'Maßgeschneidert'], ['massgeschneidert', 'maßgeschneidert'], ['Massnahme', 'Maßnahme'], ['Massstab', 'Maßstab'],
  ['massgeb', 'maßgeb'], ['Massgeb', 'Maßgeb'],
  ['mässig', 'mäßig'], ['gemäss', 'gemäß'], ['Gemäss', 'Gemäß'], ['Strasse', 'Straße'], ['strasse', 'straße'],
  ['Spass', 'Spaß'], ['süss', 'süß'], ['Süss', 'Süß'], ['dreissig', 'dreißig'], ['Dreissig', 'Dreißig'],
  ['Verstoss', 'Verstoß'], ['verstoss', 'verstoß'],
];
// Whole words only: as word parts they'd hit other words (Beweissicherung, blossom).
const WHOLE = { weiss: 'weiß', Weiss: 'Weiß', bloss: 'bloß', Bloss: 'Bloß', Mass: 'Maß' };
const WORD = /[A-Za-zÄÖÜäöüß]+/g;
const sharpS = (word) => {
  if (!word.includes('ss')) return word;
  if (WHOLE[word]) return WHOLE[word];
  for (const [from, to] of SHARP_S) if (word.includes(from)) return word.replaceAll(from, to);
  return word;
};

/**
 * Applies `fn` to the plain text only: code, links, URLs, quoted or *emphasised* examples and placeholders
 * stay as they are.
 */
export function outsideProtected(text, fn) {
  const protectedParts = /```[\s\S]*?```|`[^`\n]*`|(?<!\*)\*[^*\s][^*\n]*\*(?!\*)|\]\([^)]*\)|https?:\/\/[^\s)"']+|„[^“\n]*“|«[^»\n]*»|‹[^›\n]*›|"[^"\n]*"|\{[a-zA-Z]+\}|<[^>\n]+>/g;
  let out = '';
  let last = 0;
  for (const match of text.matchAll(protectedParts)) {
    out += fn(text.slice(last, match.index)) + match[0];
    last = match.index + match[0].length;
  }
  return out + fn(text.slice(last));
}

/** A Swiss German text in the spelling of Germany. */
export function toGermany(text) {
  if (typeof text !== 'string' || !text) return text;
  const out = outsideProtected(text, (t) =>
    t
      .replace(WORD, sharpS)
      .replace(/\binnert\b/g, 'innerhalb von')
      .replace(/\bverrechnet\b/g, 'abgerechnet')
      // After "keine …" (also "Keine Passwörter … oder Personendaten") the adjective ends in -en.
      .replace(/(\b[Kk]eine\b[^.;:\n]*?)\bPersonendaten\b/g, '$1personenbezogenen Daten')
      .replace(/(^|[.!?]\s+)Personendaten\b/g, '$1Personenbezogene Daten')
      .replace(/\bPersonendaten\b/g, 'personenbezogene Daten')
  );
  // Quotation marks: German style, also around the protected examples; not the example of «Guillemets» itself.
  return out.replace(/«([^»\n]*)»/g, (all, inner) => (inner === 'Guillemets' ? all : `„${inner}“`)).replace(/‹([^›\n]*)›/g, '‚$1‘');
}

// Fields of a CMS response that aren't prose: addresses, identifiers, dates, file data.
const NOT_TEXT = new Set([
  'slug', 'url', 'contactUrl', 'href', 'repo', 'hash', 'ext', 'mime', 'category', 'stage', 'style', 'layout', 'width', 'columns', 'tone',
  'kind', 'currency', 'locale', 'documentId', 'key', 'icon', 'searchTerms', 'systems', 'system', 'siteName', 'provider', 'license',
  'date', 'createdAt', 'updatedAt', 'publishedAt', 'syncedAt', 'releasedAt', 'version', 'fileDocs', 'demoVideo', 'installVideo',
  '__component',
]);
const looksLikeData = (text) => /^(\/|https?:|mailto:|tel:|#)\S*$/.test(text) || /^\d{4}-\d\d-\d\d/.test(text);

/** A CMS response (any JSON) with its texts in the spelling of Germany; identifiers, addresses and files untouched. */
export function germanyContent(value, key) {
  if (typeof value === 'string') return NOT_TEXT.has(key) || looksLikeData(value) ? value : toGermany(value);
  if (Array.isArray(value)) return value.map((item) => germanyContent(item, key));
  if (value && typeof value === 'object') {
    if (NOT_TEXT.has(key)) return value;
    // An uploaded file: only its alt text and caption are prose.
    if (typeof value.mime === 'string') return { ...value, alternativeText: toGermany(value.alternativeText), caption: toGermany(value.caption) };
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = germanyContent(v, k);
    return out;
  }
  return value;
}
