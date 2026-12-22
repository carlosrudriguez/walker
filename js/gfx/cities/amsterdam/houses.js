/**
 * Amsterdam's canal houses: tall sash windows with small panes, brick arches,
 * white timber shopfronts, doors with fanlights on stone stoops, cellar
 * hatches, wall anchors, flower boxes and heavy cornices, under the gables of
 * ./gables.js and the roofs of ./roofs.js. Also the plainer houses of the
 * streets behind. A front stands on z = 0 facing +z, with its foot on y = 0.
 */
import { G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { mix, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { CREAM, IRON, SHADE, coping, face, gable, gableStone, hoist, outline } from './gables.js';
import { roof } from './roofs.js';

const GLASS = ['#2c3544', '#374254', '#262e3c'],
  SKY = ['#7f94b0', '#a4b6ca', '#64788f'];
const WHITE = '#fffaf0';

// A sash window centred on x, y with `cols` by `rows` panes.
function sash(b, x, y, w, h, rand, { z = 0, cols = w > 0.27 ? 3 : 2, rows = 4, sill = true } = {}) {
  const i = Math.floor(rand() * 3),
    mood = rand();
  b.add(pane(w + 0.07, h + 0.07), WHITE, { at: [x, y, z + 0.006] });
  b.add(pane(w, h), GLASS[i], { at: [x, y, z + 0.011], to: SKY[i] });
  // net curtains, drapes, a warm lamp or a plant on the ledge
  if (mood < 0.3) b.add(pane(w * 0.96, h * 0.46), '#8c98aa', { at: [x, y - h * 0.26, z + 0.013], to: '#c6d0dc' });
  else if (mood < 0.58) for (const s of [-1, 1]) b.add(pane(w * 0.24, h * 0.96), '#a8a6ae', { at: [x + s * w * 0.36, y, z + 0.013], to: '#dcd8d6' });
  else if (mood < 0.63) b.add(pane(w * 0.96, h * 0.5), '#c98a48', { at: [x, y - h * 0.24, z + 0.013], to: '#ffdf9c' });
  else if (mood < 0.75) {
    // geraniums or a fern on the ledge inside
    for (const u of [-0.24, 0.22]) {
      const r = 0.026 + rand() * 0.016;
      b.add(G.cyl(0.024, 0.017, 0.045, 6), '#a85c40', { at: [x + u * w, y - h * 0.46, z + 0.008] });
      for (let k = 0; k < 3; k++) b.add(G.ico(r * (1 - k * 0.15), 0), k ? '#5c9440' : '#417a34', { at: [x + u * w + (k - 1) * r * 0.7, y - h * 0.4 + (k % 2) * r * 0.8, z + 0.008], rot: [k, rand() * 6, 0], scale: [1, 1, 0.3], to: '#94c45c' });
      if (rand() < 0.5) b.add(G.ico(0.013, 0), rand() < 0.5 ? '#e0523c' : '#fff0f4', { at: [x + u * w, y - h * 0.4 + r * 1.5, z + 0.012] });
    }
  }
  for (let k = 1; k < cols; k++) b.add(pane(0.0115, h), WHITE, { at: [x + (k / cols - 0.5) * w, y, z + 0.017] });
  for (let k = 1; k < rows; k++) b.add(pane(w, k * 2 === rows ? 0.022 : 0.0115), WHITE, { at: [x, y + (k / rows - 0.5) * h, z + 0.018] });
  if (!sill) return;
  box(b, SHADE, x, y - h / 2 - 0.045, z + 0.024, w + 0.11, 0.03, 0.06, WHITE);
  // a flat arch of rubbed brick with a keystone
  b.add(G.extrude([[-w / 2 - 0.035, 0], [w / 2 + 0.035, 0], [w / 2 + 0.065, 0.06], [-w / 2 - 0.065, 0.06]], 0.014), '#7e4636', { at: [x, y + h / 2 + 0.037, z + 0.006], to: '#a4695a' });
  box(b, CREAM, x, y + h / 2 + 0.07, z + 0.012, 0.036, 0.07, 0.02);
}

function flowerBox(b, x, y, w, rand, z = 0.05) {
  box(b, '#28402f', x, y, z, w, 0.075, 0.09, '#4c6a50');
  const n = Math.max(3, Math.round(w / 0.055));
  for (let i = 0; i < n; i++) {
    const u = x + ((i + 0.5) / n - 0.5) * w;
    b.add(G.ico(0.042, 0), '#3d7a2c', { at: [u, y + 0.05, z + (i % 2) * 0.02], rot: [i, i * 2, 0], to: '#86bc48' });
    b.add(G.ico(0.03, 0), rand() < 0.7 ? '#d8291f' : '#f0662c', { at: [u + (rand() - 0.5) * 0.02, y + 0.088 + rand() * 0.02, z + 0.012 + (i % 2) * 0.02], rot: [i * 2, i, 0], scale: [1, 1.15, 1], to: '#ff8a5a' });
  }
}

function door(b, x, h, w, tone, rand, z = 0) {
  const leaf = h * 0.68;
  b.add(pane(w + 0.08, h + 0.03), WHITE, { at: [x, h / 2, z + 0.007] });
  b.add(pane(w, leaf), tone, { at: [x, leaf / 2 + 0.03, z + 0.013], to: mix(tone, '#8a94a0', 0.28) });
  for (const [v, t] of [[0.24, 0.26], [0.66, 0.36]]) for (const s of [-1, 1]) b.add(pane(w * 0.34, leaf * t), mix(tone, '#9aa4b0', 0.3), { at: [x + s * w * 0.22, 0.03 + leaf * v, z + 0.017], to: tone });
  b.add(pane(w * 0.24, 0.018), '#e0b050', { at: [x, 0.03 + leaf * 0.47, z + 0.02] });
  b.add(G.sphere(0.014, 7, 5), '#f0c464', { at: [x + w * 0.38, 0.03 + leaf * 0.45, z + 0.026] });
  // fanlight
  const f = h - leaf - 0.07;
  b.add(pane(w, f), GLASS[0], { at: [x, h - f / 2 - 0.015, z + 0.013], to: SKY[1] });
  for (const k of [-1, 0, 1]) b.add(pane(0.011, f), WHITE, { at: [x + k * w * 0.25, h - f / 2 - 0.015, z + 0.018] });
  b.add(pane(w, 0.011), WHITE, { at: [x, h - f / 2 - 0.015, z + 0.018] });
  // the stoop: two steps, iron rails and a lamp
  for (let i = 0; i < 2; i++) box(b, '#a8a29c', x, 0.018 + i * 0.03, z + 0.13 - i * 0.05, w + 0.22 - i * 0.08, 0.036, 0.2 - i * 0.08, '#d8d2ca');
  if (rand() < 0.35)
    for (const s of [-1, 1]) {
      b.add(G.tube([[x + s * (w / 2 + 0.09), 0.05, z + 0.21], [x + s * (w / 2 + 0.09), 0.25, z + 0.2], [x + s * (w / 2 + 0.09), 0.33, z + 0.03]], 0.008, 5, 4), IRON);
      b.add(G.sphere(0.014, 6, 4), '#d8a848', { at: [x + s * (w / 2 + 0.09), 0.262, z + 0.2] });
    }
}

const DOORS = ['#20302c', '#26303c', '#1f3a30', '#4a2226', '#2a2a30'];

/** White timber front across the whole ground floor. */
function shopfront(b, w, H, bays, at, rand, tone) {
  const z = 0.02,
    dx = (w - 0.1) / bays,
    top = H - 0.13;
  clad(b, 'plaster', G.box(w - 0.02, H, 0.05), SHADE, { at: [0, H / 2, -0.004], to: CREAM });
  for (let j = 0; j <= bays; j++) {
    const x = -w / 2 + 0.05 + j * dx;
    box(b, SHADE, x, H / 2 - 0.05, z + 0.022, 0.066, H - 0.1, 0.04, WHITE);
    box(b, CREAM, x, 0.05, z + 0.028, 0.086, 0.1, 0.056);
    box(b, WHITE, x, top - 0.03, z + 0.028, 0.086, 0.035, 0.056);
  }
  for (let j = 0; j < bays; j++) {
    const x = -w / 2 + 0.05 + (j + 0.5) * dx;
    if (j === at) {
      door(b, x, top - 0.05, dx * 0.66, tone, rand, z + 0.006);
      continue;
    }
    const foot = 0.2,
      tall = top - 0.1 - foot;
    sash(b, x, foot + tall / 2, dx * 0.66, tall, rand, { z: z + 0.006, rows: 5, sill: false });
    box(b, WHITE, x, foot - 0.04, z + 0.03, dx * 0.8, 0.026, 0.06);
    b.add(pane(dx * 0.7, 0.1), mix(tone, '#7c8890', 0.2), { at: [x, 0.085, z + 0.008] });
    if (rand() < 0.4) flowerBox(b, x, foot - 0.01, dx * 0.7, rand, z + 0.08);
  }
  box(b, CREAM, 0, H - 0.075, z + 0.024, w + 0.01, 0.085, 0.05);
  box(b, SHADE, 0, H - 0.01, z + 0.04, w + 0.06, 0.04, 0.11, WHITE);
  box(b, SHADE, 0, H - 0.05, z + 0.034, w + 0.03, 0.024, 0.075);
}

/** A plain brick ground floor: tall windows, a framed door and cellar hatches. */
function parlour(b, w, H, bays, at, rand, tone) {
  const dx = w / bays;
  for (let j = 0; j < bays; j++) {
    const x = (j - (bays - 1) / 2) * dx,
      u = Math.min(0.33, dx * 0.56);
    if (j === at) {
      for (const s of [-1, 1]) box(b, SHADE, x + s * (u / 2 + 0.07), (H - 0.16) / 2, 0.022, 0.05, H - 0.16, 0.045, WHITE);
      box(b, CREAM, x, H - 0.13, 0.024, u + 0.22, 0.07, 0.05);
      box(b, SHADE, x, H - 0.085, 0.04, u + 0.28, 0.03, 0.1, WHITE);
      door(b, x, H - 0.18, u * 0.94, tone, rand);
      continue;
    }
    const foot = 0.25,
      tall = H - 0.18 - foot;
    sash(b, x, foot + tall / 2, u, tall, rand, { rows: 5 });
    b.add(pane(u + 0.05, 0.1), CREAM, { at: [x, 0.075, 0.006] });
    b.add(pane(u - 0.01, 0.065), '#2c3a34', { at: [x, 0.072, 0.01] });
    for (let k = -1; k <= 1; k++) b.add(pane(0.008, 0.065), '#6c7a74', { at: [x + k * u * 0.25, 0.072, 0.014] });
    if (rand() < 0.45) flowerBox(b, x, foot - 0.03, u + 0.04, rand, 0.09);
  }
  box(b, SHADE, 0, 0.018, 0.012, w, 0.036, 0.04);
}

// Entablature on carved brackets for the houses without a gable.
function cornice(b, w, h) {
  clad(b, 'plaster', G.box(w + 0.02, 0.2, 0.06), SHADE, { at: [0, h - 0.1, 0.005], to: CREAM });
  box(b, WHITE, 0, h - 0.2, 0.024, w + 0.04, 0.026, 0.07);
  const n = Math.max(3, Math.round(w / 0.4));
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1) - 0.5) * (w - 0.12);
    box(b, SHADE, x, h - 0.07, 0.07, 0.05, 0.12, 0.09, WHITE);
    b.add(G.cyl(0.026, 0.026, 0.05, 8), CREAM, { at: [x, h - 0.12, 0.09], rot: [0, 0, Math.PI / 2] });
  }
  const m = Math.round(w / 0.07);
  for (let i = 0; i < m; i++) box(b, WHITE, ((i + 0.5) / m - 0.5) * w, h - 0.026, 0.045, 0.03, 0.03, 0.03);
  box(b, SHADE, 0, h + 0.012, 0.03, w + 0.1, 0.04, 0.24, WHITE);
  box(b, CREAM, 0, h + 0.045, 0.04, w + 0.14, 0.03, 0.28, WHITE);
}

function anchor(b, x, y) {
  b.add(G.box(0.012, 0.11, 0.012), IRON, { at: [x, y, 0.008] });
  for (const s of [-1, 1]) b.add(G.torus(0.017, 0.005, 3, 7, 4.2), IRON, { at: [x + s * 0.012, y + s * 0.056, 0.01], rot: [0, 0, s > 0 ? -1.2 : 2] });
}

/**
 * One canal house. `gable` names a style of ./gables.js, or 'cornice' with
 * `kind` for the roof behind it; `h` is the height of the eaves.
 */
export function canalHouse(b, o, rand) {
  const { w, h, rise, bays = 3, floors = 2, base = 0.98, gable: style, wall, high, cover = 'slate', kind = 'deep', front = 'timber', at = 1, d = 2.3, dormers = 1, chimneys = 1, boxes = false, steep, stone = -1, open = [] } = o;
  const plain = style === 'cornice',
    top = plain ? [[-w / 2, h], [w / 2, h]] : outline(style, w, h, rise),
    tone = o.crest || wall,
    light = high || mix(wall, '#f4d8bc', 0.17);
  clad(b, 'brick', face(top), wall, { to: light });
  // the body: only its flanks and shadow are ever seen
  clad(b, 'brick', G.box(w - 0.01, h, d), mix(wall, '#241c20', 0.25), { at: [0, h / 2, -d / 2 - 0.02], to: wall });
  if (o.crest) {
    clad(b, 'brick', face(top, h), tone, { at: [0, 0, 0.005], to: mix(tone, '#ffd9b8', 0.2) });
  }
  roof(b, plain ? kind : 'deep', { w, d, h, rise, cover, dormers, chimneys, steep }, rand);
  if (plain) cornice(b, w, h);
  else gable(b, style, { w, h, rise, points: top, tone });

  const dx = (w - 0.06) / bays,
    dy = (h - base - (plain ? 0.2 : 0.06)) / floors,
    ww = Math.min(0.34, dx * 0.62);
  for (let i = 0; i < floors; i++) {
    const tall = dy * (i === floors - 1 ? 0.62 : 0.68),
      y = base + (i + 0.5) * dy;
    for (let j = 0; j < bays; j++) {
      const x = (j - (bays - 1) / 2) * dx;
      sash(b, x, y, ww, tall, rand);
      if (boxes && !i) flowerBox(b, x, y - tall / 2 - 0.05, ww + 0.06, rand, 0.08);
      if (j && (i + j) % 2) anchor(b, x - dx / 2, base + i * dy + 0.05);
    }
    if (i) b.add(pane(w, 0.012), mix(wall, '#1c1618', 0.4), { at: [0, base + i * dy - 0.005, 0.004] });
  }
  if (!plain) {
    const steepest = style === 'renaissance' ? 0.6 : 0.8,
      size = Math.min(0.34, rise * 0.3);
    sash(b, 0, h + rise * (style === 'spout' ? 0.24 : 0.22), Math.min(0.27, w * 0.2), size, rand, { cols: 2, rows: 3 });
    if (style !== 'spout') hoist(b, h + rise * (style === 'neck' ? 0.6 : style === 'renaissance' ? 0.42 : steepest * 0.72), rise * 0.12);
    if (style === 'spout') b.add(G.torus(0.05, 0.014, 5, 12), CREAM, { at: [0, h + rise * 0.6, 0.006] });
  }
  if (stone >= 0) gableStone(b, bays % 2 ? dx / 2 : 0, base + 0.09, stone);
  (front === 'timber' ? shopfront : parlour)(b, w, base, bays, at, rand, DOORS[Math.floor(rand() * DOORS.length)]);
  // lead downpipe between this house and the next
  b.add(G.cyl(0.013, 0.013, h - 0.05, 5, { open: true, base: true }), '#5c6068', { at: [w / 2 - 0.014, 0, 0.018], to: '#a8acb2' });
  for (const s of open)
    b.sub({ at: [(s * w) / 2, 0, 0], rot: [0, (s * Math.PI) / 2, 0] }, (p) => {
      for (let i = -1; i < floors; i++) for (let k = 0; k < 4; k++) sash(p, s * (0.3 + k * 0.5), i < 0 ? base * 0.55 : base + (i + 0.5) * dy, 0.2, i < 0 ? 0.5 : dy * 0.6, rand, { cols: 2 });
      coping(p, s > 0 ? [[0, h], [d, h]] : [[-d, h], [0, h]], { size: 0.03, z: 0.01 });
    });
}

/** A house for the streets behind: simpler, seen mostly as roof and chimneys. */
export function rearHouse(b, { w, h, rise = 0.7, kind = 'cross', cover = 'tile', wall = '#8a4a34', haze = 0 }, rand) {
  const veil = (c) => (haze ? mix(c, '#b9cce6', haze) : c),
    d = 1.5;
  clad(b, 'brick', G.box(w, h, d), veil(wall), { at: [0, h / 2, -d / 2], to: veil(mix(wall, '#ffe0c0', 0.3)) });
  roof(b, kind, { w, d, h, rise, cover, dormers: kind === 'deep' ? 0 : w > 1.6 ? 2 : 1, chimneys: w > 2 ? 2 : 1 }, rand);
  if (kind === 'deep') b.add(G.extrude([[-w / 2, 0], [w / 2, 0], [0, rise * 0.8]], 0.06), veil(wall), { at: [0, h, -0.03], to: veil(CREAM) });
  box(b, veil(CREAM), 0, h + 0.02, 0.01, w + 0.06, 0.07, 0.1);
  const bays = Math.round(w / 0.42),
    floors = Math.max(2, Math.round(h / 0.62));
  for (let i = 0; i < floors; i++)
    for (let j = 0; j < bays; j++) {
      const x = ((j + 0.5) / bays - 0.5) * w,
        y = ((i + 0.55) / floors) * h;
      b.add(pane(0.2, 0.34), veil(WHITE), { at: [x, y, 0.005] });
      b.add(pane(0.15, 0.29), veil(GLASS[(i + j) % 3]), { at: [x, y, 0.009], to: veil(SKY[(i * 2 + j) % 3]) });
      b.add(pane(0.01, 0.29), veil(WHITE), { at: [x, y, 0.013] });
      for (const v of [-0.07, 0.03]) b.add(pane(0.15, 0.01), veil(WHITE), { at: [x, y + v, 0.013] });
    }
}
