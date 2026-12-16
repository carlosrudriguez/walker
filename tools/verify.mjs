// Checks that every city can be beaten and reports how tight each one is.
//
// For every photo spot and a spread of starting moments, a breadth-first
// search over (column, row, time) looks for a crossing. The search is run
// with a slowed-down player (one action per `step` seconds) and an extra
// safety margin around the player, so "solvable" here means solvable with
// human reactions, not frame-perfect play. "slack" is the largest margin at
// which every sampled start still has a route: bigger means easier.
//
//   node tools/verify.mjs

import { CITIES } from '../js/cities.js';
import { Game, COLS, ROWS, START_ROW, START_COL, HOP_TIME, PLAYER_HALF, laneHit } from '../js/world.js';

const MOVES = [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]];

function safeStep(game, t, c, nc, nr, step, margin) {
  const lane = game.laneAt(nr);
  if (!lane) return true;
  for (let tau = 0; tau <= step + 1e-9; tau += 0.02) {
    const k = Math.min(1, tau / HOP_TIME);
    const px = c + (nc - c) * k + 0.5;
    if (laneHit(lane, t + tau, px, PLAYER_HALF + margin)) return false;
  }
  return true;
}

// Returns the time of the fastest crossing to the spot, or null.
function solve(game, spotCol, t0, step, margin, limit) {
  let frontier = new Set([START_ROW * COLS + START_COL]);
  const K = Math.floor(limit / step);
  for (let k = 0; k < K; k++) {
    const t = t0 + k * step;
    const next = new Set();
    for (const s of frontier) {
      const c = s % COLS;
      const r = (s / COLS) | 0;
      for (const [dc, dr] of MOVES) {
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nc >= COLS || nr >= ROWS || nr < 0) continue;
        if (nr === 0) {
          if (nc === spotCol) return (k + 1) * step;
          continue;
        }
        if (!safeStep(game, t, c, nc, nr, step, margin)) continue;
        next.add(nr * COLS + nc);
      }
    }
    if (next.size === 0) return null;
    frontier = next;
  }
  return null;
}

const STEP = 0.2;
const STARTS = Array.from({ length: 16 }, (_, i) => i * 1.37);
const MARGINS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1.0, 1.3];

let ok = true;
console.log('city            lanes  slack  avg-time  worst-time  limit');
for (const city of CITIES) {
  const game = new Game(city, { demo: true });
  const run = (margin) => {
    const times = [];
    for (const spot of game.spots) {
      for (const t0 of STARTS) {
        const res = solve(game, spot.col, t0, STEP, margin, city.time - 5);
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
  const times = run(0.2) || run(0) || [];
  const avg = times.reduce((a, b) => a + b, 0) / (times.length || 1);
  const worst = Math.max(0, ...times);
  if (slack < 0.2) ok = false;
  console.log(
    city.name.padEnd(15),
    String(game.lanes.length).padStart(5),
    String(slack).padStart(6),
    avg.toFixed(1).padStart(9),
    worst.toFixed(1).padStart(11),
    String(city.time).padStart(6),
  );
}
if (!ok) {
  console.error('\nAt least one city is too tight for human play (slack below 0.2).');
  process.exit(1);
}
console.log('\nEvery city is beatable with human reactions.');
