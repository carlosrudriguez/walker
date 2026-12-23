// Checks that every city can be beaten and reports how tight each one is.
//
// For every photo spot, a spread of starting moments and several screen shapes
// (the field's width depends on the screen), a breadth-first search over
// (cell, time) looks for a way there. The search uses a slowed-down player (one
// action per `step` seconds) and an extra safety margin around the walker, so
// "solvable" means solvable with human reactions, not frame-perfect play.
// "slack" is the largest margin at which every sampled start still has a
// route: bigger means easier.
//
// Crossings where traffic gives way to the walker are not used: the search
// stays off them, so the proof never depends on traffic reacting to the player.
//
//   node tools/verify.mjs            every city
//   node tools/verify.mjs lima       one city, with a line per screen shape

import { CITIES } from '../js/cities.js';
import { Game, GRID_W, CENTER, HOP_TIME, PLAYER_HALF } from '../js/world.js';

const MOVES = [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]];
const STEP = 0.2;
const STARTS = Array.from({ length: 12 }, (_, i) => i * 1.37);
const MARGINS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.15, 1.3, 1.5, 1.75, 2.0, 2.5];

// Screen shapes to prove: the half-width of the field at the near row and how
// much wider it gets towards the far row (the camera sees more further away).
const VIEWS = [
  { name: 'phone', near: 4, spread: 1 },
  { name: 'tablet', near: 6, spread: 2 },
  { name: 'desktop', near: 9, spread: 4 },
  { name: 'wide', near: 12, spread: 5 },
];

// Tall phones deepen the rows by `d`, up to 1.7 in stage.js. Collisions follow
// where traffic does not run along a row: Rome's bends and Lima's bridge.
const DEEP = [1.35, 1.7].map((d) => ({ ...VIEWS[0], name: `phone x${d}`, d }));

function viewFor(city, v) {
  const R = city.rows.length + 2;
  return { d: v.d, half: Array.from({ length: R }, (_, r) => v.near + Math.round((v.spread * (R - 1 - r)) / (R - 1))) };
}

function safeStep(game, t, c, r, nc, nr, margin) {
  const deckHop = game.onDeck(c, r) || game.onDeck(nc, nr);
  const deckEnd = game.onDeck(nc, nr);
  for (let tau = 0; tau <= STEP + 1e-9; tau += 0.02) {
    const k = Math.min(1, tau / HOP_TIME);
    const x = c + (nc - c) * k + 0.5;
    const z = r + (nr - r) * k + 0.5;
    if (game.hazard(t + tau, x, z, k < 1 ? deckHop : deckEnd, PLAYER_HALF + margin)) return false;
  }
  return true;
}

// Time of the fastest way to the spot, or null.
function solve(game, spot, t0, margin, limit) {
  let frontier = new Set([game.last * GRID_W + CENTER]);
  const K = Math.floor(limit / STEP);
  for (let k = 0; k < K; k++) {
    const t = t0 + k * STEP;
    const next = new Set();
    for (const s of frontier) {
      const c = s % GRID_W;
      const r = (s / GRID_W) | 0;
      for (const [dc, dr] of MOVES) {
        const nc = c + dc;
        const nr = r + dr;
        if ((dc || dr) && !game.canMove(c, r, nc, nr)) continue;
        if (next.has(nr * GRID_W + nc)) continue; // already reached at this step
        const cell = game.cells[nr][nc];
        if (cell.zebra || cell.zebraKerb) continue;
        if (cell.spot && cell.spot !== spot) continue;
        if (!safeStep(game, t, c, r, nc, nr, margin)) continue;
        if (cell.spot === spot) return (k + 1) * STEP;
        next.add(nr * GRID_W + nc);
      }
    }
    if (next.size === 0) return null;
    frontier = next;
  }
  return null;
}

function measure(city, v) {
  const game = new Game(city, { demo: true, view: viewFor(city, v) });
  const run = (margin) => {
    const times = [];
    for (const spot of game.spots) {
      for (const t0 of STARTS) {
        const res = solve(game, spot, t0, margin, city.time - 5);
        if (res === null) return null;
        times.push(res);
      }
    }
    return times;
  };
  let slack = -1;
  for (const m of MARGINS) {
    if (run(m)) slack = m;
    else break;
  }
  const times = run(Math.max(0, Math.min(slack, 0.2))) || [];
  return {
    slack,
    avg: times.reduce((a, b) => a + b, 0) / (times.length || 1),
    worst: Math.max(0, ...times),
    lanes: game.rows.filter((r) => r.kind === 'lane').length,
  };
}

const only = process.argv[2];
let ok = true;
console.log('city            lanes  slack  avg-time  worst-time  limit   tightest screen');
for (const city of CITIES) {
  if (only && city.id !== only) continue;
  let worst = null;
  const stretches = new Game(city, { demo: true, view: viewFor(city, VIEWS[0]) }).streams.some((st) => st.path.kind !== 'row');
  for (const v of stretches ? [...VIEWS, ...DEEP] : VIEWS) {
    const m = measure(city, v);
    if (only) console.log(`  ${v.name.padEnd(11)} slack ${String(m.slack).padStart(4)}  avg ${m.avg.toFixed(1)}  worst ${m.worst.toFixed(1)}`);
    if (!worst || m.slack < worst.slack) worst = { ...m, view: v.name };
  }
  if (worst.slack < 0.2) ok = false;
  console.log(
    city.name.padEnd(15),
    String(worst.lanes).padStart(5),
    String(worst.slack).padStart(6),
    worst.avg.toFixed(1).padStart(9),
    worst.worst.toFixed(1).padStart(11),
    String(city.time).padStart(6),
    '  ' + worst.view,
  );
}
if (!ok) {
  console.error('\nAt least one city is too tight for human play (slack below 0.2).');
  process.exit(1);
}
console.log('\nEvery city is beatable with human reactions, on every screen shape tested.');
