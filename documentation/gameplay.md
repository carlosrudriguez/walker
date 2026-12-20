# Gameplay rules (`js/world.js`)

See [pass-and-play](pass-and-play.md) for the two-player changes to the solo rules below.

`world.js` runs the simulation: no drawing, no DOM, no timers of its own. `main.js` creates a `Game` per city, calls `game.update(dt)` and `game.input(dir)`, and reads the state back.

## The field

- A grid of cells. Columns are numbered across a wide strip (`GRID_W = 61`) with `CENTER` in the middle. Rows run from 0 (the far pavement) to `game.last` (the near pavement); the walker starts at `(CENTER, game.last)`. The number of rows depends on the city.
- **How much of the grid is playable depends on the screen.** The shell passes a `view` to the game: `view.half[row]` is the number of columns either side of the centre that are on screen, and so playable, in that row. The narrowest field is nine columns (`MIN_HALF = 4`). Without a view (tools) the field is 13 columns.
- Each cell has a kind `k`: `'walk'` (safe ground), `'road'` (walkable, with traffic) or `'block'` (cannot be entered: water, barriers, hedges, buildings, a used photo spot).
- Positions are in cells: the centre of cell `(col, row)` is `x = col + 0.5`, `z = row + 0.5`.
- A city's rows come from its definition (see [levels.md](levels.md)). Features are then laid over them and may change cells: a bridge makes water walkable, an island opens a barrier, and so on.
- **Photo spots** are cells. Most cities have them on the far pavement, which is hedged off everywhere else; Rome has them inside its piazzas.

## Traffic

Traffic runs in **streams**. A stream is a fixed pattern of vehicles that loops for ever along a **path**, and every vehicle in it shares one offset function of time (`streamOffset`), so:

- the road is a pure function of the clock: no randomness after the level is built, which is what makes the verifier and the play-through bot possible;
- vehicles in a stream can never bunch up or collide with each other.

Paths come in three kinds (`rowPath`, `colPath`, `polyPath`): straight along a row (ordinary lanes), straight along a column (the cyclists on Lima's bridge), or through a list of points with bends (Rome's streets). `pathProject` and `pathPoint` convert between positions and distance along a path.

Stream options: `dir`, `speed` (cells per second), a weighted mix of vehicle `types`, a `gap` range, `wave` (the whole stream pulses between fast and slow), `express` (one very fast vehicle that comes round rarely, announced by `expressWarning`) and `twoWay` on a lane row (a second stream the other way on the same strip, as on Santiago's cycle track).

Collision (`game.hazard(t, x, z, deck)`): the walker is on a road if within half a cell of its centre line, and is hit if a vehicle covers that point. The walker is 0.54 cells wide (`PLAYER_HALF = 0.27`) and vehicles are shrunk by 0.07 at both ends, so near misses are forgiving.

On tall screens the distance between rows increases. On Rome’s streets and Lima’s bridge, `vehiclePose` gives both the renderer and the collision check the same centre and heading. The collision check measures distance along and across the vehicle in scene units, keeping its length fixed even as the road stretches.

## Features that change the rules

| Feature | What it does |
| --- | --- |
| `bridge` | Walkable cells across rows of water. The only way over. |
| `island` | Walkable cells in a barrier row, with the monument's own cell blocked. |
| `zebra` | Traffic on those lanes gives way: once the walker stands at either kerb or on the stripes, each lane rolls on until a gap sits over the crossing and then waits (`updateZebras`). The lane resumes when the walker leaves. Stepping out before the cars have stopped is still dangerous. |
| `deck` | A raised bridge along the walker's way, over several lanes. It can only be joined or left at its ends. While on it the walker is clear of the traffic below but in the way of cyclists riding along it, one stream per column, in opposite directions. Their path carries on across both pavements. |
| `piazza` | Rome: an open square with a blocked fountain cell and a photo spot in front of it. |

Rome is laid out by `js/rome.js` (hooked in as `city.build`): it generates winding streets, blocks, alleys and piazzas for whatever width the view gives, and checks that every piazza can be reached on foot.

## The walker

- Moves one cell per hop; a hop takes 0.11 s (`HOP_TIME`). One further input is buffered during a hop. `game.canMove` decides whether a step is allowed.
- The logical cell changes when the hop starts; collision uses the interpolated position.
- States: `idle`, `hop`, `photo` (1.0 s after reaching a spot), `dead` (1.15 s after being hit or timing out).

## A crossing, a city

1. Each crossing has a clock (`city.time` seconds). Running out costs a life.
2. Reaching a photo spot marks it taken and returns the walker to the start for the next crossing.
3. When every spot is taken the city is complete (`game.done = 'clear'`).
4. Three lives per city. At zero, `game.done = 'over'`.

## Pick-ups

- Three **gold coins** are placed on ordinary road cells at the start of each crossing (never on express lanes, crossings or decks).
- The third coin in one city attempt immediately saves the city treat, even if the player later runs out of lives. In pairs both players contribute to the same goal. Coins carry across photos, lives and screen changes. Restarting the city resets the counter. Extra coins still score, and each city has only one treat.
- One **heart** per city can appear from the second crossing on, if a life has been lost. It restores a life.

## Scoring

| Event | Points |
| --- | --- |
| Reaching a row for the first time in a crossing | 10 |
| Gold coin | 100 |
| Close call: stepping out of a lane with an approaching bumper under 0.8 cells away | 50 |
| Photo | 200 + 5 per second left on the clock |
| City complete | 500 + 200 per life left |

## Events

`game.events` is a list the shell drains every frame. Types: `hop`, `bump` (blocked move), `close`, `souvenir` (gold coin with cumulative `coins`), `heart`, `photo` (with `bonus`, `last`), `die` (with `cause`: `hit` or `time`), `spawn`, `clear`, `over`, and in pass-and-play `handoff` (with `active` and `leg`; see [pass-and-play.md](pass-and-play.md)).

## Changing the rules safely

- Keep `world.js` free of browser code and of imports from other layers.
- Keep traffic deterministic. If you add randomness to gameplay, the verifier and bot stop being proofs. The one place traffic reacts to the player is the zebra crossing; the verifier and the bot stay off it, so the proof never depends on it.
- When the window changes shape the shell builds a new `Game` for the new view and carries progress over with `snapshot()` / `carry`: photos taken, lives, score, coins, crossings, the clock, each stream's zebra `delay` (so London's crossing traffic does not jump) and the pick-ups still on the road (re-placed only if they now fall outside the field, so a resize never hands out fresh coins). A solo walker in the middle of a photo or a fall is not carried over; the shell waits until that ends (see [game-loop.md](game-loop.md)).
- After any rule or level change run `node tools/verify.mjs` (see [tooling.md](tooling.md)).
