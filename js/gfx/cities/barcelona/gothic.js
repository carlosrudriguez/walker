/**
 * The old town: narrow houses with clay roofs, and Carrer del Bisbe, a dark
 * street with its lamps, banners and passers-by under the flamboyant bridge.
 * Everything stands on y = 0; the street is centred on x = 0 with the fronts
 * of its houses on z = 0.
 */
import { THREE, G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { hipped } from '../shared/roofs.js';
import { mix } from '../shared/shapes.js';
import { outline, pointed } from './faces.js';
import { stroller } from './folk.js';
import { balcony, casement, shutters } from './openings.js';
import { FINE, bar, flat, gem, pane, saint, solid } from './sculpt.js';

const PALE = '#f4e4c4',
  STONE = '#b89c70',
  CLAY = ['#bc5a38', '#e8946a'];

/** A tall thin house of the old town. */
export function oldHouse(b, { x, z = 0, w, h, d = 0.8, c, floors = 3, bays = 2, stone = false, shutter = '#5c7a4c', door = true, roof = true, from = 0 }, rand) {
  const light = mix(c, '#ffffff', 0.32);
  clad(b, stone ? 'stone' : 'plaster', G.box(w, h, d, { base: true }), c, { at: [x, 0, z - d / 2], to: light });
  if (stone) b.add(G.box(w - 0.02, h - 0.02, d - 0.02, { base: true }), c, { at: [x, 0, z - d / 2] });
  const low = 0.36,
    rise = (h - low - 0.06) / floors,
    s = w / bays;
  if (door) {
    casement(b, x - w * 0.22, 0, z, w * 0.24, 0.26, { arch: true, glass: ['#4a2c1c', '#8a5a34'], frame: STONE });
    casement(b, x + w * 0.2, 0.06, z, w * 0.3, 0.2, { arch: true, glass: ['#ffd890', '#c07838'], frame: STONE });
  }
  for (let f = Math.max(0, Math.floor((from - low) / rise)); f < floors; f++)
    for (let i = 0; i < bays; i++) {
      const u = x + (i + 0.5) * s - w / 2,
        y = low + f * rise + 0.03,
        ww = Math.min(0.1, s * 0.4);
      casement(b, u, y, z, ww, rise * 0.62, { arch: stone && f === 0, frame: stone ? STONE : PALE, blind: rand() < 0.35 ? 0.4 : 0 });
      if (!stone && rand() < 0.6) shutters(b, u, y, z, ww, rise * 0.62, shutter);
      if (rand() < 0.6) balcony(b, u, y - 0.01, z, ww * 1.8, rand, { depth: 0.05, h: 0.07, flowers: 0.55 });
    }
  if (!roof) return;
  solid(b, x, h, z - d / 2 + 0.03, w + 0.04, 0.03, d + 0.08, STONE, PALE);
  clad(b, 'tile', hipped(w + 0.08, d + 0.14, 0.2, 0.05), CLAY[0], { at: [x, h + 0.01, z - d / 2 + 0.02], to: CLAY[1] });
  solid(b, x + w * 0.2, h + 0.18, z - d * 0.45, 0.07, 0.2, 0.07, '#d8bc8c', PALE);
  bar(b, x + w * 0.2, h + 0.29, z - d * 0.45, 0.09, 0.016, 0.09, CLAY[0]);
}

// ---------- the bridge ----------
function bridge(b, w, z) {
  const y = 0.72,
    h = 0.42;
  // a flattened arch, its ribs and a boss with a skull and dagger
  const pts = [[-w / 2, y + 0.16], [-w / 2, y - 0.12]];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10 - 0.5;
    pts.push([u * w * 0.94, y - 0.1 + 0.2 * Math.pow(Math.cos(u * Math.PI), 0.55)]);
  }
  pts.push([w / 2, y - 0.12], [w / 2, y + 0.16]);
  b.add(G.extrude(pts, 0.2), STONE, { at: [0, 0, z], to: PALE });
  flat(b, gem(0.022), '#fffaf0', [0, y + 0.08, z + 0.105]);
  // five lights under tracery
  solid(b, 0, y + 0.16 + h / 2, z, w, h, 0.17, '#cdb488', PALE);
  const n = 5;
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n - 0.5) * w * 0.94,
      s = w / n;
    flat(b, outline(pointed(s * 0.72, h * 0.66)), '#26303e', [u, y + 0.27, z + 0.088], '#7c98ac');
    flat(b, new THREE.CircleGeometry(s * 0.17, 6), PALE, [u, y + 0.27 + h * 0.5, z + 0.091]);
    flat(b, new THREE.CircleGeometry(s * 0.09, 5), '#4a3c2c', [u, y + 0.27 + h * 0.5, z + 0.093]);
    bar(b, u, y + 0.3, z + 0.093, 0.008, h * 0.4, 0.01, PALE);
    // the balcony of quatrefoils below, spikes of leaves above
    pane(b, u, y + 0.2, z + 0.104, s * 0.92, 0.09, PALE);
    flat(b, new THREE.CircleGeometry(0.03, 4), '#7c6444', [u, y + 0.2, z + 0.107]);
    bar(b, u - s / 2, y + 0.38, z + 0.1, 0.018, h, 0.022, PALE);
    b.add(G.cone(0.019, 0.13, 4), PALE, { at: [u - s / 2, y + 0.66, z + 0.09], ...FINE });
    b.add(G.prism(s * 0.8, 0.09, 0.02), PALE, { at: [u, y + 0.57, z + 0.09], ...FINE });
    flat(b, gem(0.012), PALE, [u, y + 0.67, z + 0.09]);
  }
  bar(b, w * 0.47, y + 0.38, z + 0.1, 0.018, h, 0.022, PALE);
  bar(b, 0, y + 0.252, z + 0.1, w, 0.018, 0.05, PALE);
  solid(b, 0, y + 0.59, z, w, 0.022, 0.24, PALE);
}

export function carrerDelBisbe(b, rand) {
  const gap = 0.4,
    side = 0.4;
  oldHouse(b, { x: -(gap + side) / 2, w: side, h: 1.62, d: 2.2, c: '#b89a6c', floors: 3, stone: true }, rand);
  oldHouse(b, { x: (gap + side) / 2, w: side, h: 1.78, d: 2.2, c: '#c8a878', floors: 4, shutter: '#4c7a6c' }, rand);
  // the street runs back between them to a lit wall
  clad(b, 'bcnPanot', G.box(gap, 0.01, 2.3), '#8c8478', { at: [0, 0.018, -1.1] });
  pane(b, 0, 0.75, -2.1, gap, 1.5, '#8c7450', '#dcc498');
  casement(b, 0, 0, -2.09, 0.2, 0.34, { arch: true, frame: PALE, glass: ['#3a261a', '#7a4c2c'] });
  for (const y of [0.55, 0.95]) casement(b, 0, y, -2.09, 0.12, 0.24, { frame: PALE });
  bridge(b, gap + 0.06, -0.3);
  // wall lamps, banners and gargoyles
  for (const s of [-1, 1]) {
    for (const z of [-0.12, -1.0]) {
      bar(b, s * (gap / 2 - 0.045), 0.5, z, 0.09, 0.008, 0.008, '#26262c');
      b.add(G.box(0.035, 0.055, 0.035), '#ffe6a4', { at: [s * (gap / 2 - 0.08), 0.465, z], mat: 'fine' });
      flat(b, G.cone(0.032, 0.03, 4), '#26262c', [s * (gap / 2 - 0.08), 0.507, z]);
    }
    flat(b, G.cone(0.02, 0.13, 4), STONE, [s * 0.215, 1.45, 0.05], undefined, [1.4, 0, 0]);
  }
  senyera(b, -0.4, 0.82, 0.075, 0.11, 0.26);
  for (const [x, z] of [[-0.09, -0.1], [0.07, -0.5], [-0.05, -1.0], [0.1, -0.02]]) stroller(b, x, 0.02, z, rand, { s: 0.22, turn: rand() * 6 });
  // Saint George in his niche
  saint(b, 0.4, 1.02, 0.03, 0.17, { arms: 'up' });
}

/** The Catalan flag hanging down a wall: four red bars on gold. */
function senyera(b, x, y, z, w, h) {
  pane(b, x, y, z, w, h, '#f4c42c');
  for (let i = 0; i < 4; i++) pane(b, x + ((i + 1) / 4.5 - 0.555) * w, y, z + 0.002, w / 9, h, '#d0202c');
  bar(b, x, y + h / 2, z, w + 0.03, 0.008, 0.01, '#4a3a30');
}
