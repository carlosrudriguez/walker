// Top-down vehicle sprites. Every vehicle is drawn facing right in a local
// frame (x from 0 to its length, y centred on the lane) and mirrored for
// left-moving lanes.

import { VTYPES } from './world.js';

const GLASS = '#22303c';
const TYRE = '#1c1f23';
const SKIN = ['#f1c9a5', '#d9a47a', '#a8744f', '#7a4f33'];
const SHIRTS = ['#e4572e', '#2f7fc1', '#3fae5a', '#f6c81f', '#8a5bd1', '#f4f4f4', '#e6398b', '#2f3640'];
const SCOOTERS = ['#7fc7b8', '#e8c95a', '#d9534f', '#f4f1e6', '#6fa8d8', '#ef9a9a', '#2f3640'];
const MOTOTAXI = ['#d9432f', '#2f7fc1', '#f6c81f', '#3aa35a', '#f08a24'];

function rr(c, x, y, w, h, r, col) {
  c.fillStyle = col;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

function pick(list, v) {
  return list[Math.min(list.length - 1, (v * list.length) | 0)];
}

function shadow(c, L, H, r) {
  rr(c, 2, -H / 2 + 5, L, H, r, 'rgba(0,0,0,0.22)');
}

function wheels(c, L, H, xs) {
  c.fillStyle = TYRE;
  for (const x of xs) {
    c.fillRect(x * L - 6, -H / 2 - 2, 12, 5);
    c.fillRect(x * L - 6, H / 2 - 3, 12, 5);
  }
}

function lights(c, L, H) {
  c.fillStyle = '#fff3b0';
  c.fillRect(L - 4, -H / 2 + 4, 4, 7);
  c.fillRect(L - 4, H / 2 - 11, 4, 7);
  c.fillStyle = '#e03a2f';
  c.fillRect(0, -H / 2 + 4, 3, 7);
  c.fillRect(0, H / 2 - 11, 3, 7);
}

function car(c, L, H, body, roof, opts = {}) {
  shadow(c, L, H, 12);
  wheels(c, L, H, [0.2, 0.76]);
  rr(c, 0, -H / 2, L, H, 12, body);
  if (opts.hood) {
    rr(c, L * 0.7, -H / 2, L * 0.3, H, [0, 12, 12, 0], opts.hood);
    rr(c, 0, -H / 2, L * 0.2, H, [12, 0, 0, 12], opts.hood);
  }
  if (opts.doors) {
    c.fillStyle = opts.doors;
    c.fillRect(L * 0.3, -H / 2, L * 0.38, 6);
    c.fillRect(L * 0.3, H / 2 - 6, L * 0.38, 6);
  }
  rr(c, L * 0.22, -H / 2 + 5, L * 0.52, H - 10, 8, GLASS);
  rr(c, L * 0.34, -H / 2 + 7, L * 0.27, H - 14, 5, roof);
  c.fillStyle = 'rgba(255,255,255,0.16)';
  c.fillRect(L * 0.34, -H / 2 + 7, L * 0.27, 4);
  if (opts.sign) rr(c, L * 0.43, -6, 9, 12, 2, opts.sign);
  lights(c, L, H);
}

function beetle(c, L, H, body) {
  shadow(c, L, H, H / 2);
  wheels(c, L, H, [0.22, 0.76]);
  rr(c, 0, -H / 2 + 2, L, H - 4, H / 2, body);
  c.fillStyle = body;
  for (const x of [0.22, 0.76]) {
    c.beginPath();
    c.ellipse(x * L, -H / 2 + 5, 12, 6, 0, 0, Math.PI * 2);
    c.ellipse(x * L, H / 2 - 5, 12, 6, 0, 0, Math.PI * 2);
    c.fill();
  }
  rr(c, L * 0.26, -H / 2 + 8, L * 0.48, H - 16, 12, GLASS);
  rr(c, L * 0.36, -H / 2 + 10, L * 0.26, H - 20, 9, body);
  c.fillStyle = 'rgba(255,255,255,0.2)';
  c.beginPath();
  c.ellipse(L * 0.84, 0, 6, 12, 0, 0, Math.PI * 2);
  c.fill();
  lights(c, L, H);
}

function van(c, L, H, th) {
  shadow(c, L, H, 8);
  wheels(c, L, H, [0.18, 0.78]);
  rr(c, 0, -H / 2, L, H, 8, th.body);
  rr(c, 4, -H / 2 + 4, L * 0.72, H - 8, 5, th.roof);
  c.fillStyle = th.stripe;
  c.fillRect(4, -3, L * 0.72, 6);
  rr(c, L * 0.78, -H / 2 + 5, L * 0.12, H - 10, 4, GLASS);
  lights(c, L, H);
}

function busBody(c, x, L, H, th) {
  rr(c, x, -H / 2, L, H, 7, th.body);
  rr(c, x + 5, -H / 2 + 5, L - 16, H - 10, 5, th.roof);
  c.fillStyle = th.stripe;
  c.fillRect(x + 5, -H / 2 + 5, L - 16, 4);
  c.fillRect(x + 5, H / 2 - 9, L - 16, 4);
  c.fillStyle = 'rgba(0,0,0,0.14)';
  for (let hx = x + 22; hx < x + L - 40; hx += 46) c.fillRect(hx, -8, 20, 16);
}

function bus(c, L, H, th) {
  shadow(c, L, H, 7);
  wheels(c, L, H, [0.14, 0.82]);
  busBody(c, 0, L, H, th);
  rr(c, L - 10, -H / 2 + 5, 6, H - 10, 3, GLASS);
  if (th.double) {
    c.fillStyle = th.stripe;
    c.fillRect(L * 0.3, -2, L * 0.34, 4);
  }
  lights(c, L, H);
}

function artic(c, L, H, th) {
  shadow(c, L, H, 7);
  wheels(c, L, H, [0.1, 0.42, 0.66, 0.9]);
  rr(c, L * 0.5, -H / 2 + 5, L * 0.08, H - 10, 2, '#3a3d42');
  c.fillStyle = '#55595f';
  for (let k = 0; k < 4; k++) c.fillRect(L * 0.505 + k * (L * 0.018), -H / 2 + 5, 2, H - 10);
  busBody(c, 0, L * 0.51, H, th);
  busBody(c, L * 0.57, L * 0.43, H, th);
  rr(c, L - 10, -H / 2 + 5, 6, H - 10, 3, GLASS);
  lights(c, L, H);
}

function truck(c, L, H, v) {
  const cab = pick(['#d9534f', '#2f7fc1', '#f4f4f4', '#3fae5a', '#e8b53a'], v.variant);
  const box = pick(['#eef0f2', '#d9dde1', '#c9b28a', '#e8e2d2'], (v.variant * 7) % 1);
  shadow(c, L, H, 6);
  wheels(c, L, H, [0.12, 0.26, 0.84]);
  rr(c, 0, -H / 2, L * 0.72, H, 4, box);
  c.strokeStyle = 'rgba(0,0,0,0.14)';
  c.lineWidth = 1.5;
  for (let x = 14; x < L * 0.7; x += 18) {
    c.beginPath();
    c.moveTo(x, -H / 2 + 3);
    c.lineTo(x, H / 2 - 3);
    c.stroke();
  }
  rr(c, L * 0.75, -H / 2 + 2, L * 0.25, H - 4, 7, cab);
  rr(c, L * 0.86, -H / 2 + 6, L * 0.08, H - 12, 3, GLASS);
  lights(c, L, H);
}

function rider(c, x, T, shirt, skin, helmet) {
  c.fillStyle = shirt;
  c.beginPath();
  c.ellipse(x, 0, T * 0.13, T * 0.2, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = helmet || skin;
  c.beginPath();
  c.arc(x + T * 0.06, 0, T * 0.11, 0, Math.PI * 2);
  c.fill();
  if (!helmet) {
    c.fillStyle = 'rgba(60,40,30,0.75)';
    c.beginPath();
    c.arc(x + T * 0.03, 0, T * 0.095, 0, Math.PI * 2);
    c.fill();
  }
}

function bike(c, L, T, v, t) {
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath();
  c.ellipse(L / 2 + 2, 5, L / 2, 7, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = TYRE;
  c.fillRect(0, -1.5, L * 0.32, 3);
  c.fillRect(L * 0.68, -1.5, L * 0.32, 3);
  c.strokeStyle = pick(['#d9534f', '#2f3640', '#f4f4f4', '#3b82c4'], (v.variant * 5) % 1);
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(L * 0.16, 0);
  c.lineTo(L * 0.84, 0);
  c.moveTo(L * 0.8, -8);
  c.lineTo(L * 0.8, 8);
  c.stroke();
  // pedalling feet
  const s = Math.sin(t * 9 + v.variant * 20) * 3;
  c.fillStyle = '#39424d';
  c.fillRect(L * 0.44 + s, -11, 6, 4);
  c.fillRect(L * 0.44 - s, 7, 6, 4);
  rider(c, L * 0.46, T, pick(SHIRTS, v.variant), pick(SKIN, (v.variant * 3) % 1));
}

function cargo(c, L, T, v, t) {
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath();
  c.ellipse(L / 2 + 2, 5, L / 2, 9, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = TYRE;
  c.fillRect(0, -1.5, L * 0.24, 3);
  c.fillRect(L * 0.6, -15, L * 0.22, 3);
  c.fillRect(L * 0.6, 12, L * 0.22, 3);
  rr(c, L * 0.52, -12, L * 0.44, 24, 4, '#b98a55');
  rr(c, L * 0.56, -8, L * 0.36, 16, 3, '#6b4a2c');
  c.fillStyle = pick(['#f6c81f', '#e4572e', '#7fc7b8'], v.variant);
  c.beginPath();
  c.arc(L * 0.74, 0, 5, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#2f3640';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(L * 0.1, 0);
  c.lineTo(L * 0.52, 0);
  c.stroke();
  const s = Math.sin(t * 8 + v.variant * 20) * 3;
  c.fillStyle = '#39424d';
  c.fillRect(L * 0.3 + s, -11, 6, 4);
  c.fillRect(L * 0.3 - s, 7, 6, 4);
  rider(c, L * 0.32, T, pick(SHIRTS, (v.variant * 9) % 1), pick(SKIN, (v.variant * 3) % 1));
}

function moto(c, L, T, v) {
  const col = pick(SCOOTERS, v.variant);
  c.fillStyle = 'rgba(0,0,0,0.22)';
  c.beginPath();
  c.ellipse(L / 2 + 2, 5, L / 2, 8, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = TYRE;
  c.fillRect(0, -2.5, L * 0.26, 5);
  c.fillRect(L * 0.76, -2.5, L * 0.24, 5);
  rr(c, L * 0.12, -7, L * 0.56, 14, 7, col);
  rr(c, L * 0.66, -9, L * 0.2, 18, 6, col);
  c.fillStyle = '#39424d';
  c.fillRect(L * 0.74, -12, 3, 24);
  c.fillStyle = '#fff3b0';
  c.fillRect(L * 0.88, -3, 4, 6);
  rider(c, L * 0.42, T, pick(SHIRTS, (v.variant * 11) % 1), SKIN[0], pick(['#f4f4f4', '#2f3640', '#d9534f', '#f6c81f', '#3b82c4'], (v.variant * 13) % 1));
}

function mototaxi(c, L, H, T, v) {
  const col = pick(MOTOTAXI, v.variant);
  shadow(c, L, H, 8);
  c.fillStyle = TYRE;
  c.fillRect(L * 0.84, -2.5, L * 0.16, 5);
  c.fillRect(L * 0.1, -H / 2 - 2, 12, 5);
  c.fillRect(L * 0.1, H / 2 - 3, 12, 5);
  c.fillStyle = '#39424d';
  c.fillRect(L * 0.82, -11, 3, 22);
  rider(c, L * 0.7, T, '#f4f4f4', SKIN[1]);
  rr(c, 0, -H / 2, L * 0.7, H, 8, col);
  rr(c, 4, -H / 2 + 4, L * 0.7 - 8, H - 8, 5, 'rgba(255,255,255,0.22)');
  c.fillStyle = 'rgba(0,0,0,0.25)';
  c.fillRect(L * 0.3, -H / 2 + 4, 3, H - 8);
  c.fillStyle = '#e03a2f';
  c.fillRect(0, -H / 2 + 4, 3, 6);
  c.fillRect(0, H / 2 - 10, 3, 6);
}

function ambulance(c, L, H, t) {
  shadow(c, L, H, 9);
  wheels(c, L, H, [0.18, 0.78]);
  rr(c, 0, -H / 2, L, H, 9, '#fbfbfb');
  c.fillStyle = '#e03a2f';
  c.fillRect(6, -H / 2 + 3, L * 0.66, 5);
  c.fillRect(6, H / 2 - 8, L * 0.66, 5);
  c.fillRect(L * 0.3, -9, 6, 18);
  c.fillRect(L * 0.3 - 6, -3, 18, 6);
  rr(c, L * 0.76, -H / 2 + 5, L * 0.13, H - 10, 4, GLASS);
  const on = Math.floor(t * 9) % 2 === 0;
  rr(c, L * 0.6, -13, 8, 11, 2, on ? '#5ad1ff' : '#1d5fae');
  rr(c, L * 0.6, 2, 8, 11, 2, on ? '#b3261e' : '#ff6a5a');
  c.fillStyle = on ? 'rgba(90,209,255,0.28)' : 'rgba(255,90,80,0.28)';
  c.beginPath();
  c.arc(L * 0.63, on ? -8 : 8, 16, 0, Math.PI * 2);
  c.fill();
  lights(c, L, H);
}

export function drawVehicle(c, v, dir, xPx, yPx, T, theme, t) {
  const L = v.len * T;
  const H = VTYPES[v.type].h * T;
  c.save();
  if (dir > 0) {
    c.translate(xPx, yPx);
  } else {
    c.translate(xPx + L, yPx);
    c.scale(-1, 1);
  }
  switch (v.type) {
    case 'car': {
      const col = pick(theme.cars, v.variant);
      car(c, L, H, col, col);
      break;
    }
    case 'taxi':
      car(c, L, H, theme.taxi.body, theme.taxi.roof, theme.taxi);
      break;
    case 'beetle':
      beetle(c, L, H, pick(theme.beetle || theme.cars, v.variant));
      break;
    case 'van':
      van(c, L, H, theme.van);
      break;
    case 'bus':
      bus(c, L, H, theme.bus);
      break;
    case 'artic':
      artic(c, L, H, theme.bus);
      break;
    case 'truck':
      truck(c, L, H, v);
      break;
    case 'bike':
      bike(c, L, T, v, t);
      break;
    case 'cargo':
      cargo(c, L, T, v, t);
      break;
    case 'moto':
      moto(c, L, T, v);
      break;
    case 'mototaxi':
      mototaxi(c, L, H, T, v);
      break;
    case 'express':
      ambulance(c, L, H, t);
      break;
  }
  c.restore();
}
