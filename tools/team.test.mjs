// Walk all four turns with real inputs, time and collisions. Search one
// move at a time using the same 0.2 s cadence as the solo verifier.
import assert from 'node:assert/strict';
import { Game, HOP_TIME, PLAYER_HALF } from '../js/world.js';
import { CITIES } from '../js/cities.js';

const options = starter => ({ starter, characters: ['Woman', 'Woman'] });
const moves = [[0, -1, 'up'], [-1, 0, 'left'], [1, 0, 'right'], [0, 1, 'down'], [0, 0, null]];
const advance = (g, frames) => {
  for (let i = 0; i < frames; i++) g.update(1 / 120);
};

function route(g) {
  let frontier = [{ ...g.player, steps: [] }];
  for (let k = 0; k < 150; k++) {
    const next = new Map();
    for (const { col, row, steps } of frontier) {
      move: for (const [dx, dy, dir] of moves) {
        const c = col + dx;
        const r = row + dy;
        const key = c + ',' + r;
        if (next.has(key) || !g.canMove(col, row, c, r)) continue;
        const cell = g.cellAt(c, r);
        if (cell.zebra || cell.zebraKerb) continue;
        for (let i = 0; i <= 10; i++) {
          const u = Math.min(1, i * .02 / HOP_TIME);
          const deck = g.onDeck(c, r) || (u < 1 && g.onDeck(col, row));
          if (g.hazard(g.t + k * .2 + i * .02, col + .5 + dx * u, row + .5 + dy * u, deck, PLAYER_HALF + .12)) continue move;
        }
        const path = steps.concat(dir);
        if (g.team.leg === 1 ? g.team.atStop({ col: c, row: r }) : cell.spot) return path;
        next.set(key, { col: c, row: r, steps: path });
      }
    }
    frontier = next.values();
  }
  assert.fail('No route for ' + g.city.id + ' turn ' + g.team.turn);
}

for (const city of CITIES) {
  for (const starter of [0, 1]) {
    const half = Array(city.rows.length + 2).fill(starter ? 4 : 9);
    const g = new Game(city, { team: options(starter), view: { half, d: starter ? 1.7 : 1 } });
    const clocks = [city.time, city.time];
    for (const { col, row } of g.team.stops) {
      for (let i = 0; i < 300; i++) {
        assert.ok(!g.hazard(i / 10, col + .5, row + .5, false), city.id);
      }
    }
    for (let turn = 0; turn < 4; turn++) {
      const id = (starter + turn) % 2;
      assert.equal(g.team.active, id);
      assert.equal(g.timeLeft, clocks[id]);
      g.team.ready = false;
      for (const step of route(g)) {
        if (step) g.input(step);
        advance(g, 24);
      }
      if (turn >= 2) advance(g, 125);
      assert.equal(g.deaths, 0);
      if (turn < 3) {
        assert.ok(g.team.ready);
        clocks[id] = g.team.waiting.timeLeft;
        const t = g.t;
        g.input('up');
        advance(g, 120);
        assert.equal(g.t, t);
        assert.equal(g.player.hop, 0);
      }
    }
    assert.equal(g.done, 'clear');
  }
  console.log(city.name, 'passed both orders');
}

function land(g, cell) {
  Object.assign(g.player, { row: cell.row, col: cell.col });
  g.land();
}

for (const starter of [0, 1]) {
  const g = new Game(CITIES[0], { team: options(starter) });
  const stop = g.team.stops[2];
  for (let turn = 0; turn < 4; turn++) {
    g.team.ready = false;
    const waiting = structuredClone(g.team.waiting);
    g.buffer = 'up';
    if (turn % 2) g.timeLeft = .001;
    else g.die('hit');
    advance(g, 140);
    assert.equal(g.lives, turn < 2 ? 2 : 1);
    assert.equal(g.team.turn, turn);
    assert.deepEqual(g.team.waiting, waiting);
    assert.equal(g.player.row, g.last);
    assert.equal(g.buffer, null);
    assert.ok(g.timeLeft > g.city.time - .1);
    land(g, stop);
    if (turn >= 2) {
      assert.equal(g.team.ready, false);
      assert.equal(g.spots[0].taken, false);
      land(g, g.spots[0]);
      advance(g, 123);
    }
  }
  assert.equal(g.done, 'clear');
  const lost = new Game(CITIES[0], { team: options(starter) });
  for (let i = 0; i < 3; i++) {
    lost.die('hit');
    advance(lost, 140);
  }
  assert.equal(lost.done, 'over');
  assert.equal(lost.team.waiting.lives, 3);
}

// A resize must never park either player in an isolated bit of pavement.
// Flood the field backwards from the cameras, independently of the spawn.
for (let width = 4; width <= 18; width++) {
  const city = CITIES.find(c => c.id === 'rome');
  const g = new Game(city, { team: options(0), view: { half: Array(city.rows.length + 2).fill(width) } });
  g.team.turn = 2;
  const seen = new Set();
  const pending = [...g.spots];
  while (pending.length) {
    const { col, row } = pending.pop();
    const cell = g.cellAt(col, row);
    if (seen.has(cell)) continue;
    seen.add(cell);
    for (const [dx, dy] of moves) {
      if (g.canMove(col, row, col + dx, row + dy)) pending.push({ col: col + dx, row: row + dy });
    }
  }
  assert.ok(g.team.stops.length > 0);
  for (const stop of g.team.stops) assert.ok(seen.has(g.cellAt(stop.col, stop.row)));
}

// A resize moves Lima's bridge and London's zebra sideways. The active walker
// must not be left standing in the traffic that now runs where they were.
for (const [id, type] of [['lima', 'deck'], ['london', 'zebra']]) {
  const city = CITIES.find(c => c.id === id);
  const view = width => ({ half: Array(city.rows.length + 2).fill(width) });
  for (const [from, to] of [[4, 16], [16, 4], [16, 11]]) {
    const old = new Game(city, { team: options(0), view: view(from) });
    const { c0, r0 } = old.features.find(f => f.type === type);
    Object.assign(old.player, { col: c0, fc: c0, row: r0, fr: r0 });
    const g = new Game(city, { team: options(0), view: view(to), carry: old.snapshot() });
    g.team.refit(g, old);
    const cell = g.cellAt(g.player.col, g.player.row);
    assert.ok(cell[type] || g.player.row === g.last, id + ' ' + from + ' to ' + to);
  }
}
