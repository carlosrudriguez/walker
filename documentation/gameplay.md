# Gameplay rules (`js/world.js`)

`world.js` is the whole game as a simulation: no drawing, no DOM, no timers of its own. `main.js` creates a `Game` per city, calls `game.update(dt)` and `game.input(dir)`, and reads the state back.

## The field

- 13 columns by 12 rows (`COLS`, `ROWS`). Row 0 is the far pavement, row 11 the near pavement; the walker starts at column 6, row 11.
- The ten rows between come from the city definition (see [levels.md](levels.md)). Each is either a **lane** or a **safe** row (pavement or grass).
- Row 0 can only be entered at a **photo spot** that has not been used yet. Three spots sit at columns 2, 6, 10; four at 1, 4, 8, 11.

## Traffic

A lane is a fixed pattern of vehicles that loops forever (`buildLane`). Every vehicle in a lane shares one offset function of time (`laneOffset`), so:

- the road is a pure function of the clock: no randomness after the level is built, which is what makes the verifier and the play-through bot possible;
- vehicles in a lane can never bunch up or collide with each other.

Lane options: `dir` (+1 right, -1 left), `speed` (cells per second), a weighted mix of vehicle `types`, a `gap` range between vehicles, `wave` (the whole lane pulses between fast and slow) and `express` (one very fast vehicle that comes round rarely, announced by a warning: `expressWarning`).

Vehicle lengths live in `VTYPES`. Collision is a 1D overlap test along the lane (`laneHit`): the walker is 0.54 cells wide (`PLAYER_HALF = 0.27`) and each vehicle's box is shrunk by 0.07 at both ends, so near misses are forgiving.

## The walker

- Moves one cell per hop; a hop takes 0.11 s (`HOP_TIME`). One further input is buffered during a hop.
- The logical cell changes when the hop starts; collision uses the interpolated position, tested against the destination row.
- States: `idle`, `hop`, `photo` (1.0 s after reaching a spot), `dead` (1.15 s after being hit or timing out).

## A crossing, a city

1. Each crossing has a clock (`city.time` seconds). Running out costs a life.
2. Reaching a photo spot marks it taken and returns the walker to the start for the next crossing.
3. When every spot is taken the city is complete (`game.done = 'clear'`).
4. Three lives per city. At zero, `game.done = 'over'`.

## Pick-ups

- Three **souvenirs** are placed on ordinary lanes at the start of each crossing (never on express lanes).
- One **heart** per city can appear from the second crossing on, if a life has been lost. It restores a life.

## Scoring

| Event | Points |
| --- | --- |
| Reaching a row for the first time in a crossing | 10 |
| Souvenir | 100 |
| Close call: stepping out of a lane with an approaching bumper under 0.8 cells away | 50 |
| Photo | 200 + 5 per second left on the clock |
| City complete | 500 + 200 per life left |

## Events

`game.events` is a list the shell drains every frame. Types: `hop`, `bump` (blocked move), `close`, `souvenir`, `heart`, `photo` (with `bonus`, `last`), `die` (with `cause`: `hit` or `time`), `spawn`, `clear`, `over`.

## Changing the rules safely

- Keep `world.js` free of browser code and of imports from other layers.
- Keep traffic deterministic. If you add randomness to gameplay, the verifier and bot stop being proofs.
- After any rule or level change run `node tools/verify.mjs` (see [tooling.md](tooling.md)).
