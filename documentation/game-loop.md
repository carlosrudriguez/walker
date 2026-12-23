# Game loop, modes and saved progress (`js/main.js`)

`main.js` is the shell: it owns the current `Game`, runs the frame loop, handles input, switches screens and keeps the save. Input is covered in [controls.md](controls.md); the screens and HUD in [interface.md](interface.md).

## Start-up

The page restores the [language preference](localisation.md) from `walker.language` and translates the interface before importing `main.js`.

1. Create the `Stage` (3D), `Fx` (2D effects), `Sfx` (sound effects) and `Music` (city soundtracks).
2. `await` the model modules (`loadParts()`) and the art of the menu's city (`loadCity`), or of the city in `?city=`. A broken model module logs an error and falls back to a plain stand-in. If the city's art fails, start-up stops and the splash offers a reload.
3. `layout()`, `showMenu()`, then start `requestAnimationFrame(frame)`. Measure first: before `layout()` the stage is 1×1 pixels, which asks for the widest possible field.
4. Load the art of the other cities behind the menu. `main.js` exports the promise as `artLoaded`; `index.html` waits for it before it makes the [offline copy](installation.md#updating-the-offline-copy).

## Modes

`mode` is one of:

| Mode | What runs | Screen |
| --- | --- | --- |
| `menu` | A demo game (traffic only, no walker) behind the title | `#screen-menu` |
| `setup` | Demo behind the [pass-and-play](pass-and-play.md) form | `#screen-setup` |
| `ready` | Both clocks and traffic frozen | `#screen-ready` |
| `intro` | Traffic and the timer stay frozen until a tap, click or key press | `#screen-intro` |
| `play` | The game | none |
| `pause` | Nothing | `#screen-pause` |
| `clear` | Traffic flows behind the result | `#screen-clear` |
| `over` | Traffic flows behind the result | `#screen-over` |
| `win` | Traffic flows behind the result | `#screen-win` |

`setMode(m)` switches. `show()` toggles the screens and sets two hooks the stylesheet uses: `body.in-game` (anything except menu and setup) and `body[data-mode]`.

## Flow

- `startCity(i, score)` and `toMenu()` go through `withArt()`. If the city's art has not arrived, it makes the page inert and shows the [loading screen](interface.md#waiting-for-a-city) until it has. If the art fails, that screen stays and asks for a reload.
- `arrive(i, score)` builds a `Game`, hands it to the stage (`setGame`), fills the arrival card and enters `intro`.
- `dismissIntro()` starts solo play or shows the first player's Ready screen in pass-and-play.
- When `game.done === 'clear'`: `onClear()` updates the save, then shows the city-complete screen, or the victory screen when the passport fills. "Next" carries the score to the following destination. After Lima it offers any missing stops.
- When `game.done === 'over'`: `onOver()`. "Try again" restarts the same city with the score the player arrived with (`startScore`) and fresh lives.

## The frame

See the diagram in [architecture.md](architecture.md). Details worth knowing:

- `dt` is clamped to 0.05 s, so a slow device plays in slow motion rather than skipping collisions.
- In `play`, the simulation advances in sub-steps of at most 1/120 s.
- `handleEvents()` turns `game.events` into sounds and effects. Effects use `stage.cellToScreen(x, z, height)` to project game coordinates to CSS pixels. It converts to scene coordinates and calls `stage.toScreen()`.
- The express-lane siren and the last-eight-seconds tick are driven from the state of the game each frame, not from events. The tick restarts whenever the clock is back above eight seconds or the turn passes to the other player, so every countdown ticks from its first second.
- `frame()` asks for the next animation frame before doing anything else, so an exception in one frame is reported in the console without stopping the game.
- `updateHud()` and the pass-and-play seat pins write to the DOM only when a value changes.

## Resizing

A `ResizeObserver` watches the stage and HUD so the game uses the dimensions the browser actually laid out after a rotation or toolbar change. A size change releases any active canvas drag. `layout()` re-aims the camera at once, then `refit()` runs 120 ms after the last resize. If the field keeps its shape, only the camera and the effects canvas (`fitFx()`) are refitted. Otherwise a new `Game` is built for the new field from `snapshot()` (see [gameplay.md](gameplay.md)). A solo walker who is taking a photo or falling is never rebuilt mid-way: `refit()` retries every 200 ms until that ends, because the photo or the lost life would otherwise be thrown away (a city could become impossible to finish, or a last life could come back).

## Saved progress

`localStorage` key `walker.save.v1`:

```js
{ unlocked: 0..14, stamps: string[], finished: boolean, best: number, sound: boolean, music: boolean, character: string, stars: string[], souvenirs: string[] }
```

`sound` controls effects. When `music` is missing it inherits the old sound preference, so returning players who muted the game stay muted. The solo `character` is Man (default), Woman or Non-binary. Pass-and-play uses its own two choices.

`unlocked` is the highest city index the player may start. `stamps` holds the IDs of completed cities. Only a full passport sets `finished`.

`js/progress.js` translates saves without `stamps` using the original ten-city order. Returning players keep access to their previous destination. Players who already finished Lima can visit just the five new cities, beginning in Geneve. Stars and treats are independent of stamps.

Reading and writing are wrapped in `try` so private browsing just plays without saving. If you change the shape, bump the key or migrate in `loadSave()`.

`stars` holds unique city IDs shared by both modes. Collection saves immediately, even if the attempt later ends in a loss. `loadSave()` starts older saves with an empty collection and filters duplicates and unknown IDs. See [City Stars](city-stars.md).

The Treats collection keeps the original `souvenirs` field and stores city IDs so existing saves retain their treats. Older saves start with an empty collection and retain their stamps and scores.

## Developer parameters

- `?city=N` (1 to 15) starts straight in that city, ignoring locks.
- `?debug` exposes `window.walker = { game, mode, stage, save }` for tests. See [tooling.md](tooling.md) for recipes to force each screen.
