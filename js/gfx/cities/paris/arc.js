/**
 * The Arc de Triomphe on the Place de l'Étoile: open coffered vault, archivolt
 * with flying Fames, sculpture groups on the piers, framed reliefs, the long
 * frieze of figures, the attic with its shields, and the cobbled star with
 * bollards and circling cars. Faces +z, foot on y = 0. The Champs-Élysées
 * climb towards it between clipped trees.
 * Uses kit.js, ./figures.js, ./forms.js, ./materials.js and ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { archPane, mix } from '../shared/shapes.js';
import { clump, loose } from '../shared/plants.js';
import { box } from '../shared/streets.js';
import { relief, saint, stroller } from './figures.js';
import { TAU, arcade, archBand, flat, lerp } from './forms.js';
import { thin } from './materials.js';
import { car } from './street.js';

const [LO, ST, HI] = ['#b8a27e', '#d2c09e', '#f8ead0'];
const W = 2.04,
  D = 1.0,
  OPEN = 0.68,
  SPRING = 1.0,
  BODY = 1.54,
  BASE = 0.09;

export function arc(b, rand) {
  for (const [w, y, h] of [[0.26, 0, 0.04], [0.12, 0.04, 0.05]]) box(b, LO, 0, y + h / 2, 0, W + w, h, D + w, ST);
  b.sub({ at: [0, BASE, 0] }, (p) => {
    body(p, rand);
    attic(p, rand);
  });
}

function body(b, rand) {
  const pier = (W - OPEN) / 2;
  clad(b, 'parisStone', G.extrude(arcade(W, BODY, [[0, OPEN, SPRING, OPEN / 2]], 14), D), ST, { to: HI });
  // coffers of the vault: bands of shade and light seen from below
  for (let i = 0; i < 7; i++) b.add(G.extrude(archBand(OPEN / 2 - 0.022, OPEN / 2 - 0.022, OPEN / 2, OPEN / 2, 14), 0.05), i % 2 ? LO : HI, { at: [0, SPRING, D / 2 - 0.09 - i * 0.135] });
  b.add(G.extrude(archBand(OPEN / 2 - 0.002, OPEN / 2 - 0.002, OPEN / 2 + 0.085, OPEN / 2 + 0.085, 16), 0.05), ST, { at: [0, SPRING, D / 2 + 0.012], to: HI });
  for (let i = 0; i < 15; i++) {
    const a = ((i + 0.5) / 15) * Math.PI;
    thin(b, G.box(0.02, 0.05, 0.012), LO, { at: [Math.cos(a) * (OPEN / 2 + 0.043), SPRING + Math.sin(a) * (OPEN / 2 + 0.043), D / 2 + 0.042], rot: [0, 0, a - Math.PI / 2] });
  }
  b.add(G.extrude([[-0.045, 0], [0.045, 0], [0.065, 0.17], [-0.065, 0.17]], 0.07), ST, { at: [0, SPRING + OPEN / 2 - 0.01, D / 2 + 0.03], to: HI });
  for (const s of [-1, 1]) {
    const x = s * (OPEN / 2 + pier / 2);
    b.sub({ at: [x, 0, D / 2] }, (p) => {
      box(p, LO, 0, 0.08, 0, pier + 0.05, 0.16, 0.06, ST);
      box(p, ST, 0, SPRING, 0.01, pier + 0.04, 0.045, 0.06, HI);
      box(p, HI, 0, SPRING + 0.03, 0.02, pier + 0.05, 0.014, 0.07);
      // the group on its pedestal
      box(p, ST, 0, 0.21, 0.07, 0.48, 0.1, 0.14, HI);
      p.sub({ at: [0, 0.26, 0.055] }, (q) => relief(q, s, rand));
      // framed relief above the impost
      box(p, HI, 0, SPRING + 0.27, 0.006, 0.52, 0.32, 0.03);
      thin(p, G.plane(0.44, 0.24), mix(LO, '#8a7050', 0.3), { at: [0, SPRING + 0.27, 0.0225], to: LO });
      for (let i = 0; i < 8; i++) saint(p, -0.185 + i * 0.053, SPRING + 0.165, 0.026, 0.17 + rand() * 0.035);
    });
    // a winged Fame in each spandrel, trumpet outwards
    b.sub({ at: [s * 0.29, SPRING + 0.33, D / 2 + 0.012], rot: [0, 0, -s * 0.85] }, (p) => {
      saint(p, 0, -0.08, 0, 0.2);
      for (let i = 0; i < 3; i++) thin(p, G.box(0.02, 0.13 - i * 0.025, 0.012, { base: true }), HI, { at: [-s * 0.02, 0.02, 0], rot: [0, 0, s * (0.7 + i * 0.4)] });
    });
    // the smaller arch through the flank, dark inside, with its own archivolt
    b.sub({ at: [(s * W) / 2, 0, 0], rot: [0, (s * Math.PI) / 2, 0] }, (p) => {
      thin(p, archPane(0.4, 0.82), '#5c4a3a', { at: [0, 0.01, 0.004], to: '#8a7050' });
      p.add(G.extrude(archBand(0.2, 0.2, 0.25, 0.25, 10), 0.04), HI, { at: [0, 0.63, 0.01] });
      box(p, ST, 0, SPRING, 0.01, D + 0.04, 0.045, 0.06, HI);
      box(p, HI, 0, SPRING + 0.27, 0.006, 0.6, 0.3, 0.03);
      for (let i = 0; i < (s > 0 ? 8 : 0); i++) saint(p, -0.21 + i * 0.06, SPRING + 0.165, 0.026, 0.19);
      for (const e of [-1, 1]) box(p, ST, e * 0.36, 0.08, 0, 0.3, 0.16, 0.06, HI);
    });
  }
}

function attic(b, rand) {
  let y = BODY;
  const edges = (h, out, tone, to) => {
    box(b, tone, 0, y + h / 2, 0, W + out, h, D + out, to);
    y += h;
  };
  edges(0.04, 0.06, ST, HI);
  // the frieze: one long procession
  const foot = y;
  edges(0.17, 0.0, '#b8a480', LO);
  for (let i = 0; i < 46; i++) saint(b, -W / 2 + 0.05 + i * ((W - 0.1) / 45), foot + 0.008, D / 2 + 0.008, 0.135 + rand() * 0.025);
  for (let i = 0; i < 18; i++) saint(b, W / 2 + 0.008, foot + 0.008, -D / 2 + 0.05 + i * 0.053, 0.145);
  edges(0.035, 0.12, ST, HI);
  for (let i = 0; i < 42; i++) thin(b, G.box(0.024, 0.026, 0.05), HI, { at: [-W / 2 - 0.06 + i * ((W + 0.12) / 41), y + 0.004, D / 2 + 0.075] });
  edges(0.055, 0.25, ST, HI);
  const up = y,
    tall = 0.44;
  clad(b, 'parisStone', G.box(W - 0.05, tall, D - 0.05, { base: true }), ST, { at: [0, up, 0], to: HI });
  for (const [turn, w, z, n] of [[0, W - 0.05, D / 2 - 0.025, 10], [Math.PI / 2, D - 0.05, W / 2 - 0.025, 4], [-Math.PI / 2, D - 0.05, W / 2 - 0.025, 4]])
    b.sub({ rot: [0, turn, 0] }, (p) => {
      for (let i = 0; i <= n; i++) {
        const x = (i / n - 0.5) * (w - 0.08);
        box(p, ST, x, up + tall / 2, z + 0.012, 0.07, tall, 0.03, HI);
        if (i === n) break;
        const u = x + (w - 0.08) / n / 2;
        thin(p, G.cyl(0.058, 0.058, 0.02, 14), LO, { at: [u, up + tall * 0.5, z + 0.012], rot: [Math.PI / 2, 0, 0], to: ST });
        thin(p, G.torus(0.056, 0.011, 4, 14), HI, { at: [u, up + tall * 0.5, z + 0.022] });
        thin(p, G.sphere(0.017, 6, 4), HI, { at: [u, up + tall * 0.5, z + 0.024] });
        thin(p, G.box(0.1, 0.02, 0.012), HI, { at: [u, up + tall * 0.86, z + 0.006] });
      }
    });
  y = up + tall;
  edges(0.045, 0.08, ST, HI);
  edges(0.035, 0.0, ST, HI);
  // visitors along the parapet of the terrace
  b.sub({ at: [0, y, D / 2 - 0.09], scale: 0.55 }, (p) => {
    for (let i = 0; i < 11; i++) stroller(p, -1.6 + i * 0.32 + rand() * 0.14, 0, 0, rand);
  });
}

/** Place de l'Étoile round the foot of the Arc, and the avenue climbing to it. */
export function etoile(b, rand) {
  const R = 1.72,
    at = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  b.add(G.cyl(R + 0.42, R + 0.42, 0.012, 40, { base: true }), '#6c6a70', { to: '#87838a' });
  b.add(G.cyl(R - 0.3, R - 0.3, 0.02, 40, { base: true }), '#cfc2a8');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    thin(b, flat([at(a - TAU / 24, 1.12), at(a, R - 0.32), at(a + TAU / 24, 1.12)]), i % 2 ? '#a3957e' : '#f0e6d0', { at: [0, 0.023, 0] });
  }
  for (let i = 0; i < 24; i++) {
    const [x, z] = at((i / 24) * TAU, R - 0.28);
    if (z < 0) continue;
    b.add(G.cyl(0.026, 0.038, 0.17, 6, { base: true }), '#b0a48e', { at: [x, 0.01, z], to: '#e8dcc4' });
    thin(b, G.sphere(0.03, 6, 4), '#e8dcc4', { at: [x, 0.19, z] });
  }
  const paints = ['#c2483e', '#f1ece0', '#2f3f55', '#e8c057', '#23272e', '#9aa5b0', '#2f6a5a'];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + rand() * 0.3,
      [x, z] = at(a, R + 0.06);
    car(b, x, 0.012, z, -a + Math.PI / 2, paints[i % 7]);
  }
  for (let i = 0; i < 9; i++) {
    const [x, z] = at(0.3 + rand() * 2.6, 0.95 + rand() * 0.35);
    stroller(b, x, 0.02, z, rand);
  }
}

/** The Champs-Élysées: a paved slope from `foot` to `head`, both [x, y, z, half width]. */
export function avenue(b, foot, head, rand) {
  const p = (k, u, lift = 0) => [lerp(foot[0], head[0], k) + u * lerp(foot[3], head[3], k), lerp(foot[1], head[1], k) + lift, lerp(foot[2], head[2], k)];
  const strip = (u0, u1, k0, k1, tone, lift) => {
    const [a, c, d, e] = [p(k0, u0, lift), p(k0, u1, lift), p(k1, u1, lift), p(k1, u0, lift)],
      g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...c, ...d, ...a, ...d, ...e], 3));
    thin(b, g, tone);
  };
  strip(-1, 1, 0, 1, '#d8ccb6', 0);
  strip(-0.52, 0.52, 0, 1, '#77747c', 0.006);
  for (let i = 0; i < 9; i++) strip(-0.015, 0.015, i / 9, (i + 0.5) / 9, '#f4eedc', 0.011);
  for (const u of [-0.5, 0.49]) strip(u, u + 0.015, 0, 1, '#f4eedc', 0.011);
  const paints = ['#23272e', '#c2483e', '#e8c057', '#f1ece0', '#2f3f55', '#9aa5b0'];
  for (let i = 0; i < 8; i++) {
    const at = p(0.05 + i * 0.115, i % 2 ? 0.27 : -0.27, 0.01);
    car(b, ...at, Math.PI / 2, paints[i % 6], Math.atan2(head[1] - foot[1], foot[2] - head[2]));
  }
  for (let i = 0; i < 7; i++)
    for (const s of [-1, 1]) {
      const [x, y, z] = p(i / 7 + 0.03, s * 0.8);
      hedgeTree(b, x, y, z, 0.62 + rand() * 0.05, rand);
      if (i % 2) stroller(b, x - s * 0.16, y, z + 0.12, rand);
    }
}

/** A tree clipped into a box, as along the avenue and the Champ de Mars. */
export function hedgeTree(b, x, y, z, s, rand, tones = [['#4c7c34', '#a4c45c'], ['#578838', '#b4cc62']]) {
  b.add(G.cyl(0.02 * s, 0.03 * s, 0.4 * s, 5, { base: true }), '#7c6a54', { at: [x, y, z], to: '#a8947a' });
  const spots = [[x + 0.03 * s, y + 0.62 * s, z, 0.27 * s, 1.1], [x - 0.1 * s, y + 0.52 * s, z + 0.06 * s, 0.21 * s, 1.1]];
  for (const [u, v, w, r, tall] of spots) clump(b, u, v, w, r, tones, rand, tall);
  loose(b, spots, 12, 0.024 * s, tones, rand);
}
