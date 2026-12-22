/**
 * Narikala: the fortress on the ridge, floodlit from below. A front wall steps
 * along the crest between round and square towers, a second one stands higher
 * behind it, St Nicholas shows between the two, and a lower wall runs down to a
 * last tower above the bath quarter, where the flag flies. Old damage shows in
 * the broken towers. Uses kit.js, ./shapes.js, ./church.js and ./ridge.js.
 */
import { THREE, G, mulberry } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { church } from './church.js';
import { place } from './night.js';
import { ground } from './ridge.js';
import { block, voussoirs, window_ } from './shapes.js';

const LOW = '#c88848',
  HIGH = '#f8d494',
  CAP = '#ffe4b0',
  SHADE = '#9a6440';
const FLOOD = '#ffae4c';

// [x, z, top, radius, shape]. Front line from left to right, then the back line.
const FRONT = [[3.75, -7.75, 3.85, 0.36, 'round'], [5.05, -7.3, 3.3, 0.27, 'square'], [6.2, -7.1, 3.35, 0.27, 'round'], [7.0, -7.1, 3.35, 0.27, 'round'], [8.15, -7.2, 3.3, 0.29, 'square'], [9.35, -7.6, 3.75, 0.37, 'round']];
const BACK = [[4.2, -9.2, 4.25, 0.3, 'round'], [5.35, -9.6, 4.7, 0.36, 'square'], [7.95, -9.6, 4.45, 0.3, 'round'], [8.9, -9.3, 4.85, 0.38, 'broken']];
export const FLAG = [9.3, 2.62, -6.4]; // on the last tower
const LOWER = [[9.35, -7.6, 3.0], [9.4, -6.9, 2.5], [FLAG[0], FLAG[2], 2.3]];

const seat = (x, z) => ground(x, z) - 0.18;
const slit = (b, a, x, y, z, r, h = 0.15) => b.sub({ at: [x, y, z], rot: [0, a, 0] }, (p) => (p.add(G.plane(0.075, h + 0.03), CAP, { at: [0, 0, r + 0.003] }), p.add(G.plane(0.035, h), '#4a2418', { at: [0, 0, r + 0.006] })));

function tower(b, night, [x, z, top, r, shape], rand) {
  const y = seat(x, z),
    h = top - y,
    round = shape !== 'square';
  const skin = round ? new THREE.CylinderGeometry(r, r * 1.14, h, 16, Math.ceil(h / 0.22), true).translate(0, h / 2, 0) : block(r * 2, h, r * 2, 0.18);
  clad(b, 'stone', skin, LOW, { at: [x, y, z], to: HIGH });
  // a band of darker stone, then the corbels under the battlements
  for (const k of [0.45, 0.72]) round ? b.add(G.cyl(r * 1.05, r * 1.06, 0.035, 16), SHADE, { at: [x, y + h * k, z] }) : b.add(G.box(r * 2.05, 0.035, r * 2.05), SHADE, { at: [x, y + h * k, z] });
  const n = round ? 11 : 12;
  if (shape === 'broken') {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2,
        up = 0.1 + 0.34 * Math.abs(Math.sin(a * 0.5 + 0.6)) * (0.6 + rand() * 0.6);
      clad(b, 'stone', G.box(r * 0.72, up, 0.13, { base: true }), HIGH, { at: [x + r * 0.9 * Math.sin(a), top - 0.02, z + r * 0.9 * Math.cos(a)], rot: [0, a, 0], to: CAP });
    }
  } else {
    const rim = r * 1.16;
    clad(b, 'stone', round ? G.cyl(rim, r, 0.12, 16, { base: true }) : block(rim * 2, 0.11, rim * 2), LOW, { at: [x, top - 0.1, z], to: HIGH });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.26;
      let [u, v, turn] = [rim * 0.93 * Math.sin(a), rim * 0.93 * Math.cos(a), a];
      if (!round) {
        const side = Math.floor(i / 3),
          k = ((i % 3) - 1) * rim * 0.72 * 1.1;
        [u, v] = [[k, rim * 0.92], [rim * 0.92, k], [-k, -rim * 0.92], [-rim * 0.92, -k]][side];
        turn = side * (Math.PI / 2);
      }
      b.add(G.box(rim * 0.36, 0.15, 0.07, { base: true }), HIGH, { at: [x + u, top + 0.01, z + v], rot: [0, turn, 0], to: CAP });
    }
  }
  for (const a of round ? [-0.6, 0.35] : [0]) slit(b, a, x + (round ? 0 : (rand() - 0.5) * r), y + h * (0.8 + rand() * 0.06), z, r * (round ? 1.03 : 1));
  slit(b, round ? 0.0 : 0, x, y + h * 0.58, z, r * (round ? 1.07 : 1));
  night.lamp(x - 0.1, y + 0.3, z + r + 0.42, 1.55, 2.3, FLOOD);
  night.halo(x - 0.1, y + 0.34, z + r + 0.4, 0.8, FLOOD, 0.35);
}

// A wall between two points, stepping with the ground, with battlements.
function curtain(b, night, [x0, z0, t0], [x1, z1, t1], rand, ruin = 0) {
  const l = Math.hypot(x1 - x0, z1 - z0),
    turn = Math.atan2(z0 - z1, x1 - x0),
    n = Math.max(2, Math.round(l / 0.42));
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n,
      x = x0 + (x1 - x0) * k,
      z = z0 + (z1 - z0) * k,
      y = seat(x, z),
      top = t0 + (t1 - t0) * k - (ruin && rand() < ruin ? 0.05 + rand() * 0.22 : 0);
    clad(b, 'stone', block(l / n + 0.02, top - y, 0.17, 0.2), LOW, { at: [x, y, z], rot: [0, turn, 0], to: HIGH });
    b.add(G.box(l / n + 0.03, 0.03, 0.21), CAP, { at: [x, top, z], rot: [0, turn, 0] });
    for (const s of [-0.25, 0.25]) if (rand() > ruin * 0.6) b.add(G.box((l / n) * 0.28, 0.13, 0.08, { base: true }), HIGH, { at: [x + (s * (x1 - x0)) / n, top + 0.01, z + (s * (z1 - z0)) / n + 0.04], rot: [0, turn, 0], to: CAP });
    if (i % 2) slit(b, turn, x, y + (top - y) * 0.72, z, 0.09, 0.1);
    if (i % 2 === 0) {
      night.lamp(x, y + 0.24, z + 0.5, 1.2, 1.7, FLOOD);
      night.halo(x, y + 0.3, z + 0.35, 0.55, FLOOD, 0.26);
    }
  }
}

export function narikala(b, night) {
  const rand = mulberry(1755);
  const wallTop = ([x, z, t], drop) => [x, z, t - drop];
  for (const [line, drop, ruin] of [[BACK, 0.42, 0.45], [FRONT, 0.36, 0.12]]) {
    for (let i = 1; i < line.length; i++) if (!(line === FRONT && i === 3)) curtain(b, night, wallTop(line[i - 1], drop), wallTop(line[i], drop), rand, ruin);
    for (const t of line) tower(b, night, t, rand);
  }
  curtain(b, night, wallTop(FRONT[0], 0.5), wallTop(BACK[0], 0.45), rand, 0.2);
  curtain(b, night, wallTop(BACK[3], 0.9), wallTop(FRONT[5], 0.45), rand, 0.3);
  for (let i = 1; i < LOWER.length; i++) curtain(b, night, LOWER[i - 1], LOWER[i], rand, 0.2);
  tower(b, night, [FLAG[0], FLAG[2], FLAG[1], 0.26, 'round'], rand);

  // the gate between its two towers
  const [gx, gz] = [6.6, -7.02],
    y = seat(gx, gz);
  clad(b, 'stone', block(0.52, 3.12 - y, 0.3, 0.16), LOW, { at: [gx, y, gz - 0.05], to: HIGH });
  for (let i = -1; i <= 1; i++) b.add(G.box(0.11, 0.13, 0.09, { base: true }), HIGH, { at: [gx + i * 0.19, 3.12, gz + 0.06], to: CAP });
  window_(b, gx, y + 0.22, gz + 0.102, 0.26, 0.5, { kind: 'pointed', lit: false, cols: 4, rows: 4, frame: '#5a2c1c', trim: CAP, sill: false });
  voussoirs(b, gx, y + 0.56, gz + 0.12, 0.14, 0.06, 9, [CAP, SHADE]);
  window_(b, gx, y + 1.0, gz + 0.102, 0.1, 0.16, { kind: 'round', cols: 1, trim: CAP, sill: false });
  night.lamp(gx, y + 0.4, gz + 0.6, 1.0, 1.4, FLOOD);

  place(b, night, { at: [6.65, 3.02, -8.35], scale: 0.86 }, (p, n) => church(p, n, { door: false, power: 1.7 }));
}
