/**
 * The church behind the west front of Westminster Abbey, in the same frame: the
 * nave runs away towards -z with aisle, clerestory, flying buttresses and lead
 * roofs. The north transept looks out to -x with its rose window, the low
 * lantern sits over the crossing, and Henry VII's Lady Chapel closes the far
 * end with its domed turrets. Uses kit.js, ./forms.js and ./gothic.js.
 */
import { G } from '../../kit.js';
import { C, archPts, coat, disc, face, frustum, ring, slab, strut } from './forms.js';
import { PEARL as S, buttress, course, parapet, pinnacle, stone, tracery, turret } from './gothic.js';

const LEAD = '#8b98a5',
  LEAD_HI = '#bfc9d1';

const gable = (b, x, y, z, span, h, len, turn = 0) => {
  b.add(G.prism(span, h, len), LEAD, { at: [x, y, z], rot: [0, turn, 0], to: LEAD_HI });
  const n = Math.round(len / 0.11),
    a = Math.atan2(h, span / 2);
  // rolls in the lead
  for (let i = 1; i < n; i++)
    for (const e of [-1, 1]) {
      const u = (i / n - 0.5) * len,
        off = (e * span) / 4,
        s = Math.sin(turn),
        c = Math.cos(turn);
      b.sub({ at: [x + off * c + u * s, y + h / 2, z - off * s + u * c], rot: [0, turn, 0] }, (p) => p.add(G.box(Math.hypot(h, span / 2), 0.012, 0.014), LEAD_HI, { rot: [0, 0, -e * a], mat: 'fine' }));
    }
};

// The north side of the nave from z0 back to z1, seen in its own frame.
function northSide(b, z0, z1, n) {
  const len = z0 - z1,
    dx = len / n;
  // aisle and clerestory
  stone(b, S, -0.42, 0, (z0 + z1) / 2, 1.0, 1.12, len);
  stone(b, S, -0.08, 0, (z0 + z1) / 2, 0.86, 2.2, len);
  b.add(face([[0, 0], [0.42, 0], [0.42, 0.2]]), LEAD, { at: [-0.92, 1.12, z0 + 0.002] });
  coat(b, 'slate', G.box(0.46, 0.03, len), LEAD, { at: [-0.71, 1.24, (z0 + z1) / 2], rot: [0, 0, 0.42], to: LEAD_HI });
  b.sub({ at: [-0.92, 0, (z0 + z1) / 2], rot: [0, -Math.PI / 2, 0] }, (p) => {
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * dx;
      tracery(p, S, x, 0.24, 0.004, dx * 0.56, 0.66, { lights: 2, lit: i % 3 === 1, pick: i });
      tracery(p, S, x, 1.42, -0.406, dx * 0.56, 0.62, { lights: 2, lit: i % 3 === 0, pick: i + 1 });
    }
    for (let i = 0; i <= n; i++) {
      const x = (i - n / 2) * dx;
      buttress(p, S, x, 0, 0.06, 0.1, 1.3, 0.16);
      pinnacle(p, S, x, 1.3, 0.06, 0.44, { shaft: 0.6 });
      // two flyers leap over the aisle
      strut(p, [x, 1.36, 0.04], [x, 1.9, -0.41], 0.026, S.hi, { seg: 4 });
      strut(p, [x, 1.14, 0.04], [x, 1.6, -0.41], 0.02, S.mid, { seg: 4 });
      pinnacle(p, S, x, 2.18, -0.42, 0.26, { shaft: 0.5 });
    }
    parapet(p, S, -len / 2, len / 2, 1.12, 0.0, 0.12, n * 3);
    parapet(p, S, -len / 2, len / 2, 2.2, -0.42, 0.12, n * 3);
  });
  gable(b, -0.08, 2.24, (z0 + z1) / 2, 0.86, 0.5, len);
}

// The front of the north transept: porches, a gallery and the great rose.
function transept(p) {
  const w = 0.92,
    H = 2.24;
  stone(p, S, 0, 0, -0.5, w, H, 1.0);
  gable(p, 0, H, -0.5, w, 0.56, 1.0);
  p.add(G.prism(w, 0.6, 0.1), S.mid, { at: [0, H, 0], to: S.hi });
  // the rose
  const y = 1.72,
    r = 0.33;
  p.add(disc(r + 0.05, 22), S.hi, { at: [0, y, 0.012], mat: 'fine' });
  p.add(disc(r, 22), '#ec9a40', { at: [0, y, 0.018], to: '#ffe39c', mat: 'glow' });
  const stain = ['#2f5da8', '#b8362e', '#5a4aa0', '#3f8a58'];
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * Math.PI * 2;
    p.add(disc(0.034, 7), stain[i % 4], { at: [Math.sin(a) * r * 0.8, y + Math.cos(a) * r * 0.8, 0.021], mat: 'fine' });
    p.add(G.plane(0.012, r * 0.72), S.hi, { at: [Math.sin((i / 8) * Math.PI) * r * 0.62, y + Math.cos((i / 8) * Math.PI) * r * 0.62, 0.023], rot: [0, 0, (-i / 8) * Math.PI], mat: 'fine' });
  }
  p.add(ring(r * 0.3, 0.016, 14), S.hi, { at: [0, y, 0.024], mat: 'fine' });
  p.add(ring(r * 0.62, 0.012, 18), S.hi, { at: [0, y, 0.024], mat: 'fine' });
  p.add(disc(0.055, 10), '#b8362e', { at: [0, y, 0.0245], mat: 'fine' });
  // a gallery of lancets, then three doors under gables
  for (let i = 0; i < 6; i++) tracery(p, S, (i - 2.5) * 0.125, 0.94, 0.012, 0.075, 0.34, { lights: 1, lit: i % 3 === 1, rose: false, transom: false, hood: false, pick: i });
  course(p, S, 0, 0.86, -0.04, w, 0.1, 0.03);
  course(p, S, 0, 1.32, -0.04, w, 0.1, 0.03);
  for (const [x, s] of [[-0.29, 0.72], [0, 1], [0.29, 0.72]]) {
    p.add(face([[-0.17 * s, 0], [0.17 * s, 0], [0.17 * s, 0.46 * s], [0, 0.8 * s], [-0.17 * s, 0.46 * s]]), S.hi, { at: [x, 0, 0.05] });
    for (const [k, c] of [[0.26, S.line], [0.22, S.mid], [0.17, S.shade]]) p.add(face(archPts(k * s, (0.34 + k * 0.6) * s, 3)), c, { at: [x, 0, 0.06 + (0.26 - k) * 0.05], mat: 'fine' });
  }
  for (const e of [-1, 1]) p.sub({ at: [e * (w / 2), 0, 0] }, (q) => turret(q, S, 0, 0, 0, 0.085, H + 0.12, { bands: 5, cap: 4.4, gold: false }));
  slab(p, S.hi, 0, H + 0.6, 0, 0.022, 0.17, 0.02);
  slab(p, S.hi, 0, H + 0.69, 0, 0.09, 0.022, 0.02);
}

export function nave(b) {
  northSide(b, -0.6, -2.2, 4);
  northSide(b, -3.1, -3.9, 2);
  b.sub({ at: [-1.16, 0, -2.66], rot: [0, -Math.PI / 2, 0] }, transept);
  // the lantern over the crossing
  stone(b, S, -0.08, 2.2, -2.66, 0.84, 0.62, 0.84);
  for (const [x, z, turn] of [[-0.08, -2.24, 0], [-0.5, -2.66, -Math.PI / 2]])
    b.sub({ at: [x, 0, z], rot: [0, turn, 0] }, (p) => {
      for (const u of [-0.22, 0.02, 0.26]) tracery(p, S, u, 2.42, 0.004, 0.13, 0.32, { lights: 2, rose: false, transom: false, lit: u > 0.2 });
      parapet(p, S, -0.42, 0.42, 2.82, 0, 0.11, 7);
    });
  b.add(frustum(0.02, 0.84, 0.36), LEAD, { at: [-0.08, 2.84, -2.66], to: LEAD_HI, mat: 'flat' });
  b.add(G.ico(0.035, 1), C.gold, { at: [-0.08, 3.22, -2.66], mat: 'metal' });
  // Henry VII's Lady Chapel: a thicket of domed turrets
  stone(b, S, -0.1, 0, -4.4, 1.2, 1.5, 1.0);
  for (let i = 0; i < 5; i++) b.sub({ at: [-0.72, 0, -3.95 - i * 0.2] }, (p) => turret(p, S, 0, 0, 0, 0.07, 1.62, { bands: 5, cap: 2.6, gold: false, ogee: true }));
}
