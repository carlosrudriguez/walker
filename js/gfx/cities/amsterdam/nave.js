/**
 * The Westerkerk itself, running back from its tower: brick walls between
 * buttresses, tall windows with stone tracery, a steep slate roof with little
 * dormers, two gabled transepts and the shouldered west front. Local space:
 * the tower stands at the origin and the church runs towards -z.
 */
import { G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { archPane, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { coping, face } from './gables.js';
import { BRICK, BRICK_LIGHT, urn } from './westerkerk.js';

const SAND = '#cbb090',
  LIGHT = '#fff2dc',
  SLATE = '#3c4c66',
  SLATE_LIGHT = '#8496b0';
const HALF = 1.28, // of the width
  EAVES = 2.0,
  RIDGE = 3.5,
  START = -0.45,
  LENGTH = 5.4;

// A tall church window with two mullions that branch into the arch.
function great(b, x, y, w, h) {
  b.add(archPane(w + 0.1, h + 0.07), SAND, { at: [x, y - 0.03, 0.006], to: LIGHT });
  b.add(archPane(w, h), '#2c3646', { at: [x, y, 0.012], to: '#90a8c4' });
  for (const u of [-1 / 6, 1 / 6]) b.add(pane(0.018, h - w * 0.36), LIGHT, { at: [x + u * w, y + (h - w * 0.36) / 2, 0.018] });
  for (let v = 0.13; v < h - w * 0.5; v += 0.13) b.add(pane(w, 0.009), '#e8e0d2', { at: [x, y + v, 0.017] });
  b.add(G.torus(w * 0.17, 0.011, 4, 12), LIGHT, { at: [x, y + h - w * 0.36, 0.016] });
  box(b, SAND, x, y - 0.05, 0.03, w + 0.14, 0.04, 0.08, LIGHT);
}

function buttress(b, x, h) {
  clad(b, 'brick', G.box(0.17, h, 0.2), BRICK, { at: [x, h / 2, 0.06], to: BRICK_LIGHT });
  box(b, SAND, x, h * 0.5, 0.075, 0.2, 0.035, 0.22, LIGHT);
  b.add(G.box(0.2, 0.04, 0.25), SAND, { at: [x, h + 0.01, 0.06], rot: [0.4, 0, 0], to: LIGHT });
}

// The long side, as seen from outside with x running along the church.
function flank(b, s) {
  const bays = 6,
    dx = LENGTH / bays;
  for (let i = 0; i < bays; i++) {
    const x = s * (0.45 + (i + 0.5) * dx);
    if (i !== 1 && i !== 4) great(b, x, 0.42, 0.44, 1.28);
    buttress(b, s * (0.45 + i * dx), 1.72);
  }
  box(b, SAND, (s * (0.9 + LENGTH)) / 2, 0.09, 0.02, LENGTH, 0.18, 0.08, LIGHT);
  box(b, SAND, (s * (0.9 + LENGTH)) / 2, EAVES - 0.02, 0.05, LENGTH, 0.06, 0.14, LIGHT);
  box(b, SAND, (s * (0.9 + LENGTH)) / 2, EAVES - 0.12, 0.02, LENGTH, 0.035, 0.06, LIGHT);
}

function transept(b, z, s) {
  const w = 1.16,
    out = 0.42,
    rise = 1.05;
  b.sub({ at: [s * (HALF + out), 0, z], rot: [0, (s * Math.PI) / 2, 0] }, (p) => {
    const top = [[-w / 2, EAVES], [-w / 2, EAVES + 0.14], [-w * 0.4, EAVES + 0.14], [-w * 0.13, EAVES + rise * 0.82], [-w * 0.13, EAVES + rise], [w * 0.13, EAVES + rise], [w * 0.13, EAVES + rise * 0.82], [w * 0.4, EAVES + 0.14], [w / 2, EAVES + 0.14], [w / 2, EAVES]];
    clad(p, 'brick', face(top), BRICK, { to: BRICK_LIGHT });
    clad(p, 'brick', G.box(w - 0.02, EAVES, 1.0), BRICK, { at: [0, EAVES / 2, -0.52], to: BRICK_LIGHT });
    coping(p, top, { size: 0.036, low: SAND, high: LIGHT });
    great(p, 0, 0.45, 0.56, 1.36);
    p.add(G.cyl(0.15, 0.15, 0.02, 16), LIGHT, { at: [0, EAVES + 0.42, 0.01], rot: [Math.PI / 2, 0, 0] });
    p.add(G.cyl(0.115, 0.115, 0.02, 16), '#36445a', { at: [0, EAVES + 0.42, 0.016], rot: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 4; i++) p.add(pane(0.012, 0.22), LIGHT, { at: [0, EAVES + 0.42, 0.03], rot: [0, 0, (i * Math.PI) / 4] });
    box(p, SAND, 0, EAVES - 0.02, 0.02, w + 0.04, 0.05, 0.08, LIGHT);
    for (const e of [-1, 1]) {
      buttress(p, e * (w / 2 - 0.05), 1.8);
      urn(p, e * (w * 0.45), EAVES + 0.16, 0, 0.9);
    }
    urn(p, 0, EAVES + rise + 0.03, 0, 1);
    clad(p, 'slate', G.prism(w - 0.02, rise * 0.86, 1.7), SLATE, { at: [0, EAVES + 0.02, -0.9], to: SLATE_LIGHT });
    p.add(G.cyl(0.026, 0.026, 1.68, 6), '#8c98a8', { at: [0, EAVES + rise * 0.88, -0.9], rot: [Math.PI / 2, 0, 0] });
  });
}

export function nave(b) {
  const middle = START - LENGTH / 2,
    slope = Math.atan2(RIDGE - EAVES, HALF);
  clad(b, 'brick', G.box(HALF * 2, EAVES, LENGTH), BRICK, { at: [0, EAVES / 2, middle], to: BRICK_LIGHT });
  clad(b, 'slate', G.prism(HALF * 2 + 0.14, RIDGE - EAVES, LENGTH), SLATE, { at: [0, EAVES, middle], to: SLATE_LIGHT });
  b.add(G.cyl(0.034, 0.034, LENGTH, 6), '#9aa6b6', { at: [0, RIDGE, middle], rot: [Math.PI / 2, 0, 0] });
  for (const s of [-1, 1]) {
    b.sub({ at: [s * HALF, 0, 0], rot: [0, (s * Math.PI) / 2, 0] }, (p) => flank(p, s));
    for (const z of [START - 1.35, START - 4.05]) transept(b, z, s);
    // little triangular dormers on the slates
    for (const z of [-0.95, -2.75, -3.3, -5.3]) {
      const k = 0.36,
        x = s * HALF * (1 - k);
      b.sub({ at: [x, EAVES + (RIDGE - EAVES) * k, z], rot: [0, (s * Math.PI) / 2, 0] }, (p) => {
        p.add(G.prism(0.34, 0.3, 0.5), SLATE, { at: [0, -0.05, -0.12], to: '#a8b6c8' });
        p.add(G.extrude([[-0.12, 0], [0.12, 0], [0, 0.2]], 0.01), LIGHT, { at: [0, -0.02, 0.134] });
        p.add(G.extrude([[-0.08, 0], [0.08, 0], [0, 0.14]], 0.01), '#2c3646', { at: [0, 0, 0.14] });
      });
    }
    // snow rails along the slope
    b.add(G.box(0.02, 0.02, LENGTH - 0.1), '#a8b4c4', { at: [s * HALF * 0.86, EAVES + (RIDGE - EAVES) * 0.16 + 0.02, middle], rot: [0, 0, -s * slope] });
  }
  // west front: half gables that swing up behind the tower
  const top = [[-HALF, EAVES - 0.2], [-HALF, EAVES + 0.06], [-HALF * 0.86, EAVES + 0.08], [-HALF * 0.72, EAVES + 0.2], [-HALF * 0.6, EAVES + 0.45], [-HALF * 0.5, EAVES + 0.85], [HALF * 0.5, EAVES + 0.85], [HALF * 0.6, EAVES + 0.45], [HALF * 0.72, EAVES + 0.2], [HALF * 0.86, EAVES + 0.08], [HALF, EAVES + 0.06], [HALF, EAVES - 0.2]];
  b.sub({ at: [0, 0, START + 0.015] }, (p) => {
    clad(p, 'brick', face(top), BRICK, { to: BRICK_LIGHT });
    coping(p, top, { size: 0.05, low: SAND, high: LIGHT });
    for (const s of [-1, 1]) {
      great(p, s * 0.9, 0.62, 0.32, 1.0);
      buttress(p, s * (HALF - 0.07), 1.85);
      urn(p, s * (HALF - 0.07), EAVES + 0.1, 0.02, 1.1);
      box(p, SAND, s * 0.9, 0.09, 0.02, 0.76, 0.18, 0.08, LIGHT);
    }
  });
}
