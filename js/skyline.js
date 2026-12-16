// City backdrops. Each city paints its landmarks once into an offscreen
// canvas; clouds and a few moving details are drawn live on top.

import { mulberry32 } from './world.js';

export const SKY_W = 780;
export const SKY_H = 250;
const G = SKY_H; // ground line

// ---------- drawing helpers ----------

const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const P = (c, pts, col) => {
  c.fillStyle = col;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
};
const C = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
const E = (c, x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
const LN = (c, x1, y1, x2, y2, col, w = 1) => {
  c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
};

function layer(fn) {
  const cv = document.createElement('canvas');
  cv.width = SKY_W * 2;
  cv.height = SKY_H * 2;
  const c = cv.getContext('2d');
  c.scale(2, 2);
  fn(c);
  return cv;
}

function stamp(c, fn) {
  c.drawImage(layer(fn), 0, 0, SKY_W, SKY_H);
}

// Smooth ridge through points, filled down to the ground.
function ridge(c, pts, col, base = G) {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(pts[0][0], base);
  c.lineTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = pts[i - 1];
    const [x, y] = pts[i];
    c.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
  }
  const last = pts[pts.length - 1];
  c.lineTo(last[0], last[1]);
  c.lineTo(last[0], base);
  c.closePath();
  c.fill();
}

function windows(c, x, y, w, h, cols, rows, col, ww = 0.5, wh = 0.55) {
  const cw = w / cols;
  const ch = h / rows;
  c.fillStyle = col;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      c.fillRect(x + i * cw + (cw * (1 - ww)) / 2, y + j * ch + (ch * (1 - wh)) / 2, cw * ww, ch * wh);
    }
  }
}

function tree(c, x, base, s = 1, col = '#4f8a4a', trunk = '#6b4a32') {
  R(c, x - 1.5 * s, base - 14 * s, 3 * s, 14 * s, trunk);
  C(c, x, base - 20 * s, 9 * s, col);
  C(c, x - 6 * s, base - 15 * s, 6 * s, col);
  C(c, x + 6 * s, base - 15 * s, 6 * s, col);
}

function palm(c, x, base, h = 34, lean = 4) {
  c.strokeStyle = '#8a6a48';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x, base);
  c.quadraticCurveTo(x + lean, base - h / 2, x + lean * 0.6, base - h);
  c.stroke();
  const tx = x + lean * 0.6;
  const ty = base - h;
  c.strokeStyle = '#3f8a4a';
  c.lineWidth = 3;
  c.lineCap = 'round';
  for (const [dx, dy] of [[-15, 3], [-11, -7], [0, -11], [11, -7], [15, 3], [-7, 8], [7, 8]]) {
    c.beginPath();
    c.moveTo(tx, ty);
    c.quadraticCurveTo(tx + dx * 0.6, ty + dy - 4, tx + dx, ty + dy);
    c.stroke();
  }
  c.lineCap = 'butt';
}

// Roman stone pine: tall bare trunk, flat umbrella crown.
function pine(c, x, base, h = 60, s = 1) {
  LN(c, x, base, x + 1, base - h, '#6a4a34', 3 * s);
  LN(c, x + 1, base - h + 8, x - 7 * s, base - h - 1, '#6a4a34', 2 * s);
  LN(c, x + 1, base - h + 8, x + 8 * s, base - h - 1, '#6a4a34', 2 * s);
  E(c, x, base - h - 5, 20 * s, 8 * s, '#3f6b3f');
  E(c, x - 8 * s, base - h - 8, 11 * s, 6 * s, '#4a7a48');
  E(c, x + 9 * s, base - h - 8, 11 * s, 6 * s, '#4a7a48');
}

function flagpole(c, x, base, h, draw) {
  LN(c, x, base, x, base - h, '#e8e8e8', 1.5);
  c.save();
  c.translate(x + 1, base - h);
  draw(c);
  c.restore();
}

function lamp(c, x, base, h = 22) {
  LN(c, x, base, x, base - h, '#39424d', 1.5);
  C(c, x, base - h, 2.5, '#ffe9a8');
}

// A row of plain city buildings used as filler behind the landmarks.
function blocks(c, seed, x0, x1, hMin, hMax, palette, opts = {}) {
  const rng = mulberry32(seed);
  const winCol = opts.win || 'rgba(40,50,70,0.35)';
  let x = x0;
  while (x < x1) {
    const w = (opts.wMin || 26) + rng() * ((opts.wMax || 46) - (opts.wMin || 26));
    const h = hMin + rng() * (hMax - hMin);
    const col = palette[(rng() * palette.length) | 0];
    const base = opts.base || G;
    R(c, x, base - h, w + 1, h, col);
    if (opts.roof) R(c, x - 1, base - h - 4, w + 3, 5, opts.roof);
    const cols = Math.max(2, Math.round(w / 9));
    const rows = Math.max(2, Math.round(h / 12));
    windows(c, x + 2, base - h + 4, w - 4, h - 8, cols, rows, winCol);
    x += w;
  }
}

// ---------- city scenes ----------

const SCENES = {
  copenhagen: {
    sky: ['#7dbbe8', '#e3f1f7'],
    cloud: 'rgba(255,255,255,0.9)',
    sun: [690, 50, 20, '#fff6cf'],
    paint(c) {
      // harbour water
      R(c, 0, 214, SKY_W, 36, '#4b8cb4');
      c.fillStyle = 'rgba(255,255,255,0.28)';
      const rng = mulberry32(7);
      for (let i = 0; i < 40; i++) c.fillRect(rng() * 780, 218 + rng() * 30, 8 + rng() * 14, 1.5);
      // far shore
      ridge(c, [[0, 208], [120, 204], [300, 210], [520, 206], [780, 210]], '#7fa58f', 216);
      // wind turbine masts (blades are animated)
      for (const x of [668, 708, 750]) LN(c, x, 214, x, 152, '#f4f6f7', 2.5);
      // Church of Our Saviour spire
      R(c, 585, 96, 26, 126, '#8b5a3c');
      windows(c, 588, 104, 20, 100, 2, 6, '#5a3826', 0.4, 0.5);
      R(c, 582, 92, 32, 6, '#3d4a44');
      P(c, [[584, 92], [612, 92], [598, 26]], '#2e3a36');
      c.strokeStyle = '#e2b84a';
      c.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const y = 88 - i * 10;
        const hw = 13 - i * 2;
        c.beginPath();
        c.moveTo(598 - hw, y);
        c.lineTo(598 + hw, y - 6);
        c.stroke();
      }
      C(c, 598, 24, 3.5, '#e8c14e');
      // Nyhavn townhouses
      const cols = ['#e2703a', '#f2c14e', '#5b8fc7', '#c94f4f', '#f0e2c0', '#7fb07a', '#e89a4d', '#d86a6a', '#6aa5c9', '#efd27a', '#b85a4a'];
      const hrng = mulberry32(11);
      let x = 168;
      let i = 0;
      while (x < 572) {
        const w = 32 + hrng() * 12;
        const h = 78 + hrng() * 38;
        const col = cols[i % cols.length];
        const top = 222 - h;
        R(c, x, top, w, h, col);
        const roofCol = i % 3 === 0 ? '#5a4a48' : '#b5533c';
        if (i % 2 === 0) {
          P(c, [[x - 1, top], [x + w + 1, top], [x + w / 2, top - 16]], col);
          P(c, [[x - 1, top], [x + w / 2, top - 16], [x + w / 2, top - 19], [x - 3, top]], roofCol);
          P(c, [[x + w + 1, top], [x + w / 2, top - 16], [x + w / 2, top - 19], [x + w + 3, top]], roofCol);
          R(c, x + w / 2 - 2.5, top - 9, 5, 6, '#fdfdfd');
        } else {
          R(c, x - 1, top - 12, w + 2, 13, roofCol);
          R(c, x + w / 2 - 4, top - 9, 8, 8, col);
          R(c, x + w / 2 - 2.5, top - 7, 5, 5, '#fdfdfd');
        }
        const rows = Math.max(3, Math.floor((h - 26) / 16));
        windows(c, x + 3, top + 6, w - 6, rows * 16, 3, rows, '#fdfdfd', 0.62, 0.62);
        windows(c, x + 3, top + 6, w - 6, rows * 16, 3, rows, '#3d4f66', 0.38, 0.42);
        R(c, x, 204, w, 18, 'rgba(40,30,30,0.28)');
        R(c, x + 3, 200, w - 6, 5, i % 2 ? '#c8102e' : '#f4f4f4');
        x += w;
        i++;
      }
      // quay
      R(c, 150, 222, 444, 8, '#b9b1a3');
      R(c, 150, 229, 444, 3, '#8f887b');
      // moored boats
      for (const [bx, mh] of [[230, 62], [345, 74], [470, 58]]) {
        P(c, [[bx - 26, 230], [bx + 28, 230], [bx + 20, 242], [bx - 20, 242]], '#4a3328');
        R(c, bx - 26, 229, 54, 3, '#c9a36a');
        LN(c, bx, 230, bx, 230 - mh, '#5a4030', 2);
        LN(c, bx, 230 - mh + 6, bx - 22, 228, 'rgba(60,40,30,0.5)', 1);
        LN(c, bx, 230 - mh + 6, bx + 24, 228, 'rgba(60,40,30,0.5)', 1);
        R(c, bx + 1, 230 - mh, 14, 9, '#c8102e');
        R(c, bx + 5, 230 - mh, 2.5, 9, '#fff');
        R(c, bx + 1, 230 - mh + 3.3, 14, 2.5, '#fff');
      }
      // The Little Mermaid on her rock
      E(c, 78, 238, 34, 12, '#7d8791');
      E(c, 66, 240, 20, 9, '#69737d');
      E(c, 92, 236, 18, 8, '#8d97a1');
      const br = '#4f6d5c';
      c.strokeStyle = br;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.lineWidth = 7;
      c.beginPath(); // folded legs and tail
      c.moveTo(72, 219);
      c.quadraticCurveTo(92, 214, 100, 224);
      c.quadraticCurveTo(106, 230, 112, 226);
      c.stroke();
      c.lineWidth = 8;
      c.beginPath(); // torso
      c.moveTo(72, 219);
      c.lineTo(76, 197);
      c.stroke();
      c.lineWidth = 3.5;
      c.beginPath(); // arm resting on the rock
      c.moveTo(76, 199);
      c.lineTo(64, 211);
      c.lineTo(62, 224);
      c.stroke();
      c.beginPath();
      c.moveTo(77, 200);
      c.lineTo(86, 212);
      c.stroke();
      C(c, 78, 189, 6, br);
      C(c, 75, 187, 4.5, '#456050');
      c.lineCap = 'butt';
      // gulls
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1.5;
      for (const [gx, gy] of [[130, 120], [152, 108], [520, 60]]) {
        c.beginPath();
        c.moveTo(gx - 6, gy);
        c.quadraticCurveTo(gx - 3, gy - 4, gx, gy);
        c.quadraticCurveTo(gx + 3, gy - 4, gx + 6, gy);
        c.stroke();
      }
    },
    live(c, t) {
      for (const [x, ph] of [[668, 0], [708, 1.1], [750, 2.3]]) {
        c.strokeStyle = '#f4f6f7';
        c.lineWidth = 2.5;
        c.lineCap = 'round';
        for (let k = 0; k < 3; k++) {
          const a = t * 1.1 + ph + (k * Math.PI * 2) / 3;
          c.beginPath();
          c.moveTo(x, 152);
          c.lineTo(x + Math.cos(a) * 22, 152 + Math.sin(a) * 22);
          c.stroke();
        }
        c.lineCap = 'butt';
        C(c, x, 152, 2.5, '#dfe5e8');
      }
    },
  },

  paris: {
    sky: ['#86b4e0', '#f8cfae'],
    cloud: 'rgba(255,240,230,0.85)',
    sun: [560, 150, 26, '#ffe6b0'],
    paint(c) {
      // Montmartre and Sacre-Coeur
      ridge(c, [[0, 190], [60, 160], [125, 138], [200, 158], [300, 200]], '#93a58a');
      const w = '#f6f1e6';
      const sh = '#d9d0bd';
      R(c, 92, 118, 66, 24, w);
      R(c, 92, 136, 66, 6, sh);
      for (const [dx, r, hh] of [[125, 15, 44], [101, 8, 22], [149, 8, 22]]) {
        c.fillStyle = w;
        c.beginPath();
        c.ellipse(dx, 118, r, hh, 0, Math.PI, 0);
        c.fill();
        c.fillStyle = sh;
        c.beginPath();
        c.ellipse(dx + r * 0.35, 118, r * 0.55, hh * 0.92, 0, Math.PI * 1.5, 0);
        c.fill();
        LN(c, dx, 118 - hh, dx, 118 - hh - 7, w, 2);
      }
      R(c, 166, 92, 12, 50, w);
      P(c, [[165, 92], [179, 92], [172, 78]], sh);
      windows(c, 96, 124, 58, 12, 5, 1, '#8f8778', 0.35, 0.8);
      // Haussmann boulevard
      const rng = mulberry32(21);
      let x = -10;
      while (x < 790) {
        const bw = 44 + rng() * 26;
        const h = 52 + rng() * 16;
        const top = G - h;
        R(c, x, top, bw, h, rng() > 0.5 ? '#eadfc9' : '#e2d6be');
        P(c, [[x, top], [x + 3, top - 13], [x + bw - 3, top - 13], [x + bw, top]], '#75808f');
        for (let k = 0; k < 3; k++) R(c, x + 8 + k * (bw - 16) / 2.4, top - 10, 5, 6, '#c9d2dc');
        R(c, x + bw * 0.3, top - 19, 5, 7, '#b5694a');
        R(c, x + bw * 0.7, top - 17, 4, 5, '#b5694a');
        windows(c, x + 3, top + 4, bw - 6, h - 12, Math.round(bw / 10), 4, '#5d6b7d', 0.45, 0.62);
        R(c, x, top + 14, bw, 1.5, '#3a3f47');
        R(c, x, top + 38, bw, 1.5, '#3a3f47');
        x += bw + 1;
      }
      // Arc de Triomphe
      stamp(c, (d) => {
        const ax = 572;
        const st = '#e6d8bb';
        R(d, ax, 150, 100, 100, st);
        R(d, ax - 4, 146, 108, 7, '#f1e6cd');
        R(d, ax - 2, 170, 104, 4, '#cdbd9c');
        R(d, ax + 6, 153, 88, 14, '#d8c9a8');
        for (let k = 0; k < 9; k++) R(d, ax + 10 + k * 9.5, 156, 5, 8, '#bfae8b');
        R(d, ax + 8, 196, 16, 30, '#cdbd9c');
        R(d, ax + 76, 196, 16, 30, '#cdbd9c');
        d.globalCompositeOperation = 'destination-out';
        d.beginPath();
        d.arc(ax + 50, 204, 19, Math.PI, 0);
        d.rect(ax + 31, 204, 38, 50);
        d.fill();
        d.globalCompositeOperation = 'source-over';
        d.strokeStyle = '#bfae8b';
        d.lineWidth = 3;
        d.beginPath();
        d.arc(ax + 50, 204, 21, Math.PI, 0);
        d.stroke();
      });
      // Eiffel Tower
      stamp(c, (d) => {
        const cx = 372;
        const top = 28;
        const hw = (y) => 3 + 58 * Math.pow((y - top) / (G - top), 2.3);
        d.fillStyle = '#6a5340';
        d.beginPath();
        d.moveTo(cx - hw(top), top);
        for (let y = top; y <= G; y += 3) d.lineTo(cx - hw(y), y);
        d.lineTo(cx + hw(G), G);
        for (let y = G; y >= top; y -= 3) d.lineTo(cx + hw(y), y);
        d.closePath();
        d.fill();
        // lattice
        d.save();
        d.clip();
        d.strokeStyle = 'rgba(255,225,190,0.28)';
        d.lineWidth = 1;
        for (let k = -40; k < 60; k++) {
          d.beginPath();
          d.moveTo(cx - 90 + k * 7, top);
          d.lineTo(cx - 90 + k * 7 + 230, G);
          d.moveTo(cx + 90 - k * 7, top);
          d.lineTo(cx + 90 - k * 7 - 230, G);
          d.stroke();
        }
        d.restore();
        // open arches between the legs
        d.globalCompositeOperation = 'destination-out';
        d.beginPath();
        d.ellipse(cx, G, 40, 52, 0, Math.PI, 0);
        d.fill();
        d.beginPath();
        d.moveTo(cx - 9, 172);
        d.lineTo(cx + 9, 172);
        d.lineTo(cx + 5, 130);
        d.lineTo(cx - 5, 130);
        d.fill();
        d.globalCompositeOperation = 'source-over';
        // platforms
        R(d, cx - hw(180) - 5, 176, hw(180) * 2 + 10, 7, '#56422f');
        R(d, cx - hw(122) - 4, 119, hw(122) * 2 + 8, 6, '#56422f');
        R(d, cx - 6, 58, 12, 5, '#56422f');
        LN(d, cx, top, cx, top - 14, '#56422f', 2);
      });
      // boulevard trees and lamps
      for (const tx of [30, 86, 300, 446, 500, 700, 750]) tree(c, tx, G, 1, '#5d9358');
      for (const lx of [58, 250, 530, 728]) lamp(c, lx, G, 24);
      flagpole(c, 228, 192, 16, (d) => {
        R(d, 0, 0, 5, 9, '#0055a4');
        R(d, 5, 0, 5, 9, '#fff');
        R(d, 10, 0, 5, 9, '#ef4135');
      });
    },
  },

  london: {
    sky: ['#8ea5ba', '#dfe6ea'],
    cloud: 'rgba(245,247,250,0.9)',
    paint(c) {
      // distant City skyline: Shard and Gherkin
      const far = '#9aabbd';
      P(c, [[512, 220], [528, 72], [532, 72], [548, 220]], far);
      c.fillStyle = far;
      c.beginPath();
      c.ellipse(488, 220, 15, 78, 0, Math.PI, 0);
      c.fill();
      blocks(c, 31, 330, 780, 30, 62, ['#a3b2c1', '#98a8b8', '#aebccb'], { win: 'rgba(255,255,255,0.18)', base: 228 });
      // Thames
      R(c, 0, 226, SKY_W, 24, '#667f90');
      c.fillStyle = 'rgba(255,255,255,0.2)';
      const rng = mulberry32(32);
      for (let i = 0; i < 36; i++) c.fillRect(rng() * 780, 230 + rng() * 18, 8 + rng() * 14, 1.5);
      // Palace of Westminster
      const st = '#c9ad74';
      const dk = '#9a8050';
      R(c, 60, 176, 250, 54, st);
      for (let x = 64; x < 308; x += 8) R(c, x, 180, 2, 46, dk);
      R(c, 60, 172, 250, 5, '#d9c08a');
      for (let x = 64; x < 310; x += 20) { R(c, x, 160, 4, 14, st); P(c, [[x - 1, 160], [x + 5, 160], [x + 2, 152]], dk); }
      // Victoria Tower
      R(c, 268, 104, 38, 126, st);
      for (let x = 272; x < 304; x += 7) R(c, x, 110, 2, 110, dk);
      for (const px of [268, 302]) { R(c, px, 88, 4, 18, st); P(c, [[px - 1, 88], [px + 5, 88], [px + 2, 78]], dk); }
      flagpole(c, 287, 104, 24, (d) => {
        R(d, 0, 0, 16, 10, '#012169');
        LN(d, 0, 0, 16, 10, '#fff', 2.4);
        LN(d, 16, 0, 0, 10, '#fff', 2.4);
        LN(d, 0, 0, 16, 10, '#c8102e', 1);
        LN(d, 16, 0, 0, 10, '#c8102e', 1);
        R(d, 6, 0, 4, 10, '#fff');
        R(d, 0, 3.5, 16, 3, '#fff');
        R(d, 7, 0, 2, 10, '#c8102e');
        R(d, 0, 4.2, 16, 1.6, '#c8102e');
      });
      // Elizabeth Tower (Big Ben)
      const bx = 92;
      R(c, bx, 98, 32, 132, st);
      for (let x = bx + 4; x < bx + 30; x += 6) R(c, x, 104, 1.5, 120, dk);
      R(c, bx - 3, 66, 38, 36, '#d6bb80');
      R(c, bx - 4, 100, 40, 4, dk);
      R(c, bx - 4, 64, 40, 4, dk);
      C(c, bx + 16, 84, 13.5, '#2e3338');
      C(c, bx + 16, 84, 12, '#fbf6e3');
      LN(c, bx + 16, 84, bx + 16, 75, '#2e3338', 1.6);
      LN(c, bx + 16, 84, bx + 22, 87, '#2e3338', 2);
      P(c, [[bx - 3, 64], [bx + 35, 64], [bx + 27, 46], [bx + 5, 46]], '#4c5863');
      R(c, bx + 6, 38, 20, 9, '#d6bb80');
      windows(c, bx + 7, 39, 18, 7, 4, 1, '#4c5863', 0.4, 0.9);
      P(c, [[bx + 4, 38], [bx + 28, 38], [bx + 16, 8]], '#4c5863');
      LN(c, bx + 16, 10, bx + 16, 2, '#e2b84a', 1.5);
      // Tower Bridge
      const tb = '#c2b291';
      const tbd = '#96876a';
      const blue = '#6fb1d8';
      for (const tx of [612, 716]) {
        R(c, tx - 26, 222, 52, 12, '#8a8172');
        R(c, tx - 19, 108, 38, 118, tb);
        R(c, tx - 19, 150, 38, 4, tbd);
        R(c, tx - 19, 190, 38, 4, tbd);
        windows(c, tx - 13, 116, 26, 30, 2, 2, '#5d5446', 0.4, 0.7);
        windows(c, tx - 13, 158, 26, 28, 2, 2, '#5d5446', 0.4, 0.7);
        P(c, [[tx - 19, 108], [tx + 19, 108], [tx + 9, 82], [tx - 9, 82]], '#5a6672');
        P(c, [[tx - 5, 82], [tx + 5, 82], [tx, 62]], '#5a6672');
        for (const px of [tx - 20, tx + 16]) { R(c, px, 96, 4, 14, tb); P(c, [[px - 1, 96], [px + 5, 96], [px + 2, 84]], '#5a6672'); }
        c.fillStyle = '#5d5446';
        c.beginPath();
        c.arc(tx, 222, 10, Math.PI, 0);
        c.rect(tx - 10, 206, 20, 16);
        c.fill();
      }
      R(c, 631, 128, 66, 4, blue);
      R(c, 631, 138, 66, 4, blue);
      for (let x = 634; x < 696; x += 6) LN(c, x, 131, x + 3, 139, '#e8f2f8', 1);
      R(c, 548, 206, 232, 6, '#8fa0ad');
      R(c, 548, 204, 232, 2.5, blue);
      c.strokeStyle = blue;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(594, 128);
      c.quadraticCurveTo(574, 196, 548, 204);
      c.moveTo(734, 128);
      c.quadraticCurveTo(754, 196, 780, 204);
      c.stroke();
      c.lineWidth = 1;
      for (let k = 1; k < 6; k++) {
        const u = k / 6;
        const xl = 594 - 46 * u;
        const yl = 128 + (204 - 128) * (1 - (1 - u) * (1 - u));
        LN(c, xl, yl, xl, 204, blue, 1);
        LN(c, 1328 - xl, yl, 1328 - xl, 204, blue, 1);
      }
      // London Eye frame (the wheel itself turns)
      LN(c, 440, 136, 412, 232, '#e9eef2', 3.5);
      LN(c, 440, 136, 468, 232, '#e9eef2', 3.5);
      // embankment, phone box, lamps
      R(c, 0, 240, SKY_W, 10, '#8b8f93');
      R(c, 0, 238, SKY_W, 3, '#b3b7ba');
      R(c, 356, 216, 13, 24, '#d7261e');
      R(c, 355, 213, 15, 4, '#b51e17');
      windows(c, 358, 219, 9, 16, 2, 3, '#f7dada', 0.6, 0.7);
      for (const lx of [40, 200, 520, 590, 760]) lamp(c, lx, 240, 20);
    },
    live(c, t) {
      const cx = 440;
      const cy = 136;
      const r = 76;
      c.strokeStyle = '#f1f5f8';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.stroke();
      c.lineWidth = 1;
      c.beginPath();
      c.arc(cx, cy, r - 5, 0, Math.PI * 2);
      c.stroke();
      const a0 = t * 0.12;
      c.strokeStyle = 'rgba(241,245,248,0.7)';
      for (let k = 0; k < 16; k++) {
        const a = a0 + (k * Math.PI) / 8;
        c.beginPath();
        c.moveTo(cx, cy);
        c.lineTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
        c.stroke();
      }
      for (let k = 0; k < 20; k++) {
        const a = a0 + (k * Math.PI) / 10;
        E(c, cx + Math.cos(a) * (r + 5), cy + Math.sin(a) * (r + 5), 4.5, 3.2, '#d9eaf5');
      }
      C(c, cx, cy, 5, '#f1f5f8');
    },
  },

  barcelona: {
    sky: ['#4eaee6', '#d4ecf6'],
    cloud: 'rgba(255,255,255,0.85)',
    sun: [690, 48, 22, '#fff3b8'],
    paint(c) {
      // Collserola ridge with Tibidabo
      ridge(c, [[0, 150], [120, 128], [250, 112], [380, 132], [520, 120], [660, 140], [780, 128]], '#86a691');
      LN(c, 520, 120, 520, 74, '#e6ecef', 2);
      R(c, 517, 92, 6, 10, '#e6ecef');
      R(c, 244, 100, 12, 14, '#d9cfc0');
      P(c, [[244, 100], [256, 100], [250, 86]], '#d9cfc0');
      ridge(c, [[0, 186], [200, 170], [420, 178], [640, 166], [780, 176]], '#9bb69d');
      // sea and beach
      R(c, 0, 212, 215, 38, '#2f8fc9');
      c.fillStyle = 'rgba(255,255,255,0.35)';
      const rng = mulberry32(41);
      for (let i = 0; i < 18; i++) c.fillRect(rng() * 200, 216 + rng() * 18, 8 + rng() * 14, 1.5);
      P(c, [[0, 240], [150, 236], [230, 250], [0, 250]], '#ecd9a5');
      // Eixample blocks
      blocks(c, 42, 150, 790, 30, 56, ['#e8d5b0', '#e2c9a0', '#efdcc0', '#d9b98f'], { roof: '#c06b4a', win: 'rgba(90,60,40,0.4)' });
      // W Hotel sail
      c.fillStyle = '#9fcbe0';
      c.beginPath();
      c.moveTo(52, G);
      c.lineTo(52, 108);
      c.quadraticCurveTo(108, 150, 104, G);
      c.closePath();
      c.fill();
      c.save();
      c.clip();
      for (let y = 114; y < G; y += 7) LN(c, 40, y, 120, y, 'rgba(255,255,255,0.55)', 1);
      R(c, 52, 108, 8, 150, 'rgba(255,255,255,0.35)');
      c.restore();
      // Torre Glories
      const gx = 654;
      const gr = c.createLinearGradient(0, 96, 0, G);
      gr.addColorStop(0, '#3a6fd0');
      gr.addColorStop(0.55, '#7a4fb8');
      gr.addColorStop(1, '#d6413f');
      c.fillStyle = gr;
      c.beginPath();
      c.moveTo(gx - 24, G);
      c.lineTo(gx - 24, 140);
      c.bezierCurveTo(gx - 24, 104, gx - 12, 94, gx, 94);
      c.bezierCurveTo(gx + 12, 94, gx + 24, 104, gx + 24, 140);
      c.lineTo(gx + 24, G);
      c.closePath();
      c.fill();
      c.save();
      c.clip();
      for (let y = 100; y < G; y += 6) LN(c, gx - 30, y, gx + 30, y, 'rgba(255,255,255,0.2)', 1);
      for (let x = gx - 24; x < gx + 26; x += 6) LN(c, x, 90, x, G, 'rgba(255,255,255,0.14)', 1);
      R(c, gx - 24, 90, 9, 170, 'rgba(255,255,255,0.16)');
      c.restore();
      // Sagrada Familia
      const sx = 392;
      const stone = '#bfa070';
      const stoneD = '#96784c';
      const stoneL = '#d6bd92';
      const spire = (x, h, w, col, tip) => {
        const base = 214;
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(x - w / 2, base);
        c.bezierCurveTo(x - w / 2, base - h * 0.6, x - w * 0.22, base - h * 0.9, x, base - h);
        c.bezierCurveTo(x + w * 0.22, base - h * 0.9, x + w / 2, base - h * 0.6, x + w / 2, base);
        c.closePath();
        c.fill();
        c.fillStyle = 'rgba(70,50,25,0.45)';
        for (let y = base - 8; y > base - h * 0.84; y -= 7) {
          const k = 1 - Math.pow((base - y) / h, 2.2);
          c.fillRect(x - (w * k) / 4 - 1, y, 2, 4);
          if (k > 0.5) c.fillRect(x + (w * k) / 4 - 1, y, 2, 4);
        }
        C(c, x, base - h - 1, 3.5, tip);
        C(c, x, base - h - 6, 2, '#fff7d6');
      };
      // tall central towers, drawn first so they sit behind
      spire(sx, 188, 34, stoneL, '#f2c14e');
      LN(c, sx, 8, sx, 26, '#fff7d6', 2.5);
      LN(c, sx - 6, 14, sx + 6, 14, '#fff7d6', 2.5);
      spire(sx - 34, 160, 24, stoneL, '#7fc2e8');
      spire(sx + 34, 160, 24, stoneL, '#e8734a');
      spire(sx - 60, 124, 18, stone, '#d6413f');
      spire(sx - 22, 142, 19, stone, '#f2c14e');
      spire(sx + 22, 142, 19, stone, '#7fc26a');
      spire(sx + 60, 124, 18, stone, '#f2c14e');
      R(c, sx - 78, 196, 156, 54, stone);
      R(c, sx - 78, 196, 156, 5, stoneL);
      for (const [px, pw, ph] of [[sx, 26, 44], [sx - 46, 20, 34], [sx + 46, 20, 34]]) {
        P(c, [[px - pw / 2, G], [px - pw / 2, G - ph * 0.55], [px, G - ph], [px + pw / 2, G - ph * 0.55], [px + pw / 2, G]], stoneD);
        P(c, [[px - pw / 4, G], [px - pw / 4, G - ph * 0.45], [px, G - ph * 0.72], [px + pw / 4, G - ph * 0.45], [px + pw / 4, G]], '#4f3d26');
      }
      C(c, sx, 204, 5, '#6d8fb5');
      // construction crane
      LN(c, 486, G, 486, 86, '#e2a52c', 2.5);
      LN(c, 462, 92, 540, 92, '#e2a52c', 2.5);
      LN(c, 486, 80, 462, 92, '#e2a52c', 1);
      LN(c, 486, 80, 540, 92, '#e2a52c', 1);
      LN(c, 526, 92, 526, 116, '#55504a', 1);
      R(c, 464, 92, 10, 7, '#8a8580');
      // palms
      for (const [px, h] of [[18, 34], [128, 30], [172, 36], [300, 30], [560, 32], [606, 28], [712, 34], [752, 30]]) palm(c, px, G, h, px % 2 ? 4 : -4);
    },
  },

  buenosaires: {
    sky: ['#62afec', '#dbeefa'],
    cloud: 'rgba(255,255,255,0.92)',
    sun: [120, 54, 18, '#ffd84a', true],
    paint(c) {
      blocks(c, 51, -10, 790, 62, 128, ['#d8d3c8', '#c9c6bf', '#e2dccf', '#bfc5cb', '#d2c7b5'], { win: 'rgba(50,60,80,0.32)', wMin: 30, wMax: 54 });
      // Casa Rosada
      const pk = '#e59aa2';
      const pd = '#c97a84';
      const pl = '#f2bcc1';
      R(c, 34, 186, 230, 64, pk);
      R(c, 34, 182, 230, 5, pl);
      for (let x = 38; x < 262; x += 7) R(c, x, 176, 2, 7, pl);
      R(c, 34, 214, 230, 3, pd);
      windows(c, 40, 192, 218, 20, 16, 1, '#fbe9ea', 0.5, 0.9);
      windows(c, 40, 192, 218, 20, 16, 1, '#7a5560', 0.3, 0.7);
      for (let x = 44; x < 256; x += 15) {
        c.fillStyle = pd;
        c.beginPath();
        c.arc(x + 5, 232, 5, Math.PI, 0);
        c.rect(x, 232, 10, 18);
        c.fill();
      }
      R(c, 120, 166, 58, 84, pk);
      R(c, 116, 162, 66, 6, pl);
      c.fillStyle = '#8f5560';
      c.beginPath();
      c.arc(149, 214, 17, Math.PI, 0);
      c.rect(132, 214, 34, 36);
      c.fill();
      c.strokeStyle = pl;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(149, 214, 19, Math.PI, 0);
      c.stroke();
      windows(c, 126, 172, 46, 16, 4, 1, '#fbe9ea', 0.5, 0.9);
      for (const tx of [48, 250]) { R(c, tx - 9, 168, 18, 18, pk); P(c, [[tx - 11, 168], [tx + 11, 168], [tx, 154]], pd); }
      const flag = (d) => {
        R(d, 0, 0, 18, 4, '#74acdf');
        R(d, 0, 4, 18, 4, '#fff');
        R(d, 0, 8, 18, 4, '#74acdf');
        C(d, 9, 6, 1.6, '#f6b40e');
      };
      flagpole(c, 149, 162, 26, flag);
      // Obelisco
      const ox = 392;
      R(c, ox - 46, 240, 92, 10, '#cfc9bb');
      R(c, ox - 34, 233, 68, 8, '#ddd7c9');
      P(c, [[ox - 14, 234], [ox + 14, 234], [ox + 9, 62], [ox - 9, 62]], '#f6f3ea');
      P(c, [[ox + 2, 234], [ox + 14, 234], [ox + 9, 62], [ox + 2, 62]], '#d6d1c2');
      P(c, [[ox - 9, 62], [ox + 9, 62], [ox, 38]], '#f6f3ea');
      P(c, [[ox + 2, 62], [ox + 9, 62], [ox, 38]], '#d6d1c2');
      R(c, ox - 3, 70, 4, 6, '#7c7a72');
      R(c, ox - 4, 222, 8, 12, '#7c7a72');
      flagpole(c, ox - 58, 240, 60, flag);
      // Caminito, La Boca
      const cam = [
        [562, 60, 82, ['#f4c430', '#2f7fc1']],
        [622, 52, 96, ['#d9432f', '#3aa35a']],
        [674, 58, 78, ['#2f7fc1', '#f08a24']],
        [732, 50, 90, ['#3aa35a', '#f4c430']],
      ];
      for (const [x, w, h, cols] of cam) {
        const top = G - h;
        R(c, x, top, w, h / 2, cols[0]);
        R(c, x, top + h / 2, w, h / 2, cols[1]);
        for (let lx = x + 3; lx < x + w; lx += 4) LN(c, lx, top, lx, G, 'rgba(0,0,0,0.12)', 1);
        P(c, [[x - 3, top], [x + w + 3, top], [x + w - 4, top - 9], [x + 4, top - 9]], '#8f9aa3');
        R(c, x + 8, top + 8, 13, 16, cols[1]);
        R(c, x + 10, top + 10, 9, 12, '#2c3e50');
        R(c, x + w - 21, top + 8, 13, 16, cols[1]);
        R(c, x + w - 19, top + 10, 9, 12, '#2c3e50');
        R(c, x + 4, top + h / 2 - 2, w - 8, 3, '#3b2a22');
        for (let bx = x + 5; bx < x + w - 5; bx += 4) LN(c, bx, top + h / 2 - 10, bx, top + h / 2 - 2, '#3b2a22', 1);
        R(c, x + w / 2 - 6, G - 22, 12, 22, cols[0]);
        R(c, x + 7, top + h / 2 + 10, 12, 14, '#fdf6e3');
      }
      // jacarandas in bloom
      for (const [tx, s] of [[294, 1.3], [330, 1], [470, 1.2], [514, 1.4], [30, 1]]) tree(c, tx, G, s, '#9b6bd1', '#5a4336');
      for (const [tx, s] of [[300, 1.3], [476, 1.2], [520, 1.4]]) { C(c, tx - 5 * s, G - 22 * s, 4 * s, '#b58be0'); C(c, tx + 4 * s, G - 17 * s, 3 * s, '#b58be0'); }
      lamp(c, 430, 240, 24);
      lamp(c, 352, 240, 24);
    },
  },

  mexico: {
    sky: ['#6aa2da', '#f6c486'],
    cloud: 'rgba(255,244,230,0.8)',
    sun: [240, 62, 22, '#fff0c0'],
    paint(c) {
      // Iztaccihuatl and Popocatepetl
      ridge(c, [[230, 200], [290, 140], [330, 112], [370, 122], [410, 104], [450, 130], [500, 200]], '#9a9fbf', 200);
      P(c, [[304, 130], [330, 113], [368, 122], [410, 105], [438, 122], [424, 127], [410, 119], [394, 130], [372, 130], [350, 125], [330, 128], [316, 136]], '#f4f4f8');
      P(c, [[452, 200], [536, 70], [552, 70], [640, 200]], '#8f94b6');
      P(c, [[520, 96], [536, 70], [552, 70], [570, 98], [556, 92], [544, 102], [532, 92]], '#f4f4f8');
      ridge(c, [[0, 196], [200, 180], [420, 190], [640, 182], [780, 192]], '#a8a6b8');
      blocks(c, 61, -10, 790, 36, 84, ['#d9c9b0', '#c9b9a8', '#e2d2ba', '#b8b0b0', '#d6bfa0'], { win: 'rgba(60,50,60,0.3)', wMin: 28, wMax: 50 });
      // Palacio de Bellas Artes
      const mb = '#f1ebdd';
      const ms = '#d6cdb8';
      R(c, 36, 190, 236, 60, mb);
      R(c, 36, 186, 236, 5, '#fbf7ee');
      R(c, 36, 216, 236, 3, ms);
      for (let x = 46; x < 266; x += 12) R(c, x, 196, 4, 50, ms);
      const dome = (x, y, rx, ry) => {
        const g = c.createLinearGradient(0, y - ry, 0, y);
        g.addColorStop(0, '#f6cf3a');
        g.addColorStop(0.5, '#ef9b2a');
        g.addColorStop(1, '#d9642a');
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(x, y, rx, ry, 0, Math.PI, 0);
        c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.4)';
        c.lineWidth = 1;
        for (let k = -2; k <= 2; k++) {
          c.beginPath();
          c.ellipse(x, y, Math.abs(k) * rx * 0.36 + 0.01, ry, 0, Math.PI, 0);
          c.stroke();
        }
      };
      R(c, 118, 158, 72, 32, mb);
      R(c, 114, 154, 80, 5, '#fbf7ee');
      dome(154, 154, 34, 40);
      R(c, 150, 104, 8, 12, '#b88a3a');
      P(c, [[145, 104], [163, 104], [154, 96]], '#b88a3a');
      dome(84, 186, 18, 20);
      dome(224, 186, 18, 20);
      c.fillStyle = '#9d927c';
      c.beginPath();
      c.arc(154, 220, 20, Math.PI, 0);
      c.rect(134, 220, 40, 30);
      c.fill();
      R(c, 124, 196, 8, 54, mb);
      R(c, 176, 196, 8, 54, mb);
      // Torre Latinoamericana
      const tx = 664;
      const glass = '#6e90ab';
      const band = '#d4dde4';
      const tower = (x, y, w, h) => {
        R(c, x - w / 2, y, w, h, glass);
        for (let yy = y + 4; yy < y + h; yy += 8) R(c, x - w / 2, yy, w, 2.5, band);
        R(c, x - w / 2, y, 4, h, 'rgba(255,255,255,0.22)');
      };
      tower(tx, 150, 72, 100);
      tower(tx, 82, 52, 68);
      tower(tx, 50, 32, 32);
      R(c, tx - 8, 38, 16, 12, '#8fa6b8');
      LN(c, tx, 38, tx, 6, '#c8d2da', 2.5);
      C(c, tx, 6, 2, '#e8463a');
      // Angel de la Independencia
      const ax = 404;
      R(c, ax - 34, 238, 68, 12, '#c9bea6');
      R(c, ax - 24, 226, 48, 13, '#d9cdb3');
      R(c, ax - 14, 212, 28, 15, '#e2d6bc');
      R(c, ax - 6, 100, 12, 114, '#e6dbc2');
      R(c, ax + 1, 100, 5, 114, '#cfc2a4');
      R(c, ax - 10, 94, 20, 8, '#d9cdb3');
      const gold = '#e9b722';
      c.fillStyle = gold;
      c.beginPath(); // wings
      c.moveTo(ax - 2, 76);
      c.quadraticCurveTo(ax - 26, 58, ax - 24, 86);
      c.quadraticCurveTo(ax - 12, 80, ax - 2, 86);
      c.moveTo(ax + 2, 76);
      c.quadraticCurveTo(ax + 26, 58, ax + 24, 86);
      c.quadraticCurveTo(ax + 12, 80, ax + 2, 86);
      c.fill();
      P(c, [[ax - 5, 94], [ax + 5, 94], [ax + 3, 72], [ax - 3, 72]], gold);
      C(c, ax, 68, 4, gold);
      LN(c, ax + 2, 74, ax + 12, 58, gold, 2.5);
      c.strokeStyle = gold;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(ax + 13, 54, 4, 0, Math.PI * 2);
      c.stroke();
      // tree-lined Reforma and papel picado
      for (const t of [300, 336, 470, 506, 548, 590, 740]) tree(c, t, G, 1.1, '#4f8f4c');
      const cols = ['#e6398b', '#f6c81f', '#2fa7d8', '#3fae5a', '#f07f2a', '#8a5bd1'];
      c.strokeStyle = 'rgba(60,40,40,0.6)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(0, 214);
      c.quadraticCurveTo(195, 236, 390, 216);
      c.quadraticCurveTo(585, 236, 780, 214);
      c.stroke();
      for (let i = 0; i < 39; i++) {
        const x = 6 + i * 20;
        const u = (x % 390) / 390;
        const y = 214 + Math.sin(u * Math.PI) * 11 + (x >= 390 ? 1 : 0);
        R(c, x, y, 13, 10, cols[i % cols.length]);
        R(c, x + 3, y + 3, 2, 2, 'rgba(255,255,255,0.7)');
        R(c, x + 8, y + 5, 2, 2, 'rgba(255,255,255,0.7)');
      }
    },
    live(c, t) {
      // Popocatepetl's plume
      for (let k = 0; k < 5; k++) {
        const u = (t * 0.08 + k / 5) % 1;
        C(c, 546 + u * 46, 66 - u * 34, 5 + u * 13, `rgba(240,236,236,${0.5 * (1 - u)})`);
      }
    },
  },

  rome: {
    sky: ['#7fa2d6', '#fddba6'],
    cloud: 'rgba(255,236,214,0.85)',
    sun: [520, 150, 30, '#ffe9b8'],
    paint(c) {
      ridge(c, [[0, 184], [180, 170], [400, 180], [600, 166], [780, 178]], '#b9a98e');
      blocks(c, 71, -10, 790, 30, 58, ['#e6b98a', '#edc9a0', '#d99f78', '#f0d5a8', '#d8a878'], { roof: '#b5603f', win: 'rgba(90,50,30,0.38)' });
      // St Peter's
      const px = 630;
      const tv = '#e6d6b4';
      const tvd = '#bda97f';
      R(c, px - 84, 204, 168, 46, tv);
      R(c, px - 84, 200, 168, 5, '#f1e5c8');
      for (let x = px - 78; x < px + 80; x += 13) R(c, x, 208, 4, 42, tvd);
      P(c, [[px - 26, 200], [px + 26, 200], [px, 188]], '#f1e5c8');
      for (let x = px - 80; x < px + 82; x += 16) R(c, x, 194, 3, 7, tvd);
      R(c, px - 36, 166, 72, 36, tv);
      for (let x = px - 33; x < px + 34; x += 9) R(c, x, 170, 4, 30, tvd);
      R(c, px - 39, 163, 78, 5, '#f1e5c8');
      c.fillStyle = '#9db0bf';
      c.beginPath();
      c.ellipse(px, 164, 36, 50, 0, Math.PI, 0);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.4)';
      c.lineWidth = 1.2;
      for (let k = -3; k <= 3; k++) {
        c.beginPath();
        c.ellipse(px, 164, Math.abs(k) * 11 + 0.01, 50, 0, Math.PI, 0);
        c.stroke();
      }
      R(c, px - 6, 102, 12, 14, tv);
      c.fillStyle = '#9db0bf';
      c.beginPath();
      c.arc(px, 102, 6, Math.PI, 0);
      c.fill();
      C(c, px, 94, 2.5, '#e2b84a');
      LN(c, px, 92, px, 82, '#e2b84a', 1.6);
      LN(c, px - 3, 86, px + 3, 86, '#e2b84a', 1.6);
      // Colosseum
      stamp(c, (d) => {
        const cx = 262;
        const a = 150;
        const tr = '#dcc296';
        const trd = '#b3966a';
        const hole = '#6a5034';
        // tall outer wall on the left, broken down to the inner ring on the right
        d.fillStyle = tr;
        d.beginPath();
        d.moveTo(cx - a, G);
        d.lineTo(cx - a, 112);
        d.quadraticCurveTo(cx - 60, 104, cx + 6, 108);
        d.lineTo(cx + 22, 128);
        d.lineTo(cx + 34, 126);
        d.lineTo(cx + 44, 146);
        d.quadraticCurveTo(cx + 110, 148, cx + a, 152);
        d.lineTo(cx + a, G);
        d.closePath();
        d.fill();
        // shade towards the edges for a round feel
        const sh = d.createLinearGradient(cx - a, 0, cx + a, 0);
        sh.addColorStop(0, 'rgba(90,60,30,0.38)');
        sh.addColorStop(0.3, 'rgba(90,60,30,0)');
        sh.addColorStop(0.7, 'rgba(90,60,30,0)');
        sh.addColorStop(1, 'rgba(90,60,30,0.38)');
        d.save();
        d.clip();
        d.fillStyle = sh;
        d.fillRect(cx - a, 100, a * 2, 150);
        for (const y of [146, 180, 214]) R(d, cx - a, y, a * 2, 3, trd);
        // arcades
        const n = 17;
        for (let i = 0; i < n; i++) {
          const th0 = -1.36 + (i / n) * 2.72;
          const th1 = -1.36 + ((i + 1) / n) * 2.72;
          const x0 = cx + Math.sin(th0) * a;
          const x1 = cx + Math.sin(th1) * a;
          const w = (x1 - x0) * 0.56;
          const mx = (x0 + x1) / 2;
          for (const [top, bot] of [[222, 248], [188, 212], [154, 178]]) {
            d.fillStyle = hole;
            d.beginPath();
            d.arc(mx, top + w / 2, w / 2, Math.PI, 0);
            d.rect(mx - w / 2, top + w / 2, w, bot - top - w / 2);
            d.fill();
          }
          if (mx < cx + 4) R(d, mx - w * 0.22, 124, w * 0.44, 9, hole);
          R(d, x0 - 0.8, 150, 1.6, 100, 'rgba(120,90,50,0.5)');
        }
        d.restore();
        R(d, cx - a, 110, a + 6, 3, '#eedab2');
      });
      // stone pines
      pine(c, 60, G, 74, 1.1);
      pine(c, 462, G, 66, 1);
      pine(c, 500, G, 84, 1.2);
      pine(c, 744, G, 70, 1);
      flagpole(c, 96, G, 46, (d) => {
        R(d, 0, 0, 6, 11, '#008c45');
        R(d, 6, 0, 6, 11, '#f4f5f0');
        R(d, 12, 0, 6, 11, '#cd212a');
      });
    },
  },

  tbilisi: {
    sky: ['#74b0e4', '#e6f0f3'],
    cloud: 'rgba(255,255,255,0.9)',
    sun: [640, 46, 18, '#fff3c4'],
    paint(c) {
      // Mtatsminda with the TV tower
      ridge(c, [[0, 110], [70, 84], [170, 104], [260, 150], [330, 200]], '#8ea287');
      LN(c, 62, 86, 62, 14, '#e8ecee', 2.5);
      P(c, [[52, 86], [72, 86], [64, 40], [60, 40]], 'rgba(232,236,238,0.75)');
      for (let y = 22; y < 80; y += 12) R(c, 59, y, 6, 5, '#d8463a');
      // Sololaki ridge
      ridge(c, [[120, 210], [230, 132], [330, 112], [430, 120], [520, 150], [600, 196], [660, 230]], '#7d9565');
      ridge(c, [[160, 220], [270, 160], [380, 146], [480, 166], [560, 214]], '#8ba470', 250);
      // Narikala fortress
      const wl = '#c2a87e';
      const wd = '#9b825c';
      c.strokeStyle = wl;
      c.lineWidth = 11;
      c.beginPath();
      c.moveTo(228, 140);
      c.quadraticCurveTo(290, 112, 344, 112);
      c.quadraticCurveTo(390, 112, 420, 122);
      c.stroke();
      for (const [x, y, w, h] of [[226, 118, 18, 28], [286, 98, 20, 30], [352, 92, 22, 30], [412, 104, 18, 26]]) {
        R(c, x, y, w, h, wl);
        R(c, x + w - 5, y, 5, h, wd);
        for (let k = 0; k < 3; k++) R(c, x + k * (w / 2.6), y - 4, w / 4.5, 5, wl);
        R(c, x + w / 2 - 1.5, y + 9, 3, 7, '#5f4d34');
      }
      R(c, 316, 92, 20, 16, '#d6c09a');
      R(c, 322, 82, 8, 10, '#d6c09a');
      P(c, [[319, 82], [333, 82], [326, 70]], '#9a5a44');
      LN(c, 326, 70, 326, 64, '#e8e0cf', 1.2);
      // Kartlis Deda
      const kx = 482;
      const al = '#d6dde2';
      const ald = '#aab5bd';
      R(c, kx - 5, 150, 10, 12, '#9aa08f');
      P(c, [[kx - 8, 152], [kx + 8, 152], [kx + 5, 116], [kx - 5, 116]], al);
      P(c, [[kx + 1, 152], [kx + 8, 152], [kx + 5, 116], [kx + 1, 116]], ald);
      R(c, kx - 5, 104, 10, 14, al);
      C(c, kx, 99, 4.2, al);
      LN(c, kx - 4, 108, kx - 15, 102, al, 3); // bowl arm
      c.fillStyle = al;
      c.beginPath();
      c.arc(kx - 17, 100, 4.5, 0, Math.PI);
      c.fill();
      LN(c, kx + 4, 108, kx + 11, 120, al, 3); // sword arm
      LN(c, kx + 11, 114, kx + 11, 146, ald, 1.8);
      LN(c, kx + 8, 120, kx + 14, 120, ald, 1.8);
      // cable car line
      LN(c, 660, 222, 452, 128, 'rgba(50,60,70,0.7)', 1);
      LN(c, 452, 128, 452, 146, '#59636c', 2);
      // river
      R(c, 520, 232, 260, 18, '#5f97a8');
      c.fillStyle = 'rgba(255,255,255,0.25)';
      const rng = mulberry32(81);
      for (let i = 0; i < 14; i++) c.fillRect(524 + rng() * 250, 236 + rng() * 12, 8 + rng() * 12, 1.5);
      // Sameba cathedral
      ridge(c, [[640, 220], [700, 176], [760, 170], [780, 176]], '#8fa678');
      const sb = '#e0c690';
      const sbd = '#bfa468';
      const sx = 728;
      R(c, sx - 34, 150, 68, 30, sb);
      P(c, [[sx - 38, 150], [sx + 38, 150], [sx, 132]], sbd);
      R(c, sx - 22, 126, 44, 28, sb);
      P(c, [[sx - 25, 126], [sx + 25, 126], [sx, 112]], sbd);
      R(c, sx - 9, 84, 18, 40, sb);
      windows(c, sx - 8, 90, 16, 26, 3, 1, '#7c683e', 0.35, 0.9);
      P(c, [[sx - 12, 86], [sx + 12, 86], [sx, 60]], '#e2b33a');
      LN(c, sx, 60, sx, 50, '#f2d36a', 1.6);
      LN(c, sx - 3, 54, sx + 3, 54, '#f2d36a', 1.6);
      windows(c, sx - 28, 156, 56, 20, 5, 1, '#7c683e', 0.3, 0.8);
      // old town with carved balconies
      const cols = ['#e2b07a', '#d98f6a', '#efd9a8', '#c97f6a', '#e8c890', '#b9d0c8', '#e6a48a'];
      const hr = mulberry32(82);
      let x = -6;
      let i = 0;
      while (x < 520) {
        const w = 38 + hr() * 20;
        const h = 44 + hr() * 30 + (x > 150 && x < 420 ? 14 : 0);
        const top = G - h;
        R(c, x, top, w, h, cols[i % cols.length]);
        P(c, [[x - 2, top], [x + w + 2, top], [x + w - 4, top - 8], [x + 4, top - 8]], '#b0553c');
        windows(c, x + 3, top + 5, w - 6, 14, 3, 1, '#4d5b6b', 0.45, 0.9);
        const by = top + 24;
        const bc = i % 2 ? '#2f8a8f' : '#3b6fa8';
        R(c, x - 1, by, w + 2, 3, bc);
        R(c, x - 1, by + 12, w + 2, 3, bc);
        for (let bx = x + 1; bx < x + w; bx += 5) LN(c, bx, by, bx, by + 12, bc, 1.2);
        windows(c, x + 3, by + 20, w - 6, 12, 3, 1, '#4d5b6b', 0.45, 0.9);
        x += w;
        i++;
      }
      // Bridge of Peace
      stamp(c, (d) => {
        d.fillStyle = 'rgba(235,248,250,0.82)';
        d.beginPath();
        d.moveTo(534, 236);
        d.bezierCurveTo(570, 190, 660, 184, 716, 236);
        d.bezierCurveTo(660, 214, 580, 216, 534, 236);
        d.closePath();
        d.fill();
        d.save();
        d.clip();
        d.strokeStyle = 'rgba(90,150,170,0.7)';
        d.lineWidth = 1;
        for (let k = 0; k < 30; k++) {
          d.beginPath();
          d.moveTo(520 + k * 9, 240);
          d.lineTo(548 + k * 9, 180);
          d.moveTo(548 + k * 9, 240);
          d.lineTo(520 + k * 9, 180);
          d.stroke();
        }
        d.restore();
        d.strokeStyle = '#f4fbfc';
        d.lineWidth = 2;
        d.beginPath();
        d.moveTo(534, 236);
        d.bezierCurveTo(570, 190, 660, 184, 716, 236);
        d.stroke();
        R(d, 530, 234, 192, 4, '#e8eef0');
      });
      flagpole(c, 362, 92, 20, (d) => {
        R(d, 0, 0, 15, 10, '#fff');
        R(d, 6, 0, 3, 10, '#e8112d');
        R(d, 0, 3.5, 15, 3, '#e8112d');
      });
    },
    live(c, t) {
      for (const ph of [0, 0.5]) {
        const u = (t * 0.035 + ph) % 1;
        const x = 660 + (452 - 660) * u;
        const y = 222 + (128 - 222) * u;
        LN(c, x, y, x, y + 5, '#444', 1);
        c.fillStyle = '#d8392f';
        c.beginPath();
        c.roundRect(x - 6, y + 5, 12, 9, 3);
        c.fill();
        R(c, x - 4, y + 7, 8, 3, '#cfe6f2');
      }
    },
  },

  santiago: {
    sky: ['#58a4e4', '#d3e8f6'],
    cloud: 'rgba(255,255,255,0.85)',
    sun: [86, 44, 20, '#fff3c0'],
    paint(c) {
      // the Andes
      const peaks = [[0, 96], [70, 58], [130, 84], [210, 40], [290, 76], [370, 30], [450, 70], [530, 44], [620, 78], [700, 36], [780, 70]];
      P(c, [[0, G], ...peaks, [780, G]], '#8fa2bd');
      for (let i = 1; i < peaks.length - 1; i += 2) {
        const [x, y] = peaks[i];
        P(c, [[x, y], [x - 34, y + 30], [x - 20, y + 26], [x - 10, y + 36], [x, y + 26], [x + 12, y + 38], [x + 22, y + 28], [x + 36, y + 32]], '#fafcff');
        P(c, [[x, y], [x + 36, y + 32], [x + 60, y + 70], [x + 20, y + 60]], 'rgba(60,80,120,0.16)');
      }
      P(c, [[0, G], [0, 150], [90, 120], [190, 150], [300, 112], [420, 148], [540, 118], [660, 150], [780, 124], [780, G]], '#a596a8');
      P(c, [[0, G], [0, 180], [140, 160], [330, 176], [520, 158], [700, 178], [780, 166], [780, G]], '#b3a7a6');
      // Cerro San Cristobal and the Virgin
      ridge(c, [[-20, 210], [50, 150], [112, 122], [180, 150], [270, 214]], '#6f9a62');
      ridge(c, [[20, 226], [90, 168], [150, 162], [230, 220]], '#7fa870', 250);
      R(c, 106, 108, 12, 16, '#e9e6de');
      P(c, [[107, 108], [117, 108], [115, 86], [109, 86]], '#ffffff');
      C(c, 112, 83, 3.2, '#ffffff');
      LN(c, 109, 92, 104, 98, '#fff', 2);
      LN(c, 115, 92, 120, 98, '#fff', 2);
      LN(c, 146, 142, 146, 112, '#d9dde0', 1.5);
      LN(c, 156, 146, 156, 122, '#d9dde0', 1.5);
      LN(c, 60, 216, 108, 126, 'rgba(240,240,240,0.5)', 1.2);
      // Sanhattan towers
      blocks(c, 91, 250, 790, 40, 92, ['#9bb7cf', '#8aa9c4', '#b3c7d6', '#a8b4bf', '#c9d3da'], { win: 'rgba(255,255,255,0.28)', wMin: 28, wMax: 46 });
      const glassTower = (x, top, w, col) => {
        R(c, x - w / 2, top, w, G - top, col);
        for (let y = top + 4; y < G; y += 6) R(c, x - w / 2, y, w, 1.2, 'rgba(255,255,255,0.3)');
        R(c, x - w / 2, top, w * 0.3, G - top, 'rgba(255,255,255,0.2)');
      };
      glassTower(650, 106, 36, '#6f9cc0');
      c.fillStyle = '#6f9cc0';
      c.beginPath();
      c.ellipse(650, 106, 18, 12, 0, Math.PI, 0);
      c.fill();
      LN(c, 650, 94, 650, 76, '#d9e2e8', 1.5);
      glassTower(700, 140, 30, '#86aac6');
      glassTower(498, 132, 32, '#7fa3c0');
      // Gran Torre Costanera
      const gx = 574;
      const g = c.createLinearGradient(gx - 24, 0, gx + 24, 0);
      g.addColorStop(0, '#a9d2ec');
      g.addColorStop(0.45, '#6fa8d2');
      g.addColorStop(1, '#4f86b4');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(gx - 24, G);
      c.quadraticCurveTo(gx - 22, 130, gx - 15, 46);
      c.lineTo(gx + 15, 46);
      c.quadraticCurveTo(gx + 22, 130, gx + 24, G);
      c.closePath();
      c.fill();
      c.save();
      c.clip();
      for (let y = 50; y < G; y += 5) R(c, gx - 30, y, 60, 1, 'rgba(255,255,255,0.25)');
      c.restore();
      for (let k = -2; k <= 2; k++) LN(c, gx + k * 7, 46, gx + k * 6.4, 28, '#b9d6ea', 1.5);
      LN(c, gx - 13, 28, gx + 13, 28, '#b9d6ea', 1.5);
      LN(c, gx - 14, 37, gx + 14, 37, '#b9d6ea', 1);
      // La Moneda
      const mw = '#f0ece2';
      const md = '#cfc8b8';
      R(c, 268, 208, 196, 42, mw);
      R(c, 268, 204, 196, 5, '#fbf9f3');
      for (let x = 272; x < 462; x += 6) R(c, x, 198, 2, 7, mw);
      R(c, 268, 228, 196, 2.5, md);
      windows(c, 272, 212, 188, 14, 14, 1, '#6d6a62', 0.4, 0.9);
      windows(c, 272, 233, 188, 14, 14, 1, '#6d6a62', 0.4, 0.9);
      R(c, 340, 194, 52, 56, mw);
      R(c, 336, 190, 60, 5, '#fbf9f3');
      P(c, [[344, 190], [388, 190], [366, 178]], '#fbf9f3');
      c.fillStyle = '#6d6a62';
      c.beginPath();
      c.arc(366, 230, 9, Math.PI, 0);
      c.rect(357, 230, 18, 20);
      c.fill();
      for (const x of [346, 354, 378, 386]) R(c, x, 196, 3, 54, md);
      flagpole(c, 366, 178, 34, (d) => {
        R(d, 0, 0, 20, 6, '#fff');
        R(d, 0, 6, 20, 6, '#d52b1e');
        R(d, 0, 0, 7, 6, '#0039a6');
        C(d, 3.5, 3, 1.5, '#fff');
      });
      for (const t of [248, 480, 536, 610, 740, 770]) tree(c, t, G, 1, '#4f8f4c');
    },
  },

  lima: {
    sky: ['#bcc3ca', '#e9e6e0'],
    cloud: 'rgba(250,250,250,0.75)',
    sun: [330, 56, 20, 'rgba(255,250,235,0.9)'],
    paint(c) {
      // Pacific
      R(c, 0, 196, 300, 54, '#7b98a6');
      c.fillStyle = 'rgba(255,255,255,0.4)';
      const rng = mulberry32(95);
      for (let i = 0; i < 26; i++) c.fillRect(rng() * 240, 200 + rng() * 40, 10 + rng() * 22, 1.6);
      // Cerro San Cristobal with its cross and hillside houses
      ridge(c, [[560, 220], [640, 130], [700, 92], [752, 118], [800, 150]], '#a5937c');
      LN(c, 700, 94, 700, 66, '#ffffff', 3);
      LN(c, 691, 76, 709, 76, '#ffffff', 3);
      const hr = mulberry32(96);
      const hc = ['#e8c95a', '#d98a6a', '#7fb3c9', '#e6e0d0', '#b9d08a', '#e89a8a', '#c9a8d6'];
      for (let i = 0; i < 70; i++) {
        const x = 610 + hr() * 170;
        const u = (x - 600) / 180;
        const ridgeY = 130 - Math.sin(Math.min(1, u * 1.15) * Math.PI) * 30 + 24;
        const y = ridgeY + hr() * (190 - ridgeY);
        R(c, x, y, 8, 6, hc[(hr() * hc.length) | 0]);
        R(c, x + 2, y + 2, 2, 2, 'rgba(40,40,60,0.5)');
      }
      // Costa Verde cliffs
      P(c, [[96, G], [150, 176], [330, 170], [352, G]], '#b08d62');
      P(c, [[96, G], [150, 176], [176, 180], [140, G]], '#c9a577');
      for (let x = 170; x < 340; x += 16) LN(c, x, 182, x - 14, 246, 'rgba(90,65,40,0.28)', 2);
      P(c, [[148, 176], [332, 170], [334, 178], [150, 184]], '#6fa25a');
      // Larcomar terraces
      R(c, 246, 186, 62, 6, '#e8e4dc');
      R(c, 254, 194, 62, 6, '#dcd7cd');
      // lighthouse
      P(c, [[196, 176], [208, 176], [206, 134], [198, 134]], '#22304a');
      R(c, 197, 150, 10, 9, '#f2f2f2');
      R(c, 196, 128, 12, 7, '#f2f2f2');
      R(c, 198, 122, 8, 7, '#ffe9a8');
      P(c, [[196, 122], [208, 122], [202, 115]], '#22304a');
      // old town
      blocks(c, 97, 300, 640, 40, 64, ['#e8c05a', '#e2a94a', '#efd58a', '#d9c7a0', '#e6b05a'], { win: 'rgba(80,50,30,0.35)', roof: '#a8603f' });
      // Archbishop's palace with carved wooden balconies
      const yw = '#eebd3a';
      R(c, 520, 172, 116, 78, yw);
      R(c, 520, 168, 116, 5, '#fbf3d8');
      for (let x = 524; x < 634; x += 8) R(c, x, 162, 3, 7, '#fbf3d8');
      for (const bx of [528, 584]) {
        R(c, bx, 186, 44, 26, '#4b2e20');
        R(c, bx, 186, 44, 3, '#2f1c13');
        R(c, bx, 209, 44, 3, '#2f1c13');
        for (let k = 0; k < 6; k++) R(c, bx + 3 + k * 7, 191, 4, 15, '#8a5a3c');
      }
      c.fillStyle = '#5a3a2a';
      c.beginPath();
      c.arc(578, 232, 9, Math.PI, 0);
      c.rect(569, 232, 18, 18);
      c.fill();
      windows(c, 526, 224, 36, 22, 2, 1, '#5a3a2a', 0.5, 0.8);
      windows(c, 594, 224, 36, 22, 2, 1, '#5a3a2a', 0.5, 0.8);
      // Cathedral
      const st = '#dccba6';
      const sd = '#b7a47c';
      for (const tx of [386, 484]) {
        R(c, tx - 19, 122, 38, 128, '#e9c95e');
        R(c, tx - 21, 118, 42, 5, '#fbf3d8');
        R(c, tx - 21, 168, 42, 4, '#fbf3d8');
        R(c, tx - 15, 92, 30, 28, st);
        c.fillStyle = '#5a4a3a';
        c.beginPath();
        c.arc(tx, 106, 6, Math.PI, 0);
        c.rect(tx - 6, 106, 12, 12);
        c.fill();
        c.fillStyle = '#56636e';
        c.beginPath();
        c.ellipse(tx, 92, 15, 15, 0, Math.PI, 0);
        c.fill();
        LN(c, tx, 78, tx, 68, '#e8e0cf', 1.6);
        LN(c, tx - 3, 72, tx + 3, 72, '#e8e0cf', 1.6);
        windows(c, tx - 13, 130, 26, 30, 2, 2, '#7a6030', 0.35, 0.7);
        windows(c, tx - 13, 180, 26, 50, 2, 2, '#7a6030', 0.35, 0.6);
      }
      R(c, 405, 150, 60, 100, st);
      P(c, [[405, 150], [465, 150], [435, 130]], st);
      R(c, 403, 148, 64, 4, sd);
      R(c, 411, 190, 48, 3, sd);
      for (const x of [413, 423, 444, 454]) R(c, x, 156, 4, 94, sd);
      c.fillStyle = '#4b3a28';
      c.beginPath();
      c.arc(435, 222, 11, Math.PI, 0);
      c.rect(424, 222, 22, 28);
      c.fill();
      C(c, 435, 172, 6, '#6a5a44');
      flagpole(c, 578, 162, 26, (d) => {
        R(d, 0, 0, 6, 11, '#d91023');
        R(d, 6, 0, 6, 11, '#fff');
        R(d, 12, 0, 6, 11, '#d91023');
      });
      palm(c, 366, G, 38, -3);
      palm(c, 506, G, 34, 3);
      palm(c, 654, G, 36, 4);
      palm(c, 60, G, 30, 4);
    },
    live(c, t) {
      // paragliders off the cliffs
      for (const [bx, by, col, ph, s] of [[110, 92, '#e8463a', 0, 1], [236, 60, '#f6c81f', 2, 0.75]]) {
        const x = bx + Math.sin(t * 0.25 + ph) * 34;
        const y = by + Math.sin(t * 0.4 + ph) * 8;
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(x, y, 20 * s, 9 * s, 0, Math.PI, 0);
        c.ellipse(x, y, 20 * s, 3 * s, 0, 0, Math.PI, true);
        c.fill();
        c.strokeStyle = 'rgba(40,40,40,0.6)';
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(x - 18 * s, y);
        c.lineTo(x, y + 26 * s);
        c.lineTo(x + 18 * s, y);
        c.moveTo(x - 7 * s, y - 2);
        c.lineTo(x, y + 26 * s);
        c.lineTo(x + 7 * s, y - 2);
        c.stroke();
        C(c, x, y + 28 * s, 2.6 * s, '#2f3640');
      }
    },
  },
};

// ---------- public API ----------

const cache = new Map();

function build(id) {
  const scene = SCENES[id];
  const cv = layer((c) => {
    if (scene.sun) {
      const [x, y, r, col, rays] = scene.sun;
      C(c, x, y, r * 1.9, 'rgba(255,255,255,0.14)');
      if (rays) {
        c.strokeStyle = col;
        c.lineWidth = 2.5;
        for (let k = 0; k < 16; k++) {
          const a = (k * Math.PI) / 8;
          c.beginPath();
          c.moveTo(x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3));
          c.lineTo(x + Math.cos(a) * (r + 11), y + Math.sin(a) * (r + 11));
          c.stroke();
        }
      }
      C(c, x, y, r, col);
    }
  });
  const front = layer((c) => scene.paint(c));
  const rng = mulberry32(id.length * 977);
  const clouds = Array.from({ length: 5 }, () => ({
    x: rng() * SKY_W,
    y: 24 + rng() * 80,
    s: 0.7 + rng() * 0.8,
    v: 3 + rng() * 5,
  }));
  return { scene, sun: cv, front, clouds };
}

function drawCloud(c, x, y, s, col) {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, 30 * s, 10 * s, 0, 0, Math.PI * 2);
  c.ellipse(x - 14 * s, y - 6 * s, 14 * s, 10 * s, 0, 0, Math.PI * 2);
  c.ellipse(x + 8 * s, y - 9 * s, 17 * s, 12 * s, 0, 0, Math.PI * 2);
  c.fill();
}

export function drawSkyline(ctx, id, t) {
  let s = cache.get(id);
  if (!s) {
    s = build(id);
    cache.set(id, s);
  }
  const g = ctx.createLinearGradient(0, 0, 0, SKY_H);
  g.addColorStop(0, s.scene.sky[0]);
  g.addColorStop(1, s.scene.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SKY_W, SKY_H);
  ctx.drawImage(s.sun, 0, 0, SKY_W, SKY_H);
  for (const cl of s.clouds) {
    const x = ((cl.x + t * cl.v) % (SKY_W + 160)) - 80;
    drawCloud(ctx, x, cl.y, cl.s, s.scene.cloud);
  }
  ctx.drawImage(s.front, 0, 0, SKY_W, SKY_H);
  if (s.scene.live) s.scene.live(ctx, t);
}
