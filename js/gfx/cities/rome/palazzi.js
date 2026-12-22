/**
 * The town houses of Rome: plastered fronts with stone frames, shutters,
 * balconies, shops with awnings, arched portals, shrines and vines, under low
 * roofs of rounded tiles with chimneys, roof rooms and terraces. palazzo() is the
 * detailed house of the front row, rearHouse() the plain one behind it. Houses
 * stand on y = 0 with their front on z = 0. Uses kit.js, ./stonework.js,
 * ./surfaces.js and ../shared/.
 */
import { G } from '../../kit.js';
import { archPane, mix, pane } from '../shared/shapes.js';
import { hipped } from '../shared/roofs.js';
import { ivy, shrub } from '../shared/plants.js';
import { box } from '../shared/streets.js';
import { STONE, TRIM, balustrade, opening } from './stonework.js';
import { laid, signboard } from './surfaces.js';

export const TERRACOTTA = '#c8683e',
  OCHRE = '#dc9c44',
  ROSE = '#d8907a',
  CREAM = '#ecd4a4',
  APRICOT = '#e4ac70',
  BRICK_RED = '#b25238',
  SIENA = '#d07c44',
  STRAW = '#eec878';
const SHUTTERS = ['#3e5e4c', '#5a4436', '#48645c', '#6c4a38', '#3c5058'],
  TILES = ['#bc5a36', '#cc6e44', '#b05438', '#d47c50'],
  AWNINGS = [['#b03a30', '#f8ead0'], ['#3c6a54', '#f8ead0'], ['#c8843a', '#fbf0da'], ['#8a3038', '#f4dcb8']];
const FLOOR = 0.55,
  GROUND = 0.68;

function shutters(b, x, y, z, w, h, tone, state) {
  const high = mix(tone, '#ffffff', 0.16);
  if (state === 2) {
    // closed, with slats
    b.add(pane(w, h), tone, { at: [x, y + h / 2, z + 0.022], to: high });
    for (let i = 1; i < 6; i++) b.add(pane(w * 0.92, h * 0.03), '#20302c', { at: [x, y + (i * h) / 6, z + 0.024] });
    b.add(pane(w * 0.05, h), '#20302c', { at: [x, y + h / 2, z + 0.025] });
    return;
  }
  for (const s of [-1, 1]) {
    const u = x + s * w * 0.8;
    b.add(pane(w * 0.5, h * 1.02), tone, { at: [u, y + h / 2, z + 0.03], rot: [0, state ? 0 : -s * 0.32, 0], to: high });
    for (const k of [0.28, 0.5, 0.72]) b.add(pane(w * 0.38, h * 0.05), '#22322e', { at: [u, y + h * k, z + (state ? 0.033 : 0.045)] });
  }
}

function flowerBox(b, x, y, z, w, rand) {
  box(b, '#a4583a', x, y, z, w, 0.045, 0.055, '#d08a60');
  for (let i = 0; i < 5; i++) b.add(G.ico(0.024 + rand() * 0.01, 0), i % 2 ? ['#e0404c', '#f08aa0', '#fff0e4'][Math.floor(rand() * 3)] : '#4c8436', { at: [x + ((i + 0.5) / 5 - 0.5) * w, y + 0.035 + rand() * 0.014, z + 0.008] });
}

function awning(b, x, y, z, w, [tone, pale]) {
  const n = Math.max(5, Math.round(w / 0.07) | 1);
  for (let i = 0; i < n; i++) {
    const u = x + ((i + 0.5) / n - 0.5) * w,
      c = i % 2 ? pale : tone;
    b.add(pane(w / n, 0.27), c, { at: [u, y, z + 0.12], rot: [0.62 - Math.PI / 2, 0, 0] });
    b.add(pane(w / n, 0.045), c, { at: [u, y - 0.1, z + 0.23] });
  }
}

// A shop: arched or square opening, lamplit goods, a board and an awning.
function shop(b, x, w, row, rand, wall) {
  const h = 0.46;
  b.add(pane(w + 0.07, h + 0.05), STONE, { at: [x, h / 2 + 0.03, 0.012], to: TRIM });
  b.add(pane(w, h), '#c06c2c', { at: [x, h / 2 + 0.01, 0.016], to: '#ffdc94' });
  box(b, '#5a3a28', x, 0.06, 0.03, w, 0.12, 0.03, '#8c5c3c');
  for (const u of [-0.5, -0.12, 0.5]) box(b, '#4c3426', x + u * w, h / 2, 0.026, 0.018, h, 0.022);
  for (let i = 0; i < 5; i++) box(b, ['#a03c30', '#e8c878', '#5c7c44', '#f4e4c4', '#c8783c'][Math.floor(rand() * 5)], x + (0.0 + i * 0.095) * w, 0.17 + rand() * 0.03, 0.022, w * 0.075, 0.09 + rand() * 0.07, 0.012);
  box(b, mix(wall, '#3a2418', 0.5), x, h + 0.085, 0.03, w + 0.08, 0.115, 0.04, mix(wall, '#3a2418', 0.3));
  signboard(b, row, w + 0.04, 0.095, [x, h + 0.085, 0.052]);
  awning(b, x, h - 0.035, 0.02, w + 0.03, AWNINGS[row % 4]);
}

function portal(b, x) {
  b.add(archPane(0.36, 0.58), STONE, { at: [x, 0, 0.012], to: TRIM });
  b.add(archPane(0.25, 0.52), '#4a2e20', { at: [x, 0, 0.018], to: '#8c5a38' });
  b.add(pane(0.014, 0.42), '#2c1c14', { at: [x, 0.21, 0.022] });
  for (const u of [-0.06, 0.06]) for (const v of [0.1, 0.26]) b.add(pane(0.075, 0.12), '#7a4c30', { at: [x + u, v, 0.021], to: '#a06a44' });
  for (const u of [-0.03, 0.03]) b.add(G.ico(0.01, 0), '#e8b84c', { at: [x + u, 0.24, 0.028] });
  b.add(G.extrude([[-0.03, 0.05], [0.03, 0.05], [0.02, -0.04], [-0.02, -0.04]], 0.04), TRIM, { at: [x, 0.56, 0.025] });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.add(pane(0.06, 0.07), i % 2 ? STONE : '#fff8ea', { at: [x + s * 0.158, 0.04 + i * 0.08, 0.026] });
  // a lantern on its bracket
  box(b, '#2c3432', x + 0.25, 0.56, 0.05, 0.014, 0.014, 0.1);
  b.add(G.cyl(0.028, 0.018, 0.06, 6), '#ffd890', { at: [x + 0.25, 0.51, 0.095], mat: 'glow' });
  b.add(G.cone(0.036, 0.03, 6), '#2c3432', { at: [x + 0.25, 0.553, 0.095] });
}

// The Madonna in her frame, with a lamp: every quarter has one.
function shrine(b, x, y) {
  b.add(archPane(0.17, 0.26), STONE, { at: [x, y, 0.016], to: '#fff6e0' });
  b.add(archPane(0.11, 0.2), '#2f5c94', { at: [x, y + 0.025, 0.02], to: '#7cb0dc' });
  b.add(G.lathe([[0.03, 0], [0.026, 0.06], [0.014, 0.1], [0, 0.11]], 6), '#3c6cb0', { at: [x, y + 0.03, 0.024], to: '#f8dcc0', scale: [1, 1, 0.4] });
  b.add(G.torus(0.022, 0.004, 4, 10), '#f4c048', { at: [x, y + 0.13, 0.024] });
  box(b, TRIM, x, y - 0.008, 0.03, 0.2, 0.02, 0.05);
  b.add(G.ico(0.016, 0), '#ffb048', { at: [x, y - 0.04, 0.05], mat: 'glow' });
}

function balcony(b, x, y, w, rand) {
  box(b, STONE, x, y, 0.09, w, 0.035, 0.18, TRIM);
  for (const s of [-1, 1]) b.add(G.extrude([[0, 0], [0, -0.1], [0.12, 0]], 0.04), STONE, { at: [x + s * w * 0.38, y - 0.018, 0.01], rot: [0, -Math.PI / 2, 0], to: TRIM });
  const iron = '#2e3634',
    n = Math.round(w / 0.045);
  for (let i = 0; i <= n; i++) b.add(pane(0.008, 0.15), iron, { at: [x + (i / n - 0.5) * (w - 0.02), y + 0.09, 0.172] });
  box(b, iron, x, y + 0.165, 0.172, w, 0.012, 0.014);
  flowerBox(b, x - w * 0.2, y + 0.1, 0.205, w * 0.4, rand);
}

function chimney(b, x, y, z, h, tone) {
  box(b, tone, x, y + h / 2, z, 0.12, h, 0.12, mix(tone, '#ffffff', 0.35));
  box(b, STONE, x, y + h, z, 0.155, 0.025, 0.155, TRIM);
  for (const u of [-0.04, 0.04]) box(b, '#5a3a2c', x + u, y + h + 0.035, z, 0.025, 0.05, 0.1);
  b.add(G.prism(0.17, 0.05, 0.16), '#b0583a', { at: [x, y + h + 0.06, z], to: '#e09468' });
}

function tiles(b, w, d, y, rise, tone, rand) {
  const W = w + 0.16,
    D = d + 0.16,
    inset = Math.min(W, D) / 2;
  const g = W >= D ? hipped(W, D, rise, inset) : hipped(D, W, rise, inset);
  if (W < D) g.rotateY(Math.PI / 2);
  b.sub({ at: [0, y, -d / 2] }, (p) => {
    laid(p, 'coppi', g, tone, { to: mix(tone, '#ffc894', 0.4), shift: rand() * 9 });
    const ridge = Math.max(0.05, W - 2 * inset);
    p.add(G.cyl(0.028, 0.028, ridge, 6), mix(tone, '#5a2818', 0.25), { at: [0, rise, 0], rot: [0, 0, Math.PI / 2], to: '#e89a6c' });
    for (const s of [-1, 1]) {
      const from = [(s * W) / 2, 0.01, D / 2],
        to = [(s * ridge) / 2, rise, 0];
      p.add(G.tube([from, to], 0.024, 1, 3), tone, { to: '#e89a6c' });
    }
  });
}

// Eaves on brackets.
function eaves(b, w, d, y, wall) {
  const pale = mix(wall, '#fff4dc', 0.62);
  box(b, pale, 0, y - 0.09, -d / 2 + 0.012, w + 0.03, 0.03, d + 0.03);
  box(b, pale, 0, y - 0.02, -d / 2 + 0.03, w + 0.12, 0.04, d + 0.12, '#fff6e2');
  const n = Math.round(w / 0.11);
  for (let i = 0; i < n; i++) b.add(pane(0.036, 0.042), pale, { at: [((i + 0.5) / n - 0.5) * w, y - 0.056, 0.07] });
}

function terrace(b, w, d, y, wall, rand) {
  box(b, '#a4744c', 0, y + 0.01, -d / 2, w, 0.02, d);
  balustrade(b, -w / 2 + 0.06, w / 2 - 0.06, y, -0.05, 0.15, Math.round(w / 0.1));
  // a pergola with a vine, pots, a table under a parasol, sheets on a line
  for (const u of [-0.42, -0.02]) for (const v of [-0.3, -0.85]) box(b, '#8a5c3c', u * w, y + 0.24, v, 0.03, 0.48, 0.03, '#c08c5c');
  for (let i = 0; i < 6; i++) box(b, '#8a5c3c', (-0.22 + (i - 2.5) * 0.09) * w, y + 0.49, -0.58, 0.022, 0.025, 0.72);
  for (let i = 0; i < 11; i++) b.add(G.ico(0.06 + rand() * 0.04, 0), '#4c7a34', { at: [(-0.44 + rand() * 0.44) * w, y + 0.52 + rand() * 0.03, -0.26 - rand() * 0.6], scale: [1.2, 0.6, 1], to: '#a8c05c' });
  b.add(G.cone(0.2, 0.08, 9, { base: true }), '#f8ead0', { at: [w * 0.26, y + 0.4, -0.34], to: '#fffaf0' });
  box(b, '#6a4a34', w * 0.26, y + 0.2, -0.34, 0.012, 0.4, 0.012);
  for (let i = 0; i < 4; i++) box(b, ['#fffaf0', '#e8a0a0', '#a8c4dc', '#fff0d0'][i], w * (0.12 + i * 0.1), y + 0.32, -0.95, w * 0.075, 0.17, 0.008);
  box(b, '#e8e0d0', w * 0.27, y + 0.41, -0.95, w * 0.42, 0.006, 0.006);
  for (const u of [-0.32, -0.1, 0.12, 0.38]) {
    b.add(G.cyl(0.05, 0.036, 0.07, 8, { base: true }), '#b05c3a', { at: [u * w, y + 0.02, -0.15], to: '#e09468' });
    shrub(b, u * w, y + 0.08, -0.15, 0.07, rand);
  }
}

/**
 * { w, d, floors, wall, shops: [sign rows], cover: 'tile' | 'terrace', hood,
 *   vine, madonna, loggia, green }. Bays without a shop hold the portal or a window.
 */
export function palazzo(b, { w, d = 1.5, floors = 3, wall, shops = [], cover = 'tile', hood = 2, vine = 0, madonna = false, loggia = false, green = 0, rise = 0.5 }, rand) {
  const h = GROUND + floors * FLOOR + 0.16,
    bays = Math.max(3, Math.round(w / 0.42)),
    step = (w - 0.1) / bays,
    X = (i) => (i - (bays - 1) / 2) * step,
    pale = mix(wall, '#fff4dc', 0.6),
    tone = SHUTTERS[green];
  laid(b, 'plaster', G.box(w, h, d, { base: true }), mix(wall, '#6a3c28', 0.16), { at: [0, 0, -d / 2], to: mix(wall, '#fff0d0', 0.1), shift: 1 + rand() * 9 });
  // the ground floor in grooved stone, corner stones, a course at every floor
  const base = mix(wall, '#c8b090', 0.55);
  box(b, base, 0, GROUND / 2, -0.02, w + 0.012, GROUND, 0.05, mix(base, '#ffffff', 0.12));
  for (let i = 1; i < 6; i++) b.add(pane(w + 0.01, 0.009), mix(base, '#3a2418', 0.45), { at: [0, i * 0.105, 0.0065] });
  box(b, STONE, 0, 0.045, 0.01, w + 0.03, 0.09, 0.05, pale);
  box(b, pale, 0, GROUND, 0.012, w + 0.03, 0.04, 0.05, '#fff6e2');
  for (let i = 1; i < floors; i++) box(b, pale, 0, GROUND + i * FLOOR + 0.02, 0.004, w + 0.008, 0.018, 0.022);
  const courses = Math.floor((h - GROUND - 0.12) / 0.13);
  for (let i = 0; i < courses; i++) for (const s of [-1, 1]) b.add(pane(i % 2 ? 0.1 : 0.065, 0.112), pale, { at: [s * (w / 2 - (i % 2 ? 0.05 : 0.0325)), GROUND + 0.09 + i * 0.13, 0.008] });

  // shops outwards from the portal in the middle bay
  const door = Math.floor(bays / 2);
  portal(b, X(door));
  let k = 0;
  for (let i = 0; i < bays; i++) {
    if (i === door) continue;
    if (k < shops.length) shop(b, X(i), step * 0.74, shops[k++], rand, wall);
    else {
      opening(b, X(i), 0.2, 0.006, 0.15, 0.24, { hood: 1, lit: rand() < 0.4 });
      for (let j = 0; j < 3; j++) b.add(pane(0.008, 0.24), '#2c2a2c', { at: [X(i) + (j - 1) * 0.045, 0.32, 0.024] }); // iron bars
    }
  }
  for (let f = 0; f < floors; f++) {
    const y = GROUND + f * FLOOR + 0.13,
      top = f === floors - 1 && floors > 2,
      wh = top ? 0.24 : 0.32;
    if (loggia && top) {
      for (let i = 0; i < bays; i++) opening(b, X(i), y - 0.02, 0.004, step * 0.68, 0.36, { round: true, e: 0.03, glass: '#5c4438', shine: '#a88468', bars: false });
      continue;
    }
    for (let i = 0; i < bays; i++) {
      const lit = rand() < 0.22,
        state = rand() < 0.16 && !lit ? 2 : rand() < 0.4 ? 0 : 1;
      if (f === 0 && i === door) balcony(b, X(i), y - 0.02, 0.44, rand);
      opening(b, X(i), y, 0.004, 0.17, wh, { hood: f ? (top ? 0 : 1) : hood === 4 ? 2 + (i % 2) : hood, lit, e: 0.026 });
      if (f || hood < 2) shutters(b, X(i), y, 0.004, 0.17, wh, tone, state);
      if (f && rand() < 0.2) flowerBox(b, X(i), y - 0.015, 0.05, 0.2, rand);
    }
  }
  if (madonna) shrine(b, X(0) + step / 2, GROUND + 0.2);
  if (vine) b.sub({ at: [(vine * w) / 2 - vine * 0.18, 0.02, 0.012], scale: 1.8 }, (p) => ivy(p, 0, 0, 0, 0.18, h * 0.46, rand));
  // a downpipe
  box(b, '#8a6a4c', w / 2 - 0.1, h / 2, 0.02, 0.02, h - 0.16, 0.02, '#c8a078');
  eaves(b, w, d, h, wall);
  if (cover === 'terrace') return terrace(b, w, d, h, wall, rand);
  tiles(b, w, d, h, rise, TILES[Math.floor(rand() * 4)], rand);
  chimney(b, -w * 0.28, h + rise * 0.35, -d * 0.4, 0.42, pale);
  if (w > 1.7) chimney(b, w * 0.3, h + rise * 0.3, -d * 0.55, 0.5, pale);
}

/** A house in the streets behind: walls, windows with shutters, tiles, a chimney. */
export function rearHouse(b, { w, h, d = 1.5, rise = 0.5, wall, room = false, haze = 0, rows = 3 }, rand) {
  const fade = (c) => mix(c, '#eab898', haze),
    tone = fade(wall),
    pale = mix(tone, '#fff4dc', 0.55),
    shut = fade(SHUTTERS[Math.floor(rand() * 5)]);
  laid(b, 'plaster', G.box(w, h, d, { base: true }), mix(tone, '#6a3c28', 0.14), { at: [0, 0, -d / 2], to: mix(tone, '#fff0d0', 0.12), shift: rand() * 9 });
  box(b, pale, 0, h - 0.02, -d / 2 + 0.03, w + 0.12, 0.05, d + 0.12);
  const bays = Math.round(w / 0.44),
    step = (w - 0.12) / bays;
  for (let y = h - 0.42; y > h - 0.42 - rows * 0.52 + 0.1; y -= 0.52)
    for (let i = 0; i < bays; i++) {
      const x = (i - (bays - 1) / 2) * step,
        lit = rand() < 0.2;
      b.add(pane(0.2, 0.33), pale, { at: [x, y - 0.01, 0.004] });
      b.add(pane(0.15, 0.26), lit ? '#d8843a' : fade('#4a4650'), { at: [x, y, 0.007], to: lit ? '#ffd888' : fade('#94807a') });
      if (rand() < 0.75) b.add(pane(0.335, 0.28), shut, { at: [x, y, 0.002], to: mix(shut, '#ffffff', 0.18) });
    }
  tiles(b, w, d, h, rise, fade(TILES[Math.floor(rand() * 4)]), rand);
  chimney(b, (rand() - 0.5) * w * 0.6, h + rise * 0.35, -d * 0.42, 0.4, pale);
  if (!room) return;
  // an open room on the roof, with its own tiles
  b.sub({ at: [w * 0.12, h + rise * 0.55, -d * 0.36] }, (p) => {
    box(p, pale, 0, 0.17, -0.2, 0.62, 0.34, 0.4, '#fff4dc');
    for (const x of [-0.18, 0, 0.18]) p.add(archPane(0.13, 0.24), '#6a4c3c', { at: [x, 0.05, 0.004], to: '#a8846a' });
    p.sub({ at: [0, 0.35, 0] }, (q) => tiles(q, 0.62, 0.4, 0, 0.14, TILES[1], rand));
  });
}
