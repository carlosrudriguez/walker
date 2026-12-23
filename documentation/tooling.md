# Tools, testing and developer pages

Walker needs no build step. The regression suite uses Node’s built-in test runner. Browser tests, the route verifier and screenshots cover different parts of the game.

The browser tools need Playwright on Node’s module path and a Chromium executable. By default they use Playwright’s Chromium. Set `CHROMIUM_PATH` to use a system browser.

## Run the game locally

```bash
python3 -m http.server 3000 --bind 127.0.0.1 --protocol HTTP/1.1
```

Keep `--protocol HTTP/1.1` (Python 3.11 or later). Without it the server opens a connection for every file, about 830 on a first visit, and drops some: a check then fails with `ERR_CONNECTION_RESET` or a city shows without its art.

Run this from the repository root, then open http://127.0.0.1:3000. Modules require HTTP or HTTPS. If you use a different port, pass the server URL to the browser checks that use this server. The play-through and screenshot tools start their own servers.

## Node regression suite

```bash
node --test tools/*.test.mjs
```

Covers collisions, translations, the offline and preload lists, music, route and save migration, City Stars, and pass-and-play.

## `tools/verify.mjs`: are the levels beatable?

```bash
node tools/verify.mjs
```

The full Node run takes several minutes. `node tools/verify.mjs paris` checks one city. The verifier searches for a safe route to every photo spot on four screen shapes, and on two tall phones in Rome and Lima, and fails if any city is too tight. Run it after any change to `js/world.js` or `js/cities.js`. Details in [levels.md](levels.md).

## `tools/playthrough.mjs`: does the real game work end to end?

```bash
node tools/playthrough.mjs          # all fifteen cities
node tools/playthrough.mjs 1,15     # just these
```

A Chromium bot loads the game, plans routes from the live state and presses arrow keys to reach the city-complete screen. It checks input, simulation, rendering and screen flow together. With software rendering, allow several minutes per city. Run at least cities 1 and 15 (Copenhagen and Lima, the easiest and the hardest) before publishing changes to `main.js`, `world.js` or the stage.

## `dev/shot.mjs`: screenshots

```bash
node dev/shot.mjs "<page and query>" <out.png> [width] [height] [waitMs]
node dev/shot.mjs "index.html" /tmp/title.png 1280 800 2500
node dev/shot.mjs "index.html?city=3" /tmp/arrival.png 390 844 4000
node dev/shot.mjs "dev/view.html?city=paris&view=close" /tmp/paris.png
```

Starts its own server on a free port, so several can run at once. It prints `PAGE ERROR` and `console error` lines: read them. Then open the PNG and look at it. A direct city URL captures the boarding pass because the script sends no input. For active gameplay, open the city on the local server, press Enter, then capture the page. Write images outside the repository.

## `dev/cover.mjs`: the README cover

```bash
node dev/cover.mjs
```

Renders `dev/cover.html` to `documentation/images/cover.jpg` (2560 × 1280, about 0.5 MB). The cover is composed only from art already in the repository: the skyline strips (`dev/cover-<id>.webp`), the Holiday Snap icon, the first frame of each treat's spin strip, the passport seal and the self-hosted fonts. Run it again after changing any of those, or the cover's words, and look at the result before committing.

The strips are captures of `dev/view.html?city=<id>&top=112` in a 2560 × 1600 window, cropped just above the hedges and saved 1536 pixels wide. Capture them again when one of those five skylines changes. The number after each file name in `cover.html` chooses which part of the strip the card shows.

At under 1 MB the cover can also be uploaded as the repository's social preview in GitHub's settings.

## `dev/view.html`: the 3D viewer

The stage with a frozen clock and optional cameras, for art work.

| Parameter | Meaning |
| --- | --- |
| `city=paris` | Which city (id from `js/cities.js`) |
| `t=12` | Freeze the clock at this time; `live=1` runs in real time |
| `player=1` | Show the walker; `col=` (counted from the middle column), `row=`, `face=`, `state=hop\|photo\|dead` |
| `items=1`, `spots=1` | Place pick-ups; mark every photo spot taken |
| `view=landmarks\|close\|left\|right\|side\|top\|street\|traffic` | Preset cameras |
| `pos=x,y,z&look=x,y,z` | Any camera |
| `top=56` | Top inset in px, as the HUD would impose (default 56) |

In the page, `window.stage` and `window.game` are exposed; `stage.renderer.info` gives draw calls and triangles.

Also: `dev/vehicles.html` (vehicle showroom, see [vehicles.md](vehicles.md)) and `dev/walker-test.html` (animation contact sheets, see [walker-and-props.md](walker-and-props.md)). When screenshotting those two, add `wait=dev/view.html` to the query so the script waits for the page's ready signal.

## Forcing game states in a test

Load `index.html?city=3&debug` in Playwright and dismiss the boarding pass.

```js
await page.waitForFunction(() => window.walker?.mode === 'intro' && !document.getElementById('app').inert);
await page.keyboard.press('Enter');
await page.waitForFunction(() => window.walker.mode === 'play');
```

Use `window.walker` (`{ game, mode, stage, save }`) to reach a specific screen. `stage` is the 3D stage, for checking what is drawn (for example a pick-up's pose in `walker.stage.items`).

```js
// pause
await page.keyboard.press('p');
// city complete (victory when this fills the passport)
await page.evaluate(() => { const g = walker.game; g.spots.forEach((s) => (s.taken = true)); g.player.state = 'photo'; g.player.stateT = 0.1; });
// game over (wait about 2.5 s afterwards)
await page.evaluate(() => { const g = walker.game; g.lives = 1; g.timeLeft = 0.05; });
```

For touch behaviour use Playwright's `devices['iPhone 13']`. Launch Chromium with the WebGL flags used in `dev/shot.mjs`.

## What has and has not been verified

The level verifier covers all fifteen cities on four screen shapes, and Rome and Lima on two more. Run `node tools/route.test.mjs` to check the route, collection pairings, legacy passport migration and Amsterdam bridge placement. The fifteen-city release was checked in Chromium at desktop and emulated phone sizes, including the route, Treats, Encounters and the full passport.

The automated browser checks use Chromium. Reports from an iPhone informed the fixed layout and rotation changes. Confirmation of the latest fix on a physical iPhone remains open. See the [collaboration notes](COLLABORATION.md#open-items) for current manual checks.

## Souvenirs and albums

`node tools/souvenirs.mjs` checks the rules for souvenirs in all fifteen cities. Its name does not end in `.test.mjs`, so the suite above does not include it. With the local server running, `node tools/collection.mjs 3000` checks the albums and collected souvenirs in Chromium. Unlike the other browser checks, it takes a port number instead of a URL.

## Language checks

Run `node --test tools/i18n.test.mjs` to check the language names, translation coverage, placeholders and fallback behaviour. With the local server running, `node tools/i18n-browser.mjs` checks the dropdown by keyboard and touch, saved progress, offline reloads in all five languages, albums, two-player setup and results in Chromium. It accepts the same `CHROMIUM_PATH` as the play-through.

## Collision and touch regression checks

Run `node tools/collisions.test.mjs` to check bumper positions in both traffic directions on stretched and ordinary roads.

Start the local server, then run `node tools/rotation.mjs` and `node tools/rotation.mjs --native` to check touch targets after rotation. Both accept a server URL as an optional argument. The default simulates an iOS Home Screen launch with only pointer events and taps delivered behind the visible buttons. The `--native` run includes normal touch and click events to check for double activation. Both tap screen coordinates directly, including on a short landscape viewport, so automatic scrolling cannot mask clipped buttons.

Start the local server and run `node tools/touch.mjs http://127.0.0.1:3000` for Chromium touch emulation. This checks taps, drags, reversals, extra fingers, cancellation, manual pause, simulated focus loss during and after a drag, automatic pause when the page is hidden and keyboard input. Both this script and the play-through accept `CHROMIUM_PATH` for a locally installed Chromium executable.
