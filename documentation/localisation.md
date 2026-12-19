# Localisation

The language control beside **How to play** opens the browser’s own list of language names. Each option uses its own language. The current options are **English** (British English, `en-GB`) and **Español (México)** (`es-MX`). Walker keeps its name in every language.

The title card updates as soon as a player chooses a language. The active album, play mode and two-player choices stay selected. The browser remembers the locale in `walker.language`, separately from `walker.save.v1`. A new player always starts in English, regardless of browser settings. Missing, unsupported and unreadable preferences also give English. If storage is blocked, switching still works until the page closes or reloads.

## Where text lives

- `js/i18n.js` registers the catalogues and handles selection, storage, fallback and DOM updates. The page restores the language before loading the game so the splash seal, start-up errors and direct city links use the same locale.
- The `messages` in `js/locales/` cover the interface, accessible names, score effects, team turns and signs. Use `data-i18n` for text-only elements, `data-label` for accessible names and `data-instruction` with `data-key` children for sentences containing keyboard examples. Use `t(key, values)` for generated messages. Keep the placeholders in each translation, moving them where the grammar requires.
- `cityText(city)` reads a translation by city ID. The original city fields in `js/cities.js` and portrait details in `js/gfx/visitors.js` supply the English defaults. The game and save use stable city IDs and character values. Keep three-letter destination codes, physical key names and proper names such as Abbey Road recognisable.
- Cities with translated signs declare `localisedSigns: true`. The stage rebuilds their artwork on a language change. Include the language in any texture cache that contains translated text. Copenhagen draws the chalk greeting with line segments. Add strokes in `js/gfx/cities/copenhagen.js` for any new letters.

## Adding a language

1. Copy `js/locales/es-MX.js`. Set a unique BCP 47 locale, short display code and native name. Translate all messages, city and country names, tips, treats, portraits and notes. Keep the two short lines around the seal legible.
2. Create a matching web manifest at the site root and set its path in the catalogue. Change the language and description. Keep Walker’s name, icons, scope and start URL.
3. Import and register the catalogue in `languages` in `js/i18n.js`. The selector builds its options from that list. Add the module and manifest to `sw.js` and increment its version. Check the self-hosted fonts cover the new language.
4. Run `node --test tools/*.test.mjs` and, with the local server running, `node tools/i18n-browser.mjs`. Check keyboard and touch selection, long destination and player names, the seal, albums, arrival card and results on narrow and wide screens.
