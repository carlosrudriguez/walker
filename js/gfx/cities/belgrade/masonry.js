/**
 * Rough limestone for Belgrade's fortress: battered walls with buttresses, a
 * string course, arrow slits, weathered battlements and ivy, and the
 * many-sided towers with corbels and tiled roofs. The stones and tiles are the
 * skins of ../shared/skins.js. Works in scene units and adds to a Bake. Uses kit.js
 * and the shapes, streets and plants of ../shared/.
 */
import { THREE, G, mulberry } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { ivy } from '../shared/plants.js';
import { clad } from '../shared/skins.js';

const STONE = '#c6b4a2',
  PALE = '#e8dac8',
  CAP = '#ebdfd0',
  SHADE = '#a39385',
  SLOT = '#3f322e';
const TILE = '#b86850',
  TILE_LIGHT = '#e39a7c';
const rand = mulberry(173);

// A stone face on z = 0 from x = 0 to `w`; its height runs from h0 to h1.
export function stones(b, w, h0, h1 = h0, { at = [0, 0, 0], tone = STONE } = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, w, 0, 0, w, h1, 0, 0, 0, 0, w, h1, 0, 0, h0, 0], 3));
  g.computeVertexNormals();
  clad(b, 'stone', g, tone, { at, to: PALE });
}

function slit(b, x, y, z, h = 0.15) {
  b.add(pane(0.1, h + 0.05), CAP, { at: [x, y, z] });
  b.add(archPane(0.045, h), SLOT, { at: [x, y - h / 2, z + 0.004] });
}

/**
 * A battlemented wall through [x, z, foot, top] points, walked from left to
 * right as seen from outside. `vines` lists the fractions along each stretch
 * where ivy climbs.
 */
export function rampart(b, points, { thick = 0.2, merlons = true, vines = [], props = true } = {}) {
  for (let i = 1; i < points.length; i++) {
    const [x0, z0, f0, t0] = points[i - 1],
      [x1, z1, f1, t1] = points[i];
    const w = Math.hypot(x1 - x0, z1 - z0),
      foot = Math.min(f0, f1) - 0.08;
    const top = (x) => t0 - foot + ((t1 - t0) * x) / w;
    b.sub({ at: [x0, foot, z0], rot: [0, Math.atan2(z0 - z1, x1 - x0), 0] }, (p) => {
      stones(p, w, t0 - foot, t1 - foot);
      // the body behind the face carries the shadow and the wall walk
      p.add(G.extrude([[0, 0], [w, 0], [w, t1 - foot], [0, t0 - foot]], thick), SHADE, { at: [0, 0, -thick / 2 - 0.004], to: CAP });
      const lean = Math.atan2(t1 - t0, w);
      p.add(G.box(w / Math.cos(lean), 0.026, 0.05), CAP, { at: [w / 2, top(w / 2) - 0.1, 0.012], rot: [0, 0, lean] });
      p.add(G.box(w, 0.1, 0.07), SHADE, { at: [w / 2, 0.05, 0.02], to: STONE });
      const low = Math.min(t0, t1) - foot;
      if (props && w > 1.1 && low > 0.5) {
        const n = Math.floor(w / 1.05);
        for (let k = 0; k < n; k++) {
          const x = ((k + 0.5) / n) * w,
            h = top(x) * 0.74;
          // a sloping buttress with stone faces
          const side = [[0, 0], [0.15, 0], [0.05, h], [0, h]];
          p.add(G.extrude(side, 0.15), SHADE, { at: [x, 0, 0], rot: [0, -Math.PI / 2, 0], to: STONE });
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute([-0.076, 0, 0.152, 0.076, 0, 0.152, 0.076, h, 0.052, -0.076, 0, 0.152, 0.076, h, 0.052, -0.076, h, 0.052], 3));
          g.computeVertexNormals();
          clad(p, 'stone', g, STONE, { at: [x, 0, 0.002], to: PALE });
          p.add(G.box(0.17, 0.03, 0.09), CAP, { at: [x, h + 0.01, 0.03], rot: [0.5, 0, 0] });
          if (k) slit(p, (k / n) * w, low * 0.56, 0.006, 0.13);
        }
      }
      for (const u of vines) ivy(p, u * w, 0.02, 0.02, 0.34 + rand() * 0.3, (top(u * w) - 0.06) * (0.66 + rand() * 0.34), rand);
      if (!merlons) return;
      const n = Math.max(2, Math.round(w / 0.17));
      for (let k = 0; k < n; k++) {
        const x = ((k + 0.5) / n) * w,
          h = rand() < 0.09 ? 0.045 : 0.085 + rand() * 0.02; // some have crumbled
        box(p, STONE, x, top(x) + h / 2 - 0.005, -0.035, 0.1, h, 0.08, PALE);
        if (h > 0.06) box(p, CAP, x, top(x) + h, -0.035, 0.115, 0.014, 0.095);
      }
    });
  }
}

/**
 * A tower with `sides` faces standing on y = 0: stone faces, arrow slits, a
 * ring of corbels under the eaves and a tiled roof rising by `rise`.
 */
export function bulwark(b, { r, h, sides = 6, rise = 0.5, turn = 0, slits = 2, door = false, vine = false }) {
  const step = (Math.PI * 2) / sides,
    w = 2 * r * Math.sin(step / 2),
    apothem = r * Math.cos(step / 2);
  b.add(G.cyl(r * 0.985, r, h, sides, { base: true }), SHADE, { rot: [0, turn + step / 2, 0], to: '#c9baa9' });
  for (let i = 0; i < sides; i++) {
    const a = turn + i * step;
    if (Math.cos(a) < -0.3) continue;
    b.sub({ rot: [0, a, 0] }, (p) => p.sub({ at: [-w / 2, 0, apothem + 0.006] }, (q) => {
      stones(q, w, h);
      box(q, SHADE, w / 2, 0.06, 0.012, w + 0.03, 0.12, 0.05, STONE);
      box(q, CAP, w / 2, h * 0.72, 0.008, w + 0.02, 0.024, 0.03);
      for (let k = 0; k < slits; k++) slit(q, w * (k % 2 ? 0.66 : 0.38), h * (0.34 + (0.3 * k) / Math.max(1, slits - 1)) + (i % 2) * 0.06, 0.006);
      // embrasures between corbels under the roof
      const n = Math.max(3, Math.round(w / 0.13));
      for (let k = 0; k < n; k++) {
        const x = ((k + 0.5) / n) * w;
        if (k % 2) q.add(pane(0.06, 0.09), SLOT, { at: [x, h - 0.12, 0.006] });
        box(q, STONE, ((k + 0.02) / n) * w, h - 0.05, 0.022, 0.035, 0.07, 0.05, CAP);
      }
      for (const u of [0, w]) for (let k = 0; k < h / 0.16; k++) box(q, k % 2 ? CAP : PALE, u, 0.09 + k * 0.16, -0.006, k % 2 ? 0.075 : 0.11, 0.07, 0.03);
      if (door && Math.abs(Math.sin(a)) < 0.3) {
        q.add(archPane(0.26, 0.4), CAP, { at: [w / 2, 0, 0.012] });
        q.add(archPane(0.19, 0.35), '#5a4030', { at: [w / 2, 0, 0.018], to: '#8a6248' });
        for (const e of [-0.05, 0, 0.05]) q.add(pane(0.006, 0.28), '#3c2a22', { at: [w / 2 + e, 0.15, 0.022] });
      }
      if (vine && i === 0) ivy(q, w * 0.24, 0.02, 0.014, 0.4, h * 0.62, rand);
    }));
  }
  const R = r * 1.1;
  b.add(G.cyl(R, R * 0.96, 0.035, sides), '#6f4a3c', { at: [0, h + 0.015, 0], rot: [0, turn + step / 2, 0] });
  // a slight kick at the eaves, then the roof
  for (const [r0, r1, y0, y1] of [[R * 1.03, R * 0.8, 0.03, 0.03 + rise * 0.16], [R * 0.8, 0.001, 0.03 + rise * 0.16, 0.03 + rise]]) {
    for (let i = 0; i < sides; i++) {
      const a = turn + i * step;
      if (Math.cos(a) < -0.6) continue;
      const [s, c] = [Math.sin(step / 2), Math.cos(step / 2)];
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-r0 * s, y0, r0 * c, r0 * s, y0, r0 * c, r1 * s, y1, r1 * c, -r0 * s, y0, r0 * c, r1 * s, y1, r1 * c, -r1 * s, y1, r1 * c], 3));
      g.computeVertexNormals();
      clad(b, 'tile', g, TILE, { at: [0, h, 0], rot: [0, a, 0], to: TILE_LIGHT });
    }
  }
  for (let i = 0; i < sides; i++) {
    const a = turn + (i + 0.5) * step;
    if (Math.cos(a) > -0.4) b.add(G.tube([[R * 1.03 * Math.sin(a), h + 0.035, R * 1.03 * Math.cos(a)], [R * 0.8 * Math.sin(a), h + 0.035 + rise * 0.16, R * 0.8 * Math.cos(a)], [0, h + rise + 0.035, 0]], 0.014, 5, 4), '#d8886a', { to: '#f0b294' });
  }
  b.add(G.lathe([[0.045, 0], [0.03, 0.03], [0.012, 0.05], [0.03, 0.08], [0.026, 0.1], [0.006, 0.12], [0.004, 0.22], [0, 0.22]], 8), '#c88a34', { at: [0, h + rise + 0.01, 0], to: '#ffd880' });
}

// The lower gate: a square block with a round-headed passage and a coat of arms.
export function gatehouse(b, { w, h, d }) {
  stones(b, w, h, h, { at: [-w / 2, 0, d / 2 + 0.005] });
  b.sub({ at: [w / 2 + 0.005, 0, d / 2], rot: [0, Math.PI / 2, 0] }, (p) => stones(p, d, h));
  box(b, SHADE, 0, h / 2, 0, w, h, d, CAP);
  for (const e of [-1, 1]) {
    for (let k = 0; k < 6; k++) box(b, k % 2 ? CAP : PALE, e * (w / 2 - (k % 2 ? 0.04 : 0.06)), 0.07 + k * 0.13, d / 2 + 0.01, k % 2 ? 0.08 : 0.12, 0.11, 0.03);
    box(b, SHADE, e * 0.38, 0.32, d / 2 + 0.03, 0.09, 0.64, 0.06, PALE);
    box(b, CAP, e * 0.38, 0.65, d / 2 + 0.035, 0.12, 0.035, 0.08);
    slit(b, e * 0.56, 0.42, d / 2 + 0.008, 0.16);
  }
  b.add(archPane(0.56, 0.62), CAP, { at: [0, 0, d / 2 + 0.012] });
  for (let i = 0; i < 11; i++) {
    const a = ((i + 0.5) / 11) * Math.PI;
    b.add(G.box(0.052, 0.085, 0.03), i % 2 ? '#d8c6b2' : '#f2e6d6', { at: [0.248 * Math.cos(a), 0.34 + 0.248 * Math.sin(a), d / 2 + 0.018], rot: [0, 0, a - Math.PI / 2] });
  }
  b.add(archPane(0.42, 0.54), '#6a4c3a', { at: [0, 0, d / 2 + 0.018], to: '#2b2224' });
  // oak leaves with iron bands and studs
  for (let i = -3; i <= 3; i++) b.add(pane(0.006, 0.44), '#3a2820', { at: [i * 0.055, 0.22, d / 2 + 0.022] });
  for (const y of [0.1, 0.24, 0.36]) {
    b.add(pane(0.4, 0.018), '#7c7068', { at: [0, y, d / 2 + 0.025] });
    for (let i = 0; i < 6; i++) b.add(G.ico(0.008, 0), '#b8a898', { at: [-0.17 + i * 0.068, y, d / 2 + 0.028] });
  }
  b.add(G.extrude([[0, -0.075], [0.055, -0.02], [0.055, 0.055], [-0.055, 0.055], [-0.055, -0.02]], 0.02), '#d8c8b4', { at: [0, 0.73, d / 2 + 0.02], to: '#fff4e2' });
  for (const [u, v, s, t] of [[0, 0, 0.018, 0.09], [0, 0.012, 0.075, 0.018]]) b.add(pane(s, t), '#a8413c', { at: [u, 0.725 + v, d / 2 + 0.032] });
  box(b, CAP, 0, h + 0.015, 0.02, w + 0.08, 0.04, d + 0.06);
  const n = Math.round(w / 0.17);
  for (let k = 0; k < n; k++) {
    box(b, STONE, ((k + 0.5) / n - 0.5) * w, h + 0.075, d / 2 - 0.04, 0.1, 0.1, 0.09, PALE);
    box(b, CAP, ((k + 0.5) / n - 0.5) * w, h + 0.13, d / 2 - 0.04, 0.115, 0.014, 0.105);
  }
}
