/**
 * Haussmann's Paris: apartment houses of cream limestone, each from its own
 * description, the domed corner towers that turn a block into an avenue, and
 * plainer houses for the streets behind. A front stands on z = 0 facing +z with
 * its foot on y = 0. Parts come from ./facade.js, ./shops.js and ./roofs.js,
 * surfaces from ./materials.js and ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { archPane, mix, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { CREAM, GLASS, SHADE, SKY, TRIM, carriageDoor, casement, cornice, gallery, quoins, storey } from './facade.js';
import { iron, railing, thin } from './materials.js';
import { COVER, chimney, mansard } from './roofs.js';
import { shop } from './shops.js';

const GROUND = 0.66;
// [foot, top] of the walls. Sunlight adds the gold, so the stone starts cool.
export const STONE = {
  cream: ['#e0d4c0', '#fbf4e8'],
  white: ['#e2dcd2', '#fffcf6'],
  honey: ['#d8c4a2', '#f6e6ca'],
  rose: ['#dcc4b4', '#f8e6da'],
  grey: ['#ccc6c0', '#eeeae4'],
};
const DOORS = ['#28485c', '#2f5444', '#6a2c30', '#3a3448', '#54402e'];

/**
 * One apartment house. `dress` and `hoods` run up the storeys; `shops` lists
 * what fills the ground floor from left to right, 'door' for the carriage door.
 */
export function house(b, o, rand) {
  const { w, d = 1.7, bays = 5, dy = 0.46, dress, hoods = [], shops, stone = 'cream', kind = 0, shutters, bow, open = [], ...roof } = o,
    [low, high] = STONE[stone],
    h = GROUND + dress.length * dy;
  clad(b, 'parisStone', G.box(w, h, d), low, { at: [0, h / 2, -d / 2], to: high });
  // channelled masonry behind the shops
  for (let i = 1; i < 6; i++) thin(b, pane(w, 0.007), mix(low, '#8a7458', 0.4), { at: [0, i * 0.11, 0.003] });
  const total = shops.reduce((s, k) => s + (k === 'door' ? 0.5 : 1), 0),
    unit = (w - 0.1) / total;
  let x = -w / 2 + 0.05;
  for (const k of shops) {
    const u = unit * (k === 'door' ? 0.5 : 1);
    if (k === 'door') carriageDoor(b, x + u / 2, Math.min(0.3, u - 0.13), GROUND - 0.13, DOORS[Math.floor(rand() * DOORS.length)]);
    else shop(b, k, x + u / 2, u - 0.05, GROUND - 0.07, rand);
    x += u;
  }
  dress.forEach((kindOf, i) => {
    const y = GROUND + i * dy,
      top = i === dress.length - 1;
    storey(b, { w: w - 0.16, bays, y, dy, dress: kindOf, hood: hoods[i] || 'none', rand, ww: 0.19, shutters: shutters && kindOf !== 'long' ? shutters : undefined, skip: bow && !top ? [(bays - 1) / 2] : [] });
    if (kindOf === 'long') gallery(b, 0, y, w - 0.02, rand, { kind: i ? 1 : kind, consoles: i ? 0 : bays, ends: open, deep: top ? 0.09 : 0.11 });
    else thin(b, G.box(w + 0.01, 0.022, 0.035), SHADE, { at: [0, y, 0.015], to: TRIM });
  });
  for (const s of [-1, 1]) quoins(b, s * (w / 2), GROUND + 0.03, h - 0.1, s);
  if (bow) bay(b, { dy, floors: dress.length - 1, low, high, rand });
  cornice(b, w, h);
  b.sub({ at: [0, h + 0.05, 0.03] }, (p) => mansard(p, { w, d, open, ...roof }, rand));
  for (const s of open) flank(b, s * (w / 2), d, dress.length, dy, h, rand);
  // lead downpipe at the party wall
  thin(b, G.cyl(0.011, 0.011, h - 0.05, 5, { open: true, base: true }), '#7c828c', { at: [w / 2 - 0.012, 0, 0.016], to: '#c0c6cc' });
}

// A stone bow window through the middle floors, under its own little terrace.
function bay(b, { dy, floors, low, high, rand }) {
  const r = 0.2,
    y0 = GROUND + 0.02,
    y1 = GROUND + floors * dy;
  b.add(G.lathe([[0.02, -0.16], [0.1, -0.13], [r + 0.02, -0.02], [r + 0.02, 0.01]], 14), low, { at: [0, y0, 0], to: high });
  b.add(G.cyl(r, r, y1 - y0, 6, { base: true, open: true }), low, { at: [0, y0, 0], rot: [0, Math.PI / 6, 0], to: high });
  const out = r * Math.cos(Math.PI / 6);
  for (let i = 0; i < floors; i++) {
    for (const a of [-1.047, 0, 1.047]) b.sub({ at: [out * Math.sin(a), 0, out * Math.cos(a)], rot: [0, a, 0] }, (p) => casement(p, 0, GROUND + i * dy + dy * 0.16, a ? 0.11 : 0.14, dy * 0.62, rand, { hood: 'none' }));
    b.add(G.cyl(r + 0.022, r + 0.022, 0.026, 6), SHADE, { at: [0, GROUND + i * dy + 0.02, 0], rot: [0, Math.PI / 6, 0], to: TRIM });
  }
  b.add(G.cyl(r + 0.05, r + 0.03, 0.035, 6), SHADE, { at: [0, y1, 0], rot: [0, Math.PI / 6, 0], to: TRIM });
  railing(b, r + 0.02, 0.1, [0, y1 + 0.015, out + 0.03], { kind: 2 });
}

// The side wall of a house at the end of a row.
function flank(b, x, d, floors, dy, h, rand) {
  const s = Math.sign(x);
  b.sub({ at: [x, 0, 0], rot: [0, (s * Math.PI) / 2, 0] }, (p) => {
    for (let i = 0; i < floors; i++) for (let k = 0; k < 3; k++) casement(p, s * (0.35 + k * 0.5), GROUND + i * dy + dy * 0.12, 0.16, dy * 0.64, rand, { hood: 'flat' });
    for (let i = 0; i < 2; i++) thin(p, archPane(0.28, 0.46), GLASS[i], { at: [s * (0.45 + i * 0.6), 0, 0.006], to: SKY[i] });
    box(p, SHADE, (s * d) / 2, h + 0.012, 0.04, d, 0.035, 0.1, TRIM);
    box(p, SHADE, (s * d) / 2, GROUND, 0.02, d, 0.03, 0.05, TRIM);
  });
}

const DOMES = {
  egg: [1.3, [[1.0, 0], [1.0, 0.12], [0.95, 0.34], [0.82, 0.58], [0.6, 0.8], [0.34, 0.94], [0.16, 1]]],
  bell: [1.4, [[1.1, 0], [1.0, 0.1], [0.9, 0.28], [0.84, 0.48], [0.66, 0.7], [0.36, 0.88], [0.14, 1]]],
  cone: [1.9, [[1.14, 0], [0.98, 0.08], [0.74, 0.32], [0.48, 0.6], [0.22, 0.86], [0.08, 1]]],
};
/** The round corner tower of a block, on its own axis. */
export function rotunda(b, { r = 0.5, floors = 4, dy = 0.46, dome = 'egg', cover = 'slate', stone = 'cream', trade = 'cafe', from = -1.5, to = 1.5 }, rand) {
  const [low, high] = STONE[stone],
    h = GROUND + floors * dy,
    n = 5,
    [skin, dark, light, lead] = COVER[cover];
  clad(b, 'parisStone', G.cyl(r, r, h, 24, { base: true, open: true }), low, { to: high });
  const ring = (y, t, out) => b.add(G.lathe([[r - 0.01, y], [r + out, y], [r + out, y + t], [r - 0.01, y + t]], 24), SHADE, { to: TRIM });
  const rail = (y, kind) => {
    ring(y, 0.026, 0.1);
    const g = new THREE.CylinderGeometry(r + 0.09, r + 0.09, 0.1, 18, 1, true, from - 0.2, to - from + 0.4);
    iron(b, g, 3, [0, y + 0.076, 0], { kind });
  };
  for (let k = 0; k < n; k++) {
    const a = from + ((k + 0.5) / n) * (to - from);
    b.sub({ rot: [0, a, 0] }, (p) =>
      p.sub({ at: [0, 0, r + 0.002] }, (q) => {
        thin(q, archPane(0.25, 0.52), TRIM, { at: [0, 0, 0.004] });
        thin(q, archPane(0.19, 0.48), '#a8642c', { at: [0, 0, 0.01], to: '#ffdc94' });
        thin(q, pane(0.012, 0.47), '#3a3430', { at: [0, 0.235, 0.014] });
        for (let i = 0; i < floors; i++) casement(q, 0, GROUND + i * dy + dy * 0.1, 0.17, dy * 0.68, rand, { hood: i === 1 ? 'arch' : i < 3 ? 'flat' : 'none' });
      })
    );
    // pilasters between the windows
    const e = from + (k / n) * (to - from);
    thin(b, pane(0.05, h - GROUND - 0.12), CREAM, { at: [(r + 0.006) * Math.sin(e), (h + GROUND) / 2, (r + 0.006) * Math.cos(e)], rot: [0, e, 0], to: TRIM });
  }
  ring(GROUND - 0.04, 0.03, 0.04);
  rail(GROUND, 0);
  rail(GROUND + (floors - 1) * dy, 1);
  ring(h - 0.03, 0.04, 0.12);
  ring(h + 0.01, 0.022, 0.15);
  // drum with round windows, then the dome with its ribs and lantern
  b.add(G.cyl(r * 0.94, r * 0.97, 0.17, 20, { base: true, open: true }), CREAM, { at: [0, h + 0.03, 0], to: TRIM });
  for (let k = 0; k < 5; k++) {
    const a = -1.3 + k * 0.65;
    b.sub({ rot: [0, a, 0] }, (p) => {
      thin(p, new THREE.CircleGeometry(0.062, 10), TRIM, { at: [0, h + 0.12, r * 0.97] });
      thin(p, new THREE.CircleGeometry(0.044, 10), GLASS[k % 3], { at: [0, h + 0.12, r * 0.97 + 0.004], to: SKY[k % 3] });
    });
  }
  const [tall, line] = DOMES[dome],
    y = h + 0.2,
    H = r * tall;
  clad(b, skin, G.lathe(line.map(([u, v]) => [u * r * 0.97, y + v * H]), 20), dark, { to: light, wrap: skin === 'slate' ? [5, 1.2] : [3, 1] });
  for (let k = 0; k < 7; k++) {
    const a = -1.5 + k * 0.5;
    thin(b, G.tube(line.map(([u, v]) => [(u * r * 0.97 + 0.006) * Math.sin(a), y + v * H, (u * r * 0.97 + 0.006) * Math.cos(a)]), 0.011, 6, 4), light, { to: lead });
  }
  const top = y + H;
  b.add(G.lathe([[r * 0.24, -0.02], [r * 0.26, 0.02], [r * 0.17, 0.05], [r * 0.16, 0.15], [r * 0.24, 0.17], [r * 0.18, 0.22], [r * 0.05, 0.29], [0.012, 0.34], [0.008, 0.5], [0, 0.51]], 9), dark, { at: [0, top, 0], to: lead });
  b.add(G.sphere(0.022, 7, 5), '#e8c060', { at: [0, top + 0.4, 0] });
  if (trade === 'cafe') {
    // a round awning over the corner
    const g = G.cyl(r + 0.03, r + 0.24, 0.13, 20, { open: true });
    b.add(g, '#a82a24', { at: [0, GROUND - 0.15, 0], to: '#e0463a' });
  }
}

/** A house for the streets behind: walls, windows and roof, without the trimmings. */
export function rearHouse(b, { w, h, d = 1.4, stone = 'cream', cover = 'zinc', haze = 0, rise = 0.5, shape, air = '#f2c8a8', full = false }, rand) {
  const veil = (c) => (haze ? mix(c, air, haze) : c),
    [low, high] = STONE[stone],
    floors = Math.round(h / 0.46),
    bays = Math.round(w / 0.36);
  clad(b, 'parisStone', G.box(w, h, d), veil(low), { at: [0, h / 2, -d / 2], to: veil(high) });
  // only what clears the roofs in front needs windows
  for (let i = full ? 1 : Math.max(0, floors - 4); i < floors; i++) {
    const y = ((i + 0.52) / floors) * h;
    for (let j = 0; j < bays; j++) {
      const x = ((j + 0.5) / bays - 0.5) * w,
        lit = rand() < 0.12;
      thin(b, pane(0.18, 0.3), veil(TRIM), { at: [x, y, 0.005] });
      thin(b, pane(0.135, 0.265), veil(lit ? '#f0a848' : GLASS[(i + j) % 3]), { at: [x, y, 0.009], to: veil(lit ? '#ffe09a' : SKY[(i * 2 + j) % 3]) });
      if (haze < 0.25) thin(b, pane(0.012, 0.265), veil(TRIM), { at: [x, y, 0.013] });
    }
    if (i === floors - 1 || i === 1) railing(b, w, 0.09, [0, (i / floors) * h + 0.01, 0.03], { kind: 1, tone: haze ? '#' + mix('#2b303a', air, haze).getHexString() : undefined });
  }
  if (full) {
    // the ground floor and the side walls, for a house that closes an avenue
    for (let j = 0; j < 5; j++) {
      const x = (j / 5 - 0.4) * w;
      thin(b, archPane(0.3, 0.38), veil(TRIM), { at: [x, 0, 0.005] });
      thin(b, archPane(0.24, 0.35), veil(j % 2 ? '#a8642c' : '#33405a'), { at: [x, 0, 0.01], to: veil(j % 2 ? '#ffdc94' : '#7484a4') });
    }
    box(b, veil(SHADE), 0, 0.44, 0.02, w, 0.03, 0.06, veil(TRIM));
    for (const s of [-1, 1])
      for (let i = 0; i < floors; i++)
        for (const z of [-0.35, -0.75, -1.15]) {
          const y = ((i + 0.52) / floors) * h;
          for (const [u, v, tone, out] of [[0.18, 0.3, TRIM, 0.005], [0.135, 0.265, GLASS[i % 3], 0.009], [0.012, 0.265, TRIM, 0.013]]) thin(b, pane(u, v), veil(tone), { at: [s * (w / 2 + out), y, z], rot: [0, (s * Math.PI) / 2, 0], to: tone === TRIM ? undefined : veil(SKY[i % 3]) });
        }
  }
  box(b, veil(SHADE), 0, h + 0.012, 0.03, w + 0.03, 0.05, 0.12, veil(TRIM));
  b.sub({ at: [0, h + 0.03, 0.02] }, (p) => mansard(p, { w, d, rise, cover, shape, open: [], dormers: haze > 0.3 ? 0 : Math.round(w / 0.5), stacks: 0, style: rand() < 0.5 ? 'gable' : 'flat' }, rand));
  for (const s of [-1, 1]) if (rand() < 0.8) chimney(b, s * (w / 2 - 0.25), h + rise * 0.7, -0.35 - rand() * 0.4, 0.34 + rand() * 0.16, 0.4 + rand() * 0.12, rand);
}
