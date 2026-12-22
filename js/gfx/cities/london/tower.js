/**
 * The Tower of London in its own frame: ground on y = 0, the outer curtain wall
 * on z = 0, about 4.3 wide. The wall with its drum towers, arrow loops and
 * Traitors' Gate; the grass of the dry moat; the Waterloo Barracks; and on its
 * mound the White Tower, with four turrets under lead cupolas and gilded vanes.
 * Ravens and a Yeoman Warder keep it. Uses kit.js, ./forms.js and
 * ../shared/shapes.js.
 */
import { G } from '../../kit.js';
import { C, coat, face, archPts, pane, post, roundHead, sides, slab } from './forms.js';

const RAG = ['#948f82', '#c2bcac'], // Kentish ragstone
  CAEN = ['#c9c2b0', '#ece6d6'], // pale dressings and the whitened keep
  DARK = '#3a3a38';

const rag = (b, geo, x, y, z, [lo, hi] = RAG) => coat(b, 'stone', geo, lo, { at: [x, y, z], to: hi });

/** Battlements along x on y, `n` merlons from x0 to x1. */
function merlons(b, x0, x1, y, z, n, h = 0.09, [lo, hi] = RAG) {
  const w = x1 - x0;
  slab(b, hi, (x0 + x1) / 2, y - 0.02, z, w + 0.03, 0.025, 0.12);
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) / n) * w;
    slab(b, lo, x, y, z, (w / n) * 0.6, h, 0.085, hi);
    slab(b, CAEN[1], x, y + h, z, (w / n) * 0.66, 0.014, 0.1);
    if (i % 2) pane(b, DARK, x, y + h * 0.45, z + 0.044, 0.01, h * 0.6);
  }
}
const loop = (b, x, y, z, h = 0.11) => {
  pane(b, CAEN[1], x, y, z, 0.045, h + 0.03);
  pane(b, DARK, x, y, z + 0.003, 0.014, h);
  pane(b, DARK, x, y + h * 0.12, z + 0.003, 0.036, 0.013);
};

function drumTower(b, x, z, r, h) {
  rag(b, G.cyl(r, r * 1.08, h, 16, { base: true }), x, 0, z);
  post(b, CAEN[0], x, h - 0.02, z, r * 1.06, 0.04, { n: 16, to: CAEN[1] });
  for (let i = -3; i <= 3; i++) {
    const a = (i / 6) * Math.PI * 0.98;
    b.add(G.box(r * 0.34, 0.1, 0.05, { base: true }), RAG[0], { at: [x + Math.sin(a) * r, h + 0.02, z + Math.cos(a) * r], rot: [0, a, 0], to: RAG[1] });
  }
  for (const a of [-0.7, 0, 0.7]) b.sub({ at: [x + Math.sin(a) * r * 1.03, 0, z + Math.cos(a) * r * 1.03], rot: [0, a, 0] }, (p) => loop(p, 0, h * (a ? 0.62 : 0.4), 0.004));
}

export function whiteTower(b) {
  const w = 1.5,
    H = 1.72,
    d = 1.3;
  rag(b, G.box(w, H, d, { base: true }), 0, 0, 0, CAEN);
  slab(b, RAG[0], 0, 0, 0, w + 0.1, 0.12, d + 0.1, CAEN[0]);
  sides(b, 0, 0, w, d, [0, 3], (p, len) => {
    // flat Norman buttresses and round-headed windows
    for (let i = 0; i <= 4; i++) slab(p, CAEN[0], (i / 4 - 0.5) * (len - 0.24), 0, 0.012, 0.075, H, 0.036, CAEN[1]);
    for (let i = 0; i < 4; i++) {
      const x = ((i + 0.5) / 4 - 0.5) * (len - 0.24);
      for (const [y, ww, h, k] of [[0.3, 0.05, 0.12, 0], [0.68, 0.11, 0.24, 1], [1.2, 0.12, 0.27, 2]]) {
        p.add(roundHead(ww + 0.05, h + 0.035, 5), CAEN[1], { at: [x, y - 0.006, 0.005], mat: 'fine' });
        const lit = (i + k * 2) % 4 === 1 && k;
        p.add(roundHead(ww, h, 5), lit ? '#f4ac52' : '#39404a', { at: [x, y, 0.01], to: lit ? '#ffe6a8' : '#7f8b96', mat: lit ? 'glow' : 'fine' });
        if (k) pane(p, CAEN[1], x, y + h * 0.42, 0.014, 0.01, h * 0.84);
      }
    }
    slab(p, CAEN[1], 0, 0.56, 0.008, len, 0.022, 0.026);
    slab(p, CAEN[1], 0, 1.08, 0.008, len, 0.022, 0.026);
  });
  merlons(b, -w / 2 + 0.16, w / 2 - 0.16, H, d / 2 - 0.05, 7, 0.1, CAEN);
  b.sub({ at: [-w / 2 + 0.05, 0, 0], rot: [0, -Math.PI / 2, 0] }, (p) => merlons(p, -d / 2 + 0.16, d / 2 - 0.16, H, 0, 6, 0.1, CAEN));
  slab(b, '#8d979f', 0, H, 0, w - 0.16, 0.06, d - 0.16, '#a9b3ba');
  // the turrets; the north-east one is round, as it was Flamsteed's observatory
  for (const [u, v] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const [x, z] = [u * (w / 2 - 0.1), v * (d / 2 - 0.1)],
      drum = u > 0 && v < 0;
    if (drum) rag(b, G.cyl(0.17, 0.17, H + 0.46, 14, { base: true }), x, 0, z, CAEN);
    else rag(b, G.box(0.3, H + 0.46, 0.3, { base: true }), x, 0, z, CAEN);
    if (!drum) {
      b.add(roundHead(0.07, 0.16, 4), '#39404a', { at: [x, H + 0.16, z + 0.154], to: '#7f8b96', mat: 'fine' });
      merlons(b, x - 0.15, x + 0.15, H + 0.46, z + 0.12, 3, 0.07, CAEN);
      if (v > 0) for (const y of [0.42, 0.9, 1.36]) loop(b, x, y, z + 0.153, 0.12);
    }
    // an ogee cupola of lead with a crown and a gilded vane
    b.add(G.lathe([[0.15, 0], [0.155, 0.06], [0.13, 0.15], [0.07, 0.22], [0.025, 0.29], [0.012, 0.38]], 12), '#76838f', { at: [x, H + 0.5, z], to: '#bcc7cf' });
    b.add(G.torus(0.028, 0.008, 4, 9), C.gold, { at: [x, H + 0.87, z], rot: [Math.PI / 2, 0, 0], mat: 'metal' });
    post(b, C.gold, x, H + 0.86, z, 0.006, 0.24, { n: 4, mat: 'metal' });
    b.add(face([[0, 0], [0.11, 0.03], [0.08, 0.055], [0.11, 0.08], [0, 0.07]]), C.gold, { at: [x, H + 0.98, z], mat: 'metal' });
  }
}

/** The outer wall and what lies between it and the keep. */
export function fortress(b, w = 4.3) {
  const h = 0.56,
    half = w / 2;
  rag(b, G.box(w, h, 0.22, { base: true }), 0, 0, -0.12);
  slab(b, RAG[0], 0, 0, -0.08, w, 0.08, 0.2, RAG[1]);
  merlons(b, -half, half, h, -0.06, 26);
  for (let i = 0; i < 15; i++) if (Math.abs(i - 5) > 1) loop(b, (i - 7) * 0.28, 0.32, -0.006);
  for (const [x, r, k] of [[-half + 0.08, 0.27, 0.86], [-0.02, 0.23, 0.76], [half - 0.1, 0.27, 0.86]]) drumTower(b, x, -0.12, r, k);
  // Traitors' Gate, a wide water arch under St Thomas's Tower
  b.sub({ at: [-0.95, 0, 0] }, (p) => {
    rag(p, G.box(0.86, 0.74, 0.34, { base: true }), 0, 0, -0.12);
    merlons(p, -0.43, 0.43, 0.74, 0.0, 6);
    p.add(face(archPts(0.6, 0.38, 5).map(([x, y]) => [x, y * 0.94])), CAEN[1], { at: [0, 0.03, 0.054], mat: 'fine' });
    p.add(face(archPts(0.52, 0.33, 5)), '#1d2327', { at: [0, 0.03, 0.058], to: '#31383c', mat: 'fine' });
    pane(p, '#41606a', 0, 0.07, 0.062, 0.52, 0.09, '#6f929a');
    for (let i = 0; i < 9; i++) pane(p, '#6b4d34', (i - 4) * 0.055, 0.2, 0.063, 0.012, 0.22);
    for (const y of [0.14, 0.22, 0.29]) pane(p, '#6b4d34', 0, y, 0.064, 0.46, 0.012);
    for (const x of [-0.25, 0, 0.25]) {
      p.add(face(archPts(0.075, 0.17, 3)), CAEN[1], { at: [x, 0.49, 0.054], mat: 'fine' });
      p.add(face(archPts(0.045, 0.14, 3)), x ? '#39404a' : '#ffbe62', { at: [x, 0.5, 0.058], to: x ? '#808c98' : '#ffe8ac', mat: x ? 'fine' : 'glow' });
    }
  });
  // the Waterloo Barracks, where the jewels are kept
  rag(b, G.box(1.9, 0.86, 0.5, { base: true }), 1.05, 0.3, -2.9);
  merlons(b, 0.1, 2.0, 1.16, -2.68, 14);
  for (let i = 0; i < 9; i++) for (const y of [0.55, 0.88]) b.add(face(archPts(0.075, 0.17, 2)), (i + y * 10) % 3 < 1 ? '#ffc268' : '#414a55', { at: [0.25 + i * 0.2, y, -2.645], to: (i + y * 10) % 3 < 1 ? '#ffe8b0' : '#8a96a2', mat: 'fine' });
  for (const x of [0.9, 1.2]) {
    rag(b, G.cyl(0.08, 0.08, 1.1, 8, { base: true }), x, 0.3, -2.62);
    b.add(G.cone(0.095, 0.16, 8, { base: true }), '#76838f', { at: [x, 1.4, -2.62] });
  }
}

export function raven(b, x, y, z, turn = 0) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0] }, (p) => {
    p.add(G.sphere(0.03, 6, 5), '#17191f', { scale: [1.7, 0.9, 0.9], at: [0, 0.035, 0] });
    p.add(G.ico(0.018, 1), '#1d2028', { at: [0.05, 0.062, 0] });
    p.add(G.cone(0.007, 0.03, 4), '#2a2c30', { at: [0.076, 0.06, 0], rot: [0, 0, -Math.PI / 2], mat: 'fine' });
    p.add(G.box(0.045, 0.008, 0.026), '#17191f', { at: [-0.06, 0.03, 0], rot: [0, 0, 0.25] });
  });
}

/** A Yeoman Warder in his dark blue undress uniform, as tall as the people round him. */
export function yeoman(b, x, y, z) {
  b.sub({ at: [x, y, z], scale: 0.74 }, (p) => {
    for (const e of [-1, 1]) slab(p, '#1c2030', e * 0.03, 0, 0, 0.042, 0.16, 0.05);
    p.add(G.lathe([[0.085, 0.13], [0.072, 0.22], [0.06, 0.28], [0.07, 0.38], [0.05, 0.42], [0.02, 0.44]], 10), '#1f2a4a', { scale: [1, 1, 0.75], to: '#33406a' });
    pane(p, '#d8323a', 0, 0.35, 0.05, 0.07, 0.055, undefined, 'fine');
    p.add(G.torus(0.063, 0.007, 4, 12), '#d8323a', { at: [0, 0.28, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 0.8, 1] });
    for (const e of [-1, 1]) p.add(G.cyl(0.018, 0.02, 0.18, 5), '#27335a', { at: [e * 0.085, 0.32, 0.01], rot: [0, 0, e * 0.2] });
    p.add(G.sphere(0.04, 8, 6), '#eec3a0', { at: [0, 0.49, 0] });
    pane(p, '#e8e4dc', 0, 0.468, 0.041, 0.04, 0.026);
    post(p, '#1f2a4a', 0, 0.51, 0, 0.066, 0.008, { n: 12 });
    post(p, '#1f2a4a', 0, 0.515, 0, 0.042, 0.055, { n: 10 });
    p.add(G.torus(0.043, 0.006, 4, 10), '#d8323a', { at: [0, 0.526, 0], rot: [Math.PI / 2, 0, 0] });
  });
}
