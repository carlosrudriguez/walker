import { Bake, G } from '../kit.js';
import { box, drum, beam, stone, ink, blocks, horizon, promenade, tracks } from './streets.js';

export default {
  env: {
    skyTop: '#473694',
    skyBottom: '#ffab9c',
    ground: '#827693',
    night: 0.68,
    wet: 0.64,
    sun: { color: '#f8c0af', intensity: 1.48, dir: [-0.44, 1, 0.42] },
    hemi: { sky: '#c7baff', ground: '#9c829b', intensity: 1.32 },
    fog: { color: '#e6b9e7', amount: 0.23 },
  },
  backdrop: horizon(),
  field: tracks,
  build() {
    const b = new Bake(),
      sand = '#e3bd81',
      bronze = '#49776b';
    blocks(b, ['#847381', '#8d796a', '#a68078'], null, true);
    // Six columns and the Quadriga on the Brandenburg Gate.
    for (let i = 0; i < 6; i++) {
      const x = 4.99 + i * 0.57 + (i > 2 ? 0.17 : 0);
      for (const z of [-1.9, -2.69]) {
        drum(b, sand, x, 0.14, z, 0.135, 1.98, 0.109);
        for (const y of [0.14, 2.02]) box(b, stone, x, y, z, 0.35, 0.16, 0.34);
      }
      box(b, '#ffd283', x, 0.23, -1.74, 0.225, 0.07, 0.07, null, 'glow');
    }
    for (const [w, h, y, c] of [
      [3.73, 0.23, 2.19, stone],
      [3.88, 0.13, 2.37, sand],
      [3.5, 0.26, 2.55, sand],
      [3.82, 0.12, 2.74, stone],
      [1.83, 0.24, 2.91, sand],
    ]) {
      box(b, c, 6.5, y, -2.3, w, h, 1.36);
    }
    for (let i = -7; i <= 7; i++) box(b, '#ffce7a', 6.5 + i * 0.218, 2.55, -1.61, 0.064, 0.17, 0.044, null, 'glow');
    for (const x of [5.89, 6.22, 6.78, 7.11]) {
      b.add(G.ico(0.155, 1), bronze, { at: [x, 3.32, -2.22], scale: [0.85, 1, 1.85] });
      beam(b, bronze, [x, 3.28, -2.02], [x, 3.62, -1.97], 0.083);
      b.add(G.ico(0.108, 1), bronze, { at: [x, 3.64, -1.9], scale: [0.85, 1, 1.4] });
      for (const side of [-1, 1]) beam(b, bronze, [x + side * 0.08, 3.05, -2], [x + side * 0.06, 3.32, -2.1], 0.039);
    }
    drum(b, bronze, 6.5, 3, -2.16, 0.16, 0.91, 0.036);
    b.add(G.torus(0.2, 0.039, 5, 16), bronze, { at: [6.5, 3.93, -2.12] });
    // Glass Reichstag dome with ribs.
    box(b, sand, 2.57, 0.98, -3.23, 3.74, 1.75, 1.93);
    for (const x of [1.12, 4.02]) {
      box(b, sand, x, 1.27, -3.16, 0.78, 2.33, 2.12);
      box(b, stone, x, 2.47, -3.16, 0.96, 0.15, 2.24);
      for (const u of [-0.19, 0, 0.19]) box(b, ink, x + u, 1.58, -2.08, 0.12, 1.08, 0.06);
    }
    for (let i = 0; i < 7; i++) box(b, stone, 1.69 + 0.29 * i, 1, -2.15, 0.13, 1.73, 0.38);
    b.add(G.dome(1.08, 18, 9), '#739ebf', { at: [2.57, 1.84, -3.15], mat: 'glass' });
    for (let i = 0; i < 8; i++)
      b.add(G.torus(1.1, 0.023, 4, 18, Math.PI), stone, { at: [2.57, 1.84, -3.15], rot: [0, (i * Math.PI) / 8, 0] });
    // Fernsehturm and a club entrance with an illuminated equaliser.
    drum(b, stone, 9.42, 0.13, -2.39, 0.235, 3.3, 0.082);
    b.add(G.sphere(0.43, 16, 10), '#b0afc2', { at: [9.42, 3.54, -2.39], mat: 'metal' });
    drum(b, '#ffce58', 9.42, 3.49, -2.39, 0.434, 0.07);
    for (let i = 0; i < 8; i++) drum(b, i % 2 ? stone : '#d4324f', 9.42, 3.95 + i * 0.141, -2.39, 0.055, 0.148);
    box(b, '#573340', 11.2, 1.21, -2.46, 2.35, 2.15, 1.61);
    b.add(G.prism(2.48, 0.78, 1.77), '#763947', { at: [11.2, 2.28, -2.46] });
    box(b, '#ff47db', 11.2, 0.65, -1.64, 1.28, 1.1, 0.08, null, 'glow');
    box(b, ink, 11.2, 0.6, -1.59, 1.13, 1.04, 0.04);
    for (let i = -4; i <= 4; i++)
      box(b, '#f782ff', 11.2 + i * 0.135, 1.73, -1.6, 0.063, 0.25 + 0.54 * Math.abs(Math.cos(i * 1.17)), 0.04, null, 'glow');
    box(b, '#8dbbdd', 9.14, 0.43, -1.36, 2.12, 0.62, 0.12);
    for (let i = 0; i < 21; i++)
      b.add(G.box(0.115, 0.38, 0.026), ['#f65d61', '#f7c949', '#4339a9'][i % 3], {
        at: [8.2 + i * 0.094, 0.43 + 0.09 * Math.sin(i), -1.28],
        rot: [0, 0, 0.5 * Math.sin(i)],
      });
    promenade(b);
    return { object: b.build() };
  },
};
