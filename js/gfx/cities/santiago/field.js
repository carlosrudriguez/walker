/**
 * Santiago's playing field, laid anew for every shape of screen: at the two-way
 * cycle track a warning to look both ways, in the player's language, with paths
 * through the grass median and arrows both ways; puddles from last night's rain,
 * worn paint, fallen plane leaves, and slim LED lamps in the hedge by the photo
 * spots. Decals share one painted atlas. Called through `field` in ../santiago.js.
 * Uses kit.js, the levels of ground.js, the rules of world.js and i18n.js.
 */
import { THREE, G, canvasTex, col, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { CENTER, GRID_W } from '../../../world.js';
import { language, t } from '../../../i18n.js';

const PI = Math.PI;

// A box beam running from point p to point q.
function beam(p, q, w, t = w) {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const dz = q[2] - p[2];
  const g = new THREE.BoxGeometry(w, t, Math.hypot(dx, dy, dz));
  g.rotateX(-Math.atan2(dy, Math.hypot(dx, dz)));
  g.rotateY(Math.atan2(dx, dz));
  g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
  return g;
}

// Textured, vertex-coloured flat quads collected into one geometry.
class Quads {
  constructor() {
    this.p = [];
    this.u = [];
    this.c = [];
  }

  // a bottom-left, b bottom-right, c top-right, d top-left; uv rectangle u0 v0 .. u1 v1
  quad(a, b, c, d, u0, v0, u1, v1, lo = '#ffffff', hi = lo) {
    const cl = col(lo);
    const ch = col(hi);
    const put = (p, u, v, k) => {
      this.p.push(p[0], p[1], p[2]);
      this.u.push(u, v);
      this.c.push(k.r, k.g, k.b);
    };
    put(a, u0, v0, cl);
    put(b, u1, v0, cl);
    put(c, u1, v1, ch);
    put(a, u0, v0, cl);
    put(c, u1, v1, ch);
    put(d, u0, v1, ch);
  }

  get empty() {
    return this.p.length === 0;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    g.computeVertexNormals();
    return g;
  }
}

// The field decal atlas, 1024 x 512, repainted when the language changes.
//   y   0..128   warning with arrows both ways
//   y 128..256   double arrow | tactile strip | worn patch | wet patch
//   y 256..512   four drifts of fallen plane leaves
const FA = {
  text: [0, 0, 1024, 128],
  arrows: [0, 128, 256, 256],
  tactile: [256, 128, 512, 256],
  worn: [512, 128, 768, 256],
  wet: [768, 128, 1024, 256],
  leaves: [[0, 256, 256, 512], [256, 256, 512, 512], [512, 256, 768, 512], [768, 256, 1024, 512]],
};
let fieldTex = null;
let fieldTexLanguage;
function fieldAtlas() {
  if (fieldTex && fieldTexLanguage === language.locale) return fieldTex;
  fieldTexLanguage = language.locale;
  fieldTex = canvasTex(1024, 512, (c) => {
    const rng = mulberry(4242);
    c.clearRect(0, 0, 1024, 512);
    // the warning, in yellow road paint with a worn edge
    const arrow = (x, y, s, dir) => {
      c.beginPath();
      c.moveTo(x + dir * s, y);
      c.lineTo(x, y - s * 0.62);
      c.lineTo(x, y - s * 0.24);
      c.lineTo(x - dir * s * 0.9, y - s * 0.24);
      c.lineTo(x - dir * s * 0.9, y + s * 0.24);
      c.lineTo(x, y + s * 0.24);
      c.lineTo(x, y + s * 0.62);
      c.closePath();
      c.fill();
    };
    c.font = 'bold 96px Arial, Helvetica, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.save();
    c.translate(512, 68);
    c.scale(0.8, 1);
    c.strokeStyle = 'rgba(38,40,46,0.9)';
    c.lineWidth = 14;
    const warning = t('look');
    c.strokeText(warning, 0, 0, 970);
    c.fillStyle = '#ffd20f';
    c.fillText(warning, 0, 0, 970);
    c.restore();
    c.fillStyle = 'rgba(38,40,46,0.9)';
    arrow(58, 64, 52, -1);
    arrow(966, 64, 52, 1);
    c.fillStyle = '#ffd20f';
    arrow(62, 64, 40, -1);
    arrow(962, 64, 40, 1);
    // double arrow: one each way, stacked
    c.fillStyle = '#ffffff';
    arrow(128, 162, 52, -1);
    arrow(128, 222, 52, 1);
    // tactile strip: yellow with rows of domes
    c.fillStyle = '#e8b917';
    c.fillRect(256, 128, 256, 128);
    for (let y = 140; y < 256; y += 24) {
      for (let x = 268 + ((y / 24) % 2) * 12; x < 512; x += 24) {
        c.fillStyle = 'rgba(120,90,10,0.55)';
        c.beginPath();
        c.arc(x + 1.5, y + 1.5, 7, 0, PI * 2);
        c.fill();
        c.fillStyle = '#f7d34a';
        c.beginPath();
        c.arc(x, y, 6.5, 0, PI * 2);
        c.fill();
      }
    }
    // worn patch: grey scuffs, soft at the edges (tinted to the road)
    const blot = (cx, cy, rx, ry, n, alpha) => {
      for (let i = 0; i < n; i++) {
        const x = cx + (rng() - 0.5) * rx * 1.5;
        const y = cy + (rng() - 0.5) * ry * 1.5;
        const r = 6 + rng() * 22;
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(255,255,255,${alpha})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      }
    };
    c.save();
    c.beginPath();
    c.rect(512, 128, 256, 128);
    c.clip();
    blot(640, 192, 150, 70, 90, 0.5);
    c.restore();
    c.save();
    c.beginPath();
    c.rect(768, 128, 256, 128);
    c.clip();
    blot(896, 192, 140, 64, 110, 0.55);
    c.restore();
    // fallen leaves of the plane trees, in ochres and browns
    const leafCols = ['#c58a2b', '#d9a441', '#a8662a', '#8a5a2a', '#e2b75a', '#b5772f'];
    FA.leaves.forEach(([x0, y0], k) => {
      const n = 26 + k * 6;
      for (let i = 0; i < n; i++) {
        const a = rng() * PI * 2;
        const r = Math.pow(rng(), 0.7) * 100;
        const x = x0 + 128 + Math.cos(a) * r;
        const y = y0 + 128 + Math.sin(a) * r * 0.8;
        const s = 9 + rng() * 9;
        c.save();
        c.translate(x, y);
        c.rotate(rng() * PI * 2);
        c.fillStyle = 'rgba(60,40,20,0.25)';
        c.beginPath();
        c.ellipse(2, 2, s, s * 0.8, 0, 0, PI * 2);
        c.fill();
        c.fillStyle = leafCols[(rng() * leafCols.length) | 0];
        c.beginPath();
        // a lobed plane leaf
        for (let j = 0; j <= 10; j++) {
          const t = (j / 10) * PI * 2;
          const rr = s * (0.75 + 0.3 * Math.cos(t * 5));
          c.lineTo(Math.cos(t) * rr, Math.sin(t) * rr * 0.9);
        }
        c.fill();
        c.strokeStyle = 'rgba(90,55,20,0.6)';
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(0, s * 0.9);
        c.lineTo(0, -s * 0.6);
        c.stroke();
        c.restore();
      }
    });
  });
  return fieldTex;
}

// A puddle outline: an irregular blob rx by rz, lying flat.
function puddleGeo(rx, rz, rng) {
  const pts = [];
  const n = 14;
  const ph = rng() * 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2;
    const r = 1 + 0.18 * Math.sin(a * 2 + ph) + 0.1 * Math.sin(a * 3 + ph * 2) + (rng() - 0.5) * 0.12;
    pts.push(new THREE.Vector2(Math.cos(a) * rx * r, Math.sin(a) * rz * r));
  }
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts));
  g.rotateX(-PI / 2);
  return g;
}

// A modern LED street light for the hedge beside the photo spots, its arm out over the road.
function fieldLamp(b, x, y, z, h) {
  const c = '#3d4651';
  b.add(G.cyl(0.035, 0.045, 0.1, 8, { base: true }), c, { at: [x, y, z], mat: 'metal' });
  b.add(G.cyl(0.014, 0.022, h, 6, { base: true }), c, { at: [x, y, z], mat: 'metal' });
  b.add(beam([x, y + h - 0.05, z], [x, y + h + 0.03, z + 0.3], 0.02), c, { mat: 'metal' });
  b.add(G.rbox(0.07, 0.026, 0.2, 0.01), '#e4e8eb', { at: [x, y + h + 0.04, z + 0.36], mat: 'paint' });
  b.add(G.box(0.046, 0.008, 0.14), '#fff4d2', { at: [x, y + h + 0.024, z + 0.36], mat: 'glow' });
  // a small blue street sign on the post
  b.add(G.box(0.2, 0.07, 0.01), '#1f4f9a', { at: [x + 0.1, y + 0.82, z + 0.025], mat: 'paint' });
  b.add(G.box(0.18, 0.012, 0.011), '#f2f2f2', { at: [x + 0.1, y + 0.82, z + 0.026] });
}

export function fieldArt(ctx) {
  const { game, field: F } = ctx;
  const b = ctx.bake;
  const d = F.d;
  const R = game.rows.length;
  const object = new THREE.Group();
  object.name = 'santiago-field';
  const q = new Quads();
  const rng = mulberry(31337);
  let reach = 4;
  for (const v of F.half) if (v > reach) reach = v;
  const cA = Math.max(0, CENTER - reach - 3);
  const cB = Math.min(GRID_W - 1, CENTER + reach + 3);
  const z0 = (r) => r * d; // far edge of a row
  const lift = 0.004;

  // one flat decal from the atlas, centred on (x, z), w across and h deep, turned by rot
  const decal = (slot, x, y, z, w, h, tint = '#ffffff', rot = 0, flip = false) => {
    const [a0, b0, a1, b1] = slot;
    const u0 = a0 / 1024;
    const u1 = a1 / 1024;
    const v0 = 1 - b1 / 512;
    const v1 = 1 - b0 / 512;
    const cs = Math.cos(rot);
    const sn = Math.sin(rot);
    const P = (dx, dz) => [x + dx * cs - dz * sn, y + lift, z + dx * sn + dz * cs];
    const [ua, ub] = flip ? [u1, u0] : [u0, u1];
    q.quad(P(-w / 2, h / 2), P(w / 2, h / 2), P(w / 2, -h / 2), P(-w / 2, -h / 2), ua, v0, ub, v1, tint);
  };
  const surfY = (cell) => (cell.k === 'road' ? 0 : PAVE_H);

  // ---- lamp posts in the hedge beside the photo spots ----
  const far = game.cells[0];
  const isSpot = (c) => far[c] && far[c].style === 'spot';
  for (let c = cA; c <= cB; c++) {
    if (!far[c] || far[c].style !== 'hedge') continue;
    // one beside each photo spot, and others at intervals along the hedge
    const bySpot = isSpot(c + 1);
    if (!bySpot && (isSpot(c - 1) || isSpot(c + 2) || isSpot(c - 2) || (((c - CENTER) % 6) + 6) % 6 !== 0)) continue;
    fieldLamp(b, F.x(c) + (bySpot ? 0.28 : 0), PAVE_H + 0.03, F.z(0) - Math.min(0.18, d * 0.18), 1.15);
  }

  // ---- the two-way cycle track: crossing paths, the warning and arrows both ways ----
  for (let r = 1; r < R - 1; r++) {
    if (!game.rows[r].twoWay) continue;
    const zTop = z0(r);
    const zBot = z0(r + 1);
    const above = game.rows[r - 1];
    const below = game.rows[r + 1];
    for (let c = cA + 1; c < cB; c++) {
      if ((((c - CENTER) % 6) + 6) % 6 !== 3) continue;
      const x = F.x(c);
      const wob = (rng() - 0.5) * 0.04;
      // on the near side: the warning at the kerb and a tactile strip
      if (below && below.kind === 'safe') {
        const zt = zBot + 0.24;
        decal(FA.text, x + wob, PAVE_H, zt, 2.7, 0.34, '#ffffff');
        decal(FA.tactile, x, PAVE_H, zBot + 0.5, 0.9, 0.14, '#ffffff');
      }
      // on the far side, a paved path through the grass median, with the same warning
      if (above && above.kind === 'safe') {
        if (above.style === 'grass') {
          const pz = z0(r - 1);
          b.add(G.box(2.9, 0.012, d - 0.1, { base: true }), '#c4bba8', { at: [x, PAVE_H, pz + d / 2] });
          b.add(G.box(2.82, 0.006, d - 0.14, { base: true }), '#d8d0bf', { at: [x, PAVE_H + 0.012, pz + d / 2] });
          for (let k = 1; k < 4; k++) b.add(G.box(2.82, 0.002, 0.008, { base: true }), '#b9b09d', { at: [x, PAVE_H + 0.018, pz + 0.06 + (k * (d - 0.12)) / 4] });
        }
        const zt = zTop - 0.24;
        decal(FA.text, x - wob, PAVE_H + 0.02, zt, 2.7, 0.34, '#ffffff');
        decal(FA.tactile, x, PAVE_H + 0.02, zTop - 0.5, 0.9, 0.14, '#ffffff');
      }
      // arrows both ways on the track itself, either side of the crossing
      for (const s of [-1, 1]) decal(FA.arrows, x + s * 0.75, 0, (zTop + zBot) / 2, 0.46, 0.46, '#f4f4f4');
    }
  }

  // ---- puddles from last night's rain, wet rims, worn paint and fallen leaves ----
  for (let r = 0; r < R; r++) {
    const row = game.cells[r];
    const info = game.rows[r];
    for (let c = cA; c <= cB; c++) {
      const cell = row[c];
      if (!cell || cell.spot) continue;
      const x = F.x(c);
      const zr = z0(r);
      const y = surfY(cell);
      const p = rng();
      if (cell.k === 'road') {
        // puddles gather in the gutters next to a kerb
        const kerbAbove = r > 0 && game.rows[r - 1].kind !== 'lane';
        const kerbBelow = r < R - 1 && game.rows[r + 1].kind !== 'lane';
        if ((kerbAbove || kerbBelow) && p < 0.16) {
          const zp = kerbAbove ? zr + 0.12 + rng() * 0.06 : zr + d - 0.12 - rng() * 0.06;
          const rx = 0.22 + rng() * 0.28;
          const rz = 0.07 + rng() * 0.05;
          decal(FA.wet, x + 0.1, y, zp, rx * 3, rz * 3.4, '#33363c');
          b.add(puddleGeo(rx, rz, rng), '#9ec4e6', { at: [x + 0.1, y + 0.006, zp], mat: 'glass' });
        } else if (info.kind === 'lane' && !info.twoWay && p > 0.86) {
          // tyres have worn the paint along the lane line
          decal(FA.worn, x + rng() - 0.5, y, zr + (rng() < 0.5 ? 0.02 : d - 0.02), 0.9, 0.26, info.lane && info.lane.surface === 'bus' ? '#8a4d46' : '#4a4c52', rng() * 0.3 - 0.15);
        }
        if ((kerbAbove || kerbBelow) && rng() < 0.12) {
          const lz = kerbAbove ? zr + 0.1 : zr + d - 0.1;
          decal(FA.leaves[(rng() * 4) | 0], x + rng() - 0.5, y, lz, 0.7, 0.35, '#ffffff', rng() * 0.4 - 0.2);
        }
        continue;
      }
      if (cell.k !== 'walk') continue;
      if (info.kind === 'safe' || info.kind === 'start') {
        if (p < 0.09 && cell.style !== 'grass') {
          const rx = 0.16 + rng() * 0.2;
          const rz = 0.08 + rng() * 0.08;
          const zp = zr + d * (0.3 + rng() * 0.4);
          decal(FA.wet, x + rng() * 0.4 - 0.2, y, zp, rx * 3, rz * 3.4, '#8a8478');
          b.add(puddleGeo(rx, rz, rng), '#a9cbe8', { at: [x + rng() * 0.2 - 0.1, y + 0.006, zp], mat: 'glass' });
        } else if (p < 0.4) {
          decal(FA.leaves[(rng() * 4) | 0], x + rng() - 0.5, y, zr + d * (0.15 + rng() * 0.7), 0.55 + rng() * 0.35, 0.3 + rng() * 0.2, '#ffffff', rng() * PI);
        }
      }
    }
  }

  if (!q.empty) {
    const mesh = new THREE.Mesh(
      q.geometry(),
      new THREE.MeshStandardMaterial({
        map: fieldAtlas(), vertexColors: true, transparent: true, depthWrite: false, roughness: 0.75,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }),
    );
    mesh.receiveShadow = true;
    mesh.renderOrder = 1;
    mesh.name = 'santiago-decals';
    object.add(mesh);
  }
  return { object, update() {} };
}
