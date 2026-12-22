/**
 * Figures of Paris: the small passers-by of the distance, and statues:
 * standing figures for niches and roofs, riders in green bronze, and the
 * crowded high reliefs of the Arc de Triomphe. Each stands on its own foot and
 * faces +z, except the riders, who go towards +x. Uses kit.js, ./forms.js and
 * ./materials.js.
 */
import { G } from '../../kit.js';
import { bar } from './forms.js';
import { thin } from './materials.js';

/** A standing figure about `h` tall with robe, folded hands and halo. */
export function saint(b, x, y, z, h, { tone = '#c2b49c', to = '#fbf3e4', crown = false, halo = false } = {}) {
  const small = h < 0.21,
    line = small ? [[0.17, 0], [0.12, 0.5], [0.15, 0.68], [0.05, 0.82]] : [[0.17, 0], [0.15, 0.2], [0.125, 0.5], [0.15, 0.68], [0.12, 0.78], [0.05, 0.82]];
  b.add(G.lathe(line.map(([r, v]) => [r * h, v * h]), small ? 5 : 7), tone, { at: [x, y, z], scale: [1, 1, 0.8], to, mat: small ? 'parisThin' : undefined });
  if (small) thin(b, G.ico(0.085 * h, 0), to, { at: [x, y + 0.89 * h, z + 0.01 * h] });
  else {
    b.add(G.sphere(0.075 * h, 7, 5), to, { at: [x, y + 0.89 * h, z + 0.01 * h] });
    thin(b, G.box(0.13 * h, 0.1 * h, 0.07 * h), to, { at: [x, y + 0.6 * h, z + 0.12 * h] });
  }
  if (crown) thin(b, G.cyl(0.085 * h, 0.07 * h, 0.07 * h, 5), to, { at: [x, y + 0.98 * h, z] });
  if (halo) thin(b, G.torus(0.13 * h, 0.018 * h, 4, 12), '#e8c668', { at: [x, y + 0.91 * h, z - 0.03 * h] });
}

const COATS = ['#a83a34', '#2f5a94', '#c89a4c', '#3c4456', '#5c7c66', '#8c4c64', '#e4d8c4', '#7c5c44', '#4c6c84'],
  HAIR = ['#3a2a20', '#7a4c28', '#24222a', '#c89c58', '#a8a09c'];
/** Somebody out for a walk in the distance, a quarter of a unit tall. */
export function stroller(b, x, y, z, rand) {
  const pick = (list) => list[Math.floor(rand() * list.length)],
    s = 0.92 + rand() * 0.16,
    skirt = rand() < 0.4;
  for (const e of [-1, 1]) thin(b, G.box(0.02, 0.1, 0.026, { base: true }), '#2c3246', { at: [x + e * 0.016, y, z + e * 0.013] });
  b.add(G.cyl(0.026, skirt ? 0.046 : 0.036, 0.115 * s, 6, { base: true, open: true }), pick(COATS), { at: [x, y + 0.09, z] });
  thin(b, G.ico(0.027, 0), '#eebc96', { at: [x, y + 0.225 * s, z] });
  thin(b, G.ico(0.029, 0), pick(HAIR), { at: [x, y + 0.24 * s, z - 0.008], scale: [1, 0.8, 1] });
}

/** A rider on a walking horse, 0.42 tall. `lance` raises a sword or sceptre. */
export function rider(b, { tone = '#3c6658', to = '#7cae96', lance = true } = {}) {
  const part = (g, o = {}) => b.add(g, tone, { ...o, to });
  for (const [u, v, f] of [[-0.09, 0.035, 0.1], [-0.09, -0.035, 0], [0.09, 0.035, 0], [0.09, -0.035, 0.06]]) part(bar([u, 0.12, v], [u + f * 0.4, f * 0.3, v], 0.011, 5));
  part(G.sphere(0.06, 9, 6), { at: [0, 0.145, 0], scale: [2, 0.95, 0.8] });
  part(bar([0.09, 0.17, 0], [0.155, 0.26, 0], 0.03, 6));
  part(bar([0.145, 0.275, 0], [0.205, 0.235, 0], 0.02, 6));
  for (const s of [-1, 1]) thin(b, G.cone(0.009, 0.03, 4), to, { at: [0.142, 0.302, s * 0.012] });
  part(bar([-0.11, 0.17, 0], [-0.15, 0.06, 0], 0.012, 5));
  part(G.cone(0.055, 0.17, 7, { base: true }), { at: [0, 0.18, 0] });
  for (const s of [-1, 1]) part(bar([0.01, 0.19, s * 0.045], [0.04, 0.09, s * 0.055], 0.013, 5));
  b.add(G.sphere(0.026, 7, 5), to, { at: [0, 0.365, 0] });
  b.add(G.cyl(0.03, 0.024, 0.02, 6), to, { at: [0, 0.392, 0] });
  part(bar([0.02, 0.3, 0.02], [0.12, 0.33, 0.05], 0.01, 4));
  if (lance) thin(b, bar([0.12, 0.2, 0.05], [0.12, 0.46, 0.05], 0.005, 4), to);
}

/** Charlemagne between his two squires, on a stone plinth. */
export function charlemagne(b) {
  const [tone, to] = ['#3c6658', '#7cae96'];
  b.add(G.box(0.42, 0.06, 0.28, { base: true }), '#d8ccb8', { to: '#f4ecdc' });
  b.add(G.box(0.34, 0.2, 0.2, { base: true }), '#d8ccb8', { at: [0, 0.05, 0], to: '#f8f0e0' });
  b.add(G.box(0.38, 0.02, 0.24, { base: true }), '#f8f0e0', { at: [0, 0.245, 0] });
  b.sub({ at: [0, 0.265, 0] }, (p) => {
    rider(p, { tone, to });
    for (const s of [-1, 1]) saint(p, 0.17, 0, s * 0.075, 0.25, { tone, to });
  });
}

/** A man of stone in mid-stride, one arm raised; `lean` tips him sideways. */
function warrior(b, x, y, z, h, lean, arm, tones) {
  b.sub({ at: [x, y, z], rot: [0, 0, lean], scale: h }, (p) => {
    const part = (g, o = {}) => p.add(g, tones[0], { ...o, to: tones[1] });
    for (const s of [-1, 1]) part(bar([s * 0.05, 0.46, 0], [s * 0.13, 0, s * 0.04], 0.052, 5));
    part(G.cyl(0.13, 0.085, 0.36, 7, { base: true }), { at: [0, 0.42, 0], scale: [1, 1, 0.72] });
    p.add(G.sphere(0.072, 7, 5), tones[1], { at: [0, 0.865, 0.02], scale: [1, 1.2, 1] });
    part(G.cone(0.17, 0.44, 6, { base: true, open: true }), { at: [-arm * 0.03, 0.06, -0.02], scale: [1, 1, 0.5] });
    part(bar([arm * 0.11, 0.74, 0.02], [arm * 0.3, 0.98, 0.05], 0.036, 5));
    part(bar([-arm * 0.11, 0.74, 0.02], [-arm * 0.2, 0.5, 0.09], 0.036, 5));
  });
}

/** A high relief as on the piers of the Arc: a winged genius over a crowd. */
export function relief(b, side, rand) {
  const tones = ['#c8b48e', '#fffaec'];
  // the shaded ground the figures stand out from
  thin(b, G.extrude([[-0.23, 0], [0.23, 0], [0.24, 0.3], [0.13, 0.72], [-0.13, 0.72], [-0.24, 0.3]], 0.02), '#9c8560', { at: [0, 0, -0.045], to: '#b8a078' });
  for (const [x, h, lean] of [[-0.15, 0.33, 0.12], [-0.05, 0.38, 0.02], [0.06, 0.36, -0.06], [0.15, 0.31, -0.14]]) warrior(b, x * side, 0, 0.03 + rand() * 0.03, h, lean * side, rand() < 0.5 ? 1 : -1, tones);
  b.add(G.sphere(0.06, 7, 5), tones[0], { at: [-side * 0.02, 0.12, 0.09], scale: [1, 1.3, 0.6], to: tones[1] });
  warrior(b, side * 0.02, 0.36, 0.05, 0.36, side * 0.2, side, tones);
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) b.add(G.box(0.028, 0.2 - i * 0.03, 0.02, { base: true }), tones[0], { at: [side * 0.0 + s * 0.05, 0.56, 0.015], rot: [0, 0, -s * (0.5 + i * 0.36)], to: tones[1] });
  thin(b, bar([side * 0.13, 0.5, 0.08], [side * 0.2, 0.86, 0.08], 0.008, 4), tones[1]);
}
