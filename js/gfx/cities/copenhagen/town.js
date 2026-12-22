/**
 * The ordinary city between the sights: streets of plastered and brick houses
 * with tiled roofs, dormers and chimneys, shops at street level, and the green
 * spires of the smaller churches. Houses are cheap: flat details throw no
 * shadow. Uses kit.js, ./parts.js, ./land.js and ../shared/.
 */
import { G, mulberry } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { hipped } from '../shared/roofs.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, arched, rod, sash, spire } from './parts.js';
import { ground } from './land.js';

const WALLS = [['#c98a3c', '#f2c97c'], ['#b8604a', '#e8a48c'], ['#d8c7a4', '#fff4dc'], ['#8a9a8c', '#c8d6c4'], ['#b89a5c', '#efdcac'], ['#8c5a40', '#c08a68'], ['#7c92a4', '#bccedc'], ['#c4a08c', '#f0d6c6'], ['#a8482f', '#d98a62']],
  SHOPS = ['#2f4e44', '#7c2c30', '#2f3f5c', '#5c4630', '#3f3a3a'];

/** One house on y = 0 with its front on z = 0. `near` adds glazing bars and a shop. */
function house(b, w, h, d, rand, near) {
  const [low, high] = WALLS[Math.floor(rand() * WALLS.length)],
    red = rand() < 0.68,
    [t0, t1] = red ? [PAL.tile, PAL.tileLight] : [PAL.slate, PAL.slateLight],
    rise = 0.34 + rand() * 0.18,
    floors = Math.round(h / 0.36),
    fh = h / floors,
    n = Math.max(2, Math.round(w / 0.27)),
    x = (i) => ((i + 0.5) / n - 0.5) * (w - 0.08);
  clad(b, 'plaster', G.box(w, h, d, { base: true }), low, { at: [0, 0, -d / 2], to: high });
  clad(b, red ? 'tile' : 'slate', hipped(w + 0.02, d + 0.1, rise, 0), t0, { at: [0, h, -d / 2], to: t1 });
  box(b, PAL.shade, 0, h - 0.02, 0.02, w, 0.05, 0.07, PAL.white, 'fine');
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
    if (near && f === 0) continue;
    const y = (f + 0.52) * fh;
    if (near) sash(b, x(i), y, 0.12, fh * 0.56, { cols: 2, rows: 3, edge: 0.018, i: i + f });
    else {
      b.add(pane(0.135, fh * 0.6), PAL.white, { at: [x(i), y, 0.004], ...FINE });
      b.add(pane(0.1, fh * 0.5), '#2a3646', { at: [x(i), y, 0.008], to: '#7d97b4', ...FINE });
    }
  }
  if (near) {
    // shopfront under a painted fascia, an awning, a door
    const c = SHOPS[Math.floor(rand() * SHOPS.length)];
    box(b, c, 0, fh * 0.92, 0.02, w - 0.04, 0.09, 0.05, mix(c, '#ffffff', 0.25), 'fine');
    b.add(pane(w * 0.5, 0.022), '#f0d8a0', { at: [0, fh * 0.92, 0.047], ...FINE });
    for (const [u, k] of [[-0.3, 0.32], [0.12, 0.34]]) {
      b.add(pane(w * k, fh * 0.64), c, { at: [u * w, fh * 0.44, 0.006], ...FINE });
      b.add(pane(w * k - 0.04, fh * 0.56), '#34424e', { at: [u * w, fh * 0.45, 0.01], to: '#ffe2a8', ...FINE });
    }
    b.add(pane(0.13, fh * 0.78), mix(c, '#000000', 0.2), { at: [w * 0.4, fh * 0.39, 0.008], to: c, ...FINE });
    if (rand() < 0.6) box(b, ['#c5283a', '#fff4dc', '#2f6f5c'][Math.floor(rand() * 3)], -0.08 * w, fh * 0.76, 0.12, w * 0.6, 0.014, 0.22, undefined, 'fine');
  }
  const slant = Math.atan2(rise, (d + 0.1) / 2);
  for (let i = 0; i < Math.max(1, Math.round(w / 0.5)); i++) {
    // dormers with white fronts
    const u = ((i + 0.5) / Math.max(1, Math.round(w / 0.5)) - 0.5) * w * 0.9;
    box(b, '#7c6c5c', u, h + rise * 0.42, -0.14, 0.13, 0.15, 0.2, '#b4a490', 'fine');
    b.add(pane(0.12, 0.13), PAL.white, { at: [u, h + rise * 0.43, -0.036], ...FINE });
    b.add(pane(0.085, 0.09), '#2a3646', { at: [u, h + rise * 0.43, -0.032], to: '#8ca4bc', ...FINE });
    b.add(G.box(0.17, 0.016, 0.24), t0, { at: [u, h + rise * 0.42 + 0.085, -0.14], rot: [0.1, 0, 0], to: t1, ...FINE });
  }
  if (rand() < 0.5) b.add(G.box(0.08, 0.11, 0.012), '#2c3b4c', { at: [w * 0.3, h + rise * 0.62, -(d + 0.1) * 0.19 + 0.03 - 0.02], rot: [slant - Math.PI / 2 + Math.PI / 2 - 0.9, 0, 0], to: '#a4bcd0', ...FINE });
  for (const u of rand() < 0.5 ? [-0.34] : [0.3, -0.18]) {
    box(b, PAL.brick, u * w, h + rise + 0.02, -d / 2, 0.1, 0.26, 0.09, PAL.brickLight);
    box(b, PAL.shade, u * w, h + rise + 0.155, -d / 2, 0.12, 0.02, 0.11, PAL.white, 'fine');
    for (const e of [-1, 1]) b.add(G.cyl(0.014, 0.018, 0.05, 5, { base: true }), PAL.tile, { at: [u * w + e * 0.025, h + rise + 0.165, -d / 2], ...FINE });
  }
}

/** A street of houses from x0 to x1 with its fronts at z. */
export function street(b, x0, x1, z, seed, { tall = 1.1, near = false, depth = 0.62, y } = {}) {
  const rand = mulberry(seed);
  for (let x = x0; x < x1 - 0.3; ) {
    const w = Math.min(x1 - x, 0.72 + rand() * 0.62),
      u = x + w / 2;
    b.sub({ at: [u, (y === undefined ? ground(u, z) : y) - 0.03, z + (rand() - 0.5) * 0.06] }, (p) => house(p, w - 0.012, tall * (0.84 + rand() * 0.36), depth, rand, near));
    x += w;
  }
}

/** A parish church: brick tower, blind arcades, clock and a patinated spire. */
export function church(b, x, z, h, tall, { w = 0.62, stone = false } = {}) {
  b.sub({ at: [x, ground(x, z) - 0.03, z] }, (p) => {
    const [low, high, skin] = stone ? ['#b8ab90', '#f0e6cc', 'marble'] : [PAL.brick, PAL.brickLight, 'brick'];
    clad(p, skin, G.box(w, h, w, { base: true }), low, { to: high });
    clad(p, skin, G.box(w * 1.6, h * 0.52, 0.8, { base: true }), low, { at: [w * 1.15, 0, -0.2], to: high });
    clad(p, stone ? 'slate' : 'tile', hipped(w * 1.7, 0.9, 0.5, 0.12), stone ? PAL.slate : PAL.tile, { at: [w * 1.15, h * 0.52, -0.2], to: stone ? PAL.slateLight : PAL.tileLight });
    for (const u of [0.75, 1.15, 1.55]) arched(p, w * u, h * 0.16, 0.14, h * 0.27, { z: 0.202, frame: PAL.sandLight });
    for (const k of [0.3, 0.72]) for (const e of [-1, 1]) arched(p, e * w * 0.2, h * k, w * 0.2, h * 0.19, { z: w / 2, frame: PAL.sandLight, bars: k > 0.5 ? 0 : 2, low: '#1c2026', high: '#39424e' });
    for (const k of [0.24, 0.64, 1]) box(p, PAL.sand, 0, h * k, 0, w + 0.06, 0.045, w + 0.06, PAL.sandLight);
    p.add(G.cyl(w * 0.15, w * 0.15, 0.02, 16), '#1f2b3a', { at: [0, h * 0.58, w / 2 + 0.01], rot: [Math.PI / 2, 0, 0], ...FINE });
    p.add(G.torus(w * 0.15, 0.01, 4, 16), PAL.gold, { at: [0, h * 0.58, w / 2 + 0.02], to: PAL.goldLight, ...FINE });
    rod(p, [0, h * 0.58, w / 2 + 0.026], [0, h * 0.58 + w * 0.12, w / 2 + 0.026], 0.006, PAL.goldLight, { seg: 3, mat: 'fine' });
    rod(p, [0, h * 0.58, w / 2 + 0.026], [w * 0.08, h * 0.58, w / 2 + 0.026], 0.006, PAL.goldLight, { seg: 3, mat: 'fine' });
    p.sub({ at: [0, h + 0.02, 0] }, (q) => spire(q, w * 0.5, tall, { sides: 4 }));
  });
}
