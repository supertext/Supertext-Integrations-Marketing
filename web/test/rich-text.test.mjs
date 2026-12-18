// CMS text in two columns, code examples and version texts (lib/rich-text.js, highlight.js, versions.js).
import test from 'node:test';
import assert from 'node:assert';
import { nameAndText, namedPoints, sections } from '../src/lib/rich-text.js';
import { highlight, languageName } from '../src/lib/highlight.js';
import { localizeVersions } from '../src/lib/versions.js';

test('Markdown is cut at its ## headings, not inside code', () => {
  const text = 'Intro\n\n## One\nText\n\n```bash\n## not a heading\n```\n\n## Two ##\n';
  assert.deepStrictEqual(sections(text), [
    { title: '', body: 'Intro' },
    { title: 'One', body: 'Text\n\n```bash\n## not a heading\n```' },
    { title: 'Two', body: '' },
  ]);
  assert.deepStrictEqual(sections(undefined), []);
});

test('only a list of named points becomes rows', () => {
  assert.deepStrictEqual(namedPoints('- **A**: one\n- **B**: two'), ['**A**: one', '**B**: two']);
  assert.strictEqual(namedPoints('- **A**: one\n- two'), null);
  assert.strictEqual(namedPoints('A sentence.'), null);
});

test('a point is split into name and explanation only when it has a name', () => {
  assert.deepStrictEqual(nameAndText('Bulk translation: Select many pages.'), { name: 'Bulk translation', text: 'Select many pages.' });
  assert.deepStrictEqual(nameAndText('**Drafts**: nothing is published'), { name: 'Drafts', text: 'nothing is published' });
  assert.deepStrictEqual(nameAndText('Works with three systems: one, two and three'), { text: 'Works with three systems: one, two and three' });
  assert.deepStrictEqual(nameAndText('Translates pages'), { text: 'Translates pages' });
});

test('highlighting keeps the code unchanged and marks strings, keywords and comments', () => {
  const code = "import { x } from 'y'; // note\nconst url = 'https://a.b';";
  const parts = highlight(code, 'typescript');
  assert.strictEqual(parts.map(([, text]) => text).join(''), code);
  assert.ok(parts.some(([type, text]) => type === 'string' && text === "'https://a.b'"));
  assert.ok(parts.some(([type, text]) => type === 'word' && text === '// note'));
  assert.deepStrictEqual(highlight('<a>', 'unknown'), [[null, '<a>']]);
  assert.strictEqual(languageName('kt'), 'Kotlin');
  assert.strictEqual(languageName('unknown'), '');
});

test('supported versions in the reader’s language', () => {
  assert.strictEqual(localizeVersions('TYPO3 12 or later', 'de-CH'), 'TYPO3 12 oder neuer');
  assert.strictEqual(localizeVersions('Any Mailchimp account', 'fr'), 'Tout compte Mailchimp');
  assert.strictEqual(localizeVersions('TYPO3 12 or later', 'en'), 'TYPO3 12 or later');
});
