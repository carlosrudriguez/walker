/**
 * The painted far city: two sharp, transparent panels side by side before the sky
 * wall, for the roofs, towers and trees that the coarse wall cannot show. A page
 * says what the panels cover and how far colours sink into the haze; each city
 * paints its own houses and landmarks on it. Uses kit.js and ./shapes.js.
 *
 * A page is { left, width, high, foot, air, leaves }, in scene units: `foot` is how
 * far the painting reaches below y = 0, `air` the colour of the haze, and `leaves`
 * four greens from dark to light for crowns().
 */
import { THREE, canvasTex, mulberry } from '../../kit.js';
import { mix } from './shapes.js';

const PX = 4096; // width of each panel's canvas

export const css = (c) => '#' + c.getHexString();

/**
 * The two panels at depth z. `paint(p)` runs once for each; p holds the page, the
 * canvas context `c`, its size `w` by `h`, `U` pixels per unit, and X() and Y().
 */
export function farPanels(page, z, paint) {
  const { left, width, high, foot = 0 } = page,
    half = width / 2;
  return [0, 1].map((i) => {
    const from = left + i * half;
    const map = canvasTex(PX, Math.round((PX / half) * high), (c, w, h) => {
      const U = w / half;
      paint({ ...page, c, w, h, from, U, X: (x) => (x - from) * U, Y: (y) => h - (y + foot) * U });
    });
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(half, high), new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, toneMapped: false }));
    panel.position.set(left + (i + 0.5) * half, high / 2, z);
    panel.renderOrder = -1;
    return panel;
  });
}

/** Tools for one layer, which mix every colour towards the haze by `haze`, 0 to 1. */
export function brush(p, haze, air = p.air) {
  const { c, X, Y, U } = p;
  const dipped = new Map(); // a layer uses few colours, thousands of times
  const dip = (colour) => {
    let tone = dipped.get(colour);
    if (!tone) dipped.set(colour, (tone = css(mix(colour, air, haze))));
    c.fillStyle = tone;
  };
  // each panel paints the whole page: skip what lies on the other one
  const off = (from, to) => X(to) < -2 || X(from) > p.w + 2;
  return {
    rect(x, y, w, h, colour) {
      dip(colour);
      if (off(x, x + w)) return;
      c.fillRect(X(x), Y(y + h), w * U, h * U);
    },
    poly(points, colour) {
      dip(colour);
      c.beginPath();
      points.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))));
      c.fill();
    },
    // the upper half of an ellipse, unless told otherwise
    disc(x, y, rx, ry, colour, from = Math.PI, to = 2 * Math.PI) {
      dip(colour);
      if (off(x - rx, x + rx)) return;
      c.beginPath();
      c.ellipse(X(x), Y(y), rx * U, ry * U, 0, from, to);
      c.fill();
    },
  };
}

/** `n` round trees standing on y, scattered between `from` and `to`. */
export function crowns(p, { haze, y, seed, n, size, from = p.left, to = p.left + p.width, lift = 0.7 }) {
  const rand = mulberry(seed),
    { disc } = brush(p, haze);
  for (let i = 0; i < n; i++) {
    const x = from + rand() * (to - from),
      s = size * (0.7 + rand() * 0.6);
    for (let k = 0; k < 26; k++) {
      const v = k / 26,
        a = rand() * 6.3,
        r = Math.sqrt(rand()) * s;
      disc(x + r * Math.cos(a), y + s * lift + r * 0.7 * Math.sin(a) + v * s * 0.12, s * 0.24, s * 0.2, p.leaves[Math.min(3, Math.floor(v * 4 + rand() * 0.6))], 0, 7);
    }
  }
}

/** Mist between two layers: `rgb` at `alpha` on y0, fading out by y1. */
export function veil(p, rgb, y0, y1, alpha, width = p.w) {
  const g = p.c.createLinearGradient(0, p.Y(y0), 0, p.Y(y1));
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  p.c.fillStyle = g;
  p.c.fillRect(0, p.Y(y1), width, (y1 - y0) * p.U);
}
