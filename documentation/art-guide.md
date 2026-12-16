# Walker 3D art guide

Everything visual in the game is built in code with three.js (vendored in `vendor/`, imported as `three` through an import map). There are no model or image files. This guide is the contract every art module follows.

Related pages: [city-art.md](city-art.md) (the ten cities), [vehicles.md](vehicles.md), [walker-and-props.md](walker-and-props.md), [rendering.md](rendering.md) (how the stage uses these modules) and [tooling.md](tooling.md) (the viewer and screenshot script).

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

## Coordinates and scale

- 1 unit = 1 grid cell. `+x` is right, `+y` is up, `+z` points towards the camera.
- The crossing is `x` in `[0, 13]`, `z` in `[0, 12]`. Row 0 (`z` 0 to 1) is the far pavement with the photo spots; row 11 is the near pavement where the walker starts.
- Asphalt is at `y = 0`. Pavements, medians and the ground behind the far pavement are at `y = PAVE_H = 0.12` (exported from `ground.js`).
- Scale references: a car is 1.5 long, 0.62 wide, 0.5 high. The walker is 0.75 tall. A street lamp is about 1.2 tall, a tree 1.2 to 2.
- The camera looks from the near side, 47° above the horizon, towards `-z`. It is a fixed camera; see `Stage.fit()` in `stage.js`.

## What the camera sees (the envelope)

The **landmark zone** is the strip behind the far pavement: `x` from `-9` to `22`, `z` from `-7.2` to `-0.5`. A painted **sky wall** stands at `z = -7.5`.

On a landscape screen the top of the picture cuts through the scene, so the visible height depends on depth:

```
max visible height at depth z  ≈  6.8 + 0.62 * z      (z is negative)
z = -1.0 → 6.2      z = -2.6 → 5.2      z = -4.5 → 4.0      z = -7.0 → 2.5
```

So hero landmarks go near the front (`z` about `-1.2` to `-3.5`) and are at most about 5 units tall; mid-depth buildings stay under about 3.5; things at the back stay under about 2.5. Keep heroes clear of each other, and spread them across `x` 0 to 13 so they are all on screen on a phone held upright (which only shows `x` from about `-0.5` to `13.5`). Wide desktop screens show `x` from about `-6` to `19`, so dress the whole width.

On a phone held upright there is much more room above, and more of the sky wall shows. Nothing may look unfinished there: tall elements are fine, they just get cropped on landscape.

Things that would **hide the game** are forbidden: nothing taller than 0.5 inside `x` `[-0.5, 13.5]` for `z > -0.4` except what the ground builder already makes. Street dressing on medians and pavements must stay outside `x` `[-1, 14]` and under 1.4 tall, and anything on the near pavement (`z` > 12.8) must be outside `x` `[-2, 15]` or under 0.45 tall.

## The city module contract

Each city is one file, `js/gfx/cities/<id>.js`, with a default export:

```js
import { THREE, Bake, G, MAT, PROPS, canvasTex, facadeTex, building, flag, mulberry } from '../kit.js';
import { PAVE_H } from '../ground.js';

export default {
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
    ground: '#cfc8ba', // colour of the ground in the landmark zone
  },

  // Paint distant scenery on the sky wall (already filled with the sky gradient).
  // c is a 2D canvas context, 4096 x 1024 px, covering 96 x 24 world units.
  // o.sx(worldX) and o.sy(worldY) convert world units at the wall to pixels; o.unit is px per unit.
  // Paint clouds, sun, far mountains, haze, a distant skyline silhouette. Keep it soft: it is far away.
  backdrop(c, o) {},

  // Build the 3D scenery. Return { object, update(t, dt) }.
  // ctx: { game, env, city, theme }. game.rows[row].kind is 'lane' | 'safe' | 'goal' | 'start';
  // safe rows have .style 'pave' | 'grass'.
  build(ctx) {
    const b = new Bake();
    // ... b.add(...) lots of geometry ...
    const object = new THREE.Group();
    object.add(b.build());
    return { object, update(t, dt) {} };
  },
};
```

`update(t, dt)` runs every frame; `t` is seconds. Use it only for cheap animation (rotate a group, ripple a flag via `flag().userData.update(t)`).

## The toolkit (`kit.js`)

Read `js/gfx/kit.js` in full before you start; it is short. In brief:

- `G.*` geometry helpers: `box`, `rbox` (rounded), `cyl`, `cone`, `sphere`, `ico`, `dome`, `torus`, `lathe`, `extrude` (2D outline, with optional holes and bevel), `prism` (gable roof), `pyramid`, `tube`, `plane`. Pass `{ base: true }` to sit a shape on `y = 0`.
- `new Bake()` then `b.add(geometry, colour, { at, rot, scale, mat, to })` and finally `b.build()`. The baker merges everything into one mesh per material, which keeps the game fast. Materials: `matte` (default), `flat` (faceted), `paint` (glossy), `glass`, `metal`, `glow` (unlit, for lights).
- `facadeTex({...})` and `building(w, h, d, {...})` for textured window walls; `canvasTex(w, h, draw)` for any custom texture (clock faces, signs, mosaics, arcades with transparency).
- `PROPS.tree / lamp / bollard / bench` and `flag(draw)`.
- You may add your own helpers **inside your own file**. Do not edit `kit.js`, `stage.js`, `ground.js` or any file you do not own; if you need a change there, say so in your final report.

## Performance budget

- Use the baker for almost everything. A city should add at most about 25 draw calls: a few baked meshes, up to about 8 textured meshes or materials, and a handful of animated groups.
- Keep a city under about 120,000 triangles. Prefer 8 to 16 segments on cylinders and domes.
- Canvas textures: 512 px or smaller unless a hero needs more. Reuse textures across buildings.
- No per-frame allocation in `update`.

## Checking your work

You must look at your own renders and keep improving until they are genuinely good.

```bash
node dev/shot.mjs "dev/view.html?city=<id>" /path/out.png 1280 800          # the game camera, desktop
node dev/shot.mjs "dev/view.html?city=<id>" /path/out.png 420 860           # the game camera, phone upright
node dev/shot.mjs "dev/view.html?city=<id>&view=landmarks" /path/out.png    # closer look at the landmark zone
node dev/shot.mjs "dev/view.html?city=<id>&view=close" /path/out.png        # closer still
node dev/shot.mjs "dev/view.html?city=<id>&view=left" /path/out.png         # also: right, side, top, street, traffic
node dev/shot.mjs "dev/view.html?city=<id>&pos=3,2,1&look=3,1.5,-3" out.png # any camera you like
```

Other viewer options: `t=12` (clock, for animation poses), `player=1&col=6&row=5` (show the walker), `items=1`, `spots=1`. The script prints `PAGE ERROR` lines if your code throws. Then open the PNG with the Read tool and judge it honestly against the quality rules above.

Screenshots are rendered in software, so each takes several seconds. Write your images to the scratch directory you are given, never into the repository.
