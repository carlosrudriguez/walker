/**
 * Stonework shared by México City's buildings: windows, balustrades, columns,
 * cornices, statues and crosses. Everything faces +z, stands on its y
 * coordinate and is added to a Bake. Uses kit.js and the shapes and streets of
 * ../shared/. Backs that no camera sees are left out to save triangles.
 */
import { G } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import './surfaces.js'; // every building that uses these parts may wear the city's own skins

export const LIT = ['#ffb53a', '#ffe9a0'],
  DUSK = ['#2c3850', '#7787ac'],
  IRON = '#2a2f3a',
  BRONZE = ['#33302c', '#84785c'];

// A sheet lying at y, and a block standing on it.
export const flat = (b, c, x, y, z, w, d) => b.add(pane(w, d), c, { at: [x, y, z], rot: [-Math.PI / 2, 0, 0] });
export const slabOn = (b, c, x, y, z, w, h, d, to, mat) => box(b, c, x, y + h / 2, z, w, h, d, to, mat);

/** A window. `cols` and `rows` count its panes; `sill` and `hood` add ledges. */
export function opening(b, x, y, z, w, h, { arch = false, lit = false, cols = 2, rows = 2, frame = '#4a4038', surround, edge = 0.022, sill, hood, tones = DUSK } = {}) {
  const shape = (u, v) => (arch ? archPane(u, v) : pane(u, v)),
    at = (v, dz) => [x, arch ? y : y + v / 2, z + dz];
  if (surround) b.add(shape(w + edge * 2, h + edge), surround, { at: at(h + edge, 0.004) });
  b.add(shape(w, h), frame, { at: at(h, 0.008) });
  const e = Math.min(0.012, w * 0.12);
  b.add(shape(w - e, h - e * 0.7), lit ? LIT[0] : tones[0], { at: at(h - e * 0.7, 0.012), to: lit ? LIT[1] : tones[1], mat: lit ? 'glow' : 'matte' });
  const bar = Math.max(0.006, w * 0.055);
  for (let i = 1; i < cols; i++) b.add(pane(bar, h * 0.96), frame, { at: [x + (i / cols - 0.5) * w, y + h * 0.48, z + 0.016] });
  for (let i = 1; i < rows; i++) b.add(pane(w * 0.95, bar), frame, { at: [x, y + (h * i) / rows, z + 0.016] });
  if (sill) box(b, sill, x, y - 0.012, z + 0.018, w + edge * 2.6, 0.022, 0.04);
  if (hood) box(b, hood, x, y + h + edge + 0.016, z + 0.022, w + edge * 3.2, 0.026, 0.05);
}

/** A balustrade along x: plinth, turned balusters, handrail and end posts. */
export function balustrade(b, x0, x1, y, z, tone, { h = 0.085, step = 0.042, posts = 0 } = {}) {
  const w = x1 - x0,
    x = (x0 + x1) / 2,
    n = Math.max(2, Math.round(w / step));
  box(b, tone, x, y + 0.008, z, w, 0.016, 0.034);
  box(b, tone, x, y + h - 0.009, z, w, 0.018, 0.04);
  for (let i = 0; i < n; i++) b.add(pane(step * 0.42, h - 0.03), tone, { at: [x0 + ((i + 0.5) / n) * w, y + h / 2, z] });
  for (let i = 0; i <= posts && posts; i++) slabOn(b, tone, x0 + (i / posts) * w, y, z, 0.045, h + 0.012, 0.045);
}

// An iron balcony rail in front of a window.
export function railing(b, x, y, z, w, h = 0.075, tone = IRON, step = 0.03) {
  for (const v of [0.004, h]) b.add(pane(w, 0.008), tone, { at: [x, y + v, z] });
  const n = Math.max(3, Math.round(w / step));
  for (let i = 0; i <= n; i++) b.add(pane(0.0055, h), tone, { at: [x + (i / n - 0.5) * w, y + h / 2, z] });
}

/** A column with base, shaft and capital, `h` tall in all. */
export function column(b, x, y, z, r, h, [low, high], sides = 8) {
  const c = r * 1.6;
  box(b, high, x, y + r * 0.35, z, r * 2.7, r * 0.7, r * 2.7);
  b.add(G.cyl(r * 0.86, r, h - c - r * 0.7, sides, { base: true, open: true }), low, { at: [x, y + r * 0.7, z], to: high });
  b.add(G.cyl(r * 1.45, r * 0.9, c * 0.72, sides, { base: true, open: true }), low, { at: [x, y + h - c, z], to: high });
  box(b, high, x, y + h - c * 0.14, z, r * 3, c * 0.28, r * 3);
}

// A flat pilaster.
export function pilaster(b, x, y, z, w, h, tone, to = tone) {
  slabOn(b, tone, x, y, z, w, h, 0.03, to);
  box(b, to, x, y + h - 0.016, z + 0.006, w + 0.022, 0.032, 0.045);
  box(b, to, x, y + 0.016, z + 0.006, w + 0.018, 0.032, 0.042);
}

/** A moulded cornice round a block w by d, its top at y. */
export function cornice(b, x, y, z, w, d, [low, high], size = 0.05) {
  box(b, low, x, y - size * 1.25, z, w + size * 0.5, size * 0.5, d + size * 0.5);
  box(b, high, x, y - size * 0.72, z, w + size * 1.2, size * 0.56, d + size * 1.2);
  box(b, high, x, y - size * 0.22, z, w + size * 2, size * 0.44, d + size * 2);
}

/** A robed statue `s` tall; `arm` raises an arm to one side. */
export function statue(b, x, y, z, s, [low, high], arm = 0) {
  b.add(G.lathe([[0.17, 0], [0.13, 0.28], [0.1, 0.5], [0.15, 0.7], [0.12, 0.79], [0.03, 0.83]].map(([r, v]) => [r * s, v * s]), 6), low, { at: [x, y, z], to: high, scale: [1, 1, 0.8] });
  b.add(G.sphere(0.085 * s, 6, 4), high, { at: [x, y + 0.91 * s, z] });
  for (const e of [-1, 1]) {
    const up = arm === e;
    b.add(G.cyl(0.035 * s, 0.045 * s, 0.34 * s, 4, { open: true }), low, { at: [x + e * (up ? 0.21 : 0.15) * s, y + (up ? 0.85 : 0.55) * s, z + 0.05 * s], rot: [up ? 0 : -0.3, 0, up ? -e * 0.6 : e * 0.25], to: high });
  }
}

// A small urn, for parapets.
export function urn(b, x, y, z, s, tone) {
  b.add(G.lathe([[0.26, 0], [0.12, 0.2], [0.34, 0.58], [0.1, 0.8], [0, 1]].map(([r, v]) => [r * s, v * s]), 5), tone[0], { at: [x, y, z], to: tone[1] });
}

export function cross(b, x, y, z, s, tone = '#e8c060') {
  b.add(G.ico(s * 0.16, 1), tone, { at: [x, y + s * 0.12, z] });
  slabOn(b, tone, x, y + s * 0.2, z, s * 0.09, s * 0.8, s * 0.06);
  box(b, tone, x, y + s * 0.72, z, s * 0.46, s * 0.09, s * 0.06);
}

// Half a ring standing on y: arch mouldings, facing +z.
export function archivolt(b, x, y, z, r, t, tone, to = tone, n = 18, sides = 4) {
  b.add(G.torus(r, t, sides, n, Math.PI), tone, { at: [x, y, z], to });
}

/** A wall panel facing +z with an arched opening cut out of it. */
export function archWall(w, h, open, spring, depth) {
  const r = open / 2,
    pts = [[-w / 2, 0], [-r, 0], [-r, spring]];
  for (let i = 1; i < 14; i++) pts.push([-r * Math.cos((i / 14) * Math.PI), spring + r * Math.sin((i / 14) * Math.PI)]);
  pts.push([r, spring], [r, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]);
  return G.extrude(pts, depth);
}
