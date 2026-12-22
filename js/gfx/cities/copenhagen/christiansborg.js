/**
 * Christiansborg Palace: long granite wings under copper roofs, the arched
 * gateway with its pediment and royal arms, and the tallest tower in the city
 * with its crowned copper spire. The front stands on z = 0, centred, on y = 0.
 * Uses kit.js, ./parts.js and the shapes, skins, roofs and streets of ../shared/.
 */
import { G } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { hipped } from '../shared/roofs.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, arched, balustrade, block, cornice, crown, figure, rod, sash, spire, urn } from './parts.js';

const LOW = '#b8ae9f',
  HIGH = '#ece4d4',
  DARK = '#968c7e';

function storeys(b, x0, x1, z, n) {
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w;
    arched(b, x, 0.12, w * 0.5, 0.25, { z, frame: HIGH, bars: 1 });
    sash(b, x, 0.66, w * 0.46, 0.32, { z, frame: HIGH, head: 0.026 });
    b.add(pane(w * 0.62, 0.03), DARK, { at: [x, 0.875, z + 0.008], ...FINE });
    sash(b, x, 1.02, w * 0.46, 0.2, { z, frame: HIGH, rows: 2 });
    if (i) b.add(G.box(0.036, 0.72, 0.03), LOW, { at: [x - w / 2, 0.8, z + 0.008], to: '#fff8ea' });
  }
  for (let k = 1; k < 5; k++) b.add(pane(x1 - x0, 0.007), DARK, { at: [(x0 + x1) / 2, k * 0.085, z + 0.003], ...FINE });
  box(b, LOW, (x0 + x1) / 2, 0.44, z + 0.01, x1 - x0, 0.034, 0.05, HIGH);
}
function copperRoof(b, x, w, d, y, h, z) {
  clad(b, 'copper', hipped(w + 0.1, d + 0.1, h, h * 1.1), PAL.copper, { at: [x, y, z], to: PAL.copperLight });
}

function tower(b) {
  const w = 0.72;
  block(b, 'marble', 0, 0, 0, w, 1.42, w, LOW, HIGH);
  for (const a of [0, -Math.PI / 2, Math.PI / 2]) b.sub({ rot: [0, a, 0] }, (p) => p.sub({ at: [0, 0, w / 2] }, (q) => {
    for (const e of [-1, 1]) {
      box(q, LOW, e * (w / 2 - 0.05), 0.72, 0.008, 0.1, 1.42, 0.05, HIGH);
      arched(q, e * 0.115, 0.7, 0.15, 0.56, { frame: HIGH, bars: 0, low: '#2c2a2c', high: '#6c6260' });
      for (let k = 0; k < 7; k++) q.add(pane(0.14, 0.012), '#a89c8a', { at: [e * 0.115, 0.75 + k * 0.06, 0.014], ...FINE });
    }
    // the clock
    box(q, LOW, 0, 0.62, 0.01, 0.52, 0.03, 0.05, HIGH);
    q.add(G.cyl(0.15, 0.15, 0.02, 18), PAL.gold, { at: [0, 0.44, 0.012], rot: [Math.PI / 2, 0, 0], to: PAL.goldLight });
    q.add(G.cyl(0.125, 0.125, 0.02, 18), '#fff8e8', { at: [0, 0.44, 0.02], rot: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 12; i++) q.add(pane(0.009, 0.022), PAL.iron, { at: [Math.sin((i * Math.PI) / 6) * 0.105, 0.44 + Math.cos((i * Math.PI) / 6) * 0.105, 0.032], rot: [0, 0, (-i * Math.PI) / 6], ...FINE });
    for (const [t, l] of [[0.95, 0.085], [-0.4, 0.06]]) q.add(pane(0.014, l), PAL.iron, { at: [(Math.sin(t) * l) / 2, 0.44 + (Math.cos(t) * l) / 2, 0.034], rot: [0, 0, -t], ...FINE });
  }));
  cornice(b, 1.5, w, w, { h: 0.1, out: 0.07, low: LOW, high: HIGH });
  for (const a of [0, -Math.PI / 2, Math.PI / 2]) b.sub({ rot: [0, a, 0] }, (p) => balustrade(p, -0.38, 0.38, 1.5, 0.38, 0.1, { low: LOW, high: HIGH, piers: 2 }));
  for (const x of [-1, 1]) for (const z of [-1, 1]) urn(b, x * 0.36, 1.61, z * 0.36, 1.1, LOW, HIGH);
  b.sub({ at: [0, 1.5, 0] }, (p) => {
    // a recessed stage before the spire
    block(p, 'marble', 0, 0, 0, 0.52, 0.34, 0.52, LOW, HIGH);
    for (const a of [0, -Math.PI / 2, Math.PI / 2]) p.sub({ rot: [0, a, 0] }, (q) => {
      for (const u of [-0.13, 0, 0.13]) arched(q, u, 0.07, 0.075, 0.2, { z: 0.262, frame: HIGH, bars: 0, sill: false });
    });
    cornice(p, 0.4, 0.52, 0.52, { h: 0.07, low: LOW, high: HIGH });
    p.sub({ at: [0, 0.4, 0] }, (q) => {
      spire(q, 0.28, 1.42, { sides: 4 });
      // three crowns on the needle
      crown(q, 0, 0.84, 0, 0.1);
      crown(q, 0, 1.03, 0, 0.078);
      crown(q, 0, 1.2, 0, 0.058);
    });
  });
}

export function christiansborg(b) {
  block(b, 'marble', 0, 0, -0.55, 4.5, 1.2, 1.0, LOW, HIGH);
  for (const e of [-1, 1]) {
    storeys(b, e < 0 ? -1.72 : 0.62, e < 0 ? -0.62 : 1.72, -0.05, 6);
    copperRoof(b, e * 1.2, 1.7, 1.0, 1.28, 0.36, -0.55);
    for (const x of [0.95, 1.35]) {
      box(b, LOW, e * x, 1.4, -0.12, 0.15, 0.17, 0.2, HIGH);
      sash(b, e * x, 1.4, 0.09, 0.11, { z: -0.018, rows: 2, sill: false });
      clad(b, 'copper', G.prism(0.2, 0.1, 0.26), PAL.copper, { at: [e * x, 1.485, -0.12], to: PAL.copperLight });
    }
    box(b, '#8c5440', e * 1.15, 1.72, -0.58, 0.16, 0.26, 0.12, '#b57557');
    // the end pavilions
    b.sub({ at: [e * 2.05, 0, 0.06] }, (p) => {
      block(p, 'marble', 0, 0, -0.6, 0.72, 1.3, 1.2, LOW, HIGH);
      storeys(p, -0.32, 0.32, 0.002, 3);
      cornice(p, 1.38, 0.72, 1.2, { z: -0.6, h: 0.1, low: LOW, high: HIGH, teeth: 14 });
      copperRoof(p, 0, 0.72, 1.2, 1.38, 0.4, -0.6);
      for (const u of [-0.3, 0.3]) urn(p, u, 1.38, 0.0, 1, LOW, HIGH);
    });
  }
  cornice(b, 1.28, 4.4, 1.0, { z: -0.55, h: 0.1, low: LOW, high: HIGH });
  // the gateway under the tower
  b.sub({ at: [0, 0, 0.14] }, (p) => {
    block(p, 'marble', 0, 0, -0.6, 1.16, 1.36, 1.2, LOW, HIGH);
    for (const [w, h, low, high] of [[0.42, 0.62, LOW, HIGH], [0.33, 0.56, '#2a2422', '#6a5a4c']]) p.add(archPane(w, h), low, { at: [0, 0, w > 0.4 ? 0.004 : 0.008], to: high, ...FINE });
    for (let k = -2; k <= 2; k++) p.add(pane(0.012, 0.42), '#4c5a50', { at: [k * 0.06, 0.21, 0.012], to: PAL.gold, ...FINE });
    for (const e of [-1, 1]) {
      arched(p, e * 0.38, 0.1, 0.16, 0.34, { z: 0.002, frame: HIGH });
      for (const u of [0.2, 0.55]) rod(p, [e * u, 0.6, 0.035], [e * u, 1.26, 0.035], 0.034, LOW, { r2: 0.028, to: '#fff8ea', seg: 7 });
    }
    for (const u of [-0.38, 0, 0.38]) arched(p, u, 0.68, 0.19, 0.46, { z: 0.002, frame: HIGH, key: true });
    box(p, LOW, 0, 0.62, 0.02, 1.2, 0.04, 0.08, HIGH);
    cornice(p, 1.44, 1.16, 1.2, { z: -0.6, h: 0.12, low: LOW, high: HIGH, teeth: 20 });
    p.add(G.prism(1.26, 0.3, 0.34), LOW, { at: [0, 1.44, -0.1], to: HIGH });
    p.add(G.extrude([[-0.46, 0.035], [0.46, 0.035], [0, 0.245]], 0.02), DARK, { at: [0, 1.44, 0.07], to: '#c4b9a8' });
    // the royal arms, with a crown and two supporters
    p.add(G.cyl(0.075, 0.075, 0.03, 10), PAL.gold, { at: [0, 1.54, 0.09], rot: [Math.PI / 2, 0, 0], to: PAL.goldLight });
    crown(p, 0, 1.63, 0.09, 0.05);
    for (const e of [-1, 1]) figure(p, e * 0.16, 1.46, 0.09, 0.62, LOW, HIGH);
    for (const u of [-0.62, 0, 0.62]) figure(p, u, u ? 1.44 : 1.73, -0.02, u ? 0.95 : 0.6, PAL.copperDark, PAL.copperLight, { arm: u ? 0 : 1, staff: !u });
    // riders' steps, lamps
    for (let k = 0; k < 2; k++) box(p, PAL.granite, 0, 0.015 + k * 0.02, 0.12 - k * 0.05, 1.3 - k * 0.1, 0.022, 0.2, PAL.graniteLight);
  });
  b.sub({ at: [0, 1.5, -0.62] }, tower);
}
