# Screen effects (`js/fx2d.js`)

Short-lived 2D effects drawn on a transparent canvas (`#fx`) above the 3D scene: particle bursts, floating score text and the white camera flash. They are drawn in screen space so they stay crisp and cost almost nothing.

## API

```js
const fx = new Fx(canvas);
fx.resize(w, h, unit);            // unit = on-screen size of one cell in CSS px; scales the effects
fx.burst(x, y, colours, n, speed);
fx.text(x, y, 'PHOTO +250', '#fff');
fx.flash = 0.85;                  // fades out by itself
fx.shake = 1;                     // fades out by itself; main.js copies it to stage.shake
fx.update(dt); fx.draw();
fx.clear();                       // drop everything (on starting a city)
```

Positions are CSS pixels. `main.js` gets them from the 3D scene with `stage.toScreen(x, y, z)`; the helper `cellScreen(col, row, lift)` does it for a grid cell.

## Notes

- `#fx` has `pointer-events: none` so it never blocks swipes on the scene. Keep it.
- Effects do not follow the camera once spawned. That is fine because the camera is fixed; it would need revisiting if the camera ever moves.
- Rain is not here: it is 3D, in `stage.js`.
- `draw()` does nothing while there is nothing to show and the canvas is already clear, so the overlay is not redrawn and recomposited every frame for nothing. Finished effects are dropped in place, without a new array each frame.
- `main.js` calls `fx.resize()` (through `fitFx()`) whenever the window changes size, even when the playing field keeps its shape, so effects never appear stretched or out of place.
