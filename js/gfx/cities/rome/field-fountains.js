/**
 * Two piazzas of the playing field of Rome with a monument in the open: the
 * Fountain of the Four Rivers and the Pantheon with its obelisk. Origin: the middle
 * of the north edge of the blocked cell, on the paving. Uses ./field-shapes.js and
 * the other field files.
 */
import { G, mulberry } from '../../kit.js';
import { TAU, local, turn, archPanelSolid, PY } from './field-mesh.js';
import { waterDisc, obelisk } from './field-shapes.js';

export const OPEN = {
  // Piazza Navona: the Fountain of the Four Rivers. A craggy travertine rock
  // pierced by a grotto, a river god reclining on each corner, and the tall
  // granite obelisk standing on top, all in a wide round basin.
  navona(K, b, f, box) {
    const d = K.d;
    const cx = (box.x0 + box.x1) / 2;
    const zc = box.z0 + d / 2;
    const rng = mulberry(1651);
    const k = Math.min(1.15, d);
    const base = local(b, cx, PY, zc);
    // the basin: a low step, the rim, the water
    base(G.cyl(0.49, 0.49, 0.014, 28, { base: true }), '#c9bb9c', { scale: [1, 1, k] });
    base(turn([[0.468, 0.014], [0.472, 0.07], [0.44, 0.076], [0.43, 0.03]], 28, false), '#ddd1b4', { scale: [1, 1, k], to: '#fbf4e2' });
    waterDisc(K, cx, PY + 0.048, zc, 0.436, 0.436 * k, 22);
    b.sub({ at: [cx, PY, zc], scale: 1.32 }, (p) => {
      const add = (g, c, o) => p.add(g, c, o);
      const r0 = '#7d725e';
      const r1 = '#e2d4b2';
      const rock = (x, y, z, s, sx, sy, sz) => add(G.ico(s, 0), r0, { at: [x, y, z], scale: [sx, sy, sz], rot: [rng() * 3, rng() * 3, rng() * 3], to: r1, mat: 'flat' });
      // the grotto running through the rock: dark, seen from the square
      add(G.box(0.1, 0.15, 0.3), '#3e3428', { at: [0, 0.09, 0] });
      add(G.box(0.3, 0.15, 0.1), '#3e3428', { at: [0, 0.09, 0] });
      add(archPanelSolid(0.11, 0.17), '#2c241c', { at: [0, 0.02, 0.135] });
      // four craggy piers either side of it, lower ledges spilling into the water
      for (const [ex, ez] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        rock(ex * 0.1, 0.12, ez * 0.085, 0.085, 1, 1.75, 0.95);
        rock(ex * 0.13, 0.17, ez * 0.06, 0.06, 1, 1.4, 1);
        rock(ex * 0.19, 0.04, ez * 0.13, 0.07, 1.4, 0.8, 1.2);
        rock(ex * 0.08, 0.035, ez * 0.2, 0.055, 1.3, 0.7, 1.1);
      }
      // the crown of the rock that carries the obelisk
      rock(0, 0.26, 0, 0.12, 1.35, 0.6, 1.1);
      rock(0.05, 0.3, -0.03, 0.08, 1.1, 0.7, 1);
      // the four river gods, white marble against the rock: the Danube, the
      // Nile with his veiled head, the Ganges with his oar, the Plate shrinking back
      const W = '#fffdf6';
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        p.sub({ at: [Math.cos(a) * 0.19, 0.11, Math.sin(a) * 0.16], rot: [0, -a, 0], scale: 1.3 }, (q) => {
          // local +x points out of the rock: legs out, back against the rock
          q.add(G.sphere(0.03, 6, 4), W, { at: [0.01, 0.0, 0], scale: [1.3, 0.8, 1.1] });
          q.add(G.cyl(0.024, 0.03, 0.085, 6), W, { at: [-0.01, 0.04, 0], rot: [0, 0, 0.55] });
          q.add(G.sphere(0.021, 6, 5), i === 1 ? '#e9e2d2' : W, { at: [-0.03, 0.095, 0] });
          q.add(G.cyl(0.014, 0.017, 0.1, 5), W, { at: [0.065, -0.008, 0.016], rot: [0, 0, Math.PI / 2 - 0.15] });
          q.add(G.cyl(0.013, 0.016, 0.09, 5), W, { at: [0.06, 0.004, -0.018], rot: [0, 0.3, Math.PI / 2 + 0.25] });
          // one arm flung up (the Plate), the others resting
          if (i === 3) q.add(G.cyl(0.009, 0.011, 0.09, 5), W, { at: [-0.0, 0.11, 0.02], rot: [0.3, 0, -0.35] });
          else q.add(G.cyl(0.009, 0.011, 0.07, 5), W, { at: [0.025, 0.055, 0.026], rot: [0, 0, -1.0] });
          if (i === 2) q.add(G.cyl(0.004, 0.004, 0.16, 4), '#d9cdb2', { at: [0.05, 0.05, -0.03], rot: [0, 0, 0.9] });
        });
        // water gushing from the rock between the gods
        add(G.cone(0.016, 0.1, 5, { base: true }), '#eafcfc', { at: [Math.cos(a + Math.PI / 4) * 0.25, 0.03, Math.sin(a + Math.PI / 4) * 0.21], rot: [Math.sin(a + Math.PI / 4) * 0.5, 0, -Math.cos(a + Math.PI / 4) * 0.5], mat: 'glow' });
      }
      // the Nile's palm, and the lion coming out of the grotto
      add(G.cyl(0.006, 0.009, 0.13, 4, { base: true }), '#8a6a48', { at: [-0.17, 0.19, -0.04], rot: [0, 0, 0.2] });
      for (let j = 0; j < 5; j++) {
        const a = (j / 5) * TAU;
        add(G.cone(0.016, 0.075, 3), '#4f7a3c', { at: [-0.195 + Math.cos(a) * 0.03, 0.31, -0.04 + Math.sin(a) * 0.03], rot: [Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9], scale: [1, 1, 0.4], to: '#8fb45e', mat: 'flat' });
      }
      add(G.sphere(0.03, 6, 4), '#d8c49a', { at: [0.05, 0.05, 0.14], scale: [1.5, 0.8, 0.9] });
      add(G.sphere(0.022, 6, 4), '#c9a86c', { at: [0.09, 0.075, 0.15] });
      // the obelisk on its pedestal, the dove of the Pamphilj on the tip
      add(G.box(0.12, 0.05, 0.12, { base: true }), '#e9dfc6', { at: [0, 0.31, 0] });
      add(G.box(0.1, 0.035, 0.1, { base: true }), '#f6efdc', { at: [0, 0.36, 0] });
      for (const [ex, ez] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) add(G.sphere(0.014, 5, 4), '#e2b84a', { at: [ex * 0.06, 0.345, ez * 0.06], mat: 'metal' });
      obelisk(add, 0, 0.395, 0, 0.68, 0.088, '#8f6f62', '#d8bcaa');
      add(G.sphere(0.014, 6, 4), '#e2b84a', { at: [0, 0.395 + 0.68 + 0.068, 0], scale: [1.6, 0.8, 0.8], mat: 'metal' });
    });
  },

  // The Pantheon: the brick rotunda under its stepped saucer dome and the
  // great oculus, the block in between with its ghost of a second pediment,
  // the granite portico under its pediment, and the obelisk fountain in front.
  pantheon(K, b, f, box) {
    const d = K.d;
    const cx = (box.x0 + box.x1) / 2;
    const zN = box.z0;
    const s = Math.min(1.3, d);
    const br0 = '#9a6a46';
    const br1 = '#d2a577';
    const stone = '#f4ead2';
    const tr0 = '#d8c9a8';
    const lead0 = '#8a8f8c';
    const lead1 = '#c9cbc4';
    const gran0 = '#6f6b68';
    const gran1 = '#b9b3ab';
    b.sub({ at: [cx, PY, zN], scale: s }, (p) => {
      const add = (g, c, o) => p.add(g, c, o);
      // the rotunda
      const zr = 0.36;
      const R = 0.35;
      add(G.cyl(R + 0.012, R + 0.012, 0.014, 28, { base: true }), '#cdbf9f', { at: [0, 0, zr] });
      add(G.cyl(R, R, 0.25, 28, { base: true }), br0, { at: [0, 0.012, zr], to: br1 });
      for (const y of [0.09, 0.17]) add(G.cyl(R + 0.007, R + 0.007, 0.013, 28, { base: true }), '#efe0c0', { at: [0, y, zr] });
      add(G.cyl(R + 0.016, R + 0.006, 0.024, 28, { base: true }), stone, { at: [0, 0.262, zr] });
      // the stepped rings round the foot of the dome
      const steps = [[0.33, 0.286], [0.305, 0.305], [0.28, 0.322], [0.255, 0.338]];
      for (const [r, y] of steps) add(G.cyl(r, r, 0.02, 28, { base: true }), '#9aa1a1', { at: [0, y, zr], to: '#c7ccc8' });
      // the dome itself, lead-grey, and the open eye at its crown
      const prof = [];
      for (let i = 0; i <= 7; i++) {
        const ph = (i / 7) * 1.25;
        prof.push([0.24 * Math.cos(ph) + 0.001, 0.355 + 0.1 * Math.sin(ph)]);
      }
      add(turn(prof, 28), '#a7aeac', { at: [0, 0, zr], to: '#dfe2dc' });
      add(G.cyl(0.082, 0.082, 0.012, 16, { base: true }), '#f2ead6', { at: [0, 0.443, zr] });
      add(G.cyl(0.066, 0.066, 0.014, 16, { base: true }), '#120e0c', { at: [0, 0.444, zr] });
      // the block between rotunda and porch, with the ghost of a higher pediment
      add(G.box(0.54, 0.31, 0.14, { base: true }), br0, { at: [0, 0.012, 0.66], to: br1 });
      add(G.box(0.56, 0.022, 0.15, { base: true }), stone, { at: [0, 0.32, 0.66] });
      add(G.prism(0.56, 0.1, 0.02), tr0, { at: [0, 0.342, 0.725], to: stone });
      add(G.prism(0.54, 0.09, 0.14), lead0, { at: [0, 0.342, 0.65], to: lead1 });
      // the portico: steps, sixteen granite columns, entablature, pediment
      const zp = 0.81;
      add(G.box(0.66, 0.018, 0.17, { base: true }), '#e3d6ba', { at: [0, 0, zp] });
      add(G.box(0.62, 0.012, 0.16, { base: true }), stone, { at: [0, 0.018, zp] });
      const gc = G.cyl(0.017, 0.02, 0.2, 8, { base: true });
      const cap = G.box(0.044, 0.016, 0.044, { base: true });
      for (let i = 0; i < 8; i++) {
        const x = -0.266 + i * 0.076;
        add(gc, gran0, { at: [x, 0.03, zp + 0.06], to: gran1 });
        add(cap, stone, { at: [x, 0.23, zp + 0.06] });
      }
      for (const z of [zp - 0.005, zp - 0.06]) for (const x of [-0.266, -0.114, 0.114, 0.266]) add(gc, gran0, { at: [x, 0.03, z], to: gran1 });
      add(G.box(0.12, 0.18, 0.006), '#2a2018', { at: [0, 0.12, zp - 0.075] });
      add(G.box(0.08, 0.16, 0.004), '#7a5a32', { at: [0, 0.11, zp - 0.071], mat: 'metal' });
      // entablature with the dark line of M AGRIPPA across the frieze
      add(G.box(0.63, 0.05, 0.17, { base: true }), stone, { at: [0, 0.246, zp] });
      add(G.box(0.36, 0.014, 0.004), '#5e4a34', { at: [0, 0.27, zp + 0.087] });
      // pediment: a cornice frame round a shaded tympanum, a lead roof behind
      const pw = 0.66;
      const ph = 0.15;
      add(G.prism(pw, ph, 0.17), stone, { at: [0, 0.296, zp] });
      add(G.prism(pw - 0.1, ph - 0.04, 0.01), '#b9a988', { at: [0, 0.31, zp + 0.083] });
      const slope = Math.atan2(ph, pw / 2);
      const run = Math.hypot(ph, pw / 2);
      for (const e of [-1, 1]) {
        add(G.box(run + 0.02, 0.014, 0.18), '#747a79', { at: [(e * pw) / 4, 0.296 + ph / 2 + 0.008, zp - 0.003], rot: [0, 0, -e * slope], to: '#a3a8a5' });
        // the raking cornice, bright against the shadowed tympanum
        add(G.box(run + 0.02, 0.022, 0.024), '#fbf6ea', { at: [(e * pw) / 4, 0.296 + ph / 2 + 0.004, zp + 0.08], rot: [0, 0, -e * slope] });
      }
      add(G.box(pw + 0.02, 0.02, 0.024), '#fbf6ea', { at: [0, 0.3, zp + 0.08] });
    });
    // the Fontana del Pantheon: a round basin, a rocky pedestal, the little obelisk
    const add = local(b, cx, PY, zN);
    const back = 0.88 * s;
    const zf = (back + d) / 2;
    const rf = Math.max(0.035, Math.min(0.095, (d - back) / 2 - 0.012));
    const q = rf / 0.07;
    add(turn([[0.001, 0], [0.066 * q, 0], [0.07 * q, 0.032], [0.058 * q, 0.032], [0.054 * q, 0.014], [0.001, 0.014]], 12, false), '#e2d7be', { at: [0, 0, zf], to: '#f6efdd' });
    waterDisc(K, cx, PY + 0.024, zN + zf, 0.055 * q, 0.055 * q, 12);
    add(G.cyl(0.016 * q, 0.026 * q, 0.055, 6, { base: true }), '#ece2cc', { at: [0, 0.01, zf] });
    add(G.box(0.032, 0.02, 0.032, { base: true }), '#f4ead2', { at: [0, 0.065, zf] });
    obelisk(add, 0, 0.085, zf, 0.26, 0.036, '#a07a68', '#e2c8b6');
    add(G.sphere(0.009, 6, 4), '#e2b84a', { at: [0, 0.37, zf], mat: 'metal' });
  },
};
