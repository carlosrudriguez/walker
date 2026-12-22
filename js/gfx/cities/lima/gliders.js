/**
 * Paragliders riding the sea wind along the cliffs. paraglider() is one wing with
 * its lines, harness and pilot; soar() gives a wing's place at any moment on a
 * long crossing that begins and ends beyond the edges of the widest screen.
 * Uses kit.js, ./forms.js and ./skim.js.
 */
import { Bake, G } from '../../kit.js';
import { rod } from './forms.js';
import { skim } from './skim.js';

const CELLS = 13,
  R = 0.66,
  ARC = 1.95;
const rib = (i) => {
  const a = ((i - (CELLS - 1) / 2) / CELLS) * ARC;
  return [Math.sin(a) * R, (Math.cos(a) - 1) * R, a];
};

/** A wing seen from the front, its pilot hanging 0.86 below the origin. */
export function paraglider(colours, suit) {
  const b = new Bake();
  for (let i = 0; i < CELLS; i++) {
    const [x, y, a] = rib(i),
      tone = colours[Math.abs(i - (CELLS - 1) / 2) % colours.length],
      taper = 1 - 0.45 * Math.pow(Math.abs(a) / (ARC / 2), 3);
    // each cell is an aerofoil, blunt at the front and thin behind
    const cell = G.extrude([[0.15, 0], [0.13, 0.028], [0.04, 0.04], [-0.2 * taper, 0.004], [-0.2 * taper, -0.004], [0.1, -0.014]], 0.103);
    cell.rotateY(-Math.PI / 2);
    b.add(cell, tone, { at: [x, y, 0], rot: [0, 0, -a] });
    b.add(G.cyl(0.013, 0.013, 0.1, 5), '#fff6e8', { at: [x, y + 0.01, 0.15], rot: [0, 0, Math.PI / 2 - a] });
  }
  for (const s of [-1, 1]) {
    const hand = [s * 0.05, -0.76, 0.02];
    for (let i = 0; i < CELLS; i += 2) {
      const [x, y] = rib(i);
      if (Math.sign(x) !== s && Math.abs(x) > 0.02) continue;
      rod(b, hand, [x, y - 0.01, 0.1], 0.0035, '#4a4650', { seg: 3 });
      rod(b, hand, [x, y - 0.005, -0.1], 0.0035, '#4a4650', { seg: 3 });
    }
    rod(b, [s * 0.03, -0.83, 0.01], hand, 0.01, suit, { seg: 4 }); // arms up on the risers
    rod(b, [s * 0.022, -0.92, 0.02], [s * 0.024, -0.93, 0.13], 0.014, '#2c3140', { seg: 5 });
    b.add(G.box(0.022, 0.03, 0.045), '#f4ece0', { at: [s * 0.024, -0.94, 0.14] });
  }
  b.add(G.sphere(1, 8, 6), '#2a2c38', { at: [0, -0.9, -0.03], scale: [0.062, 0.06, 0.075] }); // the harness
  b.add(G.cyl(0.032, 0.045, 0.13, 7), suit, { at: [0, -0.84, 0] });
  b.add(G.sphere(0.036, 8, 6), '#c88a60', { at: [0, -0.752, 0.008] });
  b.add(G.dome(0.041, 8, 4), colours[0], { at: [0, -0.748, 0.004] });
  skim(b, 0.00006);
  return b.build();
}

const FAR = [-37, 49]; // both beyond the widest screen
export const WINGS = [
  { colours: ['#e23a34', '#fbf4e8', '#f6c224'], suit: '#2c5aa0', y: 4.45, z: -2.2, phase: 0.375, dir: 1, size: 1 },
  { colours: ['#16989a', '#fbf4e8', '#f2b430'], suit: '#d94a6a', y: 4.95, z: -3.9, phase: 0.95, dir: -1, size: 0.86 },
  { colours: ['#7a4ab8', '#f4b8d0', '#fbf4e8'], suit: '#e8862e', y: 4.6, z: -2.6, phase: 0.86, dir: 1, size: 0.94 },
  { colours: ['#2f6fc4', '#fbf4e8', '#e8603a'], suit: '#3a8a5c', y: 5.05, z: -4.4, phase: 0.45, dir: -1, size: 0.84 },
];
const SPEED = 0.42; // units a second

/** Place `wing` (an object from paraglider) for the moment t. */
export function soar(wing, o, t) {
  const span = FAR[1] - FAR[0],
    k = (((t * SPEED) / span + o.phase) % 1 + 1) % 1,
    sway = Math.sin(t * 0.5 + o.phase * 20);
  const x = o.dir > 0 ? FAR[0] + k * span : FAR[1] - k * span;
  wing.position.set(x, o.y + 0.2 * Math.sin(t * 0.21 + o.phase * 9), o.z);
  // it points into the wind from the sea, a little towards where it is drifting
  wing.rotation.set(0.1, o.dir * 0.6 + 0.08 * sway, -o.dir * 0.07 + 0.05 * sway);
}
