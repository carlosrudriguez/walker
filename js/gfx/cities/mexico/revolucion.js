/**
 * The Monumento a la Revolución on the Plaza de la República: four leaning piers
 * of pale chiluca stone joined by great arches, black volcanic stone at their
 * feet and up their corners, seated stone figures on the shoulders, an open
 * colonnaded drum, and the double dome in green copper with bronze ribs. The
 * vault glows red in the evening and a glass lift climbs through it. Stands on
 * y = 0, 2.4 wide. Uses kit.js, ./parts.js and the shapes and skins of ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { pane, sweep } from '../shared/shapes.js';
import { box, lantern } from '../shared/streets.js';
import { clad } from '../shared/skins.js';
import { archivolt, archWall, slabOn } from './parts.js';
import { COATS, person } from './people.js';

const S = ['#b0a698', '#ece2d0'],
  BLACK = ['#2a282e', '#5c5860'],
  RIB = '#7a5230',
  H = 2.2, // top of the great block
  FOOT = 1.2, // half its width at the ground
  HEAD = 1.05, // and at the top
  OPEN = 1.22, // the arch
  SPRING = 1.06;

// Lean the walls inwards: squeeze a shape in x and z as it rises.
function batter(g) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 1 - (1 - HEAD / FOOT) * (p.getY(i) / H);
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

function body(b) {
  const wall = () => {
    const g = archWall(FOOT * 2, H, OPEN, SPRING, 0.34).toNonIndexed();
    g.translate(0, 0, FOOT - 0.17);
    return batter(g);
  };
  for (const turn of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) {
    clad(b, 'sillar', wall(), S[0], { rot: [0, turn, 0], to: S[1] });
    if (turn === Math.PI) continue;
    b.sub({ rot: [0, turn, 0] }, (p) => {
      const lean = (y) => FOOT * (1 - (1 - HEAD / FOOT) * (y / H));
      // two rings of voussoirs and a keystone
      const R = (OPEN / 2) * 0.925;
      for (const [r, t] of [[R + 0.02, 0.028], [R + 0.12, 0.015]]) archivolt(p, 0, SPRING, lean(SPRING + 0.35) + 0.014, r, t, S[1], S[1], 20);
      for (let i = 0; i < 17; i++) {
        const a = ((i + 0.5) / 17) * Math.PI;
        p.add(pane(0.008, 0.08), S[0], { at: [(R + 0.07) * Math.cos(a), SPRING + (R + 0.07) * Math.sin(a), lean(SPRING + 0.35) + 0.018], rot: [0, 0, a - Math.PI / 2] });
      }
      for (const e of [-1, 1]) {
        // black stone: a plinth and a wedge that widens up the corner
        slabOn(p, BLACK[0], e * 0.92, 0, FOOT - 0.12, 0.62, 0.34, 0.32, BLACK[1]);
        const q = (u, y) => [e * u * (lean(y) / FOOT), y, lean(y) + 0.007],
          pts = [q(1.09, 0.3), q(1.2, 0.3), q(1.2, 1.9), q(1.09, 0.3), q(1.2, 1.9), q(1.0, 1.9)],
          wedge = new THREE.BufferGeometry();
        if (e < 0) pts.reverse();
        wedge.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
        p.add(wedge, BLACK[0], { to: BLACK[1] });
        for (const y of [0.62, 0.92]) p.add(pane(0.42, 0.014), S[1], { at: [e * 0.83, y, lean(y) + 0.006] });
        box(p, S[1], e * 0.83, SPRING, FOOT - 0.12, 0.46, 0.04, 0.2);
      }
      box(p, S[1], 0, H - 0.02, HEAD - 0.02, HEAD * 2 + 0.05, 0.05, 0.1);
    });
  }
  // the shoulder that carries the drum
  clad(b, 'sillar', G.box(HEAD * 2, 0.12, HEAD * 2), S[0], { at: [0, H - 0.02, 0], to: S[1] });
  clad(b, 'sillar', G.cyl(0.84, 0.92, 0.1, 8, { base: true }), S[0], { at: [0, H + 0.03, 0], rot: [0, Math.PI / 8, 0], to: S[1] });
}

// Inside: four floodlit walls, each with its arch, under a glowing vault.
function vault(b) {
  const inner = () => {
    const g = archWall(1.5, H - 0.1, OPEN * 0.92, SPRING, 0.02);
    g.translate(0, 0, -0.76);
    return g;
  };
  for (const turn of [0, Math.PI / 2, -Math.PI / 2]) b.add(inner(), '#8a2a14', { rot: [0, turn, 0], to: '#ff8a3c', mat: 'glow' });
  b.add(pane(1.6, 1.6), '#f06a2c', { at: [0, H - 0.12, 0], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
  for (const [r, tone] of [[0.6, '#ff8a3c'], [0.42, '#ffa85a'], [0.22, '#ffd08a']]) b.add(new THREE.CircleGeometry(r, 24), tone, { at: [0, H - 0.13 - (0.6 - r) * 0.02, 0], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
  // black plinths, and ribs of light up the back wall
  for (const s of [-1, 1]) {
    slabOn(b, BLACK[0], s * 0.66, 0, -0.66, 0.2, 0.34, 0.22, '#6a3a34');
    b.add(pane(0.03, 0.9), '#ffb060', { at: [s * 0.62, 0.72, -0.745], to: '#ffe0a0', mat: 'glow' });
  }
  // the glass lift
  const [x, z] = [0, -0.1];
  for (const [u, v] of [[-1, 1], [1, 1], [1, -1]]) box(b, '#4c5862', x + u * 0.075, 1.0, z + v * 0.06, 0.012, 2.0, 0.012);
  for (let i = 0; i < 15; i++) box(b, '#8c9aa4', x, 0.06 + i * 0.135, z + 0.06, 0.16, 0.009, 0.01);
  box(b, '#dcecf8', x, 0.72, z, 0.13, 0.18, 0.1, '#ffffff', 'glow');
}

// A figure cut from blocks: legs, folded arms, broad shoulders, square head.
function sitter(b, x, y, z, s, turn = 0) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0], scale: s }, (p) => {
    const m = (pts, n = 6) => p.add(sweep(pts, n), S[0], { to: S[1] });
    m([[0, 0.16, -0.04, 0.17, 0.13], [0, 0.42, -0.03, 0.17, 0.12], [0, 0.6, -0.02, 0.2, 0.12], [0, 0.68, -0.02, 0.09, 0.08]], 8);
    for (const e of [-1, 1]) {
      m([[e * 0.1, 0.24, 0, 0.09], [e * 0.12, 0.27, 0.22, 0.08], [e * 0.12, 0.1, 0.26, 0.065], [e * 0.12, 0, 0.29, 0.075]]);
      m([[e * 0.19, 0.6, -0.02, 0.07], [e * 0.25, 0.44, 0.05, 0.058], [e * 0.08, 0.36, 0.15, 0.05]]);
    }
    p.add(G.box(0.17, 0.2, 0.17), S[0], { at: [0, 0.82, 0], to: S[1] });
    p.add(G.box(0.2, 0.07, 0.19), S[1], { at: [0, 0.92, -0.01] });
    p.add(G.box(0.035, 0.07, 0.03), S[1], { at: [0, 0.81, 0.1] });
  });
}

function shoulders(b) {
  // a standing figure between two seated ones at each corner
  for (const [sx, sz] of [[-1, 1], [1, 1], [1, -1], [-1, -1]])
    b.sub({ at: [sx * 0.93, H - 0.1, sz * 0.93], rot: [0, Math.atan2(sx, sz), 0] }, (p) => {
      if (sx > 0 && sz < 0) return; // out of sight behind the drum
      slabOn(p, S[0], 0, -0.12, -0.06, 0.52, 0.16, 0.34, S[1]);
      p.add(G.extrude([[-0.12, 0], [0.12, 0], [0.15, 0.36], [0.05, 0.42], [-0.05, 0.42], [-0.15, 0.36]], 0.15), S[0], { at: [0, 0.04, -0.09], to: S[1] });
      p.add(G.box(0.1, 0.12, 0.1), S[1], { at: [0, 0.51, -0.08] });
      for (const e of [-1, 1]) sitter(p, e * 0.14, 0.02, 0.02, 0.4, e * 0.25);
    });
}

function drum(b) {
  const y = H + 0.13,
    h = 0.44;
  b.add(G.cyl(0.6, 0.6, h, 24, { base: true, open: true }), '#3c3230', { at: [0, y, 0], to: '#6a5a50' });
  b.add(G.cyl(0.79, 0.8, 0.05, 28), S[1], { at: [0, y + 0.02, 0] });
  // four broad buttresses on the diagonals, three pillars between each pair
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    if (Math.cos(a) < -0.45) continue;
    b.sub({ rot: [0, a, 0] }, (p) => {
      if (i % 4 === 2) {
        clad(p, 'sillar', G.box(0.32, h + 0.14, 0.26), S[0], { at: [0, y + (h + 0.14) / 2, 0.69], to: S[1] });
        slabOn(p, S[1], 0, y + h + 0.13, 0.69, 0.22, 0.05, 0.2);
      } else {
        slabOn(p, S[0], 0, y, 0.72, 0.085, h, 0.1, S[1]);
        for (const e of [-1, 1]) p.add(pane(0.1, 0.16), '#ffa84a', { at: [e * 0.115, y + 0.13, 0.605], to: '#ffe0a0', mat: 'glow' });
      }
    });
  }
  b.add(G.cyl(0.8, 0.79, 0.06, 32), S[0], { at: [0, y + h + 0.02, 0], to: S[1] });
  b.add(G.cyl(0.74, 0.8, 0.06, 32), S[1], { at: [0, y + h + 0.08, 0] });
  // the copper dome, its ribs and rings, and the lantern
  const base = y + h + 0.1,
    [r, up] = [0.7, 0.56];
  clad(b, 'copper', G.dome(r, 32, 9), '#2f8f72', { at: [0, base, 0], scale: [1, up / r, 1], to: '#8ce0b4' });
  const at = (a, e) => [1.01 * r * Math.cos(e) * Math.sin(a), base + 1.01 * up * Math.sin(e), 1.01 * r * Math.cos(e) * Math.cos(a)];
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * Math.PI * 2;
    if (Math.cos(a) > -0.3) b.add(G.tube([0, 0.3, 0.6, 0.9, 1.2, 1.4].map((e) => at(a, e)), i % 2 ? 0.014 : 0.008, 7, 4), RIB, { to: '#c89058' });
  }
  for (const e of [0.05, 0.5, 0.95]) b.add(G.torus(r * Math.cos(e) * 1.012, 0.009, 4, 36), RIB, { at: [0, base + up * Math.sin(e), 0], rot: [Math.PI / 2, 0, 0], to: '#c89058' });
  const t = base + up;
  b.add(G.cyl(0.16, 0.19, 0.05, 14), RIB, { at: [0, t, 0], to: '#c89058' });
  b.add(G.cyl(0.1, 0.1, 0.15, 12), '#ffb84a', { at: [0, t + 0.09, 0], to: '#ffe9a8', mat: 'glow' });
  for (let i = -4; i <= 4; i++) b.add(G.cyl(0.011, 0.011, 0.15, 5), RIB, { at: [0.115 * Math.sin(i * 0.52), t + 0.09, 0.115 * Math.cos(i * 0.52)] });
  clad(b, 'copper', G.lathe([[0.16, 0], [0.13, 0.05], [0.07, 0.1], [0.025, 0.13], [0.012, 0.24], [0, 0.25]], 14), '#2f8f72', { at: [0, t + 0.165, 0], to: '#8ce0b4' });
}

export function revolucion(b) {
  slabOn(b, '#8c847c', 0, 0, 0.05, 2.9, 0.05, 2.7, '#c8bcae');
  b.sub({ at: [0, 0.05, 0] }, (p) => {
    body(p);
    vault(p);
    shoulders(p);
    drum(p);
    // floodlights at the foot of the piers
    for (const x of [-0.95, 0.95]) {
      box(p, '#33363e', x, 0.03, 1.36, 0.14, 0.05, 0.09);
      box(p, '#fff0b8', x, 0.06, 1.36, 0.11, 0.012, 0.06, '#ffffff', 'glow');
    }
  });
}

/** The square in front: pale paving, floor jets, visitors. z runs to the kerb. */
export function republica(b, x, z0, z1, rand) {
  const [w, d, z] = [3.7, z1 - z0, (z0 + z1) / 2];
  box(b, '#dcc89c', x, 0.004, z, w, 0.024, d);
  for (let i = 0; i <= 8; i++) box(b, '#b4a078', x + (i / 8 - 0.5) * w, 0.006, z, 0.018, 0.024, d);
  for (let i = 1; i < 5; i++) box(b, '#b4a078', x, 0.006, z0 + (i / 5) * d, w, 0.024, 0.018);
  const f = z1 - 0.62;
  box(b, '#7d8c98', x, 0.012, f, 1.55, 0.022, 0.5, '#b8c8d4');
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++) {
      const [u, v] = [x - 0.57 + i * 0.38, f - 0.13 + j * 0.26],
        h = 0.26 + 0.09 * ((i + j) % 3);
      b.add(G.cone(0.016, h, 5, { base: true }), '#c4e2f8', { at: [u, 0.02, v], to: '#ffffff', mat: 'glow' });
      b.add(G.cone(0.042, h * 0.4, 6, { base: true, open: true }), '#cfe6f6', { at: [u, 0.02, v], to: '#f4fbff', mat: 'glow' });
      b.add(G.cyl(0.075, 0.075, 0.004, 9), '#e4f0f8', { at: [u, 0.026, v] });
    }
  for (let i = 0; i < 12; i++) {
    const u = x + (rand() - 0.5) * (w - 0.3),
      v = z0 + 0.15 + rand() * (d - 0.3);
    if (Math.abs(u - x) > 0.9 || Math.abs(v - f) > 0.4) person(b, u, 0.02, v, rand, COATS);
  }
  for (const e of [-1, 1]) lantern(b, x + e * 1.72, z1 - 0.2);
}
