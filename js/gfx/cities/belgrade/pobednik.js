/**
 * Pobednik, the Victor monument: a tall fluted column of pale stone with a
 * carved capital, on a stepped pedestal with panels, a laurel wreath and
 * mouldings, under the bronze figure of ./victor.js. Stands on y = 0, looking
 * out over the river. Uses kit.js, and the shapes and skins of ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { clad } from '../shared/skins.js';
import { victor } from './victor.js';

const STONE = '#cfc1ae',
  LIGHT = '#f8efe0',
  JOINT = '#a8967f';
const COLUMN = 2.68; // height of the platform under the figure's feet

const block = (b, y, w, h) => clad(b, 'marble', G.box(w, h, w), STONE, { at: [0, y + h / 2, 0], to: LIGHT });
// A moulding: a square profile swept round the block, given as [half width, y].
function moulding(b, profile) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r * Math.SQRT2, y)), 4, Math.PI / 4).toNonIndexed();
  g.computeVertexNormals();
  b.add(g, STONE, { to: LIGHT });
}

// Round fluting: each groove is a hollow between two sharp ridges.
function fluted(r0, r1, h, flutes) {
  const g = new THREE.CylinderGeometry(1, 1, h, flutes * 4, 5, true),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = p.getY(i) / h + 0.5,
      step = (i % (flutes * 4 + 1)) % 4,
      r = (r0 + (r1 - r0) * k + 0.008 * Math.sin(k * Math.PI)) * [1, 0.93, 0.895, 0.93][step];
    p.setXYZ(i, p.getX(i) * r, p.getY(i) + h / 2, p.getZ(i) * r);
  }
  g.computeVertexNormals();
  return g;
}

function wreath(b, x, y, z, r) {
  for (let i = 0; i < 22; i++) {
    const s = i % 2 ? 1 : -1,
      a = Math.PI + s * (0.15 + Math.floor(i / 2) * 0.255);
    for (const e of [-0.6, 0.6]) b.add(G.ico(1, 0), '#4b7a64', { at: [x + r * Math.sin(a), y + r * Math.cos(a), z], rot: [0, 0, -a + s * 1.57 + e], scale: [0.011, 0.03, 0.009], to: '#a6d4b4' });
  }
  b.add(G.torus(r, 0.006, 4, 24), '#3f6c58', { at: [x, y, z - 0.002] });
}

export function pobednik(b) {
  // three steps, the block with its panels, and the attic above
  for (let i = 0; i < 3; i++) {
    block(b, i * 0.055, 1.24 - i * 0.11, 0.055);
    moulding(b, [[0.62 - i * 0.055, 0.044 + i * 0.055], [0.632 - i * 0.055, 0.05 + i * 0.055], [0.62 - i * 0.055, 0.057 + i * 0.055]]);
  }
  moulding(b, [[0.5, 0.165], [0.5, 0.205], [0.47, 0.22], [0.462, 0.25], [0.43, 0.262]]);
  block(b, 0.2, 0.86, 0.62);
  for (const a of [0, Math.PI / 2, -Math.PI / 2])
    b.sub({ rot: [0, a, 0] }, (p) => {
      p.add(pane(0.66, 0.44), JOINT, { at: [0, 0.52, 0.432] });
      p.add(pane(0.63, 0.41), '#e4d6c2', { at: [0, 0.52, 0.434], to: '#fbf3e4' });
      for (const [x, y, w, h] of [[0, 0.735, 0.7, 0.024], [0, 0.305, 0.7, 0.024], [-0.34, 0.52, 0.024, 0.43], [0.34, 0.52, 0.024, 0.43]]) box(p, LIGHT, x, y, 0.436, w, h, 0.02);
      if (a) return;
      wreath(p, 0, 0.555, 0.446, 0.1);
      for (const [y, w] of [[0.4, 0.4], [0.37, 0.3]]) p.add(pane(w, 0.011), '#8d7a64', { at: [0, y, 0.437] });
    });
  moulding(b, [[0.43, 0.8], [0.45, 0.82], [0.45, 0.835], [0.49, 0.86], [0.49, 0.885], [0.36, 0.9]]);
  for (const a of [0, Math.PI / 2, -Math.PI / 2]) b.sub({ rot: [0, a, 0] }, (p) => {
    for (let i = 0; i < 13; i++) box(p, LIGHT, (i - 6) * 0.068, 0.826, 0.462, 0.034, 0.026, 0.03);
  });
  block(b, 0.88, 0.7, 0.18);
  moulding(b, [[0.35, 1.04], [0.365, 1.055], [0.365, 1.07], [0.32, 1.085]]);
  block(b, 1.07, 0.6, 0.06);
  // attic base, shaft and capital
  b.add(G.lathe([[0.3, 0], [0.318, 0.018], [0.318, 0.034], [0.3, 0.05], [0.268, 0.056], [0.262, 0.07], [0.275, 0.078], [0.284, 0.09], [0.275, 0.104], [0.25, 0.112]], 32), STONE, { at: [0, 1.12, 0], to: LIGHT });
  b.add(fluted(0.244, 0.2, COLUMN - 1.5, 20), STONE, { at: [0, 1.225, 0], to: LIGHT });
  for (const y of [1.62, 2.02]) b.add(G.torus(0.222 - (y - 1.6) * 0.03, 0.004, 3, 40), JOINT, { at: [0, y, 0], rot: [Math.PI / 2, 0, 0] });
  b.add(G.lathe([[0.196, 0], [0.212, 0.012], [0.196, 0.024], [0.196, 0.05], [0.21, 0.058], [0.21, 0.068], [0.262, 0.112], [0.274, 0.13], [0.27, 0.142]], 32), STONE, { at: [0, COLUMN - 0.28, 0], to: LIGHT });
  // egg and dart round the echinus, rosettes on the neck
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    if (Math.cos(a) < -0.3) continue;
    b.add(G.ico(1, 1), LIGHT, { at: [0.246 * Math.sin(a), COLUMN - 0.176, 0.246 * Math.cos(a)], rot: [0, a, 0], scale: [0.019, 0.026, 0.016] });
    if (i % 3 === 0) b.add(G.ico(0.016, 0), LIGHT, { at: [0.2 * Math.sin(a), COLUMN - 0.243, 0.2 * Math.cos(a)] });
  }
  b.sub({ at: [0, COLUMN - 0.14, 0] }, (p) => {
    moulding(p, [[0.28, 0], [0.292, 0.012], [0.292, 0.07], [0.31, 0.09], [0.31, 0.12], [0.24, 0.135]]);
    block(p, 0.0, 0.5, 0.14);
  });
  b.sub({ at: [0, COLUMN, 0], rot: [0, 0.22, 0], scale: 1.08 }, victor);
}
