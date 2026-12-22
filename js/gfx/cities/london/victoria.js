/**
 * The Palace of Westminster's two other towers, each with its base on y = 0:
 * the Victoria Tower, square and massive, with the royal entrance arch, two
 * storeys of tall traceried windows, octagonal corner turrets and the iron
 * flagstaff under its crown; and the Central Tower, the octagonal lantern and
 * spire over the lobby. The Union Jack itself moves, so ./skyline.js flies it.
 * Uses kit.js, ./forms.js and ./gothic.js.
 */
import { G } from '../../kit.js';
import { C, disc, face, archPts, lancet, pane, post, roundHead, sides, slab, strut } from './forms.js';
import { HONEY as S, bosses, course, parapet, pinnacle, stone, tracery, turret } from './gothic.js';

export const MAST = 6.02; // where the flag flies

function towerFace(p, w, H) {
  const bays = 3,
    dx = (w - 0.26) / bays;
  // slender buttresses between the bays
  for (const i of [1, 2]) slab(p, S.mid, (i - bays / 2) * dx, 1.32, 0.018, 0.05, H - 1.32, 0.05, S.hi);
  for (let i = 0; i < bays; i++) {
    const x = (i - 1) * dx;
    tracery(p, S, x, 1.42, 0.004, dx * 0.62, 0.3, { lights: 2, rose: false, pick: i });
    tracery(p, S, x, 1.92, 0.004, dx * 0.68, 0.98, { lights: 2, lit: i === 1, pick: i + 1 });
    tracery(p, S, x, 3.04, 0.004, dx * 0.68, 0.72, { lights: 2, lit: i !== 1, pick: i });
  }
  // rows of carved kings in niches between the storeys
  for (const [y, n] of [[1.78, 9], [2.94, 9]]) {
    pane(p, S.lo, 0, y + 0.045, 0.006, w - 0.24, 0.09, S.mid);
    for (let i = 0; i < n; i++) slab(p, i % 2 ? S.hi : S.mid, ((i + 0.5) / n - 0.5) * (w - 0.28), y + 0.005, 0.018, 0.034, 0.075, 0.03, S.hi, 'fine');
  }
}

/** The Victoria Tower, 1.2 wide and about 4.7 tall without its flagstaff. */
export function victoriaTower(b) {
  const w = 1.12,
    H = 3.86;
  slab(b, S.lo, 0, 0, 0, w + 0.3, 0.1, w + 0.3);
  stone(b, S, 0, 0.1, 0, w, H - 0.1, w);
  sides(b, 0, 0, w, w, [0, 3], (p) => towerFace(p, w, H));
  // the Sovereign's Entrance: a deep arch of receding orders with an iron gate
  b.sub({ at: [0, 0.1, w / 2] }, (p) => {
    slab(p, S.mid, 0, 0, 0.03, 0.86, 1.18, 0.08, S.hi);
    for (const [s, z, c, to] of [[1, 0.074, S.lo, S.mid], [0.9, 0.078, S.hi, S.hi], [0.82, 0.082, S.line, S.lo], [0.74, 0.086, '#2a2320', '#120f10']])
      p.add(face(archPts(0.74 * s, 1.02 * s + 0.02, 5)), c, { at: [0, 0, z], to, mat: 'fine' });
    p.add(face(archPts(0.5, 0.62, 4)), '#f0ad55', { at: [0, 0.03, 0.088], to: '#5a3a22', mat: 'fine' });
    for (let i = 0; i < 9; i++) pane(p, '#15171b', (i - 4) * 0.055, 0.25, 0.091, 0.011, 0.5);
    for (const y of [0.12, 0.32, 0.5]) pane(p, '#15171b', 0, y, 0.092, 0.5, 0.012);
    for (const e of [-1, 1]) {
      p.add(disc(0.05, 10), S.line, { at: [e * 0.33, 0.98, 0.075], mat: 'fine' });
      slab(p, S.hi, e * 0.335, 0.24, 0.085, 0.05, 0.17, 0.04, S.hi);
      p.add(G.sphere(0.024, 6, 5), S.hi, { at: [e * 0.335, 0.43, 0.09] });
    }
    bosses(p, S, 0, 1.12, 0.073, 0.8, 11, 0.026);
  });
  for (const y of [1.3, 1.74, 2.92, H - 0.06]) course(b, S, 0, y, 0, w, w, 0.045);
  parapet(b, S, -w / 2 + 0.1, w / 2 - 0.1, H, w / 2 - 0.03, 0.2, 7);
  b.sub({ at: [-w / 2, 0, 0], rot: [0, -Math.PI / 2, 0] }, (p) => parapet(p, S, -w / 2 + 0.1, w / 2 - 0.1, H, -0.03, 0.2, 7));
  slab(b, C.slate, 0, H, 0, w - 0.1, 0.05, w - 0.1);
  for (const u of [-1, 1])
    for (const v of [-1, 1]) b.sub({ at: [u * (w / 2 - 0.01), 0.1, v * (w / 2 - 0.01)] }, (p) => turret(p, S, 0, 0, 0, 0.125, H + 0.2, { bands: 8, cap: 3.5, ogee: true }));
  // iron pyramid, the stays, and the crowned staff
  b.add(G.cone(0.42, 0.34, 4, { base: true }), '#3b4652', { at: [0, H + 0.05, 0], rot: [0, Math.PI / 4, 0], to: '#76828f', mat: 'flat' });
  for (const u of [-1, 1]) for (const v of [-1, 1]) strut(b, [u * 0.3, H + 0.1, v * 0.3], [0, H + 0.95, 0], 0.012, '#8d98a2', { mat: 'metal' });
  post(b, '#dfe3e6', 0, H + 0.3, 0, 0.024, MAST - H - 0.3, { top: 0.014, mat: 'metal' });
  b.add(G.sphere(0.04, 8, 6), C.gold, { at: [0, MAST + 0.02, 0], mat: 'metal' });
}

/** The Central Tower: an open octagon with flying ribs, and a stone spire. */
export function centralTower(b) {
  const eight = (fn) => {
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      fn(Math.sin(a), Math.cos(a), i);
    }
  };
  const drum = (r, y, h, top = r, c = S.mid) => b.add(G.cyl(top, r, h, 8, { base: true }), c, { at: [0, y, 0], rot: [0, Math.PI / 8, 0], to: S.hi, mat: 'flat' });
  drum(0.42, 0, 1.0);
  for (let i = -1; i <= 1; i++)
    b.sub({ rot: [0, (i * Math.PI) / 4, 0] }, (p) => {
      p.add(lancet(0.19, 0.74, 3), S.hi, { at: [0, 0.16, 0.392], mat: 'fine' });
      p.add(lancet(0.15, 0.69, 3), i ? '#33404f' : '#f3b25a', { at: [0, 0.17, 0.396], to: i ? '#7d90a4' : '#ffe6a8', mat: i ? 'fine' : 'glow' });
      pane(p, S.hi, 0, 0.42, 0.4, 0.014, 0.5);
      pane(p, S.hi, 0, 0.48, 0.4, 0.15, 0.014);
    });
  drum(0.47, 1.0, 0.05, 0.47, S.hi);
  eight((x, z) => {
    if (z > -0.5) pinnacle(b, S, x * 0.44, 0.92, z * 0.44, 0.36, { shaft: 0.7 });
    if (z > -0.5) strut(b, [x * 0.42, 1.1, z * 0.42], [x * 0.24, 1.34, z * 0.24], 0.016, S.hi, { mat: 'fine' });
  });
  drum(0.27, 1.05, 0.52, 0.25);
  for (let i = -1; i <= 1; i++)
    b.sub({ rot: [0, (i * Math.PI) / 4, 0] }, (p) => {
      p.add(lancet(0.12, 0.4, 3), '#39434f', { at: [0, 1.12, 0.254], to: '#8496a8', mat: 'fine' });
      pane(p, S.hi, 0, 1.26, 0.257, 0.012, 0.28);
    });
  drum(0.29, 1.57, 0.045, 0.29, S.hi);
  eight((x, z) => z > -0.5 && pinnacle(b, S, x * 0.26, 1.56, z * 0.26, 0.22, { shaft: 0.5 }));
  b.add(G.cone(0.215, 1.02, 8, { base: true }), S.mid, { at: [0, 1.61, 0], rot: [0, Math.PI / 8, 0], to: S.hi, mat: 'flat' });
  for (const k of [0.22, 0.44, 0.66]) {
    drum(0.215 * (1 - k) + 0.018, 1.61 + 1.02 * k, 0.03, 0.215 * (1 - k) + 0.014, S.hi);
    if (k < 0.6) b.add(roundHead(0.05, 0.1, 3), '#2c3540', { at: [0, 1.61 + 1.02 * (k - 0.12), 0.215 * (1.06 - k)], mat: 'fine' });
  }
  b.add(G.sphere(0.035, 8, 6), C.gold, { at: [0, 2.65, 0], mat: 'metal' });
  post(b, C.gold, 0, 2.65, 0, 0.009, 0.16, { n: 5, mat: 'metal' });
}
