import english from './locales/en-GB.js';
import spanish from './locales/es-MX.js';
import french from './locales/fr-FR.js';
import italian from './locales/it-IT.js';
import portuguese from './locales/pt-BR.js';

export const languages = [english, spanish, french, italian, portuguese];
const storageKey = 'walker.language';
export let language = english;

export function selectLanguage(locale) {
  language = languages.find(item => item.locale === locale) ?? english;
}

export function restoreLanguage() {
  try {
    selectLanguage(localStorage.getItem(storageKey));
  } catch {
    selectLanguage();
  }
}

export function rememberLanguage(locale) {
  selectLanguage(locale);
  try {
    localStorage.setItem(storageKey, language.locale);
  } catch {
    // The choice still works for this session if storage is unavailable.
  }
}

export function t(key, values) {
  const message = language.messages[key] ?? english.messages[key];
  return values ? message.replace(/\{(\w+)\}/g, (_, name) => values[name]) : message;
}

// Keep the simulation's original city objects and IDs independent of display text.
export const cityText = city => language.cities?.[city.id] ?? city;

export function translatePage() {
  document.documentElement.lang = language.locale;
  document.querySelector('meta[name="description"]').content = t('description');
  document.querySelector('link[rel="manifest"]').href = language.manifest ?? 'manifest.webmanifest';
  for (const element of document.querySelectorAll('[data-i18n]')) {
    element.textContent = t(element.dataset.i18n);
  }
  for (const element of document.querySelectorAll('[data-label]')) {
    element.setAttribute('aria-label', t(element.dataset.label));
  }
  // Translators can move the keyboard examples anywhere in a sentence.
  for (const element of document.querySelectorAll('[data-instruction]')) {
    const keys = Object.fromEntries([...element.children].map(key => [key.dataset.key, key]));
    const parts = t(element.dataset.instruction).split(/\{(\w+)\}/);
    element.replaceChildren(...parts.map((part, i) => i % 2 ? keys[part] : part));
  }
  document.getElementById('menu-best').parentElement.title = t('soloBest');
  document.getElementById('btn-sound').title = t('sound') + ' (M)';
}
