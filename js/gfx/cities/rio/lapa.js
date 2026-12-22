/**
 * The Arcos da Lapa: a two-tier whitewashed aqueduct of weathered stone, with
 * the tram's track and overhead line along the top. The stonework carries a
 * painted texture and is a mesh of its own; mouldings go into the shared Bake.
 */
import { THREE, G, canvasTex, mulberry } from '../../kit.js';
import { TROLLEY } from './tram.js';

const PITCH = 0.665,
  BAYS = 12,
  RADIUS = 0.228,
  TOP = 1.9;
// It starts out of sight behind the Santa Teresa houses, crosses the square
// and ends out of sight behind the cathedral.
const X0 = 1.305,
  LENGTH = PITCH * BAYS,
  Z = -3.6,
  DEPTH = 0.5;
const SINK = 0.16, // set into the ground, so that the crown of the cathedral hides the tram
  RAIL = 0.045;
export const TRACK = { y: TOP + RAIL - SINK, z: Z };

const IRON = '#2c3136';

function box(b, c, x, y, z, w, h, d, to) {
  b.add(G.box(w, h, d), c, { at: [x, y, z], to });
}

// One repeat covers four bays and the full height, so stains and joints can
// follow the architecture.
function stonework() {
  const rand = mulberry(140);
  const W = 1024,
    H = 740,
    px = W / (4 * PITCH);
  const map = canvasTex(W, H, (c) => {
    const y = (v) => H - v * (H / TOP);
    const base = c.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, '#f3e3cb');
    base.addColorStop(0.5, '#efdcc1');
    base.addColorStop(1, '#dcc4a4');
    c.fillStyle = base;
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 420; i++) {
      const r = 8 + rand() * 46,
        u = rand() * W,
        v = rand() * H;
      const g = c.createRadialGradient(u, v, 0, u, v, r);
      const tone = i % 3 ? '255,246,230' : '176,142,108';
      g.addColorStop(0, `rgba(${tone},${0.05 + rand() * 0.13})`);
      g.addColorStop(1, `rgba(${tone},0)`);
      c.fillStyle = g;
      c.fillRect(u - r, v - r, 2 * r, 2 * r);
    }
    // courses of large blocks
    for (let k = 0; k < 19; k++) {
      const v = k * 0.1;
      c.fillStyle = '#a98c6a2e';
      c.fillRect(0, y(v), W, 1.6);
      for (let u = (k % 2) * 24; u < W; u += 48) c.fillRect(u + rand() * 5, y(v + 0.1), 1.6, 0.1 * (H / TOP));
    }
    // rain streaks under the ledges
    for (const [v, n] of [[1.79, 150], [0.94, 110]])
      for (let i = 0; i < n; i++) {
        const length = 10 + rand() * 60;
        const g = c.createLinearGradient(0, y(v), 0, y(v) + length);
        g.addColorStop(0, '#80624445');
        g.addColorStop(1, '#80624400');
        c.fillStyle = g;
        c.fillRect(rand() * W, y(v), 1.5 + rand() * 4, length);
      }
    // carved frieze
    c.fillStyle = '#d9c19f';
    c.fillRect(0, y(1.885), W, 0.075 * (H / TOP));
    for (let u = 4; u < W; u += 9 + rand() * 9) {
      c.fillStyle = rand() < 0.5 ? '#a4835f80' : '#fff3dfa0';
      c.fillRect(u, y(1.873), 3 + rand() * 6, 0.05 * (H / TOP) * (0.5 + rand() * 0.5));
    }
    // a dark ring of shade round each opening
    c.strokeStyle = '#b796703d';
    c.lineWidth = 7;
    for (let i = 0; i < 4; i++)
      for (const spring of [0.54, 1.34]) {
        c.beginPath();
        c.arc((i + 0.5) * PITCH * px, y(spring), (RADIUS + 0.022) * px, Math.PI, 0);
        c.stroke();
      }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1 / (4 * PITCH), 1 / TOP);
  return new THREE.MeshStandardMaterial({ map, color: '#e6ddd2', roughness: 0.92 });
}

export function arcade() {
  const wall = new THREE.Shape();
  wall.moveTo(0, TOP);
  wall.lineTo(0, 0);
  for (let i = 0; i < BAYS; i++) {
    const x = (i + 0.5) * PITCH;
    wall.lineTo(x - RADIUS, 0);
    wall.lineTo(x - RADIUS, 0.54);
    wall.absarc(x, 0.54, RADIUS, Math.PI, 0, true);
    wall.lineTo(x + RADIUS, 0);
  }
  wall.lineTo(LENGTH, 0);
  wall.lineTo(LENGTH, TOP);
  wall.closePath();
  for (let i = 0; i < BAYS; i++) {
    const x = (i + 0.5) * PITCH,
      opening = new THREE.Path();
    opening.moveTo(x - RADIUS, 1.0);
    opening.lineTo(x + RADIUS, 1.0);
    opening.lineTo(x + RADIUS, 1.34);
    opening.absarc(x, 1.34, RADIUS, 0, Math.PI, false);
    opening.closePath();
    wall.holes.push(opening);
  }
  const g = new THREE.ExtrudeGeometry(wall, { depth: DEPTH, bevelEnabled: false, curveSegments: 12 });
  const stone = new THREE.Mesh(g, stonework());
  stone.position.set(X0, -SINK, Z - DEPTH / 2);
  stone.castShadow = stone.receiveShadow = true;
  return stone;
}

// Mouldings, track and overhead line.
export function aqueduct(b) {
  b.sub({ at: [0, -SINK, 0] }, trim);
}

function trim(b) {
  const front = Z + DEPTH / 2,
    pier = PITCH - 2 * RADIUS;
  for (let i = 0; i <= BAYS; i++) {
    const x = X0 + i * PITCH,
      edge = i === 0 || i === BAYS ? 0.5 : 1;
    const u = x + (i === 0 ? pier / 4 : i === BAYS ? -pier / 4 : 0);
    // slim imposts at the springing of the arches, and a plinth
    box(b, '#fff0d8', u, 0.545, Z, pier * edge + 0.02, 0.026, DEPTH + 0.05);
    box(b, '#fff0d8', u, 1.345, Z, pier * edge + 0.014, 0.02, DEPTH + 0.036);
    box(b, '#d2b892', u, 0.035 + SINK, Z, pier * edge + 0.03, 0.07, DEPTH + 0.06, '#e6d0ae');
    // sunken medallions above the piers
    if (edge < 1) continue;
    b.add(G.cyl(0.062, 0.062, 0.014, 18), '#fff0d8', { at: [x, 1.665, front + 0.004], rot: [Math.PI / 2, 0, 0] });
    b.add(G.cyl(0.05, 0.05, 0.016, 18), '#8f836f', { at: [x, 1.665, front + 0.006], rot: [Math.PI / 2, 0, 0] });
    b.add(G.cyl(0.04, 0.04, 0.016, 18), '#b8aa92', { at: [x + 0.009, 1.658, front + 0.0085], rot: [Math.PI / 2, 0, 0] });
    b.add(G.cyl(0.045, 0.045, 0.012, 16), '#cfb996', { at: [x, 0.845, front + 0.002], rot: [Math.PI / 2, 0, 0] });
    b.add(G.cyl(0.036, 0.036, 0.012, 16), '#ecd9ba', { at: [x + 0.006, 0.84, front + 0.0045], rot: [Math.PI / 2, 0, 0] });
  }
  // the hidden right end stops short, clear of the cathedral's far side
  const run = LENGTH - 0.15,
    at = X0 + run / 2;
  box(b, '#fff2dc', at, 0.955, Z, run + 0.03, 0.03, DEPTH + 0.07);
  box(b, '#cdb48f', at, 0.934, Z, run + 0.02, 0.014, DEPTH + 0.04);
  for (const [y, h, out] of [[1.8, 0.022, 0.05], [TOP - 0.006, 0.03, 0.08]]) box(b, '#fff2dc', at, y, Z, run + 0.03, h, DEPTH + out);
  // ballast, sleepers and rails between low kerbs
  box(b, '#8c7c68', at, TOP + 0.015, Z, run, 0.03, 0.4);
  for (let i = 0; i < 62; i++) box(b, '#55463a', X0 + (i + 0.5) * (run / 62), TOP + 0.034, Z, 0.05, 0.014, 0.36);
  for (const s of [-1, 1]) {
    box(b, IRON, at, TOP + 0.05, Z + s * 0.11, run, 0.026, 0.022);
    box(b, '#d9c5a4', at, TOP + 0.022, Z + s * 0.235, run, 0.05, 0.035, '#f6e4c6');
  }
  // one post beside the track; its bracket holds the line over the rails, at
  // the height of the tram's trolley pole
  const line = TOP + RAIL + TROLLEY,
    x = 3.95,
    z = Z - 0.2;
  b.add(G.cyl(0.03, 0.042, 0.12, 8, { base: true }), IRON, { at: [x, TOP, z] });
  b.add(G.cyl(0.018, 0.026, line + 0.14 - TOP, 8, { base: true }), IRON, { at: [x, TOP, z] });
  b.add(G.sphere(0.034, 8, 6), IRON, { at: [x, line + 0.15, z] });
  box(b, IRON, x, line + 0.06, z + 0.03, 0.34, 0.026, 0.026);
  box(b, IRON, x, line + 0.06, z + 0.1, 0.026, 0.026, 0.24);
  box(b, IRON, x, line + 0.03, Z, 0.02, 0.06, 0.02);
  for (const s of [-1, 1]) {
    b.add(G.tube([[x, line - 0.1, z + 0.02], [x + s * 0.12, line + 0.05, z + 0.03]], 0.009, 1, 4), IRON);
    b.add(G.cyl(0.02, 0.03, 0.06, 8), '#e8b23a', { at: [x + s * 0.16, line + 0.095, z + 0.03] });
  }
  b.add(G.cyl(0.007, 0.007, run, 4), IRON, { at: [at, line, Z], rot: [0, 0, Math.PI / 2] });
}
