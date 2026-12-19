// End-to-end check: a planning bot plays the real game in a real browser.
//
// For each city it loads index.html?city=N&debug, reads the live game state
// through window.walker, plans a safe route to every photo spot with the same
// search as tools/verify.mjs, and presses the arrow keys at the right moments.
// A city passes when the bot reaches the "city complete" (or victory) screen.
//
//   node tools/playthrough.mjs            all cities
//   node tools/playthrough.mjs 1,10       only these cities
//   node tools/playthrough.mjs 3 0.3 0.2  city 3, safety margin 0.3 cells, one action per 0.2 s
//
// Here the 3D scene is rendered in software, so the game runs in slow motion
// (about a minute or two per city). The bot plans in game time, so that does
// not affect the result. An occasional lost life is normal: frames are long.

import { createRequire } from 'module';
import { CITIES } from '../js/cities.js';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const cities = process.argv[2] ? process.argv[2].split(',').map(Number) : CITIES.map((_, i) => i + 1);
const margin = +(process.argv[3] || 0.25);
const stepT = +(process.argv[4] || 0.2);

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = false;
for (const n of cities) {
  const page = await browser.newPage({ viewport: { width: 480, height: 360 } });
  page.on('pageerror', (e) => console.log(`city ${n} PAGE ERROR:`, e.message));
  await page.goto(`http://localhost:${port}/index.html?city=${n}&debug`);
  await page.waitForFunction(() => window.walker?.mode === 'intro' && !document.getElementById('app').inert, null, { timeout: 240000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => walker.mode === 'play');
  const result = await page.evaluate(async ({ margin, stepT }) => {
    const { GRID_W, HOP_TIME, PLAYER_HALF } = await import('/js/world.js');
    const MOVES = [[0, 0, null], [0, -1, 'up'], [0, 1, 'down'], [-1, 0, 'left'], [1, 0, 'right']];
    const KEYS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
    const safe = (g, t, c, r, nc, nr) => {
      const deckHop = g.onDeck(c, r) || g.onDeck(nc, nr);
      const deckEnd = g.onDeck(nc, nr);
      for (let tau = 0; tau <= stepT + 1e-9; tau += 0.02) {
        const k = Math.min(1, tau / HOP_TIME);
        if (g.hazard(t + tau, c + (nc - c) * k + 0.5, r + (nr - r) * k + 0.5, k < 1 ? deckHop : deckEnd, PLAYER_HALF + margin)) return false;
      }
      return true;
    };
    // breadth-first search over (cell, time step) to any open photo spot,
    // keeping off crossings where traffic would react to the walker
    const plan = (g, t0) => {
      let frontier = new Map([[g.player.row * GRID_W + g.player.col, null]]);
      const layers = [];
      for (let k = 0; k < 220; k++) {
        const t = t0 + k * stepT;
        const next = new Map();
        for (const [s] of frontier) {
          const c = s % GRID_W;
          const r = (s / GRID_W) | 0;
          for (const [dc, dr, name] of MOVES) {
            const nc = c + dc;
            const nr = r + dr;
            if (name && !g.canMove(c, r, nc, nr)) continue;
            const cell = g.cells[nr][nc];
            if (cell.zebra || cell.zebraKerb) continue;
            if (!safe(g, t, c, r, nc, nr)) continue;
            const ns = nr * GRID_W + nc;
            if (!next.has(ns)) next.set(ns, { from: s, name });
            if (cell.spot) {
              layers.push(next);
              const acts = [];
              let cur = ns;
              for (let j = layers.length - 1; j >= 0; j--) {
                const e = layers[j].get(cur);
                acts.unshift(e.name);
                cur = e.from;
              }
              return acts;
            }
          }
        }
        layers.push(next);
        frontier = next;
        if (!next.size) return null;
      }
      return null;
    };
    const press = (dir) => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: KEYS[dir] }));
      window.dispatchEvent(new KeyboardEvent('keyup', { key: KEYS[dir] }));
    };
    return new Promise((resolve) => {
      let acts = null;
      let idx = 0;
      let t0 = 0;
      let attempt = null;
      const began = performance.now();
      const tick = () => {
        const w = window.walker;
        const g = w.game;
        if (w.mode === 'clear' || w.mode === 'win' || w.mode === 'over') {
          resolve({ result: w.mode, score: g.score, lives: g.lives, deaths: g.deaths });
          return;
        }
        if (performance.now() - began > 1500000) {
          resolve({ result: 'timeout', deaths: g.deaths });
          return;
        }
        if (w.mode === 'play' && g.player.state === 'idle' && g.player.hop === 0) {
          const id = g.crossing * 100 + g.deaths;
          if (!acts || idx >= acts.length || attempt !== id) {
            attempt = id;
            t0 = g.t + 0.05;
            acts = plan(g, t0);
            idx = 0;
          }
          if (acts && g.t >= t0 + idx * stepT) {
            const a = acts[idx++];
            if (a) press(a);
          }
        }
        requestAnimationFrame(tick);
      };
      tick();
    });
  }, { margin, stepT });
  const ok = result.result === 'clear' || result.result === 'win';
  if (!ok) failed = true;
  console.log(`city ${n}: ${ok ? 'PASS' : 'FAIL'}`, JSON.stringify(result));
  await page.close();
}
await browser.close();
server.close();
if (failed) process.exit(1);
