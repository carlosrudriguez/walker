/**
 * The Opera House on its island in the harbour: the bowed foyer of steel rings
 * and glass round the maple shell of the auditorium, limestone wings, the vast
 * thin roof flying out over the water and the metal fly tower above it. The
 * island's front edge is z = 0; y = 0 is the water. Uses kit.js, ./parts.js and
 * the shapes, skins, people and streets of ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { person } from '../shared/people.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, rod } from './parts.js';

export const DECK = 0.2;
const STONE = '#cdb88a',
  STONE_LIGHT = '#f8ecca',
  STEEL = '#39444e',
  STEEL_LIGHT = '#8d9ba6',
  ROOF = DECK + 0.98;

const FOYER = 1.22, // half the width of the glass
  DEPTH = 0.62;
/** A point on the bowed glass at angle a (0 faces the viewer), at height k of 1. */
function bow(a, k, lift = 0) {
  const r = 0.9 + 0.13 * Math.sin(Math.min(1, k * 1.15) * Math.PI * 0.62) + lift;
  return [Math.sin(a) * FOYER * r, DECK + 0.02 + k * 0.94, -1.02 + Math.cos(a) * DEPTH * r];
}
function ribbon(b, k0, k1, lift, low, high, mat = 'matte', n = 20) {
  const pos = [];
  for (let i = 0; i < n; i++) {
    const [a, c] = [i, i + 1].map((j) => -1.45 + (2.9 * j) / n),
      [p, q, r, s] = [bow(a, k0, lift), bow(c, k0, lift), bow(c, k1, lift), bow(a, k1, lift)];
    pos.push(...p, ...q, ...r, ...p, ...r, ...s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  b.add(g, low, { to: high, mat });
}

function foyer(b) {
  // the maple shell glows behind the glass, storey by storey
  ribbon(b, 0, 0.14, -0.1, '#f6d79a', '#fff0c8', 'glow');
  ribbon(b, 0.14, 0.94, -0.12, '#a8441a', '#ff9a40', 'fine', 24);
  for (let i = -9; i <= 9; i++) {
    // staves of the shell
    const a = i * 0.145,
      [x0, y0, z0] = bow(a, 0.15, -0.115),
      [x1, y1, z1] = bow(a, 0.93, -0.115);
    rod(b, [x0, y0, z0], [x1, y1, z1], 0.012, '#8c3814', { to: '#ffb866', seg: 3, mat: 'fine' });
  }
  for (const k of [0.33, 0.55, 0.77]) {
    // balconies with their warm light, and people on them
    ribbon(b, k - 0.03, k + 0.012, -0.07, '#ffdc9c', '#fff4d4', 'glow');
    ribbon(b, k + 0.012, k + 0.05, -0.06, '#d8e4ea', '#f4fafc', 'fine');
    for (let i = 0; i < 9; i++) {
      const a = -1.05 + i * 0.26 + k * 0.4,
        [x, y, z] = bow(a, k + 0.05, -0.075);
      b.add(G.sphere(0.017, 5, 4), '#e8bc94', { at: [x, y + 0.055, z], ...FINE });
      b.add(G.cyl(0.013, 0.02, 0.055, 5, { base: true }), ['#2c2c34', '#c8452e', '#24407a', '#f0e6d8'][(i + Math.round(k * 9)) % 4], { at: [x, y - 0.01, z], ...FINE });
    }
  }
  // the three glass spheres hanging in the foyer
  for (const a of [-0.38, 0, 0.38]) {
    const [x, y, z] = bow(a, 0.47, -0.05);
    b.add(G.sphere(0.062, 12, 9), '#fff0cc', { at: [x, y, z], to: '#ffffff', mat: 'glow' });
  }
  // steel rings and mullions
  for (let j = 0; j <= 9; j++) {
    const k = 0.1 + j * 0.098;
    ribbon(b, k - (j % 3 ? 0.008 : 0.018), k + (j % 3 ? 0.008 : 0.018), 0.01, STEEL, STEEL_LIGHT, 'fine', 24);
  }
  for (let i = -10; i <= 10; i++) {
    const a = i * 0.143;
    for (const [k0, k1] of [[0, 0.35], [0.35, 0.68], [0.68, 1]]) rod(b, bow(a, k0, 0.004), bow(a, k1, 0.004), i % 5 ? 0.006 : 0.012, STEEL, { to: STEEL_LIGHT, seg: 3, mat: 'fine' });
  }
  ribbon(b, 0.94, 1.02, 0, STEEL, STEEL_LIGHT, 'matte');
}

function wings(b) {
  for (const e of [-1, 1]) {
    // limestone in long courses, narrow windows, a glazed corner
    clad(b, 'marble', G.box(0.72, 0.8, 1.5, { base: true }), STONE, { at: [e * 1.52, DECK, -1.62], to: STONE_LIGHT });
    for (let k = 1; k < 8; k++) b.add(pane(0.72, 0.008), '#a8926a', { at: [e * 1.52, DECK + k * 0.1, -0.866], ...FINE });
    for (let k = 0; k < 3; k++) {
      b.add(pane(0.6, 0.075), '#33465a', { at: [e * 1.5, DECK + 0.2 + k * 0.22, -0.862], to: '#90acc2', ...FINE });
      for (let i = 0; i < 6; i++) b.add(pane(0.01, 0.075), STONE_LIGHT, { at: [e * 1.5 - 0.25 + i * 0.1, DECK + 0.2 + k * 0.22, -0.858], ...FINE });
      if (k < 2) b.add(pane(0.16, 0.06), '#ffd98c', { at: [e * (1.4 + k * 0.2), DECK + 0.2 + k * 0.22, -0.86], to: '#ffeec0', ...FINE });
    }
  }
  box(b, STONE, 0, DECK + 0.4, -1.95, 3.4, 0.8, 0.9, STONE_LIGHT);
}

function roof(b) {
  // a blade: dark soffit, pale edge, seams on top, its corners flying out
  box(b, '#3e444a', 0, ROOF + 0.012, -1.0, 4.28, 0.024, 2.0, '#565e66');
  box(b, '#8e99a2', 0, ROOF + 0.05, -1.0, 4.42, 0.052, 2.12, '#dfe6ea');
  box(b, '#eef3f5', 0, ROOF + 0.05, 0.068, 4.42, 0.016, 0.008);
  for (let i = -14; i <= 14; i++) b.add(pane(0.012, 2.1), '#87929b', { at: [i * 0.152, ROOF + 0.078, -1.0], rot: [-Math.PI / 2, 0, 0], ...FINE });
  for (let i = -20; i <= 20; i++) b.add(pane(0.045, 0.012), i % 2 ? '#ffe9b8' : '#5a646c', { at: [i * 0.1, ROOF + 0.018, 0.004], ...FINE });
  // the fly tower: bands of folded metal, a lit strip, the plant on top
  box(b, '#8a8474', 0, ROOF + 0.3, -1.6, 1.7, 0.48, 0.75, '#d3cdbd');
  for (let k = 0; k < 7; k++) b.add(pane(1.7, 0.012), k % 2 ? '#f2ecdc' : '#6f6858', { at: [0, ROOF + 0.1 + k * 0.066, -1.222], ...FINE });
  for (let i = -8; i <= 8; i++) b.add(pane(0.006, 0.46), '#8a8270', { at: [i * 0.1, ROOF + 0.3, -1.22], ...FINE });
  box(b, '#eae4d4', 0, ROOF + 0.55, -1.6, 1.76, 0.03, 0.81);
  for (const x of [-0.5, -0.2, 0.45]) box(b, '#9aa0a0', x, ROOF + 0.6, -1.65, 0.18, 0.08, 0.2, '#ccd2d2');
}

export function opera(b, rand) {
  // the island: granite quay, dark at the waterline, with fenders and steps
  box(b, '#4a5248', 0, 0.03, -1.05, 4.3, 0.1, 2.1, '#6e7466');
  clad(b, 'stone', G.box(4.32, DECK - 0.06, 2.12), '#98948a', { at: [0, 0.03 + DECK / 2, -1.05], to: '#d6d0c2' });
  box(b, PAL.granite, 0, DECK - 0.012, -1.05, 4.4, 0.03, 2.2, PAL.graniteLight);
  for (let i = -16; i <= 16; i++) b.add(pane(0.007, 0.86), '#a49c8c', { at: [i * 0.133, DECK + 0.006, -0.38], rot: [-Math.PI / 2, 0, 0], ...FINE });
  for (const z of [-0.12, -0.36]) b.add(pane(4.36, 0.009), '#a49c8c', { at: [0, DECK + 0.007, z], rot: [-Math.PI / 2, 0, 0], ...FINE });
  for (let i = -7; i <= 7; i++) rod(b, [i * 0.29, -0.02, 0.06], [i * 0.29, DECK - 0.02, 0.06], 0.017, '#3c3028', { to: '#8a7058', seg: 5 });
  wings(b);
  foyer(b);
  roof(b);
  for (const e of [-1, 1]) {
    for (const x of [1.0, 1.42, 1.84]) {
      // slim lamps, bollards and planters on the deck
      rod(b, [e * x, DECK, -0.1], [e * x, DECK + 0.34, -0.1], 0.007, STEEL, { seg: 4 });
      b.add(G.sphere(0.024, 7, 5), '#fff4d0', { at: [e * x, DECK + 0.36, -0.1], mat: 'glow' });
    }
    box(b, '#8c949a', e * 1.62, DECK + 0.035, -0.45, 0.5, 0.07, 0.12, '#c2cace');
    for (let i = 0; i < 5; i++) clad(b, 'leaf', G.ico(0.055, 0), '#4c8a3e', { at: [e * (1.42 + i * 0.1), DECK + 0.1, -0.45], to: '#9cc860' });
  }
  for (let i = 0; i < 19; i++) b.sub({ at: [-1.95 + i * 0.215 + (rand() - 0.5) * 0.12, DECK, -0.08 - rand() * 0.28], scale: 0.68 }, (p) => person(p, 0, 0, 0, rand));
}
