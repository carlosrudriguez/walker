# AGENTS.md

Start here if you are an agent (or a person) about to work on this repository.

## What this is

**Walker** is an original road-crossing arcade game for the browser. A tourist crosses ever busier roads in fifteen cities, from Copenhagen to Lima, photographing landmarks and collecting passport stamps. The world is a 3D low-poly diorama rendered with three.js; everything in it is built in code.

- Live: https://carlosrudriguez.github.io/walker/
- Plain HTML, CSS and JavaScript modules. No build step, no framework, nothing to install to run it.
- Player-facing overview: [README.md](README.md)

## One branch: `main`

**Work only on `main`. Create or use another branch only if the repository owner explicitly instructs you to do so.** Pull `main` before you start, and push to `main` when your work passes the checks below. Pushing to `main` publishes the game. Task names in [ROADMAP.md](ROADMAP.md), such as `input/drag`, are labels, not branches.

## First five minutes

1. Read [documentation/COLLABORATION.md](documentation/COLLABORATION.md): the owner's brief, open items, past decisions and notes from other agents.
2. Read [documentation/architecture.md](documentation/architecture.md) for the shape of the code.
3. Run the checks to confirm the repository is healthy before you change it:

   ```bash
   node tools/verify.mjs
   ```

   ```bash
   node tools/playthrough.mjs 1
   ```

4. Check the arrival screen at desktop and phone sizes when working on the interface:

   ```bash
   node dev/shot.mjs "index.html?city=3" /tmp/walker.png 1280 800 4000
   ```

   Open the image. For live play, follow the [local server instructions](documentation/tooling.md#run-the-game-locally), open `/?city=3` and dismiss the boarding pass.

## Documentation map

Everything lives in [`documentation/`](documentation/).

### Working together

| Page | Read it when |
| --- | --- |
| [COLLABORATION.md](documentation/COLLABORATION.md) | Always, first. Leave a note there before you stop. |
| [ROADMAP.md](ROADMAP.md) | You want to know what stage the project is at. |
| [level-review.md](documentation/level-review.md) | You are working on stage 1: the owner's brief for every city and the general guidance. |
| [deployment.md](documentation/deployment.md) | Before your first commit: the one-branch rule and how to push. |
| [tooling.md](documentation/tooling.md) | You need to test, take screenshots or force a game state. |
| [audit-2026-12-22.md](documentation/audit-2026-12-22.md) | You want the latest code audit: loading, speed and bugs fixed, how it was tested, and what the owner decided. |
| [audit-2026-12-20.md](documentation/audit-2026-12-20.md) | You want to know what the December 2026 code audit found, fixed and left, and how it was verified. |

### How the game works (features)

| Page | Covers |
| --- | --- |
| [architecture.md](documentation/architecture.md) | The three layers, one frame of data flow, file map, coordinates |
| [city-stars.md](documentation/city-stars.md) | City Stars, gestures, collection, passport and tests |
| [pass-and-play.md](documentation/pass-and-play.md) | Two-player rules, checkpoints, setup, handoffs and tests |
| [gameplay.md](documentation/gameplay.md) | Rules: field, traffic, the walker, lives, clock, pick-ups, scoring, events |
| [levels.md](documentation/levels.md) | The fifteen cities as levels, how difficulty rises, how to tune and verify |
| [controls.md](documentation/controls.md) | Keyboard, continuous drag, City Star taps and installed app controls |
| [interface.md](documentation/interface.md) | Title, city picker, HUD, arrival card, result screens, fonts, layout |
| [art-guide.md](documentation/art-guide.md) | The look, **the skyline standard every city must meet**, the front view, how to rebuild a city, scale, what the camera sees, the city art contract, the modelling toolkit, performance budget |

### Modules

| Module | Page |
| --- | --- |
| `manifest.webmanifest`, `sw.js`, `assets/icons/` | [installation.md](documentation/installation.md) |
| `js/world.js` | [gameplay.md](documentation/gameplay.md) |
| `js/cities.js`, `js/rome.js` | [levels.md](documentation/levels.md) |
| `js/stars.js`, `js/star-ui.js`, `js/gfx/visitors.js` | [city-stars.md](documentation/city-stars.md) |
| `js/i18n.js`, `js/language-ui.js`, `js/locales/` | [localisation.md](documentation/localisation.md) |
| `js/team.js`, `js/team-ui.js`, `css/team.css` | [pass-and-play.md](documentation/pass-and-play.md) |
| `js/loading.js` | [interface.md](documentation/interface.md#waiting-for-a-city) |
| `js/progress.js` | [game-loop.md](documentation/game-loop.md) |
| `js/main.js` | [game-loop.md](documentation/game-loop.md), [controls.md](documentation/controls.md), [interface.md](documentation/interface.md) |
| `index.html`, `css/style.css`, `assets/fonts/` | [interface.md](documentation/interface.md) |
| `js/gfx/stage.js`, `js/gfx/ground.js`, `js/gfx/fallback.js` | [rendering.md](documentation/rendering.md) |
| `js/gfx/kit.js` | [art-guide.md](documentation/art-guide.md) |
| `js/gfx/cities/*.js`, `js/gfx/cities/shared/` | [city-art.md](documentation/city-art.md), [art-guide.md](documentation/art-guide.md) |
| `js/gfx/vehicles.js` | [vehicles.md](documentation/vehicles.md) |
| `js/gfx/walker.js`, `js/gfx/props.js` | [walker-and-props.md](documentation/walker-and-props.md) |
| `js/audio.js`, `js/music.js` | [audio.md](documentation/audio.md) |
| `js/fx2d.js` | [effects.md](documentation/effects.md) |
| `tools/`, `dev/` | [tooling.md](documentation/tooling.md) |
| The `main` branch, GitHub Pages | [deployment.md](documentation/deployment.md) |

## Ground rules

1. **The simulation stays pure.** `js/world.js` and `js/cities.js` contain no browser code and import nothing from graphics, sound or the shell. Presentation reads the game; it never changes it.
2. **Traffic stays deterministic.** It is what makes the levels provably beatable.
3. **No build step, no runtime dependencies on other sites.** Third-party code is vendored; fonts are self-hosted; art and sound are generated in code.
4. **Look at what you make.** For anything visual, take screenshots at desktop and phone sizes and judge them honestly before calling it done. The owner's bar for graphics is high.
   **Every skyline keeps the detail, care and front view of the approved ones.** All fifteen are approved; Rio, Geneve, Berlin, Belgrade and Amsterdam are the reference. Follow [the skyline standard](documentation/art-guide.md#the-skyline-standard) for any skyline work. The owner approves every change to one.
5. **Nothing may hide the road.** The player must always see every lane, every vehicle and the walker.
6. **Respect the contracts**: the art module contract, the vehicle, walker and prop factories, and the element ids `main.js` relies on. They are documented on the pages above.
7. **Stay inside the performance budget** in [art-guide.md](documentation/art-guide.md) and [rendering.md](documentation/rendering.md).
8. **British English** for the default game text, comments and documents. Keep the other [localisations](documentation/localisation.md) in sync when game text changes.
9. **Say what you verified and what you did not.** Much of this game has only ever run in an emulated browser. Do not claim a real-device or human test that did not happen.
10. **Pushing to `main` publishes.** Follow the branch rule above and push only checked work. Unfinished work stays uncommitted in your checkout. See [deployment.md](documentation/deployment.md).

## Definition of done

- [ ] `node tools/verify.mjs` passes (if you touched rules or levels).
- [ ] `node tools/playthrough.mjs 1,15` passes (if you touched `main.js`, `world.js` or the stage).
- [ ] No `PAGE ERROR` or console errors in `dev/shot.mjs` output for what you changed.
- [ ] You looked at screenshots at 1280×800 and at a phone size.
- [ ] Skyline work meets [the skyline standard](documentation/art-guide.md#the-skyline-standard) and the owner has approved it from captures of the running game.
- [ ] The relevant page in `documentation/` is updated if behaviour or a contract changed.
- [ ] You left a dated note in [COLLABORATION.md](documentation/COLLABORATION.md) and updated its open items.

## Keeping these documents true

If you change how something works, change its page in the same commit. A new module or feature gets its own page in `documentation/` and a row in the map above. When a page and the code disagree, the code is right: fix the page.
