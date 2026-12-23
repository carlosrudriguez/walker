/**
 * Buenos Aires's detail for the playing field. The dock is Puerto Madero:
 * red-brick walls with granite coping, iron bollards and mooring rings, the
 * frigate Sarmiento and the yachts moored in it, and boats under way. On cells
 * the walker can use there is only flat detail: crane rails in the quays and
 * Metrobus studs. Jacarandas and lamp posts stand in the hedges of the far
 * pavement, where they hide nothing but the skyline's own pavement.
 * Uses ./boats.js, ./dockwall.js, ./hedge.js and ./rods.js.
 */
import { THREE, Bake, G, mulberry } from '../../kit.js';
import { PAVE_H, WATER_H } from '../../ground.js';
import { mergeGeometries } from '../../../../vendor/BufferGeometryUtils.js';
import { CENTER } from '../../../world.js';
import { boatAt, buoy, frigate, launch, rowingEight, yacht } from './boats.js';
import { dockWallTex } from './dockwall.js';
import { BLOSSOM, PETAL_COLS, drift, jacaranda, lamp } from './hedge.js';
import { rod } from './rods.js';

const PI = Math.PI,
  OBX = 6.5; // the axis of the Obelisco, where no field tree may stand

// a joint between coping stones (2 triangles)
const JOINT = (() => {
  const g = new THREE.PlaneGeometry(0.008, 0.2);
  g.rotateX(-PI / 2);
  return g;
})();

export function dock(ctx) {
  const { game, field: F } = ctx;
  const d = F.d;
  const b = ctx.bake;
  const rng = mulberry(9505);
  const object = new THREE.Group();
  object.name = 'buenosaires-field';
  const anim = [];
  const R = game.rows.length;
  const span = (r, m) => [F.x(CENTER - game.half[Math.min(r, game.half.length - 1)]) - 0.5 - m, F.x(CENTER + game.half[Math.min(r, game.half.length - 1)]) + 0.5 + m];
  const mujer = game.features.find((f) => f.id === 'mujer');
  const bb = mujer ? ctx.box(mujer) : null;

  // jacarandas in bloom and lamp posts in the hedges of the far pavement.
  // A tree beside a photo spot leans its trunk away from it, so the crown
  // frames the spot without covering it; none stands on the axis of the
  // Obelisco, whose plaza it would hide.
  const far = game.cells[0];
  const hedge = (c) => far[c] && far[c].style === 'hedge';
  const zH = F.z(0);
  const dep = Math.min(0.62, d * 0.62);
  const cA = CENTER - game.half[0] - 1;
  const cB = CENTER + game.half[0] + 1;
  const treeAt = [];
  let last = -99;
  for (let c = cA; c <= cB; c++) {
    if (!hedge(c) || (!hedge(c - 1) && !hedge(c + 1))) continue;
    if (Math.abs(F.x(c) - OBX) < 1.3 || c - last < 4) continue;
    last = c;
    treeAt.push(c);
    const x = F.x(c) + (hedge(c - 1) ? 0 : 0.22) - (hedge(c + 1) ? 0 : 0.22);
    const tz = zH - dep * 0.15;
    jacaranda(b, x, tz, 0.98 + rng() * 0.08, rng, { trunk: 0.52, blobs: 5, spread: 0.32, lo: true });
    // fallen blossom on the hedge top and on the paving either side of the bed
    for (let i = 0; i < 10; i++) {
      b.add(BLOSSOM, PETAL_COLS[(rng() * 4) | 0], {
        scale: 0.8 + rng() * 0.5,
        at: [x + (rng() - 0.5) * 1.1, PAVE_H + 0.45 + rng() * 0.02, zH + (rng() - 0.5) * dep * 0.6],
        mat: 'flat',
      });
    }
    const bed = dep / 2 + 0.06;
    const keep = (px, pz) => pz > 0.02 && pz < d - 0.02 && Math.abs(pz - zH) > bed && hedge(c + Math.round(px - F.x(c)));
    drift(b, x, zH - bed - 0.05, 0.6, 0.05, 12, rng, PAVE_H, keep);
    drift(b, x, zH + bed + 0.05, 0.6, 0.05, 12, rng, PAVE_H, keep);
  }
  last = -99;
  for (let c = cA; c <= cB; c++) {
    if (!hedge(c) || !hedge(c - 1) || !hedge(c + 1) || c - last < 3) continue;
    if (treeAt.some((t) => Math.abs(t - c) < 2)) continue;
    last = c;
    lamp(b, F.x(c), zH, PAVE_H);
  }

  // crane rails set in the setts of the quays
  for (let r = 0; r < R; r++) {
    const row = game.rows[r];
    const cells = game.cells[r];
    const z0 = r * d;
    const z1 = z0 + d;
    const [xa, xb] = span(r, 1.5);
    if (row.kind === 'safe' && row.style === 'quay') {
      const zc = F.z(r);
      for (const s of [-1, 1]) {
        const rz = zc + s * 0.15;
        b.add(G.box(xb - xa, 0.008, 0.026, { base: true }), '#8f959b', { at: [(xa + xb) / 2, PAVE_H, rz], mat: 'metal' });
        b.add(G.box(xb - xa, 0.003, 0.01, { base: true }), '#3b3d40', { at: [(xa + xb) / 2, PAVE_H + 0.008, rz - s * 0.022] });
      }
    } else if (row.kind === 'lane' && cells[CENTER] && cells[CENTER].style === 'bus') {
      // Metrobus: yellow studs along the outside of the bus lanes
      const bus = (rr) => game.cells[rr] && game.cells[rr][CENTER] && game.cells[rr][CENTER].style === 'bus';
      for (const [edge, s] of [[z0, 1], [z1, -1]]) {
        if (bus(r - s)) continue;
        for (let x = xa; x < xb; x += 0.7) b.add(G.box(0.09, 0.022, 0.045, { base: true }), '#f2c12e', { at: [x, 0, edge + s * 0.07], mat: 'paint' });
      }
    }
  }

  // ----- the dock of Puerto Madero -----
  let w0 = -1;
  let w1 = -1;
  game.rows.forEach((row, i) => {
    if (row.kind !== 'water') return;
    if (w0 < 0) w0 = i;
    w1 = i;
  });
  if (w0 >= 0) {
    const zA = w0 * d;
    const zB = (w1 + 1) * d;
    const len = zB - zA;
    const [xa, xb] = span(w0, 2.5);
    const WY = WATER_H;
    const xm = (xa + xb) / 2;

    // the far dock wall, the one the camera sees: old red brick on a granite
    // plinth, with iron mooring rings; one textured face over the plain wall
    // and the brick-paved quays either side, in the same mesh
    const wallH = PAVE_H - (WATER_H - 0.05);
    const sheet = (g, v0, v1, at, rx) => {
      if (rx) g.rotateX(rx);
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ((xb - xa) / 2) + xa / 2, v0 + uv.getY(i) * (v1 - v0));
      g.translate(at[0], at[1], at[2]);
      return g;
    };
    const parts = [sheet(new THREE.PlaneGeometry(xb - xa, wallH), 0.502, 0.998, [xm, WATER_H - 0.05 + wallH / 2, zA + 0.004])];
    for (const qr of [w0 - 1, w1 + 1]) {
      if (!game.rows[qr] || game.rows[qr].style !== 'quay') continue;
      const [qa, qb] = span(qr, 1.5);
      const pg = new THREE.PlaneGeometry(qb - qa, d);
      const uv = pg.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * ((qb - qa) / (xb - xa)) + (qa - xa) / (xb - xa));
      parts.push(sheet(pg, 0.002, 0.498, [(qa + qb) / 2, PAVE_H + 0.0045, F.z(qr)], -PI / 2));
    }
    const wall = new THREE.Mesh(mergeGeometries(parts, false), new THREE.MeshStandardMaterial({ map: dockWallTex(), roughness: 0.92 }));
    wall.receiveShadow = true;
    wall.name = 'buenosaires-dock';
    object.add(wall);

    // granite coping on both quay edges, jointed, with squat iron bollards
    // standing on its outer edge over the water
    const bollards = [[], []];
    for (const [ze, s, side] of [[zA, 1, 0], [zB, -1, 1]]) {
      b.add(G.box(xb - xa, 0.03, 0.2, { base: true }), '#8d8b86', { at: [xm, PAVE_H, ze - s * 0.03], to: '#b6b2aa' });
      for (let x = Math.ceil(xa / 0.55) * 0.55; x < xb; x += 0.55) b.add(JOINT, '#6a6762', { at: [x, PAVE_H + 0.031, ze - s * 0.03] });
      for (let x = Math.ceil(xa / 2) * 2 + 0.35; x < xb; x += 2) {
        if (bb && x > bb.x0 - 0.2 && x < bb.x1 + 0.75) continue;
        const bz = ze + s * 0.02;
        b.add(G.cyl(0.028, 0.034, 0.055, 6, { base: true }), '#262a2e', { at: [x, PAVE_H + 0.03, bz], mat: 'metal' });
        b.add(G.cyl(0.03, 0.042, 0.024, 6, { base: true }), '#30353a', { at: [x, PAVE_H + 0.085, bz], mat: 'metal' });
        bollards[side].push([x, PAVE_H + 0.075, bz]);
      }
    }
    const line = (p, q) => rod(b, p, q, 0.004, 0.004, '#e3dccb', 'matte', 3);
    const nearest = (side, x) => bollards[side].reduce((a, q) => (!a || Math.abs(q[0] - x) < Math.abs(a[0] - x) ? q : a), null);

    // the frigate Presidente Sarmiento, moored along the far wall beside the bridge
    const FS = 1.22;
    const fz = zA + 0.06 + 0.22 * FS;
    // beside the bridge, slid along until no mast stands in front of a photo spot
    const spotX = game.spots.filter((sp) => sp.row < w0).map((sp) => F.x(sp.col));
    const fx0 = bb ? bb.x0 - 0.35 - 1.95 * FS : xm - 3;
    let fx = fx0;
    for (let k = 0; k < 12; k++) {
      const x = fx0 - k * 0.2;
      if ([0.82, 0, -0.74].every((m) => spotX.every((sx) => Math.abs(x + m * FS - sx) > 0.4))) {
        fx = x;
        break;
      }
    }
    frigate(b, fx, WY - 0.06, fz, FS);
    for (const [px, side] of [[fx + 1.35 * FS, 1], [fx - 1.4 * FS, -1]]) {
      const q = nearest(0, px + side * 0.6);
      if (q) line([px, WY + 0.28, fz - 0.15], q);
    }
    const clear = (x, far) => {
      if (bb && x > bb.x0 - 0.8 && x < bb.x1 + 2.9) return false;
      if (far && x > fx - 2.4 && x < fx + 2.7) return false;
      return true;
    };

    // yachts moored in little groups along both walls, with lines ashore
    let k = 0;
    for (const [zz, rot, off, side] of [[zA + 0.19, 0, 0, 0], [zB - 0.19, PI, 3.2, 1]]) {
      for (let g0 = xa + off; g0 < xb; g0 += 7.5) {
        const n = 2 + ((rng() * 2) | 0);
        for (let i = 0; i < n; i++) {
          const x = g0 + i * 1.08;
          if (!clear(x, !side) || x > xb) continue;
          boatAt(b, x, WY, zz, rot + (rng() - 0.5) * 0.08, 1, (p) => yacht(p, k++));
          const bow = x + (side ? -0.36 : 0.36);
          const q = nearest(side, bow);
          if (q && Math.abs(q[0] - bow) < 0.9) line([bow, WY + 0.1, zz + (side ? 0.06 : -0.06)], q);
        }
        const bx = g0 + n * 1.08 + 0.6;
        if (clear(bx, !side)) buoy(b, bx, WY, zz + (rot ? -0.15 : 0.15), k % 2 === 0);
      }
    }
    // boats under way: launches one way, a rowing eight and a launch the other.
    // Each lane is one baked group that slides and wraps by its period, so the
    // launches of a lane look alike: they trade places when it wraps.
    const period = 15;
    const n = Math.ceil((xb - xa) / period) + 1;
    const laneA = new Bake();
    const laneB = new Bake();
    const zLA = zA + Math.max(len * 0.42, 0.06 + 0.44 * FS + 0.25);
    const zLB = zA + len * 0.66;
    for (let i = 0; i < n; i++) {
      const x0 = xa + i * period;
      boatAt(laneA, x0 + 2, WY, zLA, 0, 1, (p) => launch(p, 1));
      boatAt(laneB, x0 + 5, WY, zLB, PI, 1, (p) => rowingEight(p));
      boatAt(laneB, x0 + 12, WY, zLB, PI, 1, (p) => launch(p, 2));
    }
    const gA = laneA.build();
    const gB = laneB.build();
    gA.name = 'buenosaires-boats-a';
    gB.name = 'buenosaires-boats-b';
    object.add(gA, gB);
    anim.push((t) => {
      gA.position.x = ((t * 0.32) % period) - period;
      gB.position.x = -((t * 0.22) % period);
    });
  }

  return {
    object,
    update(t) {
      for (let i = 0; i < anim.length; i++) anim[i](t);
    },
  };
}
