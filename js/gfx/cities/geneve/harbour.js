/**
 * The little harbour beside the hotels: a basin of still water between stone
 * quays, the mole that shelters it, bollards, and the yachts at their moorings;
 * and lakeWater(), which paints the open lake beyond on the sheet of water().
 * Positions are in skyline coordinates; the ground is y = 0. The quays climb
 * gently towards the mole so that the basin reads as sunk below them.
 * Uses kit.js geometry, loft() from ../shared/shapes.js, and the skins of
 * ../shared/skins.js with the `molasse` that ./cathedral.js adds to them.
 */
import { THREE, Bake, G, canvasTex, mulberry } from '../../kit.js';
import { loft } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';

const STONE = '#e0c595',
  LIGHT = '#fdeac4',
  JOINT = '#b8a27d',
  PAVING = '#f0dbb4',
  IRON = '#27333a';
const FRONT = -1.05,
  BACK = -7.8,
  TOP = 0.42; // height of the mole
const LEFT = [12.4, 12.9], // x of the west wall at the front and the back
  RIGHT = [17.0, 17.5];
const rise = (z) => 0.05 + ((TOP - 0.05) * (FRONT - z)) / (FRONT - BACK);

// Flat-shaded faces through lists of corners, each given anticlockwise.
function faces(b, c, quads, skin) {
  const pos = [];
  for (const [p, q, r, s] of quads) pos.push(...p, ...q, ...r, ...p, ...r, ...s);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  if (skin) clad(b, skin, g, c);
  else b.add(g, c);
}

function bollard(b, x, y, z) {
  b.add(G.cyl(0.036, 0.042, 0.2, 8, { base: true }), IRON, { at: [x, y, z] });
  b.add(G.cyl(0.048, 0.048, 0.03, 8, { base: true }), '#3d4c54', { at: [x, y + 0.2, z] });
}

// One side quay: a sloping walk of width `w` beyond the wall, on side s.
function quay(b, s, [x0, x1], w) {
  const n = 16;
  for (let i = 0; i < n; i++) {
    const at = (k) => {
      const t = k / n,
        z = FRONT + (BACK - FRONT) * t;
      return [x0 + (x1 - x0) * t, rise(z), z];
    };
    const p = at(i),
      q = at(i + 1);
    const out = (v, d, h = 0) => [v[0] + s * d, v[1] + h, v[2]];
    const foot = (v) => [v[0], 0, v[2]];
    const turn = (list) => (s > 0 ? list : list.slice().reverse());
    // walk, coping and wall face
    faces(b, PAVING, [turn([out(p, 0.13), out(p, w), out(q, w), out(q, 0.13)])], 'setts');
    faces(b, i % 2 ? LIGHT : '#efdfc1', [turn([out(p, -0.03, 0.05), out(p, 0.15, 0.05), out(q, 0.15, 0.05), out(q, -0.03, 0.05)])]);
    faces(b, LIGHT, [turn([out(foot(p), 0), out(p, -0.03, 0.05), out(q, -0.03, 0.05), out(foot(q), 0)])], 'molasse');
    faces(b, JOINT, [turn([out(p, -0.004, -0.02), out(p, -0.034, 0.0), out(q, -0.034, 0.0), out(q, -0.004, -0.02)])]);
    faces(b, STONE, [turn([out(p, w), out(foot(p), w), out(foot(q), w), out(q, w)])], 'molasse');
    if (i % 3 === 1) bollard(b, p[0] + s * 0.06, p[1] + 0.05, p[2]);
  }
}

function mole(b) {
  const x0 = LEFT[1] - 1.1,
    x1 = RIGHT[1] + 1.3,
    mid = (x0 + x1) / 2,
    w = x1 - x0;
  clad(b, 'molasse', G.box(w, TOP, 0.72), STONE, { at: [mid, TOP / 2, BACK - 0.36], to: LIGHT });
  clad(b, 'setts', G.box(w, 0.012, 0.5), PAVING, { at: [mid, TOP + 0.006, BACK - 0.36] });
  b.add(G.box(w + 0.04, 0.05, 0.12), LIGHT, { at: [mid, TOP + 0.02, BACK - 0.05] });
  b.add(G.box(w + 0.04, 0.05, 0.12), LIGHT, { at: [mid, TOP + 0.02, BACK - 0.68] });
  // weed and damp at the water line
  b.add(G.box(w, 0.05, 0.01), '#5d6a4a', { at: [mid, 0.025, BACK + 0.002], to: '#a59a70' });
  for (let i = 0; i < 8; i++) {
    const x = x0 + 0.5 + (i * (w - 1)) / 7;
    bollard(b, x, TOP + 0.04, BACK - 0.64);
    if (x > LEFT[1] && x < RIGHT[1]) b.add(G.cyl(0.032, 0.032, 0.36, 7, { base: true }), '#54636a', { at: [x + 0.2, 0.0, BACK + 0.05] });
  }
}

// Ripples, each a light crest over a dark trough, larger towards the viewer.
// They wrap round the sides, as the lake's sheet repeats.
function ripples(c, w, h, rand, n) {
  for (let i = 0; i < n; i++) {
    const x = rand() * w,
      y = h * Math.pow(rand(), 0.8),
      l = 3 + rand() * (8 + (y / h) * 20),
      t = 0.7 + (y / h) * 1.3;
    c.globalAlpha = 0.18 + rand() * 0.3;
    for (const u of [x - w, x]) {
      c.fillStyle = i % 7 ? '#9fdcfb' : '#ffffff';
      c.fillRect(u, y, l, t);
      c.fillStyle = '#0b5c9c';
      c.fillRect(u + 1, y + t, l, t);
    }
  }
  c.globalAlpha = 1;
}

// The open lake: slow currents, and the green shore upside down at the far edge.
export function lakeWater(c, w, h, rand) {
  for (let i = 0; i < 70; i++) {
    const x = rand() * w,
      y = rand() * h,
      l = 30 + rand() * 100;
    c.fillStyle = i % 2 ? 'rgba(190,232,255,0.13)' : 'rgba(6,74,140,0.13)';
    for (const u of [x - w, x, x + w]) {
      c.beginPath();
      c.ellipse(u, y, l, 2 + (y / h) * 9, 0, 0, 7);
      c.fill();
    }
  }
  for (let i = 0; i < 2600; i++) {
    const k = Math.pow(rand(), 1.6);
    c.globalAlpha = 0.4 * (1 - k);
    c.fillStyle = ['#3f8f94', '#5fa894', '#2f7ca4', '#8fc0b0'][i % 4];
    c.fillRect(rand() * w, k * h * 0.2, 3 + rand() * 12, 1.2 + k);
  }
  ripples(c, w, h, rand, 5200);
}

// `boats` lists the moorings as [x, z, ...]; each lays its light on the water.
function stillWater(boats) {
  const rand = mulberry(77);
  const map = canvasTex(512, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#17699f');
    g.addColorStop(0.5, '#1a7db8');
    g.addColorStop(1, '#2595d0');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 620; i++) {
      c.fillStyle = ['#9fe0f238', '#0b4f7838', '#ffffff1f', '#0f5f8a30'][i % 4];
      c.fillRect(rand() * w, rand() * h, 8 + rand() * 46, 1 + rand() * 2.6);
    }
    ripples(c, w, h, rand, 900);
    for (const [x, z] of boats) {
      const u = (w * (x - LEFT[0])) / 5.1,
        v = (h * (z - BACK)) / (FRONT - BACK);
      for (let i = 0; i < 46; i++) {
        const k = rand(),
          l = 6 + rand() * 44 * (1 - k * 0.7);
        c.fillStyle = 'rgba(240,248,250,' + 0.5 * (1 - k) + ')';
        c.fillRect(u + (rand() - 0.5) * 70 * (1 - k * 0.8) - l / 2, v + 4 + k * 95, l, 2.4);
      }
    }
  });
  const shape = new THREE.Shape([[LEFT[0], -FRONT], [RIGHT[0], -FRONT], [RIGHT[1], -BACK], [LEFT[1], -BACK]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ShapeGeometry(shape),
    p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - LEFT[0]) / 5.1, (p.getY(i) + FRONT) / (FRONT - BACK));
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, color: '#cbd6da', roughness: 0.4 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.006;
  mesh.receiveShadow = true;
  return mesh;
}

export function harbour(b, boats) {
  quay(b, -1, LEFT, 0.62);
  quay(b, 1, RIGHT, 1.25);
  mole(b);
  const w = RIGHT[0] - LEFT[0];
  b.add(G.box(w + 0.2, 0.07, 0.16), LIGHT, { at: [LEFT[0] + w / 2, 0.035, FRONT + 0.06] });
  for (let i = 0; i < 6; i++) bollard(b, LEFT[0] + 0.12 + (i * (w - 0.24)) / 5, 0.07, FRONT + 0.05);
  // plinth of the flagpole on the mole
  b.add(G.box(0.24, 0.16, 0.24, { base: true }), LIGHT, { at: [16.6, TOP, BACK - 0.36] });
  // floating landing stage
  b.add(G.box(0.62, 0.05, 0.15), '#8a6a48', { at: [13.2, 0.05, -4.2], to: '#b8936a' });
  return stillWater(boats);
}
export const MOLE = { y: TOP, z: BACK - 0.36 };

// A cruising yacht, bow towards +x, about a unit long and 1.5 tall.
export function yacht({ sail = false, stripe = '#2d5f93' } = {}) {
  const b = new Bake(),
    n = 22;
  const ring = (k, y, sheer) => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        u = Math.cos(a), // +1 at the bow
        beam = 0.155 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), u > 0 ? 1.9 : 5)), 0.75);
      pts.push([u * 0.5 * (k * 0.25 + 0.75), y + sheer * u * u, -Math.sign(Math.sin(a)) * beam * k]);
    }
    return pts;
  };
  b.add(loft([ring(0.45, 0, 0), ring(0.86, 0.06, 0.005), ring(0.97, 0.115, 0.02)]), '#e8e2d4', { to: '#fffdf6' });
  b.add(loft([ring(0.975, 0.115, 0.02), ring(0.99, 0.138, 0.025)]), stripe);
  b.add(loft([ring(0.99, 0.138, 0.025), ring(1, 0.165, 0.03), ring(0.9, 0.17, 0.03), ring(0.02, 0.17, 0.0)]), '#f8efdc');
  b.add(G.rbox(0.3, 0.08, 0.15, 0.03), '#fffaf0', { at: [0.05, 0.2, 0] });
  for (const s of [-1, 1]) b.add(G.box(0.22, 0.03, 0.006), '#2a3b4c', { at: [0.05, 0.205, s * 0.077] });
  b.add(G.box(0.2, 0.012, 0.13), '#a4713f', { at: [-0.24, 0.182, 0] });
  b.add(G.cyl(0.009, 0.013, 1.42, 6, { base: true }), '#f4ead6', { at: [0.07, 0.16, 0] });
  b.add(G.cyl(0.008, 0.008, 0.44, 5), '#e8dcc4', { at: [-0.15, 0.33, 0], rot: [0, 0, Math.PI / 2] });
  b.add(G.box(0.16, 0.008, 0.008), '#e8dcc4', { at: [0.07, 1.1, 0] });
  for (const [x, z] of [[0.48, 0], [-0.47, 0], [0.05, 0.14], [0.05, -0.14]]) b.add(G.tube([[0.07, 1.54, 0], [x, 0.18, z]], 0.0045, 1, 3), '#dcd6c8');
  if (sail) b.add(G.extrude([[0.05, 0.36], [0.05, 1.42], [-0.36, 0.36]], 0.012), '#fffaf0');
  else b.add(G.cyl(0.026, 0.026, 0.38, 7), '#fff6e4', { at: [-0.14, 0.355, 0], rot: [0, 0, Math.PI / 2] });
  return b.build({ castShadow: false });
}
