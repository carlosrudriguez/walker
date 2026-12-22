/**
 * Builders for the playing field of Rome: Solid collects plain coloured shapes and
 * TexBake textured ones, both as raw triangles, because the whole town is built
 * again every time the window changes shape. Also a few turned and lofted shapes,
 * a small statue, and the levels the town stands on. Uses kit.js.
 */
import { THREE, G, MAT } from '../../kit.js';

export const TAU = Math.PI * 2;

// add() bound to a local origin
export function local(b, ox, oy, oz) {
  return (geo, color, o = {}) => {
    const at = o.at || [0, 0, 0];
    return b.add(geo, color, { ...o, at: [ox + at[0], oy + at[1], oz + at[2]] });
  };
}

export function circle(n, t0 = 0, t1 = TAU) {
  const out = [];
  for (let i = 0; i <= n; i++) out.push(t0 + ((t1 - t0) * i) / n);
  return out;
}

// Skin stretched over a stack of ellipses [[a, b, y], ...] sampled at `thetas`.
// Listing the rings bottom-to-top gives a surface that faces outwards,
// outside-to-inside at one height gives one that faces up.
export function loft(rings, thetas, smooth = false) {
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
export function turn(profile, seg = 24, smooth = true) {
  return loft(profile.map(([r, y]) => [r, r, y]), circle(seg), smooth);
}
// A geometry turned before it is baked (for parts that need more than a yaw).
export function rz(g, a) {
  g.rotateZ(a);
  return g;
}

export class TexBake {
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
// A solid arch-topped slab (used as a dark doorway).
export function archPanelSolid(w, h, seg = 6) {
  const pts = [[-w / 2, 0], [w / 2, 0], [w / 2, h - w / 2]];
  for (let i = 1; i < seg; i++) {
    const a = (i / seg) * Math.PI;
    pts.push([(Math.cos(a) * w) / 2, h - w / 2 + (Math.sin(a) * w) / 2]);
  }
  pts.push([-w / 2, h - w / 2]);
  return G.extrude(pts, 0.02);
}

export function figure(add, x, y, z, h, c = '#f6f1e4') {
  add(G.cyl(h * 0.09, h * 0.2, h * 0.74, 6, { base: true }), c, { at: [x, y, z] });
  add(G.sphere(h * 0.13, 6, 4), c, { at: [x, y + h * 0.85, z] });
}

export const FY = 0.03; // the ground under the blocks
export const PY = 0.06; // the paving of a piazza
export const INSET = 0.035; // a house stands this far back from a street or an alley
const _rgb = new Map();
export function rgb(hex) {
  let v = _rgb.get(hex);
  if (!v) {
    v = new THREE.Color(hex);
    _rgb.set(hex, v);
  }
  return v;
}
export const shadeC = (c, k) => ({ r: c.r * k, g: c.g * k, b: c.b * k });
const lerpC = (a, b, k) => ({ r: a.r + (b.r - a.r) * k, g: a.g + (b.g - a.g) * k, b: a.b + (b.b - a.b) * k });

const ICO = Array.from(new THREE.IcosahedronGeometry(1, 0).attributes.position.array);

// Plain coloured geometry, one draw call.
export class Solid {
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
