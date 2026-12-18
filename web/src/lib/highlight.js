// A little colour for code examples: strings and, quieter, keywords and comments. No library: the
// examples are short, and what isn't recognized simply stays plain.

// Written out per language (no RegExp built from strings): comments, strings, keywords.
const PATTERNS = {
  ts: /((?<![:\w])\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(?<![\w$.])(import|from|const|let|new|await|async|true|false|return|function|export|default|if|else)(?!\w|:)/g,
  php: /((?<![:\w])\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(?<![\w$.])(use|new|return|function|true|false|null|echo|require|namespace)(?!\w|:)/g,
  python: /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(?<![\w$.])(import|from|as|def|return|True|False|None|with|for|in|if|else)(?!\w|:)/g,
  csharp: /((?<![:\w])\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(?<![\w$.])(using|var|new|await|async|true|false|return|namespace|public|class)(?!\w|:)/g,
  java: /((?<![:\w])\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(?<![\w$.])(import|new|return|public|class|void|static|final|true|false)(?!\w|:)/g,
  kotlin: /((?<![:\w])\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(?<![\w$.])(import|val|var|fun|to|return|true|false|null|class)(?!\w|:)/g,
  bash: /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')/g,
  json: /((?<![:\w])\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(?<![\w$.])(true|false|null)(?!\w|:)/g,
};
const ALIASES = { typescript: 'ts', javascript: 'ts', js: 'ts', tsx: 'ts', jsx: 'ts', py: 'python', cs: 'csharp', 'c#': 'csharp', kt: 'kotlin', sh: 'bash', shell: 'bash', console: 'bash' };
const NAMES = { ts: 'TypeScript', php: 'PHP', python: 'Python', csharp: 'C#', java: 'Java', kotlin: 'Kotlin', bash: 'Terminal', json: 'JSON', xml: 'XML', html: 'HTML', yaml: 'YAML', yml: 'YAML' };

export const languageId = (name) => ALIASES[String(name || '').toLowerCase()] || String(name || '').toLowerCase();
/** The name shown above an example ("kt" → "Kotlin"); empty for a language we don't know. */
export const languageName = (name) => NAMES[languageId(name)] || '';

/** Splits code into [type, text] parts; type is "string", "word" (keywords and comments) or null. */
export function highlight(code, language) {
  const id = languageId(language);
  if (PATTERNS[id] === undefined) return [[null, code]];
  const parts = [];
  let end = 0;
  for (const match of code.matchAll(PATTERNS[id])) {
    if (match.index > end) parts.push([null, code.slice(end, match.index)]);
    parts.push([match[2] ? 'string' : 'word', match[0]]);
    end = match.index + match[0].length;
  }
  if (end < code.length) parts.push([null, code.slice(end)]);
  return parts;
}
