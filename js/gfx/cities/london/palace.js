/**
 * The long front of the Palace of Westminster in its own frame: base on y = 0,
 * front on z = 0, centred on x = 0. Bays of tall traceried windows between
 * buttresses with crocketed pinnacles, bands of carved shields, a raised centre
 * and two end pavilions with steep iron roofs, dormers, cresting, chimneys and
 * the small ventilating spirelets. Uses kit.js, ./forms.js and ./gothic.js.
 */
import { G, mulberry } from '../../kit.js';
import { C, coat, face, frustum, archPts, pane, post, slab } from './forms.js';
import { HONEY as S, bosses, buttress, course, parapet, pinnacle, stone, tracery, turret } from './gothic.js';

const IRON = '#444b53',
  IRON_HI = '#838a90';

// A steep iron roof between two gables, with cresting and lit dormers.
function roof(b, x0, x1, y, z, d, h, dormers) {
  const w = x1 - x0,
    m = (x0 + x1) / 2;
  coat(b, 'slate', G.prism(d, h, w), IRON_HI, { at: [m, y, z], rot: [0, Math.PI / 2, 0], to: '#a3a8ab' });
  const n = Math.round(w / 0.075);
  slab(b, IRON, m, y + h - 0.012, z, w, 0.03, 0.03);
  for (let i = 0; i < n; i++) b.add(G.cone(0.014, 0.055, 3, { base: true }), i % 3 ? IRON : C.gold, { at: [x0 + ((i + 0.5) / n) * w, y + h + 0.012, z], mat: 'fine' });
  for (let i = 0; i < dormers; i++) {
    const x = x0 + ((i + 0.5) / dormers) * w,
      v = y + h * 0.2,
      f = z + (d / 2) * 0.8 + 0.02;
    slab(b, S.mid, x, v, f - 0.05, 0.1, 0.12, 0.14, S.hi);
    b.add(face(archPts(0.055, 0.1, 2)), '#ffb95a', { at: [x, v + 0.01, f + 0.022], to: '#ffe9ae', mat: 'glow' });
    b.add(G.prism(0.13, 0.1, 0.16), IRON, { at: [x, v + 0.12, f - 0.05], to: IRON_HI });
    b.add(G.ico(0.013, 0), C.gold, { at: [x, v + 0.225, f + 0.02], mat: 'fine' });
  }
}

// One stretch of front with `n` bays from x0 to x1, its face on z.
function bays(b, x0, x1, z, h, n, rand, base = 0) {
  const w = x1 - x0,
    dx = w / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * dx,
      ww = dx * 0.56;
    tracery(b, S, x, base + 0.1, z + 0.004, ww, h * 0.2, { lights: 2, lit: rand() < 0.3, rose: false, transom: false, pick: i });
    tracery(b, S, x, base + h * 0.36, z + 0.004, ww, h * 0.33, { lights: 3, lit: rand() < 0.46, pick: i + 1, rose: false });
    tracery(b, S, x, base + h * 0.79, z + 0.004, ww, h * 0.16, { lights: 2, lit: rand() < 0.3, rose: false, transom: false, hood: false, pick: i });
    // a band of royal arms in little frames
    pane(b, S.lo, x, base + h * 0.745, z + 0.005, ww, h * 0.052, S.mid);
    for (const u of [-0.3, 0, 0.3]) pane(b, u ? S.hi : '#c9a24c', x + u * ww, base + h * 0.745, z + 0.009, ww * 0.18, h * 0.036);
  }
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * dx;
    buttress(b, S, x, base, z + 0.03, 0.062, h * 0.98, 0.085);
    slab(b, S.hi, x, base + h * 0.4, z + 0.08, 0.036, h * 0.13, 0.025, S.hi, 'fine'); // a saint in his niche
    pinnacle(b, S, x, base + h * 0.98, z + 0.03, 0.34, { shaft: 0.6 });
  }
}

/** A slim ventilating spirelet standing on a ridge at y. */
function spirelet(b, x, y, z, s) {
  b.add(frustum(0.13 * s, 0.17 * s, 0.24 * s), S.mid, { at: [x, y, z], to: S.hi });
  for (const u of [-0.032, 0.032]) b.add(face(archPts(0.036 * s, 0.17 * s, 2)), '#28303b', { at: [x + u * s, y + 0.045 * s, z + 0.082 * s], mat: 'fine' });
  slab(b, S.hi, x, y + 0.24 * s, z, 0.18 * s, 0.025 * s, 0.18 * s);
  b.add(frustum(0.012, 0.15 * s, 0.5 * s), IRON, { at: [x, y + 0.265 * s, z], to: IRON_HI, mat: 'flat' });
  for (const u of [-1, 1]) b.add(G.cone(0.014 * s, 0.1 * s, 4, { base: true }), C.gold, { at: [x + u * 0.08 * s, y + 0.26 * s, z + 0.08 * s], mat: 'fine' });
  b.add(G.ico(0.022 * s, 1), C.gold, { at: [x, y + 0.78 * s, z], mat: 'metal' });
}

// An end pavilion: a storey taller, corner turrets, a tall truncated roof.
function pavilion(b, x, w, h, rand) {
  const d = 0.62;
  stone(b, S, x, 0, 0.07 - d / 2, w, h, d);
  bays(b, x - w / 2 + 0.07, x + w / 2 - 0.07, 0.07, h * 0.82, 2, rand);
  pane(b, S.lo, x, h * 0.93, 0.075, w - 0.16, 0.1, S.mid);
  bosses(b, S, x, h * 0.93, 0.08, w - 0.18, 6, 0.036);
  course(b, S, x, h, 0.07 - d / 2, w, d, 0.04);
  parapet(b, S, x - w / 2, x + w / 2, h + 0.04, 0.07, 0.11, 6);
  for (const u of [-1, 1]) b.sub({ at: [x + (u * w) / 2, 0, 0.06] }, (p) => turret(p, S, 0, 0, 0, 0.06, h + 0.1, { bands: 5, cap: 3.4 }));
  b.add(frustum(0.22, w * 0.86, 0.52, d / w), IRON, { at: [x, h + 0.05, 0.05 - d / 2], to: IRON_HI, mat: 'flat' });
  slab(b, C.gold, x, h + 0.57, 0.05 - d / 2, 0.25, 0.02, 0.2, undefined, 'metal');
  for (const u of [-0.1, 0, 0.1]) post(b, C.gold, x + u, h + 0.58, 0.1 - d / 2, 0.008, u ? 0.07 : 0.12, { n: 4, mat: 'fine' });
}

export function palaceFront(b, L) {
  const rand = mulberry(515),
    half = L / 2,
    h = 1.36,
    d = 0.9,
    pw = 0.56, // pavilion
    cw = 1.0; // the raised centre
  slab(b, S.lo, 0, 0, -d / 2 + 0.02, L, 0.07, d + 0.14);
  stone(b, S, 0, 0, -d / 2, L - 0.1, h, d);
  for (const e of [-1, 1]) {
    pavilion(b, e * (half - pw / 2), pw, 1.68, rand);
    const a = cw / 2 + 0.04,
      z = half - pw - 0.03;
    const [x0, x1] = e < 0 ? [-z, -a] : [a, z];
    bays(b, x0, x1, 0, h, 4, rand);
    course(b, S, (x0 + x1) / 2, h * 0.3, -0.1, x1 - x0, 0.2, 0.022);
    parapet(b, S, x0, x1, h, -0.02, 0.12, 12);
    roof(b, x0 - 0.05, x1 + 0.05, h + 0.02, -0.45, 0.7, 0.46, 4);
    spirelet(b, (x0 + x1) / 2, h + 0.42, -0.45, 0.92);
    for (const k of [0.22, 0.8]) {
      const x = x0 + (x1 - x0) * k;
      slab(b, S.mid, x, h + 0.2, -0.62, 0.13, 0.42, 0.1, S.hi);
      for (const u of [-0.04, 0, 0.04]) post(b, '#a56b4a', x + u, h + 0.62, -0.62, 0.015, 0.06, { n: 5, mat: 'fine' });
    }
  }
  // the centre: forward and higher, between two square towers
  const H = 1.56;
  stone(b, S, 0, 0, -0.2, cw, H, 0.56);
  bays(b, -cw / 2 + 0.16, cw / 2 - 0.16, 0.08, H, 3, rand);
  course(b, S, 0, H * 0.3, -0.05, cw, 0.28, 0.022);
  parapet(b, S, -cw / 2, cw / 2, H, 0.06, 0.12, 9);
  roof(b, -cw / 2, cw / 2, H + 0.02, -0.3, 0.62, 0.42, 3);
  for (const e of [-1, 1]) {
    const x = e * (cw / 2 - 0.05);
    stone(b, S, x, 0, 0.0, 0.24, H + 0.36, 0.26);
    tracery(b, S, x, H * 0.62, 0.135, 0.1, 0.32, { lights: 2, lit: e < 0, rose: false });
    tracery(b, S, x, H + 0.06, 0.135, 0.1, 0.22, { lights: 2, rose: false, pick: 1 });
    tracery(b, S, x, 0.12, 0.135, 0.1, 0.5, { lights: 2, rose: false, pick: 2 });
    course(b, S, x, H + 0.34, 0.0, 0.24, 0.26, 0.035);
    for (const u of [-1, 1]) pinnacle(b, S, x + u * 0.11, H + 0.34, 0.12, 0.3, { shaft: 0.55, gold: true });
    b.add(frustum(0.03, 0.2, 0.42), IRON, { at: [x, H + 0.375, 0], to: IRON_HI, mat: 'flat' });
    b.add(G.ico(0.022, 1), C.gold, { at: [x, H + 0.81, 0], mat: 'metal' });
  }
  // the members' door
  b.add(face(archPts(0.17, 0.34, 3)), S.hi, { at: [0, 0.03, 0.09], mat: 'fine' });
  b.add(face(archPts(0.12, 0.29, 3)), '#ffc469', { at: [0, 0.03, 0.1], to: '#8a5528', mat: 'glow' });
}
