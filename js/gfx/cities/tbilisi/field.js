/**
 * Tbilisi's own detail for the playing field: pools of lamplight, fallen plane
 * leaves and the odd Georgian cross inlaid in the paving, and slender lamp posts
 * in the hedges by the photo spots. Everything a walker can step on stays flat.
 * Uses kit.js; called through `field` in ../tbilisi.js.
 */
import { THREE, G, canvasTex, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { CENTER } from '../../../world.js';

let GLOW_TEX = null;
function glowTex() {
  if (!GLOW_TEX) {
    GLOW_TEX = canvasTex(64, 64, (c) => {
      const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.22, 'rgba(255,255,255,0.42)');
      gr.addColorStop(0.55, 'rgba(255,255,255,0.1)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr;
      c.fillRect(0, 0, 64, 64);
    });
  }
  return GLOW_TEX;
}

// Additive light quads: soft halos round lamps and pools of light on the ground.
class Lights {
  constructor() {
    this.pos = [];
    this.uv = [];
    this.col = [];
    this.c = new THREE.Color();
  }

  push(p, color, k) {
    this.c.set(color);
    const u = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(p[i][0], p[i][1], p[i][2]);
      this.col.push(this.c.r * k, this.c.g * k, this.c.b * k);
    }
    this.uv.push(...u);
  }

  // a halo that faces the game camera
  halo(x, y, z, s, color = '#ffc878', k = 0.6) {
    const uy = 0.682 * s;
    const uz = -0.731 * s;
    this.push([[x - s, y - uy, z - uz], [x + s, y - uy, z - uz], [x + s, y + uy, z + uz], [x - s, y + uy, z + uz]], color, k);
  }

  // a pool of light lying on the ground
  pool(x, y, z, s, color = '#ffb866', k = 0.3, sz = s) {
    this.push([[x - s, y, z + sz], [x + s, y, z + sz], [x + s, y, z - sz], [x - s, y, z - sz]], color, k);
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    const tex = glowTex();
    const mesh = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({
        map: tex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending,
        depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide,
      }),
    );
    mesh.renderOrder = 5;
    return mesh;
  }
}

let ARM = null; // one arm of a Bolnisi cross, flat on the ground

// Detail for the playing field. Everything the walker can step on gets only
// flat paint: pools of lamplight, fallen plane leaves and the odd inlaid
// Georgian cross. Slender lamp posts rise out of the hedges by the photo spots.
export function field(ctx) {
  const { game, field: F } = ctx;
  const B = ctx.bake;
  const d = F.d;
  const lights = new Lights();
  const rng = mulberry(2024);
  const object = new THREE.Group();
  object.name = 'tbilisi-field';
  const R = game.rows.length;
  const span = (r) => [Math.max(0, CENTER - F.half[r] - 3), Math.min(game.cells[r].length - 1, CENTER + F.half[r] + 3)];
  const y = PAVE_H;

  // lamp posts standing in the hedge either side of each photo spot
  const far = game.cells[0];
  const posts = [];
  for (const sp of game.spots) {
    if (sp.row !== 0) continue;
    for (const sd of [-1, 1]) {
      const c = sp.col + sd;
      if (far[c] && far[c].style === 'hedge') posts.push(F.x(c) - sd * 0.3);
    }
  }
  const z0 = F.z(0);
  for (const x of posts) {
    B.add(G.cyl(0.05, 0.06, 0.1, 8, { base: true }), '#1f232c', { at: [x, y, z0], mat: 'metal' });
    B.add(G.cyl(0.018, 0.026, 1.0, 6, { base: true }), '#262a36', { at: [x, y, z0], mat: 'metal' });
    B.add(G.cyl(0.03, 0.03, 0.03, 6, { base: true }), '#262a36', { at: [x, y + 0.98, z0], mat: 'metal' });
    B.add(G.box(0.07, 0.1, 0.07, { base: true }), '#ffe2a6', { at: [x, y + 1.01, z0], mat: 'glow' });
    for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.add(G.box(0.01, 0.1, 0.01, { base: true }), '#262a36', { at: [x + ex * 0.037, y + 1.01, z0 + ez * 0.037], mat: 'metal' });
    B.add(G.pyramid(0.11, 0.06), '#262a36', { at: [x, y + 1.11, z0], mat: 'metal' });
    B.add(G.sphere(0.014, 6, 5), '#262a36', { at: [x, y + 1.18, z0], mat: 'metal' });
    lights.halo(x, y + 1.06, z0, 0.34, '#ffc070', 0.55);
    lights.pool(x, 0.006, F.z(1) - d * 0.22, 0.85, '#ffab55', 0.2, 0.42 * d);
  }

  // pools of warm lamplight along the pavements, as if from lamps just out of view
  for (let r = 1; r < R; r++) {
    const kind = game.rows[r].kind;
    if (kind !== 'safe' && kind !== 'start') continue;
    const [cA, cB] = span(r);
    const phase = (r * 1.37) % 2.6;
    for (let x = F.x(cA) + phase; x < F.x(cB); x += 2.6) {
      const big = rng();
      lights.pool(x, y + 0.004, F.z(r) - d * 0.1 + (rng() - 0.5) * d * 0.16, 1.0 + big * 0.35, '#ffa24a', 0.24 + big * 0.08, (0.46 + big * 0.08) * d);
    }
  }

  // fallen plane leaves and the odd Georgian cross set into the paving
  const leafCols = ['#c98a3a', '#d9a441', '#a8602c', '#8a5a2a', '#b77a36'];
  const leaf = G.plane(0.07, 0.045).rotateX(-Math.PI / 2);
  const arm = ARM || (ARM = G.extrude([[-0.06, 0], [0.06, 0], [0.16, 0.44], [-0.16, 0.44]], 0.003).rotateX(-Math.PI / 2));
  for (let r = 0; r < R; r++) {
    const row = game.cells[r];
    const [cA, cB] = span(r);
    const pave = game.rows[r].kind === 'safe' || game.rows[r].kind === 'start';
    for (let c = cA; c <= cB; c++) {
      const cell = row[c];
      if (!cell || cell.k !== 'walk') continue;
      if (rng() < 0.22) {
        const lx = F.x(c) + (rng() - 0.5) * 0.7;
        const lz = F.z(r) + (rng() - 0.5) * d * 0.7;
        const n = 2 + ((rng() * 5) | 0);
        for (let i = 0; i < n; i++) {
          B.add(leaf, leafCols[(rng() * leafCols.length) | 0], { at: [lx + (rng() - 0.5) * 0.3, y + 0.003 + i * 0.0004, lz + (rng() - 0.5) * 0.24], rot: [0, rng() * 6.3, 0], scale: 0.7 + rng() * 0.6 });
        }
      }
    }
    if (!pave) continue;
    // a cross every few metres, away from the middle column
    for (let c = cA + 2; c <= cB - 2; c++) {
      if (((c - CENTER + r * 5) % 11 + 11) % 11 !== 0 || c === CENTER) continue;
      const cx = F.x(c);
      const cz = F.z(r);
      // a worn painted Bolnisi cross: four flared arms in a ring
      const S = 0.34;
      B.add(G.cyl(S * 0.6, S * 0.6, 0.003, 20, { base: true }), '#b7ab98', { at: [cx, y + 0.001, cz] });
      B.add(G.cyl(S * 0.54, S * 0.54, 0.004, 20, { base: true }), '#ddd3c2', { at: [cx, y + 0.0012, cz] });
      for (let k = 0; k < 4; k++) {
        B.add(arm, '#a9463c', { at: [cx, y + 0.0045, cz], rot: [0, (k * Math.PI) / 2, 0], scale: S });
      }
    }
  }

  object.add(lights.build());
  return { object };
}
