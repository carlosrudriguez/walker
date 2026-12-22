/**
 * The rooftop signs of Geneva's watchmakers: raised letters on steel frames,
 * each with its emblem. The three houses are inventions, checked not to be real
 * watch brands: Piéton (a walker), Patience & Fils (wait for a gap) and
 * Zébrault (a zebra crossing). Letters are drawn from the strokes in GLYPHS.
 * Uses kit.js geometry. Each sign stands on y = 0, centred on x, facing +z.
 */
import { G } from '../../kit.js';

const STEEL = '#59636c',
  WHITE = '#ffffff';

// Points along an ellipse, from angle a to b in degrees.
function arc(x, y, rx, ry, a, b) {
  const n = Math.max(3, Math.round(Math.abs(b - a) / 24));
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = ((a + ((b - a) * i) / n) * Math.PI) / 180;
    return [x + rx * Math.cos(k), y + ry * Math.sin(k)];
  });
}
const bowl = (x, y, r, w) => [[0.09, y + r], ...arc(x, y, w, r, 90, -90), [0.09, y - r]];
const stem = (x) => [[x, 0], [x, 1]];

// Capitals one unit tall: width, strokes, thin strokes, and the feet that carry
// serifs. Thin strokes only differ in the lettering with serifs.
const GLYPHS = {
  A: { w: 0.78, thick: [[[0.39, 0.98], [0.7, 0]]], thin: [[[0.08, 0], [0.39, 0.98]], [[0.2, 0.32], [0.58, 0.32]]], feet: [0.08, 0.7] },
  B: { w: 0.6, thick: [stem(0.09), bowl(0.27, 0.7, 0.22, 0.2), bowl(0.3, 0.28, 0.2, 0.22)] },
  C: { w: 0.76, thick: [arc(0.42, 0.5, 0.34, 0.42, 48, 312)] },
  E: { w: 0.53, thick: [stem(0.09)], thin: [[[0.09, 0.92], [0.5, 0.92]], [[0.09, 0.5], [0.44, 0.5]], [[0.09, 0.08], [0.52, 0.08]]] },
  F: { w: 0.5, thick: [stem(0.09)], thin: [[[0.09, 0.92], [0.5, 0.92]], [[0.09, 0.5], [0.42, 0.5]]], feet: [0.09] },
  I: { w: 0.18, thick: [stem(0.09)], feet: [0.09], heads: [0.09] },
  L: { w: 0.5, thick: [stem(0.09)], thin: [[[0.09, 0.08], [0.5, 0.08]]], heads: [0.09] },
  N: { w: 0.7, thick: [[[0.09, 0.98], [0.61, 0.02]]], thin: [stem(0.09), stem(0.61)], feet: [0.09], heads: [0.61] },
  O: { w: 0.86, thick: [arc(0.43, 0.5, 0.35, 0.42, 90, 450)] },
  P: { w: 0.57, thick: [stem(0.09), bowl(0.27, 0.69, 0.23, 0.22)], feet: [0.09] },
  R: { w: 0.62, thick: [stem(0.09), bowl(0.27, 0.7, 0.22, 0.21), [[0.3, 0.48], [0.56, 0]]], feet: [0.09, 0.55] },
  S: { w: 0.56, thick: [[...arc(0.28, 0.71, 0.2, 0.21, 25, 250), ...arc(0.28, 0.29, 0.2, 0.21, 70, -155)]] },
  T: { w: 0.62, thick: [stem(0.31)], thin: [[[0, 0.92], [0.62, 0.92]]], feet: [0.31] },
  U: { w: 0.72, thick: [[[0.09, 1], [0.09, 0.36], ...arc(0.36, 0.35, 0.27, 0.27, 180, 360), [0.63, 1]]], heads: [0.09, 0.63] },
  Z: { w: 0.62, thick: [[[0.54, 0.92], [0.08, 0.08]]], thin: [[[0.05, 0.92], [0.58, 0.92]], [[0.04, 0.08], [0.6, 0.08]]] },
  '&': { w: 0.76, thick: [[[0.72, 0.02], [0.26, 0.6], [0.2, 0.75], [0.26, 0.88], [0.37, 0.93], [0.48, 0.87], [0.49, 0.74], [0.4, 0.62], [0.16, 0.43], [0.09, 0.27], [0.15, 0.12], [0.3, 0.07], [0.48, 0.13], [0.61, 0.28], [0.66, 0.46]]] },
};
GLYPHS['É'] = { ...GLYPHS.E, accent: [[0.17, 1.1], [0.42, 1.27]] };

// A flat band of width t along a line, with mitred corners.
function ribbon(points, t, depth) {
  const left = [],
    right = [];
  points.forEach(([x, y], i) => {
    const [px, py] = points[Math.max(0, i - 1)],
      [nx, ny] = points[Math.min(points.length - 1, i + 1)];
    const a = Math.atan2(y - py, x - px),
      b = Math.atan2(ny - y, nx - x);
    const u = i ? a : b,
      v = i < points.length - 1 ? b : a;
    const mid = Math.atan2(Math.sin(u) + Math.sin(v), Math.cos(u) + Math.cos(v)),
      r = t / 2 / Math.max(0.5, Math.cos(mid - u));
    left.push([x - r * Math.sin(mid), y + r * Math.cos(mid)]);
    right.push([x + r * Math.sin(mid), y - r * Math.cos(mid)]);
  });
  return G.extrude([...right, ...left.reverse()], depth);
}

const SPACE = 0.34;
const gap = (serif) => (serif ? 0.24 : 0.16); // serifs need room
const measure = (text, serif) => [...text].reduce((w, ch) => w + (ch === ' ' ? SPACE : GLYPHS[ch].w + gap(serif)), -gap(serif));

// Letters of height h from the line y, centred on x: a lit face on a deeper body.
function lettering(b, text, { x = 0, y, h, face, body, serif = false }) {
  let u = -measure(text, serif) / 2;
  const t = serif ? 0.17 : 0.165;
  b.sub({ at: [x, y, 0], scale: [h, h, 1] }, (p) => {
    const draw = (points, width) => {
      const at = (z) => ({ at: [u, 0, z] });
      p.add(ribbon(points, width, 0.05), body, at(0));
      p.add(ribbon(points, width * 0.86, 0.012), face, { ...at(0.032), mat: 'glow' });
    };
    for (const ch of text) {
      if (ch === ' ') {
        u += SPACE;
        continue;
      }
      const { w, thick, thin = [], feet = [], heads = [], accent } = GLYPHS[ch];
      for (const line of thick) draw(line, t);
      for (const line of thin) draw(line, serif ? 0.095 : t);
      if (accent) draw(accent, 0.11);
      if (serif) for (const [list, v] of [[feet, 0.03], [heads, 0.97]]) for (const f of list) draw([[f - 0.14, v], [f + 0.14, v]], 0.06);
      u += w + gap(serif);
    }
  });
}

// Rails, posts and back stays that hold the letters above the roof.
function frame(b, w, y, h) {
  const bar = (p, q, r = 0.009) => b.add(G.tube([p, q], r, 1, 4), STEEL);
  for (const v of [y + h * 0.2, y + h * 0.8]) bar([-w / 2, v, -0.045], [w / 2, v, -0.045]);
  const n = Math.max(3, Math.round(w / 0.45));
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * w;
    bar([x, 0, -0.045], [x, y + h * 0.95, -0.045], 0.011);
    bar([x, 0, -0.4], [x, y + h * 0.7, -0.05]);
  }
}

// Clock hands at ten past ten, from their centre on z.
function hands(b, x, y, z, r, colour) {
  for (const [turn, l, w] of [[-60, 0.52, 0.1], [60, 0.8, 0.075]]) {
    const a = (turn * Math.PI) / 180;
    b.add(G.box(w * r, l * r, 0.01), colour, { at: [x + (Math.sin(a) * l * r) / 2, y + (Math.cos(a) * l * r) / 2, z], rot: [0, 0, -a], mat: 'glow' });
  }
}
const disc = (b, c, x, y, z, r, d, mat) => b.add(G.cyl(r, r, d, 28), c, { at: [x, y, z], rot: [Math.PI / 2, 0, 0], mat });

// White capitals led by a yellow walking figure.
export function pieton(b, y = 0.42, h = 0.42) {
  const w = measure('PIÉTON') * h,
    mark = 0.62 * h * 1.3;
  const x = -(w + mark + 0.1) / 2;
  frame(b, w + mark + 0.14, y, h);
  lettering(b, 'PIÉTON', { x: x + mark + 0.1 + w / 2, y, h, face: WHITE, body: '#b9c0c8' });
  b.sub({ at: [x + mark / 2, y - h * 0.08, 0], scale: [h * 1.32, h * 1.32, 1] }, (p) => {
    const limb = (points, t) => {
      p.add(ribbon(points, t, 0.05), '#b8860c');
      p.add(ribbon(points, t * 0.86, 0.012), '#ffcb14', { at: [0, 0, 0.032], mat: 'glow' });
    };
    disc(p, '#b8860c', 0.05, 0.9, 0, 0.105, 0.05);
    disc(p, '#ffcb14', 0.05, 0.9, 0.032, 0.093, 0.012, 'glow');
    limb([[0.03, 0.74], [-0.02, 0.4]], 0.17); // body, legs, arms
    limb([[-0.03, 0.42], [0.13, 0.24], [0.17, 0.0]], 0.1);
    limb([[-0.03, 0.42], [-0.08, 0.2], [-0.24, 0.03]], 0.1);
    limb([[0.03, 0.7], [0.17, 0.54], [0.29, 0.52]], 0.075);
    limb([[0.0, 0.7], [-0.17, 0.6], [-0.2, 0.42]], 0.075);
  });
}

// White serif capitals on a dark band, in front of a stone gable that carries a clock.
export function patience(b, y = 0.3, h = 0.262) {
  const text = 'PATIENCE & FILS',
    stone = '#cdbb9e',
    light = '#f5e9d2',
    top = y + h + 0.36;
  b.sub({ at: [0, 0, -0.32] }, (p) => {
    // stepped base, scrolled shoulders and a round head
    p.add(G.box(1.5, y + 0.2, 0.2, { base: true }), stone, { to: light });
    p.add(G.box(1.6, 0.05, 0.26), light, { at: [0, y + 0.2, 0] });
    const side = arc(0.72, y + 0.62, 0.38, 0.4, 270, 180);
    p.add(G.extrude([[-0.72, y + 0.2], [0.72, y + 0.2], ...side, ...side.map(([u, v]) => [-u, v]).reverse()], 0.18), stone, { to: light });
    disc(p, light, 0, top, 0, 0.37, 0.2);
    p.add(G.torus(0.35, 0.035, 6, 28), stone, { at: [0, top, 0.1], });
    p.add(G.box(0.12, 0.13, 0.26), light, { at: [0, top + 0.37, 0] });
    for (const s of [-1, 1]) {
      p.add(G.cyl(0.045, 0.065, 0.16, 8, { base: true }), stone, { at: [s * 0.68, y + 0.22, 0] });
      p.add(G.sphere(0.07, 8, 6), light, { at: [s * 0.68, y + 0.43, 0] });
    }
    disc(p, '#2b313b', 0, top, 0.1, 0.29, 0.03);
    disc(p, '#fffdf4', 0, top, 0.115, 0.27, 0.02, 'glow');
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      p.add(G.box(i % 3 ? 0.014 : 0.024, 0.055, 0.01), '#20252e', { at: [0.215 * Math.sin(a), top + 0.215 * Math.cos(a), 0.13], rot: [0, 0, -a], mat: 'glow' });
    }
    hands(p, 0, top, 0.138, 0.24, '#20252e');
  });
  const w = measure(text, true) * h;
  frame(b, w, y, h);
  b.add(G.box(w + 0.16, h * 1.6, 0.03), '#c9a24a', { at: [0, y + h / 2, -0.045] });
  b.add(G.box(w + 0.12, h * 1.6 - 0.04, 0.03), '#1d2836', { at: [0, y + h / 2, -0.038] });
  lettering(b, text, { y, h, face: WHITE, body: '#aeb4bb', serif: true });
}

// Deep blue serif capitals under a gold watch whose dial is a zebra crossing.
export function zebrault(b, y = 0.27, h = 0.275) {
  const w = measure('ZÉBRAULT', true) * h,
    r = 0.27,
    top = y + h + 0.2 + r;
  frame(b, w, y, h);
  // a white board lets the blue stand out against the lake
  b.add(G.box(w + 0.16, h * 1.5, 0.02), '#fffaf0', { at: [0, y + h * 0.6, -0.03], mat: 'glow' });
  lettering(b, 'ZÉBRAULT', { y, h, face: '#123a9c', body: '#0c2564', serif: true });
  const gold = '#d79a1c',
    bright = '#ffcf4a';
  for (const s of [-1, 1]) b.add(G.box(0.05, 0.16, 0.05), gold, { at: [s * 0.13, top - r - 0.02, 0], to: bright });
  for (const s of [-1, 1]) b.add(G.box(0.05, 0.1, 0.05), gold, { at: [s * 0.13, top + r + 0.02, 0], rot: [0, 0, s * 0.2], to: bright });
  disc(b, gold, 0, top, 0, r, 0.07);
  b.add(G.torus(r - 0.01, 0.028, 6, 28), bright, { at: [0, top, 0.035], mat: 'glow' });
  b.add(G.cyl(0.035, 0.035, 0.06, 8), bright, { at: [r + 0.05, top, 0], rot: [0, 0, Math.PI / 2] });
  disc(b, '#ffffff', 0, top, 0.04, r - 0.03, 0.01, 'glow');
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.092,
      l = Math.sqrt((r - 0.04) ** 2 - (Math.abs(x) + 0.022) ** 2);
    b.add(G.box(0.046, l * 2, 0.008), '#15316f', { at: [x, top, 0.048], mat: 'glow' });
  }
  hands(b, 0, top, 0.058, 0.21, bright);
  disc(b, bright, 0, top, 0.062, 0.03, 0.012, 'glow');
}
