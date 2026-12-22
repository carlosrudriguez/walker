/**
 * London's terraced houses, one at a time: base on y, front on z, `w` wide.
 * Stock brick, red brick or stucco, three or four storeys of sashes under flat
 * arches, a panelled door with its fanlight, area railings, window boxes, iron
 * balconies, drainpipes, and roofs with party walls, stacks and rows of clay
 * pots. rearHouse() is the same house seen over the roofs in front; farHouse()
 * is one in the haze. Shopfronts come from ./shops.js.
 * Uses kit.js, ./forms.js, ./classic.js and ../shared/.
 */
import { G } from '../../kit.js';
import { mix } from '../shared/shapes.js';
import { slope } from '../shared/roofs.js';
import { C, coat, pane, roundHead, slab } from './forms.js';
import { PORTLAND as S, sash } from './classic.js';

const BRICKS = { stock: ['#a08a62', '#c8b288'], red: ['#8a5241', '#bb8068'], brown: ['#7c5a48', '#a8806a'], stucco: ['#cdc9be', '#f3f0e6'] };
const DOORS = ['#7c1f24', '#1f3a5c', '#1f4a38', '#2a2a2e', '#c49a34', '#3d6d80'];
const SLATE = ['#66707b', '#98a3ad'];
const pick = (list, rand) => list[Math.floor(rand() * list.length)];

export function pots(b, x, y, z, n, rand) {
  for (let i = 0; i < n; i++) {
    const h = 0.1 + (i % 3 === 1 ? 0.045 : 0) + rand() * 0.02;
    b.add(G.cyl(0.024, 0.028, h, 4, { base: true }), '#a9583a', { at: [x, y, z + (i - (n - 1) / 2) * 0.075], to: '#d98a62' });
  }
}

/** A chimney stack across the ridge, on the party wall at x. */
function stack(b, x, y, z, h, [lo, hi], rand, n = 4) {
  coat(b, 'brick', G.box(0.15, h, 0.36, { base: true }), lo, { at: [x, y, z], to: hi });
  slab(b, S.mid, x, y + h, z, 0.19, 0.035, 0.4, S.hi);
  pots(b, x, y + h + 0.035, z, n, rand);
}

function dormer(b, x, y, z, w, h, lit) {
  slab(b, S.mid, x, y, z - 0.1, w, h, 0.2, S.hi);
  slab(b, '#7f8993', x, y + h, z - 0.09, w + 0.04, 0.024, 0.25, '#b2bcc4');
  sash(b, x, y + 0.03, z, w * 0.66, h * 0.72, { lit });
}

/** The roof over a house whose wall is `top` tall. Returns nothing. */
function roof(b, x, top, z, w, d, kind, brick, rand, n = kind === 'mansard' ? 5 : 4) {
  const m = z - d / 2;
  if (kind === 'mansard') {
    const h = 0.42;
    coat(b, 'slate', slope(w, d - 0.08, h, 0.13).translate(x, top, m), SLATE[0], { to: SLATE[1] });
    slab(b, '#8b959e', x, top + h, m, w - 0.25, 0.02, d - 0.34, '#b4bec5');
    slab(b, S.hi, x, top + h - 0.012, m, w - 0.23, 0.022, d - 0.32);
    const k = w > 0.95 ? 3 : 2;
    for (let i = 0; i < k; i++) dormer(b, x + ((i + 0.5) / k - 0.5) * (w - 0.2), top + 0.06, z - 0.07, 0.17, 0.25, rand() < 0.5);
  } else {
    const h = 0.34;
    coat(b, 'slate', G.prism(d - 0.1, h, w - 0.05), SLATE[0], { at: [x, top - 0.02, m], rot: [0, Math.PI / 2, 0], to: SLATE[1] });
    slab(b, '#a4604a', x, top + h - 0.03, m, w - 0.05, 0.03, 0.05, '#c88468');
    if (rand() < 0.55) b.add(G.box(0.15, 0.012, 0.19), S.hi, { at: [x + (rand() - 0.5) * w * 0.5, top + h * 0.5 + 0.02, z - d * 0.27], rot: [0.62, 0, 0] });
    if (rand() < 0.55) b.add(G.box(0.11, 0.016, 0.15), rand() < 0.4 ? '#ffd890' : '#93aab8', { at: [x + (rand() - 0.5) * w * 0.5, top + h * 0.5 + 0.024, z - d * 0.27], rot: [0.62, 0, 0], mat: 'fine' });
  }
  // the party wall runs up through the roof and carries the stack
  slab(b, brick[0], x + w / 2, top - 0.02, m, 0.055, 0.3, d - 0.12, brick[1]);
  stack(b, x + w / 2, top + 0.12, m - 0.02, kind === 'mansard' ? 0.52 : 0.42, brick, rand, n);
}

function windowBox(b, x, y, z, w, rand) {
  slab(b, '#5a4a3c', x, y - 0.045, z + 0.03, w + 0.03, 0.04, 0.05);
  for (let i = 0; i < 6; i++) b.add(G.ico(0.017, 0), i % 2 ? '#5f9040' : pick(['#d8485a', '#f0c24c', '#c86aa8', '#f4efe4'], rand), { at: [x + (i - 2.5) * w * 0.19, y + 0.006 + (i % 2) * 0.008, z + 0.036], mat: 'fine' });
}

function frontDoor(b, x, y, z, rand) {
  const paint = pick(DOORS, rand);
  slab(b, S.hi, x, y, z + 0.012, 0.25, 0.5, 0.03);
  b.add(roundHead(0.2, 0.47, 5), S.shade, { at: [x, y, z + 0.029], mat: 'fine' });
  pane(b, paint, x, y + 0.175, z + 0.032, 0.165, 0.35, mix(paint, '#ffffff', 0.16));
  b.add(roundHead(0.165, 0.09, 5), '#ffcf7c', { at: [x, y + 0.362, z + 0.032], to: '#fff0c2', mat: 'glow' });
  for (const u of [-0.04, 0.04]) for (const v of [0.09, 0.24]) pane(b, mix(paint, '#ffffff', 0.28), x + u, y + v, z + 0.034, 0.05, 0.1, paint);
  b.add(G.ico(0.009, 0), C.gold, { at: [x + 0.055, y + 0.17, z + 0.038], mat: 'fine' });
  pane(b, C.gold, x, y + 0.215, z + 0.036, 0.03, 0.01);
  for (let i = 0; i < 2; i++) slab(b, S.mid, x, y - 0.06 + i * 0.03, z + 0.09 - i * 0.035, 0.27, 0.032, 0.14 - i * 0.05, S.hi);
}

function railings(b, x0, x1, y, z) {
  const n = Math.round((x1 - x0) / 0.042);
  if (n < 2) return;
  for (let i = 0; i <= n; i++) pane(b, C.iron, x0 + (i / n) * (x1 - x0), y + 0.085, z, 0.009, 0.17);
  pane(b, C.iron, (x0 + x1) / 2, y + 0.145, z + 0.002, x1 - x0, 0.012);
}

const FLOORS = [0.56, 0.52, 0.44, 0.36];
/** A whole house. `shop` is a function that fills the ground floor instead of a door. */
export function house(b, x, y, z, w, rand, { kind = 'stock', floors = 3, top = 'gable', shop = null, d = 1.0 } = {}) {
  const [lo, hi] = BRICKS[kind],
    heights = FLOORS.slice(0, floors),
    H = heights.reduce((a, k) => a + k, 0) + 0.06,
    m = z - d / 2,
    n = w > 0.95 ? 3 : 2,
    trim = kind === 'stucco' ? S.hi : '#efe9dc';
  coat(b, kind === 'stucco' ? 'portland' : 'brick', G.box(w, H - 0.56, d, { base: true }), lo, { at: [x, y + 0.56, m], to: hi });
  coat(b, 'portland', G.box(w, 0.56, d, { base: true }), S.mid, { at: [x, y, m], to: S.hi });
  const dx = (w - 0.06) / n;
  if (shop) shop(b, x, y, z, w, rand);
  else {
    for (let i = 1; i < 6; i++) pane(b, S.line, x, y + i * 0.09, z + 0.002, w, 0.005);
    const door = x + (n / 2 - 0.5) * dx * (rand() < 0.5 ? -1 : 1);
    frontDoor(b, door, y + 0.04, z, rand);
    for (let i = 0; i < n; i++) {
      const u = x + (i - (n - 1) / 2) * dx;
      if (Math.abs(u - door) > 0.02) sash(b, u, y + 0.15, z, 0.17, 0.3, { lit: rand() < 0.42, pick: i, bars: 2, blind: rand() < 0.3 });
    }
    railings(b, x - w / 2 + 0.03, door - 0.14, y, z + 0.17);
    railings(b, door + 0.14, x + w / 2 - 0.03, y, z + 0.17);
  }
  slab(b, trim, x, y + 0.555, z - 0.01, w + 0.01, 0.034, 0.07);
  let v = y + 0.56;
  for (let j = 1; j < floors; j++) {
    const h = heights[j] * [0, 0.68, 0.64, 0.56][j];
    for (let i = 0; i < n; i++) {
      const u = x + (i - (n - 1) / 2) * dx;
      sash(b, u, v + heights[j] * 0.19, z, 0.17, h, { lit: rand() < 0.4, pick: i + j, hat: kind === 'stucco' && j === 1 ? 'gable' : j < 3 ? 'flat' : null, blind: rand() < 0.35, bars: j === 1 ? 2 : 1 });
      if (j === 2 && rand() < 0.4) windowBox(b, u, v + heights[j] * 0.19, z, 0.17, rand);
    }
    if (j === 1 && !shop && rand() < 0.6) {
      // an iron balcony along the first floor
      slab(b, S.mid, x, v + 0.055, z + 0.05, w - 0.08, 0.024, 0.1, S.hi);
      for (let i = 0; i < Math.round(w / 0.05); i++) pane(b, C.iron, x + (i / (Math.round(w / 0.05) - 1) - 0.5) * (w - 0.1), v + 0.135, z + 0.1, 0.008, 0.11);
      pane(b, C.iron, x, v + 0.19, z + 0.102, w - 0.09, 0.012);
    }
    v += heights[j];
  }
  slab(b, trim, x, y + H - 0.04, z - 0.02, w + 0.01, 0.035, 0.11);
  slab(b, trim, x, y + H - 0.005, m, w + 0.01, 0.03, d + 0.05);
  // a drainpipe with its hopper
  slab(b, '#3a3f45', x - w / 2 + 0.03, y + 0.02, z + 0.014, 0.018, H - 0.1, 0.02, undefined, 'fine');
  slab(b, '#3a3f45', x - w / 2 + 0.03, y + H - 0.12, z + 0.018, 0.045, 0.045, 0.034, undefined, 'fine');
  roof(b, x, y + H, z, w, d, top, [lo, hi], rand);
}

/** The upper half of a house that stands behind another row. */
export function rearHouse(b, x, y, z, w, rand, { kind = 'stock', top = 'gable', show = 1.0 } = {}) {
  const [lo, hi] = BRICKS[kind],
    d = 0.8,
    n = w > 0.95 ? 3 : 2;
  coat(b, kind === 'stucco' ? 'portland' : 'brick', G.box(w, show, d, { base: true }), lo, { at: [x, y - show, z - d / 2], to: hi });
  for (let j = 0; j < (show > 2.5 ? (x > 19 && x < 21.6 ? 5 : 3) : Math.round(show / 0.56)); j++) for (let i = 0; i < n; i++) sash(b, x + (i - (n - 1) / 2) * ((w - 0.06) / n), y - 0.38 - j * 0.46, z, 0.16, 0.24 + Math.min(j, 2) * 0.04, { lit: rand() < 0.45, pick: i + j, bars: 1, hat: j ? 'flat' : null, plain: true });
  slab(b, '#efe9dc', x, y - 0.045, z - 0.01, w + 0.01, 0.055, 0.1);
  roof(b, x, y, z, w, d, top, [lo, hi], rand, 3);
}

/** A house in the haze: a wall, a roof, a stack and a few panes. */
export function farHouse(b, x, y, z, w, h, rand, haze, rows = 2) {
  const air = '#b4bdc5',
    [lo, hi] = BRICKS[pick(['stock', 'red', 'brown', 'stucco'], rand)],
    t = (c) => mix(c, air, haze);
  slab(b, t(lo), x, y, z - 0.3, w, h, 0.6, t(hi), 'fine');
  b.add(G.prism(0.66, 0.3, w), t('#56616d'), { at: [x, y + h, z - 0.3], rot: [0, Math.PI / 2, 0], to: t('#8d98a2'), mat: 'fine' });
  slab(b, t('#efe9dc'), x, y + h - 0.03, z + 0.01, w, 0.04, 0.03, undefined, 'fine');
  slab(b, t(lo), x + w / 2 - 0.05, y + h + 0.05, z - 0.3, 0.13, 0.4, 0.2, t(hi), 'fine');
  for (const u of [-0.035, 0.035]) slab(b, t('#c0704c'), x + w / 2 - 0.05 + u, y + h + 0.45, z - 0.3, 0.035, 0.08, 0.035, undefined, 'fine');
  const n = Math.max(2, Math.round(w / 0.3));
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n; i++) {
      const u = x + ((i + 0.5) / n - 0.5) * w * 0.94,
        v = y + h - 0.23 - j * 0.38,
        lit = rand() < 0.4;
      pane(b, t('#f4efe2'), u, v, z + 0.003, 0.15, 0.23);
      pane(b, lit ? '#ffdf9c' : t('#4a5663'), u, v, z + 0.006, 0.115, 0.195, lit ? '#fff0c4' : t('#8a97a4'), lit ? 'glow' : 'fine');
    }
}
