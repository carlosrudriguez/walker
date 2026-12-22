# Architecture

Walker is a static website: plain HTML, CSS and JavaScript modules, with no build step and no server. GitHub Pages serves the repository root as it is.

## The three layers

| Layer | Files | Knows about |
| --- | --- | --- |
| **Simulation** | `js/world.js`, `js/cities.js`, `js/team.js` | Rules, lanes, traffic, scoring and two-player turns. Runs in Node as well as the browser. |
| **Presentation** | `js/gfx/*`, `js/fx2d.js`, `js/audio.js`, `js/music.js` | How things look and sound. Reads the simulation, never changes it. |
| **Shell** | `js/main.js`, `index.html`, `css/` | Game loop, input, menus, HUD and saved progress. Owns the simulation and drives the presentation. |

The rule that keeps this healthy: **the simulation never imports from the other two layers.** Graphics can be replaced wholesale (this has already happened once, from 2D canvas to 3D) without touching the rules, and the level verifier can run the rules without a browser.

## Data flow in one frame

```
main.js frame()
  ├─ step(dt)              input repeat, game.update(dt) in 1/120 s sub-steps
  │    └─ handleEvents()   game.events → sounds (audio.js) and screen effects (fx2d.js)
  ├─ stage.update(t, dt)   mirror the game state into the 3D scene
  ├─ stage.render()        draw the 3D scene (WebGL canvas #game)
  ├─ fx.draw()             draw particles, score text and flash (2D canvas #fx)
  └─ updateHud()           write changed values into the HUD (DOM)
```

The simulation reports what happened by pushing plain objects onto `game.events` (`hop`, `photo`, `die`, and so on). The shell drains that list every frame. Presentation code never calls back into the simulation.

## File map

```
LICENSE                 CC BY-NC 4.0 for Walker; third-party exceptions listed at the top
index.html              page, menus, HUD, inline SVG icons, import map for three.js
css/style.css           shared styling
css/team.css            pass-and-play styling
manifest*.webmanifest   home-screen launch settings in each language
sw.js                   offline game and asset cache
assets/icons/           Zebra Hop app icons and Air Mail artwork
assets/fonts/           self-hosted fonts and their licences
js/i18n.js, js/locales/ language selection, translations and formatting
js/language-ui.js       language dropdown, focus and keyboard controls
js/main.js              game loop, input, menus, HUD, saved progress
js/cities.js            the fifteen levels and each city's colours
js/progress.js          passport stamps, legacy saves and next destination
js/world.js             rules and simulation (browser-free)
js/team.js, js/team-ui.js  pass-and-play state and interface
js/stars.js, js/star-ui.js  City Star timing, placement and interface
js/audio.js             synthesised sound effects
js/music.js             three synthesised city loops and playback
js/fx2d.js              screen-space effects on the #fx canvas
js/gfx/stage.js         3D stage: renderer, camera, light, sky, traffic, per-frame sync
js/gfx/ground.js        roads, pavements, kerbs, markings, hedges
js/gfx/kit.js           shared modelling toolkit and materials
js/gfx/vehicles.js      the fourteen vehicle types
js/gfx/walker.js        the player character and its animation
js/gfx/props.js         photo spots, souvenirs, hearts, warning signs
js/gfx/fallback.js      plain stand-in models used if a real one fails
js/gfx/cities/*.js      one file of 3D art per city, plus index.js (loader) and streets.js (scenery)
js/gfx/cities/rio/      Rio's 3D skyline, split into small files; shapes, plants and bay also serve Geneve, Berlin, Belgrade and Amsterdam
js/gfx/cities/geneve/   Geneve's 3D skyline, split into small files
js/gfx/cities/berlin/   Berlin's 3D skyline, split into small files
js/gfx/cities/belgrade/ Belgrade's 3D skyline, split into small files; skins, seen and plants also serve Amsterdam
js/gfx/cities/amsterdam/  Amsterdam's 3D skyline, split into small files
vendor/                 three.js r170 and two of its add-ons (MIT)
tools/                  Node regression tests, browser checks, verifier and play-through bot
dev/                    viewer pages, a screenshot script and the README cover source
documentation/          these pages
```

## Third-party code

Only three.js, vendored in `vendor/` so the game has no runtime dependency on any other site. It is imported as `three` through the import map in `index.html` (and in each `dev/*.html` page). There is no package to install to run the game; `package.json` exists only to mark the folder as ES modules for Node and to name the two tool scripts.

## Coordinates

- Simulation: the grid has 61 columns centred on column 30. The camera view determines which columns are playable in each row. Rows run from 0 at the far pavement to `game.last` at the starting pavement.
- 3D scene: the centre of cell `(col, row)` is `(sceneX(col + 0.5), height, (row + 0.5) * view.d)`. `sceneX()` offsets the centre column into scene space and `view.d` accounts for the extra depth on tall screens.
