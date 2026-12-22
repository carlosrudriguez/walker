/**
 * What waits at London's kerbs, each on y = 0 and facing +z: the red double
 * decker, the black cab, the red phone box, the pillar box and the bus shelter.
 * No operator's name or badge anywhere. Uses kit.js, ./forms.js and ./signs.js.
 */
import { G } from '../../kit.js';
import { C, disc, pane, post, slab, softBox } from './forms.js';
import { stamp } from './signs.js';

const RED = '#b81c22',
  RED_HI = '#dc3b36';

/** A double decker, 0.5 wide, 0.92 tall and 1.45 long, its nose on z = 0. */
export function bus(b, x, y, z, { turn = 0, scale = 1 } = {}) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0], scale }, (p) => {
    const L = 1.45,
      w = 0.5;
    p.add(softBox(w, 0.84, L, 0.045), RED, { at: [0, 0.08, -L / 2], to: RED_HI });
    slab(p, '#e8e4dc', 0, 0.9, -L / 2, w - 0.08, 0.025, L - 0.1, '#ffffff');
    // the front: two broad screens, a lit blind, lamps and a grille
    pane(p, '#46576a', 0, 0.73, 0.004, w - 0.09, 0.19, '#a9bac8');
    pane(p, '#4a5b6d', 0, 0.36, 0.004, w - 0.09, 0.2, '#b4c4d0');
    pane(p, '#15181c', 0, 0.54, 0.004, w - 0.1, 0.085);
    for (const [u, l] of [[-0.12, 0.08], [0.05, 0.17]]) pane(p, '#ffc648', u, 0.54, 0.007, l, 0.034, '#ffe28a', 'glow');
    for (const u of [0, 0.1]) pane(p, RED, u - 0.05 + (u ? 0.05 : 0), 0.73, 0.006, 0.012, 0.19);
    pane(p, '#2a2d32', 0.06, 0.32, 0.007, 0.1, 0.1);
    p.add(G.ico(0.03, 1), '#edc6a4', { at: [0.1, 0.36, 0.006], mat: 'fine' });
    for (const e of [-1, 1]) {
      p.add(disc(0.033, 10), '#fff2c0', { at: [e * 0.18, 0.18, 0.008], mat: 'glow' });
      p.add(disc(0.016, 7), '#f0a03c', { at: [e * 0.18, 0.115, 0.008], mat: 'glow' });
      slab(p, '#1c1f23', e * 0.29, 0.38, -0.02, 0.05, 0.1, 0.03);
      // sides: two rows of lit windows, wheels
      p.sub({ at: [e * (w / 2 + 0.003), 0, -L / 2], rot: [0, (e * Math.PI) / 2, 0] }, (q) => {
        for (const v of [0.73, 0.37]) {
          pane(q, '#e89f48', 0, v, 0, L - 0.16, 0.17, '#ffe6aa', 'glow');
          for (let i = 1; i < 6; i++) pane(q, RED, (i / 6 - 0.5) * (L - 0.16), v, 0.003, 0.018, 0.17);
          for (let i = 0; i < 5; i++) pane(q, ['#33435c', '#7a3c3c', '#3f5a48'][i % 3], (i / 5 - 0.38) * (L - 0.2), v - 0.04, 0.002, 0.05, 0.09);
        }
        pane(q, '#f0e4c8', 0, 0.55, 0.002, L - 0.1, 0.018);
        for (const u of [-0.45, 0.42]) {
          q.add(disc(0.1, 14), '#15171a', { at: [u, 0.1, 0.004], mat: 'fine' });
          q.add(disc(0.05, 10), '#a9aeb2', { at: [u, 0.1, 0.007], mat: 'fine' });
        }
      });
    }
    slab(p, '#1c1f23', 0, 0.05, -0.02, w - 0.02, 0.06, 0.06);
    pane(p, '#f6f2d8', 0, 0.12, 0.009, 0.11, 0.03);
  });
}

/** A black cab with its lamp lit, 0.34 wide, 0.36 tall and 0.86 long. */
export function cab(b, x, y, z, { turn = 0, scale = 1 } = {}) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0], scale }, (p) => {
    const lo = '#14161a',
      hi = '#4a5058';
    p.add(softBox(0.36, 0.17, 0.84, 0.04), lo, { at: [0, 0.07, -0.42], to: hi });
    p.add(softBox(0.32, 0.16, 0.52, 0.04, 0.02), lo, { at: [0, 0.225, -0.5], to: hi });
    pane(p, '#5a6b7c', 0, 0.3, -0.236, 0.25, 0.11, '#c0ced8');
    pane(p, '#c4cacd', 0, 0.16, 0.004, 0.1, 0.085, '#f0f2f2');
    for (let i = 0; i < 4; i++) pane(p, '#4a4f55', (i - 1.5) * 0.022, 0.16, 0.007, 0.006, 0.07);
    for (const e of [-1, 1]) {
      p.add(disc(0.029, 10), '#fff2c0', { at: [e * 0.115, 0.165, 0.006], mat: 'glow' });
      p.sub({ at: [e * 0.182, 0, -0.42], rot: [0, (e * Math.PI) / 2, 0] }, (q) => {
        for (const u of [-0.27, 0.27]) {
          q.add(disc(0.072, 12), '#101214', { at: [u, 0.075, 0.003], mat: 'fine' });
          q.add(disc(0.038, 9), '#b4babd', { at: [u, 0.075, 0.006], mat: 'fine' });
        }
        for (const u of [-0.06, 0.17]) pane(q, '#5a6b7c', u, 0.3, -0.018, 0.17, 0.09, '#c0ced8');
      });
    }
    slab(p, '#ffb52e', 0, 0.383, -0.36, 0.12, 0.04, 0.05, '#ffe08a', 'glow');
    pane(p, '#f6f2d8', 0, 0.085, 0.006, 0.1, 0.026);
    slab(p, '#8d9397', 0, 0.06, 0.0, 0.34, 0.025, 0.03);
  });
}

/** The red telephone box, 0.74 tall, with its domed cap, glazing bars and lamp. */
export function phoneBox(b, x, z, turn = 0) {
  b.sub({ at: [x, 0, z], rot: [0, turn, 0] }, (p) => {
    const w = 0.29;
    slab(p, '#2c2f33', 0, 0, 0, w + 0.03, 0.03, w + 0.03);
    slab(p, RED, 0, 0.03, 0, w, 0.61, w, RED_HI);
    for (const a of [0, Math.PI / 2, -Math.PI / 2])
      p.sub({ rot: [0, a, 0] }, (q) => {
        const f = w / 2;
        pane(q, '#ffc870', 0, 0.35, f + 0.003, 0.2, 0.42, '#fff0c0', 'glow');
        for (let i = 1; i < 8; i++) pane(q, RED, 0, 0.14 + i * 0.0525, f + 0.006, 0.2, 0.009);
        for (const u of [-0.06, 0.06]) pane(q, RED, u, 0.35, f + 0.0065, 0.009, 0.42);
        pane(q, '#8a1418', 0, 0.09, f + 0.004, 0.18, 0.06);
        pane(q, '#f6efda', 0, 0.605, f + 0.006, 0.21, 0.042, '#fffbe8', 'glow');
        if (!a) {
          pane(q, '#33363b', 0.02, 0.33, f + 0.0045, 0.06, 0.12);
          pane(q, C.gold, 0.085, 0.34, f + 0.009, 0.012, 0.05);
        }
      });
    slab(p, RED_HI, 0, 0.64, 0, w + 0.025, 0.02, w + 0.025);
    // four curved pediments under a shallow dome
    const arc = Array.from({ length: 9 }, (_, i) => [(i / 4 - 1) * w * 0.5, 0.055 * Math.sqrt(Math.max(0, 1 - (i / 4 - 1) ** 2 * 0.86))]);
    for (const a of [0, Math.PI / 2]) p.add(G.extrude([[-w / 2, 0], ...arc.map(([u, v]) => [u, v]), [w / 2, 0]].reverse(), w), RED, { at: [0, 0.655, 0], rot: [0, a, 0], to: RED_HI });
    p.add(G.dome(0.145, 12, 4), RED, { at: [0, 0.685, 0], scale: [0.95, 0.42, 0.95], to: '#ec5a50' });
    pane(p, C.gold, 0, 0.683, w / 2 + 0.004, 0.034, 0.024);
  });
}

export function pillarBox(b, x, z) {
  b.sub({ at: [x, 0, z] }, (p) => {
    post(p, '#1c1f23', 0, 0, 0, 0.098, 0.06, { n: 12 });
    post(p, RED, 0, 0.06, 0, 0.086, 0.32, { n: 12, to: RED_HI });
    post(p, RED_HI, 0, 0.38, 0, 0.104, 0.026, { n: 12 });
    p.add(G.dome(0.1, 12, 4), RED, { at: [0, 0.406, 0], scale: [1, 0.45, 1], to: '#ec5a50' });
    slab(p, '#15171a', 0, 0.325, 0.082, 0.085, 0.017, 0.012);
    slab(p, '#f4efe0', 0, 0.215, 0.084, 0.055, 0.065, 0.008);
    for (let i = 0; i < 4; i++) pane(p, '#6a6e74', 0, 0.23 + i * 0.012, 0.09, 0.04, 0.004);
    p.add(G.torus(0.09, 0.006, 3, 12), '#8a1418', { at: [0, 0.18, 0], rot: [Math.PI / 2, 0, 0], mat: 'fine' });
  });
}

/** A bus shelter with a red roof, a bench, a poster and the stop beside it. */
export function busShelter(b, x, z) {
  b.sub({ at: [x, 0, z] }, (p) => {
    for (const u of [-0.5, 0.5]) for (const v of [-0.16, 0.12]) post(p, '#2a2e33', u, 0, v, 0.014, 0.6, { n: 6 });
    pane(p, '#a9c0cb', -0.1, 0.32, -0.16, 0.76, 0.42, '#dcebf1');
    for (const u of [-0.48, -0.23, 0.02, 0.28]) pane(p, '#2a2e33', u, 0.32, -0.157, 0.012, 0.44);
    p.add(softBox(1.12, 0.05, 0.42, 0.014), RED, { at: [0, 0.605, -0.02], to: RED_HI });
    stamp(p, 'stop', 0, 0.632, 0.1915, 0.38, 0.05);
    slab(p, '#7a4a2c', -0.12, 0.17, -0.07, 0.66, 0.025, 0.1, '#a8734a');
    for (const u of [-0.4, 0.16]) slab(p, '#2a2e33', u, 0, -0.07, 0.02, 0.17, 0.08);
    slab(p, '#2a2e33', 0.41, 0.08, -0.02, 0.17, 0.46, 0.03);
    stamp(p, 'poster', 0.41, 0.31, 0, 0.14, 0.41);
    // the stop
    post(p, '#cfd4d8', 0.74, 0, 0.1, 0.012, 0.86, { n: 6 });
    p.add(softBox(0.2, 0.2, 0.03, 0.012), RED, { at: [0.74, 0.82, 0.1] });
    stamp(p, 'bus', 0.74, 0.92, 0.1165, 0.185);
    pane(p, '#f4f1e6', 0.74, 0.5, 0.114, 0.08, 0.12);
  });
}
