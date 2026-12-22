/**
 * The glass towers of Paseo de la Reforma that keep the landmarks company:
 * curtain walls that mirror the evening, framed in stone or steel, under one of
 * three roofs: a stepped crown with an aerial, a slanted blade, or a helipad.
 * None of them is a particular building or carries a name. They stand on y = 0
 * and face +z. Uses kit.js, ./parts.js and the skins of ./surfaces.js.
 */
import { THREE, G } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { slabOn } from './parts.js';

const TONES = [['#6c88b0', '#a8c4e4'], ['#4f7c80', '#98c8c0'], ['#8c7c98', '#d4bcc8'], ['#5c6890', '#b0a8d0']],
  FRAME = ['#a8a4a4', '#efe8de'];

export function office(b, { w, d = 1.1, h, tone = 0, crown = 0, fins = 0 }, rand) {
  const [low, high] = TONES[tone],
    foot = 0.34;
  // lobby on columns
  slabOn(b, '#3c3e48', 0, 0, -d / 2, w - 0.12, foot, d - 0.12);
  b.add(pane(w - 0.18, foot * 0.72), '#ffb84a', { at: [0, foot * 0.42, -0.055], to: '#ffe9a8', mat: 'glow' });
  for (let i = 0; i <= 5; i++) slabOn(b, FRAME[0], (i / 5 - 0.5) * (w - 0.08), 0, -0.04, 0.045, foot, 0.06, FRAME[1]);
  box(b, FRAME[1], 0, foot, -d / 2, w + 0.05, 0.05, d + 0.05);
  // the curtain wall
  const wall = h - foot,
    slant = crown === 1 ? 0.5 : 0;
  if (slant) {
    const g = G.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, wall - slant], [-w / 2, wall]], d);
    clad(b, 'cristal', g, low, { at: [0, foot, -d / 2], wrap: [1, 1], to: high });
    b.add(G.box(Math.hypot(w, slant) + 0.05, 0.05, d + 0.05), FRAME[0], { at: [0, h - slant / 2 + 0.01, -d / 2], rot: [0, 0, -Math.atan2(slant, w)], to: FRAME[1] });
  } else clad(b, 'cristal', G.box(w, wall, d), low, { at: [0, foot + wall / 2, -d / 2], wrap: [w / 1.15, wall / 1.2], to: high });
  // corner piers, vertical fins and a storey for the machinery
  for (const s of [-1, 1]) slabOn(b, FRAME[0], (s * w) / 2, foot, -0.01, 0.06, wall - (s > 0 ? slant : 0), 0.06, FRAME[1]);
  for (let i = 1; i < fins; i++) {
    const u = i / fins - 0.5;
    slabOn(b, FRAME[0], u * w, foot, 0.01, 0.022, wall - slant * (u + 0.5), 0.035, FRAME[1]);
  }
  const mid = foot + wall * 0.55;
  if (!slant) box(b, '#4c5060', 0, mid, -d / 2, w + 0.02, 0.09, d + 0.02);
  if (crown === 1) return;
  box(b, FRAME[1], 0, h, -d / 2, w + 0.05, 0.05, d + 0.05);
  if (crown === 0) {
    clad(b, 'cristal', G.box(w * 0.7, 0.26, d * 0.7), low, { at: [0, h + 0.14, -d / 2], wrap: [0.5, 0.25], to: high });
    box(b, FRAME[1], 0, h + 0.28, -d / 2, w * 0.74, 0.03, d * 0.74);
    slabOn(b, FRAME[0], 0, h + 0.29, -d / 2, w * 0.36, 0.13, d * 0.36, FRAME[1]);
    b.add(G.cyl(0.006, 0.014, 0.62, 5, { base: true }), '#e8e4dc', { at: [w * 0.08, h + 0.42, -d / 2] });
    b.add(G.ico(0.022, 1), '#ff4a34', { at: [w * 0.08, h + 1.04, -d / 2], mat: 'glow' });
  } else {
    slabOn(b, '#7c7a80', -w * 0.22, h + 0.02, -d * 0.72, w * 0.3, 0.17, d * 0.3, '#b8b4b4');
    for (let i = 0; i < 2; i++) b.add(G.cyl(0.05, 0.05, 0.03, 9), '#4c4e58', { at: [-w * 0.3 + i * 0.14, h + 0.2, -d * 0.72] });
    b.add(G.cyl(0.3, 0.28, 0.05, 22), '#605e68', { at: [w * 0.12, h + 0.12, -d * 0.45], to: '#a09c9c' });
    b.add(new THREE.RingGeometry(0.21, 0.245, 22), '#ffd040', { at: [w * 0.12, h + 0.148, -d * 0.45], rot: [-Math.PI / 2, 0, 0] });
    for (const [u, l, m] of [[-0.06, 0.028, 0.2], [0.06, 0.028, 0.2], [0, 0.11, 0.03]]) b.add(pane(l, m), '#fff8ea', { at: [w * 0.12 + u, h + 0.149, -d * 0.45], rot: [-Math.PI / 2, 0, 0] });
  }
  if (rand() < 0.5) b.add(G.cyl(0.005, 0.01, 0.34, 4, { base: true }), '#e8e4dc', { at: [-w * 0.4, h, -d * 0.3] });
}
