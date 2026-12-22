/**
 * Ground floors where London trades: shopfronts with lit windows full of goods,
 * awnings and fascias in the player's language, the pub with its hanging sign,
 * baskets and lanterns, and the Underground station in ox-blood tiles. Shops and
 * pubs are passed to house() of ./terraces.js. Generic trades only, no real
 * names. Uses kit.js, ./forms.js, ./classic.js and ./signs.js.
 */
import { G } from '../../kit.js';
import { mix } from '../shared/shapes.js';
import { C, coat, face, pane, post, roundHead, slab, softBox, strut } from './forms.js';
import { PORTLAND as S, cornice } from './classic.js';
import { shopPaint, stamp } from './signs.js';

const AWNING = { books: '#2f6a52', tea: '#2f4a86', florist: '#7c4384', bakery: '#c9992f', tailor: '#7a2a30', fish: '#a8323a' };

// What lies in the window, on two shelves.
function goods(b, name, x, y, z, w, rand) {
  const row = (n, fn) => {
    for (let i = 0; i < n; i++) fn(x + ((i + 0.5) / n - 0.5) * w, i);
  };
  if (name === 'books') for (const v of [0, 0.11]) row(12, (u, i) => pane(b, ['#a8322e', '#2f5488', '#d8a83c', '#3d7a58', '#efe6d2'][(i * 3 + v * 100) % 5 | 0], u, y + v + 0.036, z, w * 0.06, 0.06 + rand() * 0.024));
  else if (name === 'bakery') for (const v of [0, 0.11]) row(6, (u) => b.add(G.sphere(0.024, 5, 3), '#b8742c', { at: [u, y + v + 0.02, z], scale: [1.4, 0.85, 0.8], to: '#eebc6c', mat: 'fine' }));
  else if (name === 'florist') for (const v of [0, 0.1]) row(7, (u, i) => {
    pane(b, '#8a949a', u, y + v + 0.0175, z, 0.03, 0.035);
    for (const e of [-0.012, 0.012]) b.add(G.ico(0.019, 0), ['#e2485a', '#f4c84c', '#f4f0ea', '#c868b0', '#f08a3c'][(i + (e > 0)) % 5], { at: [u + e, y + v + 0.052, z], mat: 'fine' });
  });
  else if (name === 'tea') row(5, (u, i) => {
    b.add(G.sphere(0.026, 7, 5), ['#f4f0e6', '#7fa8c8', '#d88a94'][i % 3], { at: [u, y + 0.026, z], mat: 'fine' });
    slab(b, '#d8b068', u, y + 0.115, z, 0.05, 0.035, 0.02, '#f0d8a4', 'fine');
  });
  else if (name === 'tailor') row(3, (u, i) => {
    b.add(G.lathe([[0.034, 0], [0.026, 0.07], [0.036, 0.13], [0.012, 0.155]], 7), ['#2c3448', '#5a5048', '#3c4a42'][i], { at: [u, y, z], scale: [1, 1, 0.6], mat: 'fine' });
    pane(b, '#f4f0e8', u, y + 0.11, z + 0.024, 0.014, 0.05);
  });
  else {
    row(6, (u, i) => b.add(G.sphere(0.022, 6, 4), i % 2 ? '#a8bcc8' : '#d8a088', { at: [u, y + 0.014, z], scale: [1.5, 0.5, 0.7], mat: 'fine' }));
    row(4, (u) => slab(b, '#f0e4c4', u, y + 0.1, z, 0.045, 0.05, 0.02, '#fff6dc', 'fine'));
  }
}

/** A shopfront for house(): `name` is a key of SHOPS. */
export const shopfront = (name, awning = true) => (b, x, y, z, w, rand) => {
  const paint = shopPaint(name),
    light = mix(paint, '#ffffff', 0.2),
    h = 0.4,
    ww = w - 0.34;
  slab(b, paint, x, y, z - 0.01, w - 0.02, 0.55, 0.06, light);
  // the window, lit from inside, with thin mullions
  const u = x - 0.1;
  pane(b, '#f2a94e', u, y + 0.25, z + 0.022, ww, 0.26, '#ffe6a6', 'glow');
  goods(b, name, u, y + 0.13, z + 0.03, ww * 0.92, rand);
  pane(b, '#c89a5c', u, y + 0.235, z + 0.026, ww, 0.008);
  for (let i = 0; i <= 3; i++) slab(b, light, u + (i / 3 - 0.5) * ww, y + 0.11, z + 0.03, 0.016, 0.28, 0.03, undefined, 'fine');
  slab(b, light, u, y + 0.1, z + 0.035, ww + 0.04, 0.02, 0.05);
  for (let i = 0; i < 3; i++) pane(b, light, u + ((i + 0.5) / 3 - 0.5) * ww, y + 0.055, z + 0.024, ww * 0.26, 0.055, paint);
  // the door
  const v = x + w / 2 - 0.155;
  pane(b, light, v, y + 0.2, z + 0.022, 0.18, 0.37, paint);
  pane(b, '#ffc870', v, y + 0.25, z + 0.025, 0.13, 0.22, '#ffedba', 'glow');
  pane(b, '#f6f0e0', v, y + 0.27, z + 0.028, 0.05, 0.03);
  b.add(G.ico(0.009, 0), C.gold, { at: [v - 0.07, y + 0.17, z + 0.03], mat: 'fine' });
  for (const e of [-1, 1]) {
    slab(b, light, x + e * (w / 2 - 0.035), y, z + 0.02, 0.045, 0.53, 0.05, paint);
    slab(b, light, x + e * (w / 2 - 0.035), y + 0.42, z + 0.035, 0.06, 0.13, 0.06);
  }
  slab(b, paint, x, y + h + 0.015, z + 0.03, w - 0.12, 0.105, 0.05, light);
  stamp(b, name, x, y + h + 0.068, z + 0.0565, Math.min(w - 0.15, 0.78), 0.09);
  slab(b, light, x, y + 0.525, z + 0.04, w - 0.02, 0.025, 0.09);
  if (awning) {
    const c = AWNING[name] || '#8a2a30',
      n = 8;
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? '#f2ece0' : c,
        a = u + ((i + 0.5) / n - 0.5) * (ww + 0.06);
      b.add(G.box((ww + 0.06) / n, 0.01, 0.23), s, { at: [a, y + 0.365, z + 0.13], rot: [0.42, 0, 0] });
      b.add(face([[-0.5, 0], [0.5, 0], [0.5, -0.6], [0, -1], [-0.5, -0.6]].map(([p, q]) => [(p * (ww + 0.06)) / n, q * 0.034])), s, { at: [a, y + 0.32, z + 0.236], mat: 'fine' });
    }
  }
  if (name === 'florist')
    for (let i = 0; i < 4; i++) {
      post(b, '#7f8a90', u + (i - 1.5) * 0.12, y, z + 0.15, 0.032, 0.07, { top: 0.04, n: 8, to: '#c4ccd0' });
      for (let k = 0; k < 5; k++) b.add(G.ico(0.021, 0), k ? ['#e2485a', '#f4c84c', '#f4f0ea', '#c868b0'][(i + k) % 4] : '#5f9040', { at: [u + (i - 1.5) * 0.12 + Math.sin(k * 1.26) * 0.026, y + 0.09 + (k % 2) * 0.016, z + 0.15 + Math.cos(k * 1.26) * 0.022], mat: 'fine' });
    }
};

function basket(b, x, y, z, rand) {
  pane(b, C.iron, x, y + 0.05, z, 0.006, 0.1);
  b.add(G.sphere(0.052, 8, 5), '#4a6b34', { at: [x, y - 0.02, z], to: '#86ac4c' });
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      r = 0.05 + rand() * 0.012;
    b.add(G.ico(0.017, 0), ['#e2485a', '#f0a8bc', '#f4f0ea', '#a868c0'][i % 4], { at: [x + Math.sin(a) * r, y - 0.035 + (i % 4) * 0.02, z + Math.abs(Math.cos(a)) * r], mat: 'fine' });
  }
}

/** The pub, for house(): dark green joinery, etched glass and brass lamps. */
export const pub = (side = 1) => (b, x, y, z, w, rand) => {
  const lo = '#12331f',
    hi = '#2f5c3e';
  slab(b, lo, x, y, z - 0.005, w, 0.56, 0.07, hi);
  slab(b, '#2b2320', x, y, z + 0.01, w + 0.01, 0.1, 0.07, '#54443a');
  const n = 3,
    dx = w / n;
  for (let i = 0; i < n; i++) {
    const u = x + (i - 1) * dx;
    if (i === 1) {
      pane(b, hi, u, y + 0.21, z + 0.032, dx * 0.7, 0.4, lo);
      for (const e of [-1, 1]) pane(b, '#ffc264', u + e * dx * 0.165, y + 0.26, z + 0.035, dx * 0.24, 0.2, '#ffecb4', 'glow');
      pane(b, C.gold, u, y + 0.13, z + 0.036, dx * 0.6, 0.012);
      continue;
    }
    b.add(roundHead(dx * 0.76, 0.3, 5), hi, { at: [u, y + 0.1, z + 0.032], mat: 'fine' });
    b.add(roundHead(dx * 0.64, 0.265, 5), '#f0a046', { at: [u, y + 0.115, z + 0.035], to: '#ffe8a8', mat: 'glow' });
    pane(b, '#fff4d4', u, y + 0.16, z + 0.037, dx * 0.6, 0.07, '#ffe0a0', 'glow');
    pane(b, hi, u, y + 0.24, z + 0.039, 0.012, 0.26);
    pane(b, hi, u, y + 0.2, z + 0.039, dx * 0.64, 0.011);
  }
  for (let i = 0; i <= n; i++) {
    const u = x + (i - 1.5) * dx * 0.985;
    slab(b, hi, u, y, z + 0.035, 0.05, 0.42, 0.05, lo);
    slab(b, C.gold, u, y + 0.39, z + 0.04, 0.062, 0.022, 0.06, undefined, 'metal');
  }
  slab(b, lo, x, y + 0.42, z + 0.035, w, 0.12, 0.07, hi);
  stamp(b, side > 0 ? 'crown' : 'ales', x, y + 0.48, z + 0.0725, Math.min(0.86, w - 0.1), 0.1);
  slab(b, C.gold, x, y + 0.54, z + 0.05, w + 0.02, 0.014, 0.1, undefined, 'metal');
  for (const e of [-1, 1]) {
    basket(b, x + e * dx, y + 0.42, z + 0.14, rand);
    // a brass lantern on a bracket
    strut(b, [x + e * dx * 0.5, y + 0.6, z], [x + e * dx * 0.5, y + 0.62, z + 0.12], 0.007, C.gold, { mat: 'fine' });
    slab(b, '#ffd382', x + e * dx * 0.5, y + 0.5, z + 0.13, 0.05, 0.075, 0.05, '#fff2c4', 'glow');
    b.add(G.cone(0.044, 0.04, 4, { base: true }), C.iron, { at: [x + e * dx * 0.5, y + 0.575, z + 0.13], rot: [0, Math.PI / 4, 0] });
  }
  // the painted sign swings out over the pavement, turned to be read
  const s = x + side * (w / 2 - 0.04);
  strut(b, [s, y + 1.0, z], [s, y + 1.0, z + 0.32], 0.01, C.iron, { mat: 'fine' });
  b.sub({ at: [s, y + 0.82, z + 0.2], rot: [0, -side * 0.55, 0] }, (p) => {
    slab(p, '#3a2a1c', 0, -0.165, 0, 0.27, 0.33, 0.03);
    stamp(p, 'crownSign', 0, 0, 0.0165, 0.235, 0.29);
  });
  // two tables and stools under the window
  for (const e of [-1, 1]) {
    post(b, C.iron, x + e * dx, y, z + 0.28, 0.012, 0.16, { n: 5 });
    post(b, '#7a4c2c', x + e * dx, y + 0.16, z + 0.28, 0.075, 0.014, { n: 10, to: '#a87448' });
    for (const u of [-0.1, 0.1]) post(b, '#5a3a24', x + e * dx + u, y, z + 0.3, 0.028, 0.1, { n: 7, to: '#8c6040' });
    b.add(G.cyl(0.014, 0.011, 0.034, 6, { base: true }), '#d89a34', { at: [x + e * dx - 0.02, y + 0.174, z + 0.28], to: '#fff6e0' });
  }
};

/** The Underground station: ox-blood tiles, arches, a map. */
export function station(b, x, z) {
  const w = 1.42,
    H = 1.02,
    d = 0.9,
    lo = '#6b1c1e',
    hi = '#a03a34';
  coat(b, 'brick', G.box(w, H, d, { base: true }), lo, { at: [x, 0, z - d / 2], to: hi });
  slab(b, '#3c1214', x, 0, z - d / 2 + 0.01, w + 0.02, 0.09, d + 0.02, lo);
  const bay = w / 3;
  for (let i = 0; i < 3; i++) {
    const u = x + (i - 1) * bay;
    b.add(roundHead(bay * 0.86, 0.4, 7), '#c4544a', { at: [u, 0.56, z + 0.006], mat: 'fine' });
    b.add(roundHead(bay * 0.74, 0.35, 7), '#f4b058', { at: [u, 0.58, z + 0.01], to: '#ffeab0', mat: 'glow' });
    for (const k of [-0.18, 0, 0.18]) pane(b, '#4a1416', u + k * bay, 0.73, z + 0.014, 0.012, 0.3);
    pane(b, '#4a1416', u, 0.7, z + 0.0145, bay * 0.72, 0.012);
  }
  // the open entrance, stairs going down in lamplight, a lattice gate drawn aside
  pane(b, '#2c1a18', x - bay * 0.5, 0.24, z + 0.008, bay * 1.7, 0.44, '#7a5236');
  pane(b, '#ffcf80', x - bay * 0.5, 0.37, z + 0.011, bay * 1.5, 0.12, '#fff0c4', 'glow');
  for (let i = 0; i < 5; i++) pane(b, i % 2 ? '#8d8478' : '#c4b8a4', x - bay * 0.5, 0.05 + i * 0.036, z + 0.013 + i * 0.0004, bay * (1.5 - i * 0.12), 0.036);
  for (let i = 0; i < 6; i++) for (const e of [-1, 1]) b.add(G.plane(0.008, 0.44), '#23262a', { at: [x - bay * 1.3 + i * 0.03, 0.24, z + 0.017], rot: [0, 0, e * 0.1], mat: 'fine' });
  slab(b, '#c4544a', x - bay * 0.5, 0, z + 0.02, 0.05, 0.46, 0.04, hi);
  // tickets, a map and a poster on the right
  pane(b, '#f0ead8', x + bay, 0.27, z + 0.012, 0.34, 0.3);
  stamp(b, 'map', x + bay - 0.075, 0.27, z + 0.015, 0.15, 0.24);
  stamp(b, 'poster2', x + bay + 0.085, 0.27, z + 0.015, 0.13, 0.22);
  slab(b, '#24408c', x, 0.475, z + 0.03, w, 0.075, 0.06, '#3a5cb0');
  pane(b, '#f4f4f0', x, 0.512, z + 0.062, w - 0.08, 0.012);
  cornice(b, x, H - 0.04, z - d / 2, w, d, 0.06);
  for (const e of [-1, 0, 1]) slab(b, S.mid, x + e * (w / 2 - 0.05), H + 0.02, z - 0.06, 0.09, 0.08, 0.1, S.hi);
  coat(b, 'slate', G.box(w - 0.1, 0.06, d - 0.1, { base: true }), '#6e7882', { at: [x, H + 0.02, z - d / 2], to: '#98a3ad' });
  slab(b, '#8b949b', x + 0.32, H + 0.06, z - 0.5, 0.36, 0.16, 0.3, '#bcc4ca');
  // the wordless sign on its mast
  const m = x - w / 2 - 0.12;
  post(b, '#cfd4d8', m, 0, z + 0.4, 0.016, 1.12, { n: 8, to: '#f4f6f7' });
  b.add(softBox(0.31, 0.31, 0.05, 0.014), '#1d3f94', { at: [m, 1.045, z + 0.4] });
  stamp(b, 'train', m, 1.2, z + 0.4265, 0.29);
}
