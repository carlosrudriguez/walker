/**
 * The Metropolitan Cathedral on the Zócalo in grey stone: three portals between
 * buttresses with white marble reliefs, two bell towers of two storeys under
 * bell-shaped caps, the clock with the three Virtues above it, the lanterned
 * dome, and the railing of the atrium. Stands on y = 0, 2.6 wide, facing +z.
 * The Sagrario beside it is in ./sagrario.js. Uses kit.js and ./parts.js.
 */
import { G } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { clad } from '../shared/skins.js';
import { archivolt, column, cornice, cross, opening, pilaster, railing, slabOn, statue, urn } from './parts.js';

const S = ['#8c837c', '#cdc0b0'],
  DARK = ['#6f6764', '#a0958c'],
  WHITE = ['#d8cec4', '#fffaf0'],
  WOOD = '#6a3a20';
const wall = (b, x, y, z, w, h, d, [low, high] = S) => clad(b, 'sillar', G.box(w, h, d), low, { at: [x, y + h / 2, z], to: high });

// Great studded doors under a round arch.
function doors(b, x, z, w, h) {
  b.add(archPane(w + 0.07, h + 0.045), S[1], { at: [x, 0.07, z + 0.004] });
  b.add(archPane(w, h), '#3c2418', { at: [x, 0.07, z + 0.008] });
  for (const e of [-1, 1]) {
    b.add(pane(w * 0.43, h * 0.66), WOOD, { at: [x + e * w * 0.235, 0.07 + h * 0.34, z + 0.012], to: '#b06c3a' });
    for (let i = 0; i < 4; i++) b.add(pane(w * 0.3, h * 0.11), '#8a4c28', { at: [x + e * w * 0.235, 0.07 + h * (0.1 + i * 0.155), z + 0.015], to: '#c8844c' });
  }
  archivolt(b, x, 0.07 + h - w / 2, z + 0.02, w / 2 + 0.022, 0.012, S[1], S[1], 12);
}

function belfry(b, y, w, h, tiers) {
  // an open storey: corner piers, paired arches with bells, pilasters
  wall(b, 0, y, 0, w, h, w, S);
  for (const turn of [0, -Math.PI / 2, Math.PI / 2])
    b.sub({ rot: [0, turn, 0] }, (p) => {
      const z = w / 2;
      for (const e of [-1, 1]) {
        const u = e * w * 0.21;
        p.add(archPane(w * 0.25, h * 0.68), S[1], { at: [u, y + h * 0.1, z + 0.004] });
        p.add(archPane(w * 0.19, h * 0.63), '#2c2628', { at: [u, y + h * 0.1, z + 0.007], to: '#5c5254' });
        p.add(G.lathe([[0.042, 0], [0.034, 0.03], [0.022, 0.06], [0, 0.068]], 8), '#5a7a5c', { at: [u, y + h * 0.32, z - 0.01], to: '#b4b87c' });
        p.add(pane(w * 0.17, 0.012), WOOD, { at: [u, y + h * 0.5, z + 0.01] });
        p.add(pane(w * 0.19, 0.035), S[1], { at: [u, y + h * 0.13, z + 0.011] });
      }
      for (const u of [-0.45, 0, 0.45]) pilaster(p, u * w, y, z + 0.004, w * 0.085, h - 0.03, S[0], S[1]);
    });
  cornice(b, 0, y + h + 0.03, 0, w, w, S, tiers);
}

function tower(b, x) {
  b.sub({ at: [x, 0, -0.32] }, (p) => {
    const w = 0.66;
    wall(p, 0, 0, 0, w, 0.92, 0.7);
    slabOn(p, DARK[0], 0, 0, 0, w + 0.05, 0.1, 0.76, DARK[1]);
    for (const u of [-0.27, 0.27]) {
      slabOn(p, S[0], u, 0.1, 0.36, 0.1, 0.72, 0.06, S[1]);
      b.sub({ at: [x + u, 0.82, 0.05] }, (q) => q.add(G.torus(0.035, 0.018, 4, 9), S[1], { at: [0, 0, 0] })); // scrolls
    }
    for (const [u, v] of [[0, 0.22], [0, 0.44], [0, 0.66]]) opening(p, u, v, 0.351, 0.09, 0.11, { cols: 2, rows: 2, surround: S[1], lit: v === 0.44 && x > 0 });
    cornice(p, 0, 0.96, 0, w, 0.72, S, 0.055);
    belfry(p, 0.96, 0.58, 0.56, 0.045);
    for (const [u, v] of [[-1, 1], [1, 1], [1, -1]]) urn(p, u * 0.28, 1.55, v * 0.28, 0.12, S);
    belfry(p, 1.55, 0.44, 0.44, 0.04);
    for (const [u, v] of [[-1, 1], [1, 1], [1, -1]]) urn(p, u * 0.215, 2.02, v * 0.215, 0.09, S);
    // the cap in the shape of a bell
    p.add(G.lathe([[0.235, 0], [0.225, 0.04], [0.185, 0.09], [0.165, 0.17], [0.13, 0.245], [0.07, 0.28], [0.065, 0.3]], 8), '#a89a8c', { at: [0, 2.02, 0], rot: [0, Math.PI / 8, 0], to: '#efe2cc' });
    for (let i = -1; i <= 1; i++) p.sub({ rot: [0, (i * Math.PI) / 4, 0] }, (q) => q.add(G.cyl(0.03, 0.03, 0.01, 8), '#3c3436', { at: [0, 2.13, 0.178], rot: [Math.PI / 2 - 0.2, 0, 0] }));
    p.add(G.cyl(0.055, 0.062, 0.09, 8, { base: true }), S[0], { at: [0, 2.31, 0], to: S[1] });
    p.add(G.sphere(0.052, 8, 6), S[1], { at: [0, 2.43, 0] });
    cross(p, 0, 2.47, 0, 0.17, '#e8dcc4');
  });
}

// A side portal: columns, a white relief and a niche above the door.
function portal(b, x, w, h, z, relief) {
  doors(b, x, z, w * 0.42, 0.33);
  for (const [u, k] of [[-0.4, 0], [-0.3, 0], [0.3, 0], [0.4, 0]]) {
    column(b, x + u * w, 0.07 + k, z + 0.025, 0.018, 0.4, S, 6);
    column(b, x + u * w, 0.54, z + 0.02, 0.015, h - 0.62, S, 6);
  }
  box(b, S[1], x, 0.5, z + 0.03, w, 0.045, 0.09);
  // the relief in white marble, figures and all
  b.add(pane(relief, relief * 1.05), S[1], { at: [x, 0.68, z + 0.01] });
  b.add(pane(relief * 0.86, relief * 0.92), WHITE[0], { at: [x, 0.68, z + 0.014], to: WHITE[1] });
  for (const [u, v, r] of [[0, 0.02, 0.03], [-0.045, -0.02, 0.022], [0.045, -0.025, 0.022], [-0.03, 0.05, 0.016], [0.035, 0.05, 0.016]]) b.add(G.ico(r, 0), WHITE[0], { at: [x + u, 0.68 + v, z + 0.018], scale: [1, 1.5, 0.5], to: WHITE[1] });
  box(b, S[1], x, h - 0.04, z + 0.03, w, 0.05, 0.1);
}

function middle(b) {
  // three bays between the towers, on buttresses
  wall(b, 0, 0, -0.62, 1.32, 1.02, 1.0);
  for (const e of [-1, 1]) {
    portal(b, e * 0.45, 0.36, 0.92, -0.118, 0.15);
    slabOn(b, S[0], e * 0.255, 0, -0.08, 0.07, 1.0, 0.14, S[1]);
    slabOn(b, S[0], e * 0.64, 0, -0.08, 0.06, 0.9, 0.12, S[1]);
    // the curved gable over each side bay
    b.add(G.extrude([[-0.17, 0], [0.17, 0], [0.14, 0.05], [0.06, 0.1], [-0.06, 0.1], [-0.14, 0.05]], 0.1), S[0], { at: [e * 0.45, 0.98, -0.16], to: S[1] });
    urn(b, e * 0.45, 1.07, -0.14, 0.13, S);
    for (const u of [0.3, 0.6]) urn(b, e * u, 1.0, -0.12, 0.12, S);
    // scrolls carry the nave down to the aisles
    b.add(G.extrude([[0, 0], [0.24, 0], [0.12, 0.07], [0.05, 0.17], [0, 0.3]], 0.12), S[0], { at: [e * 0.24, 1.02, -0.3], rot: [0, e > 0 ? 0 : Math.PI, 0], to: S[1] });
  }
  wall(b, 0, 0, -0.2, 0.46, 1.22, 0.36);
  portal(b, 0, 0.44, 1.14, -0.016, 0.22);
  for (const e of [-1, 1]) for (const v of [0.12, 0.62]) statue(b, e * 0.155, v, 0.03, 0.15, WHITE);
  cornice(b, 0, 1.25, -0.2, 0.46, 0.36, S, 0.045);
  // attic, coat of arms and clock, with Faith, Hope and Charity
  b.add(G.extrude([[-0.23, 0], [0.23, 0], [0.2, 0.06], [0.1, 0.11], [-0.1, 0.11], [-0.2, 0.06]], 0.14), S[0], { at: [0, 1.25, -0.12], to: S[1] });
  wall(b, 0, 1.32, -0.16, 0.24, 0.24, 0.2);
  b.add(G.cyl(0.085, 0.085, 0.03, 18), '#c8a050', { at: [0, 1.45, -0.06], rot: [Math.PI / 2, 0, 0] });
  b.add(G.cyl(0.07, 0.07, 0.03, 18), '#fff8e4', { at: [0, 1.45, -0.054], rot: [Math.PI / 2, 0, 0] });
  for (const [u, v, turn, l] of [[0, 0.022, 0, 0.05], [0.016, 0.004, 1.35, 0.036]]) b.add(pane(0.008, l), '#2c2622', { at: [u, 1.45 + v, -0.037], rot: [0, 0, turn] });
  cornice(b, 0, 1.58, -0.16, 0.24, 0.2, S, 0.03);
  statue(b, 0, 1.58, -0.14, 0.25, WHITE, 1);
  for (const e of [-1, 1]) statue(b, e * 0.19, 1.34, -0.1, 0.21, WHITE);
  b.add(G.cyl(0.005, 0.007, 0.5, 4, { base: true }), '#e8e4dc', { at: [0, 1.82, -0.18] });
}

function dome(b) {
  const z = -1.55;
  // the nave roof and the octagonal drum
  wall(b, 0, 0.9, -1.4, 0.72, 0.3, 1.4, S);
  b.add(G.cyl(0.4, 0.42, 0.36, 8, { base: true, open: true }), S[0], { at: [0.16, 1.16, z], rot: [0, Math.PI / 8, 0], to: S[1] });
  for (const i of [-1, 0, 1]) b.sub({ at: [0.16, 1.24, z], rot: [0, (i * Math.PI) / 4, 0] }, (p) => opening(p, 0, 0, 0.386, 0.14, 0.2, { arch: true, lit: i === 0, surround: S[1] }));
  b.add(G.cyl(0.44, 0.42, 0.04, 8), S[1], { at: [0.16, 1.53, z], rot: [0, Math.PI / 8, 0] });
  b.add(G.dome(0.4, 24, 7), '#d8c8a4', { at: [0.16, 1.54, z], scale: [1, 0.82, 1], to: '#fff6dc' });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    if (Math.cos(a) < -0.3) continue;
    const at = (e) => [0.16 + 0.405 * Math.cos(e) * Math.sin(a), 1.54 + 0.332 * Math.sin(e), z + 0.405 * Math.cos(e) * Math.cos(a)];
    b.add(G.tube([0, 0.4, 0.8, 1.2, 1.45].map(at), 0.012, 5, 4), '#8c6f54', { to: '#c8a478' });
  }
  b.add(G.cyl(0.085, 0.1, 0.24, 8, { base: true }), S[0], { at: [0.16, 1.85, z], to: S[1] });
  for (const i of [-1, 0, 1]) b.sub({ at: [0.16, 1.89, z], rot: [0, i * 0.8, 0] }, (p) => p.add(archPane(0.035, 0.15), '#ffc860', { at: [0, 0, 0.094], to: '#fff0b8', mat: 'glow' }));
  b.add(G.lathe([[0.12, 0], [0.1, 0.03], [0.06, 0.1], [0.025, 0.16], [0.015, 0.24]], 8), S[0], { at: [0.16, 2.08, z], to: '#fff6dc' });
  cross(b, 0.16, 2.3, z, 0.15);
}

export function cathedral(b) {
  slabOn(b, '#a8988c', 0.8, 0, 0.12, 4.5, 0.05, 1.5, '#d0c0ae'); // the atrium
  for (const e of [-1, 1]) tower(b, e * 0.98);
  middle(b);
  dome(b);
  for (let i = 0; i < 13; i++) {
    const x = -1.42 + i * 0.37;
    slabOn(b, S[0], x, 0.04, 0.84, 0.05, 0.17, 0.05, S[1]);
    if (i < 12) railing(b, x + 0.185, 0.06, 0.84, 0.32, 0.11, '#2a2f3a', 0.027);
  }
}
