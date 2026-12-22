/**
 * Small modelling helpers shared by the files of this folder: straight rods,
 * balustrades, rings of battlements and winter passers-by. Everything is added
 * to a Bake from kit.js and stands on y = 0 of its own frame.
 */
import { G } from '../../kit.js';
import { archPane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';

export const lerp = (a, b, k) => a + (b - a) * k;

// A straight four-sided member between two points.
export function rod(b, p, q, r, colour, mat, to) {
  const d = q.map((v, i) => v - p[i]),
    l = Math.hypot(...d),
    g = G.cyl(r, r, l, 4, { open: true });
  g.rotateX(Math.PI / 2);
  g.rotateX(-Math.asin(d[1] / l));
  g.rotateY(Math.atan2(d[0], d[2]));
  b.add(g, colour, { at: p.map((v, i) => v + d[i] / 2), mat, to });
}

// A flat bar from p to q, `w` wide and `t` thick, that keeps its top level.
export function plank(b, p, q, w, t, colour, to) {
  const d = q.map((v, i) => v - p[i]),
    l = Math.hypot(...d),
    g = G.box(w, t, l);
  g.rotateX(-Math.asin(d[1] / l));
  g.rotateY(Math.atan2(d[0], d[2]));
  b.add(g, colour, { at: p.map((v, i) => v + d[i] / 2), to });
}

// Turned balusters between a plinth and a handrail, along x.
export function balustrade(b, x0, x1, y, z, { h = 0.1, gap = 0.05, light = '#fffaf0', dark = '#d9cfbd', urns = 0 } = {}) {
  const w = x1 - x0,
    n = Math.max(2, Math.round(w / gap));
  box(b, dark, (x0 + x1) / 2, y + 0.01, z, w, 0.02, 0.045, light);
  for (let i = 0; i < n; i++) b.add(G.cyl(gap * 0.15, gap * 0.3, h - 0.03, 5, { open: true }), dark, { at: [x0 + ((i + 0.5) / n) * w, y + h / 2, z], to: light });
  box(b, light, (x0 + x1) / 2, y + h, z, w, 0.02, 0.05);
  for (let i = 0; i < urns; i++) {
    const x = lerp(x0, x1, urns === 1 ? 0.5 : i / (urns - 1));
    box(b, dark, x, y + h / 2, z, 0.055, h + 0.02, 0.06, light);
    b.add(G.lathe([[0.01, 0], [0.026, 0.004], [0.012, 0.02], [0.03, 0.05], [0.024, 0.07], [0.008, 0.088], [0, 0.1]], 7), dark, { at: [x, y + h + 0.01, z], to: light });
  }
}

const COATS = ['#2f3e56', '#8a2f2f', '#3f5f4a', '#c9963a', '#4a4a52', '#a65a3a', '#e8e2d6', '#305e8a', '#6a4a7a', '#22262e'],
  SCARVES = ['#d8402f', '#f2c230', '#f4efe4', '#5fa0cc', '#8c5a9c', '#e8862e'],
  SKIN = ['#e9b48c', '#c98f66', '#a06c48', '#f0c8a4'],
  HAIR = ['#2a1e18', '#4c3020', '#7a4c28', '#1c1a1e', '#b8b0a8'],
  LEGS = ['#27324a', '#3a3840', '#4a3c34', '#1f2630'];
/** Somebody dressed for a cold morning, about a third of a unit tall. */
export function folk(b, x, y, z, rand, turn = (rand() - 0.5) * 2.4, s = 1.18) {
  const pick = (list) => list[Math.floor(rand() * list.length)],
    coat = pick(COATS),
    hair = pick(HAIR),
    skin = pick(SKIN),
    long = rand() < 0.4;
  b.sub({ at: [x, y, z], rot: [0, turn, 0], scale: s * (0.92 + rand() * 0.16) }, (p) => {
    const legs = pick(LEGS);
    for (const e of [-1, 1]) p.add(G.cyl(0.014, 0.011, 0.105, 5, { base: true, open: true }), legs, { at: [e * 0.017, 0, e * 0.012], rot: [-e * 0.13, 0, 0] });
    p.add(G.cyl(0.027, long ? 0.043 : 0.036, long ? 0.15 : 0.115, 7, { base: true, open: true }), coat, { at: [0, long ? 0.062 : 0.097, 0], scale: [1, 1, 0.8] });
    p.add(G.dome(0.028, 7, 2), coat, { at: [0, 0.211, 0], scale: [1, 0.55, 0.8] });
    for (const e of [-1, 1]) p.add(G.cyl(0.011, 0.009, 0.095, 4, { open: true }), coat, { at: [e * 0.038, 0.163, e * 0.01], rot: [e * 0.2, 0, e * 0.14] });
    if (rand() < 0.6) p.add(G.torus(0.017, 0.0085, 3, 6), pick(SCARVES), { at: [0, 0.222, 0], rot: [Math.PI / 2, 0, 0] });
    p.add(G.sphere(0.0245, 6, 4), skin, { at: [0, 0.252, 0.002] });
    if (rand() < 0.35) {
      const wool = pick(SCARVES);
      p.add(G.dome(0.0285, 7, 3), wool, { at: [0, 0.256, -0.001] });
      p.add(G.ico(0.0085, 0), '#fff6e8', { at: [0, 0.288, 0] });
    } else p.add(G.dome(0.0275, 7, 3), hair, { at: [0, 0.252, -0.004], rot: [-0.35, 0, 0] });
    const load = rand();
    if (load < 0.22) p.add(G.box(0.03, 0.042, 0.018), pick(COATS), { at: [0.052, 0.098, 0.006] });
    else if (load < 0.36) p.add(G.box(0.044, 0.056, 0.026), pick(SCARVES), { at: [0, 0.165, -0.036] });
  });
}

/** A round-headed opening on a wall facing +z: moulded surround, dark recess, sill. */
export function opening(b, x, y, z, w, h, { frame = '#fbf3e2', dark = '#2a2a34', to = '#4a4c5c', louvres = 0, key = true, turn = 0 } = {}) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0] }, (p) => {
    const t = Math.max(0.012, w * 0.14);
    p.add(archPane(w + t * 2, h + t), frame, { at: [0, 0, 0.006] });
    p.add(archPane(w, h), dark, { at: [0, 0, 0.012], to });
    for (let i = 0; i < louvres; i++) box(p, '#8b7a66', 0, ((i + 0.6) / louvres) * (h - w / 2), 0.018, w, 0.01, 0.012, '#b7a68e');
    box(p, frame, 0, -0.01, 0.022, w + t * 3, 0.022, 0.05);
    if (key) p.add(G.box(t * 1.4, t * 2.6, 0.03), frame, { at: [0, h + t * 0.3, 0.02] });
  });
}

/** A clock face with hands, facing +z before it is turned. */
export function clock(b, x, y, z, r, turn = 0) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0] }, (p) => {
    p.add(G.cyl(r * 1.14, r * 1.14, 0.02, 20), '#7d6a50', { rot: [Math.PI / 2, 0, 0] });
    p.add(G.cyl(r, r, 0.03, 20), '#fffaf0', { rot: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      p.add(G.box(r * 0.07, r * 0.2, 0.004), '#22242c', { at: [Math.sin(a) * r * 0.82, Math.cos(a) * r * 0.82, 0.017], rot: [0, 0, -a] });
    }
    // twenty past nine on a bright morning
    for (const [a, l, w] of [[2.09, 0.74, 0.07], [-1.4, 0.5, 0.1]]) p.add(G.box(r * w, r * l, 0.004), '#22242c', { at: [(Math.sin(a) * r * l) / 2, (Math.cos(a) * r * l) / 2, 0.02], rot: [0, 0, -a] });
  });
}

/** A gilded or iron cross on a small ball. */
export function cross(b, x, y, z, s, tone = '#e2b84a') {
  b.add(G.sphere(0.022 * s, 7, 5), tone, { at: [x, y + 0.02 * s, z], mat: 'metal' });
  b.add(G.box(0.014 * s, 0.17 * s, 0.014 * s, { base: true }), tone, { at: [x, y + 0.03 * s, z], mat: 'metal' });
  b.add(G.box(0.085 * s, 0.014 * s, 0.014 * s), tone, { at: [x, y + 0.145 * s, z], mat: 'metal' });
}

/** A carved figure in a long robe, for niches, gables and terraces. */
export function figure(b, x, y, z, s, tone = '#efe4cf', to = '#fffaf0', mat) {
  b.sub({ at: [x, y, z], scale: s }, (p) => {
    p.add(G.lathe([[0.05, 0], [0.046, 0.08], [0.034, 0.17], [0.042, 0.235], [0.03, 0.262], [0.01, 0.272]], 8), tone, { to, scale: [1, 1, 0.8], mat });
    p.add(G.sphere(0.022, 7, 5), to, { at: [0, 0.297, 0.003], mat });
    p.add(G.cyl(0.01, 0.013, 0.12, 5), to, { at: [0.05, 0.2, 0.012], rot: [0.5, 0, 0.6], mat });
    p.add(G.cyl(0.01, 0.013, 0.12, 5), tone, { at: [-0.044, 0.18, 0.018], rot: [0.5, 0, -0.25], to, mat });
  });
}
