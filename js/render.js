// Draws the playfield, the walker, the HUD and the effects.

import { COLS, ROWS, START_ROW, HOP_TIME, laneOffset, vehicleX, expressWarning } from './world.js';
import { drawSkyline, SKY_H } from './skyline.js';
import { drawVehicle } from './vehicles.js';

export const T = 60;
export const W = COLS * T;
export const FIELD_Y = SKY_H;
export const H = SKY_H + ROWS * T;

const SURFACE = { bike: '#3f6c9c', bus: '#8a4d46' };
const KERB = '#ece7da';

function rr(c, x, y, w, h, r, col) {
  c.fillStyle = col;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

function hash(a, b) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function heartPath(c, x, y, s) {
  c.beginPath();
  c.moveTo(x, y + s * 0.9);
  c.bezierCurveTo(x - s * 1.3, y, x - s * 0.7, y - s * 1.0, x, y - s * 0.35);
  c.bezierCurveTo(x + s * 0.7, y - s * 1.0, x + s * 1.3, y, x, y + s * 0.9);
  c.closePath();
}

// ---------- effects ----------

export class Fx {
  constructor() {
    this.parts = [];
    this.texts = [];
    this.shake = 0;
    this.flash = 0;
  }

  burst(x, y, colors, n = 12, speed = 160) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.parts.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
        life: 0.5 + Math.random() * 0.4, age: 0,
        col: colors[(Math.random() * colors.length) | 0],
        size: 3 + Math.random() * 4, star: Math.random() < 0.5,
      });
    }
  }

  text(x, y, str, col = '#ffffff') {
    this.texts.push({ x, y, str, col, age: 0, life: 1.0 });
  }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 2.6);
    this.flash = Math.max(0, this.flash - dt * 2.2);
    for (const p of this.parts) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
    }
    this.parts = this.parts.filter((p) => p.age < p.life);
    for (const s of this.texts) s.age += dt;
    this.texts = this.texts.filter((s) => s.age < s.life);
  }

  draw(c) {
    for (const p of this.parts) {
      const k = 1 - p.age / p.life;
      c.globalAlpha = Math.min(1, k * 1.6);
      c.fillStyle = p.col;
      if (p.star) {
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.age * 9);
        c.fillRect(-p.size, -p.size / 3, p.size * 2, (p.size * 2) / 3);
        c.fillRect(-p.size / 3, -p.size, (p.size * 2) / 3, p.size * 2);
        c.restore();
      } else {
        c.beginPath();
        c.arc(p.x, p.y, p.size * k, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.globalAlpha = 1;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '800 20px system-ui, sans-serif';
    for (const s of this.texts) {
      const k = s.age / s.life;
      c.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
      const y = s.y - 34 * (1 - Math.pow(1 - k, 2));
      c.lineWidth = 4;
      c.strokeStyle = 'rgba(20,24,30,0.85)';
      c.strokeText(s.str, s.x, y);
      c.fillStyle = s.col;
      c.fillText(s.str, s.x, y);
    }
    c.globalAlpha = 1;
  }
}

// ---------- ground ----------

function drawBikeIcon(c, x, y) {
  c.strokeStyle = 'rgba(255,255,255,0.55)';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(x - 9, y + 3, 6, 0, Math.PI * 2);
  c.moveTo(x + 15, y + 3);
  c.arc(x + 9, y + 3, 6, 0, Math.PI * 2);
  c.moveTo(x - 9, y + 3);
  c.lineTo(x - 2, y - 6);
  c.lineTo(x + 6, y - 6);
  c.lineTo(x + 9, y + 3);
  c.moveTo(x - 2, y - 6);
  c.lineTo(x + 1, y + 3);
  c.lineTo(x - 9, y + 3);
  c.stroke();
}

function drawArrow(c, x, y, dir) {
  c.fillStyle = 'rgba(255,255,255,0.2)';
  c.beginPath();
  c.moveTo(x - 14 * dir, y - 3);
  c.lineTo(x + 4 * dir, y - 3);
  c.lineTo(x + 4 * dir, y - 9);
  c.lineTo(x + 16 * dir, y);
  c.lineTo(x + 4 * dir, y + 9);
  c.lineTo(x + 4 * dir, y + 3);
  c.lineTo(x - 14 * dir, y + 3);
  c.closePath();
  c.fill();
}

function paintGround(c, game) {
  const th = game.city.theme;
  for (let row = 0; row < ROWS; row++) {
    const r = game.rows[row];
    const y = row * T;
    const above = row > 0 ? game.rows[row - 1] : null;
    const below = row < ROWS - 1 ? game.rows[row + 1] : null;
    if (r.kind === 'lane') {
      const lane = r.lane;
      c.fillStyle = SURFACE[lane.surface] || th.road;
      c.fillRect(0, y, W, T);
      // asphalt speckle
      for (let i = 0; i < 46; i++) {
        c.fillStyle = hash(row, i) > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.07)';
        c.fillRect(hash(row * 7, i) * W, y + hash(row * 13, i) * T, 3, 2);
      }
      if (above && above.kind === 'lane') {
        if (above.lane.dir === lane.dir) {
          c.fillStyle = 'rgba(255,255,255,0.75)';
          for (let x = 8; x < W; x += 44) c.fillRect(x, y - 1.5, 24, 3);
        } else {
          c.fillStyle = '#e8c94f';
          c.fillRect(0, y - 4, W, 2.5);
          c.fillRect(0, y + 1.5, W, 2.5);
        }
      }
      const cy = y + T / 2;
      if (lane.surface === 'bike') {
        for (const cx of [1.5, 6.5, 11.5]) drawBikeIcon(c, cx * T, cy);
      } else if (lane.surface === 'bus') {
        c.fillStyle = 'rgba(255,255,255,0.5)';
        c.font = '800 20px system-ui, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        for (const cx of [2, 6.5, 11]) c.fillText('BUS', cx * T, cy + 1);
      } else if (!lane.express) {
        for (const cx of [3.5, 9.5]) drawArrow(c, cx * T, cy, lane.dir);
      }
      if (lane.express) {
        c.fillStyle = 'rgba(255,214,70,0.5)';
        for (let x = -T; x < W; x += 60) {
          c.beginPath();
          c.moveTo(x, y + T - 5);
          c.lineTo(x + 14, y + T - 5);
          c.lineTo(x + 26, y + T - 12);
          c.lineTo(x + 12, y + T - 12);
          c.fill();
          c.beginPath();
          c.moveTo(x + 30, y + 5);
          c.lineTo(x + 44, y + 5);
          c.lineTo(x + 56, y + 12);
          c.lineTo(x + 42, y + 12);
          c.fill();
        }
      }
      continue;
    }
    // pavements, medians, plaza
    const grass = r.kind === 'safe' && r.style === 'grass';
    c.fillStyle = r.kind === 'goal' ? th.plaza : grass ? th.grass : th.pave;
    c.fillRect(0, y, W, T);
    if (grass) {
      for (let i = 0; i < 70; i++) {
        const gx = hash(row * 3, i) * W;
        const gy = y + 8 + hash(row * 5, i) * (T - 16);
        c.strokeStyle = hash(row, i * 3) > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(0,60,0,0.2)';
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(gx, gy);
        c.lineTo(gx + 2, gy - 5);
        c.moveTo(gx + 3, gy);
        c.lineTo(gx + 5, gy - 4);
        c.stroke();
      }
      const flowers = ['#ffffff', '#ffd84a', '#ff8fb0', game.city.stamp];
      for (let i = 0; i < 16; i++) {
        const fx = hash(row * 11, i) * W;
        const fy = y + 12 + hash(row * 17, i) * (T - 24);
        c.fillStyle = flowers[(hash(row, i * 7) * flowers.length) | 0];
        c.beginPath();
        c.arc(fx, fy, 2.6, 0, Math.PI * 2);
        c.fill();
      }
    } else {
      c.strokeStyle = th.paveLine;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(0, y + T / 2);
      c.lineTo(W, y + T / 2);
      for (let x = 0; x <= W; x += T) {
        c.moveTo(x, y);
        c.lineTo(x, y + T / 2);
        c.moveTo(x + T / 2, y + T / 2);
        c.lineTo(x + T / 2, y + T);
      }
      c.stroke();
    }
    if (above && above.kind === 'lane') {
      c.fillStyle = KERB;
      c.fillRect(0, y, W, 5);
      c.fillStyle = 'rgba(0,0,0,0.18)';
      c.fillRect(0, y + 5, W, 1.5);
    }
    if (below && below.kind === 'lane') {
      c.fillStyle = KERB;
      c.fillRect(0, y + T - 5, W, 5);
      c.fillStyle = 'rgba(0,0,0,0.12)';
      c.fillRect(0, y + T - 6.5, W, 1.5);
    }
    if (r.kind === 'goal') {
      // hedges fence off everything except the photo spots
      const open = new Set(game.spots.map((s) => s.col));
      let x0 = null;
      for (let col = 0; col <= COLS; col++) {
        const blocked = col < COLS && !open.has(col);
        if (blocked && x0 === null) x0 = col;
        if (!blocked && x0 !== null) {
          const hx = x0 * T + 5;
          const hw = (col - x0) * T - 10;
          rr(c, hx + 2, y + 13, hw, T - 20, 12, 'rgba(0,0,0,0.2)');
          rr(c, hx, y + 8, hw, T - 20, 12, '#3f7d3f');
          rr(c, hx + 3, y + 10, hw - 6, T - 30, 10, '#57a04f');
          for (let i = 0; i < hw / 9; i++) {
            c.fillStyle = hash(x0 + 40, i) > 0.72 ? game.city.stamp : hash(x0, i) > 0.6 ? '#fff6c8' : 'rgba(255,255,255,0.16)';
            c.beginPath();
            c.arc(hx + 8 + hash(x0 * 3, i) * (hw - 16), y + 15 + hash(x0 * 5, i) * (T - 38), 2.4, 0, Math.PI * 2);
            c.fill();
          }
          x0 = null;
        }
      }
    }
    if (r.kind === 'start') {
      c.fillStyle = 'rgba(0,0,0,0.22)';
      c.font = '800 15px system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const txt = game.city.leftHand ? 'LOOK RIGHT  →' : '←  LOOK LEFT';
      c.fillText(txt, 2.5 * T, y + 20);
      c.fillText(txt, 10.5 * T, y + 20);
    }
  }
}

// ---------- sprites ----------

function drawCamera(c, x, y, s) {
  rr(c, x - 13 * s, y - 8 * s, 26 * s, 18 * s, 4 * s, '#2f3640');
  rr(c, x - 6 * s, y - 12 * s, 11 * s, 6 * s, 2 * s, '#2f3640');
  c.fillStyle = '#e9eef2';
  c.beginPath();
  c.arc(x, y + 1 * s, 6.2 * s, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#4f9bd8';
  c.beginPath();
  c.arc(x, y + 1 * s, 4 * s, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#ffd84a';
  c.fillRect(x + 7 * s, y - 5 * s, 3.5 * s, 2.5 * s);
}

function drawSpot(c, spot, t, city) {
  const x = spot.col * T;
  const cx = x + T / 2;
  const cy = T / 2;
  if (!spot.taken) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 4 + spot.col);
    rr(c, x + 5, 5, T - 10, T - 10, 10, `rgba(255,236,150,${0.3 + pulse * 0.25})`);
    c.strokeStyle = '#f2b632';
    c.lineWidth = 3;
    c.setLineDash([8, 6]);
    c.lineDashOffset = -t * 14;
    c.beginPath();
    c.roundRect(x + 5, 5, T - 10, T - 10, 10);
    c.stroke();
    c.setLineDash([]);
    drawCamera(c, cx, cy + 1, 1 + pulse * 0.06);
  } else {
    c.save();
    c.translate(cx, cy);
    c.rotate(-0.12);
    rr(c, -17, -19, 38, 44, 3, 'rgba(0,0,0,0.25)');
    rr(c, -19, -22, 38, 44, 3, '#fdfcf7');
    rr(c, -15, -18, 30, 28, 2, '#8fc5ea');
    c.fillStyle = city.stamp;
    c.fillRect(-9, -4, 6, 14);
    c.fillRect(-1, -11, 7, 21);
    c.fillRect(8, -1, 5, 11);
    c.restore();
    c.fillStyle = '#35b25a';
    c.beginPath();
    c.arc(cx + 15, cy + 16, 10, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#fff';
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cx + 10, cy + 16);
    c.lineTo(cx + 14, cy + 20);
    c.lineTo(cx + 20, cy + 12);
    c.stroke();
    c.lineCap = 'butt';
  }
}

function drawItem(c, it, t, city) {
  const x = (it.col + 0.5) * T;
  const y = (it.row + 0.5) * T + Math.sin(t * 3.4 + it.col) * 3;
  c.fillStyle = 'rgba(0,0,0,0.25)';
  c.beginPath();
  c.ellipse(x, (it.row + 0.5) * T + 17, 14, 5, 0, 0, Math.PI * 2);
  c.fill();
  if (it.kind === 'heart') {
    const s = 13 + Math.sin(t * 6) * 1.5;
    c.fillStyle = '#fff';
    heartPath(c, x, y, s + 3);
    c.fill();
    c.fillStyle = '#e8384f';
    heartPath(c, x, y, s);
    c.fill();
    return;
  }
  c.fillStyle = '#fffaf0';
  c.beginPath();
  c.arc(x, y, 18, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#f2b632';
  c.lineWidth = 3;
  c.stroke();
  c.font = '22px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#b5791f';
  c.fillText(city.souvenir, x, y + 2);
}

const FACE_ANGLE = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };

// The walker, seen from above: straw hat, red jacket, blue backpack.
function drawWalker(c, x, y, face, k, t, moving) {
  const lift = moving ? Math.sin(k * Math.PI) : 0;
  c.fillStyle = 'rgba(0,0,0,0.26)';
  c.beginPath();
  c.ellipse(x + 2, y + 6 + lift * 5, 17 - lift * 3, 12 - lift * 2, 0, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.translate(x, y - lift * 7);
  c.rotate(FACE_ANGLE[face]);
  const s = 1.12 + lift * 0.16;
  c.scale(s, s);
  const step = moving ? Math.sin(k * Math.PI) * 6 : Math.sin(t * 3) * 0.6;
  c.fillStyle = '#39424d';
  c.beginPath();
  c.ellipse(4 + step, -7, 6, 4, 0, 0, Math.PI * 2);
  c.ellipse(4 - step, 7, 6, 4, 0, 0, Math.PI * 2);
  c.fill();
  rr(c, -19, -10, 13, 20, 5, '#2f6fc0');
  rr(c, -17, -6, 6, 12, 2, '#5a94dc');
  c.fillStyle = '#e4572e';
  c.beginPath();
  c.ellipse(-1, 0, 11, 16, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#f1c9a5';
  c.beginPath();
  c.arc(3 + step * 0.5, -16, 4.6, 0, Math.PI * 2);
  c.arc(3 - step * 0.5, 16, 4.6, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#eccf7c';
  c.beginPath();
  c.arc(2, 0, 12.5, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(150,110,40,0.35)';
  c.lineWidth = 1;
  c.beginPath();
  c.arc(2, 0, 10.4, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = '#f8e9b4';
  c.beginPath();
  c.arc(1, 0, 7.2, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#c0392b';
  c.lineWidth = 2.4;
  c.beginPath();
  c.arc(1, 0, 7.4, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

// ---------- renderer ----------

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = 1;
    this.ground = document.createElement('canvas');
    this.ground.width = W * 2;
    this.ground.height = ROWS * T * 2;
    this.groundFor = null;
  }

  resize(cssWidth) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(cssWidth * dpr));
    this.canvas.width = w;
    this.canvas.height = Math.round((w * H) / W);
    this.scale = w / W;
  }

  draw(game, fx, t, hud) {
    const c = this.ctx;
    const city = game.city;
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    if (this.groundFor !== game) {
      const g = this.ground.getContext('2d');
      g.setTransform(2, 0, 0, 2, 0, 0);
      paintGround(g, game);
      this.groundFor = game;
    }
    drawSkyline(c, city.id, t);

    c.save();
    c.beginPath();
    c.rect(0, FIELD_Y, W, ROWS * T);
    c.clip();
    if (fx.shake > 0) {
      const m = fx.shake * fx.shake * 14;
      c.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }
    c.translate(0, FIELD_Y);
    c.drawImage(this.ground, 0, 0, W, ROWS * T);
    for (const spot of game.spots) drawSpot(c, spot, t, city);
    for (const it of game.items) drawItem(c, it, t, city);

    // express lane warnings sit under the traffic
    for (const lane of game.lanes) {
      if (!lane.express) continue;
      const w = expressWarning(lane, game.t);
      if (w <= 0) continue;
      const blink = 0.5 + 0.5 * Math.sin(t * 22);
      c.fillStyle = `rgba(255,70,50,${0.1 + 0.16 * blink * w})`;
      c.fillRect(0, lane.row * T, W, T);
    }

    const p = game.player;
    const pos = game.playerPos();
    const showPlayer = !game.demo;
    const drawPlayer = () => {
      if (!showPlayer) return;
      if (p.state === 'dead') {
        const k = 1 - p.stateT / 1.15;
        const x = p.deadX * T + p.knock * Math.min(1, k * 2.4) * 46;
        const y = p.deadY * T;
        c.save();
        c.globalAlpha = k > 0.75 ? Math.max(0, (1 - k) / 0.25) : 1;
        c.translate(x, y);
        if (p.cause === 'hit') c.rotate(k * 15 * (p.knock || 1));
        const s = p.cause === 'hit' ? 1 + Math.sin(Math.min(1, k * 2) * Math.PI) * 0.35 : 1 - k * 0.3;
        c.scale(s, s);
        drawWalker(c, 0, 0, 'up', 0, t, false);
        c.restore();
        if (p.cause === 'time') {
          c.font = '800 22px system-ui, sans-serif';
          c.textAlign = 'center';
          c.fillStyle = '#fff';
          c.strokeStyle = 'rgba(20,24,30,0.85)';
          c.lineWidth = 4;
          c.strokeText("TIME'S UP", x, y - 34);
          c.fillText("TIME'S UP", x, y - 34);
        }
        return;
      }
      drawWalker(c, pos.x * T, pos.y * T, p.state === 'photo' ? 'up' : p.face, pos.k, t, p.hop > 0);
    };

    // bikes and scooters ride under the walker's shadow, so draw the walker
    // after the traffic unless they have just been knocked flying
    for (const lane of game.lanes) {
      const off = laneOffset(lane, game.t);
      const y = (lane.row + 0.5) * T;
      for (const v of lane.vehicles) {
        const x = vehicleX(lane, v, off);
        if (x > COLS || x + v.len < 0) continue;
        drawVehicle(c, v, lane.dir, x * T, y, T, city.theme, t);
      }
    }
    drawPlayer();

    for (const lane of game.lanes) {
      if (!lane.express) continue;
      const w = expressWarning(lane, game.t);
      if (w <= 0) continue;
      const blink = Math.sin(t * 22) > 0;
      const x = lane.dir > 0 ? 26 : W - 26;
      const y = (lane.row + 0.5) * T;
      c.fillStyle = blink ? '#ffd23c' : '#ff5a3c';
      c.strokeStyle = '#1c1f23';
      c.lineWidth = 3;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(x, y - 19);
      c.lineTo(x + 20, y + 15);
      c.lineTo(x - 20, y + 15);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#1c1f23';
      c.fillRect(x - 2.5, y - 8, 5, 13);
      c.fillRect(x - 2.5, y + 7, 5, 5);
    }

    fx.draw(c);
    c.restore();

    if (hud) this.hud(game);
    if (fx.flash > 0) {
      c.fillStyle = `rgba(255,255,255,${Math.min(1, fx.flash)})`;
      c.fillRect(0, 0, W, H);
    }
  }

  hud(game) {
    const c = this.ctx;
    const city = game.city;
    const g = c.createLinearGradient(0, 0, 0, 62);
    g.addColorStop(0, 'rgba(14,22,32,0.78)');
    g.addColorStop(1, 'rgba(14,22,32,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, 62);
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillStyle = '#ffd84a';
    c.font = '800 15px system-ui, sans-serif';
    const count = `${city.index + 1}/10`;
    c.fillText(count, 14, 23);
    const nameX = 14 + c.measureText(count).width + 8;
    c.fillStyle = '#fff';
    c.font = '800 21px system-ui, sans-serif';
    c.fillText(city.name.toUpperCase(), nameX, 22);
    // lives
    for (let i = 0; i < game.maxLives; i++) {
      const x = W / 2 - 4 + (i - 1) * 30;
      c.fillStyle = 'rgba(0,0,0,0.35)';
      heartPath(c, x, 22, 12);
      c.fill();
      if (i < game.lives) {
        c.fillStyle = '#ff4f64';
        heartPath(c, x, 22, 10);
        c.fill();
      }
    }
    c.textAlign = 'right';
    c.fillStyle = '#fff';
    c.font = '800 21px system-ui, sans-serif';
    c.fillText(String(game.score).padStart(5, '0'), W - 122, 22);
    // crossing timer
    const frac = Math.max(0, game.timeLeft / city.time);
    c.fillStyle = 'rgba(14,22,32,0.55)';
    c.fillRect(0, SKY_H - 8, W, 8);
    c.fillStyle = frac > 0.5 ? '#5fd07a' : frac > 0.25 ? '#ffc23c' : '#ff5a4a';
    c.fillRect(0, SKY_H - 8, W * frac, 8);
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.fillRect(0, SKY_H - 8, W * frac, 2.5);
  }
}

export { START_ROW, HOP_TIME };
