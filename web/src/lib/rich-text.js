// Takes the CMS's Markdown apart for the two-column layout (blocks/RichText.js, Rows.js).

/** Cuts Markdown at its "## " headings (not inside code): [{ title, body }]; the part before the first has no title. */
export function sections(markdown) {
  const out = [{ title: '', lines: [] }];
  let code = false;
  for (const line of String(markdown || '').split('\n')) {
    if (/^\s*```/.test(line)) code = !code;
    const title = !code && /^##\s+(.+?)\s*#*$/.exec(line)?.[1];
    if (title) out.push({ title, lines: [] });
    else out.at(-1).lines.push(line);
  }
  return out.map(({ title, lines }) => ({ title, body: lines.join('\n').trim() })).filter((s) => s.title || s.body);
}

/** The points of a text that is only a list of "**Name**: explanation", else null. */
export function namedPoints(body) {
  const points = body.split('\n').filter((line) => line.trim());
  return points.length > 1 && points.every((line) => /^[-*]\s+\*\*[^*]+\*\*:?\s/.test(line)) ? points.map((line) => line.replace(/^[-*]\s+/, '')) : null;
}

/** Takes "**Name**: text" or "Name: text" apart; without a short name in front everything is the text. */
export function nameAndText(source) {
  const [, name, text] = /^(?:\*\*)?([^*.:]{2,60}?)(?:\*\*:|:\*\*|:)\s+(\S[\s\S]*)$/.exec(source) || [];
  // A lower case start is the rest of a sentence, not the explanation of a name.
  return name && (source.startsWith('**') || text[0] !== text[0].toLowerCase()) ? { name, text } : { text: source };
}
