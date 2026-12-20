// Rome: a golden late afternoon sliding into a rose-and-apricot dusk.
//
// The band: the Colosseum (a true elliptical ring of arcades, broken down in
// its famous diagonal), the Roman Forum with the white Vittoriano behind it,
// St Peter's Basilica, Castel Sant'Angelo; ochre palazzi under terracotta
// tiles, church domes, a brick campanile, Trajan's Column, umbrella pines,
// cypresses, Vespas and cafe tables.
//
// The field is a labyrinth: this file turns its block cells into the centro
// storico seen from above and models the monuments of the four piazzas (the
// Trevi Fountain, the Spanish Steps, the Four Rivers, the Pantheon).

import { THREE, Bake, G, MAT, canvasTex, flag, mulberry } from '../kit.js';
import { PAVE_H } from '../ground.js';
import { CENTER } from '../../world.js';

const Y = PAVE_H;
const TAU = Math.PI * 2;

// ---------- small helpers ----------

const _a = new THREE.Color();
const _b = new THREE.Color();
function mix(a, b, k) {
  return `#${_a.set(a).lerp(_b.set(b), Math.max(0, Math.min(1, k))).getHexString()}`;
}

// add() bound to a local origin
function local(b, ox, oy, oz) {
  return (geo, color, o = {}) => {
    const at = o.at || [0, 0, 0];
    return b.add(geo, color, { ...o, at: [ox + at[0], oy + at[1], oz + at[2]] });
  };
}

// add() bound to a local origin and a yaw: offsets are rotated around y
function turned(b, ox, oy, oz, yaw) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return (geo, color, o = {}) => {
    const at = o.at || [0, 0, 0];
    return b.add(geo, color, { ...o, at: [ox + at[0] * c + at[2] * s, oy + at[1], oz - at[0] * s + at[2] * c], rot: [0, yaw, 0] });
  };
}

function circle(n, t0 = 0, t1 = TAU) {
  const out = [];
  for (let i = 0; i <= n; i++) out.push(t0 + ((t1 - t0) * i) / n);
  return out;
}

// Angles that divide an ellipse into n pieces of equal arc length.
function equalArc(a, b, n) {
  const M = 1440;
  const cum = new Float64Array(M + 1);
  let px = a;
  let pz = 0;
  for (let i = 1; i <= M; i++) {
    const t = (i / M) * TAU;
    const x = a * Math.cos(t);
    const z = b * Math.sin(t);
    cum[i] = cum[i - 1] + Math.hypot(x - px, z - pz);
    px = x;
    pz = z;
  }
  const out = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const target = (cum[M] * k) / n;
    while (cum[j + 1] < target) j++;
    out.push(((j + (target - cum[j]) / (cum[j + 1] - cum[j])) / M) * TAU);
  }
  return out;
}

// Skin stretched over a stack of ellipses [[a, b, y], ...] sampled at `thetas`.
// Listing the rings bottom-to-top gives a surface that faces outwards,
// outside-to-inside at one height gives one that faces up.
function loft(rings, thetas, smooth = false) {
  const n = thetas.length - 1;
  const closed = Math.abs(thetas[n] - thetas[0] - TAU) < 1e-6;
  const per = closed ? n : n + 1;
  const pos = [];
  const idx = [];
  const pushRing = (R) => {
    for (let i = 0; i < per; i++) pos.push(R[0] * Math.cos(thetas[i]), R[2], R[1] * Math.sin(thetas[i]));
  };
  const band = (lo, hi) => {
    for (let i = 0; i < n; i++) {
      const p = lo + i;
      const q = lo + ((i + 1) % per);
      const p1 = hi + i;
      const q1 = hi + ((i + 1) % per);
      idx.push(p, p1, q, p1, q1, q);
    }
  };
  if (smooth) {
    rings.forEach(pushRing);
    for (let r = 0; r < rings.length - 1; r++) band(r * per, (r + 1) * per);
  } else {
    for (let r = 0; r < rings.length - 1; r++) {
      pushRing(rings[r]);
      pushRing(rings[r + 1]);
      band(r * 2 * per, r * 2 * per + per);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Round surface of revolution (smooth), profile [[r, y], ...] bottom to top.
function turn(profile, seg = 24, smooth = true) {
  return loft(profile.map(([r, y]) => [r, r, y]), circle(seg), smooth);
}

// A wall panel w wide and h tall with an arched opening that reaches the floor.
function archPanel(w, h, aw, spring, t, seg = 6) {
  const pts = [[-w / 2, 0], [-aw / 2, 0], [-aw / 2, spring]];
  for (let i = 1; i < seg; i++) {
    const a = Math.PI - (i / seg) * Math.PI;
    pts.push([(Math.cos(a) * aw) / 2, spring + (Math.sin(a) * aw) / 2]);
  }
  pts.push([aw / 2, spring], [aw / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]);
  return G.extrude(pts, t);
}

// A geometry turned before it is baked (for parts that need more than a yaw).
function rx(g, a) {
  g.rotateX(a);
  return g;
}
function rz(g, a) {
  g.rotateZ(a);
  return g;
}

// ---------- textured walls and roofs (one draw call each) ----------

class TexBake {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
  }

  tri(a, b, c, ua, ub, uc, ca, cb, cc) {
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = c[0] - a[0];
    const vy = c[1] - a[1];
    const vz = c[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    this.u.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    this.c.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
  }

  // a, b along the bottom, then c above b and d above a
  quad(a, b, c, d, u0, v0, u1, v1, lo, hi) {
    this.tri(a, b, c, [u0, v0], [u1, v0], [u1, v1], lo, lo, hi);
    this.tri(a, c, d, [u0, v0], [u1, v1], [u0, v1], lo, hi, hi);
  }

  build(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    const mesh = new THREE.Mesh(g, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

// Four bays by four storeys of Roman palazzo, painted almost white so that the
// wall colour comes from the vertex colours.
function facadeMaps() {
  const W = 512;
  const H = 512;
  const bw = W / 4;
  const fh = H / 4;
  const rng = mulberry(7071);
  const cells = [];
  for (let i = 0; i < 16; i++) cells.push({ lit: rng() < 0.2, closed: rng() < 0.42, door: rng() < 0.3 });
  const shutter = '#6f8273';
  const slats = (c, x, y, w, h) => {
    c.fillStyle = shutter;
    c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(0,0,0,0.22)';
    for (let yy = y + 3; yy < y + h; yy += 5) c.fillRect(x, yy, w, 1.5);
  };
  const paint = (c, emissive) => {
    if (emissive) {
      c.fillStyle = '#000';
      c.fillRect(0, 0, W, H);
    } else {
      c.fillStyle = '#ddd6cb';
      c.fillRect(0, 0, W, H);
      const r2 = mulberry(31);
      for (let i = 0; i < 240; i++) {
        c.fillStyle = r2() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(70,35,10,0.05)';
        c.fillRect(r2() * W, r2() * H, 20 + r2() * 80, 5 + r2() * 26);
      }
    }
    for (let f = 0; f < 4; f++) {
      const y0 = H - (f + 1) * fh; // canvas y of the top of this storey
      for (let k = 0; k < 4; k++) {
        const cell = cells[f * 4 + k];
        const cx = k * bw + bw / 2;
        if (f === 0) {
          // ground floor: arched doorways and shop fronts in rusticated stone
          const aw = 58;
          const ah = 84;
          const top = y0 + fh - ah;
          if (emissive) {
            if (cell.lit) {
              c.fillStyle = '#ffcf86';
              c.fillRect(cx - aw / 2 + 5, top + 26, aw - 10, ah - 30);
            }
            continue;
          }
          c.fillStyle = '#f6f1e8';
          c.beginPath();
          c.moveTo(cx - aw / 2 - 6, y0 + fh);
          c.lineTo(cx - aw / 2 - 6, top + aw / 2);
          c.arc(cx, top + aw / 2, aw / 2 + 6, Math.PI, 0);
          c.lineTo(cx + aw / 2 + 6, y0 + fh);
          c.fill();
          c.fillStyle = cell.lit ? '#ffcf86' : cell.door ? '#5a4232' : '#3a3230';
          c.beginPath();
          c.moveTo(cx - aw / 2, y0 + fh);
          c.lineTo(cx - aw / 2, top + aw / 2);
          c.arc(cx, top + aw / 2, aw / 2, Math.PI, 0);
          c.lineTo(cx + aw / 2, y0 + fh);
          c.fill();
          if (cell.door) {
            c.fillStyle = 'rgba(0,0,0,0.3)';
            c.fillRect(cx - 1, top + 6, 2, ah - 6);
            c.fillRect(cx - aw / 2, top + aw / 2, aw, 2);
          }
          continue;
        }
        const ww = f === 1 ? 40 : f === 2 ? 36 : 34;
        const wh = f === 1 ? 74 : f === 2 ? 60 : 42;
        const top = y0 + fh - 24 - wh;
        if (emissive) {
          if (cell.lit && !cell.closed) {
            c.fillStyle = '#ffc878';
            c.fillRect(cx - ww / 2, top, ww, wh);
          }
          continue;
        }
        // stone frame, hood and sill
        c.fillStyle = '#fbf8f1';
        c.fillRect(cx - ww / 2 - 6, top - 6, ww + 12, wh + 12);
        if (f === 1) {
          c.fillRect(cx - ww / 2 - 13, top - 15, ww + 26, 7);
          c.fillStyle = 'rgba(40,20,10,0.25)';
          c.fillRect(cx - ww / 2 - 13, top - 8, ww + 26, 2);
        }
        c.fillStyle = '#fbf8f1';
        c.fillRect(cx - ww / 2 - 10, top + wh + 6, ww + 20, 5);
        c.fillStyle = 'rgba(40,20,10,0.28)';
        c.fillRect(cx - ww / 2 - 10, top + wh + 11, ww + 20, 3);
        if (cell.closed) {
          slats(c, cx - ww / 2, top, ww, wh);
          c.fillStyle = 'rgba(0,0,0,0.35)';
          c.fillRect(cx - 1, top, 2, wh);
        } else {
          c.fillStyle = cell.lit ? '#ffc878' : '#39424d';
          c.fillRect(cx - ww / 2, top, ww, wh);
          c.fillStyle = cell.lit ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.14)';
          c.fillRect(cx - ww / 2, top, ww, wh * 0.4);
          c.fillStyle = 'rgba(0,0,0,0.3)';
          c.fillRect(cx - 1, top, 2, wh);
          // shutter leaves folded back against the wall
          slats(c, cx - ww / 2 - 6 - 15, top, 15, wh);
          slats(c, cx + ww / 2 + 6, top, 15, wh);
        }
      }
      if (emissive) continue;
      if (f === 0) {
        c.fillStyle = 'rgba(60,30,10,0.13)';
        for (let yy = y0 + 14; yy < y0 + fh; yy += 16) c.fillRect(0, yy, W, 2);
        c.fillStyle = 'rgba(0,0,0,0.2)';
        c.fillRect(0, y0 + fh - 9, W, 9);
        c.fillStyle = '#fbf8f1';
        c.fillRect(0, y0 - 4, W, 8);
        c.fillStyle = 'rgba(40,20,10,0.28)';
        c.fillRect(0, y0 + 4, W, 3);
      }
      if (f === 3) {
        const g = c.createLinearGradient(0, y0, 0, y0 + 20);
        g.addColorStop(0, 'rgba(50,25,10,0.5)');
        g.addColorStop(1, 'rgba(50,25,10,0)');
        c.fillStyle = g;
        c.fillRect(0, y0, W, 20);
      }
    }
  };
  const map = canvasTex(W, H, (c) => paint(c, false));
  const emissiveMap = canvasTex(W, H, (c) => paint(c, true));
  map.wrapS = emissiveMap.wrapS = THREE.RepeatWrapping;
  return { map, emissiveMap };
}

function tileMap() {
  return canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#e9e2da';
    c.fillRect(0, 0, w, h);
    const rng = mulberry(99);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 8; x++) {
        const v = rng();
        c.fillStyle = v > 0.5 ? `rgba(255,255,255,${(v - 0.5) * 0.5})` : `rgba(60,20,0,${(0.5 - v) * 0.4})`;
        c.fillRect(x * 16, y * 32, 16, 32);
      }
    }
    for (let x = 0; x < 8; x++) {
      const g = c.createLinearGradient(x * 16, 0, x * 16 + 16, 0);
      g.addColorStop(0, 'rgba(50,15,0,0.38)');
      g.addColorStop(0.3, 'rgba(255,255,255,0.12)');
      g.addColorStop(0.7, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(50,15,0,0.3)');
      c.fillStyle = g;
      c.fillRect(x * 16, 0, 16, h);
    }
    c.fillStyle = 'rgba(50,15,0,0.22)';
    for (let y = 0; y < 4; y++) c.fillRect(0, y * 32, w, 3);
  }, { repeat: [1, 1] });
}

const WALLS = ['#e2ab62', '#d08a55', '#dfa48f', '#ecd09c', '#d99a5e', '#c9795a', '#e6b98a'];
const ROOFS = ['#c26a42', '#b85f3c', '#cb774c', '#b0563a'];

// A palazzo: plinth, shuttered storeys, cornice, hipped tile roof, chimneys.
function palazzo(S, x, z, w, d, floors, tint, o = {}) {
  const { b, walls, roofs, rng } = S;
  const base = o.base === undefined ? 0.1 : o.base;
  const fh = o.fh || 0.5;
  const h = floors * fh;
  const y0 = Y + base;
  const y1 = y0 + h;
  const lo = new THREE.Color(mix(tint, '#7a4a30', 0.22)).multiplyScalar(1.12);
  const hi = new THREE.Color(mix(tint, '#fff0d0', 0.12)).multiplyScalar(1.16);
  b.add(G.box(w + 0.06, base, d + 0.06, { base: true }), mix(tint, '#6b5848', 0.5), { at: [x, Y, z] });
  const corners = [
    [x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2], [x - w / 2, z - d / 2],
  ];
  for (let i = 0; i < 4; i++) {
    const p = corners[i];
    const q = corners[(i + 1) % 4];
    const fw = i % 2 === 0 ? w : d;
    const nb = Math.max(1, Math.round(fw / 0.5));
    const u0 = Math.floor(rng() * 4) / 4;
    walls.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], u0, 0, u0 + nb / 4, floors / 4, lo, hi);
  }
  // cornice
  const trim = mix(tint, '#fff3dc', 0.6);
  b.add(G.box(w + 0.14, 0.05, d + 0.14), trim, { at: [x, y1 + 0.005, z] });
  b.add(G.box(w + 0.07, 0.035, d + 0.07), mix(trim, '#8a6a50', 0.3), { at: [x, y1 - 0.035, z] });
  // roof
  const rt = new THREE.Color(o.roof || ROOFS[Math.floor(rng() * ROOFS.length)]);
  const rlo = rt.clone().multiplyScalar(0.98);
  const rhi = rt.clone().multiplyScalar(1.3);
  const ov = 0.1;
  const W = w + ov * 2;
  const D = d + ov * 2;
  const ye = y1 + 0.03;
  const rh = Math.min(W, D) * 0.2 + 0.04;
  const yr = ye + rh;
  const k = 3.2; // texture repeats per unit
  if (o.flat) {
    // roof terrace with a parapet
    b.add(G.box(w, 0.02, d), '#b9a48a', { at: [x, y1 + 0.04, z] });
    for (const [dx, dz, ww, dd] of [[0, d / 2 - 0.03, w, 0.06], [0, -d / 2 + 0.03, w, 0.06], [w / 2 - 0.03, 0, 0.06, d], [-w / 2 + 0.03, 0, 0.06, d]]) {
      b.add(G.box(ww, 0.12, dd, { base: true }), trim, { at: [x + dx, y1 + 0.03, z + dz] });
    }
    return { top: y1 + 0.05 };
  }
  if (W >= D) {
    const rl = Math.max(0.02, (W - D) / 2);
    const sl = Math.hypot(D / 2, rh) * k;
    const A = [x - W / 2, ye, z + D / 2];
    const B = [x + W / 2, ye, z + D / 2];
    const C = [x + W / 2, ye, z - D / 2];
    const E = [x - W / 2, ye, z - D / 2];
    const R0 = [x - rl, yr, z];
    const R1 = [x + rl, yr, z];
    roofs.tri(A, B, R1, [A[0] * k, 0], [B[0] * k, 0], [R1[0] * k, sl], rlo, rlo, rhi);
    roofs.tri(A, R1, R0, [A[0] * k, 0], [R1[0] * k, sl], [R0[0] * k, sl], rlo, rhi, rhi);
    roofs.tri(C, E, R0, [-C[0] * k, 0], [-E[0] * k, 0], [-R0[0] * k, sl], rlo, rlo, rhi);
    roofs.tri(C, R0, R1, [-C[0] * k, 0], [-R0[0] * k, sl], [-R1[0] * k, sl], rlo, rhi, rhi);
    roofs.tri(B, C, R1, [-B[2] * k, 0], [-C[2] * k, 0], [-z * k, sl], rlo, rlo, rhi);
    roofs.tri(E, A, R0, [E[2] * k, 0], [A[2] * k, 0], [z * k, sl], rlo, rlo, rhi);
  } else {
    const rl = Math.max(0.02, (D - W) / 2);
    const sl = Math.hypot(W / 2, rh) * k;
    const A = [x - W / 2, ye, z + D / 2];
    const B = [x + W / 2, ye, z + D / 2];
    const C = [x + W / 2, ye, z - D / 2];
    const E = [x - W / 2, ye, z - D / 2];
    const R0 = [x, yr, z + rl];
    const R1 = [x, yr, z - rl];
    roofs.tri(A, B, R0, [A[0] * k, 0], [B[0] * k, 0], [x * k, sl], rlo, rlo, rhi);
    roofs.tri(C, E, R1, [-C[0] * k, 0], [-E[0] * k, 0], [-x * k, sl], rlo, rlo, rhi);
    roofs.tri(B, C, R1, [-B[2] * k, 0], [-C[2] * k, 0], [-R1[2] * k, sl], rlo, rlo, rhi);
    roofs.tri(B, R1, R0, [-B[2] * k, 0], [-R1[2] * k, sl], [-R0[2] * k, sl], rlo, rhi, rhi);
    roofs.tri(E, A, R0, [E[2] * k, 0], [A[2] * k, 0], [R0[2] * k, sl], rlo, rlo, rhi);
    roofs.tri(E, R0, R1, [E[2] * k, 0], [R0[2] * k, sl], [R1[2] * k, sl], rlo, rhi, rhi);
  }
  // eaves board under the tiles
  b.add(G.box(W - 0.02, 0.025, D - 0.02), '#8a5a40', { at: [x, ye - 0.012, z] });
  // chimneys
  const nCh = o.chimneys === undefined ? 1 + Math.floor(rng() * 2) : o.chimneys;
  for (let i = 0; i < nCh; i++) {
    const cxp = x + (rng() - 0.5) * w * 0.6;
    const czp = z + (rng() - 0.5) * d * 0.5;
    b.add(G.box(0.1, rh + 0.14, 0.1, { base: true }), mix(tint, '#fff0d8', 0.25), { at: [cxp, ye, czp] });
    b.add(G.box(0.14, 0.03, 0.14), '#b0563a', { at: [cxp, ye + rh + 0.15, czp] });
  }
  return { top: yr };
}

// ---------- plants and props ----------

function stonePine(b, x, z, h, r, rng, y = Y) {
  const lean = (rng() - 0.5) * 0.28 * h;
  const tw = 0.028 + h * 0.012;
  const trunk = '#6e4a34';
  b.add(G.tube([[x, y, z], [x + lean * 0.35, y + h * 0.55, z], [x + lean, y + h, z]], tw, 6, 6), trunk, { to: '#8f6648' });
  const tx = x + lean;
  // bare branches fanning out under the crown
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + rng();
    b.add(G.tube([[tx - lean * 0.12, y + h * 0.84, z], [tx + Math.cos(a) * r * 0.55, y + h + r * 0.1, z + Math.sin(a) * r * 0.55]], tw * 0.55, 1, 5), trunk);
  }
  const d0 = '#2f5230';
  const d1 = '#86a352';
  b.add(G.ico(r, 1), d0, { at: [tx, y + h + r * 0.2, z], scale: [1, 0.34, 1], to: d1, mat: 'flat' });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + rng() * 0.8;
    const rr = r * (0.5 + rng() * 0.18);
    b.add(G.ico(rr, 1), d0, {
      at: [tx + Math.cos(a) * r * 0.62, y + h + r * (0.12 + rng() * 0.1), z + Math.sin(a) * r * 0.62],
      scale: [1, 0.4, 1], rot: [0, rng() * 3, 0], to: d1, mat: 'flat',
    });
  }
}

function cypress(b, x, z, h, y = Y) {
  b.add(G.cyl(0.025, 0.035, 0.16, 6, { base: true }), '#5e432f', { at: [x, y, z] });
  b.add(turn([[0.02, 0.1], [h * 0.105, h * 0.22], [h * 0.12, h * 0.45], [h * 0.085, h * 0.75], [0.012, h]], 7), '#24402c', { at: [x, y, z], to: '#577a48', mat: 'flat' });
}

function vespa(b, x, z, yaw, color, y = Y) {
  const add = turned(b, x, y, z, yaw);
  const tyre = '#25272b';
  for (const wx of [-0.17, 0.17]) {
    add(rx(G.cyl(0.062, 0.062, 0.035, 10), Math.PI / 2), tyre, { at: [wx, 0.062, 0] });
    add(rx(G.cyl(0.03, 0.03, 0.04, 8), Math.PI / 2), '#d8d8d4', { at: [wx, 0.062, 0], mat: 'metal' });
  }
  add(G.sphere(0.1, 10, 7), color, { at: [-0.13, 0.15, 0], scale: [1.35, 0.85, 0.7], mat: 'paint' });
  add(G.box(0.22, 0.025, 0.11), color, { at: [0.02, 0.085, 0], mat: 'paint' });
  add(rz(G.box(0.03, 0.21, 0.135), -0.2), color, { at: [0.115, 0.19, 0], mat: 'paint' });
  add(G.sphere(0.06, 8, 6), color, { at: [0.175, 0.105, 0], scale: [1.15, 0.75, 0.55], mat: 'paint' });
  add(rz(G.cyl(0.012, 0.012, 0.13, 6), -0.2), '#cfd2d2', { at: [0.15, 0.32, 0], mat: 'metal' });
  add(rx(G.cyl(0.011, 0.011, 0.17, 6), Math.PI / 2), '#2a2c30', { at: [0.165, 0.38, 0] });
  add(G.sphere(0.024, 8, 6), '#fff3c9', { at: [0.185, 0.345, 0], mat: 'glow' });
  add(G.box(0.19, 0.035, 0.09), '#4a3226', { at: [-0.1, 0.25, 0] });
  add(G.box(0.012, 0.09, 0.012), '#888', { at: [-0.02, 0.045, 0.05], mat: 'metal' });
}

function romanLamp(b, x, z, y = Y, h = 1.05) {
  const iron = '#27352f';
  b.add(G.cyl(0.035, 0.05, 0.12, 8, { base: true }), iron, { at: [x, y, z] });
  b.add(G.cyl(0.016, 0.024, h, 6, { base: true }), iron, { at: [x, y, z] });
  b.add(G.cyl(0.03, 0.02, 0.03, 6, { base: true }), iron, { at: [x, y + h * 0.55, z] });
  b.add(G.cyl(0.05, 0.03, 0.04, 6, { base: true }), iron, { at: [x, y + h, z] });
  b.add(G.cyl(0.055, 0.04, 0.1, 6, { base: true }), '#ffe9b0', { at: [x, y + h + 0.04, z], mat: 'glow' });
  b.add(G.cone(0.075, 0.06, 6, { base: true }), iron, { at: [x, y + h + 0.14, z] });
  b.add(G.sphere(0.014, 6, 4), iron, { at: [x, y + h + 0.21, z] });
}

// ---------- the Colosseum ----------

function colosseum(b, cx, cz) {
  const add = local(b, cx, Y, cz);
  const N = 40;
  const a = 2.55;
  const bz = 2.0;
  const T = 0.14; // outer wall thickness
  const D2 = 0.38; // the inner ring stands this far inside
  const T2 = 0.12;
  const B0 = 0.06; // stepped base
  const th0 = equalArc(a, bz, N);
  const th = [];
  for (let k = 0; k <= 2 * N; k++) th.push(th0[k % N] + Math.floor(k / N) * TAU);
  const pt = (k, off) => [(a + off) * Math.cos(th[k]), (bz + off) * Math.sin(th[k])];
  const lv = [B0, B0 + 0.62, B0 + 1.2, B0 + 1.75, B0 + 2.27];
  const TALL0 = 10; // bays TALL0..TALL1 keep the full outer wall
  const TALL1 = 32;
  const SL = 3; // bays over which each end slopes down
  const nodeH = (k) => {
    if (k >= TALL0 && k <= TALL1 + 1) return lv[4];
    const far = k < TALL0 ? TALL0 - k : k - TALL1 - 1;
    return lv[4] - (lv[4] - lv[2]) * Math.min(1, far / SL);
  };
  const trav = (y) => mix('#c09a68', '#f0dcb4', y / lv[4]);
  const brick = (y) => mix('#b27a50', '#dba878', y / lv[4]);
  const seg = (k, off) => {
    const p = pt(k, off);
    const q = pt(k + 1, off);
    const dx = q[0] - p[0];
    const dz = q[1] - p[1];
    return { x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, L: Math.hypot(dx, dz), rot: Math.atan2(-dz, dx) };
  };
  const panel = (geo, w, k, off, y, c0, c1, mat) => {
    const s = seg(k, off);
    add(geo, c0, { at: [s.x, y, s.z], rot: [0, s.rot, 0], scale: [w ? (s.L / w) * 1.004 : 1, 1, 1], to: c1, mat });
  };
  const PW = 0.36;
  const g1 = archPanel(PW, 0.62, 0.215, 0.3, T);
  const g2 = archPanel(PW, 0.58, 0.2, 0.31, T);
  const g3 = archPanel(PW, 0.55, 0.19, 0.3, T * 0.86);
  const gAttic = G.box(PW, 0.52, T * 0.8, { base: true });
  const gWin = G.box(0.075, 0.1, 0.03);
  const gCol = [G.cyl(0.03, 0.034, 0.5, 6, { base: true }), G.cyl(0.028, 0.032, 0.46, 6, { base: true }), G.cyl(0.026, 0.03, 0.44, 6, { base: true })];
  const gPil = G.box(0.05, 0.46, 0.03, { base: true });

  // stepped base and the paving it stands on
  add(loft([[a + 0.52, bz + 0.52, 0], [a + 0.52, bz + 0.52, 0.022], [a + 0.3, bz + 0.3, 0.022], [a + 0.3, bz + 0.3, B0], [a - D2 - 0.2, bz - D2 - 0.2, B0]], circle(56)), '#d9c9a8');

  // the outer wall
  const K0 = TALL0 - SL;
  const K1 = TALL1 + SL;
  for (let k = K0; k <= K1; k++) {
    const tall = k >= TALL0 && k <= TALL1;
    panel(g1, PW, k, 0, lv[0], trav(lv[0]), trav(lv[1]));
    panel(g2, PW, k, 0, lv[1], trav(lv[1]), trav(lv[2]));
    if (tall) {
      panel(g3, PW, k, 0, lv[2], trav(lv[2]), trav(lv[3]));
      panel(gAttic, PW, k, -0.012, lv[3], trav(lv[3]), trav(lv[4]));
      if (k % 2 === 0) panel(gWin, 0, k, T * 0.4 - 0.012, lv[3] + 0.3, '#4a3626');
    } else {
      const hA = nodeH(k) - lv[2];
      const hB = nodeH(k + 1) - lv[2];
      const pts = [[-PW / 2, 0], [PW / 2, 0]];
      if (hB > 0.001) pts.push([PW / 2, hB]);
      if (hA > 0.001) pts.push([-PW / 2, hA]);
      panel(G.extrude(pts, T), PW, k, 0, lv[2], brick(lv[2]), brick(lv[2] + Math.max(hA, hB)));
    }
  }
  // engaged columns and attic pilasters
  for (let k = K0; k <= K1 + 1; k++) {
    const p = pt(k, T / 2 + 0.004);
    const full = k >= TALL0 && k <= TALL1 + 1;
    for (let i = 0; i < (full ? 3 : 2); i++) add(gCol[i], trav(lv[i] + 0.25), { at: [p[0], lv[i] + 0.07, p[1]], to: trav(lv[i + 1] + 0.3) });
    if (full) {
      const q = pt(k, T * 0.4 - 0.005);
      add(gPil, trav(lv[4]), { at: [q[0], lv[3] + 0.05, q[1]], rot: [0, -th[k] + Math.PI / 2, 0] });
    }
  }
  // entablatures
  const band = (off, y0, y1, proj, k0, k1, color, inner = 0.03) =>
    add(loft([[a + off - inner, bz + off - inner, y0], [a + off + proj, bz + off + proj, y0], [a + off + proj, bz + off + proj, y1], [a + off - inner, bz + off - inner, y1]], th.slice(k0, k1 + 1)), color);
  const light = '#f3e3c0';
  band(T / 2, lv[1] - 0.05, lv[1] + 0.07, 0.032, K0, K1 + 1, mix(trav(lv[1]), light, 0.45));
  band(T / 2, lv[2] - 0.05, lv[2] + 0.07, 0.032, K0, K1 + 1, mix(trav(lv[2]), light, 0.45));
  band(T / 2, lv[3] - 0.05, lv[3] + 0.06, 0.03, TALL0, TALL1 + 1, mix(trav(lv[3]), light, 0.5));
  band(T * 0.4, lv[4] - 0.05, lv[4] + 0.025, 0.05, TALL0, TALL1 + 1, light, T * 0.8 + 0.02);
  // the floor between the two rings, open to the sky above the second tier
  add(loft([[a - T / 2 + 0.02, bz - T / 2 + 0.02, lv[2] + 0.015], [a - D2 - 0.1, bz - D2 - 0.1, lv[2] + 0.015]], th.slice(K0, K1 + 2)), '#c9b088');
  // brick closing walls where the outer ring stops
  for (const k of [K0, K1 + 1]) {
    const p = pt(k, T / 2);
    const q = pt(k, -D2 - T2 / 2);
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    add(G.box(L, lv[2] - B0 + 0.01, 0.12, { base: true }), brick(0.2), {
      at: [(p[0] + q[0]) / 2, B0, (p[1] + q[1]) / 2], rot: [0, Math.atan2(-(q[1] - p[1]), q[0] - p[0]), 0], to: brick(1.6),
    });
  }

  // the inner ring: two tiers of arches all the way round
  const PW2 = 0.31;
  const gi1 = archPanel(PW2, 0.62, 0.19, 0.3, T2);
  const gi2 = archPanel(PW2, 0.58, 0.175, 0.31, T2);
  const gDark = G.box(PW2, lv[2] - B0, T2, { base: true });
  const inner = (y) => mix('#b88c60', '#e6c898', y / lv[2]);
  for (let k = 0; k < N; k++) {
    const hidden = k >= K0 && k <= K1;
    if (hidden) {
      panel(gDark, PW2, k, -D2, B0, '#4f3a2a', '#7a5f46');
      continue;
    }
    panel(gi1, PW2, k, -D2, lv[0], inner(0), inner(lv[1]));
    panel(gi2, PW2, k, -D2, lv[1], inner(lv[1]), inner(lv[2]));
  }
  for (let k = K1 + 1; k <= K0 + N; k++) {
    const p = pt(k, -D2 + T2 / 2 + 0.004);
    for (let i = 0; i < 2; i++) add(gCol[i], inner(lv[i] + 0.3), { at: [p[0], lv[i] + 0.07, p[1]], to: inner(lv[i + 1] + 0.3) });
  }
  band(-D2 + T2 / 2, lv[1] - 0.05, lv[1] + 0.07, 0.03, K1 + 1, K0 + N, mix(inner(lv[1]), light, 0.4));
  band(-D2 + T2 / 2, lv[2] - 0.06, lv[2] + 0.03, 0.035, K1 + 1, K0 + N, mix(inner(lv[2]), light, 0.5), T2 + 0.02);
  // ruined third storey of the inner ring, standing behind the tall wall
  for (let k = TALL0 + 2; k <= TALL1 - 1; k++) {
    const hgt = 0.2 + 0.22 * Math.abs(Math.sin(k * 1.7)) + (k > 16 && k < 28 ? 0.12 : 0);
    panel(G.box(PW2, hgt, 0.09, { base: true }), PW2, k, -D2 - 0.02, lv[2], inner(lv[2]), inner(lv[2] + hgt + 0.2));
  }

  // the dark hollow behind the arches
  const aL = a - D2 - T2 / 2 - 0.04;
  const bL = bz - D2 - T2 / 2 - 0.04;
  add(loft([[aL, bL, B0], [aL, bL, lv[2]]], circle(48)), '#33241a', { to: '#57402e' });

  // the cavea: ruined seating stepping down to the arena
  const aI = a - D2 - 0.09;
  const bI = bz - D2 - 0.09;
  const aA = 1.18;
  const bA = 0.72;
  const E = (s, y) => [aI + (aA - aI) * s, bI + (bA - bI) * s, y];
  const top = lv[2] + 0.03;
  add(loft([
    E(0, top), E(0.1, top), E(0.13, 1.06), E(0.21, 1.06), E(0.21, 1.0), E(0.45, 0.78), E(0.45, 0.72),
    E(0.7, 0.5), E(0.7, 0.44), E(0.93, 0.26), E(0.985, 0.26), E(0.985, 0.07),
  ], circle(56)), '#9c7a58', { to: '#dcc198' });
  for (let k = 0; k < N; k++) {
    const t = th[k] + 0.04;
    const p0 = E(0.21, 1.03);
    const p1 = E(0.93, 0.29);
    add(G.tube([[p0[0] * Math.cos(t), p0[2], p0[1] * Math.sin(t)], [p1[0] * Math.cos(t), p1[2], p1[1] * Math.sin(t)]], 0.024, 1, 4), '#e2cda6');
  }
  // arena: the exposed hypogeum and the rebuilt stretch of floor
  add(loft([[aA, bA, 0.07], [0.001, 0.001, 0.07]], circle(40)), '#46362a');
  for (let i = -4; i <= 4; i++) {
    const z = i * 0.14;
    const half = aA * 0.96 * Math.sqrt(Math.max(0, 1 - (z / (bA * 0.96)) ** 2));
    const x1 = Math.min(half, 0.34);
    if (half < 0.2) continue;
    add(G.box(x1 + half, 0.12, 0.035, { base: true }), '#b79a74', { at: [(x1 - half) / 2, 0.07, z], to: '#d7bd94' });
  }
  for (const x of [-0.75, -0.3]) add(G.box(0.035, 0.12, 0.9, { base: true }), '#b79a74', { at: [x, 0.07, 0], to: '#d7bd94' });
  const floor = [];
  for (let i = 0; i <= 14; i++) {
    const t = -1.2 + (2.4 * i) / 14;
    floor.push([aA * 0.97 * Math.cos(t), bA * 0.97 * Math.sin(t)]);
  }
  add(rx(G.extrude(floor, 0.03), -Math.PI / 2), '#e6d3a6', { at: [0, 0.205, 0] });
}

// ---------- St Peter's Basilica ----------

function domeProfile(r, hgt, y0, phiMax, n, k = 1) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const phi = (i / n) * phiMax;
    pts.push([r * k * Math.cos(phi), y0 + hgt * Math.sin(phi)]);
  }
  return pts;
}

function smallDome(add, x, y, z, r, o = {}) {
  const stone0 = o.stone0 || '#cdbb98';
  const stone1 = o.stone1 || '#f1e6cc';
  const lead0 = o.lead0 || '#7f95aa';
  const lead1 = o.lead1 || '#bccbd6';
  const dh = o.drum === undefined ? r : o.drum;
  const seg = o.seg || 8;
  add(G.cyl(r, r * 1.03, dh, seg, { base: true }), stone0, { at: [x, y, z], to: stone1 });
  for (let i = 0; i < seg; i++) {
    const a = ((i + 0.5) / seg) * TAU;
    add(G.box(r * 0.3, dh * 0.55, 0.02), '#4b3b30', { at: [x + Math.cos(a) * r * 0.93, y + dh * 0.5, z + Math.sin(a) * r * 0.93], rot: [0, Math.PI / 2 - a, 0] });
  }
  add(G.cyl(r * 1.1, r * 1.1, 0.04, seg, { base: true }), stone1, { at: [x, y + dh, z] });
  add(turn(domeProfile(r * 1.02, r * 1.15, y + dh + 0.04, 1.36, 7), seg * 2), lead0, { at: [x, 0, z], to: lead1 });
  const ty = y + dh + 0.04 + r * 1.15 * Math.sin(1.36);
  add(G.cyl(r * 0.2, r * 0.22, r * 0.4, 8, { base: true }), stone1, { at: [x, ty - 0.01, z] });
  add(G.cone(r * 0.27, r * 0.3, 8, { base: true }), lead0, { at: [x, ty + r * 0.39, z] });
  add(G.sphere(r * 0.09, 8, 6), '#e2b84a', { at: [x, ty + r * 0.74, z], mat: 'metal' });
  if (o.cross !== false) {
    add(G.box(0.014, r * 0.38, 0.014, { base: true }), '#e2b84a', { at: [x, ty + r * 0.78, z], mat: 'metal' });
    add(G.box(r * 0.2, 0.014, 0.014), '#e2b84a', { at: [x, ty + r * 1.02, z], mat: 'metal' });
  }
  return ty + r * 1.16;
}

function fountainBowl(add, x, z, s) {
  add(turn([[0.001, 0], [0.3 * s, 0], [0.32 * s, 0.05 * s], [0.3 * s, 0.11 * s], [0.26 * s, 0.11 * s], [0.24 * s, 0.06 * s], [0.001, 0.06 * s]], 16, false), '#d6c8ac', { at: [x, 0, z], to: '#f0e6d0' });
  add(turn([[0.05 * s, 0.05 * s], [0.03 * s, 0.14 * s], [0.03 * s, 0.24 * s], [0.14 * s, 0.3 * s], [0.15 * s, 0.33 * s], [0.12 * s, 0.33 * s], [0.001, 0.3 * s]], 12, false), '#e6dac0', { at: [x, 0, z] });
  add(G.cone(0.02 * s, 0.2 * s, 6, { base: true }), '#e8f6fb', { at: [x, 0.32 * s, z], mat: 'glow' });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    add(G.tube([[x + Math.cos(a) * 0.13 * s, 0.33 * s, z + Math.sin(a) * 0.13 * s], [x + Math.cos(a) * 0.185 * s, 0.25 * s, z + Math.sin(a) * 0.185 * s], [x + Math.cos(a) * 0.2 * s, 0.09 * s, z + Math.sin(a) * 0.2 * s]], 0.008 * s + 0.003, 4, 4), '#dff2f8', { mat: 'glow' });
  }
}

function stPeters(b, cx, zf) {
  const add = local(b, cx, Y, zf);
  const s0 = '#cbb894';
  const s1 = '#f3e8cf';
  const lite = '#f7eed9';
  const dark = '#4a3a30';
  const lead0 = '#7b92a8';
  const lead1 = '#b9c9d5';
  const W = 3.9;

  // piazza paving and steps
  add(loft([[2.95, 0.62, 0.012], [0.001, 0.001, 0.012]], circle(40)), '#e4d8c0', { at: [0, 0, 0.42] });
  add(loft([[2.2, 0.44, 0.016], [2.08, 0.4, 0.016]], circle(40)), '#bfae90', { at: [0, 0, 0.42] });
  for (let i = 0; i < 3; i++) add(G.box(3.1 - i * 0.16, 0.03, 0.36 - i * 0.1, { base: true }), mix(s0, s1, 0.5 + i * 0.2), { at: [0, i * 0.03, 0.12 - i * 0.05] });

  // facade
  add(G.box(W + 0.1, 0.09, 0.66, { base: true }), s0, { at: [0, 0, -0.28] });
  add(G.box(W, 0.94, 0.5, { base: true }), s0, { at: [0, 0.09, -0.33], to: s1 });
  const colX = [-1.25, -0.95, -0.5, -0.2, 0.2, 0.5, 0.95, 1.25];
  for (const x of colX) {
    const mid = Math.abs(x) < 0.6;
    const z = mid ? 0.0 : -0.03;
    add(G.cyl(0.043, 0.048, 0.86, 10, { base: true }), '#dccdaa', { at: [x, 0.12, z], to: lite });
    add(G.box(0.12, 0.035, 0.12, { base: true }), lite, { at: [x, 0.09, z] });
    add(G.box(0.125, 0.05, 0.125, { base: true }), lite, { at: [x, 0.975, z] });
  }
  for (const x of [-1.56, -1.9, 1.56, 1.9]) add(G.box(0.1, 0.94, 0.04, { base: true }), '#dccdaa', { at: [x, 0.09, -0.07], to: lite });
  // doors, loggia windows and the great end arches
  for (const x of [0, -0.35, 0.35, -0.725, 0.725]) {
    add(G.box(0.15, 0.36, 0.02, { base: true }), dark, { at: [x, 0.1, -0.075] });
    add(G.box(0.19, 0.03, 0.03), lite, { at: [x, 0.48, -0.07] });
    add(G.box(0.14, 0.25, 0.02, { base: true }), dark, { at: [x, 0.6, -0.075] });
    add(G.box(0.2, 0.03, 0.05), lite, { at: [x, 0.59, -0.06] });
  }
  add(G.box(0.13, 0.13, 0.012), '#a3262b', { at: [0, 0.515, -0.03] }); // the drape under the Benediction loggia
  for (const x of [-1.1, 1.1, -1.4, 1.4]) {
    add(G.box(0.12, 0.24, 0.02, { base: true }), dark, { at: [x, 0.2, -0.075] });
    add(G.box(0.12, 0.2, 0.02, { base: true }), dark, { at: [x, 0.63, -0.075] });
  }
  for (const x of [-1.73, 1.73]) add(archPanelSolid(0.2, 0.5), dark, { at: [x, 0.1, -0.073] });
  // entablature, pediment, attic
  add(G.box(W + 0.08, 0.16, 0.58, { base: true }), '#e6d9bb', { at: [0, 1.03, -0.3], to: lite });
  add(G.box(1.5, 0.16, 0.1, { base: true }), '#e6d9bb', { at: [0, 1.03, 0.02], to: lite });
  add(G.box(W - 0.5, 0.035, 0.012), '#b3a180', { at: [0, 1.105, -0.005] });
  add(G.box(1.3, 0.035, 0.012), '#b3a180', { at: [0, 1.105, 0.075] });
  add(G.prism(1.56, 0.25, 0.16), lite, { at: [0, 1.19, 0.0] });
  add(G.prism(1.26, 0.17, 0.02), '#d5c6a4', { at: [0, 1.205, 0.085] });
  add(G.box(W, 0.3, 0.5, { base: true }), s1, { at: [0, 1.19, -0.33], to: lite });
  for (let i = -6; i <= 6; i++) {
    if (Math.abs(i) < 3) continue;
    add(G.box(0.11, 0.13, 0.02), dark, { at: [i * 0.29, 1.34, -0.075] });
  }
  add(G.box(W + 0.1, 0.045, 0.6, { base: true }), lite, { at: [0, 1.49, -0.3] });
  add(G.box(W, 0.06, 0.03, { base: true }), '#eadfc6', { at: [0, 1.535, -0.04] });
  // the saints along the balustrade
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.27;
    const big = i === 0;
    add(G.cyl(0.016, 0.03, big ? 0.17 : 0.13, 6, { base: true }), '#f4ecda', { at: [x, 1.595, -0.04] });
    add(G.sphere(0.021, 6, 5), '#f4ecda', { at: [x, 1.595 + (big ? 0.19 : 0.15), -0.04] });
    if (big) add(G.box(0.01, 0.2, 0.01, { base: true }), '#f4ecda', { at: [x + 0.04, 1.6, -0.04] });
  }
  // the two clocks
  for (const x of [-1.75, 1.75]) {
    add(G.box(0.32, 0.22, 0.1, { base: true }), s1, { at: [x, 1.535, -0.07], to: lite });
    add(turn([[0.16, 0], [0.13, 0.05], [0.001, 0.08]], 10), lite, { at: [x, 1.755, -0.07], scale: [1, 1, 0.34] });
    add(rx(G.cyl(0.075, 0.075, 0.02, 14), Math.PI / 2), '#fbf7ea', { at: [x, 1.65, -0.017] });
    add(rx(G.torus(0.078, 0.01, 4, 16), 0), '#c9a650', { at: [x, 1.65, -0.01], mat: 'metal' });
    add(G.box(0.008, 0.05, 0.006, { base: true }), dark, { at: [x, 1.65, -0.004] });
    add(G.box(0.04, 0.008, 0.006), dark, { at: [x + 0.02, 1.65, -0.004] });
  }

  // the church behind: nave, transept, apses
  const dz = -1.5; // dome centre
  add(G.box(2.5, 1.32, 2.5, { base: true }), s0, { at: [0, 0, -1.8], to: s1 });
  add(G.box(3.3, 1.2, 1.3, { base: true }), s0, { at: [0, 0, dz], to: s1 });
  for (const x of [-1.65, 1.65]) {
    add(G.cyl(0.62, 0.62, 1.2, 14, { base: true }), s0, { at: [x, 0, dz], to: s1 });
    add(G.cone(0.66, 0.24, 14, { base: true }), lead0, { at: [x, 1.2, dz], to: lead1 });
  }
  add(G.cyl(0.7, 0.7, 1.2, 14, { base: true }), s0, { at: [0, 0, -3.0], to: s1 });
  add(G.cone(0.74, 0.26, 14, { base: true }), lead0, { at: [0, 1.2, -3.0], to: lead1 });
  add(G.box(3.34, 0.04, 1.34, { base: true }), lite, { at: [0, 1.18, dz] });
  add(G.prism(2.56, 0.2, 2.56), lead0, { at: [0, 1.32, -1.8], to: lead1 });
  add(G.box(2.56, 0.05, 2.56), lite, { at: [0, 1.31, -1.8] });

  // the dome
  add(G.cyl(1.1, 1.14, 0.22, 16, { base: true }), s0, { at: [0, 1.34, dz], to: s1 });
  add(G.cyl(0.88, 0.88, 0.74, 32, { base: true }), s0, { at: [0, 1.56, dz], to: s1 });
  const gPier = G.box(0.19, 0.6, 0.15, { base: true });
  const gPcol = G.cyl(0.026, 0.028, 0.52, 6, { base: true });
  const gPcap = G.box(0.23, 0.06, 0.2, { base: true });
  const gWin = G.box(0.12, 0.27, 0.02, { base: true });
  const gHood = G.prism(0.16, 0.05, 0.03);
  for (let i = 0; i < 16; i++) {
    const al = (i / 16) * TAU;
    const c = Math.cos(al);
    const s = Math.sin(al);
    const ry = Math.PI / 2 - al;
    add(gPier, s0, { at: [c * 0.93, 1.56, dz + s * 0.93], rot: [0, ry, 0], to: s1 });
    for (const e of [-0.055, 0.055]) add(gPcol, '#e9dcc0', { at: [c * 1.03 - s * e, 1.58, dz + s * 1.03 + c * e], to: lite });
    add(gPcap, lite, { at: [c * 0.96, 2.14, dz + s * 0.96], rot: [0, ry, 0] });
    const am = ((i + 0.5) / 16) * TAU;
    add(gWin, dark, { at: [Math.cos(am) * 0.872, 1.72, dz + Math.sin(am) * 0.872], rot: [0, Math.PI / 2 - am, 0] });
    add(gHood, lite, { at: [Math.cos(am) * 0.885, 2.0, dz + Math.sin(am) * 0.885], rot: [0, Math.PI / 2 - am, 0] });
  }
  add(G.cyl(0.95, 0.95, 0.06, 32, { base: true }), lite, { at: [0, 2.2, dz] });
  add(G.cyl(0.86, 0.88, 0.24, 32, { base: true }), s1, { at: [0, 2.26, dz], to: lite });
  add(G.cyl(0.91, 0.91, 0.04, 32, { base: true }), lite, { at: [0, 2.48, dz] });
  const DY = 2.52;
  const DR = 0.86;
  const DH = 1.22;
  const PHI = 1.33;
  add(turn(domeProfile(DR, DH, DY, PHI, 12), 32), lead0, { at: [0, 0, dz], to: lead1 });
  for (let i = 0; i < 16; i++) {
    const al = (i / 16) * TAU;
    const pts = domeProfile(DR, DH, DY, PHI, 9, 1.012).map(([r, y]) => [r * Math.cos(al), y, dz + r * Math.sin(al)]);
    add(G.tube(pts, 0.024, 10, 5), '#cfd9df');
    // garland panel on the attic under each rib
    add(G.box(0.07, 0.2, 0.03, { base: true }), lite, { at: [Math.cos(al) * 0.875, 2.28, dz + Math.sin(al) * 0.875], rot: [0, Math.PI / 2 - al, 0] });
    // little dormers between the ribs
    const am = ((i + 0.5) / 16) * TAU;
    for (const ph of [0.3, 0.72]) {
      const r = DR * Math.cos(ph) + 0.005;
      add(G.box(0.05, 0.05, 0.04), '#dfe6ea', { at: [r * Math.cos(am), DY + DH * Math.sin(ph), dz + r * Math.sin(am)], rot: [0, Math.PI / 2 - am, 0] });
    }
  }
  const LY = DY + DH * Math.sin(PHI); // top of the dome shell
  add(G.cyl(0.25, 0.27, 0.07, 16, { base: true }), lite, { at: [0, LY - 0.02, dz] });
  add(G.cyl(0.12, 0.12, 0.32, 12, { base: true }), '#5a4a40', { at: [0, LY + 0.05, dz] });
  for (let i = 0; i < 8; i++) {
    const al = (i / 8) * TAU;
    add(G.box(0.06, 0.32, 0.1, { base: true }), s1, { at: [Math.cos(al) * 0.16, LY + 0.05, dz + Math.sin(al) * 0.16], rot: [0, Math.PI / 2 - al, 0], to: lite });
  }
  add(G.cyl(0.24, 0.24, 0.045, 16, { base: true }), lite, { at: [0, LY + 0.36, dz] });
  add(turn([[0.2, LY + 0.4], [0.13, LY + 0.45], [0.075, LY + 0.54], [0.04, LY + 0.63]], 12), lead0, { at: [0, 0, dz], to: lead1 });
  add(G.sphere(0.058, 10, 8), '#e9bd4c', { at: [0, LY + 0.67, dz], mat: 'metal' });
  add(G.box(0.02, 0.19, 0.02, { base: true }), '#e9bd4c', { at: [0, LY + 0.71, dz], mat: 'metal' });
  add(G.box(0.1, 0.02, 0.02), '#e9bd4c', { at: [0, LY + 0.84, dz], mat: 'metal' });
  // the two minor domes
  for (const x of [-0.98, 0.98]) smallDome(add, x, 1.36, -0.82, 0.25, { drum: 0.24, lead0, lead1, stone0: s0, stone1: s1 });

  // Bernini's colonnades embracing the piazza
  const gC = G.cyl(0.02, 0.023, 0.3, 6, { base: true });
  for (const side of [-1, 1]) {
    const ox = side * 1.95;
    const oz = 0.42;
    const ra = 0.95;
    const rb = 0.4;
    const t0 = side < 0 ? 1.75 : -1.39;
    const t1 = side < 0 ? 4.53 : 1.39;
    const arc = circle(16, t0, t1);
    add(loft([[ra + 0.05, rb + 0.05, 0], [ra + 0.05, rb + 0.05, 0.03], [ra - 0.13, rb - 0.13, 0.03], [ra - 0.13, rb - 0.13, 0]], arc), '#dccfb2', { at: [ox, 0, oz] });
    add(loft([[ra - 0.12, rb - 0.12, 0.33], [ra + 0.04, rb + 0.04, 0.33], [ra + 0.04, rb + 0.04, 0.4], [ra - 0.12, rb - 0.12, 0.4], [ra - 0.12, rb - 0.12, 0.33]], arc), '#e9dec4', { at: [ox, 0, oz], to: lite });
    arc.forEach((t, i) => {
      for (const off of [0, -0.085]) add(gC, '#d9cbac', { at: [ox + (ra + off) * Math.cos(t), 0.03, oz + (rb + off) * Math.sin(t)], to: lite });
      if (i % 2 === 0) {
        add(G.cyl(0.012, 0.022, 0.09, 5, { base: true }), '#f4ecda', { at: [ox + (ra - 0.02) * Math.cos(t), 0.4, oz + (rb - 0.02) * Math.sin(t)] });
        add(G.sphere(0.015, 5, 4), '#f4ecda', { at: [ox + (ra - 0.02) * Math.cos(t), 0.5, oz + (rb - 0.02) * Math.sin(t)] });
      }
    });
  }
  // the obelisk and the twin fountains
  add(G.box(0.2, 0.05, 0.2, { base: true }), '#d9ccb0', { at: [0, 0.012, 0.5] });
  add(G.box(0.13, 0.16, 0.13, { base: true }), '#e6dbc2', { at: [0, 0.06, 0.5] });
  const ob = G.cyl(0.032, 0.055, 0.82, 4, { base: true });
  ob.rotateY(Math.PI / 4);
  add(ob, '#c79d88', { at: [0, 0.22, 0.5], to: '#e8c8b2' });
  const cap = G.cone(0.034, 0.07, 4, { base: true });
  cap.rotateY(Math.PI / 4);
  add(cap, '#e8c8b2', { at: [0, 1.04, 0.5] });
  add(G.box(0.012, 0.09, 0.012, { base: true }), '#e2b84a', { at: [0, 1.1, 0.5], mat: 'metal' });
  add(G.box(0.05, 0.012, 0.012), '#e2b84a', { at: [0, 1.16, 0.5], mat: 'metal' });
  for (const x of [-0.8, 0.8]) {
    fountainBowl(add, x, 0.5, 0.55);
    add(G.cyl(0.13, 0.13, 0.01, 14, { base: true }), '#7fb6c9', { at: [x, 0.045, 0.5], mat: 'glass' });
  }
}

// A solid arch-topped slab (used as a dark doorway).
function archPanelSolid(w, h, seg = 6) {
  const pts = [[-w / 2, 0], [w / 2, 0], [w / 2, h - w / 2]];
  for (let i = 1; i < seg; i++) {
    const a = (i / seg) * Math.PI;
    pts.push([(Math.cos(a) * w) / 2, h - w / 2 + (Math.sin(a) * w) / 2]);
  }
  pts.push([-w / 2, h - w / 2]);
  return G.extrude(pts, 0.02);
}

// ---------- Trajan's Column ----------

function trajan(b, x, z) {
  const add = local(b, x, Y, z);
  const m0 = '#d9cfba';
  const m1 = '#f5efe2';
  add(G.box(0.5, 0.04, 0.5, { base: true }), '#d5c8ae');
  add(G.box(0.34, 0.36, 0.34, { base: true }), m0, { at: [0, 0.04, 0], to: m1 });
  add(G.box(0.4, 0.04, 0.4, { base: true }), m1, { at: [0, 0.4, 0] });
  add(rx(G.torus(0.115, 0.035, 6, 14), Math.PI / 2), m1, { at: [0, 0.47, 0] });
  const H = 1.75;
  add(G.cyl(0.09, 0.105, H, 14, { base: true }), m0, { at: [0, 0.5, 0], to: m1 });
  const spiral = [];
  for (let i = 0; i <= 150; i++) {
    const u = i / 150;
    const al = u * TAU * 12;
    const r = 0.107 - 0.015 * u;
    spiral.push([Math.cos(al) * r, 0.53 + u * (H - 0.06), Math.sin(al) * r]);
  }
  add(G.tube(spiral, 0.011, 200, 4), '#b3a68c');
  add(G.cyl(0.15, 0.095, 0.07, 14, { base: true }), m1, { at: [0, 0.5 + H, 0] });
  add(G.box(0.3, 0.045, 0.3, { base: true }), m1, { at: [0, 0.57 + H, 0] });
  add(G.cyl(0.07, 0.07, 0.13, 10, { base: true }), m0, { at: [0, 0.615 + H, 0] });
  add(G.cyl(0.035, 0.05, 0.03, 10, { base: true }), m1, { at: [0, 0.745 + H, 0] });
  // the bronze saint on top
  add(G.cyl(0.02, 0.035, 0.15, 6, { base: true }), '#5f7262', { at: [0, 0.775 + H, 0] });
  add(G.sphere(0.024, 6, 5), '#5f7262', { at: [0, 0.95 + H, 0] });
}

// ---------- a brick campanile and a domed church ----------

function campanile(b, x, z, w = 0.52) {
  const add = local(b, x, Y, z);
  const k0 = '#a8694a';
  const k1 = '#dba27a';
  const baseH = 1.0;
  const th = 0.36;
  const tiers = 4;
  const total = baseH + tiers * th;
  const c = (y) => mix(k0, k1, y / total);
  add(G.box(w + 0.06, 0.08, w + 0.06, { base: true }), '#8f6a54');
  add(G.box(w, baseH, w, { base: true }), c(0), { to: c(baseH) });
  add(G.box(w - 0.12, tiers * th, w - 0.12, { base: true }), '#35261d', { at: [0, baseH, 0] });
  const gp = archPanel(w / 2, th, 0.14, 0.17, 0.05, 5);
  for (let t = 0; t < tiers; t++) {
    const y = baseH + t * th;
    for (let f = 0; f < 4; f++) {
      const ry = (f * Math.PI) / 2;
      for (const e of [-w / 4, w / 4]) {
        add(gp, c(y), { at: [Math.sin(ry) * (w / 2 - 0.025) + Math.cos(ry) * e, y, Math.cos(ry) * (w / 2 - 0.025) - Math.sin(ry) * e], rot: [0, ry, 0], to: c(y + th) });
      }
    }
    add(G.box(w + 0.05, 0.035, w + 0.05), '#f0dcc0', { at: [0, y, 0] });
  }
  add(G.box(w + 0.08, 0.05, w + 0.08), '#f0dcc0', { at: [0, total, 0] });
  add(G.pyramid(w + 0.1, 0.3), '#b0563a', { at: [0, total + 0.025, 0], to: '#d98458' });
  add(G.box(0.014, 0.16, 0.014, { base: true }), '#e2b84a', { at: [0, total + 0.32, 0], mat: 'metal' });
  add(G.box(0.07, 0.014, 0.014), '#e2b84a', { at: [0, total + 0.42, 0], mat: 'metal' });
}

function church(S, x, z, o = {}) {
  const { b } = S;
  const add = local(b, x, Y, z);
  const s0 = '#d2bf9c';
  const s1 = '#f3e8d0';
  const w = o.w || 1.7;
  const d = o.d || 1.9;
  const h = 1.25;
  // nave with a tiled roof
  palazzo(S, x, z - 0.1, w, d, 2, o.tint || '#e6b98a', { fh: 0.55, base: 0.12, chimneys: 0 });
  // baroque travertine front
  add(G.box(w * 0.86, h, 0.14, { base: true }), s0, { at: [0, 0, d / 2 - 0.08], to: s1 });
  add(G.box(w * 0.9, 0.05, 0.2), s1, { at: [0, 0.68, d / 2 - 0.06] });
  add(G.box(w * 0.9, 0.05, 0.2), s1, { at: [0, h, d / 2 - 0.06] });
  add(G.prism(w * 0.9, 0.24, 0.18), s1, { at: [0, h + 0.02, d / 2 - 0.07] });
  for (const px of [-0.36, -0.2, 0.2, 0.36]) add(G.box(0.06, h - 0.1, 0.04, { base: true }), s1, { at: [px * w, 0.05, d / 2 + 0.0] });
  add(archPanelSolid(0.24, 0.46), '#4a3528', { at: [0, 0.04, d / 2 - 0.005] });
  add(rx(G.cyl(0.11, 0.11, 0.02, 12), Math.PI / 2), '#4a3a34', { at: [0, 0.95, d / 2 - 0.005] });
  add(G.box(0.014, 0.16, 0.014, { base: true }), '#e2b84a', { at: [0, h + 0.26, d / 2 - 0.07], mat: 'metal' });
  add(G.box(0.08, 0.014, 0.014), '#e2b84a', { at: [0, h + 0.37, d / 2 - 0.07], mat: 'metal' });
  // dome over the crossing
  smallDome(add, 0, 1.3, -0.3, o.r || 0.5, { drum: 0.4, seg: 8, lead0: o.lead0 || '#8a9cab', lead1: o.lead1 || '#c2ced6', stone0: s0, stone1: s1 });
}

// ---------- small statues, people and cafe tables ----------

function figure(add, x, y, z, h, c = '#f6f1e4') {
  add(G.cyl(h * 0.09, h * 0.2, h * 0.74, 6, { base: true }), c, { at: [x, y, z] });
  add(G.sphere(h * 0.13, 6, 4), c, { at: [x, y + h * 0.85, z] });
}

const COATS = ['#c2483e', '#2f4f7a', '#e8c057', '#f1ece0', '#3f7d5c', '#8a5fb0', '#d98a4a', '#40464f', '#e27a9a', '#5fa3bd'];
function folk(b, x, z, rng, y = Y, s = 1) {
  const h = (0.2 + rng() * 0.04) * s;
  b.add(G.cyl(h * 0.13, h * 0.17, h * 0.42, 5, { base: true }), ['#3a4252', '#5a4a3a', '#2f3640', '#6a7686'][(rng() * 4) | 0], { at: [x, y, z] });
  b.add(G.cyl(h * 0.15, h * 0.19, h * 0.36, 5, { base: true }), COATS[(rng() * COATS.length) | 0], { at: [x, y + h * 0.42, z] });
  b.add(G.sphere(h * 0.12, 5, 4), ['#e9c4a0', '#d9a880', '#b98660', '#f0d0b0'][(rng() * 4) | 0], { at: [x, y + h * 0.9, z] });
}

function cafe(b, x, z, n, rng, y = Y) {
  for (let i = 0; i < n; i++) {
    const tx = x + i * 0.42;
    const tz = z + (i % 2) * 0.16;
    b.add(G.cyl(0.085, 0.085, 0.012, 8, { base: true }), '#f1ece0', { at: [tx, y + 0.13, tz] });
    b.add(G.cyl(0.012, 0.012, 0.13, 5, { base: true }), '#40464f', { at: [tx, y, tz] });
    b.add(G.cyl(0.008, 0.008, 0.36, 5, { base: true }), '#e8e4da', { at: [tx, y, tz] });
    b.add(G.cone(0.21, 0.08, 8, { base: true }), i % 2 ? '#f1e6cc' : '#b9443a', { at: [tx, y + 0.34, tz] });
    for (const e of [-1, 1]) b.add(G.box(0.06, 0.09, 0.06, { base: true }), '#6f5236', { at: [tx + e * 0.13, y, tz + 0.02] });
    if (rng() < 0.7) folk(b, tx + 0.13, tz + 0.03, rng, y + 0.05, 0.8);
  }
}

// ---------- the Vittoriano (Altare della Patria) ----------

function vittoriano(b, cx, cz) {
  const add = local(b, cx, Y, cz);
  const m0 = '#d6cfbf';
  const m1 = '#fbf8ef';
  const bronze = '#3f5a4c';
  const gold = '#e2b84a';
  // the lower terrace and the great stair
  add(G.box(3.5, 0.45, 1.9, { base: true }), m0, { at: [0, 0, -0.95], to: m1 });
  for (let i = 0; i < 5; i++) add(G.box(1.3, 0.09 * (5 - i), 0.1, { base: true }), i % 2 ? '#e6dfd0' : m1, { at: [0, 0, 0.05 + i * 0.1] });
  for (const e of [-1, 1]) {
    add(G.box(0.2, 0.52, 0.62, { base: true }), m0, { at: [e * 0.76, 0, 0.26], to: m1 });
    figure(add, e * 0.76, 0.52, 0.36, 0.24, gold); // Thought and Action, gilded
    add(G.sphere(0.06, 6, 5), gold, { at: [e * 0.76, 0.58, 0.2], scale: [1, 0.9, 1.3] });
    // the two seas: fountains against the terrace wall
    add(turn([[0.001, 0], [0.3, 0], [0.31, 0.07], [0.27, 0.07], [0.26, 0.03], [0.001, 0.03]], 12, false), m0, { at: [e * 1.32, 0, 0.03], scale: [1, 1, 0.55], to: m1 });
    add(G.cyl(0.25, 0.25, 0.01, 12, { base: true }), '#7fb6c9', { at: [e * 1.32, 0.05, 0.03], scale: [1, 1, 0.55], mat: 'glass' });
    figure(add, e * 1.32, 0.06, 0.0, 0.22, m1);
    add(G.box(1.04, 0.05, 0.03, { base: true }), m1, { at: [e * 1.23, 0.45, -0.02] });
  }
  // the second terrace: the Altar of the Fatherland
  add(G.box(3.1, 0.42, 1.36, { base: true }), m0, { at: [0, 0.45, -1.22], to: m1 });
  add(G.box(1.9, 0.24, 0.02), '#cbc1ac', { at: [0, 0.66, -0.535] });
  add(G.box(0.2, 0.3, 0.04), gold, { at: [0, 0.67, -0.53], mat: 'metal' });
  add(G.box(3.1, 0.05, 0.03, { base: true }), m1, { at: [0, 0.87, -0.56] });
  for (const e of [-1, 1]) {
    for (let i = 0; i < 4; i++) add(G.box(0.5, 0.105 * (4 - i), 0.09, { base: true }), i % 2 ? '#e6dfd0' : m1, { at: [e * 1.1, 0.45, -0.5 + i * 0.09] });
  }
  // the king on horseback
  add(G.box(0.36, 0.52, 0.6, { base: true }), m0, { at: [0, 0.87, -0.95], to: m1 });
  add(G.box(0.42, 0.04, 0.66, { base: true }), m1, { at: [0, 1.39, -0.95] });
  add(G.sphere(0.1, 8, 6), bronze, { at: [0, 1.66, -0.96], scale: [0.62, 0.72, 1.55] });
  add(rx(G.cyl(0.035, 0.055, 0.17, 6), 0.7), bronze, { at: [0, 1.76, -0.8] });
  add(G.sphere(0.04, 6, 5), bronze, { at: [0, 1.83, -0.73], scale: [0.8, 0.9, 1.5] });
  for (const lx of [-0.04, 0.04]) for (const lz of [-1.07, -0.85]) add(G.cyl(0.014, 0.014, 0.2, 5, { base: true }), bronze, { at: [lx, 1.43, lz] });
  figure(add, 0, 1.7, -0.98, 0.24, bronze);
  // the podium of the portico
  add(G.box(3.3, 0.36, 0.78, { base: true }), m0, { at: [0, 0.87, -1.51], to: m1 });
  // the portico: sixteen columns on a shallow curve, a wall in shadow behind
  add(G.box(2.5, 0.74, 0.16, { base: true }), '#bdb3a0', { at: [0, 1.23, -1.78], to: '#e2dac8' });
  const gc = G.cyl(0.034, 0.038, 0.7, 8, { base: true });
  for (let i = 0; i < 16; i++) {
    const u = (i / 15) * 2 - 1;
    add(gc, '#e4dccc', { at: [u * 1.16, 1.25, -1.34 - 0.14 * Math.cos((u * Math.PI) / 2)], to: m1 });
    figure(add, u * 1.16, 2.23, -1.44, 0.11, m1);
  }
  add(G.box(2.56, 0.13, 0.5, { base: true }), m1, { at: [0, 1.95, -1.56] });
  add(G.box(2.5, 0.15, 0.42, { base: true }), m0, { at: [0, 2.08, -1.6], to: m1 });
  // the two propylaea, a bronze quadriga on each
  for (const e of [-1, 1]) {
    const px = e * 1.52;
    add(G.box(0.66, 0.9, 0.78, { base: true }), m0, { at: [px, 1.23, -1.5], to: m1 });
    for (const o of [-0.24, -0.08, 0.08, 0.24]) add(gc, '#e4dccc', { at: [px + o, 1.25, -1.07], to: m1 });
    add(G.box(0.7, 0.13, 0.92, { base: true }), m1, { at: [px, 1.95, -1.46] });
    add(G.prism(0.74, 0.17, 0.92), m1, { at: [px, 2.08, -1.46] });
    add(G.prism(0.56, 0.11, 0.01), '#cbc1ac', { at: [px, 2.1, -0.995] });
    add(G.box(0.42, 0.06, 0.4, { base: true }), m1, { at: [px, 2.2, -1.45] });
    for (const h of [-0.135, -0.045, 0.045, 0.135]) {
      add(G.sphere(0.05, 6, 5), bronze, { at: [px + h, 2.41, -1.36], scale: [0.62, 0.8, 1.45] });
      add(rx(G.cyl(0.018, 0.028, 0.1, 5), 0.6), bronze, { at: [px + h, 2.47, -1.27] });
      add(G.cyl(0.009, 0.009, 0.12, 4, { base: true }), bronze, { at: [px + h, 2.26, -1.3] });
      add(G.cyl(0.009, 0.009, 0.12, 4, { base: true }), bronze, { at: [px + h, 2.26, -1.42] });
    }
    figure(add, px, 2.3, -1.52, 0.3, bronze);
    for (const wg of [-1, 1]) add(rz(G.cone(0.04, 0.22, 4), -wg * 1.0), bronze, { at: [px + wg * 0.1, 2.56, -1.54], scale: [1, 1, 0.4] });
  }
}

// ---------- Castel Sant'Angelo ----------

function castelSantAngelo(b, cx, cz) {
  const add = local(b, cx, Y, cz);
  const k0 = '#a97c54';
  const k1 = '#dcb88c';
  const t0 = '#cdbb98';
  const t1 = '#f0e3c6';
  const dark = '#3a2c22';
  const R = 0.98;
  const H = 1.25;
  add(G.box(2.6, 0.03, 2.6, { base: true }), '#c7b592');
  // the square curtain wall and its four bastions
  for (const [x, z, w, d] of [[0, H, 2.5, 0.16], [0, -H, 2.5, 0.16], [H, 0, 0.16, 2.5], [-H, 0, 0.16, 2.5]]) {
    add(G.box(w, 0.42, d, { base: true }), k0, { at: [x, 0, z], to: k1 });
    add(G.box(w + 0.03, 0.03, d + 0.03, { base: true }), t1, { at: [x, 0.42, z] });
  }
  for (const ex of [-1, 1]) {
    for (const ez of [-1, 1]) {
      add(G.cyl(0.3, 0.35, 0.52, 10, { base: true }), k0, { at: [ex * H, 0, ez * H], to: k1 });
      add(G.cyl(0.34, 0.3, 0.05, 10, { base: true }), t1, { at: [ex * H, 0.52, ez * H] });
      add(G.cyl(0.27, 0.27, 0.012, 10, { base: true }), '#b39a78', { at: [ex * H, 0.572, ez * H] });
    }
  }
  add(archPanelSolid(0.26, 0.34), dark, { at: [0, 0, H + 0.085] });
  // the drum: Hadrian's tomb, travertine below and brick above
  add(G.cyl(R, R + 0.03, 0.42, 28, { base: true }), t0, { at: [0, 0.03, 0], to: t1 });
  add(G.cyl(R + 0.04, R + 0.04, 0.04, 28, { base: true }), t1, { at: [0, 0.45, 0] });
  add(G.cyl(R, R, 0.62, 28, { base: true }), k0, { at: [0, 0.49, 0], to: k1 });
  add(G.cyl(R + 0.09, R, 0.1, 28, { base: true }), t0, { at: [0, 1.11, 0], to: t1 });
  add(G.cyl(R + 0.09, R + 0.09, 0.1, 28, { base: true }), k1, { at: [0, 1.21, 0] });
  add(G.cyl(R, R, 0.012, 28, { base: true }), '#c4ad88', { at: [0, 1.31, 0] });
  const merlon = G.box(0.11, 0.06, 0.05, { base: true });
  const slit = G.box(0.04, 0.12, 0.02);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU;
    add(merlon, k1, { at: [Math.cos(a) * (R + 0.065), 1.31, Math.sin(a) * (R + 0.065)], rot: [0, Math.PI / 2 - a, 0] });
    if (i % 3 === 0) add(slit, dark, { at: [Math.cos(a) * R, 0.82, Math.sin(a) * R], rot: [0, Math.PI / 2 - a, 0] });
  }
  // the papal apartments on top
  add(G.box(1.0, 0.42, 0.74, { base: true }), k0, { at: [0, 1.31, -0.05], to: k1 });
  add(G.box(1.04, 0.03, 0.78, { base: true }), t1, { at: [0, 1.73, -0.05] });
  for (const x of [-0.3, 0, 0.3]) add(archPanelSolid(0.11, 0.2), dark, { at: [x, 1.42, 0.325] });
  add(G.box(0.62, 0.3, 0.5, { base: true }), k0, { at: [0, 1.76, -0.1], to: k1 });
  add(G.box(0.66, 0.03, 0.54, { base: true }), t1, { at: [0, 2.06, -0.1] });
  for (const x of [-0.16, 0.16]) add(G.box(0.07, 0.1, 0.012), dark, { at: [x, 1.92, 0.152] });
  // the bronze angel sheathing his sword
  const bz = '#4a6052';
  add(G.box(0.16, 0.14, 0.16, { base: true }), t1, { at: [0, 2.09, -0.1] });
  figure(add, 0, 2.23, -0.1, 0.32, bz);
  for (const wg of [-1, 1]) add(rz(G.cone(0.045, 0.26, 4), -wg * 0.9), bz, { at: [wg * 0.11, 2.47, -0.13], scale: [1, 1, 0.4] });
  add(rz(G.box(0.012, 0.17, 0.012), 0.5), bz, { at: [0.09, 2.38, -0.04] });
  // Bernini's angels along the approach
  add(G.box(0.4, 0.012, 0.95, { base: true }), '#d9ccb0', { at: [0, 0, H + 0.52] });
  for (let i = 0; i < 3; i++) {
    for (const e of [-1, 1]) {
      const z = H + 0.25 + i * 0.27;
      add(G.box(0.09, 0.13, 0.09, { base: true }), t1, { at: [e * 0.27, 0, z] });
      figure(add, e * 0.27, 0.13, z, 0.2, '#f6f1e4');
      add(G.cone(0.03, 0.12, 4), '#f6f1e4', { at: [e * 0.27, 0.27, z - 0.035], scale: [2.2, 1, 0.4], rot: [0.3, 0, 0] });
    }
  }
}

// ---------- the Roman Forum ----------

// a wall w wide and h tall pierced by arches that reach the ground: [[centre, width, height], ...]
function pierced(w, h, t, openings, seg = 6) {
  const pts = [[-w / 2, 0]];
  for (const [cx, ow, oh] of openings) {
    pts.push([cx - ow / 2, 0], [cx - ow / 2, oh - ow / 2]);
    for (let i = 1; i < seg; i++) {
      const a = Math.PI - (i / seg) * Math.PI;
      pts.push([cx + (Math.cos(a) * ow) / 2, oh - ow / 2 + (Math.sin(a) * ow) / 2]);
    }
    pts.push([cx + ow / 2, oh - ow / 2], [cx + ow / 2, 0]);
  }
  pts.push([w / 2, 0], [w / 2, h], [-w / 2, h]);
  return G.extrude(pts, t);
}

function forum(b, rng) {
  const add = local(b, 0, Y, 0);
  const m0 = '#d3c7ae';
  const m1 = '#f3ebd8';
  const g0 = '#948d85';
  const g1 = '#cbc5ba';
  // the Via Sacra: worn basalt slabs winding through
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const px = 6.1 + t * 1.35 + Math.sin(t * 5) * 0.18;
    const pz = -1.3 - t * 2.7;
    add(G.box(0.3 + rng() * 0.12, 0.012, 0.2, { base: true }), mix('#6d6a6c', '#8a8580', rng()), { at: [px, 0, pz], rot: [0, rng() * 0.6 - 0.3, 0] });
  }
  // the Temple of Saturn: eight granite columns still carrying their entablature
  {
    const x = 6.45;
    const z = -3.45;
    add(G.box(1.04, 0.24, 0.56, { base: true }), '#b9a98c', { at: [x, 0, z], to: m0 });
    const gc = G.cyl(0.036, 0.042, 0.8, 8, { base: true });
    const cols = [];
    for (let i = 0; i < 6; i++) cols.push([-0.4 + i * 0.16, 0.2]);
    cols.push([-0.4, 0.0], [0.4, 0.0]);
    for (const [dx, dz] of cols) {
      add(gc, g0, { at: [x + dx, 0.24, z + dz], to: g1 });
      add(G.box(0.1, 0.045, 0.1, { base: true }), m1, { at: [x + dx, 1.04, z + dz] });
    }
    add(G.box(0.96, 0.15, 0.13, { base: true }), m0, { at: [x, 1.085, z + 0.2], to: m1 });
    for (const e of [-1, 1]) add(G.box(0.13, 0.15, 0.3, { base: true }), m0, { at: [x + e * 0.415, 1.085, z + 0.09], to: m1 });
    add(G.prism(0.98, 0.12, 0.08), m1, { at: [x, 1.235, z + 0.2] });
  }
  // the three columns of Castor and Pollux
  {
    const x = 7.5;
    const z = -2.7;
    add(G.box(0.62, 0.3, 0.36, { base: true }), '#b9a98c', { at: [x, 0, z], to: m0 });
    add(G.box(0.3, 0.16, 0.3, { base: true }), '#a8977c', { at: [x - 0.42, 0, z - 0.05], rot: [0, 0.3, 0] });
    const gc = G.cyl(0.034, 0.04, 1.0, 8, { base: true });
    for (const dx of [-0.17, 0, 0.17]) {
      add(gc, '#e2d9c6', { at: [x + dx, 0.3, z], to: m1 });
      add(G.box(0.1, 0.07, 0.1, { base: true }), m1, { at: [x + dx, 1.3, z] });
    }
    add(G.box(0.5, 0.1, 0.12, { base: true }), m0, { at: [x, 1.37, z], to: m1 });
    add(G.box(0.4, 0.03, 0.14, { base: true }), m1, { at: [x - 0.03, 1.47, z] });
  }
  // the Arch of Septimius Severus
  {
    const x = 6.5;
    const z = -1.95;
    add(pierced(1.0, 0.6, 0.3, [[-0.33, 0.15, 0.3], [0, 0.26, 0.46], [0.33, 0.15, 0.3]]), m0, { at: [x, 0, z], to: m1 });
    add(G.box(1.06, 0.035, 0.36, { base: true }), m1, { at: [x, 0.6, z] });
    add(G.box(1.0, 0.2, 0.3, { base: true }), m0, { at: [x, 0.635, z], to: m1 });
    add(G.box(1.04, 0.03, 0.34, { base: true }), m1, { at: [x, 0.835, z] });
    add(G.box(0.7, 0.1, 0.012), '#b8a98c', { at: [x, 0.735, z + 0.152] });
    for (const dx of [-0.47, -0.19, 0.19, 0.47]) {
      add(G.box(0.07, 0.14, 0.07, { base: true }), m1, { at: [x + dx, 0, z + 0.19] });
      add(G.cyl(0.022, 0.025, 0.42, 6, { base: true }), '#e2d9c6', { at: [x + dx, 0.14, z + 0.19], to: m1 });
      add(G.box(0.065, 0.04, 0.065, { base: true }), m1, { at: [x + dx, 0.56, z + 0.19] });
    }
  }
  // the Column of Phocas on its steps
  for (let i = 0; i < 3; i++) add(G.box(0.4 - i * 0.1, 0.05, 0.4 - i * 0.1, { base: true }), mix('#b08a66', m0, i / 2), { at: [7.35, i * 0.05, -1.75] });
  add(G.cyl(0.03, 0.036, 0.72, 8, { base: true }), '#e2d9c6', { at: [7.35, 0.15, -1.75], to: m1 });
  add(G.box(0.09, 0.05, 0.09, { base: true }), m1, { at: [7.35, 0.87, -1.75] });
  // fallen drums, stumps and blocks
  const drum = G.cyl(0.045, 0.045, 0.1, 8);
  for (let i = 0; i < 16; i++) {
    const px = 5.95 + rng() * 1.8;
    const pz = -1.35 - rng() * 2.7;
    const k = rng();
    if (k < 0.4) add(drum, m0, { at: [px, 0.045, pz], rot: [Math.PI / 2, rng() * 3, 0], to: m1 });
    else if (k < 0.7) add(G.cyl(0.04, 0.045, 0.1 + rng() * 0.2, 8, { base: true }), m0, { at: [px, 0, pz], to: m1 });
    else add(G.box(0.16 + rng() * 0.1, 0.07, 0.1, { base: true }), '#c9bb9e', { at: [px, 0, pz], rot: [0, rng() * 3, 0] });
  }
  // a stretch of brick wall with its arches
  add(pierced(1.2, 0.42, 0.14, [[-0.36, 0.22, 0.3], [0, 0.22, 0.3], [0.36, 0.22, 0.3]]), '#a8744e', { at: [7.55, 0, -3.75], to: '#d9a67c' });
}

// Paving for the whole band: small warm setts.
function bandPavingTex() {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#ad9c82';
    c.fillRect(0, 0, w, h);
    const rng = mulberry(606);
    for (let y = 0; y < h; y += 16) {
      for (let x = -16; x < w; x += 16) {
        const v = rng();
        c.fillStyle = v > 0.5 ? `rgba(255,240,212,${0.16 + (v - 0.5) * 0.5})` : `rgba(255,236,205,${0.16 - (0.5 - v) * 0.3})`;
        c.fillRect(x + ((y / 16) % 2 ? 8 : 0) + 1, y + 1, 14, 14);
      }
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = rng() > 0.5 ? 'rgba(255,245,225,0.07)' : 'rgba(80,50,25,0.06)';
      c.beginPath();
      c.ellipse(rng() * w, rng() * h, 20 + rng() * 50, 12 + rng() * 30, rng() * 3, 0, TAU);
      c.fill();
    }
  }, { repeat: [60 / 1.6, 7 / 1.6] });
}

// ====================================================================
// The playing field: the centro storico seen from above
// ====================================================================
//
// The level is a labyrinth of block cells. Here they become a town: plots of
// uneven width cut out of each run of blocks, every plot a house with its own
// wall colour, height and roof, with courtyards, roof terraces, church domes
// and bell towers among them. Everything is pushed straight into three
// meshes (plain, textured walls, tiled roofs), because this runs again every
// time the window changes shape.
//
// Heights: the camera looks down at 47 degrees, so anything standing here
// hides the ground behind it for about its own height. Eaves stay under 0.37
// where a street or an alley runs behind; domes and towers only rise where
// the cell behind is another block.

const FY = 0.03; // the ground under the blocks
const PY = 0.06; // the paving of a piazza
const INSET = 0.035; // a house stands this far back from a street or an alley

const _rgb = new Map();
function rgb(hex) {
  let v = _rgb.get(hex);
  if (!v) {
    v = new THREE.Color(hex);
    _rgb.set(hex, v);
  }
  return v;
}
const shadeC = (c, k) => ({ r: c.r * k, g: c.g * k, b: c.b * k });
const lerpC = (a, b, k) => ({ r: a.r + (b.r - a.r) * k, g: a.g + (b.g - a.g) * k, b: a.b + (b.b - a.b) * k });

const ICO = Array.from(new THREE.IcosahedronGeometry(1, 0).attributes.position.array);

// Plain coloured geometry, one draw call.
class Solid {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
  }

  tri(a, b, c, ca, cb = ca, cc = ca) {
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = c[0] - a[0];
    const vy = c[1] - a[1];
    const vz = c[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    this.c.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
  }

  // a, b along the bottom (left to right seen from outside), c above b, d above a
  quad(a, b, c, d, lo, hi = lo) {
    this.tri(a, b, c, lo, lo, hi);
    this.tri(a, c, d, lo, hi, hi);
  }

  // A box without a floor: lid, south, east and west faces, the north one on request.
  box(x0, x1, y0, y1, z0, z1, lo, hi = lo, top = hi, north = false) {
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], lo, hi);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], lo, hi);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], lo, hi);
    if (north) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], lo, hi);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top, top);
  }

  // a flat quad lying on the ground
  flat(x0, x1, z0, z1, y, c) {
    this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c, c);
  }

  // Surface of revolution round a vertical axis, profile [[r, y], ...] bottom to top.
  rev(cx, cy, cz, prof, seg, lo, hi, sx = 1, sz = 1, rot = 0) {
    const n = prof.length;
    const yA = prof[0][1];
    const yB = prof[n - 1][1];
    const span = Math.abs(yB - yA) || 1;
    const nr = [];
    const ny = [];
    const cl = [];
    for (let i = 0; i < n; i++) {
      const a = prof[Math.max(0, i - 1)];
      const b = prof[Math.min(n - 1, i + 1)];
      const dr = b[0] - a[0];
      const dy = b[1] - a[1];
      const l = Math.hypot(dr, dy) || 1;
      nr.push(dy / l);
      ny.push(-dr / l);
      cl.push(lerpC(lo, hi, Math.abs(prof[i][1] - yA) / span));
    }
    const P = this.p;
    const N = this.n;
    const C = this.c;
    for (let s = 0; s < seg; s++) {
      const a0 = rot + (s / seg) * TAU;
      const a1 = rot + ((s + 1) / seg) * TAU;
      const c0 = Math.cos(a0);
      const s0 = Math.sin(a0);
      const c1 = Math.cos(a1);
      const s1 = Math.sin(a1);
      for (let i = 0; i < n - 1; i++) {
        const r0 = prof[i][0];
        const r1 = prof[i + 1][0];
        const y0 = cy + prof[i][1];
        const y1 = cy + prof[i + 1][1];
        // (i, a0) (i+1, a0) (i+1, a1) and (i, a0) (i+1, a1) (i, a1)
        P.push(cx + r0 * c0 * sx, y0, cz + r0 * s0 * sz, cx + r1 * c0 * sx, y1, cz + r1 * s0 * sz, cx + r1 * c1 * sx, y1, cz + r1 * s1 * sz);
        P.push(cx + r0 * c0 * sx, y0, cz + r0 * s0 * sz, cx + r1 * c1 * sx, y1, cz + r1 * s1 * sz, cx + r0 * c1 * sx, y0, cz + r0 * s1 * sz);
        N.push(nr[i] * c0, ny[i], nr[i] * s0, nr[i + 1] * c0, ny[i + 1], nr[i + 1] * s0, nr[i + 1] * c1, ny[i + 1], nr[i + 1] * s1);
        N.push(nr[i] * c0, ny[i], nr[i] * s0, nr[i + 1] * c1, ny[i + 1], nr[i + 1] * s1, nr[i] * c1, ny[i], nr[i] * s1);
        const k0 = cl[i];
        const k1 = cl[i + 1];
        C.push(k0.r, k0.g, k0.b, k1.r, k1.g, k1.b, k1.r, k1.g, k1.b, k0.r, k0.g, k0.b, k1.r, k1.g, k1.b, k0.r, k0.g, k0.b);
      }
    }
  }

  // a faceted lump: foliage, a bush in a pot, a rock
  blob(cx, cy, cz, rx, ry, rz, lo, hi, yaw = 0) {
    const co = Math.cos(yaw);
    const si = Math.sin(yaw);
    const v = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    const k = [null, null, null];
    for (let i = 0; i < ICO.length; i += 9) {
      for (let j = 0; j < 3; j++) {
        const x = ICO[i + j * 3];
        const y = ICO[i + j * 3 + 1];
        const z = ICO[i + j * 3 + 2];
        v[j] = [cx + (x * co + z * si) * rx, cy + y * ry, cz + (z * co - x * si) * rz];
        k[j] = lerpC(lo, hi, y * 0.5 + 0.5);
      }
      this.tri(v[0], v[1], v[2], k[0], k[1], k[2]);
    }
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    const mesh = new THREE.Mesh(g, MAT.matte);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

// ----- textures and materials for the field, made once -----

// Two rows of eight bays, painted nearly white so the wall colour comes from
// the vertex colours. Bottom row: a two-storey house. Top row: a palazzo.
function fieldFacadeTex() {
  return canvasTex(512, 256, (c, W, H) => {
    c.fillStyle = '#ece6da';
    c.fillRect(0, 0, W, H);
    const rng = mulberry(4242);
    for (let i = 0; i < 260; i++) {
      c.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(90,50,20,0.06)';
      c.fillRect(rng() * W, rng() * H, 14 + rng() * 60, 4 + rng() * 22);
    }
    const SH = ['#5c7a60', '#6b7f5a', '#54707f', '#7c5a44', '#5c7a60'];
    const glass = () => (rng() < 0.16 ? '#f0c27a' : '#3a414d');
    const win = (cx, y, w, h, shut, open) => {
      c.fillStyle = '#fbf7ee';
      c.fillRect(cx - w / 2 - 3, y - 3, w + 6, h + 6);
      if (open) {
        c.fillStyle = glass();
        c.fillRect(cx - w / 2, y, w, h);
        c.fillStyle = 'rgba(255,255,255,0.16)';
        c.fillRect(cx - w / 2, y, w, h * 0.4);
        c.fillStyle = shut;
        c.fillRect(cx - w / 2 - 12, y - 1, 10, h + 2);
        c.fillRect(cx + w / 2 + 2, y - 1, 10, h + 2);
      } else {
        c.fillStyle = shut;
        c.fillRect(cx - w / 2, y, w, h);
        c.fillStyle = 'rgba(0,0,0,0.3)';
        c.fillRect(cx - 1, y, 2, h);
      }
      c.fillStyle = 'rgba(50,25,10,0.3)';
      c.fillRect(cx - w / 2 - 5, y + h + 3, w + 10, 3);
    };
    const arch = (cx, y0, w, h, fill) => {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(cx - w / 2, y0);
      c.lineTo(cx - w / 2, y0 - h + w / 2);
      c.arc(cx, y0 - h + w / 2, w / 2, Math.PI, 0);
      c.lineTo(cx + w / 2, y0);
      c.fill();
    };
    // ----- bottom row (canvas y 128..256): houses -----
    c.fillStyle = 'rgba(70,40,20,0.2)';
    c.fillRect(0, 244, W, 12);
    for (let k = 0; k < 8; k++) {
      const cx = k * 64 + 32;
      const shut = SH[(rng() * SH.length) | 0];
      win(cx, 146, 22, 38, shut, rng() < 0.62);
      const kind = rng();
      if (kind < 0.36) {
        arch(cx, 256, 34, 50, '#fbf7ee');
        arch(cx, 256, 26, 45, k % 2 ? '#5b4030' : '#3f4a3c');
        c.fillStyle = 'rgba(0,0,0,0.3)';
        c.fillRect(cx - 1, 214, 2, 42);
      } else if (kind < 0.6) {
        // a shop under an awning
        c.fillStyle = '#322a28';
        c.fillRect(cx - 24, 214, 48, 42);
        c.fillStyle = 'rgba(255,220,150,0.5)';
        c.fillRect(cx - 20, 220, 40, 22);
        c.fillStyle = ['#b9443a', '#3d7a58', '#e8dcc0', '#c98a3c'][(rng() * 4) | 0];
        c.fillRect(cx - 28, 204, 56, 12);
      } else {
        win(cx, 208, 20, 30, shut, rng() < 0.5);
      }
    }
    c.fillStyle = '#fbf7ee';
    c.fillRect(0, 194, W, 4);
    c.fillStyle = 'rgba(50,25,10,0.25)';
    c.fillRect(0, 198, W, 2);
    let g = c.createLinearGradient(0, 128, 0, 142);
    g.addColorStop(0, 'rgba(50,25,10,0.5)');
    g.addColorStop(1, 'rgba(50,25,10,0)');
    c.fillStyle = g;
    c.fillRect(0, 128, W, 14);
    // ----- top row (canvas y 0..128): a palazzo, rusticated below -----
    c.fillStyle = 'rgba(80,50,25,0.14)';
    c.fillRect(0, 86, W, 42);
    c.fillStyle = 'rgba(60,30,10,0.16)';
    for (let y = 94; y < 128; y += 9) c.fillRect(0, y, W, 2);
    for (let k = 0; k < 8; k++) {
      const cx = k * 64 + 32;
      const shut = SH[(rng() * SH.length) | 0];
      c.fillStyle = '#3a414d';
      c.fillRect(cx - 9, 13, 18, 13);
      win(cx, 40, 22, 34, shut, rng() < 0.7);
      c.fillStyle = '#fbf7ee';
      c.fillRect(cx - 17, 31, 34, 5);
      if (k % 4 === 1) {
        arch(cx, 128, 36, 40, '#fbf7ee');
        arch(cx, 128, 28, 36, '#4a3628');
      } else {
        arch(cx, 124, 24, 30, '#fbf7ee');
        arch(cx, 124, 18, 27, '#39333a');
      }
    }
    c.fillStyle = '#fbf7ee';
    c.fillRect(0, 82, W, 5);
    c.fillStyle = 'rgba(50,25,10,0.28)';
    c.fillRect(0, 87, W, 2);
    g = c.createLinearGradient(0, 0, 0, 12);
    g.addColorStop(0, 'rgba(50,25,10,0.55)');
    g.addColorStop(1, 'rgba(50,25,10,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, 12);
  });
}

// Roman pantiles: four rows of four, every tile its own shade.
function fieldTileTex() {
  return canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#e6ddd2';
    c.fillRect(0, 0, w, h);
    const rng = mulberry(77);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const v = rng();
        c.fillStyle = v > 0.5 ? `rgba(255,250,235,${(v - 0.5) * 0.45})` : `rgba(70,25,5,${(0.5 - v) * 0.32})`;
        c.fillRect(x * 32, y * 32, 32, 32);
      }
    }
    for (let x = 0; x < 4; x++) {
      const g = c.createLinearGradient(x * 32, 0, x * 32 + 32, 0);
      g.addColorStop(0, 'rgba(60,20,0,0.5)');
      g.addColorStop(0.28, 'rgba(255,245,225,0.2)');
      g.addColorStop(0.72, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(60,20,0,0.42)');
      c.fillStyle = g;
      c.fillRect(x * 32, 0, 32, h);
    }
    c.fillStyle = 'rgba(60,20,0,0.3)';
    for (let y = 0; y < 4; y++) c.fillRect(0, y * 32, w, 4);
  }, { repeat: [1, 1] });
}

function fountainWaterTex() {
  return canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#3fc4cc';
    c.fillRect(0, 0, w, h);
    const rng = mulberry(31337);
    for (let i = 0; i < 26; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 6 + rng() * 16;
      for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
        c.strokeStyle = `rgba(215,250,250,${0.25 + rng() * 0.4})`;
        c.lineWidth = 1.5 + rng() * 2;
        c.beginPath();
        c.ellipse(x + ox, y + oy, r, r * 0.55, rng() * 3, 0, TAU * (0.4 + rng() * 0.5));
        c.stroke();
      }
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = 'rgba(240,255,255,0.75)';
      c.fillRect(rng() * w, rng() * h, 3, 2);
    }
  }, { repeat: [1, 1] });
}

let FIELD_MATS = null;
function fieldMats() {
  if (!FIELD_MATS) {
    FIELD_MATS = {
      walls: new THREE.MeshStandardMaterial({ map: fieldFacadeTex(), vertexColors: true, roughness: 0.92 }),
      roofs: new THREE.MeshStandardMaterial({ map: fieldTileTex(), vertexColors: true, roughness: 0.86 }),
      water: new THREE.MeshStandardMaterial({ map: fountainWaterTex(), roughness: 0.18, metalness: 0.05, emissive: new THREE.Color('#1f8f9a'), emissiveIntensity: 0.5 }),
    };
    FIELD_MATS.walls.map.wrapS = THREE.RepeatWrapping;
  }
  return FIELD_MATS;
}

// What feature() and field() share while one field is being built.
function fieldState(ctx) {
  if (!ctx.rome) {
    ctx.rome = { ctx, d: ctx.field.d, solid: new Solid(), walls: new TexBake(), roofs: new TexBake(), water: new TexBake(), taken: new Set() };
  }
  return ctx.rome;
}

const F_WALLS = ['#e3aa5c', '#cf7f4f', '#dea18c', '#efd9ae', '#e8bc78', '#d4906a', '#ebc9a2', '#d69a86', '#f1e2c4', '#c98a58', '#e6b07c'];
const F_ROOFS = ['#d27a4c', '#c26a42', '#dc8a5a', '#b9603e', '#cc8460', '#d6956e', '#ad5c3c', '#c87252', '#c49a7a', '#b8866a', '#9f5f44', '#d9a37c'];
const F_AWNING = ['#b9443a', '#3d7a58', '#efe4c8', '#c98a3c', '#9c3b46'];
const WHITE = new THREE.Color(1, 1, 1);
const TK = 3.8; // rows of tiles per unit

// three (or four) walls of a house, with windows
function wallsOf(K, x0, x1, z0, z1, y0, y1, tint, row, rng, bay = 0.3) {
  const lo = { r: tint.r * 0.8, g: tint.g * 0.73, b: tint.b * 0.68 };
  const hi = shadeC(tint, 1.1);
  const v0 = row * 0.5 + 0.008;
  const v1 = row * 0.5 + 0.492;
  const face = (a, b, len) => {
    const nb = Math.max(1, Math.round(len / bay));
    const u0 = Math.floor(rng() * 8) / 8;
    K.walls.quad(a, b, [b[0], y1, b[2]], [a[0], y1, a[2]], u0, v0, u0 + nb / 8, v1, lo, hi);
  };
  face([x0, y0, z1], [x1, y0, z1], x1 - x0);
  face([x1, y0, z1], [x1, y0, z0], z1 - z0);
  face([x0, y0, z0], [x0, y0, z1], z1 - z0);
  face([x1, y0, z0], [x0, y0, z0], x1 - x0); // never seen, but it casts the shadow
}

// One slope of tiles. A and B run along the eaves (left to right seen from
// outside), C is above B and D above A; leave D out for a triangular hip.
function tiles(K, A, B, C, D, lo, hi) {
  const ex = B[0] - A[0];
  const ez = B[2] - A[2];
  const L = Math.hypot(ex, ez) || 1;
  const ux = ex / L;
  const uz = ez / L;
  const off = A[0] * 0.37 + A[2] * 0.61;
  const uv = (P) => {
    const dx = P[0] - A[0];
    const dz = P[2] - A[2];
    const u = dx * ux + dz * uz;
    return [(u + off) * TK, Math.hypot(dx - u * ux, P[1] - A[1], dz - u * uz) * TK];
  };
  const ua = uv(A);
  const ub = uv(B);
  const uc = uv(C);
  K.roofs.tri(A, B, C, ua, ub, uc, lo, lo, hi);
  if (D) K.roofs.tri(A, C, D, ua, uc, uv(D), lo, hi, hi);
}

// A tiled roof over a rectangle: hipped (hip 0..1) or, with hip 0, gabled.
function roofOn(K, x0, x1, z0, z1, ye, rise, rt, hip, wall) {
  const ov = 0.02;
  const X0 = x0 - ov;
  const X1 = x1 + ov;
  const Z0 = z0 - ov;
  const Z1 = z1 + ov;
  const lo = shadeC(rt, 0.9);
  const hi = shadeC(rt, 1.22);
  const yr = ye + rise;
  const cap = shadeC(rt, 0.78);
  const S = K.solid;
  if (X1 - X0 >= Z1 - Z0) {
    const zc = (Z0 + Z1) / 2;
    const inset = ((Z1 - Z0) / 2) * hip;
    const R0 = [X0 + inset, yr, zc];
    const R1 = [X1 - inset, yr, zc];
    tiles(K, [X0, ye, Z1], [X1, ye, Z1], R1, R0, lo, hi);
    tiles(K, [X1, ye, Z0], [X0, ye, Z0], R0, R1, lo, hi);
    if (hip > 0.05) {
      tiles(K, [X1, ye, Z1], [X1, ye, Z0], R1, null, lo, hi);
      tiles(K, [X0, ye, Z0], [X0, ye, Z1], R0, null, lo, hi);
    } else {
      S.tri([x1, ye, z1], [x1, ye, z0], [x1, yr - 0.004, zc], wall);
      S.tri([x0, ye, z0], [x0, ye, z1], [x0, yr - 0.004, zc], wall);
    }
    if (R1[0] - R0[0] > 0.04) S.box(R0[0] - 0.01, R1[0] + 0.01, yr - 0.006, yr + 0.011, zc - 0.014, zc + 0.014, cap, cap, cap, true);
    return { axis: 'x', a: R0[0], b: R1[0], c: zc, ye, yr };
  }
  const xc = (X0 + X1) / 2;
  const inset = ((X1 - X0) / 2) * hip;
  const R0 = [xc, yr, Z0 + inset];
  const R1 = [xc, yr, Z1 - inset];
  tiles(K, [X0, ye, Z0], [X0, ye, Z1], R1, R0, lo, hi);
  tiles(K, [X1, ye, Z1], [X1, ye, Z0], R0, R1, lo, hi);
  if (hip > 0.05) {
    tiles(K, [X0, ye, Z1], [X1, ye, Z1], R1, null, lo, hi);
    tiles(K, [X1, ye, Z0], [X0, ye, Z0], R0, null, lo, hi);
  } else {
    S.tri([x0, ye, z1], [x1, ye, z1], [xc, yr - 0.004, z1], wall);
  }
  if (R1[2] - R0[2] > 0.04) S.box(xc - 0.014, xc + 0.014, yr - 0.006, yr + 0.011, R0[2] - 0.01, R1[2] + 0.01, cap, cap, cap, true);
  return { axis: 'z', a: R0[2], b: R1[2], c: xc, ye, yr };
}

const POT = ['#b5603f', '#c57a50', '#a85a40'];
const LEAF = [['#3f6a38', '#7fae58'], ['#4a7a3c', '#9cc266'], ['#2f5a34', '#6a9a50'], ['#58803a', '#a9c46a']];
const BLOOM = [['#b8408a', '#e27ab8'], ['#c8473a', '#f08a6a'], ['#e9e2d2', '#ffffff'], ['#8a5fb0', '#c09ae0'], ['#d9a23a', '#f6d67a']];
const CLOTH = ['#f4f1ea', '#e9eef4', '#b9d0e6', '#e8c35a', '#cf5a4a', '#f4f1ea', '#9cc0a8'];

function potPlant(S, x, y, z, rng, s = 1) {
  const pot = rgb(POT[(rng() * POT.length) | 0]);
  S.box(x - 0.02 * s, x + 0.02 * s, y, y + 0.032 * s, z - 0.02 * s, z + 0.02 * s, shadeC(pot, 0.8), pot, shadeC(pot, 0.7));
  const lf = rng() < 0.3 ? BLOOM[(rng() * BLOOM.length) | 0] : LEAF[(rng() * LEAF.length) | 0];
  S.blob(x, y + 0.055 * s, z, 0.036 * s, 0.036 * s, 0.036 * s, rgb(lf[0]), rgb(lf[1]), rng() * 3);
}

// What people keep on a Roman roof terrace.
function roofLife(K, x0, x1, z0, z1, y, rng) {
  const S = K.solid;
  const W = x1 - x0;
  const D = z1 - z0;
  if (W < 0.16 || D < 0.16) return;
  const n = 2 + ((rng() * 4) | 0);
  for (let i = 0; i < n; i++) {
    const e = (rng() * 4) | 0;
    const t = 0.1 + rng() * 0.8;
    const px = e === 0 ? x0 + 0.03 : e === 1 ? x1 - 0.03 : x0 + W * t;
    const pz = e === 2 ? z0 + 0.03 : e === 3 ? z1 - 0.03 : z0 + D * t;
    potPlant(S, px, y, pz, rng);
  }
  if (rng() < 0.5 && W > 0.3) {
    // a long planter against the back parapet
    const pw = W * (0.5 + rng() * 0.4);
    const px = x0 + rng() * (W - pw);
    const pot = rgb(POT[(rng() * POT.length) | 0]);
    S.box(px, px + pw, y, y + 0.03, z0, z0 + 0.045, shadeC(pot, 0.8), pot, rgb('#5a4636'));
    const lf = LEAF[(rng() * LEAF.length) | 0];
    const m = Math.max(1, Math.round(pw / 0.14));
    for (let i = 0; i < m; i++) {
      const bl = rng() < 0.25 ? BLOOM[(rng() * BLOOM.length) | 0] : lf;
      S.blob(px + (pw * (i + 0.5)) / m, y + 0.05, z0 + 0.024, (pw / m) * 0.6, 0.035 + rng() * 0.02, 0.034, rgb(bl[0]), rgb(bl[1]), rng() * 3);
    }
  }
  const iron = rgb('#4a4640');
  const what = rng();
  const mx = x0 + W * (0.3 + rng() * 0.4);
  const mz = z0 + D * (0.35 + rng() * 0.3);
  if (what < 0.3 && W > 0.4 && D > 0.34) {
    // a pergola under a vine
    const pw = Math.min(W - 0.12, 0.5);
    const pd = Math.min(D - 0.12, 0.34);
    const wood = rgb('#8a6a4a');
    const top = y + 0.085;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) S.box(mx + (sx * pw) / 2 - 0.007, mx + (sx * pw) / 2 + 0.007, y, top, mz + (sz * pd) / 2 - 0.007, mz + (sz * pd) / 2 + 0.007, wood);
      S.box(mx - pw / 2 - 0.02, mx + pw / 2 + 0.02, top, top + 0.012, mz + (sx * pd) / 2 - 0.008, mz + (sx * pd) / 2 + 0.008, wood);
    }
    const lf = LEAF[(rng() * LEAF.length) | 0];
    const m = Math.max(2, Math.round(pw / 0.17));
    for (let i = 0; i < m; i++) {
      S.blob(mx - pw / 2 + (pw * (i + 0.5)) / m, top + 0.02, mz + (rng() - 0.5) * 0.04, (pw / m) * 0.66, 0.026, pd * 0.56, rgb(lf[0]), rgb(lf[1]), rng() * 3);
    }
    if (rng() < 0.5) {
      const bl = BLOOM[(rng() * 2) | 0];
      S.blob(mx + (rng() - 0.5) * pw * 0.6, top + 0.035, mz + pd * 0.3, 0.07, 0.022, 0.05, rgb(bl[0]), rgb(bl[1]), rng() * 3);
    }
  } else if (what < 0.58 && W > 0.34) {
    // the washing
    const lw = Math.min(W - 0.1, 0.6);
    const top = y + 0.1;
    for (const sx of [-1, 1]) S.box(mx + (sx * lw) / 2 - 0.006, mx + (sx * lw) / 2 + 0.006, y, top + 0.006, mz - 0.006, mz + 0.006, iron);
    S.box(mx - lw / 2, mx + lw / 2, top - 0.003, top + 0.002, mz - 0.003, mz + 0.003, rgb('#d8d4c8'));
    let px = mx - lw / 2 + 0.03;
    while (px < mx + lw / 2 - 0.06) {
      const cw = 0.04 + rng() * 0.05;
      const ch = 0.04 + rng() * 0.035;
      const cc = rgb(CLOTH[(rng() * CLOTH.length) | 0]);
      S.box(px, px + cw, top - ch, top, mz - 0.004, mz + 0.004, shadeC(cc, 0.85), cc, cc, true);
      px += cw + 0.012 + rng() * 0.02;
    }
  } else if (what < 0.8) {
    // a table under a parasol
    const cc = rgb(F_AWNING[(rng() * F_AWNING.length) | 0]);
    S.box(mx - 0.004, mx + 0.004, y, y + 0.1, mz - 0.004, mz + 0.004, rgb('#e8e4da'));
    S.rev(mx, y + 0.085, mz, [[0.085, 0], [0.001, 0.035]], 8, shadeC(cc, 0.85), shadeC(cc, 1.1));
    S.box(mx - 0.035, mx + 0.035, y + 0.03, y + 0.04, mz - 0.03, mz + 0.03, rgb('#7a5a40'), rgb('#9a7a58'), rgb('#b08c66'));
  } else if (W > 0.36 && D > 0.3) {
    // a water tank and the aerial
    S.rev(mx, y, mz, [[0.045, 0], [0.045, 0.06], [0.001, 0.075]], 8, rgb('#8f979c'), rgb('#c6ccd0'));
    S.box(mx + 0.09, mx + 0.096, y, y + 0.12, mz - 0.003, mz + 0.003, iron);
    S.box(mx + 0.06, mx + 0.126, y + 0.1, y + 0.105, mz - 0.003, mz + 0.003, iron);
    S.box(mx + 0.07, mx + 0.116, y + 0.115, y + 0.12, mz - 0.003, mz + 0.003, iron);
  }
}

// A flat roof behind a parapet.
function terrace(K, x0, x1, z0, z1, ye, tint, rng) {
  const S = K.solid;
  const lo = shadeC(tint, 0.9);
  const hi = shadeC(tint, 1.12);
  const ph = 0.04;
  const pt = 0.026;
  const floor = rgb(['#cdb898', '#bfae94', '#c9a07e', '#d8c8aa', '#b8a48c'][(rng() * 5) | 0]);
  S.flat(x0, x1, z0, z1, ye, floor);
  // paving joints
  const jc = shadeC(floor, 0.84);
  for (let x = x0 + pt + 0.12; x < x1 - pt - 0.04; x += 0.12) S.flat(x - 0.004, x + 0.004, z0 + pt, z1 - pt, ye + 0.0015, jc);
  S.box(x0, x1, ye, ye + ph, z1 - pt, z1, lo, hi, hi);
  S.box(x0, x1, ye, ye + ph, z0, z0 + pt, lo, hi, hi);
  S.box(x0, x0 + pt, ye, ye + ph, z0 + pt, z1 - pt, lo, hi, hi);
  S.box(x1 - pt, x1, ye, ye + ph, z0 + pt, z1 - pt, lo, hi, hi);
  roofLife(K, x0 + pt + 0.01, x1 - pt - 0.01, z0 + pt + 0.01, z1 - pt - 0.01, ye, rng);
}

// One house on a rectangular plot.
//   o.eaves  height of the walls      o.kind  hip | gable | pyr | terrace | split
//   o.row    0 house front, 1 palazzo front      o.tint  wall colour
function house(K, x0, x1, z0, z1, o) {
  const rng = o.rng;
  const S = K.solid;
  const W = x1 - x0;
  const D = z1 - z0;
  let kind = o.kind;
  if (!kind) {
    const k = rng();
    kind = k < 0.36 ? 'hip' : k < 0.56 ? 'gable' : k < 0.78 ? 'terrace' : k < 0.93 ? 'split' : 'pyr';
  }
  if (kind === 'split') {
    if (D < 0.7 || W < 0.3) kind = 'hip';
    else {
      // a tiled house at the back, its terrace a floor lower in front
      const zm = z0 + D * (0.45 + rng() * 0.2);
      const tint = o.tint || F_WALLS[(rng() * F_WALLS.length) | 0];
      house(K, x0, x1, z0, zm, { ...o, tint, kind: rng() < 0.6 ? 'hip' : 'gable' });
      house(K, x0, x1, zm, z1, { ...o, tint, kind: 'terrace', eaves: Math.max(0.18, o.eaves - 0.07 - rng() * 0.05) });
      return null;
    }
  }
  if (kind === 'pyr' && Math.abs(W - D) > 0.3) kind = 'hip';
  const tint = rgb(o.tint || F_WALLS[(rng() * F_WALLS.length) | 0]);
  const ye = FY + o.eaves;
  wallsOf(K, x0, x1, z0, z1, FY, ye, tint, o.row || 0, rng, o.row ? 0.26 : 0.3);
  // an awning or a flower box on the street front
  if (rng() < 0.34 && W > 0.4) {
    const aw = 0.14 + rng() * 0.12;
    const ax = x0 + 0.05 + rng() * (W - aw - 0.1);
    const ac = rgb(F_AWNING[(rng() * F_AWNING.length) | 0]);
    const ay = FY + o.eaves * 0.36;
    S.quad([ax, ay, z1 + 0.032], [ax + aw, ay, z1 + 0.032], [ax + aw, ay + 0.028, z1 + 0.002], [ax, ay + 0.028, z1 + 0.002], shadeC(ac, 0.9), ac);
    S.quad([ax, ay - 0.012, z1 + 0.032], [ax + aw, ay - 0.012, z1 + 0.032], [ax + aw, ay, z1 + 0.032], [ax, ay, z1 + 0.032], shadeC(ac, 0.75));
  }
  if (kind === 'terrace') {
    terrace(K, x0, x1, z0, z1, ye, tint, rng);
    return { ye, yr: ye + 0.04, flat: true };
  }
  const rise = Math.min(0.115, 0.045 + Math.min(W, D) * 0.1) * (0.85 + rng() * 0.3);
  const rt = shadeC(rgb(o.roof || F_ROOFS[(rng() * F_ROOFS.length) | 0]), 0.9 + rng() * 0.2);
  const hip = kind === 'gable' ? 0 : kind === 'pyr' ? 1 : 0.55 + rng() * 0.45;
  const ridge = roofOn(K, x0, x1, z0, z1, ye, rise, rt, hip, shadeC(tint, 1.02));
  // chimneys
  const wallC = shadeC(tint, 0.98);
  const nCh = rng() < 0.75 ? 1 + ((rng() * 2) | 0) : 0;
  for (let i = 0; i < nCh; i++) {
    const cx = x0 + W * (0.2 + rng() * 0.6);
    const cz = z0 + D * (0.2 + rng() * 0.6);
    const top = ye + rise + 0.03;
    S.box(cx - 0.024, cx + 0.024, ye, top, cz - 0.022, cz + 0.022, shadeC(wallC, 0.82), wallC, wallC, true);
    S.box(cx - 0.032, cx + 0.032, top, top + 0.012, cz - 0.03, cz + 0.03, rgb('#8a4a34'), rgb('#a85c40'), rgb('#b0623f'), true);
  }
  // a dormer on the slope that faces the camera
  if (ridge.axis === 'x' && D > 0.55 && rng() < 0.4) {
    const dx = ridge.a + (ridge.b - ridge.a) * rng();
    const dz = z1 - D * 0.2;
    const dy = ye + rise * 0.3;
    S.box(dx - 0.035, dx + 0.035, dy - 0.02, dy + 0.05, dz - 0.07, dz, wallC, wallC, shadeC(rt, 0.95));
    S.quad([dx - 0.02, dy, dz + 0.001], [dx + 0.02, dy, dz + 0.001], [dx + 0.02, dy + 0.036, dz + 0.001], [dx - 0.02, dy + 0.036, dz + 0.001], rgb('#3a3f48'));
  }
  // a television aerial
  if (rng() < 0.22) {
    const ax = x0 + W * (0.25 + rng() * 0.5);
    const az = z0 + D * (0.3 + rng() * 0.4);
    const iron = rgb('#4a4640');
    const top = ye + rise + 0.1;
    S.box(ax - 0.003, ax + 0.003, ye + rise * 0.5, top, az - 0.003, az + 0.003, iron);
    S.box(ax - 0.035, ax + 0.035, top - 0.012, top - 0.007, az - 0.003, az + 0.003, iron);
    S.box(ax - 0.025, ax + 0.025, top - 0.03, top - 0.025, az - 0.003, az + 0.003, iron);
  }
  return ridge;
}

// Cuts a plot into houses of uneven size.
function lots(K, x0, x1, z0, z1, P, depth = 0) {
  const W = x1 - x0;
  const D = z1 - z0;
  const rng = P.rng;
  const long = Math.max(W, D);
  if (long > 1.25 || (long > 0.84 && depth < 2 && rng() < 0.2)) {
    const k = 0.36 + rng() * 0.28;
    if (W >= D) {
      const xm = x0 + W * k;
      lots(K, x0, xm, z0, z1, P, depth + 1);
      lots(K, xm, x1, z0, z1, P, depth + 1);
    } else {
      const zm = z0 + D * k;
      lots(K, x0, x1, z0, zm, P, depth + 1);
      lots(K, x0, x1, zm, z1, P, depth + 1);
    }
    return;
  }
  // a house with a street or an alley behind it keeps its head down
  const low = P.low && z0 < P.z0 + 0.01;
  const eaves = low ? P.e0 + rng() * (P.eLow - P.e0) : P.e0 + 0.03 + rng() * (P.e1 - P.e0 - 0.03);
  house(K, x0, x1, z0, z1, { rng, eaves, row: P.row || 0 });
}

// A palazzo round a courtyard.
function cortile(K, x0, x1, z0, z1, P) {
  const rng = P.rng;
  const S = K.solid;
  const W = x1 - x0;
  const D = z1 - z0;
  const wd = Math.min(W, D) * (0.27 + rng() * 0.05);
  const tint = rgb(F_WALLS[(rng() * F_WALLS.length) | 0]);
  const eaves = P.low ? 0.3 + rng() * 0.04 : 0.34 + rng() * 0.06;
  const ye = FY + eaves;
  const yr = ye + 0.085;
  wallsOf(K, x0, x1, z0, z1, FY, ye, tint, 1, rng, 0.26);
  const cx0 = x0 + wd;
  const cx1 = x1 - wd;
  const cz0 = z0 + wd;
  const cz1 = z1 - wd;
  // the walls of the court that the camera can see
  const lo = { r: tint.r * 0.62, g: tint.g * 0.56, b: tint.b * 0.54 };
  const hi = shadeC(tint, 0.95);
  const u0 = ((rng() * 8) | 0) / 8;
  const nb = Math.max(1, Math.round((cx1 - cx0) / 0.26));
  K.walls.quad([cx0, FY, cz0], [cx1, FY, cz0], [cx1, ye, cz0], [cx0, ye, cz0], u0, 0.508, u0 + nb / 8, 0.992, lo, hi);
  const nd = Math.max(1, Math.round((cz1 - cz0) / 0.26));
  K.walls.quad([cx0, FY, cz1], [cx0, FY, cz0], [cx0, ye, cz0], [cx0, ye, cz1], u0, 0.508, u0 + nd / 8, 0.992, lo, hi);
  K.walls.quad([cx1, FY, cz0], [cx1, FY, cz1], [cx1, ye, cz1], [cx1, ye, cz0], u0, 0.508, u0 + nd / 8, 0.992, lo, hi);
  // the roof: out to the eaves, in to the court
  const rt = rgb(F_ROOFS[(rng() * F_ROOFS.length) | 0]);
  const rlo = shadeC(rt, 0.9);
  const rhi = shadeC(rt, 1.22);
  const ov = 0.02;
  const O = [[x0 - ov, z1 + ov], [x1 + ov, z1 + ov], [x1 + ov, z0 - ov], [x0 - ov, z0 - ov]];
  const m = wd / 2;
  const M = [[x0 + m, z1 - m], [x1 - m, z1 - m], [x1 - m, z0 + m], [x0 + m, z0 + m]];
  const I = [[cx0 + ov, cz1 - ov], [cx1 - ov, cz1 - ov], [cx1 - ov, cz0 + ov], [cx0 + ov, cz0 + ov]];
  const cap = shadeC(rt, 0.78);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    tiles(K, [O[i][0], ye, O[i][1]], [O[j][0], ye, O[j][1]], [M[j][0], yr, M[j][1]], [M[i][0], yr, M[i][1]], rlo, rhi);
    tiles(K, [I[j][0], ye, I[j][1]], [I[i][0], ye, I[i][1]], [M[i][0], yr, M[i][1]], [M[j][0], yr, M[j][1]], rlo, rhi);
  }
  S.box(M[0][0], M[1][0], yr - 0.006, yr + 0.01, M[0][1] - 0.013, M[0][1] + 0.013, cap, cap, cap, true);
  S.box(M[3][0], M[2][0], yr - 0.006, yr + 0.01, M[3][1] - 0.013, M[3][1] + 0.013, cap, cap, cap, true);
  S.box(M[0][0] - 0.013, M[0][0] + 0.013, yr - 0.006, yr + 0.01, M[3][1], M[0][1], cap, cap, cap, true);
  S.box(M[1][0] - 0.013, M[1][0] + 0.013, yr - 0.006, yr + 0.01, M[2][1], M[1][1], cap, cap, cap, true);
  // the court itself: a garden, or paving round a well
  const mx = (cx0 + cx1) / 2;
  const mz = (cz0 + cz1) / 2;
  if (rng() < 0.6) {
    S.flat(cx0, cx1, cz0, cz1, FY + 0.004, rgb('#b9a482'));
    S.flat(cx0 + 0.05, cx1 - 0.05, cz0 + 0.05, cz1 - 0.05, FY + 0.006, rgb('#6f914c'));
    const lf = LEAF[(rng() * LEAF.length) | 0];
    const tr = Math.min(cx1 - cx0, cz1 - cz0) * 0.3;
    S.blob(mx - tr * 0.3, FY + 0.2, mz + tr * 0.2, tr, 0.11, tr, rgb(lf[0]), rgb(lf[1]), rng() * 3);
    S.blob(mx + tr * 0.7, FY + 0.15, mz - tr * 0.5, tr * 0.7, 0.09, tr * 0.7, rgb(lf[0]), rgb(lf[1]), rng() * 3);
    S.blob(mx + tr * 0.5, FY + 0.05, mz + tr * 1.1, 0.05, 0.04, 0.05, rgb(BLOOM[1][0]), rgb(BLOOM[1][1]), 1);
    S.rev(mx - tr * 1.1, FY, mz - tr * 0.9, [[0.015, 0.02], [0.045, 0.1], [0.04, 0.26], [0.001, 0.4]], 6, rgb('#24402c'), rgb('#577a48'));
  } else {
    S.flat(cx0, cx1, cz0, cz1, FY + 0.004, rgb('#cdbb9a'));
    S.flat(cx0 + 0.06, cx1 - 0.06, cz0 + 0.06, cz1 - 0.06, FY + 0.006, rgb('#dccdb0'));
    S.rev(mx, FY, mz, [[0.1, 0], [0.105, 0.05], [0.085, 0.05], [0.08, 0.03]], 8, rgb('#cfc2a6'), rgb('#efe6d0'));
    S.rev(mx, FY + 0.03, mz, [[0.082, 0], [0.001, 0.001]], 8, rgb('#4fb0bd'), rgb('#63c0c8'));
    for (const [px, pz] of [[cx0 + 0.07, cz0 + 0.08], [cx1 - 0.07, cz0 + 0.08], [cx0 + 0.07, cz1 - 0.08], [cx1 - 0.07, cz1 - 0.08]]) potPlant(S, px, FY, pz, rng, 1.3);
  }
  // chimneys along the ridges
  for (let i = 0; i < 4; i++) {
    const cxp = i < 2 ? x0 + m + rng() * (W - wd) : i === 2 ? x0 + m : x1 - m;
    const czp = i === 0 ? z0 + m : i === 1 ? z1 - m : z0 + m + rng() * (D - wd);
    const wc = shadeC(tint, 0.98);
    S.box(cxp - 0.024, cxp + 0.024, yr - 0.03, yr + 0.035, czp - 0.022, czp + 0.022, shadeC(wc, 0.82), wc, wc, true);
    S.box(cxp - 0.032, cxp + 0.032, yr + 0.035, yr + 0.047, czp - 0.03, czp + 0.03, rgb('#8a4a34'), rgb('#a85c40'), rgb('#b0623f'), true);
  }
}

// A walled garden: gravel paths, orange trees, a cypress; an umbrella pine
// where there is a block behind to stand in front of.
function giardino(K, x0, x1, z0, z1, P, tall) {
  const rng = P.rng;
  const S = K.solid;
  const tint = rgb(F_WALLS[(rng() * F_WALLS.length) | 0]);
  const lo = shadeC(tint, 0.78);
  const hi = shadeC(tint, 1.05);
  const cope = rgb('#b9623f');
  const h = 0.17;
  const t = 0.04;
  const y1 = FY + h;
  S.box(x0, x1, FY, y1, z1 - t, z1, lo, hi, cope);
  S.box(x0, x1, FY, y1, z0, z0 + t, lo, hi, cope, true);
  S.box(x0, x0 + t, FY, y1, z0 + t, z1 - t, lo, hi, cope);
  S.box(x1 - t, x1, FY, y1, z0 + t, z1 - t, lo, hi, cope);
  const mx = (x0 + x1) / 2;
  const mz = (z0 + z1) / 2;
  // the gate
  S.quad([mx - 0.05, FY, z1 + 0.002], [mx + 0.05, FY, z1 + 0.002], [mx + 0.05, FY + 0.12, z1 + 0.002], [mx - 0.05, FY + 0.12, z1 + 0.002], rgb('#3f5a48'));
  S.flat(x0 + t, x1 - t, z0 + t, z1 - t, FY + 0.005, rgb('#6f914c'));
  // a clipped hedge inside the wall
  const hg0 = rgb('#3f6a38');
  const hg1 = rgb('#6f9a4c');
  S.box(x0 + t, x1 - t, FY, FY + 0.1, z1 - t - 0.05, z1 - t, hg0, hg1, hg1);
  S.box(x0 + t, x1 - t, FY, FY + 0.1, z0 + t, z0 + t + 0.05, hg0, hg1, hg1);
  S.box(x0 + t, x0 + t + 0.05, FY, FY + 0.1, z0 + t + 0.05, z1 - t - 0.05, hg0, hg1, hg1);
  S.box(x1 - t - 0.05, x1 - t, FY, FY + 0.1, z0 + t + 0.05, z1 - t - 0.05, hg0, hg1, hg1);
  const gravel = rgb('#d9c9a6');
  S.flat(mx - 0.14, mx + 0.14, mz - 0.14, mz + 0.14, FY + 0.007, gravel);
  S.rev(mx, FY, mz, [[0.085, 0], [0.09, 0.04], [0.07, 0.04], [0.065, 0.02]], 8, rgb('#cfc2a6'), rgb('#efe6d0'));
  S.rev(mx, FY + 0.025, mz, [[0.068, 0], [0.001, 0.001]], 8, rgb('#4fb0bd'), rgb('#63c0c8'));
  const trunk = rgb('#6e4a34');
  const W = x1 - x0 - t * 2;
  const D = z1 - z0 - t * 2;
  for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1.15], [0, 1.15], [-1.15, 0], [1.15, 0]]) {
    const px = mx + ex * W * (0.27 + rng() * 0.06);
    const pz = mz + ez * D * (0.27 + rng() * 0.06);
    if (ez < 0 && ex < 0 && tall) {
      // the umbrella pine
      const ph = 0.62 + rng() * 0.14;
      S.box(px - 0.014, px + 0.014, FY, FY + ph, pz - 0.014, pz + 0.014, trunk, rgb('#8f6648'));
      S.blob(px, FY + ph + 0.03, pz, 0.26, 0.075, 0.24, rgb('#2f5230'), rgb('#86a352'), rng() * 3);
      S.blob(px + 0.12, FY + ph + 0.06, pz + 0.05, 0.15, 0.06, 0.15, rgb('#2f5230'), rgb('#86a352'), rng() * 3);
    } else if (rng() < 0.3) {
      S.rev(px, FY, pz, [[0.015, 0.02], [0.045, 0.1], [0.04, 0.28], [0.001, 0.44]], 6, rgb('#24402c'), rgb('#577a48'));
    } else {
      const lf = LEAF[(rng() * LEAF.length) | 0];
      S.box(px - 0.01, px + 0.01, FY, FY + 0.12, pz - 0.01, pz + 0.01, trunk);
      S.blob(px, FY + 0.19, pz, 0.1, 0.085, 0.1, rgb(lf[0]), rgb(lf[1]), rng() * 3);
      // oranges
      for (let i = 0; i < 3; i++) {
        const a = rng() * TAU;
        const ox = px + Math.cos(a) * 0.07;
        const oz = pz + Math.sin(a) * 0.07;
        S.box(ox - 0.009, ox + 0.009, FY + 0.2, FY + 0.218, oz - 0.009, oz + 0.009, rgb('#f09a2c'));
      }
    }
  }
  // roses along the back wall
  for (let i = 0; i < 4; i++) {
    const bl = BLOOM[(rng() * BLOOM.length) | 0];
    S.blob(x0 + t + W * (0.12 + i * 0.25), FY + 0.05, z0 + t + 0.04, 0.05, 0.04, 0.035, rgb(bl[0]), rgb(bl[1]), rng() * 3);
  }
}

const LEADS = [['#7f95a6', '#c2d0d8'], ['#8a9a8e', '#c6d2c0'], ['#b8643f', '#e09a6c'], ['#7f95a6', '#c2d0d8']];

// A dome on its drum, with a lantern.
function cupola(K, x, y, z, r, rng) {
  const S = K.solid;
  const st0 = rgb('#d6c7a6');
  const st1 = rgb('#f3e9d2');
  const ld = LEADS[(rng() * LEADS.length) | 0];
  const l0 = rgb(ld[0]);
  const l1 = rgb(ld[1]);
  const dh = r * 0.5;
  S.rev(x, y, z, [[r * 1.02, 0], [r, dh], [r * 1.1, dh], [r * 1.1, dh + 0.018]], 8, st0, st1, 1, 1, Math.PI / 8);
  const dark = rgb('#4f4238');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    if (Math.sin(a) < -0.3) continue;
    const wx = x + Math.cos(a) * r * 0.955;
    const wz = z + Math.sin(a) * r * 0.955;
    const tx = -Math.sin(a) * r * 0.16;
    const tz = Math.cos(a) * r * 0.16;
    S.quad([wx + tx, y + dh * 0.25, wz + tz], [wx - tx, y + dh * 0.25, wz - tz], [wx - tx, y + dh * 0.8, wz - tz], [wx + tx, y + dh * 0.8, wz + tz], dark);
  }
  const prof = [];
  for (let i = 0; i <= 5; i++) {
    const ph = (i / 5) * 1.36;
    prof.push([r * 1.02 * Math.cos(ph), r * 1.12 * Math.sin(ph)]);
  }
  const yd = y + dh + 0.018;
  S.rev(x, yd, z, prof, 12, l0, l1);
  const yt = yd + r * 1.12 * Math.sin(1.36);
  S.rev(x, yt - 0.01, z, [[r * 0.24, 0], [r * 0.22, r * 0.34], [r * 0.3, r * 0.34], [0.001, r * 0.62]], 6, st1, l0);
  const gold = rgb('#e2b84a');
  S.box(x - 0.005, x + 0.005, yt + r * 0.6, yt + r * 0.6 + 0.06, z - 0.005, z + 0.005, gold);
  S.box(x - 0.02, x + 0.02, yt + r * 0.6 + 0.035, yt + r * 0.6 + 0.045, z - 0.005, z + 0.005, gold);
  return yt + r * 0.6 + 0.06;
}

// A Romanesque brick bell tower: storeys of paired openings under a tiled cap.
function bellTower(K, x, z, w, h, rng) {
  const S = K.solid;
  const k0 = rgb('#a56a4a');
  const k1 = rgb('#dca47c');
  const pale = rgb('#f0dcc0');
  const dark = rgb('#3a2c24');
  const y0 = FY;
  const y1 = FY + h;
  const hw = w / 2;
  S.box(x - hw, x + hw, y0, y1, z - hw, z + hw, k0, k1, k1, true);
  const tiers = Math.max(2, Math.round((h * 0.6) / 0.15));
  const th = (h * 0.62) / tiers;
  for (let t = 0; t <= tiers; t++) {
    const y = y1 - t * th;
    S.box(x - hw - 0.012, x + hw + 0.012, y - 0.008, y + 0.008, z - hw - 0.012, z + hw + 0.012, shadeC(pale, 0.85), pale, pale, true);
    if (t === tiers) break;
    const oy0 = y - th + 0.03;
    const oy1 = y - 0.03;
    for (const e of [-0.42, 0.42]) {
      S.quad([x + e * hw - hw * 0.26, oy0, z + hw + 0.002], [x + e * hw + hw * 0.26, oy0, z + hw + 0.002], [x + e * hw + hw * 0.26, oy1, z + hw + 0.002], [x + e * hw - hw * 0.26, oy1, z + hw + 0.002], dark);
      S.quad([x + hw + 0.002, oy0, z - e * hw + hw * 0.26], [x + hw + 0.002, oy0, z - e * hw - hw * 0.26], [x + hw + 0.002, oy1, z - e * hw - hw * 0.26], [x + hw + 0.002, oy1, z - e * hw + hw * 0.26], dark);
      S.quad([x - hw - 0.002, oy0, z + e * hw - hw * 0.26], [x - hw - 0.002, oy0, z + e * hw + hw * 0.26], [x - hw - 0.002, oy1, z + e * hw + hw * 0.26], [x - hw - 0.002, oy1, z + e * hw - hw * 0.26], dark);
    }
  }
  const rt = rgb('#c26a42');
  const e = hw + 0.02;
  const top = [x, y1 + w * 0.55, z];
  tiles(K, [x - e, y1, z + e], [x + e, y1, z + e], top, null, shadeC(rt, 0.9), shadeC(rt, 1.2));
  tiles(K, [x + e, y1, z + e], [x + e, y1, z - e], top, null, shadeC(rt, 0.9), shadeC(rt, 1.2));
  tiles(K, [x + e, y1, z - e], [x - e, y1, z - e], top, null, shadeC(rt, 0.9), shadeC(rt, 1.2));
  tiles(K, [x - e, y1, z - e], [x - e, y1, z + e], top, null, shadeC(rt, 0.9), shadeC(rt, 1.2));
  const gold = rgb('#e2b84a');
  S.box(x - 0.005, x + 0.005, top[1] - 0.01, top[1] + 0.07, z - 0.005, z + 0.005, gold);
  S.box(x - 0.022, x + 0.022, top[1] + 0.04, top[1] + 0.05, z - 0.005, z + 0.005, gold);
}

// A medieval tower house with battlements.
function towerHouse(K, x, z, w, h, rng) {
  const S = K.solid;
  const k0 = rgb('#9c6c4c');
  const k1 = rgb('#d2a07a');
  const hw = w / 2;
  const y1 = FY + h;
  S.box(x - hw, x + hw, FY, y1, z - hw, z + hw, k0, k1, rgb('#b08c6c'), true);
  S.box(x - hw - 0.012, x + hw + 0.012, y1 - 0.06, y1 - 0.045, z - hw - 0.012, z + hw + 0.012, k1, k1, k1, true);
  const m = w / 5;
  for (let i = 0; i < 3; i++) {
    const o = -hw + m * (i * 2);
    S.box(x + o, x + o + m, y1, y1 + 0.035, z + hw - 0.025, z + hw, k1);
    S.box(x + o, x + o + m, y1, y1 + 0.035, z - hw, z - hw + 0.025, k1);
    if (i === 1) {
      S.box(x - hw, x - hw + 0.025, y1, y1 + 0.035, z + o, z + o + m, k1);
      S.box(x + hw - 0.025, x + hw, y1, y1 + 0.035, z + o, z + o + m, k1);
    }
  }
  const dark = rgb('#3a2c24');
  for (const [dy, dx] of [[0.55, 0], [0.75, -0.05], [0.75, 0.05]]) {
    S.quad([x + dx - 0.014, FY + h * dy, z + hw + 0.002], [x + dx + 0.014, FY + h * dy, z + hw + 0.002], [x + dx + 0.014, FY + h * dy + 0.05, z + hw + 0.002], [x + dx - 0.014, FY + h * dy + 0.05, z + hw + 0.002], dark);
  }
}

// A church: tiled nave, travertine front, and a dome where it may rise.
function chiesa(K, x0, x1, z0, z1, P, dome) {
  const rng = P.rng;
  const S = K.solid;
  const W = x1 - x0;
  const D = z1 - z0;
  const xc = (x0 + x1) / 2;
  const eaves = P.low ? 0.3 : 0.34;
  const ye = FY + eaves;
  const tint = F_WALLS[[3, 6, 8, 0][(rng() * 4) | 0]];
  // nave and aisles
  const nw = Math.min(W, W > 1.5 ? 0.95 : 0.62);
  if (W - nw > 0.25) {
    house(K, x0, xc - nw / 2, z0, z1, { rng, eaves: eaves - 0.08, kind: 'hip', tint });
    house(K, xc + nw / 2, x1, z0, z1, { rng, eaves: eaves - 0.08, kind: 'hip', tint });
  }
  const nx0 = W - nw > 0.25 ? xc - nw / 2 : x0;
  const nx1 = W - nw > 0.25 ? xc + nw / 2 : x1;
  wallsOf(K, nx0, nx1, z0, z1, FY, ye, rgb(tint), 0, rng);
  const rt = rgb(F_ROOFS[(rng() * F_ROOFS.length) | 0]);
  const rise = 0.09;
  const lo = shadeC(rt, 0.9);
  const hi = shadeC(rt, 1.22);
  const X0 = nx0 - 0.02;
  const X1 = nx1 + 0.02;
  tiles(K, [X0, ye, z0], [X0, ye, z1], [xc, ye + rise, z1], [xc, ye + rise, z0], lo, hi);
  tiles(K, [X1, ye, z1], [X1, ye, z0], [xc, ye + rise, z0], [xc, ye + rise, z1], lo, hi);
  S.tri([nx1, ye, z0], [nx0, ye, z0], [xc, ye + rise, z0], rgb(tint));
  // the front
  const s0 = rgb('#d8cba9');
  const s1 = rgb('#f6eedb');
  const fw = (nx1 - nx0) + 0.02;
  const fh = eaves + 0.07;
  const zf = z1 + 0.022;
  const fx0 = xc - fw / 2;
  const fx1 = xc + fw / 2;
  const fy = FY + fh;
  S.box(fx0, fx1, FY, fy, z1 - 0.03, zf, s0, s1, s1);
  S.box(fx0 - 0.012, fx1 + 0.012, fy - 0.012, fy + 0.008, z1 - 0.03, zf + 0.01, s1);
  S.box(fx0 - 0.008, fx1 + 0.008, FY + fh * 0.52, FY + fh * 0.52 + 0.014, z1 - 0.03, zf + 0.008, s1);
  const py = fy + fw * 0.2;
  S.tri([fx0 - 0.012, fy + 0.008, zf + 0.004], [fx1 + 0.012, fy + 0.008, zf + 0.004], [xc, py, zf + 0.004], s1);
  S.quad([fx0 - 0.012, fy + 0.008, zf + 0.004], [xc, py, zf + 0.004], [xc, py, z1 - 0.05], [fx0 - 0.012, fy + 0.008, z1 - 0.05], s0, s1);
  S.quad([xc, py, zf + 0.004], [fx1 + 0.012, fy + 0.008, zf + 0.004], [fx1 + 0.012, fy + 0.008, z1 - 0.05], [xc, py, z1 - 0.05], s0, s1);
  const dark = rgb('#4a382c');
  const q = (ax, ay, bx, by, c, dz = 0.002) => S.quad([ax, ay, zf + dz], [bx, ay, zf + dz], [bx, by, zf + dz], [ax, by, zf + dz], c);
  q(xc - fw * 0.11, FY, xc + fw * 0.11, FY + fh * 0.4, dark);
  q(xc - fw * 0.09, FY + fh * 0.62, xc + fw * 0.09, FY + fh * 0.86, rgb('#3f4650'));
  for (const e of [-0.42, -0.22, 0.22, 0.42]) q(xc + e * fw - 0.012, FY, xc + e * fw + 0.012, fy - 0.012, shadeC(s1, 1.04), 0.006);
  const gold = rgb('#e2b84a');
  S.box(xc - 0.005, xc + 0.005, py - 0.005, py + 0.07, z1 - 0.005, z1 + 0.005, gold);
  S.box(xc - 0.022, xc + 0.022, py + 0.04, py + 0.05, z1 - 0.005, z1 + 0.005, gold);
  if (dome) {
    const r = Math.min(0.3, (nx1 - nx0) * 0.34);
    const zd = z0 + Math.min(D * 0.42, 0.52);
    S.box(xc - r * 1.15, xc + r * 1.15, ye, ye + rise + 0.02, zd - r * 1.15, zd + r * 1.15, s0, s1, s1, true);
    cupola(K, xc, ye + rise + 0.02, zd, r, rng);
  } else {
    // no room for a dome: a bell gable over the front
    const by = py + 0.02;
    S.box(xc - 0.07, xc - 0.03, py - 0.06, by + 0.07, z1 - 0.05, z1 - 0.02, s0, s1, s1);
    S.box(xc + 0.03, xc + 0.07, py - 0.06, by + 0.07, z1 - 0.05, z1 - 0.02, s0, s1, s1);
    S.box(xc - 0.08, xc + 0.08, by + 0.07, by + 0.09, z1 - 0.055, z1 - 0.015, s1);
    S.box(xc - 0.012, xc + 0.012, by + 0.02, by + 0.05, z1 - 0.042, z1 - 0.028, rgb('#8a6a3a'));
  }
}

// Turns the level's block cells into the town.
function cityBlocks(K) {
  const { game, field: F } = K.ctx;
  const cells = game.cells;
  const R = F.rows;
  const d = F.d;
  const GW = cells[0].length;
  let reach = 4;
  for (const v of F.half) if (v > reach) reach = v;
  const cA = Math.max(0, CENTER - reach - 4);
  const cB = Math.min(GW - 1, CENTER + reach + 4);
  const xOf = (c) => F.x(c) - 0.5; // left edge of a column
  const isPal = (r, c) => r >= 0 && r < R && c >= 0 && c < GW && cells[r][c].k === 'block' && cells[r][c].style === 'palazzo';
  const blockBehind = (r, c) => r <= 0 || (cells[r - 1][c] && cells[r - 1][c].k === 'block');
  const used = new Set();
  const key = (r, c) => r * 1000 + c;
  const free = (r, c) => c <= cB && isPal(r, c) && !used.has(key(r, c));
  const seed = (game.seed || 7) % 9973;
  let specials = 0;

  for (let r = 1; r < R; r++) {
    for (let c = cA; c <= cB; c++) {
      if (!free(r, c)) continue;
      const rng = mulberry(seed * 31 + r * 7919 + c * 104729);
      const want = 1 + ((rng() * 3) | 0);
      let cw = 1;
      while (cw < want && free(r, c + cw)) cw++;
      let ch = 1;
      const deep = rng();
      const wantH = deep < 0.38 ? 1 : deep < 0.88 || cw > 1 ? 2 : 3;
      grow: while (ch < wantH) {
        for (let k = 0; k < cw; k++) if (!free(r + ch, c + k)) break grow;
        ch++;
      }
      for (let dr = 0; dr < ch; dr++) for (let dc = 0; dc < cw; dc++) used.add(key(r + dr, c + dc));
      // stand back from streets and alleys, but join the neighbours in the same block
      let west = true;
      let east = true;
      let north = true;
      let south = true;
      let tall = true;
      for (let dr = 0; dr < ch; dr++) {
        if (!isPal(r + dr, c - 1)) west = false;
        if (!isPal(r + dr, c + cw)) east = false;
      }
      for (let dc = 0; dc < cw; dc++) {
        if (!isPal(r - 1, c + dc)) north = false;
        if (!isPal(r + ch, c + dc)) south = false;
        if (!blockBehind(r, c + dc)) tall = false;
      }
      const x0 = xOf(c) + (west ? 0 : INSET);
      const x1 = xOf(c + cw) - (east ? 0 : INSET);
      const z0 = r * d + (north ? 0 : INSET);
      const z1 = (r + ch) * d - (south ? 0 : INSET);
      const P = { rng, z0, low: !tall, e0: 0.23, eLow: 0.33, e1: 0.4, row: 0 };
      const pickS = rng();
      if (tall && cw <= 2 && ch <= 2 && (pickS < 0.13 || specials < 1)) {
        chiesa(K, x0, x1, z0, z1, P, true);
        specials++;
      } else if (cw >= 2 && ch >= 2 && pickS < 0.85) {
        cortile(K, x0, x1, z0, z1, P);
      } else if (cw * ch <= 2 && pickS > 0.96) {
        chiesa(K, x0, x1, z0, z1, P, false);
      } else if (cw * ch <= 2 && x1 - x0 > 0.8 && pickS > 0.915) {
        giardino(K, x0, x1, z0, z1, P, tall);
      } else {
        lots(K, x0, x1, z0, z1, P);
        // a bell tower or a tower house, where the cell behind is a block too
        for (let dc = 0; dc < cw; dc++) {
          if (!blockBehind(r, c + dc) || rng() > 0.16) continue;
          const tx = xOf(c + dc) + 0.3 + rng() * 0.4;
          const tz = r * d + d * 0.5 + rng() * 0.15;
          if (rng() < 0.7) bellTower(K, tx, tz, 0.15 + rng() * 0.03, 0.7 + rng() * 0.22, rng);
          else towerHouse(K, tx, tz, 0.28, 0.56 + rng() * 0.12, rng);
          specials++;
          break;
        }
      }
    }
  }

  // fallen leaves and petals in the alleys: flat, nothing to trip over
  const S = K.solid;
  const LITTER = ['#b98a3c', '#a8663a', '#8a8a3c', '#c9a24a', '#d98aa6', '#9a5a34'];
  for (let r = 1; r < R - 1; r++) {
    for (let cc = cA; cc <= cB; cc++) {
      if (cells[r][cc].style !== 'alley') continue;
      const rng = mulberry(seed * 13 + r * 331 + cc * 7177);
      if (rng() > 0.45) continue;
      const side = isPal(r, cc - 1) ? -1 : isPal(r, cc + 1) ? 1 : 0;
      const bx = xOf(cc) + 0.5 + side * (0.3 + rng() * 0.12);
      const bz = r * d + d * (0.2 + rng() * 0.6);
      const n = 4 + ((rng() * 5) | 0);
      for (let i = 0; i < n; i++) {
        const lx = bx + (rng() - 0.5) * 0.24;
        const lz = bz + (rng() - 0.5) * 0.3;
        const a = rng() * 3;
        const ux = Math.cos(a) * 0.022;
        const uz = Math.sin(a) * 0.022;
        const lc = rgb(LITTER[(rng() * LITTER.length) | 0]);
        S.tri([lx - ux, FY + 0.004, lz - uz], [lx + uz * 0.6, FY + 0.004, lz - ux * 0.6], [lx + ux, FY + 0.004, lz + uz], lc);
        S.tri([lx - ux, FY + 0.004, lz - uz], [lx + ux, FY + 0.004, lz + uz], [lx - uz * 0.6, FY + 0.004, lz + ux * 0.6], lc);
      }
    }
  }

  // the far wall: a taller front of palazzi, with nothing behind it but the skyline
  let c = cA;
  let n = 0;
  while (c <= cB) {
    if (!isPal(0, c) || K.taken.has(c)) {
      c++;
      continue;
    }
    let e = c;
    while (e + 1 <= cB && isPal(0, e + 1) && !K.taken.has(e + 1)) e++;
    const rng = mulberry(seed * 17 + c * 911);
    let x = xOf(c);
    const xe = xOf(e + 1);
    while (x < xe - 0.01) {
      let w = 0.7 + rng() * 1.0;
      if (xe - x - w < 0.6) w = xe - x;
      const eaves = 0.38 + rng() * 0.14;
      const k = n % 8;
      if (k === 3 && w > 0.75) {
        chiesa(K, x, x + w, 0.02, d - INSET, { rng, low: false }, true);
      } else {
        house(K, x, x + w, 0.02, d - INSET, { rng, eaves, row: 1, kind: rng() < 0.2 ? 'terrace' : rng() < 0.3 ? 'split' : rng() < 0.4 ? 'gable' : 'hip' });
        if (k === 7) bellTower(K, x + w * 0.5, d * 0.4, 0.17, 0.95 + rng() * 0.15, rng);
      }
      x += w;
      n++;
    }
    c = e + 1;
  }
}

// ====================================================================
// The four piazzas
// ====================================================================
//
// Each monument stands on the blocked cell at the back of its square; the
// Trevi's palace and the church above the Spanish Steps are built into the
// far wall of palazzi behind them. Origin of each: the middle of the north
// edge of the fountain cell, on the paving.

// An outline [[x, z], ...] laid flat and raised to height h, with an optional hole.
function slab(pts, h, hole) {
  const g = G.extrude(pts.map(([x, z]) => [x, -z]), h, hole ? { holes: [hole.map(([x, z]) => [x, -z])] } : {});
  g.rotateX(-Math.PI / 2);
  g.translate(0, h / 2, 0);
  return g;
}

// a basin with a straight back and rounded front corners
function basinPts(hw, zA, zB, r, n = 5) {
  const pts = [[-hw, zA], [hw, zA]];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * (Math.PI / 2);
    pts.push([hw - r + Math.cos(a) * r, zB - r + Math.sin(a) * r]);
  }
  for (let i = 0; i <= n; i++) {
    const a = Math.PI / 2 + (i / n) * (Math.PI / 2);
    pts.push([-(hw - r) + Math.cos(a) * r, zB - r + Math.sin(a) * r]);
  }
  return pts;
}

function waterPoly(K, pts, y) {
  let mx = 0;
  let mz = 0;
  for (const p of pts) {
    mx += p[0] / pts.length;
    mz += p[1] / pts.length;
  }
  const k = 1.3;
  for (let i = 0; i < pts.length; i++) {
    let a = pts[i];
    let b = pts[(i + 1) % pts.length];
    if ((a[0] - mx) * (b[1] - mz) - (a[1] - mz) * (b[0] - mx) > 0) [a, b] = [b, a];
    K.water.tri([mx, y, mz], [a[0], y, a[1]], [b[0], y, b[1]], [mx * k, mz * k], [a[0] * k, a[1] * k], [b[0] * k, b[1] * k], WHITE, WHITE, WHITE);
  }
}

function waterDisc(K, cx, y, cz, rx, rz, seg = 16) {
  const pts = [];
  for (let i = 0; i < seg; i++) pts.push([cx + Math.cos((i / seg) * TAU) * rx, cz + Math.sin((i / seg) * TAU) * rz]);
  waterPoly(K, pts, y);
}

function obelisk(add, x, y, z, h, w, c0, c1) {
  const g = G.cyl(w * 0.36, w * 0.5, h, 4, { base: true });
  g.rotateY(Math.PI / 4);
  add(g, c0, { at: [x, y, z], to: c1 });
  const cap = G.cone(w * 0.37, w * 0.7, 4, { base: true });
  cap.rotateY(Math.PI / 4);
  add(cap, c1, { at: [x, y + h, z] });
}

// a winged sea horse rearing out of the rocks, and the triton who leads it
function seaHorse(add, x, y, z, side) {
  const w = '#f6f1e4';
  add(G.sphere(0.045, 8, 5), w, { at: [x, y + 0.045, z], scale: [1.35, 0.85, 0.75] });
  add(rz(G.cyl(0.016, 0.026, 0.09, 6), -side * 0.7), w, { at: [x + side * 0.055, y + 0.09, z + 0.01] });
  add(G.sphere(0.022, 6, 4), w, { at: [x + side * 0.095, y + 0.13, z + 0.015], scale: [1.4, 0.9, 0.8] });
  add(rz(G.cone(0.022, 0.085, 4), side * 0.5), w, { at: [x - side * 0.02, y + 0.11, z - 0.02], scale: [1, 1, 0.4] });
  for (const e of [-0.014, 0.014]) add(rz(G.cyl(0.006, 0.006, 0.06, 4), -side * 1.1), w, { at: [x + side * 0.075, y + 0.05, z + e + 0.02] });
  figure(add, x - side * 0.085, y - 0.01, z + 0.035, 0.1, w);
}

const PIAZZAS = {
  // The Trevi Fountain: the white palace front right across the square, its
  // triumphal arch, Oceanus in the niche, rocks, sea horses, and the wide basin.
  trevi(K, b, f, box, back) {
    const d = K.d;
    const cx = (box.x0 + box.x1) / 2;
    const zN = box.z0;
    const rng = mulberry(1762);
    const t0 = '#d6c8a8';
    const t1 = '#f5eedc';
    const white = '#f8f3e7';
    if (back) {
      // Palazzo Poli: the wings stand a little back, the arch comes forward
      const H = 0.6;
      const zb = zN - d + 0.02;
      const zf = zN - 0.2;
      const S = K.solid;
      wallsOf(K, box.x0, box.x1, zb, zf, FY, FY + H, rgb('#f7ecd4'), 1, rng, 0.24);
      S.box(box.x0, box.x1, FY + H, FY + H + 0.035, zb, zf + 0.03, rgb(t0), rgb(t1), rgb(t1));
      roofOn(K, box.x0 + 0.04, box.x1 - 0.04, zb + 0.04, zf - 0.05, FY + H + 0.035, 0.07, rgb(F_ROOFS[1]), 0.9, rgb(t1));
      S.flat(box.x0, box.x1, zf, zN, FY + 0.003, rgb('#dccfb2'));
      const addW = local(b, cx, FY, zf);
      for (const px of [0.8, 1.02, 1.24, 1.45]) {
        for (const e of [-1, 1]) addW(G.box(0.04, H, 0.02, { base: true }), white, { at: [e * px, 0, 0.01] });
      }
      // rocks along the whole foot of the palace, and water running under them
      for (const e of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          const sz = 0.045 + rng() * 0.04;
          addW(G.ico(sz, 0), t0, { at: [e * (0.72 + i * 0.085 + rng() * 0.03), sz * 0.5, 0.05 + rng() * 0.05], scale: [1.3, 0.9 + rng() * 0.5, 1], rot: [rng() * 3, rng() * 3, rng() * 3], to: t1, mat: 'flat' });
        }
        const xa = cx + e * 0.66;
        const xb = cx + e * 1.46;
        waterPoly(K, [[xa, zN - 0.105], [xb, zN - 0.105], [xb, zN - 0.02], [xa, zN - 0.02]], FY + 0.022);
        S.box(Math.min(xa, xb), Math.max(xa, xb), FY, FY + 0.045, zN - 0.02, zN, rgb('#e2d7be'), rgb('#f8f1df'));
        addW(G.box(0.16, 0.01, 0.05), '#eefafa', { at: [e * 0.95, 0.045, 0.085], rot: [0.5, 0, 0] });
        addW(G.box(0.14, 0.01, 0.05), '#eefafa', { at: [e * 1.25, 0.045, 0.085], rot: [0.5, 0, 0] });
      }
      b.sub({ at: [cx, PY, zN - 0.14], scale: 1.35 }, (p) => {
        const add = (g, c, o) => p.add(g, c, o);
        add(G.box(1.0, 0.6, 0.24, { base: true }), t0, { at: [0, -0.03, -0.09], to: t1 });
        for (const x of [-0.42, -0.17, 0.17, 0.42]) {
          add(G.box(0.07, 0.13, 0.06, { base: true }), t1, { at: [x, 0, 0.055] });
          add(G.cyl(0.022, 0.025, 0.3, 8, { base: true }), white, { at: [x, 0.13, 0.055] });
          add(G.box(0.062, 0.03, 0.062, { base: true }), white, { at: [x, 0.43, 0.055] });
          figure(add, x, 0.53, 0.06, 0.1);
        }
        add(G.box(1.04, 0.07, 0.14, { base: true }), white, { at: [0, 0.46, 0.02] });
        add(G.box(0.96, 0.17, 0.2, { base: true }), t0, { at: [0, 0.53, -0.07], to: t1 });
        add(G.box(1.0, 0.025, 0.23, { base: true }), white, { at: [0, 0.7, -0.065] });
        add(G.box(0.3, 0.09, 0.012), '#d6c6a4', { at: [0, 0.615, 0.032] });
        // the arms of Clement XII held up by two Fames
        add(G.sphere(0.055, 8, 6), white, { at: [0, 0.775, -0.02], scale: [1.1, 1.25, 0.5] });
        add(G.box(0.05, 0.02, 0.02), '#e2b84a', { at: [0, 0.855, -0.02] });
        for (const e of [-1, 1]) figure(add, e * 0.1, 0.725, -0.02, 0.09);
        // the great niche, and the bays either side with their statues and reliefs
        add(archPanelSolid(0.25, 0.32), '#6a5b48', { at: [0, 0.12, 0.034] });
        for (const e of [-1, 1]) {
          add(G.box(0.11, 0.18, 0.012), '#a8977e', { at: [e * 0.3, 0.22, 0.034] });
          figure(add, e * 0.3, 0.13, 0.05, 0.13);
          add(G.box(0.11, 0.07, 0.012), '#e3d6b8', { at: [e * 0.3, 0.385, 0.034] });
        }
      });
    }
    // Oceanus, the rocks, the water coming down over them, the sea horses
    b.sub({ at: [cx, PY, zN + (back ? -0.1 : 0.02)], scale: 1.3 }, (p) => {
      const add = (g, c, o) => p.add(g, c, o);
      // the shell chariot, fluted, and Oceanus striding on it, his cloak flying
      add(G.dome(0.1, 12, 3), white, { at: [0, 0.12, 0.11], scale: [1.15, 0.42, 0.75], rot: [-0.25, 0, 0] });
      for (let i = -2; i <= 2; i++) add(G.box(0.008, 0.012, 0.15), '#ddd3bf', { at: [i * 0.035, 0.14, 0.11], rot: [-0.25, i * 0.25, 0] });
      add(G.cyl(0.02, 0.03, 0.1, 6, { base: true }), white, { at: [0, 0.15, 0.09] });
      add(G.cyl(0.03, 0.022, 0.08, 6, { base: true }), white, { at: [0, 0.245, 0.09] });
      add(G.sphere(0.022, 8, 6), white, { at: [0, 0.345, 0.092] });
      add(G.cone(0.065, 0.2, 6, { base: true }), '#efe8d8', { at: [0, 0.15, 0.06], scale: [1.2, 1, 0.35], rot: [0, 0, 0] });
      add(G.cyl(0.008, 0.01, 0.08, 5), white, { at: [0.045, 0.29, 0.1], rot: [0, 0, -0.9] });
      add(G.cyl(0.003, 0.003, 0.2, 4), '#cdbf9f', { at: [0.085, 0.29, 0.1], rot: [0, 0, 0.1] });
      for (let i = 0; i < 11; i++) {
        const rx0 = (rng() - 0.5) * 0.72;
        const rz0 = 0.07 + rng() * 0.17;
        const sz = 0.05 + rng() * 0.045;
        add(G.ico(sz, 0), t0, { at: [rx0, sz * 0.45, rz0], scale: [1.35, 0.85, 1], rot: [rng() * 3, rng() * 3, rng() * 3], to: t1, mat: 'flat' });
      }
      add(G.ico(0.13, 0), t0, { at: [0, 0.04, 0.13], scale: [1.7, 0.75, 0.75], rot: [0.4, 0.8, 0.2], to: t1, mat: 'flat' });
      const foam = '#eefafa';
      add(G.box(0.2, 0.01, 0.09), foam, { at: [0, 0.1, 0.19], rot: [0.6, 0, 0] });
      add(G.box(0.3, 0.01, 0.08), foam, { at: [0, 0.06, 0.255], rot: [0.45, 0, 0] });
      for (const e of [-1, 1]) add(G.box(0.1, 0.01, 0.08), foam, { at: [e * 0.27, 0.065, 0.245], rot: [0.6, 0, 0] });
      seaHorse(add, -0.2, 0.06, 0.22, -1);
      seaHorse(add, 0.2, 0.06, 0.22, 1);
    });
    // the basin, as wide as the cell
    const add = local(b, cx, PY, zN);
    const zB = d - 0.045;
    add(slab(basinPts(0.488, 0.14, zB, 0.2), 0.06, basinPts(0.452, 0.17, zB - 0.035, 0.17)), '#e2d7be', { to: '#f8f1df' });
    waterPoly(K, basinPts(0.452, 0.17, zB - 0.035, 0.17).map(([x, z]) => [cx + x, zN + z]), PY + 0.042);
  },

  // The Spanish Steps: the Barcaccia at the foot, the flights climbing between
  // two houses to the obelisk and the twin towers of Trinita dei Monti.
  'spanish-steps'(K, b, f, box, back) {
    const d = K.d;
    const cx = (box.x0 + box.x1) / 2;
    const zN = box.z0;
    const add = local(b, cx, PY, zN);
    const rng = mulberry(1725);
    const t0 = '#ddd0b6';
    const t1 = '#f4ebd8';
    const zBot = d - 0.4;
    const zTop = back ? -0.3 : 0.08;
    const top = back ? 0.36 : 0.2;
    const RISE = [1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1];
    const WIDE = [0.95, 0.93, 0.89, 0.83, 0.83, 0.66, 0.62, 0.62, 0.66, 0.9, 0.96, 1.04, 1.12, 1.2];
    const N = RISE.length;
    const run = (zBot - zTop) / N;
    let lvl = 0;
    for (let i = 0; i < N; i++) {
      lvl += RISE[i];
      const h = (top * lvl) / 12;
      const zc = zBot - run * (i + 0.5);
      // only the flights inside the far wall may be wider than the cell
      const w = zc + run / 2 > 0 ? Math.min(WIDE[i], 0.95) : WIDE[i];
      add(G.box(w, h + 0.03, run + 0.002, { base: true }), i % 2 ? '#d3c6aa' : '#fbf5e6', { at: [0, -0.03, zc] });
      for (const e of [-1, 1]) add(G.box(0.028, h + 0.06, run + 0.002, { base: true }), t0, { at: [e * (w / 2 - 0.014), -0.03, zc], to: t1 });
      if (i % 2 === 0) {
        // azaleas in tubs all the way up
        for (const e of [-1, 1]) {
          add(G.box(0.05, 0.035, 0.045, { base: true }), '#b9663f', { at: [e * (w / 2 - 0.075), h, zc] });
          add(G.ico(0.05, 0), i % 4 ? '#d9508f' : '#ee6aa8', { at: [e * (w / 2 - 0.075), h + 0.065, zc], to: '#f9b4d2', mat: 'flat' });
        }
      }
    }
    if (back) {
      const S = K.solid;
      // the terrace at the top, its balustrade and the obelisk
      add(G.box(1.56, top + 0.03, 0.34, { base: true }), t0, { at: [0, -0.03, -0.47], to: t1 });
      for (const e of [-1, 1]) add(G.box(0.2, 0.04, 0.022, { base: true }), '#f6efdd', { at: [e * 0.69, top, -0.31] });
      add(G.box(0.09, 0.08, 0.09, { base: true }), '#ece2cc', { at: [0, top, -0.4] });
      obelisk(add, 0, top + 0.08, -0.4, 0.46, 0.09, '#bd927c', '#e6c2aa');
      add(G.box(0.01, 0.06, 0.01, { base: true }), '#e2b84a', { at: [0, top + 0.6, -0.4] });
      add(G.box(0.04, 0.01, 0.01), '#e2b84a', { at: [0, top + 0.635, -0.4] });
      // Trinita dei Monti
      const sc = 1.25;
      const depth = Math.max(0.24, (d - 0.68) / sc);
      const c0 = '#e9ddc4';
      const c1 = '#fbf5e6';
      const dark = '#4a3a30';
      b.sub({ at: [cx, PY + top, zN - 0.64], scale: sc }, (p) => {
        const ad = (g, c, o) => p.add(g, c, o);
        const cy = 0.38;
        ad(G.box(0.84, cy + 0.3, depth, { base: true }), c0, { at: [0, -0.3, -depth / 2], to: c1 });
        ad(G.box(0.1, 0.17, 0.012), dark, { at: [0, 0.085, 0.004] });
        ad(G.box(0.14, 0.022, 0.02), c1, { at: [0, 0.18, 0.008] });
        ad(archPanelSolid(0.17, 0.12), dark, { at: [0, 0.22, 0.004] });
        for (const e of [-0.4, -0.17, 0.17, 0.4]) ad(G.box(0.03, cy, 0.014, { base: true }), c1, { at: [e, 0, 0.006] });
        ad(G.box(0.9, 0.03, depth + 0.04, { base: true }), c1, { at: [0, cy, -depth / 2 + 0.01] });
        ad(G.box(0.3, 0.04, 0.02, { base: true }), c1, { at: [0, cy + 0.03, 0] });
        for (const e of [-1, 1]) {
          const tx = e * 0.29;
          const tz = -0.12;
          ad(G.box(0.25, 0.28, 0.24, { base: true }), c0, { at: [tx, cy + 0.03, tz], to: c1 });
          ad(G.box(0.09, 0.15, 0.012), dark, { at: [tx, cy + 0.18, tz + 0.121] });
          ad(G.box(0.012, 0.15, 0.09), dark, { at: [tx + e * 0.126, cy + 0.18, tz] });
          ad(G.cyl(0.03, 0.03, 0.008, 10), '#fbf7ea', { at: [tx, cy + 0.07, tz + 0.123], rot: [Math.PI / 2, 0, 0] });
          ad(G.box(0.28, 0.025, 0.27, { base: true }), c1, { at: [tx, cy + 0.31, tz] });
          ad(G.cyl(0.075, 0.085, 0.05, 8, { base: true }), c0, { at: [tx, cy + 0.335, tz], to: c1 });
          ad(G.dome(0.09, 8, 4), '#6f8798', { at: [tx, cy + 0.385, tz], scale: [1, 1.1, 1], to: '#b6c6d0' });
          ad(G.sphere(0.016, 6, 4), '#e2b84a', { at: [tx, cy + 0.495, tz] });
          ad(G.box(0.008, 0.05, 0.008, { base: true }), '#e2b84a', { at: [tx, cy + 0.505, tz] });
          ad(G.box(0.03, 0.008, 0.008), '#e2b84a', { at: [tx, cy + 0.54, tz] });
        }
      });
      const zr0 = zN - 0.64 - depth * sc + 0.03;
      const zr1 = zN - 0.64 - 0.3;
      if (zr1 - zr0 > 0.1) roofOn(K, cx - 0.5, cx + 0.5, zr0, zr1, PY + top + 0.41 * sc, 0.07, rgb(F_ROOFS[0]), 0.5, rgb(c1));
      // the houses either side of the steps
      house(K, box.x0, cx - 0.8, zN - d + 0.02, zN - INSET, { rng, tint: '#dc9a82', eaves: 0.44, kind: 'hip', row: 1 });
      house(K, cx + 0.8, box.x1, zN - d + 0.02, zN - INSET, { rng, tint: '#e9bd7c', eaves: 0.4, kind: 'hip', row: 1 });
      S.flat(cx - 0.8, cx + 0.8, zN - d + 0.02, zN, FY + 0.002, rgb('#cdbf9f'));
    }
    // the Barcaccia: a stone boat awash in its basin
    const bz = d - 0.2;
    const w0 = '#e9e0cb';
    const w1 = '#f8f2e4';
    add(loft([[0.39, 0.165, 0], [0.39, 0.165, 0.03], [0.355, 0.14, 0.03], [0.355, 0.14, 0.008]], circle(20)), w0, { at: [0, 0, bz], to: w1 });
    waterDisc(K, cx, PY + 0.02, zN + bz, 0.355, 0.14, 18);
    add(loft([[0.03, 0.012, 0.0], [0.22, 0.06, 0.03], [0.24, 0.068, 0.055], [0.215, 0.052, 0.055], [0.2, 0.044, 0.04]], circle(16)), w0, { at: [0, 0.012, bz], to: w1 });
    waterDisc(K, cx, PY + 0.053, zN + bz, 0.2, 0.044, 12);
    for (const e of [-1, 1]) add(G.sphere(0.035, 6, 4), w1, { at: [e * 0.235, 0.07, bz], scale: [1.1, 0.8, 0.8] });
    add(G.cyl(0.011, 0.018, 0.06, 6, { base: true }), w1, { at: [0, 0.04, bz] });
    add(G.cyl(0.04, 0.014, 0.014, 8, { base: true }), w1, { at: [0, 0.1, bz] });
    add(G.cone(0.01, 0.05, 5, { base: true }), '#eaf8fa', { at: [0, 0.112, bz], mat: 'glow' });
  },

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

// ---------- the city ----------

export default {
  env: {
    skyTop: '#6c98d0',
    skyBottom: '#f7c8a0',
    sun: { color: '#ffd6a0', intensity: 3.3, dir: [-0.8, 0.6, 0.62] },
    hemi: { sky: '#cdd5f2', ground: '#b98f6e', intensity: 0.95 },
    fog: { color: '#f2c5a2', amount: 0.42 },
    exposure: 1.02,
    night: 0.2,
    wet: 0,
    rain: 0,
    ground: '#b9a88e',
  },

  backdrop(c, o) {
    const { sx, sy, w, unit: u } = o;
    const rng = mulberry(4107);
    // apricot and rose bands towards the horizon
    let g = c.createLinearGradient(0, sy(11), 0, sy(0));
    g.addColorStop(0, 'rgba(255,170,150,0)');
    g.addColorStop(0.45, 'rgba(255,160,140,0.28)');
    g.addColorStop(0.8, 'rgba(255,196,140,0.6)');
    g.addColorStop(1, 'rgba(255,224,170,0.85)');
    c.fillStyle = g;
    c.fillRect(0, sy(11), w, sy(0) - sy(11));
    // a soft glow where the sun has just gone behind the hills
    g = c.createRadialGradient(sx(2), sy(2.2), 0, sx(2), sy(2.2), u * 11);
    g.addColorStop(0, 'rgba(255,238,190,0.75)');
    g.addColorStop(0.4, 'rgba(255,200,140,0.3)');
    g.addColorStop(1, 'rgba(255,180,130,0)');
    c.fillStyle = g;
    c.fillRect(sx(-12), sy(14), u * 28, u * 14);

    // A blurred fill is filtered over its clip, which is the whole canvas unless
    // limited. Clip each one to its own box, widened well past the reach of the
    // blur, so the picture is unchanged and painting takes a fraction of the time.
    const within = (x0, y0, x1, y1, blur, draw) => {
      const m = 4 * blur + 4;
      const l = Math.floor(Math.min(x0, x1) - m);
      const t = Math.floor(Math.min(y0, y1) - m);
      c.save();
      c.beginPath();
      c.rect(l, t, Math.ceil(Math.max(x0, x1) + m) - l, Math.ceil(Math.max(y0, y1) + m) - t);
      c.clip();
      draw();
      c.restore();
    };
    const softEllipse = (blur, ex, ey, rx, ry) => within(ex - rx, ey - ry, ex + rx, ey + ry, blur, () => {
      c.beginPath();
      c.ellipse(ex, ey, rx, ry, 0, 0, TAU);
      c.fill();
    });

    // sunset clouds: mauve bodies, glowing apricot bellies
    const cloud = (x, y, len, thick) => {
      const n = Math.round(len * 2.2);
      const puffs = [];
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1);
        const env = Math.sin(k * Math.PI) ** 0.6;
        puffs.push([x + (k - 0.5) * len + (rng() - 0.5) * 0.4, y + (rng() - 0.5) * thick * 0.5, (0.35 + rng() * 0.65) * thick * (0.35 + env)]);
      }
      c.filter = 'blur(7px)';
      for (const [px, py, r] of puffs) {
        c.fillStyle = 'rgba(190,140,165,0.42)';
        softEllipse(7, sx(px), sy(py + r * 0.18), r * 2.3 * u, r * 0.8 * u);
      }
      c.filter = 'blur(5px)';
      for (const [px, py, r] of puffs) {
        c.fillStyle = 'rgba(255,214,170,0.5)';
        softEllipse(5, sx(px - 0.1), sy(py - r * 0.12), r * 2.0 * u, r * 0.5 * u);
      }
      c.filter = 'blur(3px)';
      for (const [px, py, r] of puffs) {
        c.fillStyle = 'rgba(255,240,205,0.4)';
        softEllipse(3, sx(px - 0.3), sy(py - r * 0.32), r * 1.4 * u, r * 0.2 * u);
      }
      c.filter = 'none';
    };
    cloud(1.5, 9.6, 9, 1.1);
    cloud(11.5, 7.6, 7.5, 0.9);
    cloud(-5, 6.4, 8, 0.8);
    cloud(6, 5.3, 6, 0.55);
    cloud(17, 10.5, 9, 1.1);
    cloud(20, 5.8, 7, 0.6);
    cloud(-13, 10, 10, 1.2);
    cloud(8, 12.6, 11, 1.2);
    cloud(-2, 13.8, 7, 0.8);
    cloud(28, 8, 10, 1.0);
    cloud(-24, 7, 10, 1.0);
    cloud(13.5, 4.3, 5, 0.4);
    cloud(-1, 4.4, 5, 0.4);

    // the seven hills, in three receding layers
    const hills = (bumps, base, fill, deco) => {
      const f = (x) => {
        let y = base;
        for (const [bx, bh, bw] of bumps) y += bh * Math.exp(-(((x - bx) / bw) ** 2));
        return y;
      };
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(0, sy(0));
      for (let x = -42; x <= 55; x += 0.25) c.lineTo(sx(x), sy(f(x)));
      c.lineTo(w, sy(0));
      c.fill();
      if (deco) deco(f);
    };
    c.filter = 'blur(2px)';
    hills([[-9, 1.5, 5], [1, 2.0, 5], [10, 1.2, 4], [18, 2.2, 6], [29, 1.4, 6], [-22, 2, 7], [40, 2, 8]], 2.6, '#d9a9a4');
    c.filter = 'blur(1px)';
    hills([[-5, 1.3, 3.5], [4.5, 1.0, 3], [12, 1.6, 4], [21, 1.0, 3.5], [-15, 1.2, 5], [31, 1.5, 6]], 2.3, '#c08f88', (f) => {
      // domes, towers and roofs along the ridge
      c.fillStyle = '#c08f88';
      for (let i = 0; i < 46; i++) {
        const x = -14 + rng() * 44;
        const y = f(x) - 0.05;
        const k = rng();
        // every shape below stays inside x - 0.6 .. x + 1 and y - 0.5 .. y + 1.3
        within(sx(x - 0.6), sy(y + 1.3), sx(x + 1), sy(y - 0.5), 1, () => {
          if (k < 0.2) {
            const r = 0.16 + rng() * 0.2;
            c.fillRect(sx(x - r), sy(y + r * 0.9), r * 2 * u, r * 0.9 * u);
            c.beginPath();
            c.ellipse(sx(x), sy(y + r * 0.9), r * 0.85 * u, r * 1.05 * u, 0, Math.PI, 0);
            c.fill();
            c.fillRect(sx(x) - 1.5, sy(y + r * 2.3), 3, r * 0.5 * u);
          } else if (k < 0.3) {
            c.fillRect(sx(x), sy(y + 0.75), 0.13 * u, 0.75 * u);
          } else {
            const bw = 0.3 + rng() * 0.5;
            c.fillRect(sx(x), sy(y + 0.2 + rng() * 0.25), bw * u, 0.5 * u);
          }
        });
      }
    });
    c.filter = 'none';
    hills([[-7.5, 0.9, 2.6], [1.5, 1.2, 3], [8.5, 0.8, 2.4], [15.5, 1.3, 3.2], [24, 1.0, 4], [-17, 1.2, 4], [34, 1.2, 5]], 1.9, '#9d7a70', (f) => {
      // umbrella pines and cypresses on the nearest hill
      for (let i = 0; i < 70; i++) {
        const x = -16 + rng() * 50;
        const y = f(x) - 0.04;
        c.fillStyle = c.strokeStyle = rng() > 0.5 ? '#86695f' : '#93756a';
        if (rng() < 0.62) {
          const s = 0.5 + rng() * 0.6;
          c.lineWidth = 2.5;
          c.beginPath();
          c.moveTo(sx(x), sy(y));
          c.lineTo(sx(x + 0.04 * s), sy(y + 0.5 * s));
          c.stroke();
          c.beginPath();
          c.ellipse(sx(x + 0.04 * s), sy(y + 0.55 * s), 0.36 * s * u, 0.13 * s * u, 0, 0, TAU);
          c.fill();
        } else {
          const s = 0.5 + rng() * 0.5;
          c.beginPath();
          c.ellipse(sx(x), sy(y + 0.32 * s), 0.07 * s * u, 0.38 * s * u, 0, 0, TAU);
          c.fill();
        }
      }
    });
    // evening haze pooling at the foot of the hills
    g = c.createLinearGradient(0, sy(3.6), 0, sy(0));
    g.addColorStop(0, 'rgba(255,205,165,0)');
    g.addColorStop(1, 'rgba(255,205,165,0.5)');
    c.fillStyle = g;
    c.fillRect(0, sy(3.6), w, sy(0) - sy(3.6));
  },

  // The landmark band. The Colosseum, the Forum with the Vittoriano behind it
  // and St Peter's stand within x 0.7 to 12.4, so an upright phone shows them;
  // Castel Sant'Angelo and the palazzi dress the wings for wide screens.
  build() {
    const b = new Bake();
    const rng = mulberry(707);
    const S = { b, walls: new TexBake(), roofs: new TexBake(), rng };
    const pick = (list) => list[Math.floor(rng() * list.length)];

    // ----- heroes -----
    const COL = [3.2, -3.2];
    const SP = [10.4, -1.57];
    const VIT = [7.05, -4.75];
    const CSA = [15.75, -2.95];
    colosseum(b, COL[0], COL[1]);
    stPeters(b, SP[0], SP[1]);
    vittoriano(b, VIT[0], VIT[1]);
    castelSantAngelo(b, CSA[0], CSA[1]);
    forum(b, rng);
    trajan(b, -0.55, -1.6);

    // ----- palazzi -----
    const row = (x0, x1, z, depth, floors, base) => {
      let x = x0;
      while (x < x1 - 0.4) {
        let w = 1.5 + rng() * 1.1;
        if (x1 - x - w < 1.2) w = x1 - x;
        palazzo(S, x + w / 2, z + (rng() - 0.5) * 0.16, w - 0.04, depth, floors(), pick(WALLS), { base: base() });
        x += w;
      }
    };
    // the back row, right across the horizon, parted by the Vittoriano
    row(-11.5, 5.25, -6.45, 1.3, () => (rng() < 0.55 ? 4 : 3), () => 0.1 + rng() * 0.25);
    row(8.85, 24.5, -6.45, 1.3, () => (rng() < 0.55 ? 4 : 3), () => 0.1 + rng() * 0.25);
    // the west quarter
    row(-10.6, 0.25, -4.3, 1.6, () => 4, () => 0.25 + rng() * 0.3);
    palazzo(S, -8.6, -2.05, 1.9, 1.5, 3, WALLS[0], { base: 0.15 });
    palazzo(S, -6.65, -2.05, 1.8, 1.4, 2, WALLS[2], { base: 0.15, flat: true });
    church(S, -4.5, -2.15, { tint: WALLS[6] });
    campanile(b, -3.25, -2.8);
    // the east quarter, beyond the castle
    row(17.6, 24.2, -4.3, 1.6, () => 4, () => 0.25 + rng() * 0.3);
    church(S, 18.95, -2.15, { tint: WALLS[3], r: 0.46, lead0: '#b0694a', lead1: '#dd9a70' });
    palazzo(S, 21.05, -2.05, 1.9, 1.5, 3, WALLS[2], { base: 0.15 });
    palazzo(S, 23.0, -2.05, 1.8, 1.5, 2, WALLS[4], { base: 0.15 });

    // ----- green: umbrella pines and cypresses -----
    const grass = (gx, gz, ra, rb) => b.add(loft([[ra, rb, 0.012], [ra - 0.06, rb - 0.06, 0.03], [0.001, 0.001, 0.03]], circle(20)), '#6f8f4a', { at: [gx, Y, gz], to: '#8faa5c' });
    grass(-1.75, -2.9, 0.8, 1.0);
    stonePine(b, -1.9, -2.6, 2.2, 0.72, rng);
    stonePine(b, -1.55, -3.4, 1.9, 0.62, rng);
    cypress(b, -2.3, -3.3, 1.4);
    grass(-0.6, -5.0, 0.7, 0.5);
    stonePine(b, -0.6, -5.0, 2.3, 0.72, rng);
    cypress(b, -1.05, -5.1, 1.5);
    // the Palatine side of the Forum
    grass(5.85, -4.1, 0.42, 0.45);
    cypress(b, 5.75, -4.2, 1.25);
    cypress(b, 6.05, -3.95, 1.0);
    grass(8.0, -4.2, 0.45, 0.4);
    cypress(b, 7.9, -4.25, 1.3);
    cypress(b, 8.15, -4.1, 1.05);
    cypress(b, 5.75, -1.5, 0.95);
    cypress(b, 7.85, -2.0, 1.0);
    // between St Peter's and the castle, and behind the castle
    grass(13.7, -2.6, 0.42, 0.85);
    stonePine(b, 13.7, -2.9, 2.2, 0.68, rng);
    cypress(b, 13.65, -2.0, 1.2);
    for (let i = 0; i < 6; i++) {
      const tx = 14.3 + i * 0.62;
      if (i % 3 === 1) stonePine(b, tx, -5.05, 1.9 + rng() * 0.3, 0.6, rng);
      else cypress(b, tx, -4.9 - rng() * 0.2, 1.3 + rng() * 0.4);
    }
    cypress(b, 17.45, -1.9, 1.15);
    cypress(b, 17.45, -2.5, 1.3);

    // ----- the far side of the street: lamps, parked Vespas, cafe tables, people -----
    for (const lx of [-9.6, -7.5, -5.4, -3.1, -1.1, 0.75, 5.75, 7.0, 13.75, 14.9, 16.6, 18.0, 20.0, 22.0, 23.8]) romanLamp(b, lx, -0.74);
    const VC = ['#9fd1bf', '#c63d32', '#efe6cf', '#8fb8d6', '#e3b93f'];
    const rank = (x, z, n, yaw) => {
      for (let i = 0; i < n; i++) vespa(b, x + i * 0.3, z + (rng() - 0.5) * 0.05, yaw + (rng() - 0.5) * 0.25, VC[(rng() * VC.length) | 0]);
    };
    rank(-4.4, -0.95, 3, 1.25);
    rank(-0.2, -0.95, 2, 1.3);
    rank(6.05, -0.95, 3, 1.3);
    rank(13.95, -0.95, 3, -1.9);
    rank(17.2, -0.95, 2, -1.9);
    rank(20.6, -0.95, 3, 1.3);
    cafe(b, -9.2, -1.05, 3, rng);
    cafe(b, -7.1, -1.02, 3, rng);
    cafe(b, 20.6, -1.25, 2, rng);
    cafe(b, 22.6, -1.05, 3, rng);
    for (const [bx, bz] of [[-2.2, -0.95], [0.25, -1.1], [18.4, -0.95]]) {
      b.add(G.box(0.6, 0.035, 0.17), '#6f5236', { at: [bx, Y + 0.19, bz] });
      b.add(G.box(0.6, 0.13, 0.025), '#6f5236', { at: [bx, Y + 0.3, bz - 0.085] });
      for (const e of [-1, 1]) b.add(G.box(0.03, 0.19, 0.17, { base: true }), '#27352f', { at: [bx + e * 0.26, Y, bz] });
    }
    // visitors: under the Colosseum, in the Forum, on St Peter's square, at the castle
    for (let i = 0; i < 14; i++) folk(b, 1.2 + rng() * 4.2, -0.95 - rng() * 0.25, rng, Y + 0.02);
    for (let i = 0; i < 12; i++) folk(b, 6.0 + rng() * 1.7, -1.25 - rng() * 2.4, rng, Y + 0.012);
    for (let i = 0; i < 9; i++) folk(b, VIT[0] - 0.55 + rng() * 1.1, VIT[1] + 0.62 + rng() * 0.35, rng);
    for (let i = 0; i < 20; i++) {
      const a = rng() * TAU;
      const r = Math.sqrt(rng());
      const fx = SP[0] + Math.cos(a) * r * 2.0;
      if (Math.abs(fx - SP[0]) < 0.14) continue;
      folk(b, fx, SP[1] + 0.42 + Math.sin(a) * r * 0.36, rng, Y + 0.016);
    }
    for (let i = 0; i < 7; i++) folk(b, CSA[0] - 0.14 + rng() * 0.28, CSA[1] + 1.4 + rng() * 0.8, rng, Y + 0.012);
    for (let i = 0; i < 16; i++) folk(b, rng() < 0.5 ? -9.5 + rng() * 9.5 : 13.6 + rng() * 10, -0.9 - rng() * 0.3, rng);

    const object = new THREE.Group();
    object.name = 'rome-band';
    object.add(b.build());

    // warm setts under everything, from the far wall back to the sky
    const setts = new THREE.Mesh(new THREE.PlaneGeometry(60, 7), new THREE.MeshStandardMaterial({ map: bandPavingTex(), roughness: 0.95 }));
    setts.rotation.x = -Math.PI / 2;
    setts.position.set(6.5, Y + 0.0015, -4);
    setts.receiveShadow = true;
    object.add(setts);

    const maps = facadeMaps();
    object.add(S.walls.build(new THREE.MeshStandardMaterial({
      map: maps.map, vertexColors: true, roughness: 0.92,
      emissiveMap: maps.emissiveMap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.85,
    })));
    object.add(S.roofs.build(new THREE.MeshStandardMaterial({ map: tileMap(), vertexColors: true, roughness: 0.85 })));

    // ----- life: two tricolori on the Vittoriano and the evening starlings -----
    const paintFlag = (c, w, h) => {
      c.fillStyle = '#0f9150';
      c.fillRect(0, 0, w / 3, h);
      c.fillStyle = '#f7f5ee';
      c.fillRect(w / 3, 0, w / 3, h);
      c.fillStyle = '#d2313c';
      c.fillRect((w * 2) / 3, 0, w / 3 + 1, h);
    };
    const flags = [];
    for (const e of [-1, 1]) {
      const fl = flag(paintFlag, { h: 1.7, w: 0.56 });
      fl.position.set(VIT[0] + e * 1.52, Y + 0.45, VIT[1] - 0.25);
      object.add(fl);
      flags.push(fl);
    }

    const birdPos = [];
    const brng = mulberry(55);
    for (let i = 0; i < 22; i++) {
      const al = brng() * TAU;
      const r = 1.3 + brng() * 1.3;
      const by = 3.5 + brng() * 1.5;
      const px = Math.cos(al) * r;
      const pz = Math.sin(al) * r;
      // heading along the orbit
      const hx = -Math.sin(al);
      const hz = Math.cos(al);
      const s = 0.05 + brng() * 0.025;
      const lift = 0.5 * s * (brng() - 0.2);
      birdPos.push(px, by, pz, px - hx * s + Math.cos(al) * s * 1.6, by + lift, pz - hz * s + Math.sin(al) * s * 1.6, px - hx * s * 0.5, by, pz - hz * s * 0.5);
      birdPos.push(px, by, pz, px - hx * s * 0.5, by, pz - hz * s * 0.5, px - hx * s - Math.cos(al) * s * 1.6, by + lift, pz - hz * s - Math.sin(al) * s * 1.6);
    }
    const birdGeo = new THREE.BufferGeometry();
    birdGeo.setAttribute('position', new THREE.Float32BufferAttribute(birdPos, 3));
    const birds = new THREE.Mesh(birdGeo, new THREE.MeshBasicMaterial({ color: '#4a3a40', side: THREE.DoubleSide }));
    birds.position.set(SP[0], Y, SP[1] - 1.5);
    object.add(birds);

    return {
      object,
      update(t) {
        flags[0].userData.update(t);
        flags[1].userData.update(t + 0.7);
        birds.rotation.y = -t * 0.22;
        birds.position.y = Y + Math.sin(t * 0.7) * 0.08;
      },
    };
  },

  // ground.js leaves Rome's blocks and fountain cells to this file
  plain: { palazzo: false, fountain: false },

  // The monument of each piazza, baked with the rest of the field art. Nothing
  // is returned, so that ground.js still lays the inlaid oval in the paving.
  feature(f, box, ctx) {
    const make = f.type === 'piazza' && PIAZZAS[f.id];
    if (!make) return undefined;
    const K = fieldState(ctx);
    const cells = ctx.game.cells;
    // the Trevi's palace and Trinita dei Monti are built into the far wall behind
    let back = f.r0 === 1;
    for (let c = f.c0; c <= f.c1 && back; c++) back = cells[0][c].k === 'block' && cells[0][c].style === 'palazzo';
    if (back && (f.id === 'trevi' || f.id === 'spanish-steps')) for (let c = f.c0; c <= f.c1; c++) K.taken.add(c);
    else back = false;
    make(K, ctx.bake, f, box, back);
    return undefined;
  },

  // The town itself: every block cell of the labyrinth becomes houses.
  field(ctx) {
    const K = fieldState(ctx);
    cityBlocks(K);
    const M = fieldMats();
    const object = new THREE.Group();
    object.name = 'rome-field';
    object.add(K.solid.build());
    object.add(K.walls.build(M.walls));
    object.add(K.roofs.build(M.roofs));
    const water = K.water.build(M.water);
    water.castShadow = false;
    object.add(water);
    const map = M.water.map;
    return {
      object,
      update(t) {
        map.offset.set(t * 0.035, t * 0.05);
      },
    };
  },
};
