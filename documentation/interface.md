# Interface (`index.html`, `css/style.css`, UI parts of `js/main.js`)

Everything the player reads or presses that is not the 3D world: title screen, city picker, how-to-play, HUD, arrival card, pause and results.

## Design idea

The trip as travel documents. Live information sits on dark **departure-board glass** (HUD, title panel, pause, how-to). Things the traveller holds are **cream paper** (the boarding pass on arrival, passport pages for results, ink stamps for cities). Keep new screens inside this idea.

- **Fonts** (self-hosted in `assets/fonts/`, both SIL Open Font Licence 1.1, licence texts alongside): Bricolage Grotesque Condensed for display, Figtree for text. Latin subset, loaded with `@font-face` and `font-display: swap`. No runtime requests to other sites.
- **Icons** are inline SVG symbols at the top of `index.html` (`#i-sound`, `#i-pause`, `#i-lock`, and so on), used via `<use>`. Use the custom miniature artwork for treats.
- **Colour and type tokens** are CSS custom properties on `:root` at the top of `style.css` (`--ink`, `--accent`, `--amber`, `--display`, `--text`, `--hud-h`, easing curves).
- [Language](localisation.md) defaults to British English. The button beside How to play shows the current language code. It opens a custom list of native language names with an amber tick beside the saved choice. The list opens upwards if it needs more space and scrolls on short screens.

## Air Mail

On each page load the tourist appears on a perforated postage stamp. The red seal uses the same SVG as the menu. The plane flies from Copenhagen (CPH) to Lima (LIM) in 1.45 seconds while the game loads.

The page keeps `#app` inert and ignores game keys until the animation and module initialisation finish. The first frame precedes a short fade to the menu. Reduced motion and direct city links skip the wait and fade. Debug mode lets test tools advance frames manually, so it reveals the game as soon as the modules are ready. Returning to the menu within the same page does not replay the introduction. If the game module fails, the splash offers a retry that reloads the page, and shows the error message in small type so a report from a phone names the cause.

## Waiting for a city

`#loading` (`js/loading.js`) covers the game when a city is chosen before its art has arrived. It shares the splash's envelope, globe and stamp (`.air-mail`, `.mail`, `#mail-globe`, `.mail-photo`), so a change to one changes both. The stamp shows a pedestrian light, over the words ‘Loading Paris’ and a zebra crossing.

- **It appears after 0.3 s**, so a short wait shows nothing.
- **The stripes are real progress**: the share of all the city art files that have arrived. `ART_FILES` is their number; change it when you add or remove a file in `js/gfx/cities/`. `installation.test.mjs` checks it.
- **The green man walks during the last second.** The figure on the crossing turns from red to green with the light. `timeLeft()` estimates that second from the pace of the files so far, aiming at 85% of them, because a city is usually complete by then. If the city is late the figure walks back and forth; if it is early the walk still finishes, which adds at most one second. `WALK` and the `cross` animation in `style.css` must agree.
- **A failed download** turns the light red and asks the player to reload, with a button. Stamps are saved; the score of the run and a two-player match are not. If the first city fails at launch, the splash says so and offers the same.
- **Reduced motion** changes the light without the walk or its second.
- Phones on their side have their own layout, with the stamp on the left.

## Page structure

```
#splash                  Air Mail, removed after launch
#app > #stage
  canvas#game            the 3D scene (WebGL). Receives drags and taps on City Stars.
  div#guest              City Star on walkable ground with a gold star overhead
  span#guest-status      announces the City Star and the reward
  canvas#fx              2D effects. pointer-events: none. Must stay that way.
  header#hud             city count and name, lives, clock, score, settings and pause buttons
  section#screen-menu    title panel, city picker (#city-picker), how-to panel (#how)
  section#screen-setup   two-player characters and starting order
  section#screen-ready   frozen handoff with player, lives, clock and goal
  section#screen-intro   arrival boarding pass and full-screen tap target
  section#screen-pause
  section#screen-clear   passport page with the stamp, score tally
  section#screen-over
  section#screen-win     two-page passport spread
dialog#settings          audio switches and solo character selector
dialog#keepsake          album close-up: #keepsake-city, #keepsake-art, #keepsake-name, #keepsake-note
#loading                 the wait for a city, outside #app because #app is inert meanwhile
```

Only one `.screen` is visible at a time; `show()` in `main.js` toggles the `hidden` class. The stylesheet also reads `body.in-game` and `body[data-mode]`.

## The HUD

`updateHud()` runs every frame but writes to the DOM only when a value changed (`hudCache`). Elements: `#hud-count`, `#hud-city`, `#hud-lives` (three hearts; class `lost`), `#hud-timer-fill` (scaled with a transform; `data-level` is `ok`, `warn` or `low`), `#hud-time`, `#hud-score`.

The HUD is one row (56 px; 66 px on large desktops) or two rows on narrow screens (92 px).

On short landscape screens the menu reduces the title size and omits the introductory paragraph at heights up to 320 px to keep the bottom controls in reach. Settings uses two columns when there is room across the screen and limited height.

The cog opens the native `#settings` dialog. It has independent music and effects switches and a solo character selector. Each hat matches the walker’s hat. `Stage.setCharacter()` replaces the solo model without resetting the simulation. Pass-and-play keeps its own walkers.

On the title screen, `placeSettingsButton()` moves `#btn-settings` beside **How to play** on screens up to 620 px wide or 520 px high. While the instructions are open it sits beside **Back**. The same button returns to the HUD when a city starts or the window grows. Keep the `compactMenu` media query in `main.js` in sync with the compact menu styles.

## Layout and the 3D scene

Keep `#app` fixed to all four viewport edges and `#hud` absolutely positioned inside it. Fixing the header alone brought back the top-edge blur on iPhone. Keep rotation handling in the stage measurements and touch controls. `layout()` in `main.js` measures the HUD height and passes it to `stage.resize(w, h, { top, bottom: 0 })` so the camera keeps landmarks out from under the HUD. Below the HUD and the landmark band, the playing field runs to the bottom and both sides of the screen. A moment after a resize, `refit()` rebuilds the field for the new window shape (see [rendering.md](rendering.md)). **If you change the height of the HUD, check that `layout()` still measures it.** The reverse also holds: nothing shown or hidden inside `#hud` during play may change its height, or the next `refit()` rebuilds the field and sends the walker back to the start pavement. The treat banner `#reward` is therefore always `position: absolute`, empty or not; an empty in-flow `#reward` once added a grid row (6 px of gap) that vanished when the banner appeared, and the third coin restarted the crossing on desktop.

## Screens

- **Title**: logo, pitch, solo or [two-player](pass-and-play.md) selection, primary button ("Start in Copenhagen" or "Continue in <city>"), best score, stamps collected, how-to. `buildPicker()` draws the route of ink stamps: stamped (completed), next (pulsing) and locked. City names (`.dest-name`) wrap only between words: never hyphenate or break a name mid-word to make it fit (the owner's rule), so "Ciudad de México" wraps as "Ciudad de / México". The how-to panel swaps places with the title panel (`setHow`).
- **Arrival** (`intro`) shows a boarding pass with "City 3 of 15", city, country, tip, three-letter code and treat. The prompt below it stays visible with the pass until the player taps anywhere or presses a [supported key](controls.md). Keep both clear of the walker at the bottom.
- **City complete**: the stamp slams down (`stampSvg`), the score counts up (`countUp`).
- **Game over** and **victory**: passport pages; the victory spread shows all fifteen stamps across pages of eight and seven. Each gold star unlocks the corresponding [City Star](city-stars.md) portrait in the picker and victory spread. The route header shows the collection total.

Each result screen has a primary button (`PRIMARY` in `main.js`) that Enter and Space press, and that receives focus when the screen appears.

## Element ids are a contract

`main.js` looks elements up by id. Before renaming or removing one, search `main.js` for it. Tools and tests also rely on `#btn-play`, `#btn-settings`, `#screen-intro` and the `?debug` hook.

## Sizes to check

1920×1080, 1280×800, 1024×768, 390×844 (phone upright) and 844×390 and 844×274 (phone landscape). No overflow or clipped text; touch targets at least 40 px; long names ("Buenos Aires", "México City") must fit. Respect `prefers-reduced-motion` (handled at the end of `style.css`).

Recipes for forcing each screen in a test are in [tooling.md](tooling.md).

## Treat collection

The route panel offers Your route, Treats and Encounters. Encounters shows each City Star’s portrait, name and city. Select a gold portrait for a close-up, or a missing portrait in an unlocked city to play there. Grey icons show missing items. Gold backgrounds mark collected items. The HUD shows coin progress until the third coin, then the saved treat and a tick. A short spin appears below the HUD when a treat is earned for the first time. Select a gold treat or portrait for a close-up card. The treat spins once as it enters. The City Star rises into the frame and their gold star pops onto the rim. Each entrance plays once per opening; there is no replay button. Below the name, two lines explain the treat (`treatNote` in `js/cities.js`) or the City Star (`visitorNote()` in `js/gfx/visitors.js`) for players who do not know it. Keep each note to about 65 characters so it fits two lines at 320 pixels wide. Reduced motion shows the final frame without either entrance.
