/**
 * The Pacific under the cliffs on a grey evening: a sheet of slow swell that
 * climbs a little towards the horizon, lines of surf rolling up the shingle,
 * and what lives on it: fishing boats at anchor, surfers waiting for a wave and
 * a groyne of boulders. Follows the coastline in ./land.js; uses kit.js.
 */
import { THREE, Bake, G, canvasTex, mulberry } from '../../kit.js';
import { mix } from '../shared/shapes.js';
import { rod, smooth } from './forms.js';
import { edge, off, sea } from './land.js';

function swell() {
  return canvasTex(1024, 512, (c, w, h) => {
    const rand = mulberry(21);
    c.fillStyle = '#8ba4ae';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      const x = rand() * w,
        y = rand() * h,
        l = 18 + rand() * 90,
        up = 2 + rand() * 3,
        k = rand();
      c.strokeStyle = k > 0.62 ? 'rgba(255,232,212,' + (0.1 + rand() * 0.26) + ')' : k > 0.3 ? 'rgba(52,80,104,' + (0.1 + rand() * 0.22) + ')' : 'rgba(140,176,190,' + (0.14 + rand() * 0.22) + ')';
      c.lineWidth = 1 + rand() * 2.4;
      for (const dx of [-w, 0]) {
        c.beginPath();
        c.moveTo(x + dx, y);
        c.quadraticCurveTo(x + dx + l / 2, y - up, x + dx + l, y);
        c.stroke();
      }
    }
  }, { repeat: [1, 1] });
}

function foam() {
  return canvasTex(512, 256, (c, w, h) => {
    const rand = mulberry(33);
    c.clearRect(0, 0, w, h);
    for (const y0 of [44, 128, 212]) {
      const at = (x) => y0 + 9 * Math.sin((x / w) * Math.PI * 4 + y0) + 4 * Math.sin((x / w) * Math.PI * 10 + y0 * 2);
      for (const [tone, wide, dy] of [['rgba(235,244,246,0.34)', 30, 10], ['rgba(255,255,255,0.95)', 9, 0]]) {
        c.strokeStyle = tone;
        c.lineWidth = wide;
        c.beginPath();
        for (let x = -8; x <= w + 8; x += 8) c.lineTo(x, at(x) + dy);
        c.stroke();
      }
      // lace left behind by the wave
      for (let i = 0; i < 150; i++) {
        const x = rand() * w;
        c.fillStyle = 'rgba(255,255,255,' + (0.2 + rand() * 0.5) + ')';
        c.fillRect(x, at(x) + 4 + rand() * rand() * 40, 3 + rand() * 9, 1.5 + rand() * 2);
      }
    }
  }, { repeat: [1, 1] });
}

const fade = () =>
  canvasTex(4, 64, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 64); // the top is the beach
    for (const [k, v] of [[0, '#888'], [0.1, '#fff'], [0.5, '#bbb'], [1, '#000']]) g.addColorStop(k, v);
    c.fillStyle = g;
    c.fillRect(0, 0, 4, 64);
  }, { data: true });

function sheet(rows, uvOf) {
  const pos = [],
    uv = [];
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < rows[j].length - 1; i++) {
      const [a, b, c, d] = [rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]];
      for (const p of [a, b, c, a, c, d]) {
        pos.push(p[0], p[1], p[2]);
        uv.push(...uvOf(p));
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Two meshes and update(t), which moves the water. */
export function pacific() {
  const map = swell(),
    zs = [-0.5, -5.6, -10, -20.4],
    rows = zs.map((z) => [-46, -20, 3.2].map((x) => [x, sea(z), z]));
  const water = new THREE.Mesh(sheet(rows, ([x, , z]) => [x / 8, -z / 5]), new THREE.MeshStandardMaterial({ map, color: '#dcd6da', roughness: 0.36, metalness: 0.1 }));
  water.receiveShadow = true;

  const lace = foam(),
    near = [],
    far = [];
  let run = 0;
  for (let i = 0; i < edge.length; i++) {
    const p = edge[i];
    if (i) run += Math.hypot(p.x - edge[i - 1].x, p.z - edge[i - 1].z);
    if (p.z > -4 && p.x > 1.9) continue;
    const wide = 1.5 * smooth((i - 26) / 26) + 0.25;
    const [x0, z0] = off(p, 1.5),
      [x1, z1] = off(p, 1.5 + wide);
    near.push([x0, sea(z0) + 0.016, z0, run / 2.6, 1]);
    far.push([x1, sea(z1) + 0.012, z1, run / 2.6, 0]);
  }
  const surf = new THREE.Mesh(sheet([far, near], (p) => [p[3], p[4]]), new THREE.MeshBasicMaterial({ map: lace, alphaMap: fade(), transparent: true, depthWrite: false, color: '#f0eef0', side: THREE.DoubleSide }));
  surf.renderOrder = 1;
  return {
    meshes: [water, surf],
    update(t) {
      map.offset.set(t * 0.006, -t * 0.012);
      lace.offset.y = -t * 0.09;
    },
  };
}

/** A line of boulders running out to sea. */
export function groyne(b, x, z, length, rand) {
  for (let i = 0; i < length * 26; i++) {
    const k = rand(),
      r = 0.05 + rand() * 0.07;
    b.add(G.ico(r, 0), mix('#5c5450', '#a4968a', rand()), { at: [x - k * length * 0.55 + (rand() - 0.5) * 0.16, sea(z) + 0.02 + rand() * 0.07, z + k * length + (rand() - 0.5) * 0.2], rot: [rand() * 3, rand() * 3, 0], scale: [1.2, 0.85, 1], mat: 'flat' });
  }
}

/** A wooden fishing boat, bow to +x, with a lamp at the mast. */
export function fishingBoat(tone) {
  const b = new Bake();
  const hull = G.extrude([[-0.34, 0.15], [0.44, 0.19], [0.3, 0], [-0.28, 0]], 0.2, { bevel: 0.03, bevelSegments: 1 });
  b.add(hull, tone, { at: [0, -0.02, 0], to: mix(tone, '#ffffff', 0.3) });
  b.add(G.box(0.74, 0.025, 0.25), '#f4ecdc', { at: [0.03, 0.155, 0], rot: [0, 0, 0.05] });
  b.add(G.box(0.17, 0.15, 0.15, { base: true }), '#f6efe0', { at: [-0.14, 0.15, 0] });
  b.add(G.box(0.21, 0.02, 0.19), '#c84430', { at: [-0.14, 0.31, 0] });
  for (const x of [-0.18, -0.1]) b.add(G.plane(0.05, 0.05), '#ffe8b0', { at: [x, 0.24, 0.077] });
  rod(b, [0.06, 0.15, 0], [0.06, 0.6, 0], 0.01, '#6a4a34');
  rod(b, [0.06, 0.56, 0], [0.4, 0.2, 0], 0.004, '#3a3234', { seg: 3 });
  rod(b, [0.06, 0.56, 0], [-0.3, 0.2, 0], 0.004, '#3a3234', { seg: 3 });
  b.add(G.sphere(0.02, 6, 4), '#fff0c0', { at: [0.06, 0.6, 0] });
  for (let i = 0; i < 3; i++) b.add(G.sphere(0.03, 6, 4), ['#e8622c', '#f4c23c'][i % 2], { at: [0.18 + i * 0.05, 0.19, 0.06] });
  return b.build({ castShadow: false });
}

/** Somebody sitting on a board, waiting. */
export function surfer(b, x, z, tone, turn) {
  b.sub({ at: [x, sea(z), z], rot: [0, turn, 0] }, (p) => {
    p.add(G.sphere(1, 10, 5), '#fbf6ea', { at: [0, 0.02, 0], scale: [0.2, 0.014, 0.045] });
    p.add(G.box(0.16, 0.004, 0.012), tone, { at: [0, 0.035, 0] });
    p.add(G.cyl(0.02, 0.028, 0.09, 6, { base: true }), '#23262e', { at: [0, 0.03, 0], to: tone });
    p.add(G.sphere(0.022, 6, 5), '#b87a50', { at: [0, 0.145, 0] });
    p.add(G.dome(0.024, 6, 3), '#241c1c', { at: [0, 0.148, 0] });
    for (const s of [-1, 1]) rod(p, [0, 0.105, s * 0.022], [0.04, 0.045, s * 0.035], 0.008, tone, { seg: 4 });
  });
}
