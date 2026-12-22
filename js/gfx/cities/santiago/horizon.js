/**
 * What lies behind Santiago. paintMorning() paints the sky wall: washed blue air
 * after the rain, threads of high cloud, the far cordillera, the nearer wall of
 * the Andes, their green foothills and the mist of the valley. farCity() returns
 * strips that stand between the wall and the skyline, one behind the other: low
 * roofs, blocks of flats, small towers and trees that pale with distance.
 * Uses kit.js and ./andes.js.
 */
import { THREE, canvasTex, mulberry } from '../../kit.js';
import { mix } from '../shared/shapes.js';
import { crest, range } from './andes.js';

// A thread of ice cloud, drawn out by the wind.
function cirrus(c, o, x, y, long, thick, alpha, rand) {
  const { sx, sy, unit } = o;
  for (let i = 0; i < 46; i++) {
    const t = rand() - 0.5,
      r = unit * thick * (0.2 + rand() * 0.42) * (1.1 - Math.abs(t) * 1.5);
    if (r < 1) continue;
    c.save();
    c.translate(sx(x + t * long), sy(y + t * long * 0.07 + (rand() - 0.5) * thick * 1.6 + 0.25 * Math.sin(t * 7)));
    c.rotate(-0.07 - rand() * 0.1);
    c.scale(7 + rand() * 9, 1);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(255,255,255,${alpha})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(-r, -r, 2 * r, 2 * r);
    c.restore();
  }
}

export function paintMorning(c, o) {
  const { w, h, sy, sx, unit } = o,
    rand = mulberry(9091);
  const g = c.createLinearGradient(0, sy(1.4), 0, sy(9));
  for (const [at, tone] of [[0, '#d8ecfb'], [0.25, '#a4d0f5'], [0.6, '#5fa6e8'], [1, '#2f7fd6']]) g.addColorStop(at, tone);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (const [x, y, l, t, a] of [[-27, 4.9, 15, 0.2, 0.2], [-9, 5.5, 12, 0.17, 0.2], [4.5, 4.35, 8, 0.12, 0.2], [13, 5.6, 13, 0.18, 0.18], [31, 5.1, 14, 0.2, 0.2], [45, 5.8, 13, 0.2, 0.18], [2, 7.6, 24, 0.3, 0.16], [27, 8.4, 24, 0.3, 0.14], [-24, 8.8, 20, 0.3, 0.14], [8, 11, 30, 0.4, 0.12]]) cirrus(c, o, x, y, l, t, a, rand);
  range(c, o, {
    seed: 3, base: 0.72, scale: 1.7, cut: 0.6, lift: 0.45, snow: 0.8, air: '#b6d4f2', veil: 0.3, mist: 1.7,
    skyline: crest([[-42, 2.7], [-34, 3.05], [-27, 2.5], [-20, 3.1], [-13, 2.6], [-7.5, 3.25], [-2, 2.6], [1.5, 2.3], [4.2, 1.45], [7, 2.2], [12, 2.8], [16.5, 3.3], [21, 2.7], [27, 3.2], [34, 2.6], [41, 3.0], [55, 2.7]]),
    tones: ['#9aa0cc', '#6472b0', '#ffffff', '#a9c4ec', '#7c8fc0'],
  });
  range(c, o, {
    seed: 11, base: 0.42, scale: 1.25, cut: 0.7, lift: 0.45, snow: 1.42, air: '#a9c6ea', veil: 0.08, mist: 1.2,
    skyline: crest([[-42, 2.5], [-36, 2.25], [-30, 2.85], [-24, 2.35], [-18, 2.8], [-12.5, 2.25], [-9, 2.7], [-4, 2.95], [0, 2.4], [4.3, 1.3], [8, 2.05], [11.5, 2.75], [14.5, 2.4], [19, 3.0], [23.5, 2.5], [29, 3.0], [35, 2.4], [42, 2.85], [55, 2.4]]),
    tones: ['#8d92c0', '#46549a', '#ffffff', '#8fb0e2', '#5f7bab'],
  });
  // the precordillera: bare folds, green after the rain
  range(c, o, {
    seed: 29, base: -0.15, scale: 0.75, cut: 0.62, lift: 0.3, snow: 9, air: '#a9c6e6', veil: 0.3, mist: 0.8,
    skyline: crest([[-42, 1.0], [-37, 1.35], [-31, 0.9], [-26, 1.4], [-20, 0.95], [-15, 1.3], [-10.5, 0.85], [-6, 1.2], [-1, 0.9], [4, 1.05], [9, 0.8], [13, 1.25], [17.5, 0.9], [22, 1.35], [27, 0.95], [32, 1.3], [38, 0.9], [44, 1.3], [55, 1.0]]),
    tones: ['#8fa88e', '#4f6f86', '#ffffff', '#a9c4ec', '#6f9486'],
  });
  c.fillStyle = '#a9c6e6';
  c.fillRect(0, sy(-0.13), w, h);
  // flat scarves of mist where the valley meets the hills
  for (let i = 0; i < 90; i++) {
    const [x, y, r] = [rand() * 96 - 41, 0.32 + rand() * 1.0, 0.1 + rand() * 0.17];
    c.save();
    c.translate(sx(x), sy(y));
    c.scale(9 + rand() * 12, 1);
    const m = c.createRadialGradient(0, 0, 0, 0, 0, r * unit);
    m.addColorStop(0, `rgba(222,237,251,${0.2 + rand() * 0.2})`);
    m.addColorStop(1, 'rgba(222,237,251,0)');
    c.fillStyle = m;
    c.fillRect(-r * unit, -r * unit, 2 * r * unit, 2 * r * unit);
    c.restore();
  }
}

// ---------- the valley ----------
const LEFT = -33.5,
  WIDE = 80,
  HIGH = 2.4,
  PX = 4096,
  UNIT = PX / WIDE,
  // [z, haze, height of the buildings]
  STRIPS = [[-18.6, 0.8, 0.75], [-16.2, 0.66, 0.85], [-13.7, 0.5, 0.95], [-11.2, 0.34, 1.05], [-9.0, 0.2, 1.15]];
const WALLS = ['#f0e4d0', '#d9b99a', '#e8d8c8', '#c98f72', '#dfe4e6', '#f4eee2', '#d8c4a4', '#b9c8d0'],
  ROOFS = ['#b0583e', '#c26e4e', '#9a5444', '#b7b0a6', '#8c98a4'],
  AIR = '#a4c4e8';

function strip(c, W, H, haze, tall, rand) {
  const tone = (hex, k = 0) => '#' + mix(hex, AIR, Math.min(1, haze + k)).getHexString();
  const rect = (hex, x, y, w, h) => {
    c.fillStyle = hex;
    c.fillRect(x, H - y - h, w, h);
  };
  const house = (x, w, h, y0) => {
    const front = WALLS[Math.floor(rand() * WALLS.length)],
      roof = ROOFS[Math.floor(rand() * ROOFS.length)],
      top = 5 + rand() * 4;
    rect(tone(front), x, y0, w, h);
    rect(tone('#4a4a64', 0.32), x + w * 0.88, y0, w * 0.12, h);
    // the roof leans away from us
    c.fillStyle = tone(roof);
    c.beginPath();
    c.moveTo(x - 1, H - y0 - h);
    c.lineTo(x + w + 1, H - y0 - h);
    c.lineTo(x + w - 2, H - y0 - h - top);
    c.lineTo(x + 2, H - y0 - h - top);
    c.fill();
    rect(tone('#ffffff', 0.1), x, y0 + h - 1, w, 1.2);
    for (let v = 4; v < h - 4; v += 6.4) for (let u = 3; u < w * 0.84 - 3; u += 5.4) if (rand() < 0.82) rect(rand() < 0.1 ? tone('#fff0c0') : tone('#3f5874', 0.12), x + u, y0 + v, 2.8, 3.4);
    if (h > 40 && rand() < 0.6) rect(tone('#e8e2d6'), x + w * 0.3, y0 + h + top * 0.5, w * 0.3, 6);
  };
  const crown = (x, y, r) => {
    const base = ['#3f7440', '#5a8c44', '#6f9c4c', '#c09a3c'][Math.floor(rand() * 3.25)];
    c.fillStyle = tone(base);
    c.beginPath();
    c.arc(x, H - y, r, 0, 7);
    c.fill();
    c.fillStyle = tone('#a9c86a', 0.05);
    c.beginPath();
    c.arc(x - r * 0.3, H - y - r * 0.32, r * 0.52, 0, 7);
    c.fill();
  };
  rect(tone('#6d8c5c'), 0, 0, W, tall * UNIT * 0.42);
  for (const [row, scale] of [[0.34, 1], [0.16, 0.8], [0, 0.62]])
    for (let x = -10; x < W; ) {
      const flat = rand(),
        w = 14 + rand() * 24,
        h = tall * UNIT * scale * (flat < 0.16 ? 0.75 + rand() * 0.3 : 0.2 + rand() * 0.24);
      house(x, flat < 0.16 ? 13 + rand() * 9 : w, h, row * tall * UNIT);
      x += w * (0.75 + rand() * 0.7);
      for (let k = 0; k < 3; k++) if (rand() < 0.72) crown(x - rand() * 16, row * tall * UNIT + 5 + rand() * 6, 4 + rand() * 4);
    }
  // mist lies along the streets
  const g = c.createLinearGradient(0, H - tall * UNIT, 0, H);
  g.addColorStop(0, 'rgba(178,206,238,0)');
  g.addColorStop(1, `rgba(178,206,238,${0.2 + haze * 0.5})`);
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'source-over';
}

export function farCity() {
  const n = STRIPS.length,
    each = Math.floor(HIGH * UNIT),
    pos = [],
    uv = [];
  const map = canvasTex(PX, each * n, (c) => {
    const rand = mulberry(88);
    STRIPS.forEach(([, haze, tall], i) => {
      c.save();
      c.translate(0, i * each);
      c.beginPath();
      c.rect(0, 0, PX, each);
      c.clip();
      strip(c, PX, each, haze, tall, rand);
      c.restore();
    });
  });
  STRIPS.forEach(([z], i) => {
    const [x0, x1, v1, v0] = [LEFT, LEFT + WIDE, 1 - (i * each + 1) / (each * n), 1 - ((i + 1) * each) / (each * n)];
    for (const [x, y, u, v] of [[x0, 0, 0, v0], [x1, 0, 1, v0], [x1, HIGH, 1, v1], [x0, 0, 0, v0], [x1, HIGH, 1, v1], [x0, HIGH, 0, v1]]) {
      pos.push(x, y, z);
      uv.push(u, v);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, toneMapped: false, depthWrite: false }));
  mesh.name = 'far city';
  mesh.renderOrder = -1;
  return mesh;
}
