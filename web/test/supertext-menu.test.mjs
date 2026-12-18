// supertext.com's own wording and addresses (lib/supertextMenu.js).
import test from 'node:test';
import assert from 'node:assert';
import { localizeSupertextUrl, supertextFooter, supertextLocale } from '../src/lib/supertextMenu.js';

test('supertext.com has the same codes', () => {
  assert.deepStrictEqual(['en', 'de-DE', 'de-CH', 'fr', 'it'].map(supertextLocale), ['en', 'de-DE', 'de-CH', 'fr', 'it']);
});

test('supertext.com links in the reader’s language', () => {
  assert.strictEqual(localizeSupertextUrl('https://www.supertext.com/en/contact', 'it'), 'https://www.supertext.com/it/contatto');
  assert.strictEqual(localizeSupertextUrl('https://www.supertext.com/en/documentation/api', 'de-DE'), 'https://www.supertext.com/de-DE/neo/dokumentation/api');
  assert.strictEqual(localizeSupertextUrl('https://www.supertext.com/en/documentation/api', 'en'), 'https://www.supertext.com/en/neo/documentation/api');
  // Classic account and API key pages: the Neo platform's, unless the integration needs Classic keys.
  assert.strictEqual(localizeSupertextUrl('https://www.supertext.com/en/integrations/api', 'fr'), 'https://platform.supertext.com/fr/settings/integrations/api-keys');
  assert.strictEqual(localizeSupertextUrl('https://www.supertext.com/en/integrations/api/', 'de-DE'), 'https://platform.supertext.com/de-DE/settings/integrations/api-keys');
  assert.strictEqual(localizeSupertextUrl('https://www.supertext.com/person/en/account/signin', 'it'), 'https://platform.supertext.com/it/signup');
  assert.strictEqual(localizeSupertextUrl('https://www.supertext.com/en/integrations/api', 'fr', { classic: true }), 'https://www.supertext.com/fr/integrations/api');
  assert.strictEqual(localizeSupertextUrl('https://www.supertext.com/en/unknown', 'fr'), 'https://www.supertext.com/en/unknown');
  assert.strictEqual(localizeSupertextUrl('/en/pricing', 'fr'), '/en/pricing');
});

test('footer columns and login label', () => {
  const footer = supertextFooter('it');
  assert.strictEqual(footer.legal.label, 'Note legali');
  assert.deepStrictEqual(footer.legal.links.map((l) => l.label), ['Colophon', 'CGC', 'Informativa sulla protezione dei dati']);
  assert.strictEqual(footer.company.links[2].url, 'https://www.supertext.com/it/contatto');
  assert.ok(footer.contact.links.some((l) => l.url === 'mailto:hello@supertext.com'));
  assert.strictEqual(footer.login, 'Accedi');
  assert.strictEqual(footer.resources, 'Risorse');
  assert.strictEqual(supertextFooter('de-DE').legal.links[0].url, 'https://www.supertext.com/de-DE/impressum');
  assert.strictEqual(supertextFooter('de-CH').home, 'https://www.supertext.com/de-CH');
});
