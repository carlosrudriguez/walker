/**
 * Frederik's Church, the Marble Church: a round nave with a temple front and a
 * ring of statues, a tall drum of columns and windows, and the great ribbed dome
 * of green copper with gilded frames round its oval lights. The portico faces
 * +z; the axis of the dome is x = z = 0, the ground y = 0.
 * Uses kit.js, ./parts.js and the shapes, skins and streets of ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, TAU, arched, figure, finial, ring, rod } from './parts.js';

const LOW = '#c0b8a8',
  HIGH = '#f8f1e2',
  JOINT = '#9c9484';
const R = 1.32, // the nave
  R2 = 0.98, // the drum
  BASE = 0.1,
  NAVE = 1.16,
  DRUM = BASE + NAVE + 0.16,
  DOME = DRUM + 0.98;

const round = (b, r, y, h, top = r) => clad(b, 'marble', G.cyl(top, r, h, 36, { base: true }), LOW, { at: [0, y, 0], to: HIGH });
const hoop = (b, r, y, h, out) => b.add(G.lathe([[r - 0.03, 0], [r + out * 0.5, h * 0.15], [r + out * 0.55, h * 0.45], [r + out, h * 0.55], [r + out, h * 0.95], [r - 0.06, h]], 36), LOW, { at: [0, y, 0], to: HIGH });

function column(b, x, z, h, r) {
  b.add(G.lathe([[r * 1.45, 0], [r * 1.45, h * 0.03], [r * 1.05, h * 0.055], [r, h * 0.1], [r * 0.88, h * 0.87], [r * 1.25, h * 0.93], [r * 1.5, h]], 8), LOW, { at: [x, 0, z], to: '#fffaf0' });
}

function portico(b) {
  b.sub({ at: [0, 0, R - 0.1] }, (p) => {
    for (let k = 0; k < 5; k++) box(p, PAL.granite, 0, 0.012 + k * 0.022, 0.42 - k * 0.05, 1.6 - k * 0.04, 0.024, 0.52, PAL.graniteLight);
    p.sub({ at: [0, BASE + 0.01, 0] }, (q) => {
      // three doors in deep shade behind six columns
      box(q, '#8f8678', 0, 0.44, 0.08, 1.3, 0.88, 0.2, '#c4bba9');
      for (const x of [-0.38, 0, 0.38]) {
        q.add(pane(0.2, 0.5), HIGH, { at: [x, 0.28, 0.184], ...FINE });
        q.add(pane(0.15, 0.45), '#2a221c', { at: [x, 0.26, 0.188], to: '#6e5138', ...FINE });
        q.add(pane(0.008, 0.45), '#c79a50', { at: [x, 0.26, 0.192], ...FINE });
        q.add(pane(0.2, 0.09), '#d9c58c', { at: [x, 0.64, 0.188], to: '#f4e6b4', ...FINE });
      }
      for (let i = 0; i < 6; i++) column(q, (i - 2.5) * 0.242, 0.44, 0.84, 0.045);
      for (const x of [-0.605, 0.605]) column(q, x, 0.24, 0.84, 0.045);
      box(q, LOW, 0, 0.885, 0.24, 1.42, 0.1, 0.54, HIGH);
      q.add(pane(1.2, 0.035), PAL.gold, { at: [0, 0.885, 0.514], to: PAL.goldLight, ...FINE });
      for (let i = 0; i < 26; i++) q.add(pane(0.026, 0.03), HIGH, { at: [(i - 12.5) * 0.054, 0.945, 0.516], ...FINE });
      box(q, HIGH, 0, 0.965, 0.25, 1.52, 0.03, 0.62);
      q.add(G.prism(1.5, 0.28, 0.6), LOW, { at: [0, 0.98, 0.25], to: HIGH });
      q.add(G.extrude([[-0.58, 0.03], [0.58, 0.03], [0, 0.235]], 0.01), JOINT, { at: [0, 0.98, 0.552], to: '#d4ccbc' });
      // carved figures in the pediment and on its corners
      for (const [x, s] of [[-0.34, 0.3], [-0.2, 0.42], [-0.07, 0.6], [0.07, 0.6], [0.2, 0.42], [0.34, 0.3]]) figure(q, x, 1.005, 0.56, s, LOW, '#ffffff', { arm: s > 0.5 ? 0.6 : 0 });
      for (const x of [-0.72, 0, 0.72]) figure(q, x, x ? 0.98 : 1.25, 0.46, 0.85, PAL.copperDark, PAL.copperLight, { arm: x ? 0.4 : 1, staff: !x });
    });
  });
}

function dome(b) {
  const rise = 1.06,
    shape = (k) => [R2 * 0.985 * Math.cos((k * Math.PI) / 2), rise * Math.sin((k * Math.PI) / 2)];
  b.sub({ at: [0, DOME, 0] }, (p) => {
    const g = G.lathe(Array.from({ length: 13 }, (_, i) => shape((i / 12) * 0.93)), 48);
    clad(p, 'copper', g, PAL.copper, { to: PAL.copperLight, wrap: [8, 2] });
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5) / 16) * TAU;
      if (Math.cos(a) < -0.12) continue;
      p.add(G.tube(Array.from({ length: 8 }, (_, k) => {
        const [u, v] = shape((k / 7) * 0.92);
        return [(u + 0.006) * Math.sin(a), v, (u + 0.006) * Math.cos(a)];
      }), 0.02, 9, 4), PAL.copper, { to: '#c8ecdd' });
    }
    // two rings of oval lights in gilded frames
    for (const [n, k, s, off] of [[16, 0.2, 1, 0], [16, 0.45, 0.72, 0]]) for (let i = 0; i < n; i++) {
      const a = ((i + off) / n) * TAU;
      if (Math.cos(a) < 0) continue;
      const [u, v] = shape(k),
        tilt = -((k * Math.PI) / 2);
      p.sub({ rot: [0, a, 0] }, (q) => q.sub({ at: [0, v, u], rot: [tilt, 0, 0], scale: s }, (m) => {
        m.add(G.torus(0.068, 0.019, 5, 12), PAL.gold, { at: [0, 0, 0.012], scale: [0.85, 1.15, 1], to: PAL.goldLight });
        m.add(G.sphere(0.064, 10, 5), '#1e4a42', { at: [0, 0, 0.002], scale: [0.85, 1.15, 0.24], to: '#7ab4a4' });
        m.add(G.prism(0.15, 0.05, 0.04), PAL.copper, { at: [0, 0.085, 0.02], to: PAL.copperLight });
      }));
    }
    // the lantern
    const y = rise * 0.985;
    p.add(G.lathe([[0.2, 0], [0.22, 0.02], [0.2, 0.05], [0.15, 0.06]], 16), PAL.gold, { at: [0, y, 0], to: PAL.goldLight });
    p.add(G.cyl(0.095, 0.1, 0.27, 10, { base: true }), '#24504a', { at: [0, y + 0.05, 0], to: '#7fb8aa' });
    ring(p, 8, 0.135, (q) => {
      q.add(G.cyl(0.016, 0.018, 0.27, 5, { base: true }), LOW, { at: [0, y + 0.05, 0], to: '#fffaf0' });
    }, { turn: 0.39 });
    p.add(G.lathe([[0.17, 0], [0.175, 0.03], [0.14, 0.05]], 14), LOW, { at: [0, y + 0.31, 0], to: HIGH });
    clad(p, 'copper', G.lathe([[0.155, 0], [0.145, 0.06], [0.09, 0.13], [0.04, 0.17], [0.03, 0.23]], 12), PAL.copper, { at: [0, y + 0.355, 0], to: PAL.copperLight });
    finial(p, y + 0.57, 0.05, 0.36);
    rod(p, [-0.066, y + 0.835, 0], [0.066, y + 0.835, 0], 0.012, PAL.gold, { to: PAL.goldLight, seg: 4 });
  });
}

export function marbleChurch(b) {
  b.add(G.cyl(R + 0.16, R + 0.2, BASE, 36, { base: true }), PAL.granite, { to: PAL.graniteLight });
  round(b, R, BASE, NAVE);
  hoop(b, R, BASE + 0.44, 0.05, 0.035);
  ring(b, 20, R, (p, i) => {
    arched(p, 0, BASE + 0.12, 0.13, 0.27, { z: 0.006, frame: HIGH, bars: 1 });
    arched(p, 0, BASE + 0.58, 0.17, 0.4, { z: 0.006, frame: HIGH, bars: 2, key: true });
  }, { from: 0, turn: Math.PI / 20 });
  ring(b, 20, R + 0.012, (p) => {
    box(p, LOW, 0, BASE + 0.8, 0, 0.08, 0.62, 0.05, HIGH);
    box(p, HIGH, 0, BASE + 1.1, 0.006, 0.11, 0.05, 0.06);
  }, { from: 0 });
  portico(b);
  hoop(b, R, BASE + NAVE - 0.05, 0.12, 0.09);
  // balustrade and the saints upon it
  b.add(G.cyl(R - 0.02, R - 0.02, 0.1, 36, { open: true }), JOINT, { at: [0, BASE + NAVE + 0.12, 0], to: HIGH });
  ring(b, 60, R - 0.015, (p) => p.add(pane(0.045, 0.085), HIGH, { at: [0, BASE + NAVE + 0.12, 0.004], ...FINE }), { from: 0 });
  hoop(b, R - 0.03, BASE + NAVE + 0.16, 0.04, 0.03);
  ring(b, 20, R - 0.02, (p, i) => figure(p, 0, BASE + NAVE + 0.2, 0, 0.95, '#8f9284', '#e8e2d2', { staff: i % 3 === 0, arm: i % 2 ? 0.7 : 0 }), { from: -0.1, turn: Math.PI / 20 });
  // the drum: columns between tall windows
  round(b, R2, DRUM - 0.12, 0.98);
  ring(b, 16, R2, (p) => {
    arched(p, 0, DRUM + 0.14, 0.17, 0.46, { z: 0.008, frame: HIGH, bars: 3, key: true });
    p.add(pane(0.15, 0.035), JOINT, { at: [0, DRUM + 0.055, 0.008], to: HIGH, ...FINE });
  }, { from: 0 });
  ring(b, 16, R2 + 0.045, (p) => {
    box(p, LOW, 0, DRUM + 0.02, 0, 0.13, 0.12, 0.11, HIGH);
    p.sub({ at: [0, DRUM + 0.08, 0] }, (q) => column(q, 0, 0, 0.62, 0.036));
    box(p, HIGH, 0, DRUM + 0.73, 0, 0.12, 0.05, 0.11);
  }, { from: -0.05, turn: Math.PI / 16 });
  hoop(b, R2, DRUM + 0.74, 0.13, 0.12);
  b.add(G.cyl(R2 * 0.985, R2 * 1.0, 0.12, 36, { base: true }), LOW, { at: [0, DRUM + 0.86, 0], to: HIGH });
  b.add(new THREE.CylinderGeometry(R2 + 0.012, R2 + 0.012, 0.05, 36, 1, true), PAL.gold, { at: [0, DRUM + 0.93, 0], to: PAL.goldLight });
  dome(b);
}
