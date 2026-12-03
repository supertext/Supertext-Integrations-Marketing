// supertext.com's own wording and addresses (lib/supertextMenu.js).
import test from 'node:test';
import assert from 'node:assert';
import { localizeSupertextUrl, supertextFooter, supertextLocale, supertextMenu, hasSupertextWording } from '../src/lib/supertextMenu.js';

test('supertext.com locale per site language', () => {
  assert.deepStrictEqual(
    ['en', 'de-ch', 'de-de', 'de-at', 'gsw-zh', 'fr-ch', 'fr-fr', 'it', 'bg'].map(supertextLocale),
    ['en', 'de-CH', 'de-DE', 'de-DE', 'de-CH', 'fr', 'fr', 'it', 'en']
  );
  assert.deepStrictEqual(['en', 'de-de', 'gsw-zh', 'bg'].map(hasSupertextWording), [true, true, false, false]);
});

test('supertext.com links in the reader’s language', () => {
  assert.strictEqual(localizeSupertextUrl('https://www.supertext.com/en/contact', 'it'), 'https://www.supertext.com/it/contatto');
  assert.strictEqual(localizeSupertextUrl('https://www.supertext.com/en/documentation/api', 'de-de'), 'https://www.supertext.com/de-DE/neo/dokumentation/api');
  assert.strictEqual(localizeSupertextUrl('https://www.supertext.com/en/documentation/api', 'en'), 'https://www.supertext.com/en/neo/documentation/api');
  assert.strictEqual(localizeSupertextUrl('https://www.supertext.com/en/integrations/api', 'fr-ch'), 'https://www.supertext.com/fr/integrations/api');
  assert.strictEqual(localizeSupertextUrl('https://www.supertext.com/en/unknown', 'fr-ch'), 'https://www.supertext.com/en/unknown');
  assert.strictEqual(localizeSupertextUrl('/en/pricing', 'fr-ch'), '/en/pricing');
});

test('menu and footer columns', () => {
  assert.strictEqual(supertextMenu('fr-ch').main[1].label, 'Tarifs');
  assert.strictEqual(supertextMenu('de-de').main[1].url, 'https://www.supertext.com/de-DE/abos');
  const footer = supertextFooter('it');
  assert.deepStrictEqual(footer.columns.map((c) => c.label), ['Contatti', 'Note legali', 'Azienda']);
  assert.strictEqual(footer.login, 'Accedi');
});
