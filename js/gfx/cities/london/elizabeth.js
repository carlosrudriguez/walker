/**
 * Elizabeth Tower, home of Big Ben, in its own frame: base on y = 0, front
 * towards +z. A shaft of tall traceried panels between octagonal buttresses,
 * the four dials in gilded frames, the arcade of the belfry, and the cast-iron
 * roof with its gilded dormers, the Ayrton Light and the crowned spire. The
 * dials are drawn in ./signs.js. Uses kit.js, ./forms.js and ./gothic.js.
 */
import { G } from '../../kit.js';
import { frustum, lancet, pane, post, roundHead, sides, slab, strut } from './forms.js';
import { HONEY as S, bosses, course, pinnacle, stone, tracery } from './gothic.js';
import { stamp } from './signs.js';

const W = 0.82, // the shaft
  CW = 0.98; // the clock stage
const IRON = '#2e3644',
  IRON_HI = '#66717f',
  LEAF = '#f0c95a';

// One face of the shaft: three bays of long panels, seven storeys high.
function shaftFace(p, w, y, h, front) {
  const bays = 3,
    storeys = 7,
    dx = (w - 0.2) / bays,
    dy = h / storeys;
  for (let i = 0; i <= bays; i++) slab(p, S.mid, (i - bays / 2) * dx, y, 0.012, 0.032, h, 0.034, S.hi);
  if (!front) return;
  for (let j = 0; j < storeys; j++) {
    for (let i = 0; i < bays; i++) {
      const x = (i - 1) * dx,
        glass = i === 1 && j % 2 === 0;
      tracery(p, S, x, y + j * dy + 0.05, 0.002, dx * 0.66, dy * 0.74, { lights: 2, blind: true, transom: false, rose: false, hood: false });
      // a slit of a window lights the stairs
      if (glass) p.add(lancet(0.05, dy * 0.46), j === 2 || j === 4 ? '#ffb552' : '#38424f', { at: [x, y + j * dy + 0.08, 0.022], to: j === 2 || j === 4 ? '#ffe9ae' : '#8494a4', mat: j === 2 || j === 4 ? 'glow' : 'fine' });
    }
    slab(p, S.hi, 0, y + (j + 1) * dy - 0.018, 0.012, w - 0.14, 0.022, 0.03);
  }
}

// One dial in its gilded frame, with a carved band above and below.
function clockFace(p, w, y, h) {
  slab(p, LEAF, 0, y + 0.035, 0.01, 0.8, 0.8, 0.03, '#ffe08a', 'metal');
  stamp(p, 'clock', 0, y + 0.435, 0.03, 0.76);
  for (const v of [0.0, h - 0.045]) {
    slab(p, S.hi, 0, y + v, 0.012, w - 0.1, 0.034, 0.03);
    bosses(p, S, 0, y + v + 0.017, 0.031, w - 0.16, 11, 0.018);
  }
  // the gilded Latin line under the dial, too small to read
  for (let i = 0; i < 16; i++) if (i % 5 !== 3) pane(p, LEAF, (i - 7.5) * 0.043, y + 0.02, 0.034, 0.026, 0.012);
}

// Seven open arches with gilded shafts before dark louvres.
function belfry(p, w, y, h) {
  pane(p, '#181c26', 0, y + h / 2, 0.003, w - 0.1, h * 0.92, '#2c3442');
  const n = 7,
    dx = (w - 0.12) / n;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * dx;
    p.add(roundHead(dx * 0.72, h * 0.8, 4), i % 2 ? '#e79a3c' : '#c97f30', { at: [x, y + h * 0.06, 0.006], to: '#5a4226', mat: 'fine' });
    for (let k = 1; k < 4; k++) pane(p, '#20242c', x, y + h * 0.17 * k, 0.01, dx * 0.7, 0.012);
  }
  for (let i = 0; i <= n; i++) post(p, LEAF, (i - n / 2) * dx, y, 0.02, 0.012, h * 0.92, { n: 5, mat: 'metal' });
}

export function elizabethTower(b) {
  slab(b, S.lo, 0, 0, 0, 1.12, 0.09, 1.12);
  slab(b, S.lo, 0, 0.09, 0, 1.02, 0.15, 1.02, S.mid);
  const y0 = 0.24,
    h = 2.78;
  stone(b, S, 0, y0, 0, W, h, W);
  sides(b, 0, 0, W, W, [0, 3], (p, w) => shaftFace(p, w, y0, h, true));
  // stepped octagonal buttresses at the corners
  for (const u of [-1, 1])
    for (const v of [-1, 1]) {
      const [x, z] = [u * (W / 2 - 0.015), v * (W / 2 - 0.015)];
      post(b, S.mid, x, 0.09, z, 0.09, h + 0.2, { top: 0.075, to: S.hi, mat: 'flat' });
      if (v > 0) for (let j = 1; j < 7; j++) post(b, S.hi, x, y0 + (j * h) / 7 - 0.02, z, 0.092, 0.024, { mat: 'flat' });
    }
  course(b, S, 0, y0 + h * 0.43, 0, W + 0.06, W + 0.06, 0.03);
  // the corbel table that carries the clock stage
  let y = y0 + h;
  b.add(frustum(CW, W, 0.12), S.lo, { at: [0, y, 0], to: S.mid });
  bosses(b, S, 0, y + 0.07, CW / 2 - 0.02, CW - 0.1, 9, 0.03);
  y += 0.12;
  const ch = 0.9;
  stone(b, S, 0, y, 0, CW, ch, CW);
  sides(b, 0, 0, CW, CW, [0, 3], (p, w) => clockFace(p, w, y + 0.01, ch));
  for (const u of [-1, 1])
    for (const v of [-1, 1]) {
      const [x, z] = [u * (CW / 2), v * (CW / 2)];
      post(b, S.mid, x, y - 0.05, z, 0.062, ch + 0.12, { to: S.hi, mat: 'flat' });
      if (v > 0 || u < 0) pinnacle(b, S, x, y + ch + 0.06, z, 0.3, { shaft: 0.5, gold: true });
    }
  y += ch;
  course(b, S, 0, y, 0, CW, CW, 0.05);
  y += 0.05;
  const bw = 0.88,
    bh = 0.36;
  slab(b, S.lo, 0, y, 0, bw, bh, bw, S.mid);
  sides(b, 0, 0, bw, bw, [0, 3], (p, w) => belfry(p, w, y + 0.01, bh));
  y += bh;
  course(b, S, 0, y, 0, bw, bw, 0.045);
  y += 0.045;
  roof(b, y);
}

// Cast iron picked out in gold leaf: a steep skirt with two rows of dormers,
// the lantern that burns while Parliament sits, and the crowned spire.
function roof(b, y) {
  const low = 0.9,
    top = 0.5,
    h = 0.44;
  b.add(frustum(top, low, h), IRON, { at: [0, y, 0], to: IRON_HI, mat: 'flat' });
  slab(b, LEAF, 0, y, 0, low + 0.02, 0.026, low + 0.02, undefined, 'metal');
  for (let i = 0; i < 13; i++) b.add(G.cone(0.018, 0.055, 4, { base: true }), LEAF, { at: [(i - 6) * 0.07, y + 0.026, low / 2], mat: 'fine' });
  const edge = (k) => low / 2 + ((top - low) / 2) * k;
  for (const u of [-1, 1]) for (const v of [-1, 1]) strut(b, [u * edge(0), y, v * edge(0)], [u * edge(1), y + h, v * edge(1)], 0.014, LEAF, { mat: 'metal', seg: 5 });
  const lean = Math.atan2((low - top) / 2, h);
  sides(b, 0, 0, 0, 0, [0, 3], (p) => {
    // iron tiles, then the dormers
    for (let j = 1; j < 6; j++) p.add(G.plane(2 * edge(j / 6), 0.008), '#8593a3', { at: [0, y + (h * j) / 6, edge(j / 6) + 0.004], rot: [-lean, 0, 0], mat: 'fine' });
    for (const [k, n, s] of [[0.12, 5, 0.105], [0.55, 3, 0.09]])
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.145,
          z = edge(k) + 0.012,
          v = y + h * k;
        slab(p, LEAF, x, v, z - 0.04, s * 0.8, s, 0.1, '#ffe08a', 'metal');
        p.add(roundHead(s * 0.46, s * 0.78, 4), '#ffb84a', { at: [x, v + 0.008, z + 0.012], to: '#ffeeb4', mat: 'glow' });
        p.add(G.prism(s, s * 0.6, 0.12), IRON_HI, { at: [x, v + s, z - 0.04] });
        p.add(G.ico(0.012, 0), LEAF, { at: [x, v + s * 1.65, z + 0.02], mat: 'fine' });
      }
  });
  y += h;
  slab(b, LEAF, 0, y, 0, 0.58, 0.035, 0.58, undefined, 'metal');
  y += 0.035;
  // the Ayrton Light behind its arcade
  const lh = 0.25;
  slab(b, IRON, 0, y, 0, 0.42, lh, 0.42);
  sides(b, 0, 0, 0.42, 0.42, [0, 3], (p) => {
    for (let i = 0; i < 4; i++) p.add(roundHead(0.076, lh * 0.82, 4), '#ffcf70', { at: [(i - 1.5) * 0.098, y + 0.02, 0.006], to: '#fff6d2', mat: 'glow' });
    for (let i = 0; i <= 4; i++) slab(p, LEAF, (i - 2) * 0.098, y, 0.012, 0.018, lh, 0.024, undefined, 'metal');
  });
  y += lh;
  slab(b, LEAF, 0, y, 0, 0.52, 0.032, 0.52, undefined, 'metal');
  for (const u of [-1, 1]) for (const v of [-1, 1]) b.add(G.cone(0.02, 0.13, 5, { base: true }), LEAF, { at: [u * 0.24, y + 0.03, v * 0.24], mat: 'metal' });
  y += 0.032;
  const sh = 0.62;
  b.add(frustum(0.03, 0.46, sh), IRON, { at: [0, y, 0], to: IRON_HI, mat: 'flat' });
  for (const u of [-1, 1]) for (const v of [-1, 1]) strut(b, [u * 0.23, y, v * 0.23], [u * 0.015, y + sh, v * 0.015], 0.01, LEAF, { mat: 'metal', seg: 4 });
  for (const k of [0.16, 0.34, 0.52, 0.7]) {
    const r = 0.23 * (1 - k) + 0.004;
    pane(b, '#8593a3', 0, y + sh * k, r + 0.006, r * 1.9, 0.01);
    if (k < 0.5) b.add(G.cone(0.035, 0.08, 3, { base: true }), LEAF, { at: [0, y + sh * k + 0.01, r + 0.004], mat: 'fine' });
  }
  y += sh;
  // orb, crown and cross
  post(b, LEAF, 0, y - 0.05, 0, 0.018, 0.2, { top: 0.01, n: 6, mat: 'metal' });
  b.add(G.sphere(0.042, 10, 7), LEAF, { at: [0, y + 0.03, 0], mat: 'metal' });
  b.add(G.torus(0.045, 0.009, 4, 10), LEAF, { at: [0, y + 0.09, 0], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
  slab(b, LEAF, 0, y + 0.14, 0, 0.075, 0.014, 0.014, undefined, 'metal');
}
