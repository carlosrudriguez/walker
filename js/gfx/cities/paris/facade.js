/**
 * Parts of a Haussmann street front: French windows with their mouldings,
 * shutters, curtains and lamps, iron window guards and running balconies on
 * carved consoles, flower boxes, and panelled carriage doors. Each part draws in
 * the frame of its wall: the wall is z = 0, facing +z. Uses kit.js, ./materials.js
 * and ../shared/shapes.js; everything is added to a Bake.
 */
import { G } from '../../kit.js';
import { archPane, mix, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { bud } from './forms.js';
import { railing, thin } from './materials.js';

export const TRIM = '#fffaf0',
  SHADE = '#d9cfbf',
  CREAM = '#efe6d6',
  IRON = '#2b303a';
export const GLASS = ['#33405a', '#3f4e68', '#2a3448'],
  SKY = ['#8fa4c4', '#b4c2d8', '#7389aa'];
const pick = (list, rand) => list[Math.floor(rand() * list.length)];
const strip = (b, c, x, y, z, w, h, to) => thin(b, pane(w, h), c, { at: [x, y, z], to });

/**
 * A French window centred on x with its foot on y. `hood` is what crowns it:
 * 'flat', 'gable', 'arch', 'key' or 'none'. `shutters` gives their colour.
 */
export function casement(b, x, y, w, h, rand, { z = 0, hood = 'flat', shutters, lit = 0.14, round = false } = {}) {
  const mood = rand(),
    i = Math.floor(rand() * 3),
    glow = rand() < lit;
  const shape = round ? archPane : pane,
    at = (v, tall, dz) => [x, round ? v : v + tall / 2, z + dz];
  thin(b, shape(w + 0.06, h + 0.035), TRIM, { at: at(y, h + 0.035, 0.006) });
  thin(b, shape(w, h), glow ? '#f0a03c' : GLASS[i], { at: at(y, h, 0.011), to: glow ? '#ffe49a' : SKY[i] });
  if (mood < 0.34) for (const s of [-1, 1]) strip(b, glow ? '#ffdc9c' : '#a9a7b0', x + s * w * 0.37, y + h * 0.44, z + 0.013, w * 0.2, h * 0.86, glow ? '#fff0c8' : '#e2ddd8');
  else if (mood < 0.56) strip(b, glow ? '#ffcf82' : '#8e99ac', x, y + h * 0.24, z + 0.013, w * 0.96, h * 0.46, glow ? '#ffe8b4' : '#cfd6de');
  strip(b, TRIM, x, y + h * 0.47, z + 0.017, 0.015, h * 0.94);
  for (const v of [0.36, 0.7]) strip(b, TRIM, x, y + h * v, z + 0.017, w, v > 0.5 ? 0.014 : 0.008);
  if (shutters)
    for (const s of [-1, 1]) {
      const u = x + s * (w * 0.75 + 0.036);
      strip(b, shutters, u, y + h * 0.5, z + 0.012, w * 0.46, h * 0.98, mix(shutters, '#ffffff', 0.2));
      for (const v of [0.27, 0.73]) strip(b, mix(shutters, '#26303c', 0.3), u, y + h * v, z + 0.015, w * 0.34, h * 0.36, shutters);
    }
  const top = y + h + 0.035;
  if (hood === 'flat') {
    strip(b, SHADE, x, top + 0.012, z + 0.008, w + 0.08, 0.03, CREAM);
    thin(b, G.box(w + 0.13, 0.022, 0.05), SHADE, { at: [x, top + 0.036, z + 0.022], to: TRIM });
  } else if (hood === 'gable' || hood === 'arch') {
    const r = w / 2 + 0.07;
    thin(b, G.box(w + 0.13, 0.016, 0.05), SHADE, { at: [x, top + 0.02, z + 0.022], to: TRIM });
    const line = hood === 'gable' ? [[-r, 0], [r, 0], [0, 0.07]] : [[-r, 0], [r, 0], [r * 0.7, 0.038], [r * 0.3, 0.058], [-r * 0.3, 0.058], [-r * 0.7, 0.038]];
    thin(b, G.extrude(line, 0.045), SHADE, { at: [x, top + 0.028, z + 0.02], to: TRIM });
  } else if (hood === 'key') {
    thin(b, G.box(0.04, 0.06, 0.04), CREAM, { at: [x, top + 0.004, z + 0.02], to: TRIM });
    for (const s of [-1, 1]) strip(b, SHADE, x + s * (w / 2 + 0.036), y - 0.004, z + 0.012, 0.03, 0.03, TRIM);
  }
}

function flowerBox(b, x, y, z, w, rand) {
  thin(b, G.box(w, 0.035, 0.04), '#3d5c40', { at: [x, y, z], to: '#64865c' });
  const n = Math.max(3, Math.round(w / 0.045)),
    tone = pick(['#e0402c', '#e86a8c', '#f4f0e8', '#d63a54', '#f08c3c'], rand);
  for (let i = 0; i < n; i++) {
    const u = x + ((i + 0.5) / n - 0.5) * w;
    thin(b, bud(0.029), '#477a34', { at: [u, y + 0.026, z], rot: [i, i, 0], to: '#8cb456' });
    if (rand() < 0.75) thin(b, bud(0.022), tone, { at: [u, y + 0.048 + rand() * 0.012, z + 0.012], rot: [i * 2, 0, 0], to: mix(tone, '#ffffff', 0.35) });
  }
}

/** A balcony along the whole front, on consoles, with things people leave on it. */
export function gallery(b, x, y, w, rand, { deep = 0.1, kind = 0, consoles = 0, ends = [], pots = 0.5 } = {}) {
  b.add(G.box(w, 0.026, deep), SHADE, { at: [x, y, deep / 2], to: TRIM });
  strip(b, SHADE, x, y - 0.026, 0.02, w, 0.026, CREAM);
  railing(b, w, 0.1, [x, y + 0.013, deep - 0.008], { kind });
  for (const s of ends) railing(b, deep, 0.1, [x + s * (w / 2), y + 0.013, deep / 2], { kind, rot: [0, (s * Math.PI) / 2, 0] });
  for (let i = 0; i < consoles; i++) {
    const u = x + ((i + 0.5) / consoles - 0.5) * w;
    thin(b, G.extrude([[0, 0], [0.075, 0], [0.055, -0.035], [0.02, -0.075], [0, -0.08]], 0.028), SHADE, { at: [u, y - 0.013, 0], rot: [0, -Math.PI / 2, 0], to: TRIM });
  }
  for (let u = x - w / 2 + 0.16; u < x + w / 2 - 0.12; u += 0.22 + rand() * 0.5) {
    if (rand() > pots) continue;
    if (rand() < 0.6) flowerBox(b, u, y + 0.034, deep * 0.5, 0.15, rand);
    else {
      thin(b, G.cyl(0.02, 0.014, 0.04, 6), '#b8643e', { at: [u, y + 0.034, deep * 0.45], to: '#e09a6c' });
      thin(b, G.ico(0.038, 0), '#3f7a34', { at: [u, y + 0.09, deep * 0.45], scale: [1, 1.25, 1], to: '#90b850' });
    }
  }
}

/** One storey of `bays` windows. `dress` says what hangs on them. */
export function storey(b, { w, bays, y, dy, dress, hood, ww = 0.17, rand, shutters, lit, skip = [] }) {
  const dx = w / bays,
    wide = Math.min(ww, dx * 0.5);
  for (let j = 0; j < bays; j++) {
    if (skip.includes(j)) continue;
    const x = (j - (bays - 1) / 2) * dx,
      style = hood === 'mixed' ? (j % 2 ? 'gable' : 'arch') : hood,
      half = shutters && dx > 0.36;
    casement(b, x, y + dy * 0.09, wide, dy * 0.68, rand, { hood: style, shutters: half ? shutters : undefined, lit });
    if (dress === 'guard') {
      thin(b, G.box(wide + 0.08, 0.016, 0.05), SHADE, { at: [x, y + dy * 0.07, 0.024], to: TRIM });
      railing(b, wide + 0.05, 0.085, [x, y + dy * 0.08, 0.04], { kind: 2 });
      if (rand() < 0.22) flowerBox(b, x, y + dy * 0.08 + 0.02, 0.055, wide, rand);
    } else if (dress === 'small') gallery(b, x, y + dy * 0.05, wide + 0.12, rand, { deep: 0.08, kind: 2, ends: [-1, 1], pots: 0.4 });
    else if (dress === 'plain') thin(b, G.box(wide + 0.1, 0.02, 0.04), SHADE, { at: [x, y + dy * 0.07, 0.02], to: TRIM });
  }
}

/** The tall double door of a courtyard, under a carved head. */
export function carriageDoor(b, x, w, h, tone, { lamp = true } = {}) {
  thin(b, archPane(w + 0.13, h + 0.06), TRIM, { at: [x, 0, 0.008] });
  thin(b, archPane(w, h), tone, { at: [x, 0, 0.014], to: mix(tone, '#aab4c0', 0.25) });
  const leaf = h - w / 2;
  strip(b, mix(tone, '#10141c', 0.5), x, leaf / 2, 0.018, 0.008, leaf);
  strip(b, TRIM, x, leaf, 0.018, w, 0.014);
  for (const s of [-1, 1])
    for (const [v, t] of [[0.2, 0.28], [0.62, 0.42]]) {
      strip(b, mix(tone, '#ffffff', 0.24), x + s * w * 0.24, leaf * v, 0.017, w * 0.34, leaf * t);
      strip(b, tone, x + s * w * 0.24, leaf * v, 0.019, w * 0.27, leaf * t - 0.03, mix(tone, '#ffffff', 0.12));
    }
  // fanlight, handles, step and keystone
  for (const a of [-0.7, 0, 0.7]) thin(b, pane(0.009, w * 0.46), '#e8c878', { at: [x + Math.sin(a) * w * 0.24, leaf + Math.cos(a) * w * 0.24, 0.019], rot: [0, 0, -a] });
  for (const s of [-1, 1]) thin(b, bud(0.013), '#f0c464', { at: [x + s * 0.022, leaf * 0.46, 0.026] });
  thin(b, G.box(w + 0.1, 0.022, 0.08), '#b8aea0', { at: [x, 0.011, 0.04], to: '#e4dacb' });
  thin(b, G.box(0.055, 0.085, 0.05), CREAM, { at: [x, h + 0.02, 0.024], to: TRIM });
  if (lamp)
    for (const s of [-1, 1]) {
      box(b, IRON, x + s * (w / 2 + 0.1), h * 0.72, 0.03, 0.012, 0.012, 0.06);
      b.add(G.cyl(0.022, 0.014, 0.05, 5), '#ffe0a0', { at: [x + s * (w / 2 + 0.1), h * 0.72 + 0.03, 0.06], mat: 'glow' });
    }
}

/** Pilaster strip or chained corner stones from y0 to y1. */
export function quoins(b, x, y0, y1, side) {
  const n = Math.floor((y1 - y0) / 0.105);
  for (let i = 0; i < n; i++) {
    const w = i % 2 ? 0.07 : 0.105;
    strip(b, CREAM, x - side * (w / 2), y0 + (i + 0.5) * ((y1 - y0) / n), 0.006, w, 0.088, TRIM);
  }
}

/** The main cornice on its brackets, with the gutter above. */
export function cornice(b, w, y, d = 0.12, brackets = true) {
  strip(b, SHADE, 0, y - 0.07, 0.008, w, 0.05, CREAM);
  if (brackets) {
    const n = Math.round(w / 0.115);
    for (let i = 0; i < n; i++) thin(b, G.box(0.032, 0.05, d * 0.7), SHADE, { at: [((i + 0.5) / n - 0.5) * w, y - 0.026, d * 0.35], to: CREAM });
  }
  b.add(G.box(w + 0.02, 0.035, d), SHADE, { at: [0, y + 0.012, d / 2 - 0.004], to: TRIM });
  thin(b, G.box(w + 0.03, 0.02, d + 0.03), CREAM, { at: [0, y + 0.038, d / 2 - 0.004], to: TRIM });
}
