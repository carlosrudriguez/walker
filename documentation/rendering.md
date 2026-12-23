# The 3D stage (`js/gfx/stage.js`, `js/gfx/ground.js`, `js/gfx/fallback.js`)

The stage is the bridge between the simulation and three.js. `main.js` gives it a `Game` (`stage.setGame(game)`), then calls `stage.update(t, dt)` and `stage.render()` every frame. The stage reads the game; it never changes it.

## What `setGame` builds

The sky wall, the light and the city's landmark band (`build`) are made once per city (`buildBand`) and kept while the window changes shape. Everything else, the field, is torn down and rebuilt for each new game, which includes every change of window shape:

1. **Environment** from the city's art module (`env`, merged over `DEFAULT_ENV`): sky colours, sun, hemisphere light, fog, exposure, plus `night`, `wet` and `rain`.
2. **Sky wall**: a 96 by 24 unit plane carrying a 4096 by 1024 canvas texture. It is filled with the sky gradient, then the city's `backdrop()` paints distant scenery on it. It stands at the `wallZ` of the city’s art module, which every city sets to -20; `FAR_Z` (-7.5) is only the default.
3. **Reflections**: a tiny sky-gradient environment map, so paint, glass and wet roads reflect the right colours (`reflect()`). It is drawn on the graphics card, so it is drawn again when a browser drops the WebGL context and restores it.
4. **Features**: for each named feature of the level the city's art module may return its own model (`feature(f, box, ctx)`); otherwise `ground.js` draws a plain one.
5. **Ground** (`buildGround` in `ground.js`), cell by cell from `game.cells`: asphalt at `y = 0`; pavements and medians at `PAVE_H = 0.12`; water at `WATER_H`; kerb stones wherever a cell meets a lower one; lane paint; hedges, planters and Rome's blocks; plain bridges, islands, crossings, decks and fountains. On top of that, surface detail laid flat from a sprite atlas: manholes, drains, cracks, patches, tyre and oil marks, worn paint, paving patterns per style, quay walls, ripples on water. It is seeded from the city, so a city looks the same every time, and costs about 15 draw calls and 15,000 to 30,000 triangles.
6. **City field art**: the module's `field(ctx)` result (flat detail and things on cells the walker cannot use).
7. **Traffic**: enough copies of every vehicle model to carry its stream across the whole view. The pattern is periodic, so copies sit one period apart along the stream's path.
8. **Props**: one photo spot per spot, warning signs for express lanes, the walker. Souvenirs and hearts are created and removed as `game.items` changes.
9. **Rain** particles when `env.rain > 0`.

Rio sets `plain.paving` to false to keep generic pavement decals and random kerb cuts off its wave mosaic and beach.

Changing [language](localisation.md) calls `setGame` with the same game. The stage rebuilds the demo's field if the city declares `localisedSigns` or has a bus lane. It keeps the skyline, which carries no translated words. The shared ground atlas keeps one copy and repaints it when the bus lane label changes.

`frameBand()` leans and scales the landmark band (see [city-art.md](city-art.md#front-facing-3d-skylines)). It runs from `fit()`, so it follows every change of window shape. The ground between the far pavement and the sky wall belongs to the band and leans with it.

## The camera and the field

A fixed perspective camera, 30° field of view, looking down at 47° (`CAM_PITCH`, `CAM_FOV`).

**The playing field fills the screen below the landmark band.** `stage.viewFor(rows)` works out the field for the current window and returns a `view`, which `main.js` passes to `new Game(...)`:

- `view.half[row]`: how many columns either side of the centre are fully on screen in that row. They are playable; the walker can go wherever the player can see. Far rows get more columns than near ones because of perspective.
- `view.d`: the depth of one row in scene units. 1 on wide screens. On a tall screen the camera is set by width instead (nine columns at the near row), and rows are deepened, up to 1.7, for as long as a landmark at full size still fits between them and the HUD, so that a notch does not squeeze the skyline.
- `view.dist`: the camera distance chosen for this screen (by the landmark band on wide screens, by the width on tall ones); `fit()` reuses it.

`frameSkyline()` then sizes the landmark band. On upright screens the band grows until its tallest landmarks (`TALLEST`) sit just under the HUD; elsewhere it is full size, or as large as the city's `span` allows. See [city-art.md](city-art.md).

`fit()` places the camera for the current game's view: the near edge of the last row sits on the bottom of the screen, and on wide screens a reference landmark top (`TOP_Y = 5.4` at `TOP_Z = -2.6`) sits just under the HUD. It also records the stretch of ground on screen (`stage.span`), used to draw traffic far enough either side and to fit the sun's shadow box (`fitShadow`).

Game positions convert to the scene with `sceneX(x)` and `z * d` (`ground.js`); `stage.cellToScreen(x, z, y)` goes on to CSS pixels for the effects layer.

When the window changes shape, `main.js` `refit()` asks for a new view and, if it differs, builds a new `Game` for it and carries progress over. The stage rebuilds the field and keeps the sky, lights and landmark band for the same city. Place field geometry from the view so it follows the new grid.

The HUD height is the only inset. The whole field accepts drags.

The numbers artists need about the landmark band, and the rules about what may stand in the field, are in [art-guide.md](art-guide.md).

## Per frame (`update`)

- Position and turn every visible vehicle copy along its stream's path (`streamOffset`, `pathPoint`), raised on a deck where the stream runs on one; call each model's optional `userData.update(t, speed)`.
- Update spots, items, warnings (strength from `expressWarning`) and the lane glow under an express vehicle.
- Hand the walker its state (position, hop progress, facing, state, cause of death).
- Call the city's `update(t, dt)` for its own animation.
- Apply camera shake from `stage.shake` (set by `main.js` from the effects layer).

## Resilience

`loadParts()` imports `vehicles.js`, `walker.js` and `props.js` dynamically and wraps each factory: if a module fails to load or a factory throws, the plain stand-in from `fallback.js` is used and the error is logged. City art loads the same way (`cities/index.js`), and `build()` is wrapped in `try`. One broken art file therefore degrades one thing instead of blanking the game. When you see boxes where models should be, read the console.

## Performance

- Budget per city, traffic included: roughly 80 to 130 draw calls and 120,000 to 270,000 triangles. Measure with `stage.renderer.info` in the viewer. three.js clears those counts after drawing the shadows, so they leave the shadow pass out. With it, a city at 1280 × 800 can draw about twice as many triangles (Copenhagen 468,000 instead of 231,000).
- Shadows: one directional light, PCF soft shadows, 2048 px map (1024 on small screens).
- Pixel ratio is capped (1.75, or 2 on small screens). `watchFrameRate()` then lowers resolution in steps when the average frame takes over 25 ms, down to 55 % of the cap. It never raises it again within a session. `setGame()` restarts its sampling after every build, so the stall of building a city and compiling its shaders is never counted against the device. It runs before the frame is drawn, and `resize()` draws the city again, because a change of size clears the canvas.
- **Freeing the old scene.** `setGame()` and `buildBand()` do not dispose the old world and band straight away: they `retire()` them, build the new scene, and only then `releaseRetired()` frees the geometries and textures that the new scene does not use. Models and textures cached by `vehicles.js`, `props.js` and `ground.js` are therefore kept on the graphics card across a retry, a refit or a return to the menu instead of being uploaded again; anything the previous city alone used is freed. Materials are never disposed of: that would throw away their shader programs, which the next city would compile again. Their number levels off at about ninety after a tour of every city. Every texture slot of a material is considered, not only `map`.
- After a build, `render()` calls `renderer.compile()` before the first draw, so that the graphics card prepares the shaders side by side.
- A mesh that swaps between several geometries (the pedalling frames of bikes and cargo bikes) lists them all in `userData.geometries`, so none of them is kept or leaked by accident.
- A pick-up that is collected or replaced is freed at once, except for what other objects still use.
- When the city changes, `pruneTextures()` in `ground.js` drops the ground textures the new city does not use (each is a canvas of up to a megabyte). The painters are seeded, so a later visit repaints exactly the same picture.
- **Canvas blur.** In Chromium a canvas `filter: blur()` is applied to a layer the size of the current clip, which is the whole 4096 × 1024 sky wall unless limited. Clip every blurred fill to its own box (Rome's former `within()` helper adds four times the blur radius plus 4 px): painting Rome's backdrop fell from about 40 s to 0.3 s in software rendering with no visible change.

## Things that are easy to break

- **Sky wall and tone mapping.** The wall and `glow` materials are `toneMapped: false`. If you add post-processing with an output pass, tone mapping will be applied to them too and every city's sky will shift.
- **The copies.** Vehicle models must share geometry through a cache (they do); unique geometry per copy would multiply memory.
- **Insets.** If the HUD changes size, `layout()` must still report its height or landmarks will hide under it.
- **Fixed numbers.** Anything in the field placed at a fixed scene position will be wrong on some screen. Use the view.
