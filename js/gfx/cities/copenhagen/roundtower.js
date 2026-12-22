/**
 * The Round Tower with its paired windows, the gilded rebus, the iron railing
 * and the domed observatory, and Trinitatis Church beside it. The axis of the
 * tower is x = z = 0, the ground y = 0; the church runs off along +x.
 * Uses kit.js, ./parts.js and the skins, shapes and streets of ../shared/.
 */
import { G } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, TAU, arched, block, cornice, ring, rod } from './parts.js';

const LOW = '#a87c4c',
  HIGH = '#ecd09a',
  SEAM = '#8a5c3c',
  R = 0.5,
  H = 2.36;

export function roundTower(b) {
  clad(b, 'brick', G.cyl(R, R + 0.025, H, 28, { base: true, open: true }), LOW, { to: HIGH });
  // eight flat piers, and between them pairs of round-headed windows climbing with the ramp
  ring(b, 8, R + 0.012, (p) => box(p, LOW, 0, H / 2, 0, 0.09, H, 0.035, '#f4dcaa'), { from: 0, turn: TAU / 16 });
  ring(b, 8, R + 0.012, (p, i) => {
    for (let k = 0; k < 6; k++) {
      const y = 0.2 + k * 0.36 + ((i + 2) % 8) * 0.03;
      if (y > H - 0.34) continue;
      p.add(archPane(0.24, 0.26), SEAM, { at: [0, y - 0.015, 0.006], to: '#c08c58', ...FINE });
      for (const e of [-1, 1]) arched(p, e * 0.053, y + 0.01, 0.07, 0.19, { z: 0.01, frame: '#f8e6c0', edge: 0.014, bars: 1, sill: false });
      box(p, PAL.sand, 0, y - 0.02, 0.018, 0.26, 0.024, 0.035, PAL.sandLight);
    }
  }, { from: 0.1 });
  // King Christian's rebus in gold
  b.sub({ at: [0, H - 0.27, R + 0.02] }, (p) => {
    p.add(pane(0.3, 0.17), '#7c2c24', { at: [0, 0, 0.004], to: '#a84434', ...FINE });
    p.add(G.torus(0.035, 0.01, 4, 10), PAL.gold, { at: [0.0, 0.0, 0.012], to: PAL.goldLight });
    for (const x of [-0.11, -0.075, 0.075, 0.11]) p.add(pane(0.014, 0.09), PAL.goldLight, { at: [x, 0, 0.008], ...FINE });
  });
  // the cornice, the platform and its wrought-iron rail
  b.add(G.lathe([[R, 0], [R + 0.05, 0.03], [R + 0.1, 0.05], [R + 0.11, 0.1], [R - 0.05, 0.1]], 28), PAL.sand, { at: [0, H, 0], to: PAL.sandLight });
  for (const y of [0.13, 0.27]) b.add(G.torus(R + 0.07, 0.009, 3, 28), PAL.iron, { at: [0, H + y, 0], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU;
    if (Math.cos(a) > -0.5) b.add(pane(0.008, 0.16), PAL.iron, { at: [(R + 0.07) * Math.sin(a), H + 0.2, (R + 0.07) * Math.cos(a)], rot: [0, a, 0], ...FINE });
  }
  // the observatory
  b.add(G.cyl(0.21, 0.23, 0.32, 14, { base: true }), PAL.sand, { at: [0, H + 0.1, 0], to: '#fff4da' });
  ring(b, 7, 0.222, (p) => arched(p, 0, H + 0.17, 0.07, 0.17, { z: 0.004, frame: '#fff4da', bars: 0, sill: false }));
  b.add(G.cyl(0.25, 0.23, 0.035, 14, { base: true }), PAL.sand, { at: [0, H + 0.41, 0], to: '#fff4da' });
  clad(b, 'copper', G.dome(0.235, 16, 7), PAL.copper, { at: [0, H + 0.44, 0], to: PAL.copperLight, wrap: [3, 1] });
  b.add(G.box(0.06, 0.03, 0.2), '#1c3c36', { at: [0, H + 0.61, 0.13], rot: [0.75, 0, 0] });
  rod(b, [0, H + 0.5, 0.04], [0, H + 0.72, 0.26], 0.026, '#c0a050', { r2: 0.032, to: PAL.goldLight, seg: 8 });
  // Trinitatis Church
  b.sub({ at: [1.72, 0, -0.18] }, (p) => {
    block(p, 'brick', 0, 0, -0.4, 2.5, 1.2, 0.8, LOW, HIGH);
    for (let i = 0; i < 7; i++) {
      const x = -1.02 + i * 0.34;
      arched(p, x, 0.26, 0.18, 0.74, { z: 0.002, frame: '#fff4da', bars: 4 });
      if (i < 6) box(p, LOW, x + 0.17, 0.52, 0.035, 0.07, 1.04, 0.09, HIGH);
    }
    cornice(p, 1.26, 2.5, 0.8, { z: -0.4, h: 0.09, low: PAL.sand, high: PAL.sandLight });
    clad(p, 'slate', G.prism(0.94, 0.72, 2.54), PAL.slate, { at: [0, 1.26, -0.4], rot: [0, Math.PI / 2, 0], to: PAL.slateLight });
    for (const x of [-0.7, 0, 0.7]) {
      box(p, PAL.sand, x, 1.46, -0.12, 0.13, 0.15, 0.18, PAL.sandLight);
      clad(p, 'slate', G.prism(0.19, 0.1, 0.24), PAL.slate, { at: [x, 1.53, -0.12], to: PAL.slateLight });
      p.add(pane(0.07, 0.08), '#2f3b4b', { at: [x, 1.46, -0.028], ...FINE });
    }
  });
}
