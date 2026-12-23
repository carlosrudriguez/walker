# Localisation

Open the dropdown beside **How to play** to change language. A tick marks the current choice. Each option uses its native language name without a country qualifier. Walker keeps its name in every language.

| Picker label | Locale | Translation |
| --- | --- | --- |
| English | `en-GB` | British English |
| Español | `es-MX` | Mexican Spanish |
| Français | `fr-FR` | French |
| Italiano | `it-IT` | Italian |
| Português | `pt-BR` | Brazilian Portuguese |

The title card updates as soon as a player chooses a language. The active album, play mode and two-player choices stay selected. The browser remembers the locale in `walker.language`, separately from `walker.save.v1`. A new player always starts in English, regardless of browser settings. Missing, unsupported and unreadable preferences also give English. If storage is blocked, switching still works until the page closes or reloads.

## Where text lives

- `js/i18n.js` registers the catalogues and handles selection, storage, fallback and DOM updates. The page restores the language before loading the game so the splash seal, start-up errors and direct city links use the same locale.
- `js/language-ui.js` builds the custom listbox from the registered languages. Each option has its own `lang`. The button announces the translated control name and current choice. Moving focus highlights a choice without saving it. See [controls](controls.md#language-selection) for the keys.
- The `messages` in `js/locales/` cover the interface, accessible names, score effects, team turns and signs. Use `data-i18n` for text-only elements, `data-label` for accessible names and `data-instruction` with `data-key` children for sentences containing keyboard examples. Use `t(key, values)` for generated messages. Keep the placeholders in each translation, moving them where the grammar requires.
- `cityText(city)` reads a translation by city ID. The original city fields in `js/cities.js` and portrait details in `js/gfx/visitors.js` supply the English defaults. The game and save use stable city IDs and character values. Keep three-letter destination codes, physical key names and proper names such as Abbey Road recognisable.
- Cities with translated signs declare `localisedSigns: true`. On a language change the stage rebuilds the field of these cities and of any city with a bus lane. Skylines are not translated: put words that must be on the road, never in the skyline. Include the language or the translated label in the cache key for any texture containing text. Copenhagen draws the chalk greeting with line segments. Add strokes in `js/gfx/cities/copenhagen/field.js` for any new letters.

## Adding a language

1. Copy `js/locales/es-MX.js`. Set a unique BCP 47 locale, short display code and native name. Translate all messages, city and country names, tips, treats, portraits and notes. Keep the two short lines around the seal legible.
2. Create a matching web manifest at the site root and set its path in the catalogue. Change the language and description. Keep Walker’s name, icons, scope and start URL.
3. Import and register the catalogue in `languages` in `js/i18n.js`. Add the module and manifest to `sw.js` and increment its version. Check the self-hosted fonts cover the new language.
4. Add examples for the new language to `tools/i18n-browser.mjs`. Run `node --test tools/*.test.mjs` and, with the local server running, `node tools/i18n-browser.mjs`. Check keyboard and touch selection, long destination and player names, the seal, albums, arrival card and results on narrow and wide screens.
