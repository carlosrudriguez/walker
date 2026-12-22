/**
 * The west front of Westminster Abbey in its own frame: base on y = 0, front on
 * z = 0. Hawksmoor's two towers with belfry louvres, pinnacles and the clock,
 * and between them the gable, the Great West Window glowing from inside, the
 * deep porch and the row of martyrs in their niches. The church behind it is
 * ./nave.js. Uses kit.js, ./forms.js, ./gothic.js and ./signs.js.
 */
import { G } from '../../kit.js';
import { C, archPts, face, frustum, lancet, pane, sides, slab } from './forms.js';
import { PEARL as S, bosses, buttress, course, parapet, pinnacle, stone, tracery } from './gothic.js';
import { stamp } from './signs.js';

const TW = 0.64, // a tower
  X = 0.66; // its centre

// Pointed doorway of receding orders; the innermost is lit or wooden.
function porch(p, x, y, z, w, h, glow) {
  slab(p, S.mid, x, y, z + 0.03, w * 1.3, h * 1.16, 0.07, S.hi);
  p.add(face([[-w * 0.72, 0], [w * 0.72, 0], [0, h * 0.42]]), S.hi, { at: [x, y + h * 1.12, z + 0.05] });
  for (const [k, c] of [[1.12, S.lo], [1.0, S.hi], [0.88, S.line], [0.76, S.hi], [0.66, S.shade]]) p.add(face(archPts(w * k, h * (0.2 + 0.8 * k), 4)), c, { at: [x, y, z + 0.067 + (1.12 - k) * 0.02], mat: 'fine' });
  p.add(face(archPts(w * 0.5, h * 0.62, 3)), glow ? '#ffd07c' : '#6a4630', { at: [x, y, z + 0.08], to: glow ? '#c77f36' : '#3a261c', mat: glow ? 'glow' : 'fine' });
  pane(p, S.hi, x, y + h * 0.25, z + 0.083, 0.012, h * 0.5);
  bosses(p, S, x, y + h * 1.06, z + 0.068, w * 1.2, 7, 0.022);
}

// One face of a tower, 3.3 tall: four storeys that open towards the top.
function towerFace(p, w, front, side) {
  const o = { lights: 2, pick: side + 1 };
  tracery(p, S, 0, 0.74, 0.004, 0.24, 0.52, { ...o, lit: front && side > 0 });
  tracery(p, S, 0, 1.4, 0.004, 0.24, 0.5, { ...o, lit: front && side < 0 });
  // round window or clock in a square frame
  slab(p, S.hi, 0, 2.02, 0.012, 0.36, 0.36, 0.03, S.hi);
  if (front && side < 0) stamp(p, 'abbey', 0, 2.2, 0.031, 0.3, 0.3, { round: true });
  else {
    p.add(G.cyl(0.13, 0.13, 0.012, 16), '#39434f', { at: [0, 2.2, 0.026], rot: [Math.PI / 2, 0, 0], mat: 'fine' });
    p.add(G.torus(0.13, 0.016, 5, 18), S.mid, { at: [0, 2.2, 0.034], mat: 'fine' });
    for (let i = 0; i < 4; i++) p.add(G.plane(0.26, 0.012), S.hi, { at: [0, 2.2, 0.036], rot: [0, 0, (i * Math.PI) / 4], mat: 'fine' });
  }
  // the belfry: a tall opening full of louvres
  p.add(lancet(0.33, 0.68), S.hi, { at: [0, 2.5, 0.006], mat: 'fine' });
  p.add(lancet(0.27, 0.63), '#20252d', { at: [0, 2.52, 0.012], to: '#39424e', mat: 'fine' });
  for (let i = 0; i < 9; i++) pane(p, '#8d9197', 0, 2.56 + i * 0.05, 0.016, 0.25 - (i > 6 ? (i - 6) * 0.07 : 0), 0.02, '#62676f');
  pane(p, S.hi, 0, 2.8, 0.02, 0.022, 0.56);
  for (const e of [-1, 1]) p.add(lancet(0.09, 0.36, 2), S.line, { at: [e * 0.235, 2.6, 0.006], to: S.lo, mat: 'fine' });
}

function tower(b, side) {
  const H = 3.3;
  slab(b, S.lo, 0, 0, 0, TW + 0.2, 0.1, TW + 0.2);
  stone(b, S, 0, 0, 0, TW, H, TW);
  sides(b, 0, 0, TW, TW, side < 0 ? [0, 3] : [0], (p, w) => towerFace(p, w, true, side));
  for (const y of [0.66, 1.32, 1.96, 2.44, H - 0.02]) course(b, S, 0, y, 0, TW, TW, 0.034);
  for (const e of [-1, 1]) {
    buttress(b, S, e * (TW / 2 - 0.02), 0, TW / 2 + 0.03, 0.12, 2.42, 0.13);
    b.sub({ at: [-TW / 2, 0, 0], rot: [0, -Math.PI / 2, 0] }, (p) => buttress(p, S, e * (TW / 2 - 0.02), 0, 0.03, 0.12, 2.42, 0.13));
  }
  for (const u of [-1, 1])
    for (const v of [-1, 1]) {
      if (v > 0 || u < 0) slab(b, S.mid, u * (TW / 2 - 0.02), 2.42, v * (TW / 2 - 0.02), 0.13, H - 2.4, 0.13, S.hi);
      pinnacle(b, S, u * (TW / 2 - 0.02), H - 0.02, v * (TW / 2 - 0.02), 0.52, { shaft: 0.62 });
    }
  parapet(b, S, -TW / 2 + 0.06, TW / 2 - 0.06, H + 0.01, TW / 2 - 0.02, 0.16, 5);
  b.sub({ at: [-TW / 2 + 0.02, 0, 0], rot: [0, -Math.PI / 2, 0] }, (p) => parapet(p, S, -TW / 2 + 0.06, TW / 2 - 0.06, H + 0.01, 0, 0.16, 5));
  b.add(frustum(0.02, TW - 0.1, 0.14), '#8f979d', { at: [0, H + 0.02, 0], to: '#b9c0c4', mat: 'flat' });
  porch(b, 0, 0.02, TW / 2, 0.24, 0.42, false);
}

export function westFront(b) {
  for (const e of [-1, 1]) b.sub({ at: [e * X, 0, -TW / 2] }, (p) => tower(p, e));
  const w = 0.74,
    z = -0.14;
  stone(b, S, 0, 0, z - 0.1, w, 2.3, 0.2);
  // the Great West Window, seven lights wide, lit from the nave
  b.add(lancet(0.62, 1.2, 5), S.hi, { at: [0, 0.98, z + 0.004], mat: 'fine' });
  b.add(lancet(0.54, 1.12, 5), '#e88a34', { at: [0, 1.01, z + 0.01], to: '#ffe39a', mat: 'glow' });
  const spring = 0.6;
  for (let i = 1; i < 7; i++) pane(b, S.mid, (i / 7 - 0.5) * 0.54, 1.01 + spring * 0.5 + (i % 2 ? 0 : 0.08), z + 0.016, i === 3 || i === 4 ? 0.02 : 0.011, spring + (i % 2 ? 0 : 0.16));
  for (const [y, k] of [[1.2, 1], [1.4, 1], [1.6, 1], [1.76, 0.94]]) pane(b, S.mid, 0, y, z + 0.0165, 0.54 * k, 0.014);
  // small stained panes: saints in red, blue and green
  const stain = ['#b8362e', '#2f5da8', '#3f8a58', '#8c3f7c', '#d8a030'];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) pane(b, stain[(i * 3 + j * 2) % 5], ((i + 0.5) / 7 - 0.5) * 0.54, 1.1 + j * 0.2, z + 0.0135, 0.036, 0.11, '#ffd890', 'fine');
  for (const [x, y, r] of [[-0.13, 1.82, 0.07], [0.13, 1.82, 0.07], [0, 1.97, 0.075]]) b.add(G.torus(r, 0.01, 4, 12), S.mid, { at: [x, y, z + 0.016], mat: 'fine' });
  course(b, S, 0, 0.92, z - 0.05, w, 0.14, 0.035);
  course(b, S, 0, 2.28, z - 0.05, w, 0.14, 0.035);
  // the gable with its own small window
  b.add(G.prism(w, 0.6, 0.16), S.mid, { at: [0, 2.3, z - 0.1], to: S.hi });
  tracery(b, S, 0, 2.36, z - 0.016, 0.16, 0.28, { lights: 2 });
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) b.add(G.ico(0.024, 0), S.hi, { at: [e * w * 0.5 * (1 - i / 4.4), 2.34 + (i / 4.4) * 0.6, z - 0.03], mat: 'fine' });
  slab(b, S.hi, 0, 2.88, z - 0.1, 0.028, 0.2, 0.03);
  slab(b, S.hi, 0, 2.99, z - 0.1, 0.11, 0.028, 0.03);
  // the twentieth-century martyrs above the door
  pane(b, S.line, 0, 0.8, z + 0.02, w - 0.08, 0.17, S.lo);
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * 0.066;
    slab(b, S.hi, x, 0.73, z + 0.035, 0.03, 0.11, 0.03, S.hi, 'fine');
    b.add(G.ico(0.017, 0), S.hi, { at: [x, 0.855, z + 0.038], mat: 'fine' });
  }
  porch(b, 0, 0.02, z + 0.02, 0.36, 0.54, true);
  for (let i = 0; i < 3; i++) slab(b, i % 2 ? '#a9a69f' : '#bdbab2', 0, 0, 0.1 - i * 0.06, 0.8 - i * 0.08, 0.03 + i * 0.03, 0.2);
  for (const e of [-1, 1]) slab(b, C.iron, e * 0.2, 0.02, 0.2, 0.012, 0.22, 0.012);
}
