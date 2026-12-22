/**
 * The Church of Our Saviour: a brick tower banded with sandstone, the four
 * evangelists, a dark octagon with gilded clocks, and the spire climbed on the
 * outside by a gold-railed stair that winds up anticlockwise to the globe and
 * the figure of Christ. The nave stands behind. The front of the tower is on
 * z = 0, centred, on y = 0. Uses kit.js, ./parts.js and ../shared/.
 */
import { G } from '../../kit.js';
import { archPane, pane, sweep } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { hipped } from '../shared/roofs.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, TAU, arched, block, cornice, figure, rod } from './parts.js';

const W = 1.16,
  H = 2.36,
  STONE = PAL.sand,
  PALE = PAL.sandLight,
  BLACK = '#17191d',
  GREY = '#4e545e';
const OCT = H + 0.12,
  SPIRE = OCT + 0.72,
  TALL = 1.62;

function face(b, main) {
  if (main) {
    // the sandstone portal
    box(b, STONE, 0, 0.32, 0.03, 0.5, 0.64, 0.08, PALE);
    b.add(G.prism(0.6, 0.15, 0.12), STONE, { at: [0, 0.64, 0.04], to: PALE });
    b.add(archPane(0.28, 0.5), '#2c1c14', { at: [0, 0.02, 0.074], to: '#7a5236', ...FINE });
    b.add(pane(0.01, 0.42), PAL.gold, { at: [0, 0.23, 0.078], ...FINE });
    for (const e of [-1, 1]) rod(b, [e * 0.2, 0, 0.09], [e * 0.2, 0.6, 0.09], 0.026, STONE, { to: PALE, seg: 7 });
    figure(b, 0, 0.72, 0.09, 0.7, STONE, PALE, { arm: 0.6 });
  } else arched(b, 0, 0.14, 0.2, 0.46, { frame: STONE });
  arched(b, 0, 0.94, 0.26, 0.6, { frame: PALE, bars: 3, key: true });
  // the belfry behind its louvres
  arched(b, 0, 1.68, 0.32, 0.56, { frame: PALE, bars: 0, low: '#1c1714', high: '#4c3c30', key: true });
  for (let k = 0; k < 7; k++) b.add(G.box(0.3, 0.018, 0.03), '#6c5844', { at: [0, 1.72 + k * 0.062, 0.02], rot: [0.5, 0, 0], to: '#b89c7c', ...FINE });
  for (const e of [-1, 1]) {
    arched(b, e * 0.33, 1.78, 0.08, 0.34, { frame: PALE, bars: 0, sill: false });
    arched(b, e * 0.33, 1.02, 0.08, 0.42, { frame: PALE, bars: 0, sill: false });
  }
}

function octagon(b) {
  const turn = Math.PI / 8;
  b.add(G.cyl(0.5, 0.57, 0.1, 8, { base: true }), BLACK, { at: [0, OCT, 0], rot: [0, turn, 0], to: GREY, mat: 'paint' });
  b.add(G.cyl(0.47, 0.49, 0.5, 8, { base: true }), BLACK, { at: [0, OCT + 0.1, 0], rot: [0, turn, 0], to: '#3b4049', mat: 'paint' });
  for (const a of [0, -Math.PI / 4, Math.PI / 4, -Math.PI / 2, Math.PI / 2]) b.sub({ rot: [0, a, 0] }, (p) => p.sub({ at: [0, OCT + 0.35, 0.448] }, (q) => {
    if (Math.abs(Math.abs(a) - Math.PI / 4) < 0.1) {
      // a dark arch with a gilt frame between the clocks
      q.add(archPane(0.2, 0.36), PAL.gold, { at: [0, -0.18, 0.004], to: PAL.goldLight, ...FINE });
      q.add(archPane(0.155, 0.325), '#0d0e11', { at: [0, -0.17, 0.008], to: '#2c323c', ...FINE });
      return;
    }
    q.add(G.torus(0.158, 0.02, 5, 22), PAL.gold, { at: [0, 0, 0.012], to: PAL.goldLight, mat: 'spark' });
    q.add(G.cyl(0.15, 0.15, 0.01, 22), '#15171b', { at: [0, 0, 0.01], rot: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 12; i++) q.add(pane(i % 3 ? 0.012 : 0.018, 0.034), PAL.goldLight, { at: [Math.sin((i / 12) * TAU) * 0.118, Math.cos((i / 12) * TAU) * 0.118, 0.02], rot: [0, 0, (-i / 12) * TAU], ...FINE });
    for (const [t, l] of [[0.95, 0.11], [-0.4, 0.075]]) q.add(pane(0.017, l), '#ffeb9c', { at: [(Math.sin(t) * l) / 2, (Math.cos(t) * l) / 2, 0.024], rot: [0, 0, -t], ...FINE });
  }));
  const bars = (y0, y1, r0, r1, r, mat) => {
    for (let i = 0; i < 8; i++) {
      const a = turn + (i / 8) * TAU;
      if (Math.cos(a) > -0.4) rod(b, [Math.sin(a) * r0, y0, Math.cos(a) * r0], [Math.sin(a) * r1, y1, Math.cos(a) * r1], r, PAL.gold, { to: PAL.goldLight, seg: 4, mat });
    }
  };
  bars(OCT + 0.1, OCT + 0.6, 0.5, 0.482, 0.018);
  for (const [y, r] of [[OCT + 0.11, 0.52], [OCT + 0.61, 0.52]]) b.add(G.torus(r, 0.02, 4, 8), PAL.gold, { at: [0, y, 0], rot: [Math.PI / 2, 0, turn + Math.PI / 2], to: PAL.goldLight });
  b.add(G.cyl(0.55, 0.5, 0.05, 8, { base: true }), BLACK, { at: [0, OCT + 0.61, 0], rot: [0, turn, 0], to: GREY, mat: 'paint' });
  // the platform and its gilded railing
  b.add(G.torus(0.53, 0.012, 4, 8), PAL.gold, { at: [0, SPIRE + 0.05, 0], rot: [Math.PI / 2, 0, turn + Math.PI / 2], to: PAL.goldLight });
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU;
    if (Math.cos(a) > 0) b.add(pane(0.011, 0.11), PAL.goldLight, { at: [Math.sin(a) * 0.505, SPIRE - 0.005, Math.cos(a) * 0.505], rot: [0, a, 0], ...FINE });
  }
}

function stair(b) {
  const TURNS = 4,
    N = TURNS * 14,
    cone = (y) => 0.375 - (y / TALL) * 0.325,
    steps = [],
    rail = [];
  b.add(G.cyl(0.05, 0.375, TALL, 16, { base: true }), BLACK, { at: [0, SPIRE - 0.04, 0], to: GREY, mat: 'paint' });
  for (let i = 0; i <= N; i++) {
    const u = i / N,
      a = u * TURNS * TAU + 0.6,
      y = 0.04 + u * (TALL - 0.16),
      r = cone(y) + 0.02,
      t = 0.068 * (1 - u * 0.62);
    steps.push([Math.cos(a) * r, SPIRE + y, -Math.sin(a) * r, t, t * 0.62]);
    const q = r + t * 0.92;
    rail.push([Math.cos(a) * q, SPIRE + y + 0.085 - u * 0.035, -Math.sin(a) * q, 0.0135 - u * 0.005]);
    if (Math.sin(a) < 0.15) {
      // balusters, and the edge of each step
      rod(b, [Math.cos(a) * q, SPIRE + y + 0.0, -Math.sin(a) * q], [Math.cos(a) * q, SPIRE + y + 0.085 - u * 0.035, -Math.sin(a) * q], 0.006, PAL.gold, { to: PAL.goldLight, seg: 3, mat: 'fine' });
      const w = a + (0.5 * TURNS * TAU) / N,
        s = q + 0.004;
      rod(b, [Math.cos(w) * s, SPIRE + y - 0.006, -Math.sin(w) * s], [Math.cos(w) * s, SPIRE + y + 0.082 - u * 0.035, -Math.sin(w) * s], 0.004, PAL.goldLight, { seg: 3, mat: 'fine' });
    }
  }
  b.add(sweep(steps, 6), '#24272d', { to: '#626874', mat: 'paint' });
  b.add(sweep(rail, 4), PAL.gold, { to: PAL.goldLight });
  // the globe and the risen Christ with his banner
  const top = SPIRE + TALL - 0.04;
  b.add(G.sphere(0.1, 14, 10), PAL.gold, { at: [0, top + 0.06, 0], to: PAL.goldLight });
  b.add(G.torus(0.101, 0.008, 4, 16), '#fff0b0', { at: [0, top + 0.06, 0], rot: [Math.PI / 2, 0, 0] });
  figure(b, 0, top + 0.14, 0, 1.2, PAL.gold, PAL.goldLight, { arm: 0.9 });
  rod(b, [0.092, top + 0.16, 0.02], [0.092, top + 0.56, 0.02], 0.007, PAL.goldLight, { seg: 4 });
  b.add(G.extrude([[0, 0], [0.13, 0.012], [0.09, 0.04], [0.13, 0.068], [0, 0.08]], 0.008), PAL.gold, { at: [0.096, top + 0.46, 0.02], to: PAL.goldLight });
}

function nave(b) {
  b.sub({ at: [0.55, 0, -W - 0.95] }, (p) => {
    block(p, 'brick', 0, 0, 0, 2.5, 1.36, 1.9, '#7c3a28', PAL.brickLight);
    cornice(p, 1.46, 2.5, 1.9, { h: 0.1, low: STONE, high: PALE });
    clad(p, 'slate', hipped(2.62, 2.02, 0.72, 0.4), '#2b3038', { at: [0, 1.46, 0], to: '#666e7a' });
    p.sub({ at: [0, 0, 0.952] }, (q) => {
      for (const e of [-1, 1]) {
        arched(q, e * 0.92, 0.3, 0.24, 0.84, { frame: PALE, bars: 4, key: true });
        box(q, STONE, e * 1.2, 0.68, 0.012, 0.09, 1.36, 0.05, PALE);
        box(q, STONE, e * 0.66, 0.68, 0.012, 0.09, 1.36, 0.05, PALE);
      }
    });
  });
}

export function saviour(b) {
  nave(b);
  b.sub({ at: [0, 0, -W / 2] }, (p) => {
    box(p, PAL.granite, 0, 0.03, 0, W + 0.2, 0.06, W + 0.2, PAL.graniteLight);
    block(p, 'brick', 0, 0.06, 0, W, H - 0.06, W, '#7c3a28', PAL.brickLight);
    for (const x of [-1, 1]) for (const z of [-1, 1]) block(p, 'brick', x * (W / 2 - 0.055), 0.06, z * (W / 2 - 0.055), 0.17, H - 0.06, 0.17, PAL.brick, '#d08a68');
    for (const y of [0.84, 1.62]) {
      box(p, STONE, 0, y, 0, W + 0.12, 0.05, W + 0.12, PALE);
      box(p, STONE, 0, y - 0.045, 0, W + 0.08, 0.03, W + 0.08, PALE);
    }
    for (const a of [0, -Math.PI / 2, Math.PI / 2]) p.sub({ rot: [0, a, 0] }, (q) => q.sub({ at: [0, 0, W / 2 + 0.002] }, (f) => face(f, a === 0)));
    cornice(p, H + 0.1, W, W, { h: 0.13, out: 0.1, low: STONE, high: PALE, teeth: 18 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) figure(p, x * 0.55, H + 0.1, z * 0.55, 1.05, '#4c5e50', '#a9c0a4', { staff: true, arm: 0.4, turn: x * 0.4 });
    octagon(p);
    stair(p);
  });
}
