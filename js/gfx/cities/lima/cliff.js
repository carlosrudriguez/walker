/**
 * The face of the Costa Verde cliffs: level beds of river gravel, sand and clay,
 * worn into ribs and gullies. The beds, their cobbles and the streaks left by the
 * garua are painted once and wrapped round the modelled relief, so that they stay
 * fine at every distance. Grass runs down from the top. Follows the plan in
 * ./land.js; uses kit.js and the skins of ../shared/skins.js.
 */
import { THREE, mulberry } from '../../kit.js';
import { SKINS, clad } from '../shared/skins.js';
import { mix } from '../shared/shapes.js';
import { lerp, smooth } from './forms.js';
import { cliffTop, edge, off, sea } from './land.js';

const LONG = 5.2; // units of coast on one width of the painting

// [height, foot tone, top tone, cobbles] from the foot up; heights add up to 1
const BEDS = [
  [0.07, '#94867a', '#a8967f', 0.5], [0.09, '#b3987a', '#bfa586', 0.9], [0.035, '#9a7f68', '#a68a70', 0], [0.1, '#c0a584', '#cbb08d', 1], [0.05, '#ab8e72', '#b8997a', 0.2],
  [0.11, '#bfa07c', '#cdb08a', 0.8], [0.03, '#94785f', '#a08268', 0], [0.12, '#c4a682', '#d3b892', 1], [0.045, '#ac8c6e', '#b69676', 0.1], [0.1, '#c6a986', '#d2b78f', 0.7],
  [0.035, '#987a60', '#a4866a', 0], [0.115, '#c8ac88', '#d8bf99', 0.9], [0.1, '#bfa07a', '#cdb189', 0.4],
];

function strata(c, w, h) {
  const rand = mulberry(1746),
    TAU = Math.PI * 2;
  const wave = (x, k) => 3.2 * Math.sin((x / w) * TAU * 2 + k) + 1.8 * Math.sin((x / w) * TAU * 5 + k * 2.3) + 0.9 * Math.sin((x / w) * TAU * 13 + k);
  const twice = (x, r, fn) => {
    fn(x);
    if (x < r) fn(x + w);
    if (x > w - r) fn(x - w);
  };
  let y = h;
  BEDS.forEach(([share, foot, top, stones], n) => {
    const tall = share * h * 1.012,
      g = c.createLinearGradient(0, y, 0, y - tall);
    g.addColorStop(0, foot);
    g.addColorStop(1, top);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, n ? y + 8 : h);
    c.lineTo(w, n ? y + 8 : h);
    for (let x = w; x >= 0; x -= 8) c.lineTo(x, y - tall + wave(x, n));
    c.fill();
    // a line of shade under the bed above, laminae within
    c.lineWidth = 2.4;
    c.strokeStyle = 'rgba(84,58,48,0.34)';
    c.beginPath();
    for (let x = 0; x <= w; x += 8) c.lineTo(x, y - tall + 2 + wave(x, n));
    c.stroke();
    for (let i = 1; i < tall / 11; i++) {
      c.lineWidth = 0.8 + rand();
      c.strokeStyle = rand() < 0.5 ? 'rgba(92,66,54,0.16)' : 'rgba(255,238,206,0.2)';
      c.beginPath();
      const from = rand() * w * 0.4;
      for (let x = from; x <= from + w * 0.6; x += 8) c.lineTo(x, y - i * 11 + wave(x, n));
      c.stroke();
    }
    for (let i = 0; i < stones * tall * 7; i++) {
      const x = rand() * w,
        r = 1.5 + rand() * rand() * 5,
        v = y - 4 - rand() * (tall - 9) + wave(x, n),
        k = rand();
      twice(x, 8, (u) => {
        c.fillStyle = 'rgba(74,52,46,0.4)';
        c.beginPath();
        c.ellipse(u, v + r * 0.35, r * 1.25, r * 0.85, 0, 0, TAU);
        c.fill();
        c.fillStyle = k < 0.35 ? '#a39a94' : k < 0.65 ? '#dcc8a6' : k < 0.85 ? '#b89a82' : '#8d8688';
        c.beginPath();
        c.ellipse(u, v, r * 1.15, r * 0.75, 0, 0, TAU);
        c.fill();
      });
    }
    y -= share * h;
  });
  // rills down the face, and pale dust below them
  for (let i = 0; i < 190; i++) {
    const x = rand() * w,
      v = rand() * h * 0.75,
      l = 40 + rand() * 190,
      wide = 1.5 + rand() * 7;
    twice(x, 24, (u) => {
      const g = c.createLinearGradient(0, v, 0, v + l),
        tone = i % 3 ? '78,54,50' : '250,232,202';
      g.addColorStop(0, 'rgba(' + tone + ',0)');
      g.addColorStop(0.3, 'rgba(' + tone + ',' + (i % 3 ? 0.17 : 0.15) + ')');
      g.addColorStop(1, 'rgba(' + tone + ',0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(u, v);
      c.lineTo(u + wide, v + l);
      c.lineTo(u - wide, v + l);
      c.fill();
    });
  }
  // dry tufts on the ledges
  for (let i = 0; i < 210; i++) {
    const x = rand() * w,
      v = Math.pow(rand(), 1.7) * h * 0.86 + 6;
    twice(x, 12, (u) => {
      for (let k = 0; k < 7; k++) {
        c.strokeStyle = ['#8a8c4c', '#6f7f40', '#a89c58'][k % 3];
        c.lineWidth = 1.3;
        c.beginPath();
        c.moveTo(u, v);
        c.lineTo(u + (k - 3) * 2.2, v - 4 - ((k * 37) % 7));
        c.stroke();
      }
    });
  }
}
Object.assign(SKINS, { limaCliff: [strata, 1024, LONG, 1.2, true] });

// [distance from the edge, height] down the face
const FACE = [[0, 1], [0.05, 0.965], [0.12, 0.88], [0.17, 0.8], [0.25, 0.7], [0.29, 0.6], [0.38, 0.5], [0.44, 0.4], [0.55, 0.29], [0.7, 0.18], [0.92, 0.08], [1.2, 0]];
export const gully = (i) => 0.5 + 0.5 * Math.sin(i * 0.61 + 1.6 * Math.sin(i * 0.13));
const rib = (i) => Math.sin(i * 1.9) * 0.5 + Math.sin(i * 3.3 + 1) * 0.3;

/** A point of the face: `i` along the edge, `j` steps down from it. */
export function onFace(i, j) {
  const p = edge[i],
    [d, v] = FACE[j],
    cut = Math.sin(Math.PI * Math.min(1, v * 1.02)) * 0.27 * gully(i) - 0.045 * rib(i) * (v < 1 ? 1 : 0),
    [x, z] = off(p, d - cut);
  return [x, lerp(sea(p.z) + 0.03, cliffTop(p.z), v) + (j && j < FACE.length - 1 ? 0.02 * Math.sin(i * 2.3 + j) : 0), z];
}

export function cliffFace(b, rand) {
  const pos = [],
    uv = [],
    index = [],
    tones = [];
  let run = 0;
  edge.forEach((p, i) => {
    if (i) run += Math.hypot(p.x - edge[i - 1].x, p.z - edge[i - 1].z);
    const fringe = 0.86 - 0.36 * gully(i) - 0.12 * rand();
    FACE.forEach(([, v], j) => {
      pos.push(...onFace(i, j));
      uv.push(run / LONG, v);
      // darker in the gullies, green towards the top, wet at the foot
      const hollow = gully(i) * Math.sin(Math.PI * v);
      let tone = mix('#fff6ea', '#a88a80', hollow * 0.62);
      tone = mix(tone, rand() < 0.5 ? '#86b84e' : '#a4cc5c', 0.9 * smooth((v - fringe) / 0.16));
      tones.push(mix(tone, '#74706c', smooth((0.14 - v) / 0.14) * 0.6));
      if (i && j) {
        const [a, n] = [i * FACE.length + j, FACE.length];
        index.push(a - n - 1, a, a - n, a - n - 1, a - 1, a);
      }
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  clad(b, 'limaCliff', g, '#ffffff', { wrap: [1, 1] });
  // clad() gives one colour from foot to top; this face has its own at every point
  const colour = b.parts.limaCliff.at(-1).attributes.color,
    c = new THREE.Color(); // never col(): its colours are shared by the whole game
  index.forEach((v, i) => {
    c.copy(tones[v]);
    colour.setXYZ(i, colour.getX(i) * Math.pow(c.r, 1.32), colour.getY(i) * Math.pow(c.g, 1.32), colour.getZ(i) * Math.pow(c.b, 1.32));
  });
}
