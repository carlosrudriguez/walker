/**
 * Life along the far pavement: cast-iron lamps with three globes and their pools
 * of light, strings of papel picado that swing between them, a taco stand with
 * its customers, a newspaper kiosk and a shoeshine chair.
 * papel() and pools() return meshes of their own; the rest is added to a Bake.
 * Uses kit.js, ./parts.js and the figures of ./people.js.
 */
import { THREE, G, canvasTex } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { slabOn } from './parts.js';
import { COATS, person } from './people.js';

const IRON = '#262c34',
  PAPER = ['#e0388a', '#1f9ac0', '#f6c81f', '#7a4ab0', '#3aa05c', '#f07f2a', '#fff4e4'];

/** A lamp standard with a fluted post, two scrolled arms and three globes. */
export function farol(b, x, z, h = 1.08) {
  b.add(G.lathe([[0.072, 0], [0.066, 0.05], [0.038, 0.08], [0.044, 0.22], [0.021, 0.26], [0.016, h - 0.22], [0.03, h - 0.2], [0.012, h - 0.17], [0.028, h]], 6), IRON, { at: [x, 0, z], to: '#48505c' });
  for (const e of [-1, 1]) {
    b.add(G.torus(0.07, 0.01, 3, 7, Math.PI), IRON, { at: [x + e * 0.075, h - 0.2, z], rot: [Math.PI, 0, 0] });
    b.add(G.cyl(0.03, 0.01, 0.034, 5, { base: true, open: true }), IRON, { at: [x + e * 0.145, h - 0.2, z] });
    b.add(G.sphere(0.048, 7, 5), '#ffdf90', { at: [x + e * 0.145, h - 0.13, z], to: '#fffbe0', mat: 'glow' });
  }
  b.add(G.sphere(0.057, 7, 5), '#ffdf90', { at: [x, h + 0.05, z], to: '#fffbe0', mat: 'glow' });
  b.add(G.cone(0.018, 0.05, 5, { base: true }), IRON, { at: [x, h + 0.1, z] });
}

/** Warm light on the ground under lamps at [x, z, radius]. */
export function pools(spots, y) {
  const pos = [],
    uv = [];
  for (const [x, z, r] of spots) {
    const near = Math.min(z + r, -0.06), // it stops short of the field
      v = (near - z + r) / (2 * r);
    pos.push(x - r, y, z - r, x - r, y, near, x + r, y, near, x - r, y, z - r, x + r, y, near, x + r, y, z - r);
    uv.push(0, 0, 0, v, 1, v, 0, 0, 1, v, 1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const map = canvasTex(64, 64, (c, w) => {
    const s = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    s.addColorStop(0, 'rgba(255,196,110,1)');
    s.addColorStop(1, 'rgba(255,170,90,0)');
    c.fillStyle = s;
    c.fillRect(0, 0, w, w);
  });
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
  mesh.renderOrder = 2;
  return mesh;
}

// Cut tissue paper: a flower among diamonds over a scalloped edge. The strip on
// the right is solid, for the string.
function cutPaper(c, w, h) {
  c.fillStyle = '#fff';
  c.fillRect(0, 0, w * 0.75, h);
  c.fillRect(w * 0.82, 0, w * 0.18, h);
  c.globalCompositeOperation = 'destination-out';
  const s = w / 128,
    dot = (x, y, r) => {
      c.beginPath();
      c.arc(x * s, y * s, r * s, 0, 7);
      c.fill();
    };
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.moveTo(i * 16 * s, h);
    c.lineTo((i * 16 + 8) * s, h - 14 * s);
    c.lineTo((i * 16 + 16) * s, h);
    c.fill();
  }
  for (let i = 0; i < 8; i++) dot(48 + 18 * Math.cos(i * 0.785), 54 + 18 * Math.sin(i * 0.785), 5.4);
  dot(48, 54, 7);
  for (const [x, y] of [[13, 20], [83, 20], [13, 88], [83, 88], [13, 54], [83, 54]]) {
    c.beginPath();
    c.moveTo(x * s, (y - 9) * s);
    c.lineTo((x + 6) * s, y * s);
    c.lineTo(x * s, (y + 9) * s);
    c.lineTo((x - 6) * s, y * s);
    c.fill();
  }
  for (let x = 28; x < 70; x += 10) for (const y of [10, 94]) c.fillRect(x * s, y * s, 5 * s, 9 * s);
  c.globalCompositeOperation = 'source-over';
}

/** Strings of paper from [x0, x1] pairs at height y; update() swings them. */
export function papel(spans, y, z, rand) {
  const pos = [],
    uv = [],
    colours = [];
  const quad = (x0, y0, x1, y1, h, u0, u1, tone) => {
    pos.push(x0, y0 - h, 0, x1, y1 - h, 0, x1, y1, 0, x0, y0 - h, 0, x1, y1, 0, x0, y0, 0);
    uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
    for (let k = 0; k < 6; k++) colours.push(tone.r * 0.8, tone.g, tone.b * 1.5);
  };
  for (const [x0, x1] of spans) {
    const sag = (x) => -0.72 * ((x - x0) / (x1 - x0)) * (1 - (x - x0) / (x1 - x0)),
      n = Math.floor((x1 - x0 - 0.1) / 0.19),
      dark = new THREE.Color('#5a4844');
    for (let i = 0; i < 10; i++) {
      const [a, e] = [x0 + ((x1 - x0) * i) / 10, x0 + ((x1 - x0) * (i + 1)) / 10];
      quad(a, sag(a) + 0.005, e, sag(e) + 0.005, 0.01, 0.86, 0.95, dark);
    }
    let k = Math.floor(rand() * 7);
    for (let i = 0; i < n; i++) {
      const a = (x0 + x1) / 2 + (i - n / 2) * 0.19 + 0.015;
      k = (k + 1 + Math.floor(rand() * 3)) % 7;
      quad(a, sag(a), a + 0.16, sag(a + 0.16), 0.135, 0.01, 0.74, new THREE.Color(PAPER[k]));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  const object = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, cutPaper), vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 }));
  object.position.set(0, y, z);
  return { object, update: (t) => (object.rotation.x = Math.sin(t * 1.4) * 0.16 + Math.sin(t * 3.1) * 0.04) };
}

/** The taco stand: cart, trompo, griddle, salsas, awning, stools and friends. */
export function taqueria(b, x, z, rand) {
  slabOn(b, '#f4ece0', x, 0.09, z, 0.84, 0.31, 0.4, '#ffffff');
  box(b, '#e0388a', x, 0.2, z + 0.002, 0.845, 0.07, 0.4);
  for (let i = 0; i < 9; i++) b.add(pane(0.03, 0.03), i % 2 ? '#f6c81f' : '#fff4e4', { at: [x - 0.36 + i * 0.09, 0.2, z + 0.204], rot: [0, 0, Math.PI / 4] });
  slabOn(b, '#b4bcc2', x, 0.4, z, 0.92, 0.03, 0.48, '#f0f4f4');
  for (const e of [-0.3, 0.3]) {
    b.add(G.torus(0.07, 0.016, 5, 14), '#24262c', { at: [x + e, 0.085, z + 0.21] });
    for (let k = 0; k < 3; k++) b.add(G.box(0.13, 0.01, 0.008), '#c4ccd2', { at: [x + e, 0.085, z + 0.21], rot: [0, 0, k * 1.05] });
  }
  for (const u of [-0.43, 0.43]) for (const v of [-0.2, 0.2]) b.add(G.cyl(0.011, 0.011, 0.56, 5, { base: true }), '#d8dce0', { at: [x + u, 0.42, z + v] });
  // striped awning with a scalloped edge
  for (let i = 0; i < 10; i++) {
    const u = x + ((i + 0.5) / 10 - 0.5) * 1.08,
      c = i % 2 ? '#fff6e4' : '#d8362f';
    b.add(G.box(0.108, 0.016, 0.46), c, { at: [u, 0.985, z + 0.16], rot: [0.42, 0, 0] });
    b.add(G.box(0.108, 0.016, 0.34), c, { at: [u, 1.03, z - 0.19], rot: [-0.3, 0, 0] });
    b.add(new THREE.CircleGeometry(0.054, 7, Math.PI, Math.PI), c, { at: [u, 0.892, z + 0.376] });
  }
  // the trompo turning before its burner, a slice of pineapple on top
  b.add(G.cyl(0.006, 0.006, 0.3, 4, { base: true }), '#9aa0a6', { at: [x - 0.24, 0.43, z] });
  b.add(G.lathe([[0.02, 0], [0.068, 0.03], [0.06, 0.05], [0.074, 0.08], [0.062, 0.11], [0.06, 0.15], [0.04, 0.19], [0.02, 0.21]], 9), '#8f3818', { at: [x - 0.24, 0.46, z], to: '#f08a38' });
  b.add(G.sphere(0.026, 7, 5), '#ffd23a', { at: [x - 0.24, 0.69, z] });
  b.add(G.cone(0.02, 0.05, 5, { base: true }), '#4c9a3c', { at: [x - 0.24, 0.71, z] });
  b.add(G.box(0.03, 0.2, 0.12), '#ff6a1c', { at: [x - 0.35, 0.55, z], to: '#ffc060', mat: 'glow' });
  // griddle with meat and tortillas, salsas and limes along the counter
  slabOn(b, '#2b2e33', x + 0.05, 0.43, z - 0.02, 0.32, 0.018, 0.24);
  for (let i = 0; i < 4; i++) b.add(G.cyl(0.033, 0.033, 0.008, 8, { base: true }), '#f4dc9c', { at: [x - 0.05 + i * 0.066, 0.449, z + 0.05] });
  for (let i = 0; i < 5; i++) b.add(G.ico(0.015, 0), i % 2 ? '#a0502c' : '#c87840', { at: [x - 0.04 + i * 0.045, 0.456, z - 0.06] });
  [['#3f9a3c', 0.24], ['#c8301e', 0.31], ['#f4ecd4', 0.38], ['#b4d04c', 0.45]].forEach(([c, u]) => {
    b.add(G.cyl(0.028, 0.02, 0.03, 8, { base: true }), '#a85a34', { at: [x + u - 0.04, 0.43, z + 0.16] });
    b.add(G.cyl(0.023, 0.023, 0.006, 8, { base: true }), c, { at: [x + u - 0.04, 0.457, z + 0.16] });
  });
  for (const [u, c] of [[-0.12, '#d8362f'], [-0.08, '#f07f2a'], [-0.04, '#4c9a3c']]) b.add(G.cyl(0.011, 0.014, 0.07, 6, { base: true }), c, { at: [x + u, 0.43, z + 0.17] });
  // bulbs on a wire and the board above, a taco painted on it
  for (const u of [-0.36, -0.12, 0.12, 0.36]) b.add(G.sphere(0.026, 7, 5), '#ffe080', { at: [x + u, 0.86, z + 0.31], to: '#fffbe0', mat: 'glow' });
  box(b, '#f6c81f', x, 1.2, z + 0.02, 0.5, 0.17, 0.03, '#ffe46a');
  b.add(new THREE.CircleGeometry(0.062, 12, 0, Math.PI), '#e8a83c', { at: [x, 1.165, z + 0.037], to: '#fff0b0' });
  for (let i = 0; i < 6; i++) b.add(new THREE.CircleGeometry(0.014, 6), ['#4c9a3c', '#c8301e', '#a0502c'][i % 3], { at: [x + 0.056 * Math.cos(0.35 + i * 0.49), 1.17 + 0.056 * Math.sin(0.35 + i * 0.49), z + 0.039] });
  for (const e of [-1, 1]) b.add(pane(0.09, 0.014), '#c8301e', { at: [x + e * 0.17, 1.2, z + 0.037] });
  for (const u of [-0.3, 0.02, 0.34]) {
    b.add(G.cyl(0.01, 0.014, 0.17, 5, { base: true }), '#9aa0a6', { at: [x + u, 0, z + 0.5] });
    b.add(G.cyl(0.052, 0.052, 0.028, 10, { base: true }), '#d8362f', { at: [x + u, 0.17, z + 0.5], to: '#ff7a68' });
  }
  b.sub({ at: [x + 0.08, 0, z - 0.32], scale: 1.75 }, (p) => person(p, 0, 0.09, 0, rand, ['#fff4e4']));
  for (const [u, v, c] of [[0.66, 0.1, '#1f9ac0'], [-0.62, 0.2, '#7a4ab0'], [-0.76, 0.06, '#3aa05c']]) person(b, x + u, 0, z + v, rand, [c]);
}

/** A kiosk hung with papers and magazines under a green canopy. */
export function kiosk(b, x, z) {
  b.add(G.cyl(0.24, 0.24, 0.62, 6, { base: true }), '#1f5a48', { at: [x, 0, z], to: '#3f8a6c' });
  for (let i = 0; i < 12; i++) b.add(pane(0.045, 0.062), PAPER[(i * 3) % 7], { at: [x - 0.083 + (i % 4) * 0.055, 0.22 + Math.floor(i / 4) * 0.08, z + 0.213], to: '#fff4e4' });
  b.add(pane(0.2, 0.09), '#ffb84a', { at: [x, 0.52, z + 0.211], to: '#fff0b8', mat: 'glow' });
  b.add(G.lathe([[0.33, 0], [0.32, 0.03], [0.2, 0.1], [0.07, 0.15], [0.05, 0.2], [0, 0.26]], 12), '#1f5a48', { at: [x, 0.62, z], to: '#6cb894' });
}

export function shoeshine(b, x, z, rand) {
  slabOn(b, '#7a2f28', x, 0, z, 0.2, 0.16, 0.2, '#b8483c');
  slabOn(b, '#7a2f28', x, 0.16, z - 0.09, 0.2, 0.26, 0.03, '#d8685c');
  for (const e of [-1, 1]) b.add(G.cyl(0.006, 0.006, 0.52, 4, { base: true }), '#c8ccd0', { at: [x + e * 0.1, 0.1, z - 0.08] });
  b.add(G.box(0.3, 0.02, 0.28), '#1f9ac0', { at: [x, 0.62, z + 0.0], rot: [0.12, 0, 0], to: '#7fd0e4' });
  person(b, x + 0.01, 0.09, z, rand, COATS);
  b.sub({ at: [x - 0.03, 0, z + 0.2], scale: 0.8 }, (p) => person(p, 0, 0, 0, rand, ['#3d5f94']));
}
