/**
 * The carved wooden balconies of old Tbilisi, seven kinds of them: long open
 * galleries on brackets, arcaded ones, glazed ones with coloured lights, bays,
 * corner towers, and small iron ones at single windows. Each is hung on the front
 * of a house whose wall stands at z = 0. Railings and lace come from carving.js.
 * Uses kit.js and the hipped roof of ../shared/roofs.js.
 */
import { G } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { hipped } from '../shared/roofs.js';
import { clad } from '../shared/skins.js';
import { fretwork } from './carving.js';
import { tuft } from './shapes.js';
import { AMBER } from './night.js';

const H = 0.42; // one storey
// Paint of the woodwork: [shade, light].
export const WOODS = { teal: ['#1f7f86', '#5cd0c8'], blue: ['#2c5cae', '#74a8ee'], white: ['#c4b8c8', '#fff6e8'], brown: ['#7a452a', '#c8864e'], green: ['#2f7048', '#7cc088'], red: ['#8c3030', '#d8705a'], sand: ['#b48a50', '#f2d494'] };
const NAMES = Object.keys(WOODS);
const LIGHTS = ['#ffc45c', '#ffd98a', '#ff9a40', '#ffe6a8', '#ff7a4a', '#8fe0d0', '#ffc45c', '#ffd070'];

function brackets(b, x0, x1, y, deep, tone, n) {
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    b.add(G.extrude([[0, 0], [deep * 0.85, 0], [0, -0.13]], 0.026), tone, { at: [x, y, 0], rot: [0, -Math.PI / 2, 0] });
  }
}

const posts = (b, x0, x1, y, z, h, n, [low, high]) => {
  for (let i = 0; i <= n; i++) b.add(G.box(0.028, h, 0.028, { base: true }), low, { at: [x0 + ((x1 - x0) * i) / n, y, z], to: high });
};

function deck(b, x0, x1, y, deep, [low, high]) {
  clad(b, 'plaster', G.box(x1 - x0 + 0.05, 0.035, deep), low, { at: [(x0 + x1) / 2, y, deep / 2], to: high });
  b.add(G.box(x1 - x0 + 0.07, 0.022, 0.03), high, { at: [(x0 + x1) / 2, y + 0.012, deep + 0.004] });
}

function canopy(b, x0, x1, y, deep, roof) {
  const w = x1 - x0 + 0.12;
  clad(b, 'tile', G.box(w, 0.025, deep + 0.09), roof[0], { at: [(x0 + x1) / 2, y + 0.035, (deep + 0.06) / 2], rot: [0.2, 0, 0], to: roof[1] });
}

export function balcony(b, night, { w, y, kind, wood = null, roofed = true, far = false }, rand) {
  const name = wood ?? NAMES[Math.floor(rand() * NAMES.length)],
    tone = WOODS[name],
    [low, high] = tone,
    rail = ['turned', 'fret', 'iron'][Math.floor(rand() * 3)],
    roof = ['#94423a', '#d2705a'];
  const inside = (x0, x1, deep) => {
    // the lamp under the ceiling
    night.lamp((x0 + x1) / 2, y + H * 0.8, deep * 0.6, 0.85, 1.2, AMBER);
    night.halo((x0 + x1) / 2, y + H * 0.76, deep + 0.03, 0.5, AMBER, 0.3);
    b.add(G.ico(0.018, 0), '#ffe9b8', { at: [(x0 + x1) / 2, y + H * 0.78, deep * 0.6], mat: 'glow' });
  };
  const railing = (x0, x1, deep) => {
    fretwork(b, rail, (x0 + x1) / 2, y + 0.02, deep, x1 - x0, 0.15, low, { to: high });
    b.add(G.box(x1 - x0 + 0.04, 0.018, 0.034), high, { at: [(x0 + x1) / 2, y + 0.172, deep] });
  };

  if (kind === 'iron') {
    // one small balcony at each of two or three windows
    const n = Math.max(2, Math.round(w / 0.55));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * w,
        r = Math.min(0.17, (w / n) * 0.42);
      b.add(G.box(r * 2 + 0.04, 0.025, 0.16), '#e8dcd4', { at: [x, y, 0.08] });
      brackets(b, x - r * 0.8, x + r * 0.8, y - 0.01, 0.13, '#3a3444', 1);
      fretwork(b, 'iron', x, y + 0.01, 0.16, r * 2, 0.16, '#40384c', { to: '#6a5f7c' });
      b.add(G.box(r * 2 + 0.02, 0.014, 0.02), '#584e68', { at: [x, y + 0.17, 0.16] });
      if (i % 2 === 0) for (let k = 0; k < 4; k++) b.add(tuft(0.03), ['#d84a5c', '#5a9048', '#f08a94', '#4a7e3c'][k], { at: [x - r * 0.6 + k * r * 0.4, y + 0.2, 0.165] });
    }
    return;
  }
  const part = kind === 'bay' ? 0.52 : kind === 'corner' ? 0.44 : 1,
    side = kind === 'corner' ? (rand() < 0.5 ? -1 : 1) : 0,
    half = (w * part) / 2 - 0.03,
    mid = (side * (w - w * part)) / 2,
    [x0, x1] = [mid - half, mid + half],
    deep = kind === 'bay' ? 0.3 : kind === 'corner' ? 0.28 : 0.24,
    n = Math.max(2, Math.round((x1 - x0) / 0.3));
  deck(b, x0, x1, y, deep, tone);
  if (!far) brackets(b, x0, x1, y - 0.015, deep, low, n);

  if (kind === 'glazed' || kind === 'corner') {
    // a closed gallery: many small panes, a few of them coloured
    const m = Math.max(3, Math.round((x1 - x0) / 0.19));
    b.add(G.box(x1 - x0, H - 0.05, deep - 0.02), low, { at: [mid, y + H / 2, (deep - 0.02) / 2], to: high });
    for (let i = 0; i < m; i++) {
      const u = (x1 - x0) / m,
        x = x0 + (i + 0.5) * u;
      b.add(pane(u, 0.24), LIGHTS[Math.floor(rand() * 4)], { at: [x, y + 0.265, deep - 0.008], to: '#fff0b8', mat: 'glow' });
      b.add(pane(u, 0.07), LIGHTS[Math.floor(rand() * 8)], { at: [x, y + 0.352, deep - 0.007], mat: 'glow' });
    }
    fretwork(b, 'panes', mid, y + 0.13, deep, m * 0.1875, 0.27, low, { to: high });
    b.add(G.box(x1 - x0 + 0.02, 0.11, 0.02), low, { at: [mid, y + 0.075, deep - 0.003], to: high });
    for (let i = 0; i < m; i++) b.add(pane(((x1 - x0) / m) * 0.7, 0.07), mix(high, '#ffffff', 0.25), { at: [x0 + ((i + 0.5) * (x1 - x0)) / m, y + 0.078, deep + 0.0085] });
    night.lamp(mid, y + 0.25, deep + 0.45, 0.7, 0.5, AMBER);
  } else {
    posts(b, x0, x1, y, deep - 0.012, H - 0.03, n, tone);
    railing(x0, x1, deep);
    if (kind === 'arcade' || kind === 'bay') fretwork(b, 'arcade', mid, y + H - 0.155, deep - 0.004, n * 0.3, 0.14, low, { to: high });
    else if (!far) fretwork(b, 'lace', mid, y + H - 0.09, deep - 0.004, x1 - x0, 0.07, low, { to: high });
    inside(x0, x1, deep);
    if (!far && kind === 'long' && rand() < 0.45) washing(b, x0 + 0.05, x1 - 0.05, y + 0.31, deep * 0.55, rand);
    else if (!far && rand() < 0.6) pots(b, x0, x1, y + 0.19, deep, rand);
  }
  b.add(G.box(x1 - x0 + 0.05, 0.04, 0.035), high, { at: [mid, y + H - 0.02, deep - 0.008] });
  if (roofed) {
    if (kind === 'corner') {
      clad(b, 'tile', hipped(x1 - x0 + 0.12, deep + 0.3, 0.34, (x1 - x0) / 2 + 0.05), roof[0], { at: [mid, y + H, deep / 2 - 0.02], to: roof[1] });
      b.add(G.cone(0.015, 0.1, 5, { base: true }), '#ffd27a', { at: [mid, y + H + 0.33, deep / 2 - 0.02] });
    } else canopy(b, x0, x1, y + H, deep, roof);
    if (!far) fretwork(b, 'lace', mid, y + H - 0.055, deep + 0.05, x1 - x0 + 0.1, 0.075, mix(low, high, 0.6), { to: mix(high, '#ffffff', 0.3) });
  }
}

// Washing on a line.
function washing(b, x0, x1, y, z, rand) {
  b.add(G.box(x1 - x0, 0.005, 0.005), '#e8dcd4', { at: [(x0 + x1) / 2, y, z] });
  for (let x = x0 + 0.06; x < x1 - 0.04; x += 0.08 + rand() * 0.05) b.add(pane(0.05 + rand() * 0.025, 0.08 + rand() * 0.05), ['#f6ede4', '#e8a0a0', '#a8c4e8', '#f2d890', '#ffffff'][Math.floor(rand() * 5)], { at: [x, y - 0.06, z] });
}

// Geraniums on the handrail.
function pots(b, x0, x1, y, z, rand) {
  for (let x = x0 + 0.08; x < x1 - 0.05; x += 0.14 + rand() * 0.14) {
    b.add(G.cyl(0.024, 0.017, 0.035, 4, { open: true }), '#b85c3c', { at: [x, y, z] });
    b.add(tuft(0.032), '#3f7a3c', { at: [x, y + 0.035, z], to: '#7cae58' });
    for (let k = 0; k < 2; k++) b.add(tuft(0.013), rand() < 0.6 ? '#f0485a' : '#ff9ab0', { at: [x + (k - 0.5) * 0.03, y + 0.055, z + 0.02] });
  }
}
