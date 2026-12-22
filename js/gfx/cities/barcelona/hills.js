/**
 * What lies beyond Barcelona. paintSky() is the `backdrop` on the sky wall: a
 * clear midday sky, small clouds, and ships and sails on the line of the sea.
 * collserola() is a sharper panel in front of it: the wooded ridge with the
 * church and the wheel of Tibidabo, the needle of the Collserola tower, villas,
 * and the city climbing its foot. upperTown() paints the nearer streets below
 * them on a panel of their own. Uses kit.js, ground.js
 * and ../shared/sky.js.
 */
import { THREE, canvasTex, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { mix } from '../shared/shapes.js';
import { cloud } from '../shared/sky.js';
import { HORIZON } from './sea.js';

const css = (c) => '#' + c.getHexString();
const LEFT = -2.2,
  WIDTH = 50,
  HIGH = 5.4,
  PX = 4096;

export function paintSky(c, { w, h, sx, sy, unit }) {
  const rand = mulberry(404);
  const g = c.createLinearGradient(0, sy(1.2), 0, sy(12));
  g.addColorStop(0, '#d8f0fa');
  g.addColorStop(0.1, '#b6e0f8');
  g.addColorStop(0.32, '#74bdf2');
  g.addColorStop(1, '#2f86de');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (const [x, y, s] of [[-14.5, 5.0, 0.5], [-7.6, 4.5, 0.42], [-20, 6.4, 0.7], [1.2, 6.2, 0.55], [18.5, 5.0, 0.46], [27, 5.6, 0.6], [36, 5.2, 0.6], [10.4, 7.6, 0.7], [-3, 8.8, 0.8], [22, 9, 0.8], [6, 11, 0.7]]) cloud(c, sx(x), sy(y), unit * s, rand);
  // the far line of the sea, a little haze, ships and distant sails
  const y = sy(HORIZON + PAVE_H);
  const haze = c.createLinearGradient(0, y - unit * 0.5, 0, y);
  haze.addColorStop(0, 'rgba(236,248,252,0)');
  haze.addColorStop(1, 'rgba(236,248,252,0.8)');
  c.fillStyle = haze;
  c.fillRect(0, y - unit * 0.5, w, unit * 0.5);
  const ship = (x, s, hull) => {
    const [u, k] = [sx(x), unit * s];
    c.fillStyle = hull;
    c.beginPath();
    for (const [p, q] of [[-0.5, 0.1], [0.56, 0.1], [0.48, 0], [-0.46, 0]]) c.lineTo(u + p * k, y - q * k);
    c.fill();
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 3; i++) c.fillRect(u + (-0.38 + i * 0.05) * k, y - (0.15 + i * 0.05) * k, (0.7 - i * 0.14) * k, 0.05 * k);
    c.fillStyle = '#e0563c';
    c.fillRect(u + 0.02 * k, y - 0.32 * k, 0.09 * k, 0.09 * k);
  };
  ship(-10.6, 0.95, '#24507c');
  ship(-19.5, 0.8, '#3c5c74');
  ship(-4.6, 0.6, '#5c7c94');
  c.fillStyle = '#ffffff';
  for (const [x, s] of [[-13.4, 0.2], [-7.7, 0.15], [-15.8, 0.13], [-23, 0.2], [-6.3, 0.11]]) {
    c.beginPath();
    c.moveTo(sx(x), y);
    c.lineTo(sx(x) + unit * s * 0.1, y - unit * s * 1.4);
    c.lineTo(sx(x) + unit * s * 0.62, y);
    c.fill();
  }
}

const air = (tone, k) => css(mix(tone, '#a8cfe8', k));
// A house front `u` by `v` with its foot out of sight; `s` scales its details.
function dwelling({ rect, fill, rand }, x, y, u, v, haze, s = 1) {
  const tone = ['#f4e4c4', '#ecd0a0', '#fff4e0', '#e8b890', '#f0dcb8'][Math.floor(rand() * 5)];
  rect(x, y - 0.6, u, v + 0.6, air(tone, haze));
  rect(x + u * 0.8, y - 0.6, u * 0.2, v + 0.6, air(css(mix(tone, '#7c6c78', 0.3)), haze));
  for (let j = 0; j < 5; j++)
    for (let k = 0; k < Math.floor(u / (0.07 * s)); k++) {
      const [p, q] = [x + (0.018 + k * 0.07) * s, y + v - (0.075 + j * 0.082) * s];
      if (s > 1) rect(p - 0.008 * s, q - 0.006, 0.044 * s, 0.055 * s, air('#fff8ea', haze));
      rect(p, q, 0.028 * s, 0.045 * s, air(rand() < 0.2 ? '#4c8a6c' : '#5c6c80', haze));
      if (s > 1) rect(p - 0.008 * s, q - 0.004, 0.044 * s, 0.013 * s, air('#4c5460', haze));
    }
  if (rand() < 0.62) fill([[x - 0.015 * s, y + v], [x + u + 0.015 * s, y + v], [x + u - 0.03 * s, y + v + 0.05 * s], [x + 0.03 * s, y + v + 0.05 * s]], air('#d8643c', haze));
  else {
    rect(x - 0.01 * s, y + v, u + 0.02 * s, 0.018 * s, air('#fff8ea', haze));
    rect(x + u * 0.3, y + v + 0.018 * s, 0.05 * s, 0.045 * s, air('#f0dcb8', haze));
    rect(x + u * 0.28, y + v + 0.06 * s, 0.065 * s, 0.014 * s, air('#d8643c', haze));
  }
}

// ---------- the ridge ----------
const rise = (x, a, b) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const crest = (x) => 1.42 + rise(x, -1.6, 5.5) * (1.42 + 0.2 * Math.sin(x * 0.31 + 0.6) + 0.1 * Math.sin(x * 0.83) + 0.36 * Math.exp(-(((x - 12.6) / 2.6) ** 2)) + 0.62 * Math.exp(-(((x - 1.6) / 1.5) ** 2)));
const spur = (x) => 1.2 + rise(x, 0.4, 8) * (0.86 + 0.24 * Math.sin(x * 0.47 + 2) + 0.12 * Math.sin(x * 1.1));

function paint(c, w, h) {
  const U = w / WIDTH,
    X = (x) => (x - LEFT) * U,
    Y = (y) => h - y * U,
    rand = mulberry(512);
  const fill = (points, tone) => {
    c.fillStyle = tone;
    c.beginPath();
    for (const [x, y] of points) c.lineTo(X(x), Y(y));
    c.fill();
  };
  const rect = (x, y, u, v, tone) => {
    c.fillStyle = tone;
    c.fillRect(X(x), Y(y + v), u * U, v * U);
  };
  const ridge = (line, base) => {
    const pts = [];
    for (let x = LEFT; x <= LEFT + WIDTH; x += 0.12) pts.push([x, line(x)]);
    fill([[LEFT, 0], ...pts, [LEFT + WIDTH, 0]], base);
  };
  // every wooded slope is built from thousands of small crowns, lit on the left
  const wood = (line, n, size, haze, tones) => {
    const spots = Array.from({ length: n }, () => [LEFT + rand() * WIDTH, rand()]).sort((p, q) => p[1] - q[1]);
    for (const [x, k] of spots) {
      const top = line(x),
        y = top - k * 1.5,
        r = size * (0.7 + rand() * 0.7),
        fold = 0.5 + 0.5 * Math.sin(x * 1.9 + k * 3 + Math.sin(x * 0.7) * 2);
      if (top < 1.5) continue;
      c.fillStyle = air(css(mix(tones[0], tones[1], fold * 0.7)), haze);
      c.beginPath();
      c.ellipse(X(x), Y(y), r * U, r * 0.8 * U, 0, 0, 7);
      c.fill();
      c.fillStyle = air(css(mix(tones[1], tones[2], fold)), haze);
      c.beginPath();
      c.ellipse(X(x - r * 0.24), Y(y + r * 0.26), r * 0.62 * U, r * 0.44 * U, 0, 0, 7);
      c.fill();
    }
  };
  const back = (x) => crest(x + 7) * 0.96 + 0.12 * Math.sin(x * 0.5) - 0.12 - 1.2 * (1 - rise(x, 0.4, 5));
  ridge(back, air('#5c8c84', 0.55));
  tower(1.5);
  ridge(crest, air('#4a8452', 0.36));
  wood(crest, 5200, 0.085, 0.36, ['#2c6440', '#5c9a4c', '#9cc868']);
  temple(12.0);
  wheel(13.25);
  // the road to the summit and white villas among the pines
  c.strokeStyle = air('#ecdcb4', 0.3);
  c.lineWidth = 0.028 * U;
  c.beginPath();
  for (let x = 4.6; x < 12; x += 0.1) c.lineTo(X(x), Y(crest(x) - 0.75 + (x - 4.6) * 0.088 + 0.07 * Math.sin(x * 3)));
  c.stroke();
  ridge(spur, air('#4f8c4c', 0.24));
  wood(spur, 4200, 0.09, 0.24, ['#2f6c3c', '#5fa048', '#a8d064']);
  for (let i = 0; i < 90; i++) villa(LEFT + 3 + rand() * (WIDTH - 3), rand());
  // the upper town climbs the slope in tiers
  for (let row = 0; row < 9; row++) {
    const base = 1.6 - row * 0.2;
    for (let x = LEFT + 1.4 + rand(); x < LEFT + WIDTH; ) {
      const u = 0.16 + rand() * 0.26,
        v = 0.16 + rand() * 0.24,
        y = base * (0.4 + 0.6 * rise(x, -0.4, 6)) + rand() * 0.06;
      dwelling({ rect, fill, rand }, x, y, u, v, 0.34 - row * 0.03);
      x += u + (rand() < 0.2 ? 0.12 : 0.012);
    }
  }
  const mist = c.createLinearGradient(0, Y(0.6), 0, Y(2.6));
  mist.addColorStop(0, 'rgba(206,232,246,0.42)');
  mist.addColorStop(1, 'rgba(206,232,246,0)');
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = mist;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over';

  function villa(x, k) {
    const y = spur(x) - 0.1 - k * 0.5;
    if (y < 1.62) return;
    const s = 0.75 + rand() * 0.5;
    rect(x, y, 0.15 * s, 0.08 * s, air('#fff4e0', 0.14));
    rect(x + 0.09 * s, y, 0.045 * s, 0.12 * s, air('#f4e0bc', 0.14));
    fill([[x - 0.015, y + 0.08 * s], [x + 0.1 * s, y + 0.08 * s], [x + 0.08 * s, y + 0.115 * s], [x + 0.01, y + 0.115 * s]], air('#d8643c', 0.14));
    for (const u of [0.02, 0.06]) rect(x + u * s, y + 0.025 * s, 0.02 * s, 0.03 * s, '#5c6c80');
  }
  // Sagrat Cor: a crypt, a church of five spires, and Christ with open arms
  function temple(x) {
    const y = crest(x) - 0.06,
      stone = air('#f4e6cc', 0.1),
      shade = air('#c0a888', 0.12),
      dark = air('#6c5c58', 0.12);
    rect(x - 0.42, y, 0.84, 0.2, air('#d8b48c', 0.12));
    for (let i = 0; i < 7; i++) rect(x - 0.37 + i * 0.115, y + 0.03, 0.05, 0.1, dark);
    rect(x - 0.44, y + 0.2, 0.88, 0.025, stone);
    rect(x - 0.28, y + 0.22, 0.56, 0.32, stone);
    rect(x + 0.1, y + 0.22, 0.18, 0.32, shade);
    for (const u of [-0.17, 0, 0.17]) rect(x + u - 0.028, y + 0.3, 0.056, 0.17, dark);
    for (const [u, v, s] of [[-0.29, 0.66, 0.08], [0.29, 0.66, 0.08], [-0.16, 0.76, 0.075], [0.16, 0.76, 0.075]]) {
      rect(x + u - s / 2, y + 0.22, s, v - 0.24, stone);
      rect(x + u + s * 0.1, y + 0.22, s * 0.4, v - 0.24, shade);
      rect(x + u - 0.012, y + v - 0.16, 0.024, 0.09, dark);
      fill([[x + u - s * 0.66, y + v - 0.02], [x + u + s * 0.66, y + v - 0.02], [x + u, y + v + 0.18]], stone);
      fill([[x + u, y + v - 0.02], [x + u + s * 0.66, y + v - 0.02], [x + u, y + v + 0.18]], shade);
    }
    rect(x - 0.075, y + 0.5, 0.15, 0.36, stone);
    rect(x + 0.02, y + 0.5, 0.055, 0.36, shade);
    rect(x - 0.018, y + 0.6, 0.036, 0.16, dark);
    fill([[x - 0.09, y + 0.86], [x + 0.09, y + 0.86], [x + 0.03, y + 1.04], [x - 0.03, y + 1.04]], stone);
    const gold = '#d8a850';
    fill([[x - 0.024, y + 1.04], [x + 0.024, y + 1.04], [x + 0.014, y + 1.2], [x - 0.014, y + 1.2]], gold);
    rect(x - 0.075, y + 1.145, 0.15, 0.018, gold);
    rect(x - 0.012, y + 1.2, 0.024, 0.028, gold);
  }
  // the old wheel, its cabins in many colours, and the red aeroplane ride
  function wheel(x) {
    const y = crest(x) + 0.3,
      r = 0.29;
    c.strokeStyle = '#fbf4e8';
    c.lineWidth = 0.016 * U;
    for (const q of [r, r * 0.86]) {
      c.beginPath();
      c.arc(X(x), Y(y), q * U, 0, 7);
      c.stroke();
    }
    c.lineWidth = 0.008 * U;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 8;
      c.beginPath();
      c.moveTo(X(x - r * Math.cos(a)), Y(y - r * Math.sin(a)));
      c.lineTo(X(x + r * Math.cos(a)), Y(y + r * Math.sin(a)));
      c.stroke();
    }
    fill([[x - 0.17, y - 0.36], [x - 0.14, y - 0.36], [x + 0.012, y], [x - 0.012, y]], '#e8dcc8');
    fill([[x + 0.17, y - 0.36], [x + 0.14, y - 0.36], [x - 0.012, y], [x + 0.012, y]], '#e8dcc8');
    for (let i = 0; i < 16; i++) rect(x + r * Math.cos((i * Math.PI) / 8) - 0.021, y + r * Math.sin((i * Math.PI) / 8) - 0.042, 0.042, 0.042, ['#e0402f', '#f4b92c', '#2c8ac0', '#4aa860'][i % 4]);
    rect(x + 0.62, crest(x) - 0.1, 0.022, 0.36, '#e0402f');
    fill([[x + 0.42, crest(x) + 0.2], [x + 0.86, crest(x) + 0.26], [x + 0.86, crest(x) + 0.285], [x + 0.42, crest(x) + 0.225]], '#e0402f');
    fill([[x + 0.38, crest(x) + 0.13], [x + 0.52, crest(x) + 0.14], [x + 0.55, crest(x) + 0.18], [x + 0.4, crest(x) + 0.18]], '#f4f0e8');
  }
  // the Collserola tower: a needle, its pod of thirteen decks and its stays
  function tower(x) {
    const y = crest(x) - 0.1,
      pale = '#f4f8fa';
    c.strokeStyle = 'rgba(244,250,252,0.75)';
    c.lineWidth = 0.007 * U;
    for (const [u, v] of [[-0.42, 0.62], [0.42, 0.62], [-0.3, 1.0], [0.3, 1.0]]) {
      c.beginPath();
      c.moveTo(X(x + u), Y(y));
      c.lineTo(X(x), Y(y + v));
      c.stroke();
    }
    rect(x - 0.026, y, 0.052, 1.0, pale);
    rect(x + 0.006, y, 0.02, 1.0, '#b8c8d0');
    for (let i = 0; i < 7; i++) {
      const u = 0.1 + 0.035 * Math.sin((i / 6) * Math.PI);
      rect(x - u, y + 0.56 + i * 0.052, u * 2, 0.034, i % 2 ? '#dce8ee' : pale);
      rect(x - u, y + 0.555 + i * 0.052, u * 2, 0.012, '#7c94a4');
    }
    rect(x - 0.015, y + 1.0, 0.03, 0.28, '#e0563c');
    rect(x - 0.012, y + 1.07, 0.024, 0.07, pale);
    rect(x - 0.012, y + 1.2, 0.024, 0.07, pale);
    rect(x - 0.005, y + 1.28, 0.01, 0.2, '#c8d4da');
  }
}

// The streets of Gràcia between the Eixample and the hills: tiers of houses
// with cypresses and round trees among them, painted on a panel of their own.
const TOWN = { left: -0.4, width: 44, high: 2.9 };
function paintTown(c, w, h) {
  const U = w / TOWN.width,
    rand = mulberry(1897),
    X = (x) => (x - TOWN.left) * U,
    Y = (y) => h - y * U;
  const rect = (x, y, u, v, tone) => {
    c.fillStyle = tone;
    c.fillRect(X(x), Y(y + v), u * U, v * U);
  };
  const fill = (points, tone) => {
    c.fillStyle = tone;
    c.beginPath();
    for (const [x, y] of points) c.lineTo(X(x), Y(y));
    c.fill();
  };
  for (let row = 0; row < 8; row++) {
    const haze = 0.32 - row * 0.03,
      base = 2.02 - row * 0.24;
    for (let i = 0; i < 46; i++) {
      // crowns stand between this tier and the last
      const x = TOWN.left + rand() * TOWN.width,
        r = 0.1 + rand() * 0.09,
        y = base + 0.16 + rand() * 0.18;
      if (x < 0.5) continue;
      for (const [k, tone] of [[1, '#4c8a44'], [0.72, '#74ac4c'], [0.4, '#a4cc64']]) {
        c.fillStyle = air(tone, haze);
        c.beginPath();
        c.ellipse(X(x - (1 - k) * r * 0.5), Y(y + (1 - k) * r * 0.5), r * k * U, r * k * 0.95 * U, 0, 0, 7);
        c.fill();
      }
      rect(x - r, y - 0.7, r * 2, 0.7, air('#4c8a44', haze));
    }
    for (let x = TOWN.left + rand() * 0.4; x < TOWN.left + TOWN.width; ) {
      const u = 0.32 + rand() * 0.4,
        v = 0.12 + rand() * 0.3;
      dwelling({ rect, fill, rand }, x, base * rise(x, -2.4, 1.6), u, v, haze, 1.7);
      x += u + (rand() < 0.22 ? 0.2 : 0.015);
    }
  }
}
export function upperTown(z) {
  const map = canvasTex(PX, Math.round((PX / TOWN.width) * TOWN.high), paintTown);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(TOWN.width, TOWN.high), new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, fog: false, toneMapped: false }));
  panel.position.set(TOWN.left + TOWN.width / 2, TOWN.high / 2, z);
  return panel;
}

export function collserola(z) {
  const map = canvasTex(PX, Math.round((PX / WIDTH) * HIGH), paint);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(WIDTH, HIGH), new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, toneMapped: false }));
  panel.position.set(LEFT + WIDTH / 2, HIGH / 2, z);
  panel.renderOrder = -1;
  return panel;
}
