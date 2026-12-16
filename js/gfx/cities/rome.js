// Rome: a golden late afternoon sliding into a rose-and-apricot dusk.
// Heroes: the Colosseum (a true elliptical ring of arcades, broken down in its
// famous diagonal), St Peter's Basilica and the Pantheon. Around them: ochre
// palazzi under terracotta tiles, church domes, a brick campanile, Trajan's
// Column, umbrella pines, cypresses, Vespas and a fountain.

import { THREE, Bake, G, PROPS, canvasTex, flag, mulberry } from '../kit.js';
import { PAVE_H } from '../ground.js';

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

// ---------- the Pantheon ----------

function pantheon(b, cx, cz) {
  const add = local(b, cx, Y, cz);
  const br0 = '#b48a62';
  const br1 = '#e0c49c';
  const stone = '#eadcbf';
  const lead0 = '#8a8d8c';
  const lead1 = '#c3c4bb';
  const R = 0.86;
  add(G.cyl(R + 0.1, R + 0.1, 0.04, 28, { base: true }), '#d9ccb0', { at: [0, 0, 0] });
  add(G.cyl(R, R, 1.0, 28, { base: true }), br0, { at: [0, 0.04, 0], to: br1 });
  add(G.cyl(R + 0.02, R + 0.02, 0.04, 28, { base: true }), mix(br1, stone, 0.5), { at: [0, 0.42, 0] });
  add(G.cyl(R + 0.02, R + 0.02, 0.04, 28, { base: true }), mix(br1, stone, 0.5), { at: [0, 0.74, 0] });
  add(G.cyl(R + 0.045, R + 0.03, 0.06, 28, { base: true }), stone, { at: [0, 1.02, 0] });
  // blind relieving arches in the brickwork
  for (let i = 0; i < 12; i++) {
    const al = ((i + 0.5) / 12) * TAU;
    add(rx(G.torus(0.09, 0.012, 4, 8, Math.PI), 0), '#9b7350', { at: [Math.cos(al) * (R + 0.002), 0.84, Math.sin(al) * (R + 0.002)], rot: [0, Math.PI / 2 - al, 0] });
  }
  // stepped rings and the saucer dome with its oculus
  add(G.cyl(R - 0.02, R - 0.02, 0.09, 28, { base: true }), lead0, { at: [0, 1.08, 0], to: lead1 });
  add(G.cyl(R - 0.09, R - 0.09, 0.08, 28, { base: true }), lead0, { at: [0, 1.17, 0], to: lead1 });
  add(G.cyl(R - 0.16, R - 0.16, 0.07, 28, { base: true }), lead0, { at: [0, 1.25, 0], to: lead1 });
  const prof = [];
  for (let i = 0; i <= 8; i++) {
    const phi = (i / 8) * 1.36;
    prof.push([(R - 0.22) * Math.cos(phi), 1.32 + 0.3 * Math.sin(phi)]);
  }
  prof.push([prof[8][0] - 0.02, prof[8][1] - 0.04]);
  add(turn(prof, 28), lead0, { to: lead1 });
  add(G.cyl(0.13, 0.13, 0.01, 14, { base: true }), '#2a221d', { at: [0, 1.56, 0] });
  // the block between the rotunda and the porch
  add(G.box(1.5, 1.08, 0.5, { base: true }), br0, { at: [0, 0.04, 0.9], to: br1 });
  add(G.prism(1.56, 0.2, 0.52), lead0, { at: [0, 1.12, 0.9], to: lead1 });
  add(G.box(1.56, 0.04, 0.54), stone, { at: [0, 1.11, 0.9] });
  // the porch
  const zc = 1.5;
  add(G.box(1.72, 0.03, 0.9, { base: true }), '#d9ccb0', { at: [0, 0, zc + 0.03] });
  add(G.box(1.62, 0.07, 0.8, { base: true }), '#e3d6ba', { at: [0, 0, zc] });
  const gc = G.cyl(0.036, 0.042, 0.6, 8, { base: true });
  const cols = [];
  for (let i = 0; i < 8; i++) cols.push([-0.7 + i * 0.2, zc + 0.3]);
  for (const x of [-0.7, -0.3, 0.3, 0.7]) cols.push([x, zc + 0.05], [x, zc - 0.2]);
  for (const [x, z] of cols) {
    add(gc, '#9d968e', { at: [x, 0.09, z], to: '#cbc5ba' });
    add(G.box(0.1, 0.03, 0.1, { base: true }), stone, { at: [x, 0.07, z] });
    add(G.box(0.105, 0.045, 0.105, { base: true }), stone, { at: [x, 0.685, z] });
  }
  add(G.box(1.58, 0.13, 0.76, { base: true }), '#dccdaa', { at: [0, 0.73, zc], to: stone });
  add(G.box(1.2, 0.04, 0.012), '#9a8868', { at: [0, 0.8, zc + 0.383] });
  add(G.prism(1.68, 0.36, 0.72), lead0, { at: [0, 0.86, zc - 0.02], to: lead1 });
  add(G.prism(1.6, 0.33, 0.78), stone, { at: [0, 0.86, zc] });
  add(G.prism(1.3, 0.24, 0.02), '#cfbf9d', { at: [0, 0.885, zc + 0.385] });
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
        c.beginPath();
        c.ellipse(sx(px), sy(py + r * 0.18), r * 2.3 * u, r * 0.8 * u, 0, 0, TAU);
        c.fill();
      }
      c.filter = 'blur(5px)';
      for (const [px, py, r] of puffs) {
        c.fillStyle = 'rgba(255,214,170,0.5)';
        c.beginPath();
        c.ellipse(sx(px - 0.1), sy(py - r * 0.12), r * 2.0 * u, r * 0.5 * u, 0, 0, TAU);
        c.fill();
      }
      c.filter = 'blur(3px)';
      for (const [px, py, r] of puffs) {
        c.fillStyle = 'rgba(255,240,205,0.4)';
        c.beginPath();
        c.ellipse(sx(px - 0.3), sy(py - r * 0.32), r * 1.4 * u, r * 0.2 * u, 0, 0, TAU);
        c.fill();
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

  build(ctx) {
    const b = new Bake();
    const rng = mulberry(707);
    const S = { b, walls: new TexBake(), roofs: new TexBake(), rng };
    const pick = (list) => list[Math.floor(rng() * list.length)];

    // ----- heroes -----
    const COL = [2.8, -3.1];
    const SP = [10.75, -1.35];
    const PAN = [6.95, -3.55];
    colosseum(b, COL[0], COL[1]);
    stPeters(b, SP[0], SP[1]);
    pantheon(b, PAN[0], PAN[1]);
    trajan(b, -1.55, -1.5);

    // ----- palazzi -----
    // back row, right across the horizon
    let x = -10.5;
    while (x < 23) {
      const w = 1.5 + rng() * 1.1;
      const floors = rng() < 0.55 ? 4 : 3;
      palazzo(S, x + w / 2, -6.45 + (rng() - 0.5) * 0.2, w - 0.04, 1.3, floors, pick(WALLS), { base: 0.1 + rng() * 0.25 });
      x += w;
    }
    // left quarter
    x = -9.6;
    while (x < -1.2) {
      const w = 1.6 + rng() * 0.9;
      if (x + w > -0.7) break;
      palazzo(S, x + w / 2, -4.3, w - 0.05, 1.6, 4, pick(WALLS), { base: 0.25 + rng() * 0.3 });
      x += w;
    }
    palazzo(S, -8.6, -2.0, 1.9, 1.5, 3, WALLS[0], { base: 0.15 });
    palazzo(S, -6.65, -2.0, 1.8, 1.4, 2, WALLS[2], { base: 0.15, flat: true });
    church(S, -4.5, -2.1, { tint: WALLS[6] });
    campanile(b, -3.25, -2.75);
    // right quarter
    x = 13.9;
    while (x < 22.5) {
      const w = 1.6 + rng() * 0.9;
      palazzo(S, x + w / 2, -4.3, w - 0.05, 1.6, 4, pick(WALLS), { base: 0.25 + rng() * 0.3 });
      x += w;
    }
    palazzo(S, 15.2, -2.0, 1.9, 1.5, 3, WALLS[1], { base: 0.15 });
    church(S, 17.4, -2.1, { tint: WALLS[3], r: 0.46, lead0: '#b0694a', lead1: '#dd9a70' });
    palazzo(S, 19.5, -2.0, 1.9, 1.5, 3, WALLS[2], { base: 0.15 });
    palazzo(S, 21.5, -2.0, 1.8, 1.5, 2, WALLS[4], { base: 0.15 });

    // ----- green -----
    const grass = (gx, gz, ra, rb) => b.add(loft([[ra, rb, 0.012], [ra - 0.06, rb - 0.06, 0.03], [0.001, 0.001, 0.03]], circle(20)), '#6f8f4a', { at: [gx, Y, gz], to: '#8faa5c' });
    grass(-0.35, -4.7, 0.75, 1.0);
    stonePine(b, -0.45, -4.4, 2.3, 0.75, rng);
    stonePine(b, -0.2, -5.2, 2.0, 0.65, rng);
    cypress(b, -0.75, -5.1, 1.5);
    grass(5.95, -5.3, 0.7, 0.55);
    stonePine(b, 5.9, -5.3, 2.1, 0.7, rng);
    cypress(b, 6.35, -5.1, 1.3);
    grass(8.25, -4.9, 0.55, 0.6);
    stonePine(b, 8.2, -5.0, 2.0, 0.62, rng);
    cypress(b, 8.45, -4.5, 1.2);
    grass(13.75, -2.3, 0.45, 0.8);
    stonePine(b, 13.75, -2.5, 2.2, 0.7, rng);
    cypress(b, 13.7, -1.75, 1.2);
    grass(-2.3, -1.3, 0.4, 0.5);
    stonePine(b, -2.35, -1.25, 1.7, 0.55, rng);
    cypress(b, 5.75, -1.55, 1.05);
    cypress(b, 8.0, -2.3, 1.2);

    // ----- the little piazza in front of the Pantheon -----
    const FX = PAN[0];
    const FZ = -0.98;
    const addF = local(b, 0, Y, 0);
    addF(loft([[0.95, 0.5, 0.012], [0.001, 0.001, 0.012]], circle(28)), '#d8cbb0', { at: [FX, 0, FZ - 0.05] });
    fountainBowl(addF, FX, FZ, 1);

    // ----- lamps along the far side -----
    for (const lx of [-7.6, -5.3, -2.9, 5.95, 13.8, 16.3, 18.8, 21.2]) romanLamp(b, lx, -0.55);

    // ----- street dressing on the medians and pavements, outside the crossing -----
    const VC = ['#9fd1bf', '#c63d32', '#efe6cf', '#8fb8d6', '#e3b93f'];
    ctx.game.rows.forEach((r, i) => {
      const z = i + 0.5;
      if (r.kind === 'safe' && r.style === 'grass') {
        for (const px of [-2.4, -6.0, 15.6, 19.2]) stonePine(b, px, z, 0.88, 0.36, rng);
        for (const px of [-4.2, -7.8, 17.4, 21]) cypress(b, px, z, 0.95);
        for (let k = 0; k < 40; k++) {
          const fx = rng() < 0.5 ? -1.4 - rng() * 8 : 14.4 + rng() * 8;
          b.add(G.ico(0.03, 0), rng() < 0.5 ? '#f6e9c0' : '#e9836a', { at: [fx, Y + 0.03, z - 0.3 + rng() * 0.6], mat: 'flat' });
        }
      } else if (r.kind === 'safe') {
        for (const px of [-2.0, -6.4, 15.0, 19.4]) romanLamp(b, px, z);
        vespa(b, -3.2, z + 0.05, 1.2, VC[0]);
        vespa(b, -3.65, z + 0.05, 1.3, VC[1]);
        vespa(b, -4.1, z + 0.02, 1.15, VC[2]);
        vespa(b, 16.3, z, -1.9, VC[3]);
        vespa(b, 16.8, z + 0.04, -2.0, VC[1]);
        for (const px of [-5.2, -8, 17.8, 20.8]) {
          b.add(G.cyl(0.11, 0.085, 0.16, 8, { base: true }), '#b9683f', { at: [px, Y, z], to: '#d98a5c' });
          cypress(b, px, z, 0.8, Y + 0.14);
        }
      } else if (r.kind === 'start') {
        for (const px of [-2.6, -7.2, 15.6, 20.2]) romanLamp(b, px, z + 0.2);
        vespa(b, -3.6, z + 0.2, 1.75, VC[4]);
        vespa(b, -4.1, z + 0.2, 1.65, VC[0]);
        vespa(b, 16.6, z + 0.2, -1.4, VC[2]);
        vespa(b, 17.1, z + 0.2, -1.5, VC[1]);
        vespa(b, 17.6, z + 0.22, -1.45, VC[3]);
        PROPS.bench(b, -5.6, z + 0.3, { y: Y, color: '#6f5236' });
        PROPS.bench(b, 18.9, z + 0.3, { y: Y, color: '#6f5236' });
      }
    });

    const object = new THREE.Group();
    object.add(b.build());

    const maps = facadeMaps();
    object.add(S.walls.build(new THREE.MeshStandardMaterial({
      map: maps.map, vertexColors: true, roughness: 0.92,
      emissiveMap: maps.emissiveMap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.85,
    })));
    object.add(S.roofs.build(new THREE.MeshStandardMaterial({ map: tileMap(), vertexColors: true, roughness: 0.85 })));

    // ----- life: water, a flag and the evening starlings -----
    const waterTex = canvasTex(128, 128, (c, w, h) => {
      c.fillStyle = '#5fa3bd';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) {
        c.strokeStyle = `rgba(235,250,255,${0.55 - i * 0.045})`;
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(w / 2 + Math.sin(i * 2.1) * 5, h / 2 + Math.cos(i * 1.7) * 5, 6 + i * 6.5, 5 + i * 6.2, i, 0, TAU);
        c.stroke();
      }
    });
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.255, 24), new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.2, metalness: 0.1 }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(FX, Y + 0.085, FZ);
    water.receiveShadow = true;
    object.add(water);

    const tricolore = flag((c, w, h) => {
      c.fillStyle = '#0f9150';
      c.fillRect(0, 0, w / 3, h);
      c.fillStyle = '#f7f5ee';
      c.fillRect(w / 3, 0, w / 3, h);
      c.fillStyle = '#d2313c';
      c.fillRect((w * 2) / 3, 0, w / 3 + 1, h);
    }, { h: 1.75, w: 0.6 });
    tricolore.position.set(5.6, Y, -0.8);
    object.add(tricolore);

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
        tricolore.userData.update(t);
        water.rotation.z = t * 0.5;
        birds.rotation.y = -t * 0.22;
        birds.position.y = Y + Math.sin(t * 0.7) * 0.08;
      },
    };
  },
};
