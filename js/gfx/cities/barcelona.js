// Barcelona: brilliant Mediterranean midday. The Sagrada Familia in the middle,
// the W Hotel on its breakwater by the beach on the left, Torre Glories on the
// right, Eixample blocks with courtyards behind, Collserola on the horizon.

import { THREE, Bake, G, PROPS, canvasTex, mulberry } from '../kit.js';
import { mergeGeometries } from '../../../vendor/BufferGeometryUtils.js';
import { PAVE_H } from '../ground.js';

const TAU = Math.PI * 2;
const Y0 = PAVE_H;
const SHORE_X = 3.3; // the quay: sea to the left of it, city to the right
const PROM_Z = -0.82; // sea wall between the promenade and the beach

const shoreZ = (x) => -2.0 + 0.13 * Math.sin(x * 0.8 + 0.4) + 0.05 * Math.sin(x * 2.3 + 1);

// ---------- small helpers ----------

function shade(hex, k) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  return `#${c.getHexString()}`;
}

function mixc(a, b, k) {
  return `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
}

// Euler angles that turn +y into `dir`, keeping the local x axis horizontal.
function aim(dir) {
  const y = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
  const x = Math.abs(y.y) > 0.995 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(y).normalize();
  const z = new THREE.Vector3().crossVectors(x, y).normalize();
  x.crossVectors(y, z).normalize();
  const e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  return [e.x, e.y, e.z];
}

// A thin bar between two points.
function strut(b, p, q, r, color, mat = 'matte', round = false) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  b.add(round ? G.cyl(r, r, len, 5) : G.box(r * 2, len, r * 2), color, {
    at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2],
    rot: aim(d),
    mat,
  });
}

// Like the kit's baker, but for geometry that carries UVs and shares one textured material.
class TexBake {
  constructor() {
    this.list = [];
  }

  add(geo, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
    }
    const at = o.at || [0, 0, 0];
    const rot = o.rot || [0, 0, 0];
    const sc = o.scale === undefined ? [1, 1, 1] : typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : o.scale;
    g.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(at[0], at[1], at[2]),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])),
      new THREE.Vector3(sc[0], sc[1], sc[2]),
    ));
    const pos = g.attributes.position;
    const n = pos.count;
    const colors = new Float32Array(n * 3);
    const c1 = new THREE.Color(o.color || '#ffffff');
    const c2 = o.to ? new THREE.Color(o.to) : c1;
    g.computeBoundingBox();
    const y0 = g.boundingBox.min.y;
    const span = Math.max(1e-6, g.boundingBox.max.y - y0);
    for (let i = 0; i < n; i++) {
      const k = (pos.getY(i) - y0) / span;
      colors[i * 3] = c1.r + (c2.r - c1.r) * k;
      colors[i * 3 + 1] = c1.g + (c2.g - c1.g) * k;
      colors[i * 3 + 2] = c1.b + (c2.b - c1.b) * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.list.push(g);
    return this;
  }

  build(material, o = {}) {
    const mesh = new THREE.Mesh(mergeGeometries(this.list, false), material);
    for (const g of this.list) g.dispose();
    this.list = [];
    mesh.castShadow = o.castShadow !== false;
    mesh.receiveShadow = true;
    return mesh;
  }
}

// World-space box mapping: u runs along the wall, v up.
function boxUV(geo, su, sv) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position;
  const nr = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(nr.getX(i));
    const ny = Math.abs(nr.getY(i));
    const nz = Math.abs(nr.getZ(i));
    let u;
    let v;
    if (ny > nx && ny > nz) {
      u = p.getX(i);
      v = p.getZ(i);
    } else if (nz >= nx) {
      u = p.getX(i);
      v = p.getY(i);
    } else {
      u = p.getZ(i);
      v = p.getY(i);
    }
    uv[i * 2] = u * su;
    uv[i * 2 + 1] = v * sv;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

function triGeo(positions, uvs) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  if (uvs) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  g.computeVertexNormals();
  return g;
}

// Polygons are [[x, z], ...] on the ground. `wind` puts them in the order the
// builders below expect (walls face outwards, caps face up).
function wind(pts, kinds) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  if (area < 0) return { pts, kinds };
  const n = pts.length;
  return { pts: pts.slice().reverse(), kinds: kinds ? kinds.map((_, i) => kinds[(2 * n - 2 - i) % n]) : kinds };
}

function offsetPoly(pts, d) {
  const n = pts.length;
  const lines = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const l = Math.hypot(dx, dz) || 1;
    lines.push({ p: [a[0] - (dz / l) * d, a[1] + (dx / l) * d], d: [dx, dz] });
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const l1 = lines[(i + n - 1) % n];
    const l2 = lines[i];
    const cr = l1.d[0] * l2.d[1] - l1.d[1] * l2.d[0];
    if (Math.abs(cr) < 1e-6) {
      out.push(l2.p);
      continue;
    }
    const t = ((l2.p[0] - l1.p[0]) * l2.d[1] - (l2.p[1] - l1.p[1]) * l2.d[0]) / cr;
    out.push([l1.p[0] + l1.d[0] * t, l1.p[1] + l1.d[1] * t]);
  }
  return out;
}

// A solid prism over a convex polygon (already wound).
function prismGeo(pts, y0, y1) {
  const pos = [];
  const n = pts.length;
  let cx = 0;
  let cz = 0;
  for (const p of pts) {
    cx += p[0] / n;
    cz += p[1] / n;
  }
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]);
    pos.push(cx, y1, cz, a[0], y1, a[1], b[0], y1, b[1]);
  }
  return triGeo(pos);
}

// Textured walls around a polygon. edges: [{ u0, u1, v0, v1 }] per side.
function wallGeo(pts, y0, y1, edges) {
  const pos = [];
  const uv = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const e = edges[i];
    pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]);
    uv.push(e.u0, e.v0, e.u1, e.v0, e.u1, e.v1, e.u0, e.v0, e.u1, e.v1, e.u0, e.v1);
  }
  return triGeo(pos, uv);
}

// A flat ribbon between two curves zA(x) (nearer the camera) and zB(x).
function ribbonGeo(zA, zB, x0, x1, step, y) {
  const pos = [];
  for (let x = x0; x < x1 - 1e-6; x += step) {
    const xn = Math.min(x1, x + step);
    pos.push(x, y, zA(x), xn, y, zA(xn), x, y, zB(x), xn, y, zA(xn), xn, y, zB(xn), x, y, zB(x));
  }
  return triGeo(pos);
}

// A flat slab from a ground outline [[x, z], ...] with optional holes.
function slabGeo(pts, h, holes) {
  const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  if (holes) for (const hole of holes) shape.holes.push(new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, -z))));
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
}

// Outline of a pointed (gothic) arch, base centred on x = 0.
function archPts(w, h, n = 5) {
  const s = Math.max(h * 0.35, h - w * 0.95);
  const pts = [[-w / 2, 0], [w / 2, 0]];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = (1 - t) * (1 - t) * (w / 2) + 2 * t * (1 - t) * (w / 2);
    const y = (1 - t) * (1 - t) * s + 2 * t * (1 - t) * (s + (h - s) * 0.55) + t * t * h;
    pts.push([x, y]);
  }
  for (let i = n - 1; i >= 0; i--) pts.push([-pts[2 + i][0], pts[2 + i][1]]);
  return pts;
}

// ---------- textures ----------

// Eixample facade atlas: 4 bays wide; bands from the bottom: shop floor, five
// balcony floors, cornice, blank party wall. Drawn pale so vertex colours tint it.
function eixampleTex() {
  const tex = canvasTex(256, 512, (c, W, H) => {
    const rng = mulberry(71);
    c.fillStyle = '#fbf8f0';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 700; i++) {
      c.fillStyle = `rgba(130,95,55,${rng() * 0.05})`;
      c.fillRect(rng() * W, rng() * H, 3 + rng() * 12, 2 + rng() * 5);
    }
    const shut = ['#5c8c70', '#7b6a58', '#4c7c8c', '#8c4d3c', '#5c8c70'];
    const awn = ['#c9452f', '#2f7a5c', '#e2a93a', '#3f6fa8'];
    for (let f = 0; f < 6; f++) {
      const y0 = H - (f + 1) * 64;
      for (let k = 0; k < 4; k++) {
        const x0 = k * 64;
        if (f === 0) {
          c.fillStyle = 'rgba(150,112,70,0.30)';
          c.fillRect(x0, y0, 64, 64);
          c.fillStyle = 'rgba(90,60,30,0.2)';
          for (let j = 1; j < 4; j++) c.fillRect(x0, y0 + j * 16, 64, 1.5);
          const door = k === 2;
          c.fillStyle = door ? '#4a3324' : '#2c3a48';
          c.beginPath();
          c.moveTo(x0 + 11, y0 + 64);
          c.lineTo(x0 + 11, y0 + 28);
          c.quadraticCurveTo(x0 + 32, y0 + 6, x0 + 53, y0 + 28);
          c.lineTo(x0 + 53, y0 + 64);
          c.fill();
          if (door) {
            c.fillStyle = 'rgba(0,0,0,0.3)';
            c.fillRect(x0 + 31, y0 + 20, 2, 44);
          } else {
            c.fillStyle = 'rgba(200,225,238,0.4)';
            c.fillRect(x0 + 15, y0 + 34, 34, 12);
            c.fillStyle = awn[k];
            c.fillRect(x0 + 7, y0 + 22, 50, 10);
            c.fillStyle = 'rgba(255,255,255,0.75)';
            for (let s = 0; s < 5; s++) c.fillRect(x0 + 12 + s * 10, y0 + 22, 5, 10);
          }
          continue;
        }
        const ww = 24;
        const wh = 42;
        const wx = x0 + 20;
        const wy = y0 + 9;
        c.fillStyle = 'rgba(255,255,255,0.95)';
        c.fillRect(wx - 4, wy - 4, ww + 8, wh + 5);
        c.fillStyle = 'rgba(120,88,55,0.4)';
        c.fillRect(wx - 6, wy - 7, ww + 12, 3);
        c.fillStyle = '#3a4a5c';
        c.fillRect(wx, wy, ww, wh);
        c.fillStyle = 'rgba(185,218,238,0.32)';
        c.fillRect(wx, wy, ww, 13);
        c.fillStyle = 'rgba(255,255,255,0.85)';
        c.fillRect(wx + ww / 2 - 1, wy, 2, wh);
        const sc = shut[Math.floor(rng() * shut.length)];
        const closed = rng() < 0.22;
        c.fillStyle = sc;
        if (closed) c.fillRect(wx, wy, ww, wh);
        else {
          c.fillRect(wx - 9, wy, 8, wh);
          c.fillRect(wx + ww + 1, wy, 8, wh);
        }
        c.fillStyle = 'rgba(0,0,0,0.2)';
        for (let y = wy + 3; y < wy + wh; y += 5) {
          if (closed) c.fillRect(wx, y, ww, 1.5);
          else {
            c.fillRect(wx - 9, y, 8, 1.5);
            c.fillRect(wx + ww + 1, y, 8, 1.5);
          }
        }
        // balcony: slab, iron railing, shadow under
        const bx = f === 1 ? x0 : wx - 13;
        const bw = f === 1 ? 64 : ww + 26;
        c.fillStyle = 'rgba(96,70,52,0.24)';
        c.fillRect(bx, wy + wh + 5, bw, 6);
        c.fillStyle = f === 1 ? 'rgba(235,225,205,1)' : 'rgba(70,52,42,0.85)';
        c.fillRect(bx, wy + wh + 1, bw, 4);
        c.fillStyle = 'rgba(32,28,28,0.85)';
        c.fillRect(bx, wy + wh - 13, bw, 1.6);
        for (let x = bx; x < bx + bw; x += 4) c.fillRect(x, wy + wh - 13, 1.2, 14);
      }
      c.fillStyle = 'rgba(130,100,65,0.28)';
      c.fillRect(0, y0 + 62, W, 2);
    }
    // cornice band
    const cy = H - 7 * 64;
    c.fillStyle = '#fffdf6';
    c.fillRect(0, cy, W, 64);
    c.fillStyle = 'rgba(120,90,55,0.35)';
    c.fillRect(0, cy + 50, W, 14);
    c.fillRect(0, cy + 20, W, 4);
    c.fillStyle = 'rgba(120,90,55,0.5)';
    for (let x = 4; x < W; x += 16) c.fillRect(x, cy + 30, 8, 16);
    // blank party wall
    c.fillStyle = '#f1e9da';
    c.fillRect(0, 0, W, 64);
    for (let i = 0; i < 40; i++) {
      c.fillStyle = `rgba(120,90,60,${0.03 + rng() * 0.06})`;
      c.fillRect(rng() * W, rng() * 64, 2 + rng() * 3, 10 + rng() * 40);
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

// The skin of the Sagrada Familia towers: ribs and stacked louvre openings.
function spireTex() {
  const tex = canvasTex(128, 512, (c, W, H) => {
    const rng = mulberry(5);
    c.fillStyle = '#f6efe0';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 500; i++) {
      c.fillStyle = `rgba(120,85,40,${rng() * 0.07})`;
      c.fillRect(rng() * W, rng() * H, 4 + rng() * 14, 2 + rng() * 5);
    }
    // ribs at the tile edges
    c.fillStyle = 'rgba(110,78,40,0.42)';
    c.fillRect(0, 0, 7, H);
    c.fillRect(W - 7, 0, 7, H);
    c.fillStyle = 'rgba(255,255,255,0.5)';
    c.fillRect(7, 0, 5, H);
    // openings, in groups
    const top = H * 0.1;
    const bottom = H * 0.9;
    let n = 0;
    for (let y = bottom - 14; y > top; y -= 15) {
      n++;
      if (n % 6 === 0) {
        c.fillStyle = 'rgba(120,85,45,0.3)';
        c.fillRect(0, y + 4, W, 3);
        continue;
      }
      const k = (bottom - y) / (bottom - top);
      const w = 62 - k * 10;
      c.fillStyle = '#4b3520';
      c.beginPath();
      c.roundRect(W / 2 - w / 2 + 3, y, w, 9, 3);
      c.fill();
      c.fillStyle = 'rgba(255,240,205,0.75)';
      c.fillRect(W / 2 - w / 2 + 3, y + 9, w, 2.5);
    }
    // mosaic lettering bands near the top and a plain base course
    const tiles = ['#d8452f', '#e9b730', '#3f8f5c', '#3f74b8'];
    for (let x = 12; x < W - 8; x += 9) {
      c.fillStyle = tiles[Math.floor(rng() * 4)];
      c.fillRect(x, H * 0.045, 6, 7);
    }
    c.fillStyle = 'rgba(110,78,40,0.35)';
    c.fillRect(0, H * 0.925, W, 4);
    c.fillRect(0, H * 0.985, W, 8);
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  return tex;
}

// Torre Glories: coloured panels behind glass louvres, red at the foot, blue at the top.
function gloriesTex() {
  const stops = [[0, '#c62f2a'], [0.2, '#d8483a'], [0.4, '#c0407a'], [0.58, '#7a4bb8'], [0.74, '#3a62cc'], [0.9, '#3f95e0'], [1, '#a9dcf5']];
  const at = (k) => {
    const t = Math.min(1, Math.max(0, k));
    for (let i = 1; i < stops.length; i++) {
      if (t <= stops[i][0]) {
        const a = stops[i - 1];
        const b = stops[i];
        return new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), (t - a[0]) / (b[0] - a[0]));
      }
    }
    return new THREE.Color(stops[stops.length - 1][1]);
  };
  const tex = canvasTex(256, 512, (c, W, H) => {
    const rng = mulberry(22);
    const cols = 32;
    const rows = 64;
    const cw = W / cols;
    const ch = H / rows;
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        const v = 1 - r / (rows - 1);
        const col = at(v + (rng() - 0.5) * 0.26);
        const roll = rng();
        if (roll < 0.1) col.set('#1d2c52');
        else if (roll < 0.16) col.lerp(new THREE.Color('#e9f6ff'), 0.6);
        else col.multiplyScalar(0.82 + rng() * 0.36);
        c.fillStyle = `#${col.getHexString()}`;
        c.fillRect(k * cw, r * ch, cw + 0.5, ch + 0.5);
      }
    }
    c.fillStyle = 'rgba(255,255,255,0.2)';
    for (let r = 0; r < rows; r++) c.fillRect(0, r * ch, W, 1.6);
    c.fillStyle = 'rgba(10,20,50,0.14)';
    for (let k = 0; k < cols; k++) c.fillRect(k * cw, 0, 1.2, H);
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

// W Hotel curtain wall: one tile is 4 bays by 4 floors.
function sailTex() {
  return canvasTex(128, 128, (c, W, H) => {
    const rng = mulberry(31);
    const tones = ['#9fcdea', '#8cc0e2', '#b3d9f0', '#7fb5dc', '#a8d2ec'];
    for (let r = 0; r < 4; r++) {
      for (let k = 0; k < 4; k++) {
        c.fillStyle = tones[Math.floor(rng() * tones.length)];
        c.fillRect(k * 32, r * 32, 32, 32);
        c.fillStyle = 'rgba(20,70,120,0.2)';
        c.fillRect(k * 32, r * 32 + 20, 32, 12);
        c.fillStyle = 'rgba(255,255,255,0.22)';
        c.fillRect(k * 32, r * 32 + 5, 32, 6);
      }
      c.fillStyle = 'rgba(245,252,255,0.85)';
      c.fillRect(0, r * 32, W, 3.5);
    }
    c.fillStyle = 'rgba(255,255,255,0.3)';
    for (let k = 0; k < 4; k++) c.fillRect(k * 32, 0, 1.5, H);
  }, { repeat: [1, 1] });
}

function seaTex() {
  return canvasTex(256, 256, (c, W, H) => {
    const rng = mulberry(88);
    c.fillStyle = '#e2f0f8';
    c.fillRect(0, 0, W, H);
    const arc = (x, y, len, style, lw) => {
      c.strokeStyle = style;
      c.lineWidth = lw;
      c.lineCap = 'round';
      for (const ox of [-W, 0, W]) {
        for (const oy of [-H, 0, H]) {
          c.beginPath();
          c.moveTo(x + ox - len / 2, y + oy);
          c.quadraticCurveTo(x + ox, y + oy - len * 0.16, x + ox + len / 2, y + oy);
          c.stroke();
        }
      }
    };
    for (let i = 0; i < 150; i++) arc(rng() * W, rng() * H, 14 + rng() * 30, `rgba(10,60,120,${0.1 + rng() * 0.16})`, 2 + rng() * 2);
    for (let i = 0; i < 90; i++) arc(rng() * W, rng() * H, 6 + rng() * 16, `rgba(255,255,255,${0.5 + rng() * 0.5})`, 1 + rng() * 1.6);
  }, { repeat: [1, 1] });
}

// ---------- plants and street furniture ----------

function palm(b, x, z, s = 1, seed = 1) {
  const r = mulberry(seed * 131 + 7);
  const la = r() * TAU;
  const lean = (0.05 + r() * 0.12) * s;
  const h = 1.02 * s * (0.9 + r() * 0.18);
  const tx = x + Math.cos(la) * lean;
  const tz = z + Math.sin(la) * lean;
  b.add(G.tube([[x, Y0, z], [x + (tx - x) * 0.25, Y0 + h * 0.5, z + (tz - z) * 0.25], [tx, Y0 + h, tz]], 0.034 * s, 5, 6), '#8a6d4e', { to: '#bfa27a' });
  b.add(G.cyl(0.05 * s, 0.065 * s, 0.08 * s, 6, { base: true }), '#7d6245', { at: [x, Y0, z] });
  b.add(G.ico(0.07 * s, 0), '#8a6a40', { at: [tx, Y0 + h, tz], mat: 'flat' });
  const leaf = '#2f7d3f';
  const leaf2 = '#86c25a';
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r() * 0.3;
    const up = i % 2 ? 0.95 : 0.5;
    const e1 = up + r() * 0.2;
    const e2 = (i % 2 ? -0.15 : -0.6) - r() * 0.3;
    const l1 = 0.25 * s;
    const l2 = (i % 2 ? 0.3 : 0.38) * s;
    const d1 = [Math.cos(a) * Math.cos(e1), Math.sin(e1), Math.sin(a) * Math.cos(e1)];
    const d2 = [Math.cos(a) * Math.cos(e2), Math.sin(e2), Math.sin(a) * Math.cos(e2)];
    const c0 = [tx, Y0 + h + 0.02 * s, tz];
    const j = [c0[0] + d1[0] * l1, c0[1] + d1[1] * l1, c0[2] + d1[2] * l1];
    b.add(G.cyl(0.07 * s, 0.02 * s, l1, 4), leaf, {
      at: [(c0[0] + j[0]) / 2, (c0[1] + j[1]) / 2, (c0[2] + j[2]) / 2], rot: aim(d1), scale: [1, 1, 0.3], mat: 'flat', to: mixc(leaf, leaf2, 0.5),
    });
    b.add(G.cone(0.07 * s, l2, 4), mixc(leaf, leaf2, 0.45), {
      at: [j[0] + d2[0] * l2 / 2, j[1] + d2[1] * l2 / 2, j[2] + d2[2] * l2 / 2], rot: aim(d2), scale: [1, 1, 0.3], mat: 'flat', to: i % 2 ? leaf2 : leaf,
    });
  }
}

function orangeTree(b, x, z, s = 1, seed = 1, planter = false) {
  const r = mulberry(seed * 53 + 11);
  let y = Y0;
  if (planter) {
    b.add(G.rbox(0.34 * s, 0.16 * s, 0.34 * s, 0.03, { base: true }), '#c9744c', { at: [x, y, z], to: '#de8f62' });
    b.add(G.box(0.27 * s, 0.02, 0.27 * s, { base: true }), '#5a4332', { at: [x, y + 0.15 * s, z] });
    y += 0.15 * s;
  }
  const h = 0.4 * s;
  b.add(G.cyl(0.028 * s, 0.04 * s, h, 6, { base: true }), '#6b4a32', { at: [x, y, z] });
  const cy = y + h + 0.22 * s;
  b.add(G.ico(0.31 * s, 1), '#2c6e36', { at: [x, cy, z], scale: [1, 0.9, 1], to: '#5fa64c', mat: 'flat' });
  b.add(G.ico(0.2 * s, 1), '#2f7438', { at: [x + 0.17 * s, cy - 0.08 * s, z + 0.1 * s], to: '#63aa4e', mat: 'flat' });
  for (let i = 0; i < 9; i++) {
    const a = r() * TAU;
    const e = -0.3 + r() * 1.3;
    const rr = 0.3 * s;
    b.add(G.ico(0.04 * s, 0), i % 3 ? '#f39a1e' : '#f7b23a', {
      at: [x + Math.cos(a) * Math.cos(e) * rr, cy + Math.sin(e) * rr * 0.9, z + Math.sin(a) * Math.cos(e) * rr], mat: 'flat',
    });
  }
}

function plane(b, x, z, s = 1, seed = 1) {
  const r = mulberry(seed * 17 + 3);
  PROPS.tree(b, x, z, { y: Y0, scale: s * (0.85 + r() * 0.3), leaf: r() > 0.5 ? '#3c8244' : '#4a8f45', leaf2: '#8cc264' });
}

const TILES = ['#2f6fc4', '#39a9c9', '#f4f1e8', '#f2c230', '#e8762c', '#4c9a5a', '#f4f1e8', '#2f6fc4'];

// Passeig de Gracia style lamp: a white trencadis bench with a wrought-iron crook above.
function modernistaLamp(b, x, z, rot = 0, seed = 1) {
  const r = mulberry(seed * 29 + 5);
  const cs = Math.cos(rot);
  const sn = Math.sin(rot);
  const P = (dx, dy, dz = 0) => [x + dx * cs + dz * sn, Y0 + dy, z - dx * sn + dz * cs];
  const iron = '#2a3038';
  b.add(G.rbox(0.56, 0.13, 0.22, 0.06, { base: true }), '#f3eee4', { at: P(0, 0, 0), rot: [0, rot, 0], to: '#ffffff' });
  b.add(G.rbox(0.2, 0.3, 0.2, 0.07, { base: true }), '#f3eee4', { at: P(0, 0, 0), rot: [0, rot, 0], to: '#ffffff' });
  for (let i = 0; i < 12; i++) {
    b.add(G.box(0.035, 0.012, 0.035), TILES[Math.floor(r() * TILES.length)], { at: P(-0.24 + r() * 0.48, 0.131, -0.08 + r() * 0.16), rot: [0, rot + r(), 0], mat: 'paint' });
  }
  b.add(G.tube([P(0, 0.28), P(0, 0.7), P(0.01, 0.98), P(0.07, 1.17), P(0.2, 1.25), P(0.32, 1.19), P(0.35, 1.07)], 0.017, 20, 6), iron, { mat: 'metal' });
  b.add(G.tube([P(0, 0.62), P(-0.1, 0.72), P(-0.14, 0.86), P(-0.06, 0.93), P(0, 0.86)], 0.011, 12, 5), iron, { mat: 'metal' });
  b.add(G.tube([P(0, 0.62), P(0.1, 0.72), P(0.14, 0.86), P(0.06, 0.93), P(0, 0.86)], 0.011, 12, 5), iron, { mat: 'metal' });
  b.add(G.sphere(0.03, 8, 6), iron, { at: P(0, 0.34), mat: 'metal' });
  b.add(G.cone(0.06, 0.05, 8), iron, { at: P(0.35, 1.05), mat: 'metal' });
  b.add(G.cyl(0.04, 0.028, 0.09, 8), '#fff3c9', { at: P(0.35, 0.98), mat: 'glow' });
  b.add(G.sphere(0.014, 6, 4), iron, { at: P(0.35, 0.925), mat: 'metal' });
}

// A round trencadis-tiled fountain.
function fountain(b, x, z, R = 0.42, seed = 1) {
  const r = mulberry(seed * 41 + 9);
  b.add(G.cyl(R + 0.05, R + 0.08, 0.05, 20, { base: true }), '#d9cdb6', { at: [x, Y0, z] });
  b.add(G.cyl(R, R + 0.02, 0.16, 20, { base: true }), '#efe7d6', { at: [x, Y0 + 0.04, z] });
  b.add(G.cyl(R - 0.05, R - 0.05, 0.02, 20, { base: true }), '#38a8cf', { at: [x, Y0 + 0.19, z], mat: 'paint' });
  const n = Math.round(R * 56);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const cs = Math.cos(a);
    const sn = Math.sin(a);
    b.add(G.box(0.07, 0.014, 0.05), TILES[Math.floor(r() * TILES.length)], { at: [x + cs * (R - 0.02), Y0 + 0.203, z + sn * (R - 0.02)], rot: [0, -a + Math.PI / 2, 0], mat: 'paint' });
    for (let k = 0; k < 2; k++) {
      b.add(G.box(0.07, 0.055, 0.012), TILES[Math.floor(r() * TILES.length)], { at: [x + cs * (R + 0.012), Y0 + 0.085 + k * 0.065, z + sn * (R + 0.012)], rot: [0, -a + Math.PI / 2, 0], mat: 'paint' });
    }
  }
  b.add(G.lathe([[0.09, 0], [0.05, 0.08], [0.035, 0.2], [0.05, 0.24], [0.15, 0.27], [0.16, 0.29], [0.02, 0.29]], 12), '#f3eee4', { at: [x, Y0 + 0.19, z] });
  b.add(G.sphere(0.05, 10, 8), '#2f6fc4', { at: [x, Y0 + 0.52, z], mat: 'paint' });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    b.add(G.tube([[x + Math.cos(a) * 0.04, Y0 + 0.5, z + Math.sin(a) * 0.04], [x + Math.cos(a) * 0.12, Y0 + 0.56, z + Math.sin(a) * 0.12], [x + Math.cos(a) * 0.2, Y0 + 0.4, z + Math.sin(a) * 0.2], [x + Math.cos(a) * 0.23, Y0 + 0.22, z + Math.sin(a) * 0.23]], 0.009, 8, 4), '#e4f6ff', { mat: 'glow' });
  }
}

function bench(b, x, z, rot = 0) {
  PROPS.bench(b, x, z, { y: Y0, rot, color: '#9a6a44' });
}

// ---------- Eixample ----------

const WALLS = ['#f6e6c6', '#ecc98c', '#fbf2df', '#f0d6a6', '#eabf9c', '#f4e2ca', '#e6c282', '#f7ead2'];
const ROOFS = ['#c96a44', '#bf5f3c', '#d2774e', '#c56844'];
const FLOOR_H = 0.25;

function eixBuilding(tb, b, poly, kindsIn, rng, o = {}) {
  const { pts, kinds } = wind(poly, kindsIn);
  const n = pts.length;
  const floors = o.floors || 3 + Math.floor(rng() * 3);
  const H = (floors + 1) * FLOOR_H;
  const y0 = Y0;
  const wall = o.wall || WALLS[Math.floor(rng() * WALLS.length)];
  const edges = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % n];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (kinds[i] === 'party') {
      edges.push({ u0: 0, u1: len, v0: 7.15 / 8, v1: 7.85 / 8 });
      continue;
    }
    const bays = Math.max(1, Math.round(len / 0.27));
    const u0 = Math.floor(rng() * 4) / 4;
    edges.push({ u0, u1: u0 + bays / 4, v0: kinds[i] === 'court' ? 1 / 8 : 0, v1: (floors + 1) / 8 });
  }
  tb.add(wallGeo(pts, y0, y0 + H, edges), { color: shade(wall, 0.84), to: wall });
  const out = offsetPoly(pts, 0.022);
  const corn = out.map((p, i) => {
    const q = out[(i + 1) % n];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return { u0: 0, u1: Math.max(0.25, Math.round(len / 0.27) / 4), v0: 6.05 / 8, v1: 6.95 / 8 };
  });
  tb.add(wallGeo(out, y0 + H - 0.01, y0 + H + 0.07, corn), { color: mixc(wall, '#ffffff', 0.45) });
  b.add(prismGeo(out, y0 + H + 0.04, y0 + H + 0.071), mixc(wall, '#ffffff', 0.5));
  const roof = ROOFS[Math.floor(rng() * ROOFS.length)];
  b.add(prismGeo(offsetPoly(pts, -0.035), y0 + H + 0.06, y0 + H + 0.085), roof);
  // rooftop clutter
  let cx = 0;
  let cz = 0;
  for (const p of pts) {
    cx += p[0] / n;
    cz += p[1] / n;
  }
  const top = y0 + H + 0.085;
  const roll = rng();
  const jx = (rng() - 0.5) * 0.14;
  const jz = (rng() - 0.5) * 0.14;
  if (o.cupola) {
    b.add(G.cyl(0.1, 0.11, 0.12, 8, { base: true }), mixc(wall, '#ffffff', 0.3), { at: [cx, top, cz] });
    b.add(G.dome(0.115, 10, 6), o.cupola, { at: [cx, top + 0.12, cz], scale: [1, 1.25, 1], mat: 'paint' });
    b.add(G.cone(0.015, 0.1, 5), '#e8c35a', { at: [cx, top + 0.3, cz], mat: 'metal' });
  } else if (roll < 0.55) {
    b.add(G.box(0.13, 0.1, 0.11, { base: true }), mixc(wall, '#ffffff', 0.35), { at: [cx + jx, top, cz + jz] });
    b.add(G.prism(0.16, 0.05, 0.14), roof, { at: [cx + jx, top + 0.1, cz + jz] });
  } else if (roll < 0.8) {
    b.add(G.cyl(0.045, 0.045, 0.09, 8, { base: true }), '#9aa3a8', { at: [cx + jx, top, cz + jz], mat: 'metal' });
  }
  if (rng() < 0.7) {
    b.add(G.box(0.045, 0.11, 0.045, { base: true }), '#b9694a', { at: [cx - jx * 1.4 + 0.02, top, cz - jz * 1.3] });
    b.add(G.box(0.06, 0.015, 0.06, { base: true }), '#6e4636', { at: [cx - jx * 1.4 + 0.02, top + 0.11, cz - jz * 1.3] });
  }
}

// One chamfered block of the Cerda grid: a ring of houses round a green courtyard.
function eixBlock(tb, b, cx, cz, S, seed, o = {}) {
  const rng = mulberry(seed * 977 + 13);
  const h = S / 2;
  const d = o.d || 0.56;
  const T = (x, z, k) => {
    for (let i = 0; i < k; i++) [x, z] = [-z, x];
    return [cx + x, cz + z];
  };
  for (let k = 0; k < 4; k++) {
    const m = rng() < 0.5 ? 2 : 3;
    const cuts = [-(h - d)];
    for (let i = 1; i < m; i++) cuts.push(-(h - d) + ((i + (rng() - 0.5) * 0.4) / m) * 2 * (h - d));
    cuts.push(h - d);
    for (let i = 0; i < m; i++) {
      const x0 = cuts[i];
      const x1 = cuts[i + 1];
      eixBuilding(tb, b, [T(x0, h - d, k), T(x0, h, k), T(x1, h, k), T(x1, h - d, k)], ['party', 'street', 'party', 'court'], rng);
    }
    const cup = rng() < 0.45 ? (rng() < 0.5 ? '#c96a44' : '#5f9a8c') : null;
    eixBuilding(tb, b, [T(h - d, h, k), T(h, h - d, k), T(h - d, h - d, k)], ['street', 'party', 'party'], rng, { floors: 4 + Math.floor(rng() * 2), cupola: cup });
  }
  // courtyard
  const q = h - d;
  b.add(G.box(q * 2, 0.012, q * 2, { base: true }), '#c9b796', { at: [cx, Y0, cz] });
  b.add(G.rbox(q * 0.9, 0.24, q * 0.7, 0.03, { base: true }), '#e9dcc2', { at: [cx - q * 0.4, Y0, cz - q * 0.45] });
  b.add(G.box(q * 0.8, 0.02, q * 0.6, { base: true }), '#b9694a', { at: [cx - q * 0.4, Y0 + 0.24, cz - q * 0.45] });
  for (let i = 0; i < 4; i++) {
    const s = 0.6 + rng() * 0.35;
    PROPS.tree(b, cx + (rng() - 0.3) * q * 1.2, cz + (rng() - 0.2) * q * 1.2, { y: Y0, scale: s, leaf: '#3d8246', leaf2: '#8cc264' });
  }
}

// ---------- Sagrada Familia ----------

function spire(sp, b, x, y, z, r0, h, o = {}) {
  const n = 18;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([r0 * (0.11 + 0.89 * Math.pow(1 - t, 0.62)), t * h]);
  }
  sp.add(G.lathe(pts, 12), { at: [x, y, z], color: o.c0 || '#c9a871', to: o.c1 || '#f3e2bc' });
  return y + h;
}

// The bell-tower pinnacle: a mosaic knop with white balls and a golden cross-disc.
function pinnacle(b, x, y, z, s, accent) {
  b.add(G.cyl(0.022 * s, 0.032 * s, 0.14 * s, 6, { base: true }), '#ecd9ae', { at: [x, y - 0.02 * s, z] });
  b.add(G.ico(0.062 * s, 1), accent, { at: [x, y + 0.17 * s, z], scale: [1, 1.5, 1], mat: 'paint' });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    b.add(G.ico(0.024 * s, 0), '#fff8ea', { at: [x + Math.cos(a) * 0.07 * s, y + 0.17 * s, z + Math.sin(a) * 0.07 * s], mat: 'paint' });
  }
  b.add(G.cyl(0.016 * s, 0.02 * s, 0.1 * s, 5, { base: true }), '#e9b730', { at: [x, y + 0.25 * s, z], mat: 'paint' });
  b.add(G.cyl(0.062 * s, 0.062 * s, 0.022 * s, 10), '#f2c53a', { at: [x, y + 0.4 * s, z], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
  b.add(G.sphere(0.026 * s, 8, 6), '#fff8ea', { at: [x, y + 0.4 * s, z], mat: 'paint' });
}

function gothicWindow(b, x, y, z, w, h, ry = 0, c0 = '#2f5fae', c1 = '#f08a3a') {
  b.add(G.extrude(archPts(w, h), 0.03), c0, { at: [x, y, z], rot: [0, ry, 0], to: c1, mat: 'paint' });
  b.add(G.extrude(archPts(w + 0.05, h + 0.04), 0.02), '#f1e0b8', { at: [x - Math.sin(ry) * 0.012, y - 0.01, z - Math.cos(ry) * 0.012], rot: [0, ry, 0] });
}

function sagrada(b, sp, cx, cz) {
  const st0 = '#c2a06a';
  const st1 = '#ecd7a8';
  const old0 = '#b8935c';
  const old1 = '#e6cc98';
  const A = (g, c, o = {}) => {
    const at = o.at || [0, 0, 0];
    return b.add(g, c, { ...o, at: [cx + at[0], Y0 + at[1], cz + at[2]] });
  };
  // plinth and steps
  A(G.rbox(4.9, 0.1, 3.5, 0.04, { base: true }), '#dccba6', { at: [-0.15, 0, 0.02] });
  A(G.box(2.4, 0.05, 0.2, { base: true }), '#e6d7b4', { at: [0, 0, 1.82] });
  // nave (runs left to right) with aisles
  const nx0 = -2.35;
  const nx1 = 1.7;
  const nl = nx1 - nx0;
  const ncx = (nx0 + nx1) / 2;
  A(G.box(nl, 1.5, 0.96, { base: true }), st0, { at: [ncx, 0.1, 0], to: st1 });
  A(G.prism(1.02, 0.42, nl + 0.04), '#cdb68a', { at: [ncx, 1.6, 0], rot: [0, Math.PI / 2, 0], to: '#eedfb8' });
  for (const s of [-1, 1]) {
    A(G.box(nl, 0.95, 0.34, { base: true }), st0, { at: [ncx, 0.1, s * 0.65], to: st1 });
    A(G.box(nl + 0.04, 0.05, 0.4, { base: true }), '#e9d9b2', { at: [ncx, 1.05, s * 0.65] });
    A(G.box(nl, 0.16, 0.3), '#d5bf92', { at: [ncx, 1.17, s * 0.6], rot: [s * 0.5, 0, 0] });
    // buttress piers with fruit-basket pinnacles, windows between
    const fruit = ['#d8452f', '#e9b730', '#4c9a5a', '#e8762c', '#b84a9a'];
    let i = 0;
    for (let x = nx0 + 0.08; x <= nx1 - 0.05; x += 0.4) {
      i++;
      if (Math.abs(x) < 0.62) continue;
      A(G.rbox(0.09, 1.2, 0.1, 0.02, { base: true }), st0, { at: [x, 0.1, s * 0.84], to: st1 });
      A(G.pyramid(0.1, 0.22), '#ead9b0', { at: [x, 1.3, s * 0.84] });
      A(G.ico(0.045, 0), fruit[i % fruit.length], { at: [x, 1.55, s * 0.84], mat: 'paint' });
      if (x + 0.4 <= nx1 - 0.05 && Math.abs(x + 0.2) > 0.75) {
        if (s > 0) gothicWindow(b, cx + x + 0.2, Y0 + 0.28, cz + 0.825, 0.17, 0.62);
        if (s > 0) gothicWindow(b, cx + x + 0.2, Y0 + 1.14, cz + 0.485, 0.15, 0.38, 0, '#b8372c', '#f2c230');
      }
    }
  }
  // transept (front to back) and its two facades
  A(G.box(1.16, 1.55, 2.7, { base: true }), st0, { at: [0, 0.1, 0], to: st1 });
  A(G.prism(1.22, 0.46, 2.74), '#cdb68a', { at: [0, 1.65, 0], to: '#eedfb8' });
  for (const s of [1, -1]) {
    const fz = s * 1.36;
    const c0 = s > 0 ? old0 : st0;
    const c1 = s > 0 ? old1 : st1;
    A(G.box(3.0, 1.55, 0.34, { base: true }), c0, { at: [0, 0.1, fz], to: c1 });
    A(G.box(3.06, 0.06, 0.4, { base: true }), c1, { at: [0, 1.65, fz] });
    // tall centre gable between the inner towers
    A(G.box(0.5, 2.25, 0.3, { base: true }), c0, { at: [0, 0.1, fz], to: c1 });
    A(G.prism(0.56, 0.36, 0.34), c1, { at: [0, 2.35, fz] });
    const hs = s > 0 ? [3.02, 3.5, 3.5, 3.02] : [2.25, 2.6, 2.6, 2.25];
    const xs = [-1.1, -0.43, 0.43, 1.1];
    const acc = s > 0 ? ['#d8452f', '#e9b730', '#4c9a5a', '#e8762c'] : ['#e9b730', '#d8452f', '#e8762c', '#4c9a5a'];
    for (let i = 0; i < 4; i++) {
      const top = spire(sp, b, cx + xs[i], Y0 + 0.1, cz + fz, 0.275, hs[i], { c0, c1: s > 0 ? '#f1ddb0' : '#f6e9c8' });
      pinnacle(b, cx + xs[i], top, cz + fz, 1, acc[i]);
    }
  }
  // Nativity facade: three gabled portals, rose window, the cypress
  const fz = 1.36 + 0.17;
  const portal = (x, w, wallH, peak) => {
    A(G.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, wallH], [0, peak], [-w / 2, wallH]], 0.24), old0, { at: [x, 0.1, fz + 0.1], to: old1 });
    A(G.extrude(archPts(w * 0.62, wallH * 1.08), 0.06), '#3b2a1e', { at: [x, 0.1, fz + 0.2], to: '#6a4a30' });
    A(G.extrude(archPts(w * 0.36, wallH * 0.7), 0.03), '#8a5a34', { at: [x, 0.1, fz + 0.21], to: '#b88a52', mat: 'paint' });
    for (const sx of [-1, 1]) {
      strut(b, [cx + x + sx * (w / 2 + 0.01), Y0 + 0.1 + wallH, cz + fz + 0.2], [cx + x, Y0 + 0.1 + peak + 0.02, cz + fz + 0.2], 0.022, '#f1e0b8');
      A(G.rbox(0.07, wallH + 0.12, 0.08, 0.02, { base: true }), old0, { at: [x + sx * (w / 2 + 0.02), 0.1, fz + 0.2], to: old1 });
      A(G.cone(0.04, 0.16, 6, { base: true }), '#f1e0b8', { at: [x + sx * (w / 2 + 0.02), wallH + 0.22, fz + 0.2] });
    }
    A(G.cone(0.035, 0.14, 6, { base: true }), '#f1e0b8', { at: [x, peak + 0.1, fz + 0.2] });
  };
  portal(0, 0.66, 0.72, 1.3);
  portal(-0.77, 0.52, 0.56, 1.02);
  portal(0.77, 0.52, 0.56, 1.02);
  // rose window
  A(G.cyl(0.2, 0.2, 0.03, 20), '#2f5fae', { at: [0, 1.93, fz - 0.01], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
  A(G.torus(0.2, 0.034, 6, 20), '#f3e3bc', { at: [0, 1.93, fz + 0.01] });
  const jewel = ['#d8452f', '#f2c230', '#3fa0c9', '#e8762c'];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    A(G.sphere(0.05, 8, 6), jewel[i % 4], { at: [Math.cos(a) * 0.115, 1.93 + Math.sin(a) * 0.115, fz + 0.012], scale: [1, 1, 0.3], mat: 'paint' });
  }
  A(G.sphere(0.045, 8, 6), '#f6d76a', { at: [0, 1.93, fz + 0.016], scale: [1, 1, 0.4], mat: 'paint' });
  // the cypress with its doves on the centre gable
  A(G.cone(0.085, 0.42, 8, { base: true }), '#2f7040', { at: [0, 2.74, 1.36], to: '#5ea04e', mat: 'flat' });
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4;
    const t = 0.15 + (i / 6) * 0.7;
    A(G.ico(0.018, 0), '#ffffff', { at: [Math.cos(a) * 0.08 * (1 - t), 2.74 + t * 0.42, 1.36 + Math.sin(a) * 0.08 * (1 - t)], mat: 'flat' });
  }
  // central towers: Jesus (the tallest, with the cross), four Evangelists, Mary with her star
  const jt = spire(sp, b, cx, Y0 + 0.1, cz, 0.47, 4.22, { c0: '#d9c08c', c1: '#fff4d8' });
  A(G.cyl(0.05, 0.07, 0.12, 8, { base: true }), '#fff4d8', { at: [0, 4.2, 0] });
  const jy = jt - Y0;
  A(G.rbox(0.085, 0.56, 0.085, 0.02, { base: true }), '#fffaf0', { at: [0, jy + 0.0, 0], mat: 'paint' });
  A(G.rbox(0.42, 0.085, 0.085, 0.02), '#fffaf0', { at: [0, jy + 0.34, 0], mat: 'paint' });
  A(G.rbox(0.085, 0.085, 0.42, 0.02), '#fffaf0', { at: [0, jy + 0.34, 0], mat: 'paint' });
  A(G.ico(0.07, 0), '#ffe9a0', { at: [0, jy + 0.34, 0], mat: 'glow' });
  for (const [ex, ez] of [[-0.6, 0.52], [0.6, 0.52], [-0.6, -0.52], [0.6, -0.52]]) {
    const top = spire(sp, b, cx + ex, Y0 + 0.1, cz + ez, 0.27, 3.08, { c0: '#d4ba86', c1: '#fbeed0' });
    const ty = top - Y0;
    A(G.cyl(0.02, 0.03, 0.12, 6, { base: true }), '#fbeed0', { at: [ex, ty - 0.02, ez] });
    A(G.cone(0.05, 0.16, 6, { base: true }), '#f2c53a', { at: [ex, ty + 0.08, ez], mat: 'paint' });
    A(G.box(0.2, 0.05, 0.02), '#fffaf0', { at: [ex, ty + 0.2, ez], mat: 'paint' });
    A(G.sphere(0.03, 8, 6), '#fffaf0', { at: [ex, ty + 0.28, ez], mat: 'paint' });
  }
  const mt = spire(sp, b, cx + 1.38, Y0 + 0.1, cz, 0.36, 3.3, { c0: '#d4ba86', c1: '#fdf2d6' });
  const my = mt - Y0;
  A(G.cyl(0.03, 0.045, 0.12, 8, { base: true }), '#fdf2d6', { at: [1.38, my - 0.02, 0] });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    A(G.cone(0.016, 0.09, 4, { base: true }), '#f2c53a', { at: [1.38 + Math.cos(a) * 0.05, my + 0.06, Math.sin(a) * 0.05], mat: 'paint' });
  }
  for (const d of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0, 0.7, 0.7], [0, 0.7, -0.7]]) {
    for (const sg of [1, -1]) {
      const L = 0.16;
      b.add(G.cone(0.035, L, 4), '#fff3b8', { at: [cx + 1.38 + d[0] * sg * L / 2, Y0 + my + 0.3 + d[1] * sg * L / 2, cz + d[2] * sg * L / 2], rot: aim([d[0] * sg, d[1] * sg, d[2] * sg]), mat: 'glow' });
    }
  }
  // apse with a crown of chapels
  A(G.cyl(0.64, 0.68, 1.2, 14, { base: true }), st0, { at: [1.72, 0.1, 0], to: st1 });
  A(G.cone(0.7, 0.42, 14, { base: true }), '#cdb68a', { at: [1.72, 1.3, 0], to: '#eedfb8' });
  for (let i = 0; i < 7; i++) {
    const a = -1.25 + (i / 6) * 2.5;
    const px = 1.72 + Math.cos(a) * 0.68;
    const pz = Math.sin(a) * 0.68;
    A(G.cyl(0.05, 0.06, 1.1, 6, { base: true }), st0, { at: [px, 0.1, pz], to: st1 });
    A(G.cone(0.07, 0.5, 6, { base: true }), '#f1e0b8', { at: [px, 1.2, pz] });
    A(G.ico(0.035, 0), ['#d8452f', '#e9b730', '#4c9a5a'][i % 3], { at: [px, 1.72, pz], mat: 'paint' });
    if (i < 6) {
      const am = a + 2.5 / 12;
      gothicWindow(b, cx + 1.72 + Math.cos(am) * 0.672, Y0 + 0.3, cz + Math.sin(am) * 0.672, 0.15, 0.6, Math.PI / 2 - am);
    }
  }
  // the unfinished west front: scaffolding and netting
  const wx = nx0 - 0.03;
  A(G.box(0.3, 1.9, 1.5, { base: true }), st0, { at: [wx + 0.1, 0.1, 0], to: st1 });
  for (let i = 0; i < 5; i++) {
    const z = -0.76 + i * 0.38;
    strut(b, [cx + wx - 0.14, Y0 + 0.1, cz + z], [cx + wx - 0.14, Y0 + 2.2, cz + z], 0.012, '#8d98a3', 'metal');
  }
  for (let j = 1; j <= 5; j++) {
    strut(b, [cx + wx - 0.14, Y0 + j * 0.4, cz - 0.78], [cx + wx - 0.14, Y0 + j * 0.4, cz + 0.78], 0.012, '#8d98a3', 'metal');
    A(G.box(0.16, 0.015, 1.5), '#c9a66a', { at: [wx - 0.08, j * 0.4 - 0.02, 0] });
  }
  A(G.box(0.012, 1.1, 0.74), '#3f9a7a', { at: [wx - 0.155, 1.3, -0.38] });
}

// A yellow tower crane. Returns the group that slews.
function crane(b, x, z, H) {
  const yel = '#f2b50f';
  b.add(G.rbox(0.42, 0.1, 0.42, 0.03, { base: true }), '#b9b3a6', { at: [x, Y0, z] });
  const w = 0.058;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(G.box(0.022, H, 0.022, { base: true }), yel, { at: [x + sx * w, Y0 + 0.1, z + sz * w], mat: 'paint' });
  const sec = 0.23;
  const nSec = Math.floor(H / sec);
  for (let i = 0; i < nSec; i++) {
    const ya = Y0 + 0.1 + i * sec;
    const yb = ya + sec;
    const f = i % 2 ? 1 : -1;
    strut(b, [x - w * f, ya, z + w], [x + w * f, yb, z + w], 0.007, yel, 'paint');
    strut(b, [x + w * f, ya, z - w], [x - w * f, yb, z - w], 0.007, yel, 'paint');
    strut(b, [x + w, ya, z - w * f], [x + w, yb, z + w * f], 0.007, yel, 'paint');
    strut(b, [x - w, ya, z + w * f], [x - w, yb, z - w * f], 0.007, yel, 'paint');
  }
  const top = Y0 + 0.1 + H;
  b.add(G.cyl(0.11, 0.11, 0.06, 10, { base: true }), '#3a4048', { at: [x, top, z], mat: 'metal' });

  const j = new Bake();
  const L = 2.25;
  const CL = 0.75;
  const jw = 0.05;
  const jh = 0.11;
  j.add(G.rbox(0.2, 0.12, 0.2, 0.02, { base: true }), yel, { at: [0, 0.06, 0], mat: 'paint' });
  j.add(G.rbox(0.13, 0.14, 0.13, 0.02), '#fdfaf0', { at: [0.1, 0.02, 0.15], mat: 'paint' });
  j.add(G.box(0.1, 0.07, 0.012), '#2f4a66', { at: [0.1, 0.035, 0.216], mat: 'paint' });
  strut(j, [-CL, 0.2, jw], [L, 0.2, jw], 0.011, yel, 'paint');
  strut(j, [-CL, 0.2, -jw], [L, 0.2, -jw], 0.011, yel, 'paint');
  strut(j, [0.05, 0.2 + jh, 0], [L, 0.2 + jh, 0], 0.011, yel, 'paint');
  const step = 0.15;
  for (let i = 0; i * step < L - 0.08; i++) {
    const xa = 0.05 + i * step;
    const xb = Math.min(L, xa + step);
    const xm = (xa + xb) / 2;
    for (const s of [-1, 1]) {
      strut(j, [xa, 0.2, s * jw], [xm, 0.2 + jh, 0], 0.006, yel, 'paint');
      strut(j, [xm, 0.2 + jh, 0], [xb, 0.2, s * jw], 0.006, yel, 'paint');
    }
    strut(j, [xa, 0.2, -jw], [xa, 0.2, jw], 0.005, yel, 'paint');
  }
  for (let xa = -CL; xa < 0; xa += 0.15) strut(j, [xa, 0.2, -jw], [xa + 0.15, 0.2, jw], 0.006, yel, 'paint');
  // tower head and tie bars
  const apex = [0, 0.74, 0];
  for (const s of [-1, 1]) {
    strut(j, [0.08, 0.18, s * jw], apex, 0.011, yel, 'paint');
    strut(j, [-0.08, 0.18, s * jw], apex, 0.011, yel, 'paint');
  }
  strut(j, apex, [L * 0.52, 0.2 + jh, 0], 0.005, '#4a5058', 'paint');
  strut(j, apex, [L * 0.9, 0.2 + jh, 0], 0.005, '#4a5058', 'paint');
  strut(j, apex, [-CL + 0.05, 0.22, 0], 0.005, '#4a5058', 'paint');
  // counterweights
  j.add(G.rbox(0.26, 0.18, 0.16, 0.02), '#9c9a94', { at: [-CL + 0.16, 0.1, 0], mat: 'paint' });
  // trolley, rope and hook block
  const tx = L * 0.63;
  j.add(G.box(0.1, 0.03, 0.12), '#3a4048', { at: [tx, 0.18, 0], mat: 'paint' });
  strut(j, [tx, 0.18, 0], [tx, -0.82, 0], 0.004, '#3a4048', 'paint');
  j.add(G.rbox(0.06, 0.08, 0.04, 0.012), '#d8452f', { at: [tx, -0.84, 0], mat: 'paint' });
  j.add(G.box(0.34, 0.035, 0.035), '#c9a66a', { at: [tx, -0.98, 0], mat: 'paint' });
  strut(j, [tx, -0.86, 0], [tx - 0.15, -0.97, 0], 0.003, '#3a4048', 'paint');
  strut(j, [tx, -0.86, 0], [tx + 0.15, -0.97, 0], 0.003, '#3a4048', 'paint');
  const group = j.build();
  group.position.set(x, top, z);
  return group;
}

// ---------- Torre Glories ----------

function glories(b, tb, x, z) {
  const R = 0.7;
  const H = 4.0;
  const pts = [];
  const straight = 0.52;
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    pts.push([R * (0.985 + 0.015 * Math.sin(t * Math.PI)), t * straight * H]);
  }
  for (let i = 1; i <= 12; i++) {
    const s = i / 12;
    pts.push([Math.max(0.02, R * Math.pow(1 - Math.pow(s, 2.1), 0.5)), (straight + (1 - straight) * (1 - Math.pow(1 - s, 1.35))) * H]);
  }
  tb.add(G.lathe(pts, 28), { at: [x, Y0 + 0.05, z] });
  // plaza, moat, plinth
  b.add(G.cyl(1.5, 1.5, 0.02, 32, { base: true }), '#efe3c8', { at: [x, Y0, z] });
  b.add(G.cyl(1.08, 1.08, 0.03, 32, { base: true }), '#2f9fc9', { at: [x, Y0 + 0.004, z], mat: 'paint' });
  b.add(G.torus(1.09, 0.03, 6, 32), '#d9cdb6', { at: [x, Y0 + 0.03, z], rot: [Math.PI / 2, 0, 0] });
  b.add(G.cyl(R + 0.05, R + 0.09, 0.07, 28, { base: true }), '#3a3f4a', { at: [x, Y0, z], mat: 'paint' });
  b.add(G.box(0.34, 0.03, 0.5, { base: true }), '#d9cdb6', { at: [x, Y0 + 0.02, z + 0.95] });
  b.add(G.rbox(0.3, 0.2, 0.08, 0.02, { base: true }), '#1d2c40', { at: [x, Y0 + 0.05, z + R], mat: 'glass' });
  // crown: a clear glass cap with a mast
  b.add(G.dome(0.2, 14, 6), '#d6efff', { at: [x, Y0 + 0.05 + H - 0.075, z], scale: [1, 0.45, 1], mat: 'paint' });
  b.add(G.cyl(0.006, 0.01, 0.2, 5, { base: true }), '#e8eef2', { at: [x, Y0 + H + 0.04, z], mat: 'metal' });
}

// ---------- W Hotel and the seafront ----------

function wHotel(b, tb, x, z) {
  const w = 1.36;
  const H = 2.85;
  const pts = [[w / 2, 0], [w / 2, H]];
  for (let i = 0; i <= 22; i++) {
    const t = 1 - i / 22;
    pts.push([w / 2 - w * (0.07 + 0.93 * Math.pow(1 - t * t, 0.62)), t * H]);
  }
  const g = boxUV(G.extrude(pts, 0.5, { bevel: 0.05, bevelSegments: 3 }), 2, 2);
  const y = Y0 + 0.1;
  tb.add(g, { at: [x, y + 0.2, z], color: '#b9d6ea', to: '#ffffff' });
  // podium
  b.add(G.rbox(2.05, 0.2, 0.95, 0.04, { base: true }), '#e9ecef', { at: [x - 0.12, y, z], to: '#ffffff' });
  b.add(G.box(1.96, 0.08, 0.02), '#2f4f6c', { at: [x - 0.12, y + 0.1, z + 0.476], mat: 'glass' });
  b.add(G.rbox(0.9, 0.12, 0.7, 0.03, { base: true }), '#f4f5f6', { at: [x - 0.6, y + 0.2, z] });
  // silver spine up the straight edge, roof plant
  b.add(G.rbox(0.07, H + 0.06, 0.56, 0.02, { base: true }), '#dfe7ee', { at: [x + w / 2 + 0.005, y + 0.2, z], mat: 'paint' });
  b.add(G.rbox(0.16, 0.08, 0.36, 0.02, { base: true }), '#dfe7ee', { at: [x + w / 2 - 0.1, y + 0.2 + H, z], mat: 'paint' });
  // pool deck
  b.add(G.rbox(0.62, 0.03, 0.34, 0.02, { base: true }), '#c9a77a', { at: [x - 0.75, y, z + 0.78] });
  b.add(G.rbox(0.46, 0.02, 0.2, 0.04, { base: true }), '#39b8d6', { at: [x - 0.75, y + 0.025, z + 0.78], mat: 'paint' });
  for (let i = 0; i < 4; i++) b.add(G.box(0.05, 0.02, 0.11, { base: true }), '#ffffff', { at: [x - 0.3 + i * 0.09, y, z + 0.8] });
}

function sailboat(hull, stripe, sail2) {
  const b = new Bake();
  const shape = [[-0.26, 0.07], [-0.2, 0], [0.16, 0], [0.3, 0.075], [-0.26, 0.075]];
  b.add(G.extrude(shape, 0.13, { bevel: 0.02 }), hull, { at: [0, 0, 0] });
  b.add(G.box(0.5, 0.012, 0.135), stripe, { at: [0.01, 0.06, 0] });
  b.add(G.box(0.14, 0.045, 0.09), '#f4f1ea', { at: [-0.05, 0.1, 0] });
  b.add(G.cyl(0.006, 0.008, 0.72, 5, { base: true }), '#dfe3e6', { at: [0.02, 0.07, 0] });
  b.add(G.extrude([[0, 0], [-0.27, 0], [0, 0.56]], 0.008), '#ffffff', { at: [0.01, 0.17, 0], to: '#fff6e4' });
  b.add(G.extrude([[0, 0], [0.24, 0], [0, 0.46]], 0.008), sail2, { at: [0.035, 0.14, 0] });
  return b.build();
}

function seafront(b, rng) {
  // sea wall along the promenade and the quay
  b.add(G.rbox(64, 0.09, 0.1, 0.03, { base: true }), '#efe6d2', { at: [SHORE_X - 32 + 0.05, Y0, PROM_Z] });
  b.add(G.rbox(0.12, 0.1, 5.4, 0.03, { base: true }), '#e2d7c0', { at: [SHORE_X + 0.04, Y0, -4.85 - 0.0] });
  b.add(G.rbox(0.12, 0.1, 1.24, 0.03, { base: true }), '#e2d7c0', { at: [SHORE_X + 0.04, Y0, -1.4] });
  // sand, damp sand and foam
  const front = () => PROM_Z - 0.04;
  b.add(ribbonGeo(front, shoreZ, -62, SHORE_X, 0.35, Y0 + 0.014), '#f0d79a');
  b.add(ribbonGeo((x) => shoreZ(x) + 0.16, (x) => shoreZ(x) - 0.03, -62, SHORE_X, 0.35, Y0 + 0.016), '#dcbf84');
  b.add(ribbonGeo((x) => shoreZ(x) - 0.01, (x) => shoreZ(x) - 0.07 - 0.02 * Math.sin(x * 5), -62, SHORE_X, 0.2, Y0 + 0.018), '#ffffff');
  // parasols and sunbeds
  const cols = ['#e8452f', '#f2c230', '#ffffff', '#2f8fc9', '#35b0a0', '#f08a3a'];
  for (let x = -11.6; x < SHORE_X - 0.3; x += 0.62) {
    if (rng() < 0.22) continue;
    const px = x + rng() * 0.25;
    const pz = -1.25 - rng() * 0.42;
    const c1 = cols[Math.floor(rng() * cols.length)];
    const c2 = rng() < 0.5 ? '#ffffff' : c1;
    b.add(G.cyl(0.008, 0.008, 0.3, 5, { base: true }), '#f4f1ea', { at: [px, Y0, pz], rot: [0, 0, 0.08] });
    b.add(G.cone(0.17, 0.07, 10, { base: true }), c1, { at: [px - 0.02, Y0 + 0.27, pz], rot: [0, 0, 0.08] });
    b.add(G.cone(0.1, 0.045, 10, { base: true }), c2, { at: [px - 0.023, Y0 + 0.3, pz], rot: [0, 0, 0.08] });
    for (const s of [-1, 1]) {
      b.add(G.box(0.06, 0.025, 0.17, { base: true }), s > 0 ? '#ffffff' : cols[Math.floor(rng() * cols.length)], { at: [px + s * 0.07, Y0 + 0.014, pz + 0.14] });
    }
  }
  // chiringuito
  const hx = -2.7;
  const hz = -1.08;
  b.add(G.rbox(0.62, 0.26, 0.36, 0.02, { base: true }), '#b9824e', { at: [hx, Y0 + 0.014, hz], to: '#d9a66a' });
  b.add(G.box(0.66, 0.03, 0.14), '#f4f1ea', { at: [hx, Y0 + 0.2, hz + 0.2] });
  b.add(G.pyramid(0.86, 0.22, 0.6), '#d9bd7a', { at: [hx, Y0 + 0.27, hz], to: '#f0dca0', mat: 'flat' });
  // rocks of the breakwater at the end of the hotel spit
  for (let i = 0; i < 34; i++) {
    const a = Math.PI * 0.5 + rng() * Math.PI;
    const rr = 0.72 + rng() * 0.25;
    const s = 0.08 + rng() * 0.1;
    b.add(G.ico(s, 0), rng() < 0.5 ? '#a89c88' : '#8f8676', {
      at: [0.95 + Math.cos(a) * rr * 0.5, Y0 + 0.03 + rng() * 0.05, -3.95 + Math.sin(a) * rr], scale: [1.3, 0.7, 1], rot: [rng(), rng() * 3, rng()], mat: 'flat',
    });
  }
  // swimming-zone buoys
  for (let x = -9; x < 0.6; x += 0.45) b.add(G.sphere(0.028, 6, 5), (Math.round(x / 0.45) % 2) ? '#f2c230' : '#e8452f', { at: [x, Y0 + 0.02, -2.72 + 0.05 * Math.sin(x)], mat: 'paint' });
}

function seaMesh() {
  const x0 = -70;
  const x1 = SHORE_X + 0.05;
  const z0 = -9.5;
  const z1 = PROM_Z;
  const nx = 90;
  const nz = 14;
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz);
  g.rotateX(-Math.PI / 2);
  g.translate((x0 + x1) / 2, Y0 + 0.006, (z0 + z1) / 2);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  const colors = new Float32Array(p.count * 3);
  const shallow = new THREE.Color('#5fd0d6');
  const mid = new THREE.Color('#2a9bd2');
  const deep = new THREE.Color('#1a6dbd');
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    uv.setXY(i, x / 2.2, z / 2.2);
    const d = Math.max(0, shoreZ(x) - z);
    if (d < 0.9) c.copy(shallow).lerp(mid, d / 0.9);
    else c.copy(mid).lerp(deep, Math.min(1, (d - 0.9) / 2.6));
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const map = seaTex();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.22, metalness: 0.1 }));
  mesh.receiveShadow = true;
  return { mesh, map };
}

// ---------- Casa Mila, "La Pedrera" ----------

function pedrera(b, cx, cz, rng) {
  const a = 1.12;
  const bb = 0.98;
  const N = 72;
  const outline = (phase, k) => {
    const pts = [];
    for (let i = 0; i < N; i++) {
      const th = (i / N) * TAU;
      const ct = Math.cos(th);
      const sn = Math.sin(th);
      const r = Math.pow(Math.pow(Math.abs(ct), 3.2) + Math.pow(Math.abs(sn), 3.2), -1 / 3.2);
      const rip = 1 + 0.03 * Math.sin(th * 9 + phase) + 0.018 * Math.sin(th * 5 - phase * 1.7);
      pts.push([a * r * ct * rip * k, bb * r * sn * rip * k]);
    }
    return pts;
  };
  const circle = (x, z, r) => {
    const pts = [];
    for (let i = 0; i < 16; i++) pts.push([x + Math.cos((i / 16) * TAU) * r, z + Math.sin((i / 16) * TAU) * r]);
    return pts;
  };
  const holes = [circle(-0.42, 0.02, 0.27), circle(0.42, -0.02, 0.23)];
  const stone = '#e6dcc4';
  let y = Y0;
  b.add(slabGeo(outline(0, 0.985), 0.27, holes), '#cfc3a6', { at: [cx, y, cz], to: stone });
  y += 0.27;
  for (let f = 0; f < 5; f++) {
    const ph = f * 1.3 + 0.5;
    b.add(slabGeo(outline(ph, 1.0), 0.1, holes), '#d9cdb2', { at: [cx, y, cz], to: '#f3ead6' });
    const o = outline(ph, 1.0);
    for (let i = 0; i < N; i += 3 + Math.floor(rng() * 3)) {
      const p = o[i];
      const q = o[(i + 1) % N];
      const ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
      b.add(G.rbox(0.13, 0.06, 0.035, 0.012), '#3a3d40', { at: [cx + p[0] * 1.012, y + 0.12, cz + p[1] * 1.012], rot: [0, -ang, 0], mat: 'metal' });
    }
    y += 0.1;
    b.add(slabGeo(outline(ph + 0.4, 0.955), 0.125, holes), '#6f6a5e', { at: [cx, y, cz], to: '#8d8676' });
    y += 0.125;
  }
  b.add(slabGeo(outline(2.2, 0.985), 0.07, holes), '#efe6d0', { at: [cx, y, cz] });
  y += 0.07;
  b.add(slabGeo(outline(3.1, 0.9), 0.15, holes), '#f6f0e2', { at: [cx, y, cz], to: '#ffffff' });
  y += 0.15;
  b.add(slabGeo(outline(3.1, 0.84), 0.03, holes), '#d9b88a', { at: [cx, y, cz] });
  y += 0.03;
  // the roof: stair towers and helmeted chimneys
  const ring = (th, k) => {
    const ct = Math.cos(th);
    const sn = Math.sin(th);
    const r = Math.pow(Math.pow(Math.abs(ct), 3.2) + Math.pow(Math.abs(sn), 3.2), -1 / 3.2);
    return [cx + a * r * ct * k, cz + bb * r * sn * k];
  };
  for (let i = 0; i < 5; i++) {
    const [px, pz] = ring(0.5 + i * 1.3, 0.66);
    b.add(G.lathe([[0.075, 0], [0.065, 0.1], [0.05, 0.19], [0.06, 0.24], [0.03, 0.31], [0.0, 0.34]], 8), '#f8f3e8', { at: [px, y, pz] });
    b.add(G.box(0.012, 0.07, 0.012), '#f8f3e8', { at: [px, y + 0.37, pz] });
    b.add(G.box(0.05, 0.012, 0.012), '#f8f3e8', { at: [px, y + 0.375, pz] });
  }
  for (let i = 0; i < 7; i++) {
    const [px, pz] = ring(1.1 + i * 0.9, 0.7);
    for (let k = 0; k < 3; k++) {
      const ox = Math.cos(k * 2.1 + i) * 0.045;
      const oz = Math.sin(k * 2.1 + i) * 0.045;
      b.add(G.cyl(0.022, 0.026, 0.15, 6, { base: true }), '#e2d3b2', { at: [px + ox, y, pz + oz] });
      b.add(G.cone(0.034, 0.07, 6, { base: true }), '#cdb890', { at: [px + ox, y + 0.15, pz + oz] });
    }
  }
}

// ---------- backdrop helpers ----------

function cloud(c, x, y, s) {
  const puffs = [[0, 0, 1], [-1.05, 0.18, 0.72], [1.0, 0.2, 0.78], [-0.45, -0.42, 0.74], [0.5, -0.5, 0.8], [1.75, 0.34, 0.46], [-1.75, 0.32, 0.42]];
  c.fillStyle = 'rgba(160,190,220,0.5)';
  for (const [px, py, r] of puffs) {
    c.beginPath();
    c.arc(x + px * s, y + py * s * 0.62 + s * 0.2, r * s * 0.6, 0, TAU);
    c.fill();
  }
  c.fillStyle = '#ffffff';
  for (const [px, py, r] of puffs) {
    c.beginPath();
    c.arc(x + px * s, y + py * s * 0.62, r * s * 0.6, 0, TAU);
    c.fill();
  }
  c.fillStyle = 'rgba(255,255,255,1)';
  c.fillRect(x - s * 1.9, y + s * 0.05, s * 3.9, s * 0.42);
}

export default {
  env: {
    skyTop: '#2478d6',
    skyBottom: '#bfe3f6',
    sun: { color: '#fff5dc', intensity: 3.5, dir: [-0.55, 1.3, 0.42] },
    hemi: { sky: '#cfe6ff', ground: '#d6bd92', intensity: 1.05 },
    fog: { color: '#cfe8f5', amount: 0.22 },
    exposure: 1.04,
    night: 0,
    wet: 0,
    rain: 0,
    ground: '#e9dabb',
  },

  backdrop(c, o) {
    const { sx, sy, unit: u, w } = o;
    const rng = mulberry(404);
    // bright haze low on the sky
    const hz = c.createLinearGradient(0, sy(0), 0, sy(5));
    hz.addColorStop(0, 'rgba(240,250,255,0.75)');
    hz.addColorStop(1, 'rgba(240,250,255,0)');
    c.fillStyle = hz;
    c.fillRect(0, sy(5), w, sy(0) - sy(5));
    // a few small clouds
    for (const [x, y, s] of [[-7.5, 4.6, 0.62], [1.0, 7.4, 0.8], [9.8, 5.3, 0.55], [14.5, 9.2, 0.75], [20, 4.2, 0.6], [5.2, 11.6, 0.6], [-2.5, 10.2, 0.5], [-16, 6.5, 0.8], [28, 7.5, 0.8]]) {
      cloud(c, sx(x), sy(y), s * u);
    }
    // Collserola: a far ridge and a nearer wooded one, falling to the sea on the left
    const fall = (x) => {
      const t = Math.min(1, Math.max(0, (x - 0.4) / 5.2));
      return t * t * (3 - 2 * t);
    };
    const far = (x) => (1.5 + 0.3 * Math.sin(x * 0.13 + 1) + 0.16 * Math.sin(x * 0.37) + 0.5 * Math.exp(-(((x - 9.4) / 3.2) ** 2))) * fall(x + 1.5);
    const near = (x) => (0.95 + 0.22 * Math.sin(x * 0.21 + 2.2) + 0.12 * Math.sin(x * 0.6 + 1)) * fall(x);
    const ridge = (fn, top, bottom) => {
      const g = c.createLinearGradient(0, sy(2.4), 0, sy(0));
      g.addColorStop(0, top);
      g.addColorStop(1, bottom);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(sx(-2), sy(-0.2));
      for (let x = -2; x <= 56; x += 0.2) c.lineTo(sx(x), sy(fn(x)));
      c.lineTo(sx(56), sy(-0.2));
      c.closePath();
      c.fill();
    };
    // sea up to the horizon
    const hor = 1.02;
    const sea = c.createLinearGradient(0, sy(hor), 0, sy(0));
    sea.addColorStop(0, '#7fc4e6');
    sea.addColorStop(0.35, '#3f96d2');
    sea.addColorStop(1, '#1f73c2');
    c.fillStyle = sea;
    c.fillRect(0, sy(hor), sx(7), sy(-0.2) - sy(hor));
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.fillRect(0, sy(hor) - 1, sx(7), 2);
    c.fillStyle = 'rgba(255,255,255,0.4)';
    for (let i = 0; i < 160; i++) {
      const y = rng() * hor * 0.92;
      c.fillRect(rng() * sx(6), sy(y), (4 + rng() * 22) * (1 - y / hor * 0.7), 1.3);
    }
    // ships on the horizon
    const ship = (x, s) => {
      c.fillStyle = '#5d7f9c';
      c.fillRect(sx(x), sy(hor) - 3 * s, 26 * s, 4 * s);
      c.fillRect(sx(x) + 17 * s, sy(hor) - 8 * s, 6 * s, 5 * s);
    };
    ship(-12.5, 1);
    ship(-4.2, 0.8);
    c.fillStyle = '#ffffff';
    for (const x of [-8.3, -1.6, 1.2, -17]) {
      c.beginPath();
      c.moveTo(sx(x), sy(hor - 0.02));
      c.lineTo(sx(x), sy(hor + 0.22));
      c.lineTo(sx(x + 0.13), sy(hor - 0.02));
      c.fill();
    }
    ridge(far, '#7fa6a4', '#9dbdb4');
    // Tibidabo: the Sagrat Cor church and the big wheel
    const tx = 9.4;
    const ty = far(tx) - 0.03;
    c.fillStyle = '#efe6d6';
    c.fillRect(sx(tx - 0.22), sy(ty + 0.24), 0.44 * u, 0.26 * u);
    c.fillRect(sx(tx - 0.075), sy(ty + 0.52), 0.15 * u, 0.3 * u);
    c.beginPath();
    c.moveTo(sx(tx - 0.1), sy(ty + 0.5));
    c.lineTo(sx(tx), sy(ty + 0.72));
    c.lineTo(sx(tx + 0.1), sy(ty + 0.5));
    c.fill();
    for (const dx of [-0.22, 0.22]) {
      c.fillRect(sx(tx + dx) - 0.035 * u, sy(ty + 0.36), 0.07 * u, 0.14 * u);
      c.beginPath();
      c.moveTo(sx(tx + dx) - 0.045 * u, sy(ty + 0.35));
      c.lineTo(sx(tx + dx), sy(ty + 0.47));
      c.lineTo(sx(tx + dx) + 0.045 * u, sy(ty + 0.35));
      c.fill();
    }
    c.fillStyle = '#c9a25a';
    c.fillRect(sx(tx) - 1.5, sy(ty + 0.84), 3, 0.13 * u);
    c.fillStyle = 'rgba(120,90,60,0.5)';
    c.fillRect(sx(tx - 0.2), sy(ty + 0.12), 0.4 * u, 2);
    c.strokeStyle = '#d9d2c4';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(sx(tx + 0.75), sy(far(tx + 0.75) + 0.2), 0.17 * u, 0, TAU);
    c.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI;
      c.beginPath();
      c.moveTo(sx(tx + 0.75) - Math.cos(a) * 0.17 * u, sy(far(tx + 0.75) + 0.2) - Math.sin(a) * 0.17 * u);
      c.lineTo(sx(tx + 0.75) + Math.cos(a) * 0.17 * u, sy(far(tx + 0.75) + 0.2) + Math.sin(a) * 0.17 * u);
      c.stroke();
    }
    // Torre de Collserola
    const cxw = 4.3;
    const cyw = far(cxw) - 0.02;
    c.fillStyle = '#eef1f2';
    c.fillRect(sx(cxw) - 1.6, sy(cyw + 0.95), 3.2, 0.95 * u);
    c.fillRect(sx(cxw) - 0.8, sy(cyw + 1.2), 1.6, 0.3 * u);
    c.fillStyle = '#cfd6da';
    c.fillRect(sx(cxw) - 0.075 * u, sy(cyw + 0.66), 0.15 * u, 0.2 * u);
    c.fillStyle = '#9aa5ac';
    for (let i = 0; i < 4; i++) c.fillRect(sx(cxw) - 0.075 * u, sy(cyw + 0.64 - i * 0.05), 0.15 * u, 1);
    c.strokeStyle = 'rgba(230,236,240,0.7)';
    c.lineWidth = 1;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(sx(cxw), sy(cyw + 0.62));
      c.lineTo(sx(cxw + s * 0.3), sy(cyw));
      c.stroke();
    }
    ridge(near, '#5f9a62', '#86b77c');
    // woods and villas on the near slopes
    for (let i = 0; i < 520; i++) {
      const x = 1 + rng() * 54;
      const y = rng() * near(x) * 0.92;
      c.fillStyle = rng() < 0.5 ? 'rgba(40,100,60,0.3)' : 'rgba(150,200,120,0.3)';
      c.beginPath();
      c.ellipse(sx(x), sy(y), (0.1 + rng() * 0.22) * u, (0.05 + rng() * 0.08) * u, 0, 0, TAU);
      c.fill();
    }
    for (let i = 0; i < 260; i++) {
      const x = 2 + rng() * 52;
      const y = rng() * rng() * near(x) * 0.8;
      c.fillStyle = rng() < 0.7 ? '#f3e7cf' : '#e8c9a0';
      const s = (0.04 + rng() * 0.05) * u;
      c.fillRect(sx(x), sy(y), s * 1.5, s);
      c.fillStyle = '#c9744c';
      c.fillRect(sx(x), sy(y) - s * 0.3, s * 1.5, s * 0.35);
    }
  },

  build() {
    const b = new Bake();
    const rng = mulberry(404);
    const object = new THREE.Group();
    const eix = new TexBake();
    const sp = new TexBake();
    const gl = new TexBake();
    const sail = new TexBake();

    // ----- the sea, beach and W Hotel -----
    const sea = seaMesh();
    object.add(sea.mesh);
    seafront(b, rng);
    b.add(G.rbox(2.75, 0.2, 1.5, 0.07, { base: true }), '#cfc3aa', { at: [2.1, Y0 - 0.08, -3.95], to: '#e6dcc6' });
    wHotel(b, sail, 2.05, -3.95);
    palm(b, 0.95, -3.45, 1.0, 31);
    palm(b, 3.0, -3.42, 1.1, 32);
    palm(b, 0.9, -4.4, 0.95, 33);

    // ----- Sagrada Familia with its crane -----
    const SX = 6.55;
    const SZ = -2.95;
    sagrada(b, sp, SX, SZ);
    const jib = crane(b, SX - 2.55, SZ + 1.05, 3.45);
    object.add(jib);
    // Placa de Gaudi: the pond that mirrors the facade, lawns and trees
    b.add(G.cyl(1, 1, 0.03, 28, { base: true }), '#6fae58', { at: [SX, Y0, -0.98], scale: [1.75, 1, 0.34] });
    b.add(G.cyl(1, 1, 0.02, 28, { base: true }), '#e6dcc6', { at: [SX, Y0 + 0.02, -0.98], scale: [1.2, 1, 0.22] });
    b.add(G.cyl(1, 1, 0.02, 28, { base: true }), '#3aa6cf', { at: [SX, Y0 + 0.028, -0.98], scale: [1.12, 1, 0.185], mat: 'paint' });
    for (const [x, z, s] of [[-1.5, -0.95, 0.8], [1.5, -0.98, 0.85], [-1.95, -1.25, 0.7], [2.0, -1.2, 0.72]]) plane(b, SX + x, z, s, Math.round(x * 10));
    bench(b, SX - 0.7, -0.62, 0);
    bench(b, SX + 0.7, -0.62, 0);

    // ----- Torre Glories -----
    const GX = 11.55;
    const GZ = -2.55;
    glories(b, gl, GX, GZ);
    for (let i = 0; i < 9; i++) {
      const a = -0.5 + (i / 8) * (Math.PI + 1.0);
      if (i === 4) continue;
      plane(b, GX + Math.cos(a) * 1.36, GZ + Math.sin(a) * 1.36, 0.62, i + 40);
    }
    fountain(b, 9.45, -1.15, 0.36, 3);

    // ----- Eixample -----
    const backX = [4.95, 7.7, 10.45, 13.2, 15.95, 18.7, 21.45, 24.2];
    backX.forEach((x, i) => eixBlock(eix, b, x, -6.02, 2.3, i + 1));
    eixBlock(eix, b, 17.55, -3.2, 2.3, 21);
    eixBlock(eix, b, 20.3, -3.2, 2.3, 22);
    eixBlock(eix, b, 23.05, -3.2, 2.3, 23);
    pedrera(b, 14.8, -2.75, rng);
    // streets
    const road = '#5b5e64';
    b.add(G.box(60, 0.008, 0.3, { base: true }), road, { at: [SHORE_X + 0.4 + 30, Y0, -4.62] });
    for (let i = 0; i < backX.length; i++) b.add(G.box(0.26, 0.008, 2.75, { base: true }), road, { at: [backX[i] + 1.375, Y0, -6.1] });
    for (const x of [16.175, 18.925, 21.675]) b.add(G.box(0.26, 0.008, 2.5, { base: true }), road, { at: [x, Y0, -3.25] });
    b.add(G.box(9, 0.008, 0.26, { base: true }), road, { at: [20.6, Y0, -1.85] });
    for (let x = 4.4; x < 26; x += 0.69) {
      if (Math.abs(x - SX) < 2.6 && false) continue;
      plane(b, x, -4.36, 0.5, Math.round(x * 7));
    }

    // ----- promenade and plaza dressing in the landmark zone -----
    for (const [x, s] of [[-8.6, 1.2], [-7.1, 1.3], [-5.5, 1.15], [-4.0, 1.3], [-1.4, 1.25], [0.3, 1.2], [1.9, 1.3], [3.75, 1.25]]) palm(b, x, -0.6, s, Math.round(x * 3 + 60));
    for (const z of [-1.9, -2.7, -5.1, -6.0, -6.9]) palm(b, 3.72, z, 1.1, Math.round(-z * 9));
    modernistaLamp(b, 4.45, -0.66, 0, 1);
    modernistaLamp(b, 8.75, -0.66, Math.PI, 2);
    modernistaLamp(b, 13.3, -0.72, Math.PI, 3);
    orangeTree(b, 10.15, -0.7, 0.95, 4, true);
    orangeTree(b, 12.75, -0.75, 0.95, 5, true);
    orangeTree(b, 9.15, -2.0, 0.9, 6);
    // right-hand park strip
    for (const [x, z, s] of [[16.3, -1.2, 1.3], [18.1, -0.95, 1.2], [19.9, -1.25, 1.35], [21.6, -1.0, 1.2]]) palm(b, x, z, s, Math.round(x * 5));
    for (const [x, z] of [[17.2, -0.8], [19.0, -1.35], [20.8, -0.75], [15.0, -0.85], [14.1, -1.05]]) orangeTree(b, x, z, 1, Math.round(x * 9), true);
    fountain(b, 17.3, -1.3, 0.34, 8);
    modernistaLamp(b, 16.0, -0.62, 0, 9);
    modernistaLamp(b, 19.5, -0.62, Math.PI, 10);

    // ----- street dressing beside the play area -----
    const sideXs = [-1.75, -3.25, -4.75, -6.25, -7.75, 14.75, 16.25, 17.75, 19.25, 20.75];
    sideXs.forEach((x, i) => {
      // grass median: palms and orange trees
      if (i % 2 === 0) palm(b, x, 4.5, 0.98, i + 80);
      else orangeTree(b, x, 4.5, 1, i + 90);
      // paved median: lamps, planters, benches
      if (i % 2 === 0) orangeTree(b, x, 7.5, 0.95, i + 100, true);
      else modernistaLamp(b, x, 7.5, x < 6 ? 0 : Math.PI, i + 110);
    });
    // near pavement
    for (const [x, z] of [[-2.6, 12.5], [-5.4, 12.6], [15.6, 12.5], [18.4, 12.6]]) palm(b, x, z, 1.05, Math.round(x * 13));
    modernistaLamp(b, -1.5, 12.45, 0, 20);
    modernistaLamp(b, 14.5, 12.45, Math.PI, 21);
    fountain(b, -3.95, 12.75, 0.4, 5);
    fountain(b, 16.95, 12.75, 0.4, 6);
    bench(b, -3.0, 12.4, 0);
    bench(b, 16.0, 12.4, 0);

    // ----- assemble -----
    object.add(b.build());
    const eixMesh = eix.build(new THREE.MeshStandardMaterial({ map: eixampleTex(), vertexColors: true, roughness: 0.92 }));
    object.add(eixMesh);
    object.add(sp.build(new THREE.MeshStandardMaterial({ map: spireTex(), vertexColors: true, roughness: 0.95 })));
    const gTex = gloriesTex();
    object.add(gl.build(new THREE.MeshStandardMaterial({
      map: gTex, vertexColors: true, roughness: 0.28, metalness: 0.2, emissive: new THREE.Color('#ffffff'), emissiveMap: gTex, emissiveIntensity: 0.16,
    })));
    object.add(sail.build(new THREE.MeshStandardMaterial({ map: sailTex(), vertexColors: true, roughness: 0.16, metalness: 0.3 })));

    // ----- things that move -----
    const boats = [
      [0.1, -2.75, 0.4, '#ffffff', '#2f6fc4', '#f2c230'],
      [-3.6, -4.3, -0.5, '#f4f1ea', '#d8452f', '#ffffff'],
      [-6.9, -3.1, 0.9, '#ffffff', '#2f7a5c', '#e8452f'],
      [-1.4, -5.9, 2.6, '#f4f1ea', '#2f6fc4', '#ffffff'],
      [1.9, -6.3, -0.2, '#ffffff', '#e8762c', '#ffffff'],
    ].map(([x, z, ry, hull, stripe, s2], i) => {
      const g = sailboat(hull, stripe, s2);
      g.position.set(x, Y0 + 0.005, z);
      g.rotation.y = ry;
      object.add(g);
      return { g, ph: i * 1.7 };
    });
    const gulls = new THREE.Group();
    {
      const gb = new Bake();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + (i % 2) * 0.4;
        const r = 1.0 + (i % 3) * 0.45;
        const y = (i % 3) * 0.22;
        for (const s of [-1, 1]) {
          gb.add(G.box(0.085, 0.008, 0.035), '#ffffff', { at: [Math.cos(a) * r + Math.cos(a) * s * 0.038, y + 0.012, Math.sin(a) * r + Math.sin(a) * s * 0.038], rot: [0, -a, s * 0.38] });
        }
        gb.add(G.box(0.02, 0.014, 0.07), '#eef0f2', { at: [Math.cos(a) * r, y, Math.sin(a) * r], rot: [0, -a, 0] });
      }
      gulls.add(gb.build({ castShadow: false }));
      gulls.position.set(0.4, 2.3, -2.9);
      object.add(gulls);
    }

    return {
      object,
      update(t) {
        sea.map.offset.set(t * 0.014, t * 0.008);
        jib.rotation.y = 0.18 + Math.sin(t * 0.13) * 0.42;
        for (const o of boats) {
          o.g.rotation.z = Math.sin(t * 1.1 + o.ph) * 0.06;
          o.g.position.y = Y0 + 0.008 + Math.sin(t * 1.4 + o.ph) * 0.012;
        }
        gulls.rotation.y = t * 0.22;
        gulls.position.y = 2.3 + Math.sin(t * 0.5) * 0.12;
      },
    };
  },
};
