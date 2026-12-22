/**
 * The Japanese Pagoda of Tivoli: four storeys of red lacquer under dark tiled
 * roofs with upturned corners, each eave strung with lights, a gilt finial of
 * rings, and the landing stage at its foot. It stands on y = 0, centred.
 * Uses kit.js, ./nimb.js for the bulbs, ./parts.js and ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, gilt, rod } from './parts.js';
import { bulbs } from './nimb.js';

const RED = '#9c2018',
  RED_LIGHT = '#e0503a';

/** A square roof, `e` half its width at the eave, `i` at the top, corners lifted. */
function sweepRoof(e, i, h, lift) {
  const pos = [],
    N = 8,
    M = 4;
  const at = (side, u, v) => {
    const half = e + (i - e) * v,
      x = u * half,
      y = h * Math.pow(v, 1.5) + lift * Math.pow(Math.abs(u), 5) * Math.pow(1 - v, 2),
      z = half + 0.03 * Math.pow(Math.abs(u), 5) * (1 - v),
      [c, s] = [Math.cos(side), Math.sin(side)];
    return [x * c + z * s, y, -x * s + z * c];
  };
  for (let k = 0; k < 4; k++)
    for (let a = 0; a < N; a++)
      for (let d = 0; d < M; d++) {
        const [u0, u1, v0, v1] = [(a / N) * 2 - 1, ((a + 1) / N) * 2 - 1, d / M, (d + 1) / M],
          s = (k * Math.PI) / 2;
        pos.push(at(s, u0, v0), at(s, u1, v0), at(s, u1, v1), at(s, u0, v0), at(s, u1, v1), at(s, u0, v1));
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos.flat(), 3));
  g.computeVertexNormals();
  return g;
}

export function pagoda(b) {
  // the stage of planks on posts, with a red rail
  box(b, '#7a5436', 0, 0.06, 0, 1.75, 0.05, 1.5, '#a8794e');
  for (let i = -8; i <= 8; i++) b.add(pane(0.008, 1.5), '#5c3c26', { at: [i * 0.1, 0.087, 0], rot: [-Math.PI / 2, 0, 0], ...FINE });
  for (const e of [-1, 1]) {
    for (const x of [0.86, 0.32]) {
      rod(b, [e * x, 0.05, 0.73], [e * x, 0.32, 0.73], 0.022, RED, { to: RED_LIGHT });
      b.add(G.sphere(0.03, 6, 5), PAL.gold, { at: [e * x, 0.34, 0.73], to: PAL.goldLight });
    }
    for (const y of [0.18, 0.28]) rod(b, [e * 0.32, y, 0.73], [e * 0.86, y, 0.73], 0.012, RED_LIGHT);
  }
  let y = 0.085;
  for (let i = 0; i < 4; i++) {
    const w = 1.02 - i * 0.18,
      h = 0.43 - i * 0.035;
    box(b, '#5c140f', 0, y + h / 2, 0, w - 0.05, h, w - 0.05, RED);
    for (const a of [0, -Math.PI / 2, Math.PI / 2]) b.sub({ rot: [0, a, 0] }, (p) => p.sub({ at: [0, y, w / 2 - 0.025] }, (q) => {
      // lattice screens lit from within, between lacquered posts
      const n = i < 2 ? 4 : 3;
      for (let k = 0; k < n; k++) {
        const x = ((k + 0.5) / n - 0.5) * w * 0.94,
          pw = (w * 0.94) / n - 0.05;
        q.add(pane(pw, h * 0.6), '#ffb84a', { at: [x, h * 0.45, 0.004], to: '#ffe7a0', mat: 'glow' });
        for (let m = 1; m < 4; m++) q.add(pane(0.008, h * 0.6), RED, { at: [x + (m / 4 - 0.5) * pw, h * 0.45, 0.008], ...FINE });
        for (let m = 0; m <= 3; m++) q.add(pane(pw + 0.02, 0.01), RED, { at: [x, h * (0.15 + m * 0.2), 0.009], ...FINE });
        q.add(pane(pw, 0.05), '#1f6a5c', { at: [x, h * 0.86, 0.006], to: '#4fb09a', ...FINE });
        q.add(pane(0.032, 0.032), PAL.goldLight, { at: [x, h * 0.86, 0.01], rot: [0, 0, 0.785], ...FINE });
      }
      for (let k = 0; k <= n; k++) box(q, RED, (k / n - 0.5) * w * 0.96, h / 2, 0.02, 0.036, h, 0.036, RED_LIGHT);
      // a rail round every storey
      for (const v of [0.03, 0.11]) box(q, RED_LIGHT, 0, v, 0.065, w + 0.09, 0.016, 0.018);
      for (let k = 0; k <= 8; k++) q.add(pane(0.012, 0.09), RED_LIGHT, { at: [(k / 8 - 0.5) * (w + 0.08), 0.07, 0.075], ...FINE });
    }));
    y += h;
    const e = w / 2 + 0.24 - i * 0.012;
    box(b, '#7c1a14', 0, y - 0.012, 0, w + 0.14, 0.03, w + 0.14, RED_LIGHT);
    clad(b, 'tile', sweepRoof(e, w / 2 - 0.1, 0.24, 0.12), '#1f3a34', { at: [0, y, 0], to: '#5f8478' });
    b.add(sweepRoof(e - 0.004, e - 0.07, 0.01, 0.115), '#8c2018', { at: [0, y - 0.022, 0], to: RED_LIGHT });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.add(G.cone(0.022, 0.14, 5), PAL.gold, { at: [sx * (e + 0.035), y + 0.165, sz * (e + 0.035)], rot: [sz * 0.55, 0, -sx * 0.55], to: PAL.goldLight, mat: 'spark' });
      if (sz > 0) {
        // a bell of light hangs from each corner
        rod(b, [sx * e, y + 0.1, sz * e], [sx * e, y - 0.0, sz * e], 0.004, PAL.iron, { seg: 3 });
        b.add(G.sphere(0.032, 7, 6), '#ff8a4a', { at: [sx * e, y - 0.035, sz * e], to: '#ffe0a0', mat: 'glow' });
      }
    }
    for (const a of [0, -Math.PI / 2, Math.PI / 2]) b.sub({ rot: [0, a, 0] }, (p) => {
      const n = 13;
      for (let k = 0; k <= n; k++) {
        const u = (k / n) * 2 - 1;
        p.add(pane(0.03, 0.03), PAL.bulb, { at: [u * e, y - 0.012 + 0.12 * Math.pow(Math.abs(u), 5), e + 0.012 + 0.03 * Math.pow(Math.abs(u), 5)], rot: [0, 0, 0.785], mat: 'glow' });
      }
    });
    y += 0.175;
  }
  b.add(G.pyramid(0.34, 0.2), '#1f3a34', { at: [0, y - 0.0, 0], to: '#5f8478' });
  rod(b, [0, y + 0.14, 0], [0, y + 0.62, 0], 0.016, PAL.gold, { r2: 0.004, to: PAL.goldLight, mat: 'spark' });
  for (let k = 0; k < 5; k++) gilt(b, G.torus(0.062 - k * 0.009, 0.012, 5, 10), [0, y + 0.23 + k * 0.066, 0], { rot: [Math.PI / 2, 0, 0], mat: 'spark' });
  gilt(b, G.sphere(0.03, 8, 6), [0, y + 0.585, 0], { mat: 'spark' });
  bulbs(b, [-0.86, 0.09, 0.755], [0.86, 0.09, 0.755], 0.12);
}
