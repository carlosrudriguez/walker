/**
 * The main entrance of Tivoli: a rusticated archway with paired columns and the
 * name board, a copper dome with its flagstaff, two side pavilions and bulbs
 * along every edge. The front stands on z = 0, centred, on y = 0. The name board
 * is a small painted panel of its own. Uses kit.js, ./parts.js and ../shared/.
 */
import { THREE, G, canvasTex } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { PAL, arched, balustrade, block, cornice, figure, finial, rod, urn } from './parts.js';
import { bulbs, halo } from './nimb.js';

const LOW = '#c8954a',
  HIGH = '#f8dfa4';
export const POLE = 2.5; // height of the flagstaff's top above y = 0

/** Wall with a round-headed passage, as an outline. */
function portal(W, H, w, h) {
  const r = w / 2,
    pts = [[W / 2, 0], [W / 2, H], [-W / 2, H], [-W / 2, 0], [-r, 0]];
  for (let i = 0; i <= 12; i++) pts.push([-r * Math.cos((i / 12) * Math.PI), h - r + r * Math.sin((i / 12) * Math.PI)]);
  return [...pts, [r, 0]];
}

export function gate(b) {
  clad(b, 'plaster', G.extrude(portal(1.3, 1.16, 0.62, 0.86), 0.42), LOW, { at: [0, 0, -0.21], to: HIGH });
  // the garden's gates stand open
  for (const e of [-1, 1]) {
    for (let k = 0; k < 5; k++) rod(b, [e * (0.29 - k * 0.028), 0.02, -0.05 - k * 0.055], [e * (0.29 - k * 0.028), 0.52, -0.05 - k * 0.055], 0.009, PAL.copperDark, { to: PAL.gold, seg: 4 });
    for (let k = 1; k < 8; k++) box(b, LOW, e * 0.48, k * 0.12, 0.004, 0.34, 0.012, 0.012, '#c4b088');
    // paired columns on a plinth
    box(b, LOW, e * 0.48, 0.05, 0.09, 0.36, 0.1, 0.2, HIGH);
    for (const u of [-0.09, 0.09]) {
      const x = e * 0.48 + u;
      b.add(G.lathe([[0.05, 0.1], [0.05, 0.13], [0.036, 0.15], [0.035, 0.5], [0.03, 0.78], [0.044, 0.81], [0.05, 0.86]], 9), LOW, { at: [x, 0, 0.1], to: HIGH });
      box(b, PAL.gold, x, 0.87, 0.1, 0.1, 0.03, 0.1, PAL.goldLight);
    }
    // the passage flanked by small lions of gilt bronze
    b.add(G.sphere(0.05, 8, 6), PAL.gold, { at: [e * 0.38, 0.13, 0.26], scale: [0.8, 0.9, 1.3], to: PAL.goldLight });
    b.add(G.sphere(0.036, 8, 6), PAL.gold, { at: [e * 0.38, 0.2, 0.3], to: PAL.goldLight });
    box(b, LOW, e * 0.38, 0.045, 0.26, 0.12, 0.09, 0.18, HIGH);
  }
  b.add(archPane(0.15, 0.17), PAL.gold, { at: [0, 0.8, 0.02], to: PAL.goldLight });
  halo(b, 0, 0.55, 0.024, 0.345, 17);
  cornice(b, 1.02, 1.32, 0.62, { z: -0.12, h: 0.12, low: LOW, high: HIGH });
  cornice(b, 1.34, 1.3, 0.44, { z: -0.21, h: 0.09, low: LOW, high: HIGH, teeth: 20 });
  bulbs(b, [-0.7, 1.035, 0.2], [0.7, 1.035, 0.2], 0.08);
  bulbs(b, [-0.68, 1.355, 0.03], [0.68, 1.355, 0.03], 0.08);
  for (const e of [-1, 1]) figure(b, e * 0.58, 1.34, -0.08, 0.95, PAL.copperDark, PAL.copperLight, { arm: 1, turn: e * 0.3 });
  // drum, dome and lantern
  b.sub({ at: [0, 1.34, -0.22] }, (p) => {
    clad(p, 'plaster', G.cyl(0.36, 0.38, 0.17, 16, { base: true }), LOW, { to: HIGH });
    for (let i = 0; i < 7; i++) p.sub({ rot: [0, -1.2 + i * 0.4, 0] }, (q) => arched(q, 0, 0.03, 0.07, 0.11, { z: 0.374, bars: 0, sill: false }));
    clad(p, 'copper', G.lathe([[0.41, 0], [0.395, 0.03], [0.375, 0.09], [0.32, 0.2], [0.22, 0.29], [0.1, 0.335]], 18), PAL.copper, { at: [0, 0.17, 0], to: PAL.copperLight, wrap: [3, 1] });
    for (let i = 0; i < 11; i++) {
      const a = -1.5 + i * 0.3;
      p.add(pane(0.03, 0.03), PAL.bulb, { at: [0.42 * Math.sin(a), 0.18, 0.42 * Math.cos(a)], rot: [0, a, 0], mat: 'glow' });
    }
    p.add(G.cyl(0.075, 0.09, 0.13, 8, { base: true }), LOW, { at: [0, 0.49, 0], to: HIGH });
    clad(p, 'copper', G.lathe([[0.12, 0], [0.09, 0.05], [0.03, 0.1], [0.015, 0.14]], 8), PAL.copper, { at: [0, 0.62, 0], to: PAL.copperLight });
    rod(p, [0, 0.74, 0], [0, POLE - 1.34, 0], 0.011, '#e8e4da', { to: '#ffffff' });
  });
  for (const e of [-1, 1]) {
    b.sub({ at: [e * 0.93, 0, -0.04] }, (p) => {
      block(p, 'plaster', 0, 0, -0.2, 0.52, 0.8, 0.4, LOW, HIGH);
      for (const u of [-0.12, 0.12]) arched(p, u, 0.14, 0.14, 0.42, { z: 0.002, key: true });
      cornice(p, 0.86, 0.52, 0.4, { z: -0.2, h: 0.08, low: LOW, high: HIGH });
      balustrade(p, -0.26, 0.26, 0.86, -0.02, 0.09, { low: LOW, high: HIGH });
      clad(p, 'copper', G.lathe([[0.34, 0], [0.3, 0.07], [0.17, 0.2], [0.05, 0.27], [0.03, 0.34]], 4), PAL.copper, { at: [0, 0.88, -0.22], rot: [0, Math.PI / 4, 0], to: PAL.copperLight });
      finial(p, 1.2, 0.026, 0.1, 0, -0.22);
      for (const u of [-1, 1]) urn(p, u * 0.24, 0.95, -0.02, 0.8, LOW, HIGH);
      bulbs(p, [-0.27, 0.875, 0.05], [0.27, 0.875, 0.05], 0.08);
      // a lamp and a tub of flowers
      box(p, '#b88a55', 0, 0.05, 0.09, 0.34, 0.1, 0.09, '#dcb27c');
      for (let k = 0; k < 9; k++) p.add(G.ico(0.024, 0), ['#d6453f', '#ffd84a', '#f7f2ea'][k % 3], { at: [-0.14 + k * 0.035, 0.115 + (k % 2) * 0.014, 0.09] });
    });
  }
  for (let k = 0; k < 2; k++) box(b, PAL.granite, 0, 0.012 + k * 0.022, 0.42 - k * 0.09, 1.1 - k * 0.1, 0.024, 0.22, PAL.graniteLight);
}

/** The name board, on its own panel: in place on the frieze of the gate. */
export function nameBoard() {
  const map = canvasTex(512, 96, (c, w, h) => {
    c.fillStyle = '#173f30';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#f0c24a';
    c.lineWidth = 6;
    c.strokeRect(7, 7, w - 14, h - 14);
    c.fillStyle = '#ffd860';
    c.font = 'bold 70px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.letterSpacing = '14px';
    c.fillText('TIVOLI', w / 2 + 7, h / 2 + 4);
  });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.19), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  board.position.set(0, 1.155, 0.03);
  return board;
}
