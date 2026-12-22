/**
 * Painted stone and carved wood for old Lima: the portal and side doors of the
 * Cathedral, the front of the Archbishop's Palace, the enclosed balconies with
 * lamplight behind their lattices. The painters draw
 * into the atlas of ./prints.js: `P.c` is the colour sheet, and P.glow(), P.both()
 * and P.flood() also paint the sheet that shines. Uses kit.js.
 */
import { mulberry } from '../../kit.js';

function archPath(k, cx, yBase, w, hSpring) {
  k.beginPath();
  k.moveTo(cx - w / 2, yBase);
  k.lineTo(cx - w / 2, yBase - hSpring);
  k.arc(cx, yBase - hSpring, w / 2, Math.PI, Math.PI * 2);
  k.lineTo(cx + w / 2, yBase);
  k.closePath();
}

function speckle(c, X, Y, W, H, seed, n, light, dark) {
  const rng = mulberry(seed);
  for (let i = 0; i < n; i++) {
    c.fillStyle = rng() > 0.5 ? light : dark;
    const s = 2 + rng() * 5;
    c.fillRect(X + rng() * (W - s), Y + rng() * (H - s), s, s * (0.5 + rng()));
  }
}

function lattice(k, em, x0, y0, w, h, step = 6.5) {
  const g = k.createLinearGradient(0, y0, 0, y0 + h);
  g.addColorStop(0, '#ffd27e');
  g.addColorStop(1, '#f39a3c');
  k.fillStyle = g;
  k.fillRect(x0, y0, w, h);
  k.save();
  k.beginPath();
  k.rect(x0, y0, w, h);
  k.clip();
  k.strokeStyle = em ? '#000' : '#3a2014';
  k.lineWidth = step * 0.36;
  for (let d = -h; d < w + h; d += step) {
    k.beginPath();
    k.moveTo(x0 + d, y0);
    k.lineTo(x0 + d + h, y0 + h);
    k.moveTo(x0 + d + h, y0);
    k.lineTo(x0 + d, y0 + h);
    k.stroke();
  }
  k.restore();
}

// The carved stone portal of the Cathedral: 1.4 x 2.8 units.
export function paintPortal(P, X, Y, W, H) {
  const { c } = P;
  const U = W / 1.4, cx = X + W / 2, yb = Y + H;
  const px = (v) => cx + v * U;
  const py = (v) => yb - v * U;
  c.save();
  c.beginPath();
  c.moveTo(px(-0.7), yb);
  c.lineTo(px(-0.7), py(2.05));
  c.lineTo(px(-0.5), py(2.05));
  c.lineTo(px(-0.5), py(2.5));
  c.ellipse(cx, py(2.5), 0.5 * U, 0.26 * U, 0, Math.PI, Math.PI * 2);
  c.lineTo(px(0.5), py(2.05));
  c.lineTo(px(0.7), py(2.05));
  c.lineTo(px(0.7), yb);
  c.closePath();
  const g = c.createLinearGradient(0, Y, 0, yb);
  g.addColorStop(0, '#c4b28c');
  g.addColorStop(1, '#e4d4ac');
  c.fillStyle = g;
  c.fill();
  c.clip();
  speckle(c, X, Y, W, H, 77, 1100, 'rgba(255,246,220,0.17)', 'rgba(86,64,34,0.15)');
  // shadows behind the columns
  c.fillStyle = 'rgba(70,50,26,0.3)';
  for (const v of [-0.58, -0.36, 0.36, 0.58]) c.fillRect(px(v) - 0.07 * U, py(2.05), 0.14 * U, py(0) - py(2.05));
  // entablatures
  for (const [a, b2] of [[1.06, 1.22], [1.94, 2.08]]) {
    c.fillStyle = '#ecdeba';
    c.fillRect(X, py(b2), W, py(a) - py(b2));
    c.fillStyle = 'rgba(70,50,26,0.45)';
    c.fillRect(X, py(a), W, 6);
    c.fillStyle = 'rgba(255,250,235,0.6)';
    c.fillRect(X, py(b2), W, 3);
    c.fillStyle = 'rgba(86,64,34,0.35)';
    for (let x = X + 6; x < X + W; x += 12) c.fillRect(x, py(b2) + 8, 6, 6);
  }
  const niche = (vx, v0, v1, w) => {
    const h = (v1 - v0) * U;
    archPath(c, px(vx), py(v0), w * U, h - (w * U) / 2);
    c.fillStyle = '#574530';
    c.fill();
    c.strokeStyle = '#f2e5c2';
    c.lineWidth = 4;
    c.stroke();
    c.fillStyle = '#ecdfbc';
    const sx = px(vx), sb = py(v0) - 3, r = w * U;
    c.beginPath();
    c.moveTo(sx - r * 0.32, sb);
    c.lineTo(sx - r * 0.2, sb - h * 0.56);
    c.lineTo(sx + r * 0.2, sb - h * 0.56);
    c.lineTo(sx + r * 0.32, sb);
    c.fill();
    c.beginPath();
    c.arc(sx, sb - h * 0.66, r * 0.17, 0, Math.PI * 2);
    c.fill();
  };
  niche(-0.47, 0.34, 0.94, 0.13);
  niche(0.47, 0.34, 0.94, 0.13);
  niche(-0.47, 1.32, 1.84, 0.13);
  niche(0.47, 1.32, 1.84, 0.13);
  niche(0, 1.3, 1.9, 0.36);
  // the great door
  archPath(c, cx, yb, 0.52 * U, 0.6 * U);
  c.fillStyle = '#f2e5c2';
  c.fill();
  archPath(c, cx, yb, 0.43 * U, 0.6 * U);
  const dg = c.createLinearGradient(0, py(0.85), 0, yb);
  dg.addColorStop(0, '#372114');
  dg.addColorStop(1, '#6e4426');
  c.fillStyle = dg;
  c.fill();
  c.strokeStyle = 'rgba(20,10,4,0.7)';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(cx, yb);
  c.lineTo(cx, py(0.82));
  c.stroke();
  c.strokeStyle = 'rgba(170,116,70,0.55)';
  c.lineWidth = 2;
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) c.strokeRect(cx + s * 0.105 * U - 0.07 * U, py(0.2 + r * 0.2) - 0.07 * U, 0.14 * U, 0.14 * U);
  // top tier: a lit oval window between scrolls
  P.glow((k) => {
    k.fillStyle = '#ffd27a';
    k.beginPath();
    k.ellipse(cx, py(2.38), 0.11 * U, 0.15 * U, 0, 0, Math.PI * 2);
    k.fill();
  });
  c.strokeStyle = '#f2e5c2';
  c.lineWidth = 6;
  c.beginPath();
  c.ellipse(cx, py(2.38), 0.125 * U, 0.165 * U, 0, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = '#574530';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(cx, py(2.53));
  c.lineTo(cx, py(2.23));
  c.moveTo(cx - 0.11 * U, py(2.38));
  c.lineTo(cx + 0.11 * U, py(2.38));
  c.stroke();
  c.strokeStyle = 'rgba(86,64,34,0.5)';
  c.lineWidth = 5;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.arc(px(s * 0.32), py(2.27), 0.085 * U, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
  P.flood(X, Y, W, H, '#6a5030', '#c09a5c');
}

// The front of the Archbishop's Palace: 2.75 x 1.833 units.
export function paintPalace(P, X, Y, W, H) {
  const { c } = P;
  const U = W / 2.75, cx = X + W / 2, yb = Y + H;
  const px = (v) => cx + v * U;
  const py = (v) => yb - v * U;
  const cream = '#f8eed2';
  const g = c.createLinearGradient(0, Y, 0, yb);
  g.addColorStop(0, '#eaa91c');
  g.addColorStop(1, '#fbc93c');
  c.fillStyle = g;
  c.fillRect(X, Y, W, H);
  speckle(c, X, Y, W, H, 31, 500, 'rgba(255,236,150,0.12)', 'rgba(150,90,0,0.08)');
  const band = (a, b2, col = cream) => {
    c.fillStyle = col;
    c.fillRect(X, py(b2), W, py(a) - py(b2));
    c.fillStyle = 'rgba(110,60,0,0.4)';
    c.fillRect(X, py(a), W, 5);
  };
  band(0, 0.14, '#cfc09c');
  band(0.96, 1.04);
  band(1.72, 1.84);
  c.fillStyle = 'rgba(120,90,40,0.45)';
  for (let x = X + 4; x < X + W; x += 11) c.fillRect(x, py(1.75), 6, 7);
  // quoins
  for (const s of [-1, 1]) {
    c.fillStyle = cream;
    c.fillRect(px(s * 1.335) - 0.04 * U, Y, 0.08 * U, H - 0.14 * U);
    c.fillStyle = 'rgba(120,90,40,0.3)';
    for (let y = Y + 30; y < yb - 40; y += 20) c.fillRect(px(s * 1.335) - 0.04 * U, y, 0.08 * U, 2);
  }
  const win = (vx, v0, v1, w, on) => {
    const x0 = px(vx) - (w * U) / 2, y0 = py(v1), ww = w * U, hh = (v1 - v0) * U;
    c.fillStyle = cream;
    c.fillRect(x0 - 7, y0 - 7, ww + 14, hh + 14);
    c.beginPath();
    c.moveTo(x0 - 12, y0 - 7);
    c.lineTo(px(vx), y0 - 28);
    c.lineTo(x0 + ww + 12, y0 - 7);
    c.fill();
    c.fillRect(x0 - 12, y0 + hh + 7, ww + 24, 7);
    if (on) {
      P.glow((k) => {
        k.fillStyle = '#ffcd74';
        k.fillRect(x0, y0, ww, hh);
      });
    } else {
      c.fillStyle = '#3b3442';
      c.fillRect(x0, y0, ww, hh);
    }
    c.strokeStyle = 'rgba(24,18,14,0.85)';
    c.lineWidth = 2;
    c.beginPath();
    for (let x = x0 + 5; x < x0 + ww; x += 9) {
      c.moveTo(x, y0);
      c.lineTo(x, y0 + hh);
    }
    for (const f of [0.3, 0.7]) {
      c.moveTo(x0, y0 + hh * f);
      c.lineTo(x0 + ww, y0 + hh * f);
    }
    c.stroke();
  };
  win(-1.08, 0.3, 0.8, 0.24, true);
  win(-0.62, 0.3, 0.8, 0.24, false);
  win(0.62, 0.3, 0.8, 0.24, true);
  win(1.08, 0.3, 0.8, 0.24, true);
  // deep shadow behind the balconies, medallions above them
  for (const s of [-1, 1]) {
    c.fillStyle = 'rgba(80,44,6,0.45)';
    c.fillRect(px(s * 0.84) - 0.47 * U, py(1.62), 0.94 * U, 0.6 * U);
    c.strokeStyle = cream;
    c.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.arc(px(s * 0.84 + i * 0.19), py(1.675), 5, 0, Math.PI * 2);
      c.stroke();
    }
  }
  // the stone portal in the middle
  const sg = c.createLinearGradient(0, Y, 0, yb);
  sg.addColorStop(0, '#c9b790');
  sg.addColorStop(1, '#e6d6ae');
  c.fillStyle = sg;
  c.fillRect(px(-0.33), Y, 0.66 * U, H);
  speckle(c, px(-0.33), Y, 0.66 * U, H, 41, 260, 'rgba(255,246,220,0.2)', 'rgba(86,64,34,0.16)');
  c.fillStyle = 'rgba(70,50,26,0.28)';
  for (const v of [-0.26, 0.26]) c.fillRect(px(v) - 0.05 * U, Y + 24, 0.1 * U, H - 24);
  for (const [a, b2] of [[0.94, 1.06], [1.7, 1.84]]) {
    c.fillStyle = '#f2e5c2';
    c.fillRect(px(-0.33), py(b2), 0.66 * U, py(a) - py(b2));
    c.fillStyle = 'rgba(70,50,26,0.45)';
    c.fillRect(px(-0.33), py(a), 0.66 * U, 5);
  }
  archPath(c, cx, yb, 0.36 * U, 0.56 * U);
  c.fillStyle = '#f2e5c2';
  c.fill();
  archPath(c, cx, yb, 0.29 * U, 0.56 * U);
  const dg = c.createLinearGradient(0, py(0.7), 0, yb);
  dg.addColorStop(0, '#372114');
  dg.addColorStop(1, '#6e4426');
  c.fillStyle = dg;
  c.fill();
  c.strokeStyle = 'rgba(20,10,4,0.7)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(cx, yb);
  c.lineTo(cx, py(0.7));
  c.stroke();
  // upper window of the portal
  archPath(c, cx, py(1.14), 0.27 * U, 0.3 * U);
  c.fillStyle = '#f2e5c2';
  c.fill();
  P.glow((k) => {
    archPath(k, cx, py(1.16), 0.2 * U, 0.28 * U);
    k.fillStyle = '#ffd27a';
    k.fill();
  });
  c.strokeStyle = 'rgba(30,20,12,0.9)';
  c.lineWidth = 2;
  c.beginPath();
  for (let i = -3; i <= 3; i++) {
    c.moveTo(cx + i * 0.036 * U, py(1.14));
    c.lineTo(cx + i * 0.036 * U, py(1.27));
  }
  c.moveTo(px(-0.13), py(1.27));
  c.lineTo(px(0.13), py(1.27));
  c.stroke();
  P.flood(X, Y, W, H, '#7a5622', '#c89a44');
}

// An enclosed wooden balcony, warm behind its lattices.
export function paintBalcony(P, X, Y, W, H, bays) {
  const { c } = P;
  c.fillStyle = '#3f2417';
  c.fillRect(X, Y, W, H);
  c.fillStyle = '#7b4b2d';
  c.fillRect(X, Y, W, 5);
  c.fillRect(X, Y + 24, W, 4);
  c.fillRect(X, Y + 92, W, 5);
  c.fillRect(X, Y + H - 6, W, 6);
  c.fillStyle = '#93603a';
  for (let x = X + 4; x < X + W - 3; x += 7) c.fillRect(x, Y + 8, 3, 14);
  const bw = W / bays;
  for (let i = 0; i < bays; i++) {
    const x0 = X + i * bw + 5, w = bw - 10;
    P.both((k, em) => lattice(k, em, x0, Y + 33, w, 55));
    c.fillStyle = '#8a5935';
    c.fillRect(X + i * bw - 2, Y + 29, 5, 63);
    c.strokeStyle = '#7b4b2d';
    c.lineWidth = 2;
    c.strokeRect(x0, Y + 102, w, 30);
    c.beginPath();
    c.moveTo(x0 + w / 2, Y + 105);
    c.lineTo(x0 + w - 4, Y + 117);
    c.lineTo(x0 + w / 2, Y + 129);
    c.lineTo(x0 + 4, Y + 117);
    c.closePath();
    c.fillStyle = '#5d3822';
    c.fill();
    c.stroke();
  }
  c.fillStyle = '#8a5935';
  c.fillRect(X + W - 3, Y + 29, 3, 63);
}

// A side door of the Cathedral: 0.52 x 0.92 units.
export function paintDoor(P, X, Y, W, H) {
  const { c } = P;
  const cx = X + W / 2, yb = Y + H;
  const g = c.createLinearGradient(0, Y, 0, yb);
  g.addColorStop(0, '#cdbb94');
  g.addColorStop(1, '#e4d4ac');
  c.fillStyle = g;
  c.fillRect(X, Y, W, H);
  speckle(c, X, Y, W, H, 53, 160, 'rgba(255,246,220,0.2)', 'rgba(86,64,34,0.16)');
  c.fillStyle = '#f2e5c2';
  c.fillRect(X, Y + 30, W, 16);
  c.fillStyle = 'rgba(70,50,26,0.45)';
  c.fillRect(X, Y + 46, W, 4);
  c.beginPath();
  c.moveTo(X + 8, Y + 30);
  c.lineTo(cx, Y + 4);
  c.lineTo(X + W - 8, Y + 30);
  c.fillStyle = '#ecdeba';
  c.fill();
  archPath(c, cx, yb, W * 0.66, H * 0.5);
  c.fillStyle = '#f2e5c2';
  c.fill();
  archPath(c, cx, yb, W * 0.52, H * 0.5);
  const dg = c.createLinearGradient(0, Y + 80, 0, yb);
  dg.addColorStop(0, '#372114');
  dg.addColorStop(1, '#6e4426');
  c.fillStyle = dg;
  c.fill();
  c.strokeStyle = 'rgba(20,10,4,0.7)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(cx, yb);
  c.lineTo(cx, Y + 74);
  c.stroke();
  P.flood(X, Y, W, H, '#6a5030', '#c09a5c');
}
