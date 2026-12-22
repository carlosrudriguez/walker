/**
 * The Gabriela Mistral cultural centre: long halls behind screens of perforated
 * weathering steel, the great steel roof on its few piers with the letters GAM
 * cut from white plate, the fly tower of the theatre, a covered plaza with steps,
 * posters, dancers and café tables. `b` casts shadows, `n` does not, `f` is the
 * façade atlas. Uses kit.js, ./parts.js and the shared street helpers.
 */
import { G, mulberry } from '../../kit.js';
import { box } from '../shared/streets.js';
import { folk, rod } from './parts.js';

const RUST = '#7a3a1e',
  RUST_HIGH = '#b5622f',
  DEEP = '#4c2414';

// Steel plate with its pattern of holes, seams and streaks of rust.
const plate = (seed, light) => (c, W, H) => {
  const rand = mulberry(seed);
  c.fillStyle = '#93492a';
  c.fillRect(-8, -8, W + 16, H + 16);
  for (let i = 0; i < W * 1.2; i++) {
    c.fillStyle = ['rgba(60,24,12,0.13)', 'rgba(214,122,62,0.13)', 'rgba(120,50,26,0.16)'][i % 3];
    c.fillRect(rand() * W, rand() * H, 2 + rand() * 7, 8 + rand() * 40);
  }
  const step = 6.2;
  for (let y = 4, i = 0; y < H - 3; y += step, i++)
    for (let x = 4 + (i % 2) * step * 0.5; x < W - 3; x += step) {
      const wave = Math.sin(x * 0.045 + seed) + Math.sin(y * 0.09 + x * 0.018) + Math.sin(x * 0.011 - y * 0.05);
      const r = 0.75 + Math.max(0, wave + 0.6) * 0.62;
      c.fillStyle = light && rand() < 0.16 + wave * 0.1 ? '#ffca72' : 'rgba(32,16,14,0.78)';
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    }
  for (let x = 0; x < W; x += 46) {
    c.fillStyle = 'rgba(40,16,8,0.55)';
    c.fillRect(x, 0, 1.8, H);
    c.fillStyle = 'rgba(240,160,96,0.4)';
    c.fillRect(x + 1.8, 0, 1.2, H);
  }
};
const hall = (c, W, H) => {
  const rand = mulberry(17),
    g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2e3e4c');
  g.addColorStop(0.5, '#c08c4e');
  g.addColorStop(1, '#5c4034');
  c.fillStyle = g;
  c.fillRect(-8, -8, W + 16, H + 16);
  for (let i = 0; i < 12; i++) {
    c.fillStyle = ['#e2483a', '#f3c63a', '#3d7fd0', '#f4f1e8', '#59b06a', '#8a4a8c'][i % 6];
    c.fillRect(rand() * W, H * (0.2 + rand() * 0.3), 9 + rand() * 12, 14 + rand() * 18);
  }
  for (let i = 0; i < 16; i++) {
    c.fillStyle = 'rgba(28,20,26,0.75)';
    c.fillRect(rand() * W, H * 0.62, 4 + rand() * 4, H * 0.4);
  }
  for (let x = 0; x <= W; x += W / 14) {
    c.fillStyle = '#d9dcde';
    c.fillRect(x - 1.2, 0, 2.4, H);
  }
  c.fillRect(0, H * 0.36, W, 2);
  c.fillStyle = 'rgba(214,236,252,0.25)';
  c.fillRect(0, 0, W, H * 0.2);
};

// The three letters, made of plain bars so that they need no font.
function letters(n, x, y, z, s) {
  const bar = (u, v, w, h, r = 0) => n.add(G.box(w * s, h * s, 0.025), '#fff8ea', { at: [x + u * s, y + v * s, z], rot: [0, 0, r] });
  bar(-1.35, 0, 0.2, 1);
  for (const v of [-0.4, 0.4]) bar(-1.05, v, 0.7, 0.2);
  bar(-0.78, -0.2, 0.2, 0.5);
  bar(-0.92, 0.0, 0.36, 0.17);
  bar(-0.2, 0, 0.2, 1.08, -0.3);
  bar(0.2, 0, 0.2, 1.08, 0.3);
  bar(0, -0.14, 0.4, 0.17);
  for (const u of [0.72, 1.42]) bar(u, 0, 0.2, 1);
  bar(0.92, 0.14, 0.19, 0.72, 0.42);
  bar(1.22, 0.14, 0.19, 0.72, -0.42);
}

export function gam(b, n, f, x, z, rand) {
  const W = 2.9,
    glass = f.cell(W, 0.5, hall),
    screen = f.cell(0.9, 0.62, plate(3, true)),
    fascia = f.cell(1.7, 0.24, plate(5)),
    tower = f.cell(1.0, 0.72, plate(9, true));
  box(b, '#b3a48a', x, 0.025, z - 0.35, W + 0.7, 0.05, 1.9, '#ddd0b6');
  for (let i = 0; i < 3; i++) box(n, '#d2c4a8', x - 0.1, 0.04 - i * 0.012, z + 0.63 + i * 0.05, 2.0, 0.02, 0.06, '#eadec4');
  // halls of glass, with steel screens before their ends
  f.box(glass, x, 0.05, z - 0.02, W, 0.56, 1.0);
  for (const u of [-1.02, 0.02, 1.05]) f.box(screen, x + u, 0.09, z + 0.05, 0.82, 0.54, 0.05);
  for (const u of [-1.45, -0.6, -0.4, 0.45, 0.62, 1.47]) box(n, DEEP, x + u, 0.35, z + 0.08, 0.02, 0.6, 0.06, RUST);
  // upper floor of slats
  f.box(tower, x - 0.35, 0.6, z - 0.12, 2.1, 0.22, 0.8, { part: [0, 0, 1, 0.3] });
  // the roof: a deep box of steel that sails out over the plaza
  const R = W + 0.55;
  for (const s of [-1, 1]) f.quad(fascia, [x + (s < 0 ? -R / 2 : 0), 0.82, z + 0.52], [x + (s < 0 ? 0 : R / 2), 0.82, z + 0.52], [x + (s < 0 ? 0 : R / 2), 1.04, z + 0.52], [x + (s < 0 ? -R / 2 : 0), 1.04, z + 0.52]);
  box(b, DEEP, x, 0.93, z - 0.18, R - 0.01, 0.22, 1.38, RUST);
  box(n, RUST_HIGH, x, 1.045, z - 0.18, R + 0.03, 0.022, 1.43);
  for (let i = 0; i < 13; i++) box(n, i % 2 ? '#a85a2c' : '#8f4824', x + ((i + 0.5) / 13 - 0.5) * R, 1.06, z - 0.18, 0.13, 0.02, 1.36);
  for (let i = 0; i < 8; i++) box(n, '#5f95b4', x - R / 2 + 0.3 + i * 0.29, 1.078, z - 0.05, 0.1, 0.03, 0.7, '#cfe8f4');
  for (const u of [-1.52, -0.52, 0.5, 1.5]) {
    box(b, RUST, x + u, 0.43, z + 0.4, 0.1, 0.78, 0.1, RUST_HIGH);
    box(n, DEEP, x + u, 0.08, z + 0.4, 0.14, 0.03, 0.14);
  }
  letters(n, x - 0.55, 0.93, z + 0.535, 0.15);
  // fly tower with its own screen and ladder
  f.box(tower, x + 0.92, 1.05, z - 0.25, 1.0, 0.72, 0.7);
  box(n, RUST_HIGH, x + 0.92, 1.78, z - 0.6, 1.04, 0.03, 0.75);
  for (const s of [-0.03, 0.03]) rod(n, [x + 1.3 + s, 1.05, z - 0.235], [x + 1.3 + s, 1.86, z - 0.235], 0.005, '#e0b48c');
  for (let i = 0; i < 9; i++) box(n, '#e0b48c', x + 1.3, 1.1 + i * 0.08, z - 0.235, 0.06, 0.005, 0.006);
  // posters on the columns, café tables under parasols, dancers and visitors
  [['#f2c230', '#22345c', -1.52], ['#d8402f', '#fff4dc', -0.52], ['#2f7f86', '#ffe2a0', 0.5], ['#5c3a7c', '#f4a8b8', 1.5]].forEach(([g, ink, u]) => {
    box(n, g, x + u, 0.45, z + 0.455, 0.085, 0.3, 0.006);
    n.add(G.cyl(0.026, 0.026, 0.004, 12), ink, { at: [x + u, 0.5, z + 0.46], rot: [Math.PI / 2, 0, 0] });
    box(n, ink, x + u, 0.39, z + 0.46, 0.06, 0.012, 0.004);
    box(n, ink, x + u - 0.01, 0.36, z + 0.46, 0.04, 0.008, 0.004);
  });
  for (const u of [0.85, 1.2]) {
    n.add(G.cyl(0.075, 0.075, 0.012, 12), '#f4efe4', { at: [x + u, 0.16, z + 0.62] });
    rod(n, [x + u, 0.05, z + 0.62], [x + u, 0.43, z + 0.62], 0.006, '#e8edf0');
    n.add(G.cone(0.15, 0.07, 8, { base: true }), u < 1 ? '#d8402f' : '#f2c230', { at: [x + u, 0.4, z + 0.62], to: '#ffe9c8' });
    for (const s of [-1, 1]) box(n, '#3a3f48', x + u + s * 0.11, 0.095, z + 0.62, 0.045, 0.09, 0.05);
  }
  for (let i = 0; i < 9; i++) folk(n, x - 1.4 + i * 0.24 + rand() * 0.08, 0.05, z + 0.3 + rand() * 0.28, rand);
}
