/**
 * Furniture of the quay: beds of tulips in flower, upright Dutch bicycles,
 * slatted green benches, tall lanterns and Amsterdam's bollards. Models stand on
 * y = 0 and are added to a Bake. Uses kit.js and the shapes and streets of
 * ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { addRaw, mix, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';

const IRON = '#23262b';
const TULIPS = [['#d42a20', '#ff6a48'], ['#e8641c', '#ffa84a'], ['#e88a9c', '#ffd0d8'], ['#f0b418', '#ffe46a'], ['#e2487c', '#ff9cc0'], ['#f6ece0', '#ffffff']];

function tulip(b, x, y, z, tall, tones, rand) {
  const lean = (rand() - 0.5) * 0.16,
    top = [x + lean * tall, y + tall, z];
  b.add(G.tube([[x, y, z], top], 0.007, 1, 4), '#4c8a2e', { to: '#8cc04a' });
  const [low, high] = tones;
  b.add(G.lathe([[0.008, 0], [0.036, 0.014], [0.048, 0.05], [0.04, 0.088], [0.022, 0.104]], 7), low, { at: top, rot: [0, rand() * 3, -lean], to: high });
  // three outer petals with pointed tips
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1 + rand() * 0.5;
    b.add(G.extrude([[-0.03, 0.02], [0.03, 0.02], [0.034, 0.066], [0, 0.128], [-0.034, 0.066]], 0.006), low, { at: [top[0] + 0.04 * Math.sin(a), top[1], z + 0.04 * Math.cos(a)], rot: [0, a, 0], to: mix(high, '#ffffff', 0.15) });
  }
}

/** A low bed of tulips `w` wide; `tones` picks colours from TULIPS. */
export function tulips(b, x, z, w, rand, tones) {
  const d = 0.34;
  box(b, '#7a5440', x, 0.035, z, w + 0.08, 0.07, d + 0.06, '#b08466');
  box(b, '#3f2f26', x, 0.066, z, w, 0.02, d);
  const pos = [],
    colours = [];
  const n = Math.round(w / 0.022);
  for (let i = 0; i < n; i++) {
    // broad leaves, each a folded blade
    const u = x + ((i + rand()) / n - 0.5) * w * 0.98,
      v = z + (rand() - 0.5) * d * 0.9,
      h = 0.13 + rand() * 0.12,
      bend = (rand() - 0.5) * 0.16,
      c = mix('#3f7a2a', '#9ccc50', rand()),
      dark = mix('#2c5c22', '#5c9434', rand());
    for (const [p, tone] of [[[u - 0.02, 0.07, v, u + 0.004, 0.07, v + 0.012, u + bend, 0.07 + h, v], dark], [[u + 0.004, 0.07, v + 0.012, u + 0.026, 0.07, v, u + bend, 0.07 + h, v], c]]) {
      pos.push(...p);
      for (let k = 0; k < 3; k++) colours.push(tone.r, tone.g, tone.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => [0, 0.6, 0.8][i % 3]), 3));
  addRaw(b, g);
  const m = Math.round(w / 0.105);
  for (let i = 0; i < m; i++) {
    const back = i % 2,
      u = x + ((i + 0.5) / m - 0.5) * w * 0.95 + (rand() - 0.5) * 0.03;
    tulip(b, u, 0.07, z + (back ? -0.09 : 0.07) + (rand() - 0.5) * 0.06, (back ? 0.33 : 0.24) + rand() * 0.05, TULIPS[tones[Math.floor(rand() * tones.length)]], rand);
  }
}

/** An upright city bicycle on its stand, facing `dir`. */
export function bicycle(b, x, z, { dir = 1, turn = 0, tone = '#20302e', basket = '#b0703c' } = {}) {
  b.sub({ at: [x, 0, z], rot: [-0.06, turn + (dir < 0 ? Math.PI : 0), 0], scale: 0.88 }, (p) => {
    const R = 0.2,
      rear = [-0.32, R],
      fore = [0.32, R],
      bar = (from, to, r = 0.013, c = tone, w = 0) => p.add(G.tube([[...from, w], [...to, w]], r, 1, 5), c, { to: mix(c, '#8ca09c', 0.35) });
    for (const [u, v] of [rear, fore]) {
      p.add(G.torus(R, 0.014, 5, 20), '#1b1c20', { at: [u, v, 0], to: '#3c3e44' });
      p.add(G.torus(R - 0.018, 0.006, 3, 18), '#c0c4c8', { at: [u, v, 0] });
      for (let i = 0; i < 6; i++) p.add(G.box(0.0045, R * 1.9, 0.0045), '#aeb4ba', { at: [u, v, 0], rot: [0, 0, (i * Math.PI) / 6] });
      p.add(G.cyl(0.018, 0.018, 0.05, 7), '#8c9298', { at: [u, v, 0], rot: [Math.PI / 2, 0, 0] });
      p.add(G.torus(R + 0.022, 0.009, 3, 9, 2.1), tone, { at: [u, v, 0], rot: [0, 0, 0.55] });
    }
    const crank = [-0.02, 0.17],
      seat = [-0.13, 0.47],
      head = [0.225, 0.5];
    bar(crank, seat);
    bar(crank, head);
    bar([-0.115, 0.4], [0.235, 0.44]);
    bar(rear, crank, 0.009);
    bar(rear, [-0.12, 0.43], 0.009);
    bar(fore, [0.21, 0.58], 0.012);
    // saddle, handlebars, bell and lamp
    p.add(G.extrude([[-0.09, 0], [0.07, 0.006], [0.075, 0.022], [-0.05, 0.034], [-0.095, 0.026]], 0.07), '#5a3a28', { at: [-0.14, 0.485, 0], to: '#9a6844' });
    p.add(G.tube([[0.13, 0.585, 0.11], [0.19, 0.61, 0.1], [0.215, 0.605, 0], [0.19, 0.61, -0.1], [0.13, 0.585, -0.11]], 0.009, 10, 4), '#b8bec4');
    for (const s of [-1, 1]) p.add(G.box(0.07, 0.022, 0.022), '#4a3024', { at: [0.115, 0.58, s * 0.112] });
    p.add(G.sphere(0.024, 7, 5), '#fff0b8', { at: [0.27, 0.5, 0] });
    // wicker basket in front, carrier behind
    p.add(G.cyl(0.095, 0.072, 0.13, 10, { base: true }), mix(basket, '#3c2418', 0.35), { at: [0.33, 0.49, 0], to: mix(basket, '#ffdca0', 0.35) });
    for (const v of [0.53, 0.57, 0.618]) p.add(G.torus(0.082 + (v - 0.49) * 0.12, 0.006, 3, 12), '#7a4a28', { at: [0.33, v, 0], rot: [Math.PI / 2, 0, 0] });
    box(p, tone, -0.36, 0.445, 0, 0.24, 0.012, 0.08);
    p.add(G.box(0.012, 0.1, 0.02), '#c8302a', { at: [-0.485, 0.42, 0] });
    // chain case, cranks, pedals and stand
    p.add(G.extrude([[-0.32, 0.165], [-0.02, 0.12], [0.025, 0.17], [-0.02, 0.22], [-0.32, 0.225]], 0.018), tone, { at: [0, 0, 0.024], to: '#5c726e' });
    p.add(G.box(0.012, 0.17, 0.012), '#a8aeb4', { at: [-0.02, 0.17, 0.05], rot: [0, 0, 0.7] });
    for (const s of [-1, 1]) p.add(G.box(0.06, 0.018, 0.04), '#26282c', { at: [-0.02 - s * 0.055, 0.17 + s * 0.065, s * 0.06] });
    bar([-0.1, 0.19], [-0.15, 0.005], 0.007, '#8c9298', 0.05);
  });
}

export function bench(b, x, z) {
  const green = '#1f6a48',
    light = '#4a9c70';
  for (let i = 0; i < 4; i++) b.add(G.box(1.08, 0.022, 0.052), green, { at: [x, 0.235, z - 0.09 + i * 0.062], to: light });
  for (let i = 0; i < 4; i++) b.add(G.box(1.08, 0.05, 0.02), green, { at: [x, 0.3 + i * 0.065, z - 0.125 - i * 0.012], rot: [-0.18, 0, 0], to: light });
  for (const s of [-1, 1]) {
    b.add(G.tube([[x + s * 0.48, 0, z + 0.13], [x + s * 0.48, 0.2, z + 0.1], [x + s * 0.48, 0.225, z - 0.11], [x + s * 0.48, 0.53, z - 0.18]], 0.018, 10, 5), IRON, { to: '#4c5258' });
    b.add(G.tube([[x + s * 0.48, 0, z - 0.17], [x + s * 0.48, 0.22, z - 0.1]], 0.016, 1, 5), IRON);
    b.add(G.tube([[x + s * 0.48, 0.36, z - 0.13], [x + s * 0.48, 0.38, z + 0.05], [x + s * 0.48, 0.24, z + 0.11]], 0.015, 7, 5), IRON);
  }
}

/** A tall lantern on a fluted post. */
export function lamp(b, x, z, h = 1.36) {
  b.add(G.lathe([[0.075, 0], [0.078, 0.05], [0.05, 0.075], [0.055, 0.2], [0.04, 0.24], [0.026, 0.27], [0.022, h - 0.12], [0.036, h - 0.1], [0.036, h - 0.07], [0.02, h - 0.05], [0.03, h]], 9), IRON, { at: [x, 0, z], to: '#4a5058' });
  b.add(G.torus(0.034, 0.01, 4, 9), IRON, { at: [x, 0.62, z], rot: [Math.PI / 2, 0, 0] });
  for (const s of [-1, 1]) b.add(G.tube([[x, h - 0.17, z], [x + s * 0.13, h - 0.17, z]], 0.009, 1, 4), IRON);
  b.add(G.cyl(0.115, 0.07, 0.21, 6, { base: true }), '#f2dcae', { at: [x, h, z], to: '#fff8e2', mat: 'glow' });
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.0) / 6) * Math.PI * 2;
    b.add(G.tube([[x + 0.072 * Math.sin(a), h, z + 0.072 * Math.cos(a)], [x + 0.118 * Math.sin(a), h + 0.21, z + 0.118 * Math.cos(a)]], 0.007, 1, 4), IRON);
  }
  b.add(G.cyl(0.078, 0.078, 0.02, 6), IRON, { at: [x, h, z] });
  b.add(G.lathe([[0.145, 0], [0.13, 0.025], [0.075, 0.075], [0.05, 0.12], [0.02, 0.14], [0.026, 0.165], [0, 0.2]], 6), IRON, { at: [x, h + 0.205, z], to: '#5a6068' });
}

/** An iron post of the kind that lines the quays, with its three crosses. */
export function bollard(b, x, z) {
  b.add(G.lathe([[0.038, 0], [0.03, 0.03], [0.026, 0.22], [0.034, 0.235], [0.034, 0.255], [0.02, 0.285], [0, 0.295]], 8), '#5e2a26', { at: [x, 0, z], to: '#a04a40' });
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) b.add(pane(0.006, 0.026), '#f4e4d0', { at: [x, 0.1 + i * 0.038, z + 0.031], rot: [0, 0, s * 0.785] });
}
