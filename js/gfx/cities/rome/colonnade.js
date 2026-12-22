/**
 * Saint Peter's Square: the paved oval with its rays, Bernini's two arms of Doric
 * columns with their saints, the covered walks that join them to the church, the
 * Egyptian obelisk and the twin fountains. The church front stands on z = 0 and
 * the oval lies in front of it. Uses kit.js, ./stonework.js and ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { GOLD, GOLD_LIGHT, PALE, STONE, TAU, TRIM, statue } from './stonework.js';

const MIDDLE = 1.85, // the centre of the oval
  RX = 2.85,
  RZ = 1.02,
  DEEP = 0.24, // from the inner row of columns to the outer
  H = 0.5;
const REACH = 0.94; // the arms open towards the viewer beyond this angle
// A point on the right arm; `off` moves outwards. Angle 0 is the far right.
const at = (a, off) => [(RX + off) * Math.cos(a), MIDDLE + (RZ + off * 0.8) * Math.sin(a)];

// A strip along the arm through [offset, y] points.
function strip(profile, from, to, n = 22) {
  const pos = [];
  for (let i = 0; i < profile.length - 1; i++)
    for (let k = 0; k < n; k++) {
      const [p, q] = [from + ((to - from) * k) / n, from + ((to - from) * (k + 1)) / n];
      const v = (a, [off, y]) => {
        const [x, z] = at(a, off);
        return [x, y, z];
      };
      const [a, b, c, d] = [v(p, profile[i]), v(q, profile[i]), v(q, profile[i + 1]), v(p, profile[i + 1])];
      pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function arm(b) {
  b.add(strip([[-0.07, 0], [-0.07, 0.035], [DEEP + 0.07, 0.035], [DEEP + 0.07, 0]], -REACH, REACH), STONE, { to: TRIM });
  const n = 23;
  for (let k = 0; k <= n; k++) {
    const a = -REACH + (2 * REACH * k) / n;
    for (const off of [0, DEEP]) {
      const [x, z] = at(a, off);
      b.add(G.cyl(0.02, 0.025, H - 0.13, 7, { base: true, open: true }), STONE, { at: [x, 0.035, z], to: TRIM });
      b.add(G.box(0.058, 0.02, 0.058), TRIM, { at: [x, H - 0.088, z], rot: [0, -a, 0] });
    }
  }
  // entablature all the way round, a low roof and the balustrade
  const top = H - 0.08;
  b.add(strip([[-0.03, top], [-0.05, top], [-0.05, top + 0.05], [-0.085, top + 0.06], [-0.085, top + 0.085], [-0.02, top + 0.09], [DEEP / 2, top + 0.13], [DEEP + 0.02, top + 0.09], [DEEP + 0.085, top + 0.085], [DEEP + 0.085, top + 0.06], [DEEP + 0.05, top + 0.05], [DEEP + 0.05, top], [-0.03, top]], -REACH, REACH), STONE, { to: '#fff4e0' });
  // saints along the inner edge
  for (let k = 1; k < 17; k++) {
    const a = -REACH + (2 * REACH * k) / 17,
      [x, z] = at(a, -0.02);
    box(b, STONE, x, top + 0.115, z, 0.05, 0.06, 0.05, TRIM);
    statue(b, x, top + 0.14, z, 0.17, { arm: k % 3 ? 0 : k % 2 ? 1 : -1, turn: -Math.PI / 2 + (Math.sin(a) > 0 ? 0.5 : 1.1), seg: 6 });
  }
}

// For the side `s`: a temple front on the near end of the arm, and the covered
// walk from the far end to the church.
function ends(b, s) {
  const top = H - 0.08,
    [x, z] = at(REACH, DEEP / 2);
  b.sub({ at: [s * x, 0, z], rot: [0, -s * 0.3, 0] }, (p) => {
    box(p, STONE, 0, top + 0.045, 0, DEEP + 0.2, 0.09, 0.14, TRIM);
    p.add(G.prism(DEEP + 0.24, 0.085, 0.16), STONE, { at: [0, top + 0.09, 0], to: '#fff6e6' });
    p.add(pane(0.06, 0.05), '#cbb596', { at: [0, top + 0.12, 0.082] });
    for (const u of [-0.12, 0.12]) p.add(G.cyl(0.026, 0.03, H - 0.1, 8, { base: true, open: true }), STONE, { at: [u, 0.02, 0.05], to: TRIM });
  });
  const [x1, z1] = at(-REACH, DEEP / 2),
    [x0, z0] = [1.93, 0.05],
    l = Math.hypot(x1 - x0, z1 - z0);
  b.sub({ at: [(s * (x0 + x1)) / 2, 0, (z0 + z1) / 2], rot: [0, -s * Math.atan2(z1 - z0, x1 - x0), 0] }, (p) => {
    box(p, STONE, 0, H / 2, 0, l, H, 0.22, PALE);
    box(p, STONE, 0, H + 0.01, 0, l + 0.02, 0.05, 0.28, TRIM);
    for (let i = 0; i < 6; i++) p.add(pane(0.06, 0.16), '#6a5448', { at: [((i + 0.5) / 6 - 0.5) * l, H * 0.55, 0.114], to: '#a48c78' });
  });
}

// Maderno's fountain: an octagonal basin, a wide bowl and an upturned one above.
function fountain(b, x, z) {
  b.sub({ at: [x, 0, z], scale: 0.82 }, (p) => {
    p.add(G.lathe([[0.27, 0], [0.29, 0.03], [0.27, 0.09], [0.3, 0.105], [0.3, 0.12], [0.25, 0.12], [0.25, 0.07]], 16), STONE, { to: TRIM });
    p.add(G.cyl(0.255, 0.255, 0.01, 16), '#3f8fa8', { at: [0, 0.095, 0], to: '#9adbe4' });
    p.add(G.lathe([[0.06, 0.08], [0.035, 0.16], [0.04, 0.24], [0.15, 0.3], [0.17, 0.325], [0.13, 0.33], [0, 0.31]], 14), STONE, { to: TRIM });
    p.add(G.lathe([[0.03, 0.32], [0.024, 0.4], [0.09, 0.44], [0.07, 0.47], [0, 0.48]], 10), STONE, { to: TRIM });
    p.add(G.lathe([[0.02, 0], [0.032, 0.06], [0.016, 0.16], [0, 0.22]], 7), '#d8eef6', { at: [0, 0.47, 0], to: '#ffffff' });
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12,
        [s, c] = [Math.sin(a), Math.cos(a)];
      if (c < -0.6) continue;
      p.add(G.tube([[0.15 * s, 0.33, 0.15 * c], [0.2 * s, 0.27, 0.2 * c], [0.215 * s, 0.1, 0.215 * c]], 0.009, 3, 4), '#a8dcea', { to: '#ffffff' });
      if (i % 2) p.add(G.tube([[0.02 * s, 0.6, 0.02 * c], [0.08 * s, 0.6, 0.08 * c], [0.11 * s, 0.46, 0.11 * c]], 0.007, 3, 4), '#c4e8f2', { to: '#ffffff' });
    }
  });
}

function obelisk(b, z) {
  for (const [w, y, h] of [[0.42, 0, 0.03], [0.34, 0.03, 0.03], [0.24, 0.06, 0.03], [0.17, 0.09, 0.2], [0.21, 0.29, 0.03]]) box(b, STONE, 0, y + h / 2, z, w, h, w, TRIM);
  for (const s of [-1, 1]) for (const e of [-1, 1]) b.add(G.sphere(0.024, 7, 5), '#7a5a34', { at: [s * 0.05, 0.325, z + e * 0.05], scale: [1.2, 0.8, 1.2], to: '#c89a54' }); // the bronze lions
  const g = G.cyl(0.05, 0.078, 1.05, 4, { base: true });
  g.rotateY(Math.PI / 4);
  b.add(g, '#b07c66', { at: [0, 0.335, z], to: '#eec2a4' });
  const tip = G.cone(0.05, 0.09, 4, { base: true });
  tip.rotateY(Math.PI / 4);
  b.add(tip, '#eec2a4', { at: [0, 1.385, z] });
  b.add(G.ico(0.03, 0), GOLD, { at: [0, 1.49, z], to: GOLD_LIGHT });
  box(b, GOLD, 0, 1.58, z, 0.016, 0.14, 0.016, GOLD_LIGHT);
  box(b, GOLD_LIGHT, 0, 1.6, z, 0.07, 0.016, 0.016);
}

export function square(b) {
  // pale rays and rings in darker setts
  const disc = (r, y, tone) => b.add(G.cyl(1, 1, 0.006, 40), tone, { at: [0, y, MIDDLE], scale: [RX * r, 1, RZ * r] });
  disc(0.985, 0.004, '#a89480');
  disc(0.95, 0.006, '#8c7c70');
  disc(0.5, 0.008, '#d8c6ac');
  disc(0.47, 0.01, '#94847a');
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16,
      pos = [];
    for (const [r, da] of [[0.06, 0], [0.96, -0.022], [0.96, 0.022]]) pos.push(RX * r * Math.cos(a + da), 0.0155, MIDDLE + RZ * r * Math.sin(a + da));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...pos.slice(0, 3), ...pos.slice(6), ...pos.slice(3, 6)], 3));
    g.computeVertexNormals();
    b.add(g, '#ecdcc4');
  }
  arm(b);
  // half a turn about the middle of the oval gives the left arm
  b.sub({ rot: [0, Math.PI, 0], at: [0, 0, 2 * MIDDLE] }, arm);
  for (const s of [-1, 1]) {
    ends(b, s);
    fountain(b, s * 1.2, MIDDLE);
  }
  obelisk(b, MIDDLE);
}
