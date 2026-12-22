/**
 * The street art of Barranco: a woman with flowers in her braids and a
 * hummingbird, waves with fish and chakanas, and birds among passion flowers. All
 * invented for the game. The painters draw into the atlas of ./prints.js; each works
 * in its own small units, given by `frame`, so that it stays sharp at any size.
 */
import { mulberry } from '../../kit.js';

// Draw `fn` in a w x h space stretched over the region, then age the paint.
function frame(P, [X, Y, W, H], w, h, seed, fn) {
  const { c } = P,
    rand = mulberry(seed);
  c.save();
  c.beginPath();
  c.rect(X, Y, W, H);
  c.clip();
  c.translate(X, Y);
  c.scale(W / w, H / h);
  fn(c, w, h, rand);
  for (let i = 0; i < 240; i++) {
    c.fillStyle = 'rgba(240,232,214,' + (0.05 + rand() * 0.16) + ')';
    c.fillRect(rand() * w, rand() * h, 1 + rand() * 4, 1 + rand() * 2.4);
  }
  // courses of the wall under the paint
  c.fillStyle = 'rgba(40,24,40,0.07)';
  for (let y = 12; y < h; y += 16) c.fillRect(0, y, w, 1);
  c.restore();
  P.flood(X, Y, W, H, '#6a5660', '#a88668');
}
const blob = (c, x, y, rx, ry, turn, tone) => {
  c.fillStyle = tone;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  c.fill();
};
const shape = (c, tone, points) => {
  c.fillStyle = tone;
  c.beginPath();
  c.moveTo(points[0][0], points[0][1]);
  for (const p of points.slice(1)) p.length === 2 ? c.lineTo(...p) : c.quadraticCurveTo(...p);
  c.closePath();
  c.fill();
};
function flower(c, x, y, r, tone, heart = '#ffd34a', petals = 6) {
  for (let k = 0; k < petals; k++) {
    const a = (k / petals) * Math.PI * 2 + x;
    blob(c, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.52, r * 0.3, a, tone);
  }
  blob(c, x, y, r * 0.26, r * 0.26, 0, heart);
}
function leaf(c, x, y, l, turn, tone, vein = 'rgba(255,255,255,0.35)') {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  shape(c, tone, [[0, 0], [l * 0.5, -l * 0.34, l, 0], [l * 0.5, l * 0.34, 0, 0]]);
  c.strokeStyle = vein;
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(l * 0.9, 0);
  c.stroke();
  c.restore();
}
function chakana(c, x, y, u, tone, heart) {
  c.fillStyle = tone;
  c.fillRect(x - u * 1.5, y - u * 0.5, u * 3, u);
  c.fillRect(x - u * 0.5, y - u * 1.5, u, u * 3);
  c.fillRect(x - u, y - u, u * 2, u * 2);
  blob(c, x, y, u * 0.45, u * 0.45, 0, heart);
}
function hummingbird(c, x, y, s, flip = 1) {
  c.save();
  c.translate(x, y);
  c.scale(s * flip, s);
  shape(c, '#1f8fd0', [[-4, -3], [-34, -20, -40, -48], [-10, -30, 12, -8]]);
  shape(c, '#4fc4e8', [[2, -5], [-14, -34, -8, -52], [10, -30, 14, -6]]);
  shape(c, '#167a6c', [[-20, 4], [-40, 10, -58, 26], [-36, 22, -18, 12]]);
  blob(c, 0, 0, 27, 12, -0.32, '#2fbf7c');
  blob(c, 6, 4, 17, 7, -0.3, '#a8e4b0');
  blob(c, 24, -11, 10, 9, 0, '#2fbf7c');
  blob(c, 20, -2, 9, 5, -0.4, '#e4406a');
  blob(c, 27, -13, 2, 2, 0, '#14101c');
  c.strokeStyle = '#14101c';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(33, -12);
  c.quadraticCurveTo(48, -18, 62, -20);
  c.stroke();
  c.restore();
}

export const woman = (P, region) =>
  frame(P, region, 448, 192, 900, (c, W, H) => {
    ['#178a8c', '#f4b02c', '#e4502f', '#7d3a92', '#2a6cb8'].forEach((tone, i) => shape(c, tone, [[(i * W) / 5 - 40, H], [((i + 1) * W) / 5 + 30, H], [((i + 1) * W) / 5 - 10, 0], [(i * W) / 5 - 80, 0]]));
    // the sun, with a face of its own rays
    const [sx, sy] = [W * 0.8, H * 0.38];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2,
        r = i % 2 ? 62 : 74;
      shape(c, i % 2 ? '#ffe68a' : '#ffb728', [[sx + 44 * Math.cos(a - 0.1), sy + 44 * Math.sin(a - 0.1)], [sx + r * Math.cos(a), sy + r * Math.sin(a)], [sx + 44 * Math.cos(a + 0.1), sy + 44 * Math.sin(a + 0.1)]]);
    }
    blob(c, sx, sy, 42, 42, 0, '#ffd34a');
    blob(c, sx, sy, 31, 31, 0, '#ffe68a');
    // she looks to the right; braids and shawl fall over the shoulders
    shape(c, '#b52a5c', [[58, H], [70, 128, 124, 124], [176, 126, 206, H]]);
    for (let i = 0; i < 7; i++) shape(c, ['#ffd34a', '#2fb0a0', '#fff2dc'][i % 3], [[70 + i * 18, H], [78 + i * 15, 150, 92 + i * 10, 130], [90 + i * 14, 152, 78 + i * 18, H]]);
    shape(c, '#a45c36', [[116, 98], [150, 100], [152, 140], [130, 150, 112, 136]]);
    shape(c, '#b96f42', [[104, 40], [140, 22, 166, 44], [172, 62, 174, 68], [186, 84], [174, 88], [174, 96, 168, 100], [166, 116, 146, 116], [112, 112, 104, 78]]);
    shape(c, '#d58c58', [[142, 44], [160, 46, 166, 62], [166, 84, 150, 100], [140, 72, 142, 44]]);
    shape(c, '#1a1220', [[168, 46], [158, 14, 124, 14], [84, 18, 82, 62], [84, 96, 104, 104], [112, 80, 112, 62], [140, 58, 168, 46]]);
    for (let i = 0; i < 9; i++) {
      blob(c, 96 - i * 1.5, 98 + i * 11, 10, 8, i % 2 ? 0.5 : -0.5, '#1a1220');
      blob(c, 94 - i * 1.5, 96 + i * 11, 4, 2, i % 2 ? 0.5 : -0.5, '#4c3c5c');
    }
    c.fillStyle = '#e4502f';
    c.fillRect(74, 168, 22, 8);
    // eye, brow, lips and an earring
    shape(c, '#fff8ec', [[146, 62], [156, 55, 164, 62], [155, 67, 146, 62]]);
    blob(c, 157, 61, 3.4, 3.8, 0, '#14101c');
    c.strokeStyle = '#14101c';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(142, 53);
    c.quadraticCurveTo(154, 45, 166, 52);
    c.moveTo(145, 62);
    c.quadraticCurveTo(155, 53, 165, 61);
    c.stroke();
    shape(c, '#c22c4a', [[160, 96], [168, 91, 176, 95], [170, 102, 160, 96]]);
    blob(c, 115, 92, 4, 6, 0, '#ffd34a');
    for (const [x, y, r, tone] of [[104, 22, 17, '#ff5e8a'], [128, 12, 14, '#ffd34a'], [84, 40, 14, '#fff6ea'], [148, 14, 11, '#ff8a4c'], [76, 62, 10, '#ff5e8a']]) flower(c, x, y, r, tone, '#8a2c5c');
    leaf(c, 70, 34, 24, 3.6, '#2fa06c');
    leaf(c, 116, 6, 22, -0.4, '#2fa06c');
    // a branch in flower for the hummingbird
    c.strokeStyle = '#1d5c4c';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(230, H);
    c.quadraticCurveTo(262, 120, 330, 108);
    c.stroke();
    for (let i = 0; i < 8; i++) leaf(c, 236 + i * 12, 172 - i * 9, 22, (i % 2 ? 0.7 : -1.7), i % 2 ? '#2fa06c' : '#8ccf4c');
    flower(c, 332, 104, 18, '#ff5e8a');
    flower(c, 274, 134, 13, '#ff8a4c');
    hummingbird(c, 258, 74, 1.05);
    // a stepped border along the foot
    c.fillStyle = '#fff2dc';
    for (let x = 0; x < W; x += 32) {
      c.fillRect(x, H - 12, 16, 12);
      c.fillRect(x + 4, H - 19, 8, 8);
    }
  });

function fish(c, x, y, s, tone, stripe, flip) {
  c.save();
  c.translate(x, y);
  c.scale(s * flip, s);
  shape(c, tone, [[-15, 0], [-30, -11], [-26, 0], [-30, 11]]);
  shape(c, tone, [[-18, 0], [0, -14, 20, 0], [0, 14, -18, 0]]);
  shape(c, stripe, [[-4, -7], [2, 0, -4, 7], [2, 7], [8, 0, 2, -7]]);
  shape(c, stripe, [[-4, -8], [0, -16, 8, -14], [6, -9, 6, -6]]);
  blob(c, 13, -2, 2, 2, 0, '#14101c');
  c.restore();
}

export const waves = (P, region) =>
  frame(P, region, 448, 128, 901, (c, W, H, rand) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2458a8');
    g.addColorStop(1, '#152c66');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    // curling waves, one behind another
    for (const [y, tone, light, size, shift] of [[40, '#2f8fc8', '#bfe8ee', 46, 0], [74, '#1fa89c', '#fff2dc', 56, 26], [108, '#2a62b4', '#7fd6d0', 50, 8]]) {
      for (let x = -size + shift; x < W + size; x += size) {
        shape(c, tone, [[x, H], [x, y], [x + size * 0.3, y - size * 0.62, x + size * 0.72, y - size * 0.34], [x + size * 0.86, y - size * 0.1, x + size * 0.6, y - size * 0.06], [x + size * 0.7, y + 4, x + size, y], [x + size, H]]);
        c.strokeStyle = light;
        c.lineWidth = 3.4;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + size * 0.3, y - size * 0.62, x + size * 0.72, y - size * 0.34);
        c.quadraticCurveTo(x + size * 0.86, y - size * 0.1, x + size * 0.6, y - size * 0.06);
        c.stroke();
        for (let k = 0; k < 3; k++) blob(c, x + size * (0.74 + k * 0.08), y - size * (0.42 - k * 0.1), 2.2, 2.2, 0, light);
      }
    }
    for (let i = 0; i < 8; i++) fish(c, 52 + i * 50, 30 + ((i * 37) % 66), 0.9 + rand() * 0.35, ['#ff6a3c', '#ffd34a', '#ff8fb0'][i % 3], ['#fff2dc', '#e4502f', '#7d3a92'][i % 3], i % 3 ? 1 : -1);
    chakana(c, 26, H / 2, 13, '#f4b02c', '#e4502f');
    chakana(c, W - 26, H / 2, 13, '#f4b02c', '#e4502f');
    c.fillStyle = '#f4b02c';
    for (let x = 0; x < W; x += 16) shape(c, x % 32 ? '#e4502f' : '#f4b02c', [[x, H], [x + 8, H - 9], [x + 16, H]]);
  });

export const birds = (P, region) =>
  frame(P, region, 448, 128, 902, (c, W, H, rand) => {
    c.fillStyle = '#f2a03a';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) blob(c, i * 56, i % 2 ? 0 : H, 52, 44, 0, ['#e4502f', '#d8407a', '#f6c444'][i % 3]);
    for (let i = 0; i < 46; i++) leaf(c, rand() * W, rand() * H, 24 + rand() * 26, rand() * 6.3, ['#146c5c', '#2fa06c', '#0f4f5c', '#6cbf4c'][i % 4]);
    for (let i = 0; i < 13; i++) flower(c, 18 + i * 34 + rand() * 8, 24 + rand() * 80, 11 + rand() * 9, ['#ff5e8a', '#fff2dc', '#8a4cc0', '#ffd34a'][i % 4], i % 2 ? '#e4502f' : '#ffb728', 5 + (i % 3));
    hummingbird(c, 92, 66, 0.95);
    hummingbird(c, 236, 76, 1.05, -1);
    hummingbird(c, 366, 62, 0.95);
  });
