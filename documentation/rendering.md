# The 3D stage (`js/gfx/stage.js`, `js/gfx/ground.js`, `js/gfx/fallback.js`)

The stage is the bridge between the simulation and three.js. `main.js` gives it a `Game` (`stage.setGame(game)`), then calls `stage.update(t, dt)` and `stage.render()` every frame. The stage reads the game; it never changes it.

## What `setGame` builds

For each new game the whole city is torn down and rebuilt:

1. **Environment** from the city's art module (`env`, merged over `DEFAULT_ENV`): sky colours, sun, hemisphere light, fog, exposure, plus `night`, `wet` and `rain`.
2. **Sky wall**: a 96 by 24 unit plane at `z = -7.5` (`FAR_Z`) carrying a 4096 by 1024 canvas texture. It is filled with the sky gradient, then the city's `backdrop()` paints distant scenery on it.
3. **Reflections**: a tiny sky-gradient environment map, so paint, glass and wet roads reflect the right colours.
4. **Ground** (`buildGround` in `ground.js`): asphalt lanes at `y = 0`; pavements, medians and the plaza raised to `PAVE_H = 0.12`; kerbs, lane markings, bike and bus lane surfaces, the hedges that fence the photo spots.
5. **City art**: the module's `build(ctx)` result (landmarks, street dressing).
6. **Traffic**: four copies of every vehicle model. The lane pattern is periodic, so copies are placed one period apart to continue the traffic beyond the 13 playable columns on wide screens.
7. **Props**: one photo spot per spot, warning signs for express lanes, the walker. Souvenirs and hearts are created and removed as `game.items` changes.
8. **Rain** particles when `env.rain > 0`.

## The camera

A fixed perspective camera, 30° field of view, looking down at 47° from behind the near pavement (`CAM_PITCH`, `CAM_FOV`). `fit()` runs on every resize and finds the closest distance at which all of these are on screen:

- the near kerb, sitting just above the bottom inset;
- both sides of the 13 playable columns;
- a reference landmark top (`TOP_Y = 5.4` at `TOP_Z = -2.6`), just under the top inset.

The insets come from `main.js` `layout()`: the HUD height on top, and the touch pad height underneath on an upright phone. On landscape screens height is the limit; on upright phones width is, and the spare height shows more sky.

`fit()` also works out how far left and right traffic must be drawn (`visX`) and sets the fog range from the camera distance.

Because the top of the picture cuts through the scene, visible height depends on depth. The numbers artists need are in [art-guide.md](art-guide.md) ("What the camera sees").

## Per frame (`update`)

- Position every visible vehicle copy from `laneOffset` and `vehicleX`; call each model's optional `userData.update(t, speed)`.
- Update spots, items, warnings (strength from `expressWarning`) and the lane glow under an express vehicle.
- Hand the walker its state (position, hop progress, facing, state, cause of death).
- Call the city's `update(t, dt)` for its own animation.
- Apply camera shake from `stage.shake` (set by `main.js` from the effects layer).

## Resilience

`loadParts()` imports `vehicles.js`, `walker.js` and `props.js` dynamically and wraps each factory: if a module fails to load or a factory throws, the plain stand-in from `fallback.js` is used and the error is logged. City art loads the same way (`cities/index.js`), and `build()` is wrapped in `try`. One broken art file therefore degrades one thing instead of blanking the game. When you see boxes where models should be, read the console.

## Performance

- Budget per city, all in: roughly 80 to 130 draw calls and 120,000 to 270,000 triangles. Measure with `stage.renderer.info` in the viewer.
- Shadows: one directional light, PCF soft shadows, 2048 px map (1024 on small screens).
- Pixel ratio is capped (1.75, or 2 on small screens). `watchFrameRate()` then lowers resolution in steps when the average frame takes over 25 ms, down to 55 % of the cap. It never raises it again within a session.
- `disposeWorld()` frees geometries, materials and textures of the old city, except the shared materials in `kit.js` (`MAT`).

## Things that are easy to break

- **Sky wall and tone mapping.** The wall and `glow` materials are `toneMapped: false`. If you add post-processing with an output pass, tone mapping will be applied to them too and every city's sky will shift.
- **The four copies.** Vehicle models must share geometry through a cache (they do); creating unique geometry per copy would quadruple memory.
- **Insets.** If the HUD or pad changes size, `layout()` must still report the right numbers or landmarks will hide under the HUD.
