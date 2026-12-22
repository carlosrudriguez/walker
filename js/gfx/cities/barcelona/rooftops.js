/**
 * The tops of Barcelona's houses: carved crowns and balustrades, corner turrets
 * with glazed cupolas, and roof terraces with stair huts, water tanks, chimneys,
 * washing, aerials and pots of green. Shared by ./eixample.js and ./gothic.js.
 */
import { THREE, G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { mix } from '../shared/shapes.js';
import { hipped } from '../shared/roofs.js';
import { casement } from './openings.js';
import { bar, flat, gem, pane, solid } from './sculpt.js';

const TRIM = '#fff3d8',
  STONE = '#dcc8a0',
  CLAY = ['#c8603c', '#ec9468'];
const pick = (list, rand) => list[Math.floor(rand() * list.length)];

/** Cornice and parapet: 'plain' balusters, a 'wave' of modernist stone or 'steps'. */
export function crown(b, x, y, z, w, d, kind, wall) {
  solid(b, x, y, z - d / 2 + 0.02, w + 0.07, 0.045, d + 0.08, STONE, TRIM);
  for (let i = 0; i < w / 0.085; i++) flat(b, G.box(0.026, 0.032, 0.03), TRIM, [x - w / 2 + 0.04 + i * 0.085, y - 0.036, z + 0.025]);
  if (kind === 'wave' || kind === 'steps') {
    const n = 18,
      pts = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n - 0.5,
        k = kind === 'wave' ? 0.08 + 0.13 * Math.pow(Math.cos(u * Math.PI), 2) + 0.022 * Math.cos(u * 25) : 0.07 + 0.055 * Math.floor((0.5 - Math.abs(u)) * 8);
      if (kind === 'steps' && i) pts.push([u * w, pts[pts.length - 1][1]]);
      pts.push([u * w, k]);
    }
    b.add(G.extrude([[-w / 2, 0], ...pts, [w / 2, 0]].reverse(), 0.05), wall, { at: [x, y + 0.02, z - 0.02], to: TRIM });
    // an oval light and glazed roundels in the crown
    flat(b, new THREE.CircleGeometry(0.036, 10), TRIM, [x, y + 0.11, z + 0.0065]);
    flat(b, new THREE.CircleGeometry(0.025, 10), '#2f4560', [x, y + 0.11, z + 0.009]);
    for (const s of [-1, 1]) for (const k of [0.16, 0.28]) flat(b, new THREE.CircleGeometry(0.017, 7), k < 0.2 ? '#3f9a8c' : '#e0903c', [x + s * k * w, y + 0.08, z + 0.0085]);
    for (const s of [-1, 0, 1]) b.add(G.lathe([[0.022, 0], [0.012, 0.03], [0.026, 0.06], [0, 0.1]], 6), TRIM, { at: [x + s * w * 0.48, y + (s ? 0.09 : 0.24), z - 0.02], mat: 'fine' });
    return;
  }
  bar(b, x, y + 0.115, z + 0.005, w + 0.02, 0.018, 0.035, TRIM);
  for (let i = 0; i <= w / 0.052; i++) pane(b, x - w / 2 + 0.01 + i * 0.052, y + 0.065, z + 0.01, 0.022, 0.085, TRIM);
  for (const s of [-1, 1]) flat(b, G.lathe([[0.02, 0], [0.03, 0.03], [0.014, 0.06], [0, 0.08]], 6), CLAY[0], [x + s * w * 0.48, y + 0.124, z], CLAY[1]);
}

/** A round corner bay rising to a cupola of glazed tile. */
export function turret(b, x, y, z, h, floors, c, to) {
  const r = 0.155,
    tile = ['#2f8a7c', '#3f74b8', '#d88a34', '#a84a5c'][Math.abs(Math.round(x * 3)) % 4];
  b.add(G.cone(r, 0.14, 12), STONE, { at: [x, y - 0.05, z], rot: [Math.PI, 0, 0] });
  clad(b, 'plaster', G.cyl(r, r, h + 0.16, 12, { base: true }), c, { at: [x, y, z], to });
  const rise = h / floors;
  for (let f = 0; f <= floors; f++) {
    b.add(G.cyl(r + 0.018, r + 0.018, 0.02, 12), TRIM, { at: [x, y + f * rise, z], mat: 'fine' });
    if (f < floors)
      for (const a of [-0.62, 0.06, 0.74]) b.sub({ at: [x + r * 0.97 * Math.sin(a), y + f * rise + 0.045, z + r * 0.97 * Math.cos(a)], rot: [0, a, 0] }, (p) => casement(p, 0, 0, 0.003, 0.055, rise * 0.62, { trim: 0.009 }));
  }
  const top = y + h + 0.16;
  b.add(G.cyl(r + 0.035, r + 0.01, 0.04, 12), TRIM, { at: [x, top, z] });
  clad(b, 'bcnTrencadis', G.lathe([[r, 0], [r * 0.98, 0.07], [r * 0.78, 0.17], [r * 0.4, 0.25], [r * 0.16, 0.29], [r * 0.2, 0.33], [0, 0.42]], 12), tile, { at: [x, top + 0.015, z], to: mix(tile, '#ffffff', 0.5) });
  for (let i = 0; i < 5; i++) flat(b, gem(0.02), '#f0c860', [x + r * Math.sin(-1.2 + i * 0.6), top + 0.035, z + r * Math.cos(-1.2 + i * 0.6)]);
  flat(b, G.cyl(0.004, 0.004, 0.14, 3), '#3a3c44', [x, top + 0.48, z]);
}

function tank(b, x, y, z) {
  for (const s of [-1, 1]) bar(b, x + s * 0.06, y + 0.05, z, 0.02, 0.1, 0.1, STONE);
  b.add(G.cyl(0.085, 0.085, 0.15, 10), '#d8dcd8', { at: [x, y + 0.17, z], to: '#ffffff', mat: 'fine' });
  b.add(G.cone(0.09, 0.03, 10), '#a8b0b0', { at: [x, y + 0.26, z], mat: 'fine' });
}
function hut(b, x, y, z, rand) {
  const w = 0.22 + rand() * 0.1;
  clad(b, 'plaster', G.box(w, 0.2, 0.22, { base: true }), '#ecdcb8', { at: [x, y, z], to: '#fff6e0' });
  clad(b, 'tile', hipped(w + 0.06, 0.28, 0.08, 0.1), CLAY[0], { at: [x, y + 0.2, z], to: CLAY[1] });
  pane(b, x - 0.04, y + 0.075, z + 0.113, 0.07, 0.15, pick(['#2f7a5c', '#3f74b8', '#8a4a30'], rand));
}
function washing(b, x, y, z, rand) {
  for (const s of [-1, 1]) flat(b, G.cyl(0.006, 0.006, 0.17, 3), '#8c8c90', [x + s * 0.17, y + 0.085, z]);
  bar(b, x, y + 0.16, z, 0.34, 0.004, 0.004, '#d8d8d8');
  for (let i = 0; i < 5; i++) pane(b, x + (i - 2) * 0.064, y + 0.12 - (i % 2) * 0.008, z + 0.003, 0.052, 0.075 + (i % 2) * 0.016, pick(['#ffffff', '#6cb4dc', '#f2c230', '#e87a5c', '#ffffff'], rand));
}
function greenery(b, x, y, z, rand) {
  for (let i = 0; i < 4; i++) {
    flat(b, G.cyl(0.024, 0.018, 0.04, 6), CLAY[0], [x + i * 0.07, y + 0.02, z]);
    flat(b, gem(0.04), rand() < 0.5 ? '#4c9a3c' : '#7ab84c', [x + i * 0.07, y + 0.075, z], '#b4d868');
  }
}

/** Life on a roof `w` by `d` centred on x, z. `top` 'tile' gives a clay roof. */
export function rooftop(b, { x, y, z, w, d, top, far = false }, rand) {
  if (top === 'tile') {
    clad(b, 'tile', hipped(w + 0.1, d + 0.12, 0.26, 0.24), CLAY[0], { at: [x, y + 0.02, z], to: CLAY[1] });
    for (const s of [-0.28, 0.25]) {
      bar(b, x + s * w, y + 0.27, z + 0.05, 0.08, 0.24, 0.09, '#e8d4ac', TRIM);
      bar(b, x + s * w, y + 0.4, z + 0.05, 0.1, 0.02, 0.11, CLAY[0]);
    }
    return;
  }
  clad(b, 'tile', G.box(w - 0.02, 0.03, d - 0.04), CLAY[0], { at: [x, y + 0.02, z], to: CLAY[1] });
  const side = rand() < 0.5 ? -1 : 1;
  hut(b, x + side * w * 0.24, y + 0.03, z - 0.06, rand);
  const extra = [() => tank(b, x - side * w * 0.26, y + 0.03, z - 0.1), () => washing(b, x - side * w * 0.2, y + 0.03, z + 0.12, rand), () => greenery(b, x - side * w * 0.3, y + 0.03, z + 0.16, rand)];
  extra[Math.floor(rand() * 3)]();
  if (far) return;
  extra[2]();
  for (const s of [-0.06, 0.04]) {
    b.add(G.cyl(0.018, 0.022, 0.2, 5, { base: true }), '#e0a070', { at: [x + s, y + 0.03, z - 0.2], mat: 'fine' });
    flat(b, G.cone(0.03, 0.03, 5), '#8c5038', [x + s, y + 0.245, z - 0.2]);
  }
  // an aerial
  flat(b, G.cyl(0.004, 0.004, 0.32, 3), '#70747c', [x + side * w * 0.05, y + 0.19, z]);
  for (let i = 0; i < 3; i++) bar(b, x + side * w * 0.05, y + 0.27 + i * 0.03, z, 0.09 - i * 0.02, 0.004, 0.004, '#70747c');
}
