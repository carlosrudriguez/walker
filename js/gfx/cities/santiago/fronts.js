/**
 * Painted fronts for Santiago's ordinary streets: stone and stucco blocks of the
 * old centre, brick flats with long balconies, offices of the fifties, painted
 * houses of Lastarria, and the shops at their feet with generic signs in
 * Spanish. Windows mirror the winter sky and have curtains, blinds and sills.
 * Each painter is a function for Atlas.cell() in ./atlas.js; balconies, cornices
 * and roofs are modelled in ./blocks.js. Uses mulberry() of kit.js.
 */
import { mulberry } from '../../kit.js';

const rect = (c, tone, x, y, w, h) => {
  c.fillStyle = tone;
  c.fillRect(x, y, w, h);
};
const SIGNS = {
  pan: ['PANADERÍA', '#7c3f2c', '#ffe7b0'],
  libros: ['LIBRERÍA', '#2c4a3c', '#f6ecd0'],
  farmacia: ['FARMACIA', '#1f7a5a', '#ffffff'],
  cafe: ['CAFÉ', '#4a2f26', '#ffe0a8'],
  flores: ['FLORES', '#7c3a5c', '#ffe6ea'],
  zapatos: ['ZAPATERÍA', '#8a2f2a', '#fff0d8'],
  empanadas: ['EMPANADAS', '#c8502c', '#fff2d2'],
  relojes: ['RELOJERÍA', '#26364e', '#f0d890'],
  musica: ['DISCOS', '#2e2a3c', '#f2c25a'],
  sombreros: ['SOMBREROS', '#5a4630', '#fbe9c4'],
  helados: ['HELADOS', '#d86a86', '#fff6f2'],
  cine: ['CINE', '#a8282c', '#ffe08a'],
};

function wall(c, W, H, rand, tone, { brick = false, stone = false, unit = 230 } = {}) {
  rect(c, tone, -8, -8, W + 16, H + 16);
  if (brick) {
    const dy = unit * 0.034;
    for (let i = 0, y = 0; y < H; i++, y += dy)
      for (let x = -(i % 2) * dy * 1.3; x < W; x += dy * 2.6) {
        const k = rand();
        rect(c, k < 0.5 ? `rgba(70,20,10,${0.05 + k * 0.28})` : `rgba(255,214,180,${(k - 0.5) * 0.42})`, x + 0.6, y + 0.6, dy * 2.6 - 1.2, dy - 1.2);
      }
    for (let y = 0; y < H; y += dy) rect(c, 'rgba(255,236,214,0.3)', 0, y, W, 0.9);
  } else if (stone) {
    const dy = unit * 0.075;
    for (let i = 0, y = 0; y < H; i++, y += dy) {
      rect(c, 'rgba(84,70,56,0.2)', 0, y, W, 1.1);
      for (let x = (i % 2) * dy; x < W; x += dy * 2) {
        rect(c, 'rgba(84,70,56,0.16)', x, y, 1.1, dy);
        rect(c, rand() < 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(90,72,54,0.06)', x, y, dy * 2, dy);
      }
    }
  }
  // rain marks and weathering
  for (let i = 0; i < W / 7; i++) {
    const x = rand() * W,
      y = rand() * H,
      l = 14 + rand() * H * 0.14,
      g = c.createLinearGradient(0, y, 0, y + l);
    g.addColorStop(0, 'rgba(66,58,60,0.13)');
    g.addColorStop(1, 'rgba(66,58,60,0)');
    c.fillStyle = g;
    c.fillRect(x, y, 1.5 + rand() * 4, l);
  }
}

// A window: frame, glass that mirrors sky and snow, curtains, bars and a sill.
export function pane(c, x, y, w, h, rand, { frame = '#f6f1e6', cols = 2, bars = 1, sill = true, glass = ['#4b6a88', '#22364a'], arch = false, open = 0 } = {}) {
  const f = Math.max(1.6, w * 0.07);
  c.save();
  rect(c, 'rgba(40,32,34,0.28)', x - f - 1, y - f * 0.6, w + f * 2 + 3, h + f * 1.6);
  if (arch) {
    c.beginPath();
    c.moveTo(x - f, y + h + f);
    c.lineTo(x - f, y + w / 2);
    c.arc(x + w / 2, y + w / 2, w / 2 + f, Math.PI, 0);
    c.lineTo(x + w + f, y + h + f);
    c.fillStyle = frame;
    c.fill();
    c.beginPath();
    c.moveTo(x, y + h);
    c.lineTo(x, y + w / 2);
    c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
    c.lineTo(x + w, y + h);
    c.clip();
  } else rect(c, frame, x - f, y - f, w + f * 2, h + f * 2);
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, glass[0]);
  g.addColorStop(1, glass[1]);
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  const mood = rand();
  if (mood < 0.42) {
    // curtains drawn to the sides
    const t = w * (0.16 + rand() * 0.16);
    for (const u of [x, x + w - t]) {
      rect(c, '#e8e0d2', u, y, t, h);
      rect(c, 'rgba(120,108,100,0.35)', u + t * 0.45, y, t * 0.14, h);
    }
  } else if (mood < 0.62) {
    // a blind, let down some of the way
    const d = h * (0.2 + rand() * 0.55);
    rect(c, '#e4dccb', x, y, w, d);
    for (let v = y + 3; v < y + d; v += 3.4) rect(c, 'rgba(110,98,84,0.3)', x, v, w, 0.9);
  } else if (mood > 0.92) rect(c, 'rgba(255,214,140,0.72)', x, y, w, h);
  // sky thrown back across the glass
  c.fillStyle = 'rgba(205,232,252,0.42)';
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + w * 0.75, y);
  c.lineTo(x + w * 0.12, y + h);
  c.lineTo(x, y + h);
  c.fill();
  rect(c, 'rgba(20,18,26,0.3)', x, y, w, Math.max(1.4, h * 0.045));
  for (let i = 1; i < cols; i++) rect(c, frame, x + (i * w) / cols - f * 0.3, y, f * 0.6, h);
  for (let i = 1; i <= bars; i++) rect(c, frame, x, y + (i * h) / (bars + 1) - f * 0.28 - (bars === 1 ? h * 0.18 : 0), w, f * 0.56);
  if (open) rect(c, 'rgba(18,20,28,0.75)', x + w * 0.52, y + f, w * 0.42, h - f);
  c.restore();
  if (sill) {
    rect(c, frame, x - f * 1.8, y + h + f, w + f * 3.6, f * 1.1);
    rect(c, 'rgba(50,42,42,0.3)', x - f * 1.6, y + h + f * 2.1, w + f * 3.2, f * 0.9);
  }
}

function pot(c, x, y, s, rand) {
  rect(c, '#b5623c', x - s * 0.5, y - s * 0.7, s, s * 0.7);
  for (let i = 0; i < 9; i++) {
    c.fillStyle = ['#3f7a38', '#6a9c44', '#8cb858', rand() < 0.4 ? '#e2574a' : '#4f8a3c'][i % 4];
    c.beginPath();
    c.arc(x + (rand() - 0.5) * s * 1.5, y - s * (0.8 + rand() * 0.9), s * 0.3, 0, 7);
    c.fill();
  }
}

// ---------- the ground floor ----------
// Shops from left to right; an entry is a key of SIGNS, 'door' or 'arch'.
export function shops(c, y, W, H, list, rand, { pier = '#b9ab95', unit = 230 } = {}) {
  rect(c, pier, -8, y, W + 16, H + 8);
  const units = list.map((k) => (k === 'door' ? 0.55 : k === 'arch' ? 0.8 : 1)),
    sum = units.reduce((a, b) => a + b);
  let x = 0;
  list.forEach((key, i) => {
    const w = (units[i] / sum) * W,
      m = unit * 0.035,
      u = x + m,
      v = w - 2 * m,
      top = y + H * 0.06;
    if (key === 'door' || key === 'arch') {
      const r = v / 2;
      c.fillStyle = '#f2ead8';
      c.beginPath();
      c.moveTo(u - 2, y + H);
      c.lineTo(u - 2, top + r);
      c.arc(u + r, top + r, r + 2, Math.PI, 0);
      c.lineTo(u + v + 2, y + H);
      c.fill();
      const g = c.createLinearGradient(0, top, 0, y + H);
      g.addColorStop(0, '#6a4630');
      g.addColorStop(1, '#3a241a');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(u + 3, y + H);
      c.lineTo(u + 3, top + r);
      c.arc(u + r, top + r, r - 3, Math.PI, 0);
      c.lineTo(u + v - 3, y + H);
      c.fill();
      rect(c, '#24140e', u + r - 1, top + r, 2, H);
      for (const s of [0.14, 0.58]) for (const t of [0.42, 0.7]) rect(c, 'rgba(255,214,168,0.22)', u + v * s, y + H * t, v * 0.28, H * 0.2);
      rect(c, '#f0c86c', u + r + 3, y + H * 0.66, 3, 4);
      if (key === 'arch') {
        c.fillStyle = 'rgba(255,214,150,0.8)';
        c.beginPath();
        c.arc(u + r, top + r, r - 6, Math.PI, 0);
        c.fill();
      }
    } else {
      const [name, ground, ink] = SIGNS[key];
      // stall riser, glass with goods behind it, and the sign
      rect(c, ground, u - 2, top, v + 4, y + H - top);
      const gy = top + H * 0.25,
        gh = H * 0.55,
        g = c.createLinearGradient(0, gy, 0, gy + gh);
      g.addColorStop(0, '#5a5048');
      g.addColorStop(0.45, '#c89a62');
      g.addColorStop(1, '#6c4c3c');
      c.fillStyle = g;
      c.fillRect(u + 3, gy, v - 6, gh);
      for (const [line, size] of [[0.52, 0.16], [0.98, 0.24]])
        for (let q = u + 6; q < u + v - 8; ) {
          const t = unit * (0.02 + rand() * 0.035),
            k = gh * size * (0.6 + rand() * 0.8);
          rect(c, ['#d8584a', '#f4d8a0', '#5c8a7a', '#e8a04c', '#8c5a7c', '#fff0d8', '#3d6fa0', '#a8c060'][Math.floor(rand() * 8)], q, gy + gh * line - k, t, k);
          q += t + 1.5 + rand() * 4;
        }
      rect(c, '#e8d4b0', u + 3, gy + gh * 0.52, v - 6, 1.6);
      const door = i % 2 ? u + v * 0.72 : u + v * 0.06,
        dw = v * 0.22;
      rect(c, ground, door - 2, gy, dw + 4, y + H - gy);
      rect(c, '#40372f', door, gy + 2, dw, y + H - gy - 2);
      rect(c, 'rgba(255,220,160,0.4)', door + 2, gy + 4, dw - 4, H * 0.42);
      c.fillStyle = 'rgba(214,236,252,0.3)';
      c.beginPath();
      c.moveTo(u + v * 0.35, gy);
      c.lineTo(u + v * 0.55, gy);
      c.lineTo(u + v * 0.4, gy + gh);
      c.lineTo(u + v * 0.2, gy + gh);
      c.fill();
      rect(c, 'rgba(0,0,0,0.25)', u + 3, gy, v - 6, 3);
      rect(c, ink, u, top + H * 0.02, v, 1.4);
      c.fillStyle = ink;
      c.font = `700 ${Math.round(H * 0.17)}px Georgia, "Times New Roman", serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(name, u + v / 2, top + H * 0.13, v - 12);
    }
    x += w;
  });
  rect(c, 'rgba(40,34,36,0.35)', -8, y, W + 16, 3);
}

// ---------- whole fronts ----------
const band = (c, tone, y, W, t) => {
  rect(c, tone, -8, y, W + 16, t);
  rect(c, 'rgba(50,42,44,0.28)', -8, y + t, W + 16, Math.max(1.4, t * 0.4));
};

/** Stone or stucco block of the old centre: `floors` above the ground floor. */
export const classic = ({ floors, bays, wall: tone = '#e2d6be', trim = '#f8f1e1', list, ground = 0.26, seed = 1, order = false, stone = true }) => (c, W, H) => {
  const rand = mulberry(seed),
    gh = Math.round(H * ground),
    top = H * 0.035,
    dy = (H - gh - top) / floors,
    dx = W / bays;
  wall(c, W, H, rand, tone, { stone });
  for (let i = 0; i < floors; i++) {
    const y = top + i * dy,
      noble = i === floors - 1;
    if (i) band(c, trim, y - 1, W, noble ? 5 : 2.4);
    for (let j = 0; j < bays; j++) {
      const w = Math.min(dx * 0.46, dy * 0.42),
        h = dy * 0.62,
        x = (j + 0.5) * dx - w / 2,
        v = y + dy * 0.24;
      if (order && j) {
        rect(c, trim, j * dx - dx * 0.07, y + 3, dx * 0.14, dy - 3);
        rect(c, 'rgba(60,50,50,0.22)', j * dx + dx * 0.07, y + 3, 2, dy - 3);
      }
      pane(c, x, v, w, h, rand, { frame: trim, arch: noble && order, open: rand() < 0.08 });
      if (noble) {
        // a pediment over the main floor
        c.fillStyle = trim;
        c.beginPath();
        c.moveTo(x - w * 0.24, v - 4);
        c.lineTo(x + w * 1.24, v - 4);
        c.lineTo(x + w / 2, v - dy * 0.15);
        c.fill();
        rect(c, 'rgba(50,42,44,0.28)', x - w * 0.2, v - 4, w * 1.4, 1.6);
      }
      if (rand() < 0.14) {
        rect(c, '#dfe3e6', x + w * 0.1, v + h + 5, w * 0.62, w * 0.34);
        rect(c, 'rgba(40,46,54,0.55)', x + w * 0.16, v + h + 8, w * 0.32, w * 0.2);
      }
    }
  }
  for (let x = 0; x < W; x += 9) rect(c, trim, x, 1, 5, top * 0.8);
  shops(c, H - gh, W, gh, list || ['arch', 'cafe', 'door'], rand, { pier: tone });
  band(c, trim, H - gh - 4, W, 6);
};

/** Flats: brick or render, with a deep balcony on every floor of some bays. */
export const flats = ({ floors, bays, wall: tone = '#b5694a', brick = true, trim = '#f3efe6', seed = 2, list, decks = [1, 1, 0], ground = 0.13 }) => (c, W, H) => {
  const rand = mulberry(seed),
    gh = Math.round(H * ground),
    dy = (H - gh) / floors,
    dx = W / bays;
  wall(c, W, H, rand, tone, { brick });
  for (let i = 0; i < floors; i++) {
    const y = i * dy;
    rect(c, trim, -8, y, W + 16, dy * 0.12);
    rect(c, 'rgba(40,30,34,0.35)', -8, y + dy * 0.12, W + 16, dy * 0.06);
    for (let j = 0; j < bays; j++) {
      const x = j * dx;
      if (decks[j % decks.length]) {
        // the room behind: sliding doors in shadow, a chair, plants, washing
        rect(c, 'rgba(34,30,40,0.5)', x + dx * 0.04, y + dy * 0.15, dx * 0.92, dy * 0.85);
        pane(c, x + dx * 0.12, y + dy * 0.24, dx * 0.76, dy * 0.7, rand, { cols: 3, bars: 0, sill: false, frame: '#dfe3e4' });
        const what = rand();
        if (what < 0.4) pot(c, x + dx * (0.2 + rand() * 0.6), y + dy * 0.97, dy * 0.2, rand);
        else if (what < 0.55) for (let k = 0; k < 4; k++) rect(c, ['#d8584a', '#f4efe4', '#5fa0cc', '#f2c25a'][k], x + dx * (0.2 + k * 0.14), y + dy * 0.34, dx * 0.1, dy * (0.22 + rand() * 0.16));
      } else pane(c, x + dx * 0.24, y + dy * 0.34, dx * 0.52, dy * 0.42, rand, { frame: trim, bars: 0 });
    }
  }
  shops(c, H - gh, W, gh, list || ['door', 'pan', 'flores'], rand, { pier: trim });
};

/** Offices of the fifties: strips of windows between sun breakers. */
export const offices = ({ floors, bays, wall: tone = '#d9d5cb', fin = '#f4f1ea', panel = '#7fa0a8', seed = 3, list, ground = 0.15 }) => (c, W, H) => {
  const rand = mulberry(seed),
    gh = Math.round(H * ground),
    dy = (H - gh) / floors,
    dx = W / bays;
  wall(c, W, H, rand, tone);
  for (let i = 0; i < floors; i++) {
    const y = i * dy;
    for (let j = 0; j < bays; j++) {
      pane(c, j * dx + dx * 0.1, y + dy * 0.2, dx * 0.8, dy * 0.48, rand, { frame: '#e6e8e8', cols: 2, bars: 0, sill: false });
      rect(c, panel, j * dx + dx * 0.06, y + dy * 0.73, dx * 0.88, dy * 0.24);
      rect(c, 'rgba(255,255,255,0.2)', j * dx + dx * 0.06, y + dy * 0.73, dx * 0.88, dy * 0.05);
    }
    rect(c, fin, -8, y, W + 16, dy * 0.11);
    rect(c, 'rgba(30,30,44,0.4)', -8, y + dy * 0.11, W + 16, dy * 0.07);
  }
  for (let j = 0; j <= bays; j++) {
    rect(c, 'rgba(30,30,44,0.32)', j * dx + dx * 0.05, 0, dx * 0.05, H - gh);
    rect(c, fin, j * dx - dx * 0.055, 0, dx * 0.11, H - gh);
  }
  shops(c, H - gh, W, gh, list || ['libros', 'door', 'farmacia'], rand, { pier: fin });
};

/** A painted two-storey house of the Lastarria quarter. */
export const casona = ({ bays, wall: tone, trim = '#fff6e6', seed = 4, list, ground = 0.44 }) => (c, W, H) => {
  const rand = mulberry(seed),
    gh = Math.round(H * ground),
    dx = W / bays,
    up = H - gh;
  wall(c, W, H, rand, tone);
  for (let j = 0; j < bays; j++) {
    const w = dx * 0.42,
      x = (j + 0.5) * dx - w / 2,
      y = up * 0.26,
      h = up * 0.62;
    // tall casements with louvred shutters, under a moulded head
    for (const s of [x - w * 0.46, x + w * 1.06]) {
      rect(c, '#3f6656', s, y, w * 0.4, h);
      for (let v = y + 3; v < y + h; v += 4.4) rect(c, 'rgba(230,250,230,0.25)', s + 1.5, v, w * 0.4 - 3, 1.3);
    }
    pane(c, x, y, w, h, rand, { frame: trim, bars: 2 });
    rect(c, trim, x - w * 0.3, y - up * 0.1, w * 1.6, up * 0.045);
    rect(c, 'rgba(50,40,44,0.3)', x - w * 0.26, y - up * 0.055, w * 1.5, 2);
    c.fillStyle = trim;
    c.beginPath();
    c.arc(x + w / 2, y - up * 0.095, w * 0.34, Math.PI, 0);
    c.fill();
  }
  for (const x of [0, W - 9]) for (let y = 0, i = 0; y < up; y += 15, i++) rect(c, trim, x ? x - (i % 2) * 5 : 0, y, 9 + (i % 2) * 5, 12);
  shops(c, up, W, gh, list, rand, { pier: tone });
  band(c, trim, up - 5, W, 7);
};
