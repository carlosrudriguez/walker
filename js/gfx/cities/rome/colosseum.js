/**
 * The Colosseum: a true elliptical ring of travertine arcades with half-columns,
 * the walled attic with its small windows and corbels, and the outer wall broken
 * off in the famous diagonal, held by a brick buttress. Beyond the break the
 * lower inner ring shows, then the ruined seating and the far wall with the sky
 * in its arches. Stands on y = 0 around the origin. Uses kit.js, ./stonework.js,
 * ./surfaces.js and the shapes, skins and plants of ../shared/.
 */
import { THREE, G, mulberry } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { pierced, TAU } from './stonework.js';
import { laid } from './surfaces.js';

const N = 48, // bays; bay 0 lies to the right, 12 in front, 24 to the left
  A = 2.62,
  B = 2.12,
  WALL = 0.15,
  INNER = 0.42, // the inner ring stands this far inside
  LEVEL = [0.1, 0.78, 1.42, 2.02, 2.68],
  FIRST = 11, // bays FIRST..LAST keep the full outer wall
  LAST = 41,
  SLOPE = 4; // bays over which each broken end comes down

// Angles that divide the ellipse into pieces of equal length.
const ANGLES = (() => {
  const steps = 1440,
    run = [0];
  for (let i = 1; i <= steps; i++) {
    const [p, q] = [((i - 1) / steps) * TAU, (i / steps) * TAU];
    run.push(run[i - 1] + Math.hypot(A * (Math.cos(q) - Math.cos(p)), B * (Math.sin(q) - Math.sin(p))));
  }
  const out = [];
  for (let k = 0, j = 0; k < N; k++) {
    while (run[j + 1] < (run[steps] * k) / N) j++;
    out.push((j / steps) * TAU);
  }
  return out;
})();
const angle = (k) => ANGLES[((k % N) + N) % N] + Math.floor(k / N) * TAU;
const point = (k, off) => [(A + off) * Math.cos(angle(k)), (B + off) * Math.sin(angle(k))];
// The middle, length and heading of bay k.
function bay(k, off) {
  const [x0, z0] = point(k, off),
    [x1, z1] = point(k + 1, off);
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, l: Math.hypot(x1 - x0, z1 - z0), rot: Math.atan2(z0 - z1, x1 - x0) + Math.PI };
}
const tone = (y) => mix('#b9996e', '#f6e6c8', y / 2.7),
  brick = (y) => mix('#a8704a', '#e2b084', y / 2.2);

// A strip running round the ring from node k0 to k1, through [offset, y] points.
function ring(profile, k0, k1) {
  const pos = [];
  for (let i = 0; i < profile.length - 1; i++)
    for (let k = k0; k < k1; k++) {
      const at = (n, [off, y]) => {
        const [x, z] = point(n, off);
        return [x, y, z];
      };
      const [a, b, c, d] = [at(k, profile[i]), at(k + 1, profile[i]), at(k + 1, profile[i + 1]), at(k, profile[i + 1])];
      pos.push(...a, ...c, ...b, ...a, ...d, ...c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
// An entablature: architrave, frieze and a projecting ledge.
function band(b, y, off, k0, k1, low, high, back = 0.05) {
  b.add(ring([[off - back, y - 0.07], [off + 0.02, y - 0.07], [off + 0.02, y - 0.03], [off + 0.012, y - 0.03], [off + 0.012, y + 0.012], [off + 0.052, y + 0.022], [off + 0.052, y + 0.052], [off - back, y + 0.056]], k0, k1), low, { to: high });
}

function tier(b, i, k, off, thick, { w = 0.2, h = 0.5, open = true, low = tone } = {}) {
  const { x, z, l, rot } = bay(k, off),
    tall = LEVEL[i + 1] - LEVEL[i];
  laid(b, 'travertine', pierced(l + 0.004, tall, thick, [[0, w, h]], 6), low(LEVEL[i]), { at: [x, LEVEL[i], z], rot: [0, rot, 0], to: low(LEVEL[i + 1]), shift: k * 3 + i });
  // the arch: a raised ring of voussoirs, imposts and a keystone
  b.sub({ at: [x, LEVEL[i], z], rot: [0, rot, 0] }, (p) => {
    const f = thick / 2,
      r = w / 2;
    p.add(new THREE.RingGeometry(r, r + 0.03, 6, 1, 0, Math.PI), low(LEVEL[i] + 0.3), { at: [0, h - r, f + 0.006], to: low(LEVEL[i] + 1.1) });
    p.add(pane(0.032, 0.055), low(LEVEL[i] + 1.1), { at: [0, h + 0.022, f + 0.014] });
    for (const s of [-1, 1]) p.add(pane(0.046, 0.024), low(LEVEL[i] + 0.9), { at: [s * (r + 0.018), h - r, f + 0.012] });
    if (i && open) p.add(G.box(w, 0.06, 0.03, { base: true }), low(LEVEL[i] + 0.2), { at: [0, 0.02, f - 0.05] });
  });
}

// Half-columns between the bays, plain, scrolled and leafy going up.
function halfColumn(b, i, k, off, low = tone) {
  const [x, z] = point(k, off),
    y = LEVEL[i] + (i ? 0.055 : 0.02),
    h = LEVEL[i + 1] - y - 0.07,
    r = 0.034 - i * 0.002;
  b.sub({ at: [x, y, z], rot: [0, Math.PI / 2 - angle(k), 0] }, (p) => {
    p.add(pane(r * 2.8, 0.05), low(LEVEL[i] + 0.2), { at: [0, 0.025, r * 1.2] });
    p.add(G.cyl(r * 0.86, r, h - 0.05, 6, { base: true, open: true }), low(LEVEL[i] + 0.1), { at: [0, 0.05, 0], to: low(LEVEL[i] + 1) });
    if (i) p.add(G.cyl(r * 1.5, r * 0.9, 0.055, 6, { base: true, open: true }), low(LEVEL[i] + 0.4), { at: [0, h - 0.07, 0], to: low(LEVEL[i] + 1.2) });
    p.add(G.box(r * 3, 0.024, r * 2.7), low(LEVEL[i] + 1.1), { at: [0, h - 0.012, 0] });
  });
}

const caper = (b, x, y, z, r) => b.add(G.ico(r, 0), '#5c8a34', { at: [x, y, z], rot: [0, x * 9, 0], scale: [1.2, 0.7, 1], to: '#b0cc60' });

function attic(b, k, rand) {
  const { x, z, l, rot } = bay(k, -0.01),
    y = LEVEL[3],
    h = LEVEL[4] - y;
  laid(b, 'travertine', G.box(l + 0.004, h, WALL * 0.85, { base: true }), tone(y), { at: [x, y, z], rot: [0, rot, 0], to: tone(y + h), shift: k * 5 });
  b.sub({ at: [x, y, z], rot: [0, rot, 0] }, (p) => {
    const f = WALL * 0.425;
    if (k % 2) {
      p.add(pane(0.115, 0.125), tone(y + 0.6), { at: [0, 0.26, f + 0.002] });
      p.add(pane(0.08, 0.092), '#4a3426', { at: [0, 0.26, f + 0.005], to: '#6e5038' });
    } else p.add(new THREE.RingGeometry(0.042, 0.058, 8), tone(y), { at: [0, 0.27, f + 0.003] }); // where the bronze shields hung
    // corbels that held the masts of the awning
    for (const u of [-0.3, 0, 0.3]) p.add(G.box(0.03, 0.045, 0.045), tone(y + 0.4), { at: [u * l, 0.43, f + 0.016], to: tone(y + 0.8) });
  });
  const [u, v] = point(k, WALL * 0.42 - 0.004);
  b.add(G.box(0.05, h - 0.1, 0.024, { base: true }), tone(y - 0.2), { at: [u, y + 0.05, v], rot: [0, Math.PI / 2 - angle(k), 0], to: tone(y + 0.7) });
  if (rand() < 0.4) caper(b, u, LEVEL[4] + 0.04, v, 0.03 + rand() * 0.02); // capers on the ledge
}

// The top of the outer wall at node k; it comes down over SLOPE bays.
function crest(k) {
  const past = k < FIRST ? FIRST - k : k > LAST + 1 ? k - LAST - 1 : 0;
  return LEVEL[4] - (LEVEL[4] - LEVEL[2]) * Math.min(1, past / SLOPE);
}

export function colosseum(b) {
  const rand = mulberry(80),
    K0 = FIRST - SLOPE,
    K1 = LAST + SLOPE;
  // steps and the ring of pale paving
  b.add(ring([[0.62, 0], [0.62, 0.02], [0.44, 0.02], [0.44, 0.05], [0.3, 0.05], [0.3, 0.1], [-INNER - 0.3, 0.1]], 0, N), '#d4c0a0', { to: '#ecdcc0' });

  // --- the outer wall
  for (let k = K0; k <= K1; k++) {
    if (k < 27 || k > 42) for (const i of [0, 1]) tier(b, i, k, 0, WALL); // the seating hides the rest
    if (k >= FIRST && k <= LAST) {
      tier(b, 2, k, 0, WALL, { h: 0.47 });
      attic(b, k, rand);
    } else {
      // the sloping buttress of brick, with a stone coping
      const { x, z, l, rot } = bay(k, 0),
        [h0, h1] = [crest(k) - LEVEL[2], crest(k + 1) - LEVEL[2]];
      const pts = [[-l / 2, 0], [l / 2, 0]];
      if (h0 > 0.001) pts.push([l / 2, h0]);
      if (h1 > 0.001) pts.push([-l / 2, h1]);
      laid(b, 'opus', G.extrude(pts, WALL), brick(LEVEL[2] - 0.6), { at: [x, LEVEL[2], z], rot: [0, rot, 0], to: brick(LEVEL[2] + Math.max(h0, h1)), shift: k });
      b.sub({ at: [x, LEVEL[2], z], rot: [0, rot, 0] }, (p) => p.add(G.box(Math.hypot(l, h1 - h0) + 0.02, 0.035, WALL + 0.03), '#e8cfa8', { at: [0, (h0 + h1) / 2 + 0.01, 0], rot: [0, 0, Math.atan2(h0 - h1, l)] }));
    }
  }
  for (let k = K0; k <= K1 + 1; k++) for (let i = 0; i < (k >= FIRST && k <= LAST + 1 ? 3 : 2); i++) halfColumn(b, i, k, WALL / 2 + 0.006);
  for (const i of [1, 2]) band(b, LEVEL[i], WALL / 2, K0, K1 + 1, tone(LEVEL[i] - 0.2), tone(LEVEL[i] + 0.9));
  band(b, LEVEL[3], WALL / 2, FIRST, LAST + 1, tone(1.8), tone(2.7));
  // crowning cornice, in two steps, over the back as well
  b.add(ring([[WALL * 0.4 - 0.005, 2.58], [WALL * 0.4 + 0.03, 2.6], [WALL * 0.4 + 0.03, 2.64], [WALL * 0.4 + 0.075, 2.66], [WALL * 0.4 + 0.075, 2.71], [-WALL * 0.46, 2.71], [-WALL * 0.46, 2.6]], FIRST, LAST + 1), '#dcc49c', { to: '#fff4dc' });
  // holes left by stolen iron clamps
  for (let i = 0; i < 130; i++) {
    const k = K0 + Math.floor(rand() * (K1 - K0)),
      u = rand(),
      [p, q] = [point(k, WALL / 2 + 0.003), point(k + 1, WALL / 2 + 0.003)],
      floor = Math.floor(rand() * 3),
      y = LEVEL[floor] + (rand() < 0.5 ? 0.06 + rand() * 0.2 : 0.5 + rand() * 0.07);
    if ((floor === 2 && (k < FIRST || k > LAST)) || Math.sin(angle(k)) < 0) continue;
    if (Math.abs(u - 0.5) < 0.36) continue;
    b.add(pane(0.014, 0.014), '#8a6a4a', { at: [p[0] + (q[0] - p[0]) * u, y, p[1] + (q[1] - p[1]) * u], rot: [0, bay(k, 0).rot, 0] });
  }
  // brick closes the passage where the outer ring stops
  for (const k of [K0, K1 + 1]) {
    const [p, q] = [point(k, WALL / 2), point(k, -INNER)],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    laid(b, 'opus', G.box(l, LEVEL[2] - 0.1, 0.12, { base: true }), brick(0.2), { at: [(p[0] + q[0]) / 2, 0.1, (p[1] + q[1]) / 2], rot: [0, Math.atan2(p[1] - q[1], q[0] - p[0]), 0], to: brick(1.8) });
  }
  b.add(ring([[-0.05, LEVEL[2] + 0.02], [-INNER - 0.1, LEVEL[2] + 0.02]], K0, K1 + 1), '#b89c74');

  // --- the inner ring: arches in the open, a dim corridor behind the outer wall
  const worn = (y) => mix('#a98560', '#ecd2a4', y / 1.6);
  for (let k = 0; k < N; k++) {
    if (k >= K0 && k <= K1) {
      const { x, z, l, rot } = bay(k, -INNER);
      b.add(G.box(l + 0.01, LEVEL[2] - 0.1, 0.1, { base: true }), '#7a4a28', { at: [x, 0.1, z], rot: [0, rot, 0], to: '#5e4434' });
      continue;
    }
    for (const i of [0, 1]) tier(b, i, k, -INNER, 0.13, { w: 0.18, h: 0.48, low: worn });
  }
  for (let k = K1 + 1; k <= K0 + N; k++) for (const i of [0, 1]) halfColumn(b, i, k, -INNER + 0.07, worn);
  for (const i of [1, 2]) band(b, LEVEL[i], -INNER + 0.065, K1 + 1, K0 + N, worn(LEVEL[i]), worn(1.9), i === 2 ? 0.18 : 0.05);
  // what is left of its third storey: piers of brick and rubble, some with an arch
  for (let k = K1 - 3; k < FIRST + 5 + N; k++) {
    const { x, z, l, rot } = bay(k, -INNER - 0.03),
      h = 0.16 + 0.3 * Math.abs(Math.sin(k * 1.7)) * (k % 5 ? 1 : 0.35),
      arch = h > 0.36;
    laid(b, 'opus', arch ? pierced(l * 0.98, h, 0.1, [[0, 0.13, 0.24]], 5) : G.extrude([[-l / 2, 0], [l / 2, 0], [l * 0.42, h * 0.7], [l * 0.1, h], [-l * 0.3, h * 0.86], [-l / 2, h * 0.55]], 0.1), brick(1.2), { at: [x, LEVEL[2] + 0.03, z], rot: [0, rot, 0], to: brick(2.3), shift: k });
    if (rand() < 0.45) caper(b, x, LEVEL[2] + h + 0.02, z + 0.04, 0.035 + rand() * 0.035);
  }
  // the hollow behind the open arches, warm at its foot where the lamps are
  b.add(ring([[-INNER - 0.2, 0.1], [-INNER - 0.2, LEVEL[2]]], K1 + 1, K0 + N), '#7a4824', { to: '#3c2a22' });

  // --- the seating, stepping down to the arena, and the back of the far wall
  const steps = [];
  for (let i = 0; i <= 7; i++) {
    const off = -INNER - 0.22 - i * 0.15,
      y = LEVEL[2] - i * 0.165;
    steps.push([off, y + 0.05], [off - 0.15, y + 0.05]);
  }
  b.add(ring(steps, 0, N), '#a07c58', { to: '#e6cba0' });
  for (let k = N / 2; k < N; k += 2) {
    const [p, q] = [point(k, -INNER - 0.25), point(k, -INNER - 1.3)];
    b.add(G.tube([[p[0], LEVEL[2] + 0.06, p[1]], [q[0], 0.36, q[1]]], 0.026, 1, 4), '#ecd8b0');
  }
  // listed from the top down, so that it faces the arena
  clad(b, 'opus', ring([[-WALL * 0.46, LEVEL[4] - 0.06], [-WALL * 0.46, LEVEL[3]]], FIRST + 13, LAST + 1), '#c49a6c', { to: '#f0d4a4' });
}
