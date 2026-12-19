import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CITIES } from '../js/cities.js';
import { visitor, visitorName, visitorNote } from '../js/gfx/visitors.js';
import { cityText, language, languages, rememberLanguage, restoreLanguage, selectLanguage, t } from '../js/i18n.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const slots = message => message.match(/\{\w+\}/g)?.sort() ?? [];

test('the picker uses native language names and stores regional locales', () => {
  const names = new Map(languages.map(item => [item.locale, item.label]));
  assert.equal(names.size, languages.length);
  assert.equal(names.get('en-GB'), 'English');
  assert.equal(names.get('es-MX'), 'Español');
  assert.equal(names.get('fr-FR'), 'Français');
  assert.equal(names.get('it-IT'), 'Italiano');
  assert.equal(names.get('pt-BR'), 'Português');
  for (const { locale, code, label } of languages) {
    assert.equal(Intl.getCanonicalLocales(locale)[0], locale);
    assert.ok(code.trim() && label.trim());
  }
});

test('each language covers all messages, placeholders, city cards and portraits', () => {
  const [english] = languages;
  const html = read('index.html');
  for (const [, key] of html.matchAll(/data-(?:i18n|instruction|label)="([^"]+)"/g)) {
    assert.ok(english.messages[key], key);
  }
  for (const catalogue of languages) {
    selectLanguage(catalogue.locale);
    assert.equal(language, catalogue);
    assert.deepEqual(Object.keys(language.messages).sort(), Object.keys(english.messages).sort());
    for (const [key, message] of Object.entries(language.messages)) {
      assert.ok(message.trim(), key);
      assert.deepEqual(slots(message), slots(english.messages[key]), key);
    }
    const manifest = JSON.parse(read(language.manifest ?? 'manifest.webmanifest'));
    assert.equal(manifest.lang, language.locale);
    assert.equal(manifest.name, 'Walker');
    assert.equal(manifest.short_name, 'Walker');
    for (const city of CITIES) {
      const text = cityText(city);
      if (catalogue !== english) {
        assert.equal(text, catalogue.cities[city.id]);
        assert.ok(text.visitor?.trim() && text.visitorNote?.trim(), city.id);
        assert.equal(visitorName(city.id), text.visitor);
        assert.equal(visitorNote(city.id), text.visitorNote);
      }
      for (const key of ['name', 'country', 'tip', 'treatName', 'treatNote']) assert.ok(text[key]?.trim(), city.id + '.' + key);
      assert.ok(visitor(city.id).includes('aria-label="' + visitorName(city.id) + '"'));
    }
  }
});

test('English is the fallback and translations leave the game data intact', () => {
  for (const locale of [null, undefined, 'unknown', 'constructor', 'es']) {
    selectLanguage(locale);
    assert.equal(language.locale, 'en-GB');
    assert.equal(t('start', { city: cityText(CITIES[0]).name }), 'Start in Copenhagen');
  }
  selectLanguage('es-MX');
  assert.equal(t('start', { city: cityText(CITIES[0]).name }), 'Empezar en Copenhague');
  assert.equal(CITIES[0].name, 'Copenhagen');
  assert.equal(visitorName('copenhagen'), 'La Sirenita');
  assert.equal(t('photoBonus', { bonus: 150 }), 'FOTO +150');
});

test('blocked storage still allows changes during the session', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, get() { throw new Error('Storage blocked'); },
  });
  t.after(() => {
    delete globalThis.localStorage;
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
  });
  restoreLanguage();
  assert.equal(language.locale, 'en-GB');
  for (const { locale } of languages) {
    rememberLanguage(locale);
    assert.equal(language.locale, locale);
  }
});
