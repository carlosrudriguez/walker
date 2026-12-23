/**
 * The far side of the valley, painted sharply on two panels in front of the sky
 * wall: Iztaccíhuatl, the sleeping woman, with her head on the left; the cone of
 * Popocatépetl; the lower sierras; and the endless city fading into the haze
 * (./farcity.js). Snow and rock are shaded pixel by pixel in the light of the
 * setting sun. farValley() returns the panels, smoke() the moving puffs at the
 * crater. Uses kit.js.
 */
import { THREE, canvasTex, col, mulberry } from '../../kit.js';
import { farPanels } from '../shared/far-city.js';
import { farCity } from './farcity.js';

export const CRATER = [12.3, 4.02]; // on the sky wall
export const LEFT = -29,
  WIDTH = 71;
const HIGH = 4.3;

// Smooth curve through points, for the ridges.
const ridge = (pts) => (x) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [x0, a] = pts[i - 1],
      [x1, e] = pts[i];
    if (x > x1) continue;
    const t = (x - x0) / (x1 - x0);
    return a + (e - a) * (t * 0.45 + t * t * (3 - 2 * t) * 0.55);
  }
  return pts[pts.length - 1][1];
};
// Head, neck, breast, belly, knees and feet.
const IZTA = ridge([[-6.4, 0.5], [-4.6, 1.05], [-3.0, 1.55], [-2.0, 2.12], [-1.35, 2.42], [-0.75, 2.36], [-0.3, 2.0], [0.3, 1.86], [1.2, 2.0], [2.4, 2.45], [3.8, 2.95], [5.0, 3.32], [5.8, 3.42], [6.5, 3.3], [7.1, 2.92], [7.7, 2.78], [8.5, 2.9], [9.1, 2.72], [9.8, 2.2], [10.6, 1.75], [12, 1.3], [14, 0.7]]);
const half = ridge([[0, 0.27], [0.25, 0.42], [0.6, 0.68], [1.1, 1.1], [1.6, 1.62], [2.2, 2.45], [2.8, 3.55], [3.3, 5.0], [4.1, 8]]); // of the cone, by depth below the rim
const SIERRA = (x) => 1.25 + 0.34 * Math.sin(x * 0.27 + 1) + 0.18 * Math.sin(x * 0.71) + 0.07 * Math.sin(x * 1.9 + 2) + 0.55 * Math.exp(-(((x + 17) / 4.2) ** 2)) + 0.3 * Math.exp(-(((x - 30) / 5) ** 2));

const noise = (a) => Math.sin(a) * 0.5 + Math.sin(a * 2.31 + 1.7) * 0.3 + Math.sin(a * 5.13 + 0.6) * 0.2;
// The same, without a rhythm: for the edge of the snow and the ribs of rock.
const TABLE = (() => {
  const rand = mulberry(77);
  return Array.from({ length: 256 }, () => rand() * 2 - 1);
})();
const wander = (x) => {
  const i = Math.floor(x),
    t = x - i,
    k = t * t * (3 - 2 * t);
  return TABLE[i & 255] * (1 - k) + TABLE[(i + 1) & 255] * k;
};
const tone = (hex) => {
  const c = col(hex).clone().convertLinearToSRGB();
  return [c.r * 255, c.g * 255, c.b * 255];
};
const ROCK = ['#5c4a86', '#d0869a'].map(tone),
  SNOW = ['#a99be0', '#fff2e0'].map(tone),
  WOOD = ['#5e4e84', '#a87498'].map(tone),
  HAZE = tone('#ffb684');
const clamp = (k) => Math.max(0, Math.min(1, k));

// What the ridges need to know about a column of pixels, whatever its height.
const column = (x) => ({
  x,
  rim: CRATER[1] - 0.05 * noise(x * 9) - 0.12 * Math.exp(-(((x - CRATER[0] - 0.02) / 0.12) ** 2)),
  near: Math.abs(x - CRATER[0]) < 8.3, // the cone is never wider
  top: IZTA(x) + 0.035 * noise(x * 6.3) + 0.018 * noise(x * 17),
  low: SIERRA(x) + 0.03 * noise(x * 5),
  slope: (IZTA(x + 0.18) - IZTA(x - 0.18)) / 0.36,
  snowline: 1.8 + 0.22 * wander(x * 4.1 + 9),
  cover: [0.44 * wander(x * 1.9 + 40), 0.26 * wander(x * 5.3), 0.1 * wander(x * 16)],
});

/** Paints one pixel of the mountains into `data` at `o`; the sky stays clear. */
function mountain(at, y, bulge, haze, grain, data, o) {
  const { x, top, low, slope } = at,
    down = at.rim - y,
    cone = at.near && down > 0 ? (x - CRATER[0]) / (half(down) * bulge) : 2;
  let pair = ROCK, snow = false, light, k;
  if (Math.abs(cone) < 1) {
    const gully = noise(cone * 15 + 0.5 * Math.sin(y * 3)) * Math.min(1, down * 1.6);
    k = light = 0.5 + 0.42 * Math.sin(cone * 1.35) + gully * 0.34 + grain;
    snow = down < 0.95 + 0.42 * noise(cone * 11 + 2) + 0.15 * noise(cone * 29) - 0.12 * cone;
  } else {
    if (y < top) {
      const d = top - y;
      k = light = 0.5 - slope * 0.42 + (wander(x * 3.1 + d * 1.6 * Math.max(-1, Math.min(1, slope * 3))) * 0.6 + wander(x * 8.3 + d * 3) * 0.3) * 0.5 * Math.min(1, d * 4 + 0.3) + grain;
      snow = y > at.snowline && d < 0.36 + at.cover[0] + at.cover[1] + at.cover[2] + (top - 2.4) * 0.42;
    } else if (y < low) {
      k = light = 0.45 + noise(x * 3 + (low - y) * 4) * 0.4 + grain;
      pair = WOOD;
    } else return;
    if (y < low && y > low - 0.03) light += 0.1;
  }
  if (snow) {
    pair = SNOW;
    k = light * 1.12;
  }
  k = clamp(k);
  for (let i = 0; i < 3; i++) {
    const v = pair[0][i] + (pair[1][i] - pair[0][i]) * k;
    data[o + i] = v + (HAZE[i] - v) * haze;
  }
  data[o + 3] = 255;
}

function paint(p) {
  const { c, w, h, U, from } = p,
    fine = 0.55, // the mountains are shaded at about half size
    [mw, mh] = [Math.round(w * fine), Math.round(h * fine)],
    cv = document.createElement('canvas'),
    rand = mulberry(9);
  cv.width = mw;
  cv.height = mh;
  const m = cv.getContext('2d'),
    img = m.createImageData(mw, mh);
  const columns = Array.from({ length: mw }, (_, i) => column(from + i / fine / U));
  for (let j = 0; j < mh; j++) {
    const y = HIGH - (j + 0.5) / fine / U,
      bulge = 1 + 0.03 * noise(y * 7),
      haze = clamp(0.2 + 0.72 * Math.pow(Math.max(0, 1 - y / 2.5), 1.5));
    for (let i = 0; i < mw; i++) mountain(columns[i], y, bulge, haze, (rand() - 0.5) * 0.09, img.data, (j * mw + i) * 4);
  }
  m.putImageData(img, 0, 0);
  c.imageSmoothingQuality = 'high';
  c.drawImage(cv, 0, 0, w, h);
  farCity(p);
}

export const farValley = (z) => farPanels({ left: LEFT, width: WIDTH, high: HIGH }, z, paint);

/** Fresh smoke rolling out of the crater; each puff grows, drifts and fades. */
export function smoke(z) {
  const map = canvasTex(128, 128, (c, w) => {
    const rand = mulberry(5);
    for (let i = 0; i < 26; i++) {
      const a = rand() * 6.3,
        r = Math.sqrt(rand()) * w * 0.27,
        [x, y, s] = [w / 2 + r * Math.cos(a), w / 2 + r * Math.sin(a), w * (0.1 + rand() * 0.13)],
        g = c.createRadialGradient(x, y, 0, x, y, s);
      g.addColorStop(0, y < w / 2 ? 'rgba(255,238,222,.5)' : 'rgba(222,160,180,.5)');
      g.addColorStop(1, 'rgba(240,190,190,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
    }
  });
  // one quad per puff; its strength travels in the vertex colour's alpha
  const n = 9,
    plane = new THREE.PlaneGeometry(1, 1),
    g = new THREE.BufferGeometry(),
    position = new Float32Array(n * 18),
    colour = new Float32Array(n * 24).fill(1),
    uv = new Float32Array(n * 12),
    corners = [...plane.index.array].map((k) => [plane.attributes.position.getX(k), plane.attributes.position.getY(k), plane.attributes.uv.getX(k), plane.attributes.uv.getY(k)]);
  plane.dispose();
  for (let i = 0; i < n; i++) corners.forEach(([, , u, v], k) => uv.set([u, v], (i * 6 + k) * 2));
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colour, 4));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const object = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  object.frustumCulled = false;
  const update = (t) => {
    for (let i = 0; i < n; i++) {
      const k = (t * 0.03 + i / n) % 1,
        s = 0.16 + k * 1.05,
        x = CRATER[0] + 0.03 + k * 0.75 + k * k * 1.7,
        y = CRATER[1] + 0.02 + k * 1.15 - k * k * 0.3,
        turn = i * 1.7 + k * 0.9,
        [c, sn] = [Math.cos(turn) * s, Math.sin(turn) * s];
      corners.forEach(([u, v], j) => {
        position.set([x + u * c - v * sn, y + (u * sn + v * c) * 0.85, z + i * 0.0006], (i * 6 + j) * 3);
        colour[(i * 6 + j) * 4 + 3] = Math.min(1, k * 9) * Math.pow(1 - k, 1.3);
      });
    }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  };
  update(0);
  return { object, update };
}
