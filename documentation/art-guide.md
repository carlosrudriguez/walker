# Walker 3D art guide

Walker renders the world with three.js (vendored in `vendor/`, imported as `three` through an import map). Rio, Geneve, Berlin, Belgrade and Amsterdam have front-facing 3D skylines, described in [city-art.md](city-art.md). The fifteen treat models also have pre-rendered WebP strips for the interface. This guide is the contract every art module follows.

Related pages: [city-art.md](city-art.md) (the fifteen cities), [vehicles.md](vehicles.md), [walker-and-props.md](walker-and-props.md), [rendering.md](rendering.md) (how the stage uses these modules) and [tooling.md](tooling.md) (the viewer and screenshot script).

## The look: a premium miniature diorama

Think of a beautifully made tabletop model of each city, photographed with a long lens: clean low-poly forms, rich but harmonious colour, soft sunlight, real shadows, and lots of small loving detail. It must read as the work of a professional 3D artist, never as blocks or clip-art.

Quality rules:

- **Silhouette first.** A landmark must be recognisable from its outline alone at thumbnail size. Get proportions right before adding detail.
- **No bare boxes.** Every building needs at least: a base or plinth, a body with window/arcade rhythm (texture or geometry), a cornice or trim line, and a real roof (pitched, mansard, dome, parapet). Add smaller secondary forms: chimneys, dormers, balconies, awnings, columns, finials.
- **Bevel and round.** Use `G.rbox`, lathes, cones and domes. Hard-edged unit cubes look cheap.
- **Colour.** Use a restrained palette per city: 2 or 3 wall colours, 1 roof colour, 1 accent. Use the baker's `to:` gradient (darker at the bottom, lighter at the top) on large surfaces so nothing is a single flat colour. Avoid pure saturated primaries on large areas.
- **Depth.** Layer the scene: tall hero landmarks in front, filler buildings behind and between, trees and street furniture in front, painted hills or skyline on the backdrop.
- **Life.** Something should move: a flag, a wheel, a cable car, birds, smoke, water shimmer, blinking lights.
- **Light.** Each city has its own time of day and weather. Night-leaning cities need lit windows (`litChance`), glowing lamps (`mat: 'glow'`) and warm pools of light.

## The skyline standard

**Rio de Janeiro, Geneve, Berlin, Belgrade and Amsterdam are the reference.** The owner approved all five and made their level of detail and their perspective the standard for the other ten (2026-12-22). It applies whether you rebuild a skyline or add to one. Open the reference cities in the game before you start, and again before you call your own city done.

| Look at | For |
| --- | --- |
| Rio (`?city=13`) | A sculpted landmark, hills, a moving tram and cable car, distance and water |
| Geneve (`?city=2`) | Grand hotels, a harbour, a mountain backdrop, invented rooftop signs |
| Berlin (`?city=7`) | Night light, lit windows, glass, columns, a landmark in the distance |
| Belgrade (`?city=10`) | Stone walls, bronze figures, varied planting, a river and a detailed far bank |
| Amsterdam (`?city=4`) | A full row of ordinary houses with nothing repeated, roofs, brick, street life |

Two rules hold for every skyline: **one version per city**, with no picture or backup model behind it, and **the [front view](#the-front-view)**.

### Before you model

1. **Study references.** Use the city's present skyline and photographs of the real places. Keep the same landmarks, arrangement, street furniture and infrastructure. Move or resize only what the front view hides. Improvements beyond that come when the owner asks for them, or as small additions that you list for approval.
2. **Record the present skyline first**: the running game at 1280 × 800 and 390 × 844, plus a close-up of every landmark. These are the "before" pictures, and you cannot take them once the old art is gone.
3. **List what makes each landmark itself**, then model every item on the list. For Rio's cathedral: ribs that sweep down without a kink, gridded louvres between them, the window ring under a flared crown, the sunken roof with its cross, the doorway, the steps. A correct outline with blank surfaces is not finished.

### While you model

4. **Lose no detail.** If the present art shows it, the new version shows it: folds in a robe, passengers in a tram, balconies, medallions, stairways, lamp posts.
5. **Give the whole skyline the same care.** Ordinary houses, statues, trees, rock, water and the far shore are held to the same standard as the landmarks. Use the [detail checklist](#detail-checklist).
6. **Make it look like a real place.** Things pass behind one another, never into one another. Nothing floats. A bridge, cable or track that leaves the view ends out of sight, behind something. Cables meet what they carry.
7. **Make movement make sense.** Vehicles travel a whole route and turn back where the player cannot see them, with a short stop (Rio uses 2 seconds). They never reverse in plain view. Paired cable cars counterbalance each other. Rio's `shuttle()` in `rio/skyline.js` does this.
8. **Respect distance.** Far landmarks are small, slightly hazy and joined to their land, with a clear background behind their outline. Simplify them, but keep the features that identify them.
9. **No real brands.** Shop signs use generic words. Search the web for an invented name before you use it, and get the owner's approval for it.

### Before you show it

10. **Compare close up.** Put each landmark beside its reference at the same magnification and fix the differences. Repeat until what remains is a choice, not an omission. Expect to need at least two passes.
11. **Check it at real size**, in the running game, at 1280 × 800, 1920 × 1080, 2560 × 1080, 3440 × 1440, 820 × 1180, 844 × 390 and 390 × 844. Load the page afresh for each size. The main landmarks must be recognisable on the upright phone, no tip may be lost behind the HUD at 1280 × 800, and the rows must not end before the edge of the widest screen.
12. **Prove that hidden things are hidden.** At each end of a route, render the scene with the vehicle shown and then not shown. No pixel may differ, at any of those sizes.
13. **Measure the cost** against the [budget](#performance-budget). Trim what nobody can see before touching a landmark. Change between cities several times and check that `renderer.info.memory` returns to the same counts.
14. **Get the owner's approval, one city at a time.** Show desktop and phone captures from the running game, with close-ups beside the references. Say what you changed, what you added on your own initiative and what you did not test. Do not start the next city until this one is approved.

### Detail checklist

What the five approved cities have in common. Not every city needs every line, but a bare surface needs a reason.

- **Buildings**: a surface that reads as its material (brick courses, stone joints, tiles, copper seams); windows with frames, bars, sills and something behind the glass; doors with steps; a cornice; a modelled roof with ridges, dormers and chimneys; side walls finished wherever a gap shows them. Neighbours differ in height, colour, roof and dress.
- **Statues**: anatomy and clothing you can name (shoulders, folds, hands, what they hold) and a pedestal with mouldings.
- **Planting**: several species, crowns of many clumps in at least two greens, visible boughs on near trees, flower beds with separate blooms, low plants against walls.
- **Street**: textured paving, lamps, benches, railings, and people who differ in clothes, hair and pose.
- **Water**: graded colour, glints, a modelled bank, a boat or two.
- **Background**: far districts with recognisable roofs, windows and landmarks in the haze, never a plain silhouette. The sky has weather that suits the city.
- **Movement**: at least one thing moves, such as a flag, a boat, a wheel or a light.

### Rebuilding one of the ten

1. Create `js/gfx/cities/<id>/` and keep `<id>.js` as a short module: light, backdrop, field art and `build`. Every file stays under 400 lines, has one subject and starts with a header comment. `amsterdam/` is the clearest example. `skyline.js` holds only the composition.
2. Leave the art of the playing field, its features and the rules as they are, unless the owner asks. Move that code into the folder if the city's file is over 400 lines.
3. Set `front: true`, `wallZ: -20` and a `span`, then place the landmarks again for the front view.
4. Delete the old landmark band in the same change, along with helpers that nothing uses any more.
5. List the new files in `sw.js` and raise its version once per release (see [installation.md](installation.md)).
6. Describe the folder, and the points a later agent must not break, in [city-art.md](city-art.md).

## Coordinates and scale

- Scene units: `+x` is right, `+y` is up, `+z` points towards the camera. One unit is one grid cell across.
- **The playing field fills the screen** below the landmark band, edge to edge and down to the bottom. Its size depends on the screen:
  - how many columns are playable in each row (more on a wide screen, as few as nine on an upright phone, and more in the far rows than the near ones because the camera sees more further away);
  - how deep a row is: `d` scene units. `d` is 1 on wide screens and up to 1.7 on tall ones, where rows are stretched so the field fills the height.
- The middle column of the field spans scene `x` 6 to 7, so the field is centred on `x = 6.5`. Row `r` spans scene `z` from `r * d` to `(r + 1) * d`. Row 0 is the far pavement; the last row is the near pavement where the walker starts, and its near edge is the bottom of the screen.
- **Never hard-code where a row or column is.** Use the helpers in `ctx.field` (below).
- Asphalt is at `y = 0`. Pavements, medians and the ground behind the far pavement are at `y = PAVE_H = 0.12`; water is at `WATER_H = -0.28`; a raised deck is at `DECK_H = 1.12` (all exported from `ground.js`).
- Scale references: a car is 1.5 long, 0.62 wide, 0.5 high. The walker is 0.77 tall. A street lamp is about 1.2 tall, a tree 1.2 to 2.
- The camera is fixed, 47° above the horizon, looking towards `-z`. See `Stage.viewFor()` and `Stage.fit()` in `stage.js`.

## What the camera sees

### The front view

Every rebuilt skyline uses this view, and the other ten will move to it. `front: true` leans the landmark band back 30° about the far kerb, so the camera sees it from about 17° above the horizon instead of 47°. The camera and the field do not change. Model everything upright; the stage does the leaning.

Measured in the running game with `wallZ: -20` and `span: 20`. "Height" is the tallest thing that still clears the HUD on the centre line, in the band's own units:

| Screen | Height at z = -1 | at z = -5 | at z = -10 | at z = -20 | Width in x at z = -2.5 |
| --- | --- | --- | --- | --- | --- |
| 1280 × 800 | 6.2 | 5.9 | 5.6 | 4.9 | -11 to 24 |
| 1920 × 1080 | 6.2 | 5.9 | 5.6 | 5.0 | -13 to 26 |
| 2560 × 1080, 3440 × 1440 | 6.1 | 5.9 | 5.6 | 5.0 | -19 to 32 |
| 844 × 390 | 6.5 | 6.1 | 5.6 | 4.6 | -20 to 33 |
| 820 × 1180 | 8.4 | 8.1 | 7.9 | 7.3 | -3.6 to 16.6 |
| 390 × 844 | 10.7 | 10.4 | 9.9 | 9.1 | -3.5 to 16.5 |

What follows from it:

- **Fronts matter most.** Walls, columns and gables are seen almost straight on; roofs are seen at a shallow angle. Tops that looked large from 47° nearly vanish.
- **Things hide what stands behind them.** The sight line drops only about 0.15 units for each unit of depth, so a house 3 units tall hides anything lower than that for a long way back. Stagger heights: street furniture, then the row of buildings, then taller or raised landmarks, then hills and the far city. Leave a gap in front of a distant landmark, or stand it on a terrace.
- **Plan for the phone.** Put the main landmarks within `x` -3 to 16, and check that both ends still look complete on wide screens, to about `x` -20 and 33 at the front and further out behind.
- **The sky wall is coarse.** Paint sky, haze and mountains on it. Windows, trees and spires in the distance need their own painted panels or models (`belgrade/shore.js`, `amsterdam/horizon.js`).
- **The leaning band faces the sun squarely**, which bleaches and warms colours. `grade()` deepens them once after baking. Mix greys, copper and water bluer than they should look, and give black walls a neutral light end.
- **The ground plane is opaque.** Water lies at pavement level, with its banks raised round it.

### The old view of the ten remaining cities

These figures hold only for a city without `front`. They go when the last city has moved over.

The strip behind the far pavement: scene `z` from `-7.2` to `-0.5`, with a painted **sky wall** at `z = -7.5`. This is the only part of the screen that is not playable, and it is where the city's landmarks live.

On a landscape screen the top of the picture cuts through the scene, so the visible height depends on depth:

```
max visible height at depth z  ≈  6.8 + 0.62 * z      (z is negative)
z = -1.0 → 6.2      z = -2.6 → 5.2      z = -4.5 → 4.0      z = -7.0 → 2.5
```

So nothing in the band can be taller than about 5 units, and the limit falls with depth: about 4 at mid-depth, 2.5 at the back. But anything standing in the band also **hides the ground behind it for a distance of about its own height** (height / 1.07), so a tall hero at the very front blots out whatever stands behind. What works: low, wide things at the front (palaces, squares, gardens, quays), the tall heroes just behind them and clear of each other, and filler blocks at the back and sides. Wide desktop screens show `x` from about `-8` to `21` in the band; an upright phone only about `0.8` to `12.2`. Spread the heroes so that the most important ones sit within `x` 2 to 11 and all are on screen on a phone, and dress the whole width for desktops.

On a phone held upright the band is taller (up to 36 % of the screen) and more of the sky wall shows. Nothing may look unfinished there.

### The playing field: nothing may hide the road

Everything below the band is where the game is played. The player must always see every lane, every vehicle and the walker. So inside the field:

- **Nothing may stand on a cell the walker can use** (roads, pavements, medians, bridges, alleys, piazzas) except flat or very low detail: paint, manhole covers, drains, cracks, tram rails, leaves, kerb stones, tiles, puddles. Under 0.06 high.
- **On cells the walker cannot use** (water, barriers, hedges, building blocks, monument cells) you may model, but keep it low: anything there hides the row behind it. As a rule nothing over 0.5 high, and nothing over 0.35 directly in front of a road. Boats on water, planters, low walls, fountains and roof-top detail are fine.
- **Slender exceptions**: a thin post, mast or column (under 0.12 wide) may be taller, because it hides almost nothing: lamp posts on barrier or hedge cells, the column of a monument on its island, bridge pylons and cables.
- **Bridges and decks** must leave the walker and anything riding on them fully visible: open railings, no roofs, no solid parapets over 0.2.
- The old rule that street dressing could stand "outside the play area" at the sides is gone: there is no outside any more.

## The city module contract

Each city is a module, `js/gfx/cities/<id>.js`, with a default export. A rebuilt city keeps its models in a folder of the same name (see [Rebuilding one of the ten](#rebuilding-one-of-the-ten)).

```js
import { THREE, Bake, G, MAT, PROPS, canvasTex, facadeTex, flag, mulberry } from '../kit.js';
import { PAVE_H, WATER_H, DECK_H, deckY } from '../ground.js';

export default {
  // The front view, required for every rebuilt skyline.
  front: true,   // lean the landmark band towards the camera
  wallZ: -20,    // depth of the sky wall (SHORE_Z in shared/front.js); -7.5 without it
  span: 20,      // units that must stay on screen; narrower screens shrink the band to fit

  // Light, sky and weather. Every field is optional; see DEFAULT_ENV in stage.js.
  env: {
    skyTop: '#4f9be0', skyBottom: '#d4e9f6',
    sun: { color: '#fff3dc', intensity: 3.0, dir: [-0.55, 1, 0.45] }, // dir points FROM the scene TO the sun
    hemi: { sky: '#d6e8ff', ground: '#9a8f80', intensity: 1.1 },
    fog: { color: '#d4e9f6', amount: 0.5 },   // amount 0..1
    exposure: 1.0,
    night: 0,      // 0 day .. 1 night. Vehicles switch on headlights above 0.4.
    wet: 0,        // 0 dry .. 1 soaked (glossy road)
    rain: 0,       // 0 none .. 1 heavy
    ground: '#cfc8ba', // colour of the ground in the landmark band
    water: '#3f7fa8',  // colour of rivers and docks in the field
  },

  // Paint distant scenery on the sky wall (already filled with the sky gradient).
  // c is a 2D canvas context, 4096 x 1024 px, covering 96 x 24 scene units.
  // o.sx(sceneX) and o.sy(sceneY) convert scene units at the wall to pixels; o.unit is px per unit.
  backdrop(c, o) {},

  // Build the LANDMARK BAND: everything behind the far pavement (scene z < -0.5).
  // Called once when the city is entered and kept while the window changes shape,
  // so it must not depend on the field. ctx here is { game, env, city, theme }.
  // Return { object, update(t, dt) }.
  build(ctx) {
    const b = new Bake();
    // ...
    const object = new THREE.Group();
    object.add(b.build());
    return { object, update(t, dt) {} };
  },

  // Build the city's own detail for the PLAYING FIELD. Called again every time the
  // field is rebuilt for a new window shape, so keep it light, and place everything
  // from ctx.field and ctx.game. Return { object, update(t, dt) }.
  field(ctx) {},

  // Optional. Supply your own model for a named feature of the field (a bridge,
  // a roundabout island, a piazza). Return an Object3D, or { object, update(t, dt) },
  // and the plain version drawn by ground.js is left out; return nothing to keep
  // the plain one. `box` is the feature's footprint in scene units: { x0, x1, z0, z1 }.
  feature(f, box, ctx) {},

  // Optional. Switch off the plain version of a whole kind of thing that ground.js
  // would draw, because field() draws its own: hedge (round the photo spots),
  // planter (barrier rows), palazzo (Rome's blocks), fountain, monument.
  plain: { hedge: false },
};
```

### `ctx` (as passed to `field` and `feature`)

```js
ctx.game    // the simulation: game.cells[row][col], game.rows[row], game.features, game.spots
ctx.city, ctx.theme, ctx.env
ctx.field = {
  d,            // depth of one row in scene units
  rows,         // number of rows, far pavement and near pavement included
  half,         // half[row]: playable columns either side of the centre in that row
  near,         // the same for the narrowest (nearest) row
  x(col),       // scene x of the centre of a column (use CENTER from world.js for the middle one)
  z(row),       // scene z of the centre of a row
  x0, x1,       // scene x of the left and right edges of the field at the near row
  z1,           // scene z of the bottom edge of the field
}
```

`ctx.box(f)` gives a feature's footprint in scene units (`{ x0, x1, z0, z1 }`), for use inside `field`. `ctx.bake` is a `Bake` shared by all of the city's field art: add geometry to it from `feature` (and return `true` instead of an object) or from `field`, and the stage builds it into a few meshes at the end. Prefer it to making your own meshes: each separate mesh is a draw call. `CENTER`, the middle column, is exported from `js/world.js`.

`game.rows[row].kind` is `'goal'`, `'lane'`, `'safe'`, `'water'`, `'barrier'`, `'start'` (or `'maze'` / `'wall'` in Rome); safe rows carry `.style` (`'pave'`, `'grass'`, `'quay'`, `'rambla'`, ...). `game.cells[row][col]` has `.k` (`'walk'`, `'road'`, `'block'`), `.style` and, inside a feature, `.feature`.

### Features

`game.features` lists the named features of the level, each with `type`, `id`, the columns `c0..c1` and rows `r0..r1` it covers. Types so far:

| Type | Where | Plain version drawn by `ground.js` |
| --- | --- | --- |
| `bridge` | Paris, London, Buenos Aires | A flat stone walkway with low parapets over the water |
| `island` | México City | Paving in a gap in the barrier, a plain column on the middle cell |
| `zebra` | London | Stripes and four beacons |
| `deck` | Lima | A raised slab with ramps, railings and piers; cyclists ride along it. Use `deckY(f, z)` for its height. |
| `piazza` | Rome | Light paving, a plain basin on the fountain cell (`f.fountain`) |

The walkable surface of a feature must be where the plain version puts it, at the same height, because the walker and the traffic are drawn there by the stage. When you replace a **bridge**, `ground.js` draws only the water beneath it, so your model must include the walkway itself (flat, at `PAVE_H`, covering the whole footprint) and may have open arches. When you replace a **deck** you supply the slab and ramps too (`deckY(f, z)` gives the height). For islands and piazzas the paving stays; model what stands on it.

The field is rebuilt whenever the window changes shape, so `field` and `feature` are called again with a different `ctx.field`. Everything in the field must be placed from `ctx.field`, `ctx.game` and the feature boxes, never from fixed numbers. The band (`build`) is not rebuilt, which is why it must not reach into the field.

`update(t, dt)` runs every frame; `t` is seconds. Use it only for cheap animation.

## The toolkit (`kit.js`)

Read `js/gfx/kit.js` in full before you start; it is short. In brief:

- `G.*` geometry helpers: `box`, `rbox` (rounded), `cyl`, `cone`, `sphere`, `ico`, `dome`, `torus`, `lathe`, `extrude` (2D outline, with optional holes and bevel), `prism` (gable roof), `pyramid`, `tube`, `plane`. Pass `{ base: true }` to sit a shape on `y = 0`.
- `new Bake()` then `b.add(geometry, colour, { at, rot, scale, mat, to })` and finally `b.build()`. `b.sub({ at, rot, scale }, (part) => { ... })` builds a sub-assembly in its own frame and places it as a whole. The baker merges everything into one mesh per material, which keeps the game fast. Materials: `matte` (default), `flat` (faceted), `paint` (glossy), `glass`, `metal`, `glow` (unlit, for lights).
- `facadeTex({...})` for textured window walls; `canvasTex(w, h, draw)` for any custom texture (clock faces, signs, mosaics, arcades with transparency).
- `PROPS.tree / lamp / bollard / bench` and `flag(draw)`.
- You may add your own helpers **inside your own file**. Do not edit `kit.js`, `stage.js`, `ground.js` or any file you do not own; if you need a change there, say so in your final report.

### Shared helpers for skylines

`js/gfx/cities/shared/` holds what more than one skyline uses. Look there before writing your own.

| File | Holds |
| --- | --- |
| `front.js` | `SHORE_Z`, the depth of the sky wall; `grade()`, colour correction for the front view; `hideBacks()`, which leaves out surfaces no camera sees (still models only) |
| `skins.js`, `surfaces.js` | `clad()` and `peel()` for textured surfaces; the painters for stone, tiles, marble, copper, concrete, plaster, leaves, brick, slate and paving |
| `shapes.js` | Sculpting: `loft`, `sweep`, `shaft`, `hill`, `curve`, `pane`, `archPane`, colour mixing |
| `roofs.js` | Hipped and mansard roof shapes |
| `plants.js`, `trees.js`, `palms.js` | Limes, chestnuts, poplars, cypresses, shrubs, ivy, flower beds, grass; elms and round trees; palms, almond trees, wooded slopes |
| `people.js` | `person()` for the middle distance, `citizen()` for streets close to the viewer |
| `streets.js` | `box`, `drum`, `beam`, the street lamp, and bridges, boats and tram tracks for the field |
| `water.js`, `sky.js` | A sheet of open water with a sailing boat; clouds for the sky wall |

Three rules keep the folder useful:

- **A city never imports from another city's folder.** When a second city needs a helper, move it to `shared/` in the same change.
- **What belongs to one city stays there**: Amsterdam's gables, Berlin's floodlit stone, Geneve's hotels, Belgrade's Serbian shop signs. A city adds a surface of its own to `SKINS`, as `belgrade/signs.js` does.
- **A change in `shared/` can alter an approved city.** Capture every city that uses the helper before and after, and compare.

Order of assembly: add everything to one `Bake`, call `peel()` and then `build()`, pass the still models through `hideBacks()`, add the moving parts, and call `grade()` last. `amsterdam/skyline.js` shows it.

## Performance budget

- Use the baker for almost everything. A city should add at most about 25 draw calls: a few baked meshes, up to about 8 textured meshes or materials, and a handful of animated groups.
- Keep a city's own art light: about 120,000 triangles for the cities still in the old view. A rebuilt skyline may use more, as long as the whole scene, traffic included, stays within the limits in [rendering.md](rendering.md) at every size. Belgrade and Amsterdam stay under 270,000 triangles everywhere, with up to about 150 draw calls on wide screens. Rio goes over on very wide screens; do not treat that as the new limit. Prefer 8 to 16 segments on cylinders and domes.
- Canvas textures: 512 px or smaller unless a hero needs more. Reuse textures across buildings.
- No per-frame allocation in `update`.

## Checking your work

You must look at your own renders and keep improving until they are genuinely good.

```bash
node dev/shot.mjs "dev/view.html?city=<id>" /path/out.png 1280 800          # the game camera, desktop
node dev/shot.mjs "dev/view.html?city=<id>" /path/out.png 390 844           # the game camera, phone upright
node dev/shot.mjs "dev/view.html?city=<id>&view=landmarks" /path/out.png    # closer look at the landmark zone
node dev/shot.mjs "dev/view.html?city=<id>&view=close" /path/out.png        # closer still
node dev/shot.mjs "dev/view.html?city=<id>&view=left" /path/out.png         # also: right, side, top, street, traffic
node dev/shot.mjs "dev/view.html?city=<id>&pos=3,2,1&look=3,1.5,-3" out.png # any camera you like
```

Other viewer options: `t=12` (clock, for animation poses), `player=1&col=-2&row=5` (show the walker; `col` is counted from the middle column), `items=1`, `spots=1`. The script prints `PAGE ERROR` lines if your code throws. Then open the PNG with the Read tool and judge it honestly against the quality rules above.

Always check at least three screen shapes, because the field is different on each: `1280 800`, `1920 1080` and `390 844`. Skyline work needs all seven sizes in [the standard](#before-you-show-it).

Screenshots are rendered in software, so each takes several seconds. Write your images to the scratch directory you are given, never into the repository.

## Treat miniatures

`dev/souvenirs.js` builds one low-poly model per city ID with the same geometry toolkit as the street scenes. Each transparent WebP in `assets/souvenirs/` contains 24 orthographic views at 15° intervals in one row. Frame zero is used as a still. CSS advances the background one frame per step during a spin. The game needs no additional renderer.

After editing a model, start Walker and run `node dev/souvenirs.mjs` from the project root with Playwright available. Supply the port as an argument if different from 3000. Set `CHROMIUM_PATH` to use a system Chromium. Commit the updated strips alongside the model code. Playing the game needs no export step.
