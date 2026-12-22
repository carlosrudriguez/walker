/**
 * The river Mtkvari after dark: a sheet that follows the course laid down in
 * ridge.js, painted with the dusk, the long reflections of the lamps on both
 * quays, of the floodlit fortress and of the bridge, and a second sheet of small
 * glints that drifts with the current. The tour boats at the landing are here
 * too. Uses kit.js, ./ridge.js and ./night.js.
 */
import { THREE, G, canvasTex, mulberry } from '../../kit.js';
import { NEAR, FAR, level, river } from './ridge.js';
import { AMBER } from './night.js';

const FRONT = -0.9;

function sheet(lift) {
  const n = 26,
    pos = [],
    uv = [],
    index = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n,
      z = FRONT + (FAR - 0.2 - FRONT) * k,
      { x, half } = river(Math.min(z, NEAR));
    for (const s of [-1, 1]) pos.push(x + s * (half + 0.03), level(Math.min(z, NEAR)) + lift, z), uv.push((s + 1) / 2, k);
    if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// One lamp mirrored in the ripples: a ladder of short strokes that widens as it nears.
function reflection(c, rand, x, y, len, wide, tone, k = 1) {
  for (let v = 0; v < len; v += 3 + rand() * 3) {
    const fade = 1 - v / len,
      l = wide * (0.35 + rand() * 0.9) * (0.7 + (0.6 * v) / len);
    c.fillStyle = 'rgba(' + tone + ',' + (k * fade * (0.35 + rand() * 0.6)).toFixed(3) + ')';
    c.fillRect(x - l / 2 + (rand() - 0.5) * wide * 0.5, y + v, l, 1.6 + rand() * 1.8);
  }
}

function paint(c, w, h) {
  const rand = mulberry(505),
    g = c.createLinearGradient(0, 0, 0, h);
  // far reaches mirror the sky, near ones are deep blue
  for (const [k, tone] of [[0, '#8a4f7c'], [0.1, '#5a4488'], [0.3, '#2f3680'], [0.62, '#1c2766'], [1, '#141d50']]) g.addColorStop(k, tone);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    const y = rand() * h;
    c.fillStyle = ['rgba(120,140,240,0.2)', 'rgba(10,14,50,0.28)', 'rgba(180,150,220,0.14)', 'rgba(70,90,200,0.2)'][i % 4];
    c.fillRect(rand() * w, y, 8 + rand() * 40, 1 + (y / h) * 2.2);
  }
  const amber = '255,184,96',
    pale = '255,226,170',
    white = '214,228,255';
  for (let i = 0; i < 8; i++) {
    const y = h * (0.08 + i * 0.1);
    reflection(c, rand, w * (0.05 + 0.012 * i), y, h * 0.2, w * 0.075, amber);
    reflection(c, rand, w * (0.95 - 0.012 * i), y, h * 0.2, w * 0.075, amber);
  }
  // the fortress on one side, the cliff church on the other, then the lights of the bridge
  reflection(c, rand, w * 0.24, h * 0.1, h * 0.36, w * 0.13, amber, 0.55);
  reflection(c, rand, w * 0.76, h * 0.2, h * 0.4, w * 0.13, pale, 0.6);
  for (let i = 0; i < 15; i++) reflection(c, rand, w * (0.08 + i * 0.06), h * (0.8 - 0.05 * Math.sin((i / 14) * Math.PI)), h * 0.19, w * 0.03, white, 0.85);
}

export function water() {
  const map = canvasTex(512, 1024, paint);
  const sea = new THREE.Mesh(sheet(0), new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false }));
  const glint = canvasTex(256, 256, (c, w, h) => {
    const rand = mulberry(77);
    for (let i = 0; i < 74; i++) {
      c.fillStyle = 'rgba(' + (rand() > 0.5 ? '255,214,160' : '200,225,255') + ',' + (0.2 + rand() * 0.5) + ')';
      c.fillRect(rand() * w, rand() * h, 5 + rand() * 18, 1.6);
    }
  }, { repeat: [1, 4] });
  const glints = new THREE.Mesh(sheet(0.006), new THREE.MeshBasicMaterial({ map: glint, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, opacity: 0.6 }));
  glints.renderOrder = 2;
  return {
    meshes: [sea, glints],
    update(t) {
      glint.offset.y = (t * 0.035) % 1;
      glint.offset.x = Math.sin(t * 0.4) * 0.02;
    },
  };
}

// The old stone bridge upstream, three arches with lamps along the parapet.
export function farBridge(b, night) {
  const z = -13.2,
    { x, half } = river(z),
    y = level(z),
    w = half * 2 + 0.7;
  const pts = [[-w / 2, 0.4], [-w / 2, -0.1]];
  for (let i = 0; i < 3; i++) {
    const [c, r] = [((i - 1) * w) / 3.1, w / 8.2];
    for (let k = 0; k <= 8; k++) pts.push([c - r * Math.cos((k / 8) * Math.PI), -0.02 + r * 0.72 * Math.sin((k / 8) * Math.PI)]);
  }
  pts.push([w / 2, -0.1], [w / 2, 0.4]);
  b.add(G.extrude(pts, 0.3), '#a87c60', { at: [x, y, z], to: '#f4d0a0' });
  b.add(G.box(w, 0.05, 0.36), '#f4e0c4', { at: [x, y + 0.42, z] });
  for (let i = 0; i < 6; i++) {
    const u = x + ((i + 0.5) / 6 - 0.5) * w;
    b.add(G.cyl(0.01, 0.014, 0.24, 4, { base: true }), '#2a2c3c', { at: [u, y + 0.42, z + 0.14] });
    b.add(G.ico(0.038, 1), '#ffe6b0', { at: [u, y + 0.68, z + 0.14], mat: 'glow' });
    night.halo(u, y + 0.68, z + 0.2, 0.55, '#ffb050', 0.5);
    night.lamp(u, y + 0.45, z + 0.6, 0.9, 1.3);
  }
}

// A covered tour boat, its bow towards +x, with a string of bulbs along the roof.
export function tourBoat(b, night, [low, high]) {
  const hull = [[-0.5, 0], [0.42, 0], [0.62, 0.15], [-0.54, 0.15]];
  b.add(G.extrude(hull, 0.3, { bevel: 0.02 }), low, { to: high });
  b.add(G.box(1.1, 0.03, 0.34), '#f2e6d4', { at: [0.02, 0.165, 0] });
  b.add(G.box(0.74, 0.16, 0.24, { base: true }), '#ffcf7c', { at: [-0.1, 0.18, 0], mat: 'glow', to: '#ffb44e' });
  for (let i = 0; i <= 5; i++) for (const s of [-1, 1]) b.add(G.box(0.022, 0.17, 0.02, { base: true }), '#f4ead8', { at: [-0.47 + i * 0.148, 0.18, s * 0.125] });
  b.add(G.box(0.86, 0.03, 0.34), high, { at: [-0.1, 0.36, 0], to: '#fff2e0' });
  for (let i = 0; i < 9; i++) b.add(G.sphere(0.014, 5, 4), '#ffe9b0', { at: [-0.5 + i * 0.1, 0.345, 0.175], mat: 'glow' });
  b.add(G.cyl(0.008, 0.008, 0.2, 4, { base: true }), '#e8e0d8', { at: [-0.5, 0.17, 0] });
  night.halo(-0.1, 0.27, 0.2, 1.1, AMBER, 0.4);
}
