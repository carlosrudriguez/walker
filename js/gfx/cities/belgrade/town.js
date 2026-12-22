/**
 * Belgrade's old town: painted street fronts with pediments, pilasters,
 * shutters, flower boxes, balconies and shops, plain houses for the streets
 * behind, concrete blocks near the river, and the white parasols of the cafes.
 * Fronts stand on z = 0 facing +z, on y = 0. Uses kit.js, ./roofs.js,
 * ./signs.js and the shapes, skins and streets of ../shared/.
 */
import { G } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { clad } from '../shared/skins.js';
import { dormer, roof } from './roofs.js';
import { signboard } from './signs.js';

const TRIM = '#fff2dc',
  SHADOW = '#b79f88',
  IRON = '#3a3436',
  GLASS = ['#46505f', '#566070', '#3c4452'],
  SKY = ['#a8a8ae', '#d0b8ac', '#98a4b0'];
const plaster = (b, colour, x, y, z, w, h, d, to) => clad(b, 'plaster', G.box(w, h, d), colour, { at: [x, y, z], to });

// ---------- windows ----------
// `hood`: 0 none, 1 a flat cornice, 2 a triangular pediment, 3 a curved one.
function sash(b, x, y, w, h, rand, { hood = 0, shutter, flowers = false } = {}) {
  const i = Math.floor(rand() * 3);
  b.add(pane(w + 0.055, h + 0.055), TRIM, { at: [x, y, 0.005] });
  b.add(pane(w, h), GLASS[i], { at: [x, y, 0.01], to: SKY[i] });
  // curtains, or a lamp already lit
  const mood = rand();
  if (mood < 0.45) for (const s of [-1, 1]) b.add(pane(w * 0.2, h * 0.94), '#d8c8b4', { at: [x + s * w * 0.37, y, 0.012], to: '#f4e8d4' });
  else if (mood > 0.86) b.add(pane(w * 0.92, h * 0.94), '#e8a04c', { at: [x, y, 0.012], to: '#ffe09a' });
  b.add(pane(0.012, h), TRIM, { at: [x, y, 0.015] });
  b.add(pane(w, 0.01), TRIM, { at: [x, y + h * 0.18, 0.015] });
  box(b, TRIM, x, y - h / 2 - 0.032, 0.02, w + 0.09, 0.022, 0.045);
  const top = y + h / 2 + 0.045;
  if (hood) {
    box(b, TRIM, x, top, 0.022, w + 0.1, 0.02, 0.05);
    for (const s of [-1, 1]) box(b, TRIM, x + s * (w / 2 + 0.03), top - 0.03, 0.016, 0.018, 0.045, 0.03);
  }
  if (hood === 2) b.add(G.extrude([[-w / 2 - 0.05, 0], [w / 2 + 0.05, 0], [0, 0.055]], 0.035), TRIM, { at: [x, top + 0.01, 0.02] });
  if (hood === 3) b.add(G.extrude([[-w / 2 - 0.05, 0], [w / 2 + 0.05, 0], [w * 0.4, 0.034], [0, 0.048], [-w * 0.4, 0.034]], 0.035), TRIM, { at: [x, top + 0.01, 0.02] });
  if (shutter)
    for (const s of [-1, 1]) {
      const u = x + s * (w * 0.75 + 0.026);
      b.add(pane(w * 0.42, h + 0.02), shutter, { at: [u, y, 0.012] });
      for (let k = 0; k < 5; k++) b.add(pane(w * 0.32, 0.007), '#ffffff', { at: [u, y + ((k - 2) * h) / 5.4, 0.015] });
    }
  if (flowers) {
    box(b, '#8a5a44', x, y - h / 2 + 0.002, 0.05, w + 0.03, 0.035, 0.045, '#b8805e');
    for (let k = 0; k < 6; k++) b.add(G.ico(0.017 + rand() * 0.006, 0), ['#d8483c', '#5c8f3c', '#f090a0', '#5c8f3c', '#f8c050', '#5c8f3c'][k], { at: [x + (k / 5 - 0.5) * w, y - h / 2 + 0.03 + rand() * 0.012, 0.056 + rand() * 0.012] });
  }
}

// A shop: a wide window with its glazing bars, a sign and a striped awning.
function shop(b, x, w, h, stripe, sign, awning) {
  b.add(pane(w + 0.05, h), '#5a4238', { at: [x, h / 2, 0.008] });
  b.add(pane(w, h * 0.66), '#5c4a48', { at: [x, h * 0.52, 0.012], to: '#f0c890' });
  b.add(pane(w, h * 0.13), '#8a6250', { at: [x, h * 0.1, 0.012] });
  for (const u of [-0.5, 0, 0.5]) b.add(pane(0.012, h * 0.68), '#5a4238', { at: [x + u * w * 0.62, h * 0.52, 0.016] });
  // goods on the shelf
  for (let i = 0; i < 6; i++) b.add(pane(w * 0.09, h * (0.09 + 0.05 * (i % 3))), ['#d8584a', '#f4d8a0', '#5c8a7a', '#e8a04c', '#8c5a7c', '#fff0d8'][i], { at: [x + ((i + 0.5) / 6 - 0.5) * w * 0.9, h * 0.27, 0.014] });
  if (sign >= 0) signboard(b, sign, Math.min(w + 0.06, h * 1.35), h * 0.25, [x, h * 1.02, 0.03]);
  if (!awning) return;
  const n = Math.max(4, Math.round(w / 0.07));
  for (let i = 0; i < n; i++) b.add(G.box((w + 0.08) / n, 0.012, 0.2), i % 2 ? '#fff6e4' : stripe, { at: [x + ((i + 0.5) / n - 0.5) * (w + 0.08), h * 0.84, 0.1], rot: [0.5, 0, 0] });
}

function balcony(b, x, y, w) {
  box(b, '#cdb9a2', x, y, 0.09, w, 0.03, 0.17, TRIM);
  for (const s of [-1, 1]) b.add(G.extrude([[0, 0], [0.12, 0], [0, -0.09]], 0.03), TRIM, { at: [x + s * w * 0.36, y - 0.015, 0.01], rot: [0, -Math.PI / 2, 0] });
  const n = Math.round(w / 0.035);
  for (let i = 0; i <= n; i++) b.add(pane(0.008, 0.12), IRON, { at: [x + (i / n - 0.5) * (w - 0.02), y + 0.075, 0.17] });
  for (let i = 0; i < n; i += 3) b.add(G.torus(0.018, 0.004, 3, 7), IRON, { at: [x + ((i + 1.5) / n - 0.5) * (w - 0.02), y + 0.075, 0.172] });
  box(b, IRON, x, y + 0.138, 0.17, w, 0.012, 0.014);
}

/**
 * A street front. `floors` counts the storeys above the ground floor, `door`
 * the bay of the entrance, `balcony` adds iron ones, `hood` the shape over the
 * main windows, `shutter` their colour, `signs` the shops from left to right.
 */
export function townhouse(b, { w, h, d = 1.6, bays, floors = 3, wall, light, rise = 0.5, dormers = 0, door = Math.floor(bays / 2), balcony: iron = false, tint = 0, sides = true, hood = 1, shutter, signs = [], stripe = '#c8584a', plain = false }, rand) {
  plaster(b, wall, 0, h / 2, -d / 2, w, h, d, light);
  const base = h * 0.29,
    dy = (h - base - 0.1) / floors,
    dx = (w - 0.14) / bays,
    ww = Math.min(0.15, dx * (shutter ? 0.4 : 0.48));
  // channelled ground floor, quoins and pilasters
  for (let i = 1; i < 5; i++) b.add(pane(w, 0.008), SHADOW, { at: [0, (i / 5) * base, 0.003] });
  box(b, SHADOW, 0, 0.03, 0.01, w + 0.02, 0.06, 0.04, '#dccab4');
  for (const e of [-1, 1]) for (let i = 0; i < Math.floor((h - base) / 0.13); i++) box(b, light, e * (w / 2 - (i % 2 ? 0.03 : 0.045)), base + 0.09 + i * 0.13, 0.002, i % 2 ? 0.06 : 0.09, 0.105, 0.018, TRIM);
  if (!plain)
    for (let j = 2; j < bays; j += 2) {
      const x = (j - bays / 2) * dx;
      box(b, light, x, base + (h - base) / 2 - 0.02, 0.006, 0.045, h - base - 0.1, 0.022, TRIM);
      box(b, TRIM, x, h - 0.085, 0.012, 0.07, 0.035, 0.036);
    }
  for (let j = 0; j < bays; j++) {
    const x = (j - (bays - 1) / 2) * dx;
    for (let i = 0; i < floors; i++) sash(b, x, base + (i + 0.5) * dy, ww, dy * 0.6, rand, { hood: i ? (plain ? 0 : 1) : hood === 2 && j % 2 ? 3 : hood, shutter: i || !shutter ? shutter : undefined, flowers: !plain && i === floors - 1 && (j + bays) % 3 === 0 });
    if (j === door) {
      b.add(archPane(ww * 2.0, base * 0.93), TRIM, { at: [x, 0, 0.006] });
      b.add(archPane(ww * 1.5, base * 0.82), '#4a2f26', { at: [x, 0, 0.012], to: '#8a5c44' });
      b.add(archPane(ww * 1.3, base * 0.2), '#f0cc90', { at: [x, base * 0.58, 0.016] });
      for (const s of [-1, 1]) for (const y of [0.16, 0.4]) b.add(pane(ww * 0.5, base * 0.18), '#a87450', { at: [x + s * ww * 0.36, base * y, 0.016] });
      box(b, '#cdbba6', x, 0.015, 0.05, ww * 2.2, 0.03, 0.1, TRIM);
    } else if (plain || !signs.length) {
      b.add(archPane(ww * 1.6, base * 0.8), TRIM, { at: [x, 0, 0.006] });
      b.add(archPane(ww * 1.2, base * 0.72), '#4a525e', { at: [x, 0, 0.012], to: '#b0a8a8' });
      b.add(pane(0.01, base * 0.6), TRIM, { at: [x, base * 0.32, 0.015] });
      b.add(pane(ww * 1.2, 0.01), TRIM, { at: [x, base * 0.42, 0.015] });
    }
  }
  if (signs.length) {
    // shops fill the ground floor either side of the door
    const cut = (door - (bays - 1) / 2) * dx;
    [[-w / 2 + 0.05, cut - ww * 1.1], [cut + ww * 1.1, w / 2 - 0.05]].forEach(([x0, x1], i) => {
      if (x1 - x0 > 0.25) shop(b, (x0 + x1) / 2, x1 - x0 - 0.1, base * 0.8, stripe, signs[i] ?? -1, i === 0);
    });
  }
  box(b, TRIM, 0, base + 0.004, 0.018, w + 0.02, 0.026, 0.055);
  box(b, SHADOW, 0, base - 0.018, 0.01, w + 0.01, 0.014, 0.036);
  // cornice on brackets, with a frieze below
  box(b, light, 0, h - 0.05, 0.004, w, 0.04, 0.02, TRIM);
  const n = Math.round(w / 0.09);
  for (let i = 0; i < n; i++) box(b, TRIM, ((i + 0.5) / n - 0.5) * w, h - 0.022, 0.036, 0.034, 0.034, 0.054);
  box(b, TRIM, 0, h + 0.012, -d / 2 + 0.02, w + 0.14, 0.032, d + 0.16);
  if (iron) {
    balcony(b, (door - (bays - 1) / 2) * dx, base + 0.03, Math.min(0.56, dx * 1.7));
    if (floors > 1 && bays > 5) for (const j of [1, bays - 2]) balcony(b, (j - (bays - 1) / 2) * dx, base + dy + 0.02, dx * 0.95);
  }
  // downpipe
  b.add(G.cyl(0.012, 0.012, h - 0.04, 5, { open: true, base: true }), '#8c7468', { at: [w / 2 - 0.012, 0, 0.03], to: '#c4aa98' });
  if (sides)
    for (const s of [-1, 1])
      for (let i = 0; i < floors; i++) for (let k = 0; k < 3; k++) b.sub({ at: [(s * w) / 2, 0, -0.35 - k * 0.42], rot: [0, (s * Math.PI) / 2, 0] }, (p) => sash(p, 0, base + (i + 0.5) * dy, 0.12, dy * 0.58, rand));
  roof(b, w, d, h, rise, rand, { tint, skylights: dormers ? 2 : 0 });
  for (let j = 0; j < dormers; j++) dormer(b, ((j + 0.5) / dormers - 0.5) * w * 0.78, h + rise * 0.36, -0.2, TRIM);
}

// A house for the streets behind and the fortress: simpler, but still lived in.
export function hipHouse(b, { w, h, d = 1.2, rise = 0.42, bays, floors, wall = '#f0dcc2', tint = 0 }, rand) {
  plaster(b, '#bfa58c', 0, h / 2, -d / 2, w, h, d, wall);
  const dx = w / bays,
    dy = h / floors,
    shutter = ['#6c8a7c', '#a8604c', null, '#5c7898', null][tint % 5];
  const window = (p, x, y, u, v, i) => {
    p.add(pane(u + 0.035, v + 0.035), TRIM, { at: [x, y, 0.004] });
    p.add(pane(u, v), rand() > 0.88 ? '#e8a04c' : GLASS[i % 3], { at: [x, y, 0.007], to: rand() > 0.5 ? SKY[i % 3] : '#8f97a0' });
    p.add(pane(0.009, v), TRIM, { at: [x, y, 0.01] });
    if (shutter) for (const s of [-1, 1]) p.add(pane(u * 0.4, v + 0.015), shutter, { at: [x + s * (u * 0.72 + 0.012), y, 0.009], to: '#d8d0c0' });
  };
  for (let i = 0; i < floors; i++) {
    for (let j = 0; j < bays; j++) window(b, (j - (bays - 1) / 2) * dx, (i + 0.52) * dy, Math.min(0.11, dx * 0.36), dy * 0.46, i + j);
    if (i) b.add(pane(w, 0.014), TRIM, { at: [0, i * dy, 0.004] });
  }
  for (const s of [-1, 1]) b.sub({ at: [(s * w) / 2, 0, 0], rot: [0, (s * Math.PI) / 2, 0] }, (p) => {
    for (let i = 0; i < floors; i++) for (const z of [0.3, 0.75]) window(p, s * z, (i + 0.52) * dy, 0.1, dy * 0.44, i);
  });
  box(b, TRIM, 0, h + 0.01, -d / 2, w + 0.1, 0.035, d + 0.1);
  roof(b, w, d, h, rise, rand, { tint, skylights: tint % 3 === 0 ? 1 : 0 });
}

// Flat-roofed concrete block with loggias, lift house, tanks and an aerial.
export function slab(b, { w, h, d = 1, bays, floors, wall = '#c9b9ae', light = '#efe2d4' }) {
  clad(b, 'concrete', G.box(w, h, d), wall, { at: [0, h / 2, -d / 2], to: light });
  const dx = w / bays,
    dy = h / floors;
  for (let i = 0; i < floors; i++)
    for (let j = 0; j < bays; j++) {
      const x = (j - (bays - 1) / 2) * dx,
        y = (i + 0.55) * dy;
      b.add(pane(dx * 0.66, dy * 0.48), light, { at: [x, y, 0.004] });
      b.add(pane(dx * 0.58, dy * 0.42), GLASS[(i * 2 + j) % 3], { at: [x, y, 0.008], to: SKY[(i + j) % 3] });
      b.add(pane(0.01, dy * 0.42), light, { at: [x + dx * 0.08, y, 0.011] });
      if ((j + i) % 3 === 0) box(b, ['#d8c4b0', '#c88a6c', '#9cb0a8'][i % 3], x, y - dy * 0.2, 0.04, dx * 0.82, dy * 0.24, 0.08, light);
    }
  box(b, light, 0, h + 0.02, -d / 2, w + 0.05, 0.05, d + 0.05);
  clad(b, 'concrete', G.box(w * 0.3, 0.24, d * 0.4), wall, { at: [w * 0.22, h + 0.14, -d * 0.55], to: light });
  b.add(G.cyl(0.07, 0.07, 0.13, 9, { base: true }), '#a89c98', { at: [-w * 0.24, h + 0.04, -d * 0.3], to: '#e0d4cc' });
  b.add(G.cyl(0.006, 0.008, 0.4, 4, { base: true }), IRON, { at: [w * 0.05, h + 0.04, -d * 0.5] });
  for (const y of [0.28, 0.36]) box(b, IRON, w * 0.05, h + y, -d * 0.5, 0.14, 0.006, 0.006);
}

// Square white parasols over tables and chairs, `n` in a row.
export function cafe(b, n, rand) {
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.68;
    b.add(G.cyl(0.012, 0.014, 0.56, 5, { base: true }), '#7a5a42', { at: [x, 0, 0] });
    b.add(G.cyl(0.03, 0.46, 0.17, 4), '#e3cfb2', { at: [x, 0.5, 0], rot: [0, Math.PI / 4, 0], to: '#fffaf0' });
    // scalloped valance
    for (let k = 0; k < 8; k++) b.add(G.extrude([[-0.04, 0], [0.04, 0], [0.024, -0.045], [-0.024, -0.045]], 0.008), k % 2 ? '#fff8ea' : '#e2b48c', { at: [x + (k - 3.5) * 0.081, 0.418, 0.325] });
    for (const [u, v] of [[-0.17, 0.08], [0.17, 0.1], [0.02, -0.14]]) {
      b.add(G.cyl(0.055, 0.055, 0.012, 7), '#a8703e', { at: [x + u, 0.15, v], to: '#d89a60' });
      b.add(G.cyl(0.008, 0.02, 0.15, 4, { base: true }), '#4a3a30', { at: [x + u, 0, v] });
      b.add(G.ico(0.012, 0), rand() < 0.5 ? '#fff4e0' : '#d8483c', { at: [x + u + 0.015, 0.168, v] });
      for (const e of [-1, 1]) {
        const c = rand() < 0.5 ? '#8a5230' : '#b8743c';
        box(b, c, x + u + e * 0.085, 0.085, v, 0.055, 0.014, 0.06);
        box(b, c, x + u + e * 0.11, 0.12, v, 0.012, 0.15, 0.06);
      }
    }
  }
}
