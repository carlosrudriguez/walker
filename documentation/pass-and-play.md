# Two-player pass-and-play

Choose Two players, then a city. Both players choose a walker and agree who starts. The starter and partner alternate twice on the same device. Each reaches a gold diamond, then each reaches any camera. Sharing a character, diamond or camera is allowed. The active number is underlined in the lives display and outlined on the field.

## Turns

Pass `team: { characters: ['Man', 'Woman'], starter: 0 }` to the Game options. The other character choice is `Non-binary`. The starter is a zero-based seat index. The shell keeps these options through retries and subsequent cities.

- The Game owns the active walker, lives and clock. The Team in `js/team.js` stores parked snapshots and exposes `turn` (0–3), `active` (0–1), `leg` (1–2), `waiting` and `ready`.
- The first two turns end on landing at a stop. Turn three ends after the photo animation. Each emits a handoff event with the next active seat and leg. The Ready screen freezes the simulation and clears input. Only the active walker interacts with traffic and items.
- Each player keeps their remaining seconds between legs. A collision or timeout costs one life and resets that player's timer and position. The current target stays the same. No extra hearts appear.
- Losing the last life ends the city for both. A retry restores the score at arrival and starts both players again. Only the fourth photo turn clears the city. The tally includes both players' remaining lives. Unlocks and stamps are shared. Only solo updates the saved best.

## Stops and presentation

Rows start at zero on the far edge. The game marks safe pavement in Copenhagen, Geneve, Paris, London and Belgrade on row 6, Amsterdam on the middle quay on 8, Barcelona and Berlin on 5, Rio de Janeiro on 4, Buenos Aires on 9, México City on the islands in row 6, Tbilisi and Santiago on 5. Rome uses safe alleys and piazzas on rows 6–8. In two-player Lima a pavement replaces lane 6. Bridge users can also hand off after leaving the cycle ramp on row 1. The solo city definitions remain unchanged.

The stage displays one model per seat. Numbers and a small visual offset distinguish walkers sharing a cell. The offset never affects collisions. Preview the three models at `dev/walker-test.html?team&n=3&face=down`. The setup form and handoff messages live in `js/team-ui.js` and use `css/team.css`.

## Checks

Run `node tools/team.test.mjs` for timed routes through all fifteen cities, both starting orders, handoffs, retries and shared finishes. With the local server running, use `node tools/team-browser.mjs` for Chromium keyboard setup, pause, rotation during handoff, team loss and retry. Set CHROMIUM_PATH to the Chromium executable when using a system installation.
