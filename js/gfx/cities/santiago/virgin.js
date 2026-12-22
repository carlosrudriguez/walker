/**
 * The Virgin on the summit of Cerro San Cristóbal: a white figure with flowing
 * robe and veil, arms held out over the city, on a globe and a tall stepped
 * pedestal, with a slender golden halo. Robes are skins drawn through rings of
 * points with carved folds. `b` casts shadows, `n` does not. Uses kit.js and the
 * sculpting helpers of ../shared/shapes.js.
 */
import { G } from '../../kit.js';
import { curve, loft, sweep } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { opening } from './parts.js';

const WHITE = '#ffffff',
  FOLD = '#cfd9e8'; // the blue of a shaded fold

// A robe: across(v) and deep(v) are half-widths up its height h, `folds` ripples.
function robe(h, across, deep, folds, bite, { from = 0, to = Math.PI * 2, sway = () => 0 } = {}) {
  const rings = [];
  for (let i = 0; i <= 16; i++) {
    const v = i / 16,
      ring = [];
    for (let j = 0; j < 40; j++) {
      const a = from + ((to - from) * j) / 40,
        cut = 1 - bite * (1 - v * 0.75) * (0.5 + 0.5 * Math.cos(a * folds + Math.sin(v * 3 + a) * 1.2)) ** 2;
      ring.push([sway(v) + across(v) * cut * Math.sin(a), v * h, deep(v) * cut * Math.cos(a)]);
    }
    rings.push(ring);
  }
  return loft(rings);
}

export function virgin(b, n, x, y, z) {
  // pedestal: steps, a chapel base with a door, a tapering shaft, the globe
  b.add(G.cyl(0.33, 0.37, 0.06, 8, { base: true }), '#c9b795', { at: [x, y, z], rot: [0, Math.PI / 8, 0], to: '#efe2c6' });
  b.add(G.cyl(0.25, 0.29, 0.07, 8, { base: true }), '#d2c1a0', { at: [x, y + 0.06, z], rot: [0, Math.PI / 8, 0], to: '#f6ebd2' });
  b.add(G.cyl(0.17, 0.215, 0.3, 8, { base: true }), '#cdbd9e', { at: [x, y + 0.13, z], rot: [0, Math.PI / 8, 0], to: '#fbf3e0' });
  opening(n, x, y + 0.15, z + 0.19, 0.07, 0.16, { frame: '#fffaf0', dark: '#4e3a2c', key: false });
  for (let i = -2; i < 3; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    n.add(G.box(0.022, 0.28, 0.022), '#fffaf0', { at: [x + 0.195 * Math.sin(a), y + 0.28, z + 0.195 * Math.cos(a)], rot: [0, a, 0] });
  }
  b.add(G.cyl(0.215, 0.18, 0.035, 8, { base: true }), '#fffaf0', { at: [x, y + 0.43, z], rot: [0, Math.PI / 8, 0] });
  b.add(G.dome(0.13, 14, 5), '#c6d2e2', { at: [x, y + 0.46, z], scale: [1, 0.7, 1], to: WHITE });

  b.sub({ at: [x, y + 0.53, z] }, (p) => {
    // skirt, then the cloak that falls open in front of it
    const skirt = curve([[0, 0.15], [0.12, 0.132], [0.5, 0.098], [0.62, 0.082], [0.8, 0.098], [0.92, 0.082], [1, 0.03]]);
    p.add(robe(0.72, skirt, (v) => skirt(v) * 0.8, 11, 0.24), FOLD, { to: WHITE });
    const cloak = curve([[0, 0.185], [0.3, 0.158], [0.6, 0.128], [0.82, 0.118], [0.93, 0.096], [1, 0.045]]);
    p.add(robe(0.735, cloak, (v) => cloak(v) * 0.9, 9, 0.17, { from: 0.62, to: Math.PI * 2 - 0.62 }), FOLD, { at: [0, 0, -0.012], to: WHITE });
    // girdle and the sash that hangs from it
    p.add(G.torus(0.082, 0.009, 4, 18), '#dfe7f2', { at: [0, 0.445, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 0.82, 1] });
    p.add(sweep([[0.01, 0.445, 0.07, 0.012, 0.006], [0.02, 0.32, 0.087, 0.012, 0.005], [0.03, 0.2, 0.1, 0.016, 0.004]], 6), '#dfe7f2', { to: WHITE });
    // arms held low and open, with wide sleeves and hands
    for (const s of [-1, 1]) {
      p.add(sweep([[s * 0.075, 0.625, 0.0, 0.034], [s * 0.125, 0.55, 0.035, 0.032], [s * 0.185, 0.475, 0.085, 0.036, 0.042], [s * 0.2, 0.452, 0.098, 0.03, 0.036]], 9), FOLD, { to: WHITE });
      p.add(sweep([[s * 0.15, 0.5, 0.05, 0.012, 0.02], [s * 0.17, 0.4, 0.05, 0.016, 0.036], [s * 0.165, 0.32, 0.03, 0.006, 0.014]], 7), FOLD, { to: WHITE });
      p.add(sweep([[s * 0.195, 0.458, 0.095, 0.014], [s * 0.228, 0.427, 0.125, 0.014, 0.008], [s * 0.25, 0.405, 0.142, 0.006, 0.004]], 6), WHITE);
    }
    // neck, face and veil
    p.add(G.cyl(0.026, 0.034, 0.06, 9), WHITE, { at: [0, 0.725, 0.004] });
    p.add(G.sphere(1, 12, 9), '#f4f7fb', { at: [0, 0.79, 0.014], scale: [0.046, 0.058, 0.05], to: WHITE });
    p.add(G.box(0.01, 0.018, 0.014), WHITE, { at: [0, 0.785, 0.063] });
    for (const s of [-1, 1]) p.add(G.box(0.013, 0.004, 0.004), '#8f9db4', { at: [s * 0.018, 0.797, 0.058] });
    const veil = curve([[0, 0.112], [0.35, 0.086], [0.62, 0.068], [0.85, 0.052], [0.96, 0.028], [1, 0.004]]);
    p.add(robe(0.25, veil, (v) => veil(v) * 0.95, 8, 0.1, { from: 0.78, to: Math.PI * 2 - 0.78 }), '#dfe6f0', { at: [0, 0.615, -0.012], to: WHITE });
  });
  n.add(G.torus(0.1, 0.0065, 5, 26), '#e2b84a', { at: [x, y + 1.36, z - 0.03], rot: [-0.12, 0, 0], mat: 'metal' });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    n.add(G.ico(0.0085, 0), '#ffe08a', { at: [x + 0.1 * Math.sin(a), y + 1.36 + 0.1 * Math.cos(a), z - 0.026] });
  }
  for (const s of [-1, 1]) box(n, '#f6ebd2', x + s * 0.34, y + 0.05, z + 0.14, 0.07, 0.1, 0.07, '#fffaf0');
}
