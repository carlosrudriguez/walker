# Tools, testing and developer pages

There is no build and no test framework. Checking work means three things: the level verifier, the play-through bot, and looking at screenshots.

Chromium and Playwright must be available to Node for the browser tools (`require('playwright')`). In Claude's cloud environment they are pre-installed; do not install another copy.

## Run the game locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Modules do not load from `file://`.

## `tools/verify.mjs`: are the levels beatable?

```bash
node tools/verify.mjs
```

Pure Node, takes a couple of minutes for all fifteen cities (`node tools/verify.mjs paris` checks one). Searches for a safe route to every photo spot on four screen shapes and fails if any city is too tight. Run it after any change to `js/world.js` or `js/cities.js`. Details in [levels.md](levels.md).

## `tools/playthrough.mjs`: does the real game work end to end?

```bash
node tools/playthrough.mjs          # all fifteen cities
node tools/playthrough.mjs 1,10     # just these
```

A bot loads the real page in a real browser, plans routes from the live game state and presses arrow keys until the city-complete screen appears. It proves that input, simulation, rendering and screen flow still fit together. Software rendering makes it slow (a minute or two per city); an occasional lost life is normal. Run at least cities 1 and 10 before publishing anything that touches `main.js`, `world.js` or the stage.

## `dev/shot.mjs`: screenshots

```bash
node dev/shot.mjs "<page and query>" <out.png> [width] [height] [waitMs]
node dev/shot.mjs "index.html" /tmp/title.png 1280 800 2500
node dev/shot.mjs "index.html?city=3" /tmp/play.png 390 844 4000
node dev/shot.mjs "dev/view.html?city=paris&view=close" /tmp/paris.png
```

Starts its own server on a free port, so several can run at once. It prints `PAGE ERROR` and `console error` lines: read them. Then open the PNG and look at it. Write images outside the repository.

## `dev/cover.mjs`: the README cover

```bash
node dev/cover.mjs
```

Renders `dev/cover.html` to `documentation/images/cover.jpg` (2560 × 1280, about 0.5 MB). The cover is composed only from art already in the repository: the skyline strips, the Holiday Snap icon, the first frame of each treat's spin strip, the passport seal and the self-hosted fonts. Run it again after changing any of those, or the cover's words, and look at the result before committing. At under 1 MB it can also be uploaded as the repository's social preview in GitHub's settings.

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

Load `index.html?city=3&debug` and use `window.walker` (`{ game, mode, save }`) from a Playwright script:

```js
// pause
await page.keyboard.press('p');
// city complete (victory when this fills the passport)
await page.evaluate(() => { const g = walker.game; g.spots.forEach((s) => (s.taken = true)); g.player.state = 'photo'; g.player.stateT = 0.1; });
// game over (wait about 2.5 s afterwards)
await page.evaluate(() => { const g = walker.game; g.lives = 1; g.timeLeft = 0.05; });
```

Wait for the game to be ready first: `await page.waitForFunction(() => window.walker && window.walker.mode === 'play')`. For touch behaviour use Playwright's `devices['iPhone 13']`. Launch Chromium with the WebGL flags used in `dev/shot.mjs`.

## What has and has not been verified

The level verifier covers all fifteen cities on four screen shapes. Run `node tools/route.test.mjs` to check the route, collection pairings, legacy passport migration and Amsterdam bridge placement. The fifteen-city release was checked in Chromium at desktop and emulated phone sizes, including the route, Treats, Encounters and the full passport.

Not verified by anyone yet: real phones and tablets, frame rate on real hardware, Safari and Firefox, the sound by ear, and how the difficulty feels to a human. Say so plainly when you report; do not claim these.

## Language checks

Run `node --test tools/i18n.test.mjs` to check the language names, translation coverage, placeholders and fallback behaviour. With the local server running, `node tools/i18n-browser.mjs` checks the dropdown by keyboard and touch, saved progress, offline reloads in all five languages, albums, two-player setup and results in Chromium. It accepts the same `CHROMIUM_PATH` as the play-through.

## Collision and touch regression checks

Run `node tools/collisions.test.mjs` to check bumper positions in both traffic directions on stretched and ordinary roads.

Run `node tools/rotation.mjs` against the server on port 3000 to check touch targets after rotation. The test simulates an iOS Home Screen launch with only pointer events and taps delivered behind the visible buttons. Run again with `--native` to include normal touch and click events and check for double activation. It taps screen coordinates directly, including on a short landscape viewport, so automatic scrolling cannot mask clipped buttons.

Start the local server and run `node tools/touch.mjs http://127.0.0.1:3000` for Chromium touch emulation. This checks taps, drags, reversals, extra fingers, cancellation, manual pause, simulated focus loss during and after a drag, automatic pause when the page is hidden and keyboard input. Both this script and the play-through accept `CHROMIUM_PATH` for a locally installed Chromium executable.
