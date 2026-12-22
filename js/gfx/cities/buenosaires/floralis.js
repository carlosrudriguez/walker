/**
 * Floralis Genérica in its round pool: six cupped petals of polished steel in
 * riveted panels, opened for the afternoon, with stamens and pistil, on a low
 * mound of lawn with paths and a kerb. Stands on y = 0, centred on the flower.
 * Uses kit.js, ./rods.js and the shapes of ../shared/; the water ripples are
 * modelled, so nothing here moves.
 */
import { THREE, G } from '../../kit.js';
import { addRaw, mix } from '../shared/shapes.js';
import { rod } from './rods.js';

const STEEL = '#7f90a2',
  BRIGHT = '#f6fbff';

// One petal along +x: its spine rises from the hub and curls outwards, and the
// blade is cupped towards the axis. Every panel mirrors a different piece of
// sky, so the colours are painted per facet: blue above, lawn and stone below.
function petal(L, W, start, curl, cup, turn, rand) {
  const nu = 12,
    nv = 5,
    spine = [[0.05, 0, start]];
  for (let i = 1; i <= nu; i++) {
    const t = start + curl * Math.pow((i - 0.5) / nu, 1.5),
      [r, y] = spine[i - 1];
    spine.push([r + (Math.sin(t) * L) / nu, y + (Math.cos(t) * L) / nu, t]);
  }
  const at = (i, j, off) => {
    const u = i / nu,
      w = Math.max(0.05 * (1 - u), W * Math.pow(Math.sin(Math.PI * (0.04 + 0.96 * u)), 0.6) * (1 - 0.3 * u)),
      v = (j / nv) * 2 - 1,
      [r, y, t] = spine[i],
      inward = cup * w * v * v - off,
      p = [r - Math.cos(t) * inward, y + Math.sin(t) * inward, (v * w) / 2];
    return [p[0] * Math.cos(turn) + p[2] * Math.sin(turn), p[1], -p[0] * Math.sin(turn) + p[2] * Math.cos(turn)];
  };
  const pos = [],
    colours = [];
  for (const side of [0, 1])
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const [a, e, f, g] = [at(i, j, side * 0.014), at(i, j + 1, side * 0.014), at(i + 1, j + 1, side * 0.014), at(i + 1, j, side * 0.014)],
          k = i / nu;
        const sheen = Math.pow(Math.abs(Math.sin(j * 0.9 + turn * 2 + i * 0.22)), 3);
        let c = side ? mix('#5c7490', '#d4e6f6', 0.15 + 0.5 * k + sheen * 0.4) : mix('#506882', '#f2f8fe', 0.1 + 0.5 * k + sheen * 0.55);
        if (k < 0.3) c = mix('#6a7468', '#a4b29a', rand() * 0.5 + k);
        c = c.clone().multiplyScalar(0.93 + rand() * 0.1);
        for (const p of side ? [a, f, e, a, g, f] : [a, e, f, a, f, g]) {
          pos.push(...p);
          colours.push(c.r, c.g, c.b);
        }
      }
  // the bright rolled edge
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  return { g, edges: [0, nv].map((j) => Array.from({ length: nu + 1 }, (_, i) => at(i, j, 0.007))) };
}

export function floralis(b, rand) {
  // mound, kerb, pool and ripples
  b.add(G.lathe([[1.75, 0], [1.6, 0.1], [1.42, 0.16], [1.3, 0.17]], 40), '#4e8a34', { to: '#8abc50', scale: [1, 1, 0.9] });
  b.add(G.lathe([[1.36, 0.15], [1.36, 0.2], [1.25, 0.2]], 44), '#cfc6b8', { to: '#f0e8da', scale: [1, 1, 0.9] });
  b.add(G.lathe([[1.25, 0.2], [1.2, 0.27], [1.13, 0.27], [1.12, 0.22]], 44), '#6c747c', { to: '#b4bcc2', scale: [1, 1, 0.9] });
  b.add(G.cyl(1.13, 1.13, 0.01, 40), '#2f8cc4', { at: [0, 0.235, 0], scale: [1, 1, 0.9] });
  const ripple = (r, c, t = 0.007) => b.add(G.torus(r, t, 3, 26), c, { at: [0, 0.241, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 0.9, 0.3] });
  for (const [r, c] of [[0.42, '#a8dcf4'], [0.62, '#6cbce4'], [0.84, '#8cccec'], [1.02, '#5cb0dc']]) ripple(r, c);
  for (let i = 0; i < 46; i++) {
    const a = rand() * 6.3,
      r = 0.35 + rand() * 0.72;
    b.add(G.box(0.05 + rand() * 0.12, 0.002, 0.012), i % 3 ? '#c4ecfa' : '#1c6ca4', { at: [r * Math.cos(a), 0.244, r * 0.88 * Math.sin(a)] });
  }
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 6.283;
    b.add(G.box(0.012, 0.07, 0.03), '#4c545c', { at: [1.24 * Math.cos(a), 0.235, 1.116 * Math.sin(a)], rot: [0, -a, 0] });
  }
  // plinth and hub
  b.add(G.cyl(0.2, 0.26, 0.09, 18, { base: true }), '#5c646c', { at: [0, 0.23, 0], to: '#98a2aa' });
  b.add(G.lathe([[0.2, 0], [0.19, 0.07], [0.12, 0.18], [0.05, 0.24]], 16), STEEL, { at: [0, 0.3, 0], to: BRIGHT });
  for (let k = 0; k < 6; k++) {
    const { g, edges } = petal(1.75, 0.92, 0.3, 1.02 + (k % 2) * 0.14, 0.34, (k * Math.PI) / 3 + 0.36, rand);
    g.translate(0, 0.32, 0);
    addRaw(b, g);
    for (const e of edges) b.add(G.tube(e, 0.01, 10, 3), '#b8c8d6', { at: [0, 0.32, 0], to: '#ffffff' });
  }
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 + 0.72,
      tip = [Math.cos(a) * 0.22, 1.32 + (k % 2) * 0.1, Math.sin(a) * 0.22];
    rod(b, [0, 0.45, 0], tip, 0.016, 0.009, '#9cabb8', 'matte', 5);
    b.add(G.sphere(1, 9, 6), '#c8d4de', { at: tip, scale: [0.034, 0.05, 0.034], to: '#ffffff' });
  }
  rod(b, [0, 0.45, 0], [0, 1.52, 0], 0.026, 0.013, '#a4b2be', 'matte', 7);
  b.add(G.sphere(0.055, 12, 8), '#c4d0da', { at: [0, 1.56, 0], to: '#ffffff' });
}
