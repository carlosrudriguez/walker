/**
 * The Sagrario Metropolitano beside the cathedral: a tall carved front of pale
 * stone, all tapering estípites, niches and saints, between walls of red
 * tezontle that step down in curves to two small side portals, and a tiled dome
 * behind. Stands on y = 0, about 1.8 wide, facing +z. Uses kit.js, ./parts.js and
 * the skins of ./surfaces.js.
 */
import { G } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { cross, opening, slabOn, statue, urn } from './parts.js';

const S = ['#a89888', '#f0e0c8'],
  RED = ['#a8463a', '#d87460'];

// An estípite: a pillar that swells and pinches, with capital and block.
function estipite(b, x, y, z, h) {
  b.add(G.lathe([[0.012, 0], [0.026, 0.4], [0.014, 0.46], [0.026, 0.56], [0.026, 0.66], [0.013, 0.7], [0.026, 0.82], [0.03, 1]].map(([r, v]) => [r, v * h]), 4), S[0], { at: [x, y, z], rot: [0, Math.PI / 4, 0], to: S[1] });
}

function retable(b) {
  const w = 0.78,
    h = 1.16;
  clad(b, 'sillar', G.box(w, h, 0.3), S[0], { at: [0, h / 2, -0.1], to: S[1] });
  // door, window above it, and the shell over both
  b.add(archPane(0.28, 0.4), S[1], { at: [0, 0.05, 0.054] });
  b.add(archPane(0.21, 0.35), '#4a2a1a', { at: [0, 0.05, 0.058], to: '#a4663a' });
  b.add(pane(0.008, 0.28), '#2c1a12', { at: [0, 0.19, 0.062] });
  opening(b, 0, 0.68, 0.054, 0.13, 0.17, { arch: true, lit: true, surround: S[1] });
  for (let i = 0; i < 9; i++) {
    const a = 0.25 + (i / 8) * (Math.PI - 0.5);
    b.add(G.ico(0.024, 0), S[1], { at: [0.17 * Math.cos(a), 0.31 + 0.17 * Math.sin(a), 0.07] });
  }
  for (const [y, tall] of [[0.05, 0.46], [0.58, 0.42]]) {
    for (const u of [-0.34, -0.23, 0.23, 0.34]) estipite(b, u, y, 0.075, tall);
    for (const u of [-0.285, 0.285]) {
      b.add(archPane(0.06, 0.2), '#7a6a60', { at: [u, y + 0.1, 0.055] });
      statue(b, u, y + 0.1, 0.07, 0.16, S);
    }
    box(b, S[1], 0, y + tall + 0.025, 0.06, w + 0.04, 0.045, 0.1);
    for (let i = 0; i < 13; i++) b.add(G.ico(0.015, 0), S[i % 2], { at: [(i / 12 - 0.5) * w * 0.94, y + tall - 0.01, 0.075] });
  }
  // the broken, curling crest
  b.add(G.extrude([[-0.39, 0], [0.39, 0], [0.33, 0.07], [0.22, 0.07], [0.16, 0.17], [0.07, 0.2], [0, 0.27], [-0.07, 0.2], [-0.16, 0.17], [-0.22, 0.07], [-0.33, 0.07]], 0.16), S[0], { at: [0, h - 0.03, -0.04], to: S[1] });
  statue(b, 0, h + 0.03, 0.07, 0.18, S);
  for (const u of [-0.36, -0.19, 0.19, 0.36]) urn(b, u, h + 0.03 + (Math.abs(u) < 0.3 ? 0.08 : 0), 0, 0.13, S);
}

export function sagrario(b) {
  // the stepped walls, edged in pale stone
  for (const s of [-1, 1]) {
    const line = [[0.38, 0], [0.92, 0], [0.92, 0.46], [0.8, 0.5], [0.76, 0.6], [0.64, 0.66], [0.6, 0.78], [0.5, 0.84], [0.46, 0.98], [0.38, 1.04]].map(([u, v]) => [s * u, v]);
    clad(b, 'tezontle', G.extrude(s > 0 ? line : line.slice().reverse(), 0.22), RED[0], { at: [0, 0, -0.16], to: RED[1] });
    const edge = line.slice(2);
    for (let i = 1; i < edge.length; i++) {
      const [[x0, y0], [x1, y1]] = [edge[i - 1], edge[i]],
        l = Math.hypot(x1 - x0, y1 - y0);
      b.add(G.box(l + 0.02, 0.032, 0.27), S[1], { at: [(x0 + x1) / 2, (y0 + y1) / 2, -0.16], rot: [0, 0, Math.atan2(y1 - y0, x1 - x0)] });
    }
    for (const [u, v] of [[0.86, 0.48], [0.7, 0.63], [0.55, 0.81]]) urn(b, s * u, v + 0.015, -0.12, 0.11, S);
    // the side portal in its pale frame
    const x = s * 0.67;
    slabOn(b, S[0], x, 0, -0.05, 0.26, 0.44, 0.05, S[1]);
    b.add(archPane(0.12, 0.26), '#4a2a1a', { at: [x, 0.05, -0.022], to: '#a4663a' });
    for (const u of [-0.095, 0.095]) estipite(b, x + u, 0.04, -0.01, 0.33);
    b.add(G.extrude([[-0.15, 0], [0.15, 0], [0.09, 0.05], [0.04, 0.13], [0, 0.15], [-0.04, 0.13], [-0.09, 0.05]], 0.06), S[0], { at: [x, 0.43, -0.05], to: S[1] });
    opening(b, s * 0.47, 0.34, -0.048, 0.08, 0.12, { surround: S[1], lit: s > 0 });
  }
  retable(b);
  // body and dome
  clad(b, 'tezontle', G.box(1.2, 0.86, 1.1), RED[0], { at: [0, 0.43, -0.85], to: RED[1] });
  b.add(G.cyl(0.33, 0.35, 0.36, 8, { base: true }), S[0], { at: [0, 0.86, -0.9], rot: [0, Math.PI / 8, 0], to: S[1] });
  clad(b, 'tile', G.dome(0.34, 16, 6), '#c4783c', { at: [0, 1.22, -0.9], scale: [1, 0.86, 1], to: '#f4c878' });
  for (let i = -3; i <= 3; i++) {
    const a = (i * Math.PI) / 8,
      at = (e) => [0.345 * Math.cos(e) * Math.sin(a), 1.22 + 0.297 * Math.sin(e), -0.9 + 0.345 * Math.cos(e) * Math.cos(a)];
    b.add(G.tube([0, 0.5, 1, 1.45].map(at), 0.011, 4, 4), '#3f7f9c', { to: '#b8dce4' });
  }
  b.add(G.cyl(0.055, 0.065, 0.13, 8, { base: true }), S[0], { at: [0, 1.5, -0.9], to: S[1] });
  b.add(G.lathe([[0.075, 0], [0.05, 0.05], [0.012, 0.11]], 8), S[1], { at: [0, 1.63, -0.9] });
  cross(b, 0, 1.73, -0.9, 0.13);
}
