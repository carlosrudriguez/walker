/**
 * The Andes on a clear winter morning after rain, painted on the sky wall. Each
 * range is a real height field: buttresses and gullies run down from the crest,
 * the sun stands on the left, snow lies above an uneven line and slips off the
 * steep rock, and haze gathers at the foot. The field is walked from front to
 * back, column by column, so nearer spurs hide what lies behind them.
 * Called from ./horizon.js; needs only mulberry() of kit.js.
 */
import { mulberry } from '../../kit.js';

// ---------- noise ----------
const SIZE = 256,
  TABLE = (() => {
    const rand = mulberry(1541),
      t = new Float32Array(SIZE * SIZE);
    for (let i = 0; i < t.length; i++) t[i] = rand();
    return t;
  })();

// Smooth random height between the points of a lattice, 0 to 1.
function noise(x, y) {
  const i = Math.floor(x) | 0,
    j = Math.floor(y) | 0,
    f = x - i,
    g = y - j,
    p = (j & 255) << 8,
    q = ((j + 1) & 255) << 8,
    l = i & 255,
    r = (i + 1) & 255,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g);
  return (TABLE[p + l] * (1 - u) + TABLE[p + r] * u) * (1 - v) + (TABLE[q + l] * (1 - u) + TABLE[q + r] * u) * v;
}
// The same with sharp crests, for spurs of rock.
const ridge = (x, y) => 1 - Math.abs(2 * noise(x, y) - 1);
const step = (a, b, v) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

// The skyline of a range through [x, height] summits and saddles.
export function crest(points) {
  return (x) => {
    let i = 1;
    while (i < points.length - 1 && points[i][0] < x) i++;
    const [x0, a] = points[i - 1],
      [x1, b] = points[i],
      k = Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
    return a + (b - a) * (k * 0.45 + k * k * (3 - 2 * k) * 0.55);
  };
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const LIGHT = (() => {
  const v = [-0.86, 0.42, 0.3],
    l = Math.hypot(...v);
  return v.map((k) => k / l);
})();
const ROWS = 150,
  DEEP = 1.12, // the walk ends a little beyond the crest
  DEPTH = 4.4; // from the foot of a range to its crest, in scene units

/**
 * Paint one range. `skyline(x)` is its height above `base`, `cut` how deeply the
 * gullies bite, `scale` the width of its buttresses, `snow` the height of the
 * snow line. `tones` holds rock and snow in sun and shade; `air` and `veil` tint
 * the whole range, and `mist` fades its foot by that height.
 */
export function range(c, o, { skyline, seed, base, cut = 0.5, scale = 1, snow, tones, air, veil = 0, mist = 0.8, lift = 0.3 }) {
  const { w, sx, sy, unit } = o,
    x0 = -((sx(0) - 0) / unit), // scene x of the first pixel
    stride = w / Math.round(w),
    n = Math.round(w),
    H = new Float32Array((n + 1) * (ROWS + 1));
  // how far up its crest a range has climbed at each step of the walk
  const climbs = new Float64Array(ROWS + 1);
  for (let j = 0; j <= ROWS; j++) {
    const s = (j / ROWS) * DEEP;
    climbs[j] = s <= 1 ? 0.12 * s + 0.88 * step(-0.55, 1.12, s) ** 1.9 : 0.97 - (s - 1) * 4;
  }
  for (let i = 0; i <= n; i++) {
    const x = x0 + (i * stride) / unit,
      top = skyline(x);
    for (let j = 0; j <= ROWS; j++) {
      const s = (j / ROWS) * DEEP,
        z = s * DEPTH,
        // bend the lattice, so that no ridge runs straight
        a = (x + 0.9 * (noise(x * 0.5 + 9, z * 0.5 + seed) - 0.5)) / scale + seed * 7.3,
        b = (z + 0.9 * (noise(x * 0.5 + 40, z * 0.5 + seed + 5) - 0.5)) / scale + seed;
      // each finer set of ridges grows on the flanks of the one before
      let sum = 0,
        weight = 1;
      for (let k = 0, f = 0.42, size = 0.52; k < 5; k++, f *= 2.13, size *= 0.5) {
        const r = Math.pow(ridge(a * f + k * 17, b * f * 0.8 + k * 5), 1.35) * weight;
        sum += r * size;
        weight = Math.min(1, 0.25 + r * 1.35);
      }
      H[i * (ROWS + 1) + j] = top * climbs[j] * (1 - cut + cut * 1.55 * sum);
    }
  }
  const high = Math.ceil(unit * 6),
    image = new ImageData(n, high),
    px = image.data,
    [rockSun, rockShade, snowSun, snowShade, foot] = tones.map(rgb),
    sky = rgb(air),
    dz = (DEEP * DEPTH) / ROWS; // how far back one row lies, in scene units
  const colour = new Float64Array(3);
  for (let i = 0; i < n; i++) {
    let drawn = 0;
    const x = x0 + (i * stride) / unit;
    for (let j = 1; j <= ROWS; j++) {
      const at = i * (ROWS + 1) + j,
        h = H[at],
        s = (j / ROWS) * DEEP,
        rise = (h + lift * s) * unit;
      if (rise <= drawn) continue;
      const hx = ((H[at + ROWS + 1] - H[at - (i ? ROWS + 1 : 0)]) * unit) / ((i ? 2 : 1) * stride),
        hz = (h - H[at - 1]) / dz,
        l = 1 / Math.hypot(hx, 1, hz),
        // the gentle lower slopes are shaded as if they were steeper
        up = 0.42 + 0.3 * step(0.4, 1.6, h),
        lit = (-hx * LIGHT[0] + up * LIGHT[1] + hz * LIGHT[2]) / Math.hypot(hx, up, hz),
        // two clean tones with a soft edge, and a little modelling within each
        sun = step(0.0, 0.46, lit) * 0.84 + 0.16 * Math.max(0, lit),
        rough = noise(x * 6.5, s * 24 + seed) - 0.5,
        line = snow + 0.34 * (noise(x * 0.8, seed + 60) - 0.5) + 0.55 * rough + 0.3 * step(0.86, 0.42, l) - 0.2 * sun,
        white = step(line - 0.07, line + 0.07, h) * (1 - 0.8 * step(0.52, 0.36, l) * step(-0.1, 0.25, rough + 0.12));
      const low = step(0.95, 0.1, h),
        shade = 1 + 0.16 * rough;
      const deep = mist ? Math.min(1, veil + (1 - veil) * Math.pow(step(mist, 0, h + lift * s), 1.25)) : veil;
      const lowRock = 1 - low * 0.6,
        lowFoot = 0.82 + 0.28 * sun;
      for (let k = 0; k < 3; k++) {
        const rock = (rockShade[k] + (rockSun[k] - rockShade[k]) * sun) * lowRock + foot[k] * lowFoot * low * 0.6,
          ice = snowShade[k] + (snowSun[k] - snowShade[k]) * sun,
          v = rock * shade * (1 - white) + ice * white;
        colour[k] = v + (sky[k] - v) * deep;
      }
      for (let y = Math.floor(drawn); y < rise && y < high; y++) {
        const p = ((high - 1 - y) * n + i) * 4;
        px[p] = colour[0];
        px[p + 1] = colour[1];
        px[p + 2] = colour[2];
        px[p + 3] = Math.max(px[p + 3], 255 * Math.min(1, rise - y));
      }
      drawn = rise;
    }
  }
  const layer = document.createElement('canvas');
  layer.width = n;
  layer.height = high;
  layer.getContext('2d').putImageData(image, 0, 0);
  c.drawImage(layer, 0, sy(base) - high, w, high);
}
