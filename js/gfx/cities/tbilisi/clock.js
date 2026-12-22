/**
 * The leaning clock tower of the puppet theatre: seven crooked storeys patched
 * together from brick, tile, stone and plaster, propped by an old steel beam,
 * with a clock, an angel who comes out on her balcony to ring the bell, a belfry
 * and a roof put on askew; at its foot the theatre's cafe. Stands on y = 0,
 * facing +z, about 2.6 units tall. Uses kit.js, ./shapes.js and ./carving.js.
 */
import { G, mulberry } from '../../kit.js';
import { hipped } from '../shared/roofs.js';
import { pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { flowers } from '../shared/plants.js';
import { fretwork } from './carving.js';
import { wall, window_ } from './shapes.js';

// [height, width, skin, shade, light]
const STOREYS = [
  [0.42, 0.52, 'stone', '#b08c70', '#ecd0a8'],
  [0.3, 0.46, 'brick', '#b4604a', '#e09a78'],
  [0.27, 0.49, 'plaster', '#e0b878', '#fbe4b4'],
  [0.32, 0.42, 'brick', '#9c5c4c', '#d08c70'],
  [0.3, 0.45, 'plaster', '#d8c4b0', '#fff0dc'],
  [0.26, 0.39, 'stone', '#a8806c', '#e8c4a4'],
  [0.14, 0.41, 'brick', '#b4604a', '#ecaa84'],
];
const PATCHES = ['#3c9aa0', '#e0a040', '#c8503c', '#4a70c0', '#f4e4c4', '#6c9c5c'];
const GILT = { mat: 'paint', to: '#fff0a0' };

export function clockTower(b, night) {
  const rand = mulberry(1010);
  b.sub({ rot: [0, 0, -0.075] }, (p) => {
    let y = -0.04,
      x = 0;
    const tops = [];
    STOREYS.forEach(([h, w, skin, low, high], i) => {
      x += [0, 0.025, -0.045, 0.03, 0.02, -0.03, 0.02][i];
      const turn = [0, 0.1, -0.08, 0.12, -0.05, 0.08, -0.04][i];
      p.sub({ at: [x, y, 0], rot: [0, turn, 0] }, (q) => {
        wall(q, skin, 0, 0, 0, w, h, w * 0.92, low, high, 0.14);
        // patches of tile and odd stones let into the walls
        for (let k = 0; k < 5; k++) q.add(pane(0.03 + rand() * 0.06, 0.02 + rand() * 0.04), PATCHES[Math.floor(rand() * 6)], { at: [(rand() - 0.5) * w * 0.84, 0.04 + rand() * (h - 0.08), w * 0.46 + 0.004], rot: [0, 0, (rand() - 0.5) * 0.3] });
        q.add(G.box(w + 0.08, 0.035, w * 0.92 + 0.08), i % 2 ? '#fff0d4' : '#c8704c', { at: [0, h, 0], rot: [0, 0, (i % 2 ? 1 : -1) * 0.025] });
        if (i === 0) window_(q, 0.02, 0.03, w * 0.46, 0.17, 0.32, { kind: 'round', lit: false, frame: '#7a3a24', cols: 2, rows: 3, trim: '#fff0d4', sill: false });
        if (i === 1) for (const u of [-0.12, 0.1]) window_(q, u, 0.07, w * 0.46, 0.09, 0.16, { kind: 'round', cols: 1, trim: '#fff0d4' });
        if (i === 2) fretwork(q, 'tiles', 0, 0.05, w * 0.46 + 0.006, w * 0.86, 0.16, '#ffffff');
        if (i === 5) window_(q, 0, 0.05, w * 0.46, 0.13, 0.16, { kind: 'pointed', cols: 2, trim: '#fff0d4' });
      });
      y += h;
      tops.push([x, y, w]);
    });
    // the clock on the fifth storey
    const [cx, cy] = [tops[4][0], tops[4][1] - 0.15];
    p.add(G.cyl(0.155, 0.155, 0.03, 24), '#c88828', { at: [cx, cy, 0.215], rot: [Math.PI / 2, 0, 0], ...GILT });
    p.add(G.cyl(0.125, 0.125, 0.01, 24), '#ffe4a4', { at: [cx, cy, 0.232], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
    fretwork(p, 'clock', cx, cy - 0.15, 0.24, 0.3, 0.3, '#ffffff');
    // the angel's balcony, one storey down
    const [ax, ay] = [tops[3][0], tops[3][1] - 0.29];
    window_(p, ax - 0.02, ay + 0.02, 0.198, 0.13, 0.22, { kind: 'round', cols: 1, rows: 1, trim: '#fff0d4', sill: false });
    p.add(G.box(0.34, 0.025, 0.13), '#8a5030', { at: [ax, ay, 0.26], to: '#c88858' });
    fretwork(p, 'iron', ax, ay + 0.01, 0.325, 0.33, 0.1, '#3a3040', { to: '#7a6a80' });
    p.add(G.cone(0.05, 0.15, 8, { base: true }), '#e8a428', { at: [ax + 0.05, ay + 0.015, 0.27], ...GILT });
    p.add(G.sphere(0.026, 8, 6), '#ffd870', { at: [ax + 0.05, ay + 0.185, 0.27], ...GILT });
    for (const s of [-1, 1]) p.add(G.extrude([[0, 0], [s * 0.1, 0.07], [s * 0.09, -0.03], [s * 0.03, -0.07]], 0.012), '#fff0b0', { at: [ax + 0.05, ay + 0.13, 0.25], mat: 'paint' });
    p.add(G.box(0.01, 0.01, 0.1), '#fff0b0', { at: [ax + 0.02, ay + 0.14, 0.31], mat: 'paint' });
    // belfry
    const [tx, ty, tw] = tops[6];
    for (const s of [-1, 1]) for (const t of [-1, 1]) p.add(G.cyl(0.022, 0.026, 0.3, 7, { base: true }), '#e8d4bc', { at: [tx + s * tw * 0.4, ty + 0.01, t * tw * 0.36], to: '#ffffff' });
    p.add(pane(tw * 0.7, 0.28), '#ff9c40', { at: [tx, ty + 0.16, -0.12], to: '#ffdc90', mat: 'glow' });
    p.add(G.lathe([[0.085, 0], [0.066, 0.035], [0.05, 0.1], [0.025, 0.13], [0, 0.135]], 12), '#a86820', { at: [tx, ty + 0.12, 0.02], ...GILT });
    p.add(G.sphere(0.014, 6, 5), '#8a5020', { at: [tx, ty + 0.11, 0.02] });
    p.add(G.box(tw + 0.05, 0.04, tw), '#c8704c', { at: [tx, ty + 0.32, 0], to: '#f0b48c' });
    p.sub({ at: [tx + 0.015, ty + 0.34, 0], rot: [0, 0, -0.09] }, (q) => {
      clad(q, 'tile', hipped(tw + 0.16, tw + 0.14, 0.42, tw * 0.56), '#94423a', { to: '#e08060' });
      q.add(G.cyl(0.008, 0.008, 0.16, 5, { base: true }), '#ffd870', { at: [0, 0.4, 0], ...GILT });
      q.add(G.sphere(0.024, 8, 6), '#ffd870', { at: [0, 0.5, 0], ...GILT });
      q.add(G.extrude([[0, 0], [0.12, 0.035], [0, 0.07]], 0.01), '#ffd870', { at: [0, 0.51, 0], ...GILT });
    });
  });
  // the steel prop
  const prop = (a, z) => b.add(G.box(0.035, 1.12, 0.035), '#4a4458', { at: [0.42, 0.52, z], rot: [0, 0, a], to: '#8c84a0' });
  prop(0.26, 0.14);
  for (let i = 0; i < 4; i++) b.add(G.box(0.14 - i * 0.02, 0.022, 0.022), '#6c6480', { at: [0.42 - i * 0.052, 0.2 + i * 0.22, 0.14] });
  cafe(b, night);
  night.lamp(0.1, 0.3, 0.9, 1.4, 1.5);
  night.lamp(0.15, 1.3, 0.8, 1.2, 1.4);
  night.lamp(0.2, 2.2, 0.7, 1.1, 1.4);
  night.halo(0.12, 1.52, 0.32, 0.6, '#ffd890', 0.38);
}

function cafe(b, night) {
  const [x, z] = [-0.62, -0.08];
  wall(b, 'plaster', x, 0, z - 0.25, 0.72, 0.5, 0.6, '#d8a878', '#fbe4b8', 0.2);
  clad(b, 'tile', hipped(0.86, 0.74, 0.2, 0.34), '#8c3a34', { at: [x, 0.5, z - 0.25], to: '#d06a50' });
  for (const u of [-0.22, 0.02, 0.24]) window_(b, x + u, u > 0.1 ? 0 : 0.08, z + 0.052, 0.17, u > 0.1 ? 0.32 : 0.23, { kind: 'round', trim: '#fff0d4' });
  for (let i = 0; i < 6; i++) b.add(G.box(0.13, 0.012, 0.18), i % 2 ? '#fff0da' : '#2c9a98', { at: [x - 0.32 + i * 0.13, 0.365, z + 0.13], rot: [0.45, 0, 0] });
  b.add(G.box(0.46, 0.1, 0.02), '#6c2430', { at: [x, 0.45, z + 0.065] });
  fretwork(b, 'word2', x, 0.402, z + 0.078, 0.4, 0.095, '#ffe9b8');
  for (const u of [-0.22, 0.12]) {
    b.add(G.cyl(0.075, 0.075, 0.012, 10), '#fff0e4', { at: [x + u, 0.13, z + 0.42] });
    b.add(G.cyl(0.008, 0.02, 0.13, 5, { base: true }), '#3a3040', { at: [x + u, 0, z + 0.42] });
    b.add(G.sphere(0.014, 6, 5), '#ffd070', { at: [x + u, 0.15, z + 0.42], mat: 'glow' });
    for (const s of [-1, 1]) b.add(G.box(0.06, 0.08, 0.06, { base: true }), '#a8503c', { at: [x + u + s * 0.11, 0, z + 0.42], to: '#d88060' });
  }
  flowers(b, x - 0.42, 0, z + 0.2, 0.14, 0.2, mulberry(4));
  night.pool(x, 0.015, z + 0.4, 1.2, 0.6, '#ffa848', 0.5);
  night.lamp(x, 0.34, z + 0.5, 0.9, 1.5);
}
