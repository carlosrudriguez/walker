// Barcelona: brilliant Mediterranean midday. The beach and the W Hotel on the
// far left; the Gothic Quarter (the Cathedral, Carrer del Bisbe and its bridge,
// Placa Reial) by the sea; the Sagrada Familia in the middle; Casa Batllo and
// Casa Amatller on Passeig de Gracia with La Pedrera beside them; Torre Glories
// behind; Park Guell's gatehouses and dragon stair on the right; Eixample blocks
// with courtyards at the back and Collserola on the horizon.
// La Rambla runs through the playing field as a promenade (see field()).

import { language, t } from '../../i18n.js';
import { THREE, Bake, G, PROPS, canvasTex, mulberry } from '../kit.js';
import { mergeGeometries } from '../../../vendor/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../../../vendor/RoundedBoxGeometry.js';
import { PAVE_H } from '../ground.js';
import { CENTER } from '../../world.js';

const TAU = Math.PI * 2;
const Y0 = PAVE_H;
const SHORE_X = 0.45; // the quay: sea to the left of it, city to the right
const PROM_Z = -0.82; // sea wall between the promenade and the beach

const shoreZ = (x) => -2.0 + 0.13 * Math.sin(x * 0.8 + 0.4) + 0.05 * Math.sin(x * 2.3 + 1);

// ---------- small helpers ----------

// A rounded box with a single bevel step: 108 triangles instead of the kit's 588.
function rb(w, h, d, r = 0.03, o) {
  const g = new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2, h / 2, d / 2));
  if (o && o.base) g.translate(0, h / 2, 0);
  return g;
}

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

// Eixample facade atlas: two styles side by side, each 4 bays wide (style A in
// u 0..0.5, style B, modernista with a glazed tribune and arched windows, in
// u 0.5..1). Bands from the bottom: shop floor, five balcony floors, cornice,
// blank party wall. Drawn pale so vertex colours tint it.
function eixampleTex() {
  const tex = canvasTex(512, 512, (c, W, H) => {
    const rng = mulberry(71);
    c.fillStyle = '#fbf8f0';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 1200; i++) {
      c.fillStyle = `rgba(130,95,55,${rng() * 0.05})`;
      c.fillRect(rng() * W, rng() * H, 3 + rng() * 12, 2 + rng() * 5);
    }
    const shutA = ['#5c8c70', '#7b6a58', '#4c7c8c', '#8c4d3c', '#5c8c70'];
    const shutB = ['#3f6f5a', '#6d8f4a', '#a0583c', '#4c6f8c'];
    const awn = ['#c9452f', '#2f7a5c', '#e2a93a', '#3f6fa8', '#8a3f6a', '#c9452f', '#2f7a5c', '#e2a93a'];
    for (let st = 0; st < 2; st++) {
      const ox = st * 256;
      const shut = st ? shutB : shutA;
      for (let f = 0; f < 6; f++) {
        const y0 = H - (f + 1) * 64;
        for (let k = 0; k < 4; k++) {
          const x0 = ox + k * 64;
          if (f === 0) {
            c.fillStyle = 'rgba(150,112,70,0.30)';
            c.fillRect(x0, y0, 64, 64);
            c.fillStyle = 'rgba(90,60,30,0.2)';
            for (let j = 1; j < 4; j++) c.fillRect(x0, y0 + j * 16, 64, 1.5);
            const door = k === (st ? 1 : 2);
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
              c.fillStyle = 'rgba(200,160,90,0.8)';
              c.fillRect(x0 + 20, y0 + 22, 24, 3);
            } else {
              c.fillStyle = 'rgba(255,214,150,0.35)';
              c.fillRect(x0 + 15, y0 + 34, 34, 30);
              c.fillStyle = 'rgba(200,225,238,0.4)';
              c.fillRect(x0 + 15, y0 + 34, 34, 10);
              c.fillStyle = awn[st * 4 + k];
              c.fillRect(x0 + 7, y0 + 22, 50, 10);
              c.fillStyle = 'rgba(255,255,255,0.75)';
              for (let s2 = 0; s2 < 5; s2++) c.fillRect(x0 + 12 + s2 * 10, y0 + 22, 5, 10);
              c.fillStyle = 'rgba(0,0,0,0.25)';
              c.fillRect(x0 + 7, y0 + 32, 50, 3);
            }
            continue;
          }
          // style B: a glazed tribune across the first floor
          if (st && f === 1 && (k === 1 || k === 2)) {
            if (k === 1) {
              c.fillStyle = 'rgba(110,80,50,0.55)';
              c.fillRect(x0 + 6, y0 + 4, 116, 58);
              c.fillStyle = '#3c5064';
              c.fillRect(x0 + 10, y0 + 10, 108, 44);
              c.fillStyle = 'rgba(190,225,240,0.45)';
              c.fillRect(x0 + 10, y0 + 10, 108, 12);
              c.fillStyle = 'rgba(255,250,235,0.95)';
              for (let i = 0; i <= 6; i++) c.fillRect(x0 + 10 + i * 18 - 1.5, y0 + 10, 3, 44);
              c.fillRect(x0 + 10, y0 + 24, 108, 2);
              const tiles = ['#3f8fa8', '#e2a93a', '#5c9a5a', '#c9452f'];
              for (let i = 0; i < 18; i++) {
                c.fillStyle = tiles[i % 4];
                c.fillRect(x0 + 8 + i * 6.3, y0 + 4, 5, 4);
              }
            }
            continue;
          }
          const ww = 24;
          const wh = 42;
          const wx = x0 + 20;
          const wy = y0 + 9;
          c.fillStyle = 'rgba(255,255,255,0.95)';
          c.fillRect(wx - 4, wy - 4, ww + 8, wh + 5);
          if (st) {
            c.beginPath();
            c.ellipse(wx + ww / 2, wy - 2, ww / 2 + 6, 8, 0, Math.PI, 0);
            c.fill();
            c.fillStyle = 'rgba(160,110,70,0.35)';
            c.beginPath();
            c.ellipse(wx + ww / 2, wy - 4, 6, 4, 0, 0, Math.PI * 2);
            c.fill();
          } else {
            c.fillStyle = 'rgba(120,88,55,0.4)';
            c.fillRect(wx - 6, wy - 7, ww + 12, 3);
          }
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
          // balcony: slab, iron railing, shadow under; a few flower pots
          const bx = f === 1 ? x0 : wx - 13;
          const bw = f === 1 ? 64 : ww + 26;
          c.fillStyle = 'rgba(96,70,52,0.24)';
          c.fillRect(bx, wy + wh + 5, bw, 6);
          c.fillStyle = f === 1 ? 'rgba(235,225,205,1)' : 'rgba(70,52,42,0.85)';
          c.fillRect(bx, wy + wh + 1, bw, 4);
          c.fillStyle = 'rgba(32,28,28,0.85)';
          c.fillRect(bx, wy + wh - 13, bw, 1.6);
          if (st) {
            c.strokeStyle = 'rgba(32,28,28,0.8)';
            c.lineWidth = 1.2;
            for (let x = bx + 4; x < bx + bw - 2; x += 8) {
              c.beginPath();
              c.arc(x, wy + wh - 7, 3.2, 0, Math.PI * 2);
              c.stroke();
            }
          } else {
            for (let x = bx; x < bx + bw; x += 4) c.fillRect(x, wy + wh - 13, 1.2, 14);
          }
          if (rng() < 0.4) {
            for (let i = 0; i < 3; i++) {
              c.fillStyle = '#b8643c';
              c.fillRect(bx + 4 + i * 8 + rng() * 4, wy + wh - 6, 5, 6);
              c.fillStyle = rng() < 0.5 ? '#d8452f' : '#4c9a5a';
              c.beginPath();
              c.arc(bx + 6.5 + i * 8, wy + wh - 8, 3.5, 0, Math.PI * 2);
              c.fill();
            }
          }
        }
        c.fillStyle = 'rgba(130,100,65,0.28)';
        c.fillRect(ox, y0 + 62, 256, 2);
      }
      // cornice band
      const cy = H - 7 * 64;
      c.fillStyle = '#fffdf6';
      c.fillRect(ox, cy, 256, 64);
      c.fillStyle = 'rgba(120,90,55,0.35)';
      c.fillRect(ox, cy + 50, 256, 14);
      c.fillRect(ox, cy + 20, 256, 4);
      c.fillStyle = 'rgba(120,90,55,0.5)';
      if (st) {
        for (let x = ox + 8; x < ox + 256; x += 32) {
          c.beginPath();
          c.ellipse(x + 8, cy + 38, 9, 7, 0, 0, Math.PI * 2);
          c.fill();
        }
      } else {
        for (let x = ox + 4; x < ox + 256; x += 16) c.fillRect(x, cy + 30, 8, 16);
      }
    }
    // blank party wall
    c.fillStyle = '#f1e9da';
    c.fillRect(0, 0, W, 64);
    for (let i = 0; i < 70; i++) {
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
    b.add(rb(0.34 * s, 0.16 * s, 0.34 * s, 0.03, { base: true }), '#c9744c', { at: [x, y, z], to: '#de8f62' });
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


const TILES = ['#2f6fc4', '#39a9c9', '#f4f1e8', '#f2c230', '#e8762c', '#4c9a5a', '#f4f1e8', '#2f6fc4'];

// Passeig de Gracia style lamp: a white trencadis bench with a wrought-iron crook above.
function modernistaLamp(b, x, z, rot = 0, seed = 1) {
  const r = mulberry(seed * 29 + 5);
  const cs = Math.cos(rot);
  const sn = Math.sin(rot);
  const P = (dx, dy, dz = 0) => [x + dx * cs + dz * sn, Y0 + dy, z - dx * sn + dz * cs];
  const iron = '#2a3038';
  b.add(rb(0.56, 0.13, 0.22, 0.06, { base: true }), '#f3eee4', { at: P(0, 0, 0), rot: [0, rot, 0], to: '#ffffff' });
  b.add(rb(0.2, 0.3, 0.2, 0.07, { base: true }), '#f3eee4', { at: P(0, 0, 0), rot: [0, rot, 0], to: '#ffffff' });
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
  const style = o.style !== undefined ? o.style : rng() < 0.45 ? 1 : 0;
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
    const u0 = style * 0.5 + Math.floor(rng() * Math.max(1, 5 - bays)) / 8;
    edges.push({ u0, u1: u0 + bays / 8, v0: kinds[i] === 'court' ? 1 / 8 : 0, v1: (floors + 1) / 8 });
  }
  tb.add(wallGeo(pts, y0, y0 + H, edges), { color: shade(wall, 0.84), to: wall });
  // balcony slabs on the street fronts, so the floors cast real shadow lines
  for (let i = 0; i < n; i++) {
    if (kinds[i] !== 'street') continue;
    const a = pts[i];
    const c = pts[(i + 1) % n];
    const dx = c[0] - a[0];
    const dz = c[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.15) continue;
    const nx = -dz / len;
    const nz = dx / len;
    const ang = -Math.atan2(dz, dx);
    for (let f = 1; f <= floors; f++) {
      b.add(G.box(len - 0.03, 0.012, 0.04), '#efe4cf', { at: [(a[0] + c[0]) / 2 + nx * 0.02, y0 + f * FLOOR_H + 0.045, (a[1] + c[1]) / 2 + nz * 0.02], rot: [0, ang, 0] });
    }
  }
  const out = offsetPoly(pts, 0.022);
  const corn = out.map((p, i) => {
    const q = out[(i + 1) % n];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return { u0: style * 0.5, u1: style * 0.5 + Math.max(0.125, Math.round(len / 0.27) / 8), v0: 6.05 / 8, v1: 6.95 / 8 };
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
  b.add(rb(q * 0.9, 0.24, q * 0.7, 0.03, { base: true }), '#e9dcc2', { at: [cx - q * 0.4, Y0, cz - q * 0.45] });
  b.add(G.box(q * 0.8, 0.02, q * 0.6, { base: true }), '#b9694a', { at: [cx - q * 0.4, Y0 + 0.24, cz - q * 0.45] });
  for (let i = 0; i < 4; i++) {
    const s = 0.6 + rng() * 0.35;
    tree(b, cx + (rng() - 0.3) * q * 1.2, cz + (rng() - 0.2) * q * 1.2, s, seed * 7 + i, true);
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
  A(rb(4.9, 0.1, 3.5, 0.04, { base: true }), '#dccba6', { at: [-0.15, 0, 0.02] });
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
      A(G.box(0.09, 1.2, 0.1, { base: true }), st0, { at: [x, 0.1, s * 0.84], to: st1 });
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
      A(G.box(0.07, wallH + 0.12, 0.08, { base: true }), old0, { at: [x + sx * (w / 2 + 0.02), 0.1, fz + 0.2], to: old1 });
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
  A(G.box(0.085, 0.56, 0.085, { base: true }), '#fffaf0', { at: [0, jy + 0.0, 0], mat: 'paint' });
  A(G.box(0.42, 0.085, 0.085), '#fffaf0', { at: [0, jy + 0.34, 0], mat: 'paint' });
  A(G.box(0.085, 0.085, 0.42), '#fffaf0', { at: [0, jy + 0.34, 0], mat: 'paint' });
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
  b.add(rb(0.42, 0.1, 0.42, 0.03, { base: true }), '#b9b3a6', { at: [x, Y0, z] });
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
  j.add(rb(0.2, 0.12, 0.2, 0.02, { base: true }), yel, { at: [0, 0.06, 0], mat: 'paint' });
  j.add(rb(0.13, 0.14, 0.13, 0.02), '#fdfaf0', { at: [0.1, 0.02, 0.15], mat: 'paint' });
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
  j.add(rb(0.26, 0.18, 0.16, 0.02), '#9c9a94', { at: [-CL + 0.16, 0.1, 0], mat: 'paint' });
  // trolley, rope and hook block
  const tx = L * 0.63;
  j.add(G.box(0.1, 0.03, 0.12), '#3a4048', { at: [tx, 0.18, 0], mat: 'paint' });
  strut(j, [tx, 0.18, 0], [tx, -0.82, 0], 0.004, '#3a4048', 'paint');
  j.add(rb(0.06, 0.08, 0.04, 0.012), '#d8452f', { at: [tx, -0.84, 0], mat: 'paint' });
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
  b.add(rb(0.3, 0.2, 0.08, 0.02, { base: true }), '#1d2c40', { at: [x, Y0 + 0.05, z + R], mat: 'glass' });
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
  b.add(rb(2.05, 0.2, 0.95, 0.04, { base: true }), '#e9ecef', { at: [x - 0.12, y, z], to: '#ffffff' });
  b.add(G.box(1.96, 0.08, 0.02), '#2f4f6c', { at: [x - 0.12, y + 0.1, z + 0.476], mat: 'glass' });
  b.add(rb(0.9, 0.12, 0.7, 0.03, { base: true }), '#f4f5f6', { at: [x - 0.6, y + 0.2, z] });
  // silver spine up the straight edge, roof plant
  b.add(rb(0.07, H + 0.06, 0.56, 0.02, { base: true }), '#dfe7ee', { at: [x + w / 2 + 0.005, y + 0.2, z], mat: 'paint' });
  b.add(rb(0.16, 0.08, 0.36, 0.02, { base: true }), '#dfe7ee', { at: [x + w / 2 - 0.1, y + 0.2 + H, z], mat: 'paint' });
  // pool deck
  b.add(rb(0.62, 0.03, 0.34, 0.02, { base: true }), '#c9a77a', { at: [x - 0.75, y, z + 0.78] });
  b.add(rb(0.46, 0.02, 0.2, 0.04, { base: true }), '#39b8d6', { at: [x - 0.75, y + 0.025, z + 0.78], mat: 'paint' });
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

function seafront(b, rng, wx, wz) {
  // sea wall along the promenade, and the quay running back from it
  b.add(rb(64, 0.09, 0.1, 0.03, { base: true }), '#efe6d2', { at: [SHORE_X - 32 + 0.05, Y0, PROM_Z] });
  b.add(rb(0.12, 0.1, 2.3, 0.03, { base: true }), '#e2d7c0', { at: [SHORE_X + 0.04, Y0, -3.25] });
  b.add(rb(0.12, 0.1, 1.24, 0.03, { base: true }), '#e2d7c0', { at: [SHORE_X + 0.04, Y0, -1.4] });
  b.add(rb(0.12, 0.1, 1.5, 0.03, { base: true }), '#e2d7c0', { at: [SHORE_X + 0.04, Y0, -6.6] });
  // sand, damp sand and foam
  const front = () => PROM_Z - 0.04;
  b.add(ribbonGeo(front, shoreZ, -62, SHORE_X, 0.35, Y0 + 0.014), '#f0d79a');
  b.add(ribbonGeo((x) => shoreZ(x) + 0.16, (x) => shoreZ(x) - 0.03, -62, SHORE_X, 0.35, Y0 + 0.016), '#dcbf84');
  b.add(ribbonGeo((x) => shoreZ(x) - 0.01, (x) => shoreZ(x) - 0.07 - 0.02 * Math.sin(x * 5), -62, SHORE_X, 0.2, Y0 + 0.018), '#ffffff');
  // parasols and sunbeds
  const cols = ['#e8452f', '#f2c230', '#ffffff', '#2f8fc9', '#35b0a0', '#f08a3a'];
  for (let x = -11.6; x < SHORE_X - 0.35; x += 0.62) {
    if (rng() < 0.22 || Math.abs(x + 2.7) < 0.5) continue;
    const px = x + rng() * 0.25;
    const pz = -1.25 - rng() * 0.42;
    const c1 = cols[Math.floor(rng() * cols.length)];
    const c2 = rng() < 0.5 ? '#ffffff' : c1;
    b.add(G.cyl(0.008, 0.008, 0.3, 4, { base: true }), '#f4f1ea', { at: [px, Y0, pz], rot: [0, 0, 0.08] });
    b.add(G.cone(0.17, 0.07, 10, { base: true }), c1, { at: [px - 0.02, Y0 + 0.27, pz], rot: [0, 0, 0.08] });
    b.add(G.cone(0.1, 0.045, 10, { base: true }), c2, { at: [px - 0.023, Y0 + 0.3, pz], rot: [0, 0, 0.08] });
    for (const s of [-1, 1]) {
      b.add(G.box(0.06, 0.025, 0.17, { base: true }), s > 0 ? '#ffffff' : cols[Math.floor(rng() * cols.length)], { at: [px + s * 0.07, Y0 + 0.014, pz + 0.14] });
    }
    if (rng() < 0.3) b.add(G.box(0.16, 0.004, 0.09, { base: true }), cols[Math.floor(rng() * cols.length)], { at: [px + 0.2, Y0 + 0.016, pz - 0.12], rot: [0, rng(), 0] });
  }
  // chiringuito
  const hx = -2.7;
  const hz = -1.08;
  b.add(rb(0.62, 0.26, 0.36, 0.02, { base: true }), '#b9824e', { at: [hx, Y0 + 0.014, hz], to: '#d9a66a' });
  b.add(G.box(0.66, 0.03, 0.14), '#f4f1ea', { at: [hx, Y0 + 0.2, hz + 0.2] });
  b.add(G.pyramid(0.86, 0.22, 0.6), '#d9bd7a', { at: [hx, Y0 + 0.27, hz], to: '#f0dca0', mat: 'flat' });
  // rocks of the breakwater round the hotel's spit
  for (let i = 0; i < 30; i++) {
    const a = Math.PI * 0.5 + rng() * Math.PI;
    const rr = 0.72 + rng() * 0.25;
    const s = 0.08 + rng() * 0.1;
    b.add(G.ico(s, 0), rng() < 0.5 ? '#a89c88' : '#8f8676', {
      at: [wx - 1.0 + Math.cos(a) * rr * 0.5, Y0 + 0.03 + rng() * 0.05, wz + Math.sin(a) * rr], scale: [1.3, 0.7, 1], rot: [rng(), rng() * 3, rng()], mat: 'flat',
    });
  }
  // swimming-zone buoys
  for (let x = -9; x < -0.4; x += 0.45) b.add(G.sphere(0.028, 6, 4), (Math.round(x / 0.45) % 2) ? '#f2c230' : '#e8452f', { at: [x, Y0 + 0.02, -2.72 + 0.05 * Math.sin(x)], mat: 'paint' });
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
      b.add(G.box(0.13, 0.06, 0.03), '#3a3d40', { at: [cx + p[0] * 1.012, y + 0.12, cz + p[1] * 1.012], rot: [0, -ang, 0], mat: 'metal' });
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

// ---------- the landmark atlas ----------
// One 1024 px canvas for the newer heroes (Casa Batllo, Casa Amatller, the
// Cathedral, the Gothic Quarter, Placa Reial, Park Guell), so that they all
// share a single material. Regions are [x, y, w, h] in canvas pixels; holes in
// the openwork spires are cut out of the alpha.
const AT = 1024;
const REG = {
  bat: [0, 0, 256, 512],
  ama: [256, 0, 128, 256],
  cath: [384, 0, 384, 384],
  trac: [768, 0, 256, 256],
  goth: [0, 512, 256, 256],
  real: [256, 512, 256, 256],
  brdg: [512, 512, 128, 128],
  tren: [640, 512, 128, 128],
  guell: [768, 512, 128, 128],
  scale: [896, 512, 128, 128],
  chk: [896, 640, 128, 128],
};

// The part [fu0..fu1] x [fv0..fv1] of a region, in UV space (v up).
function reg(name, fu0 = 0, fu1 = 1, fv0 = 0, fv1 = 1) {
  const [x, y, w, h] = REG[name];
  const e = 1.5;
  const u0 = (x + e) / AT;
  const u1 = (x + w - e) / AT;
  const vt = 1 - (y + e) / AT;
  const vb = 1 - (y + h - e) / AT;
  return [u0 + (u1 - u0) * fu0, u0 + (u1 - u0) * fu1, vb + (vt - vb) * fv0, vb + (vt - vb) * fv1];
}

// Stretch whatever UVs a geometry has over an atlas rect.
function fitUV(geo, rect) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const uv = g.attributes.uv;
  let mu = Infinity;
  let Mu = -Infinity;
  let mv = Infinity;
  let Mv = -Infinity;
  for (let i = 0; i < uv.count; i++) {
    mu = Math.min(mu, uv.getX(i));
    Mu = Math.max(Mu, uv.getX(i));
    mv = Math.min(mv, uv.getY(i));
    Mv = Math.max(Mv, uv.getY(i));
  }
  const su = (rect[1] - rect[0]) / Math.max(1e-6, Mu - mu);
  const sv = (rect[3] - rect[2]) / Math.max(1e-6, Mv - mv);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, rect[0] + (uv.getX(i) - mu) * su, rect[2] + (uv.getY(i) - mv) * sv);
  return g;
}

// A textured wall quad from ground point (x0, z0) to (x1, z1), seen from the
// side where that runs left to right.
function twall(tb, name, x0, z0, x1, z1, y0, h, color, sub = [0, 1, 0, 1]) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const g = new THREE.PlaneGeometry(len, h);
  g.translate(0, h / 2, 0);
  tb.add(fitUV(g, reg(name, ...sub)), { at: [(x0 + x1) / 2, y0, (z0 + z1) / 2], rot: [0, -Math.atan2(z1 - z0, x1 - x0), 0], color });
}

function shapeGeo(pts) {
  return new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
}

function atlasTex() {
  const tex = canvasTex(AT, AT, (c) => {
    const rng = mulberry(1882);
    const region = (name, fn) => {
      const [x, y, w, h] = REG[name];
      c.save();
      c.translate(x, y);
      c.beginPath();
      c.rect(0, 0, w, h);
      c.clip();
      fn(w, h);
      c.restore();
    };
    const grit = (w, h, n, a) => {
      for (let i = 0; i < n; i++) {
        c.fillStyle = `rgba(110,85,55,${rng() * a})`;
        c.fillRect(rng() * w, rng() * h, 2 + rng() * 8, 1 + rng() * 4);
      }
    };
    const ashlar = (w, h, rowH, a) => {
      c.fillStyle = `rgba(90,70,45,${a})`;
      for (let y = 0, k = 0; y < h; y += rowH, k++) {
        c.fillRect(0, y, w, 1);
        for (let x = (k % 2) * rowH; x < w; x += rowH * 2) c.fillRect(x, y, 1, rowH);
      }
    };
    const pointed = (cx, by, w, h) => {
      c.beginPath();
      c.moveTo(cx - w / 2, by);
      c.lineTo(cx - w / 2, by - h + w * 0.7);
      c.quadraticCurveTo(cx - w / 2, by - h + w * 0.1, cx, by - h);
      c.quadraticCurveTo(cx + w / 2, by - h + w * 0.1, cx + w / 2, by - h + w * 0.7);
      c.lineTo(cx + w / 2, by);
      c.closePath();
    };
    const shards = (w, h, n, pal, s0, s1, a0 = 0.9) => {
      for (let i = 0; i < n; i++) {
        const x = rng() * w;
        const y = rng() * h;
        const s = s0 + rng() * (s1 - s0);
        c.fillStyle = pal[Math.floor(rng() * pal.length)];
        c.globalAlpha = a0 * (0.6 + rng() * 0.4);
        c.beginPath();
        const k = 3 + Math.floor(rng() * 3);
        const a = rng() * TAU;
        for (let j = 0; j < k; j++) {
          const t = a + (j / k) * TAU + rng() * 0.6;
          c.lineTo(x + Math.cos(t) * s * (0.6 + rng() * 0.5), y + Math.sin(t) * s * (0.6 + rng() * 0.5));
        }
        c.fill();
      }
      c.globalAlpha = 1;
    };

    // ---- Casa Batllo: mosaic and discs above, sandstone bones below ----
    region('bat', (w, h) => {
      const base = h * 0.72;
      const g = c.createLinearGradient(0, 0, 0, base);
      g.addColorStop(0, '#7fb6cf');
      g.addColorStop(0.5, '#a9d2d2');
      g.addColorStop(1, '#cfe2d8');
      c.fillStyle = g;
      c.fillRect(0, 0, w, base);
      shards(w, base, 3600, ['#2f5fb0', '#3d7fc5', '#5aa7d6', '#7fd0d4', '#4faa8a', '#8cc98a', '#e2b25a', '#9a84c8', '#2f8f9a', '#f2f2ea'], 2, 5, 0.85);
      for (let i = 0; i < 90; i++) {
        const x = rng() * w;
        const y = rng() * base * 0.97;
        const r = 4 + rng() * 4;
        c.fillStyle = ['#e88a3a', '#5fb38a', '#3d6fb5', '#d9c24a', '#c9506a'][Math.floor(rng() * 5)];
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.8)';
        c.lineWidth = 1.2;
        c.stroke();
      }
      // windows, smaller as they rise
      const floors = [[0.4, 48], [0.53, 42], [0.66, 36], [0.78, 30]];
      for (const [v, wh] of floors) {
        for (const u of [0.2, 0.5, 0.8]) {
          const x = u * w;
          const y = h * (1 - v);
          const ww = 30;
          c.fillStyle = '#f6f0e2';
          c.beginPath();
          c.ellipse(x, y - wh + 12, ww / 2 + 5, 15, 0, Math.PI, 0);
          c.rect(x - ww / 2 - 5, y - wh + 12, ww + 10, wh - 10);
          c.fill();
          c.fillStyle = '#2b3542';
          c.beginPath();
          c.ellipse(x, y - wh + 13, ww / 2, 11, 0, Math.PI, 0);
          c.rect(x - ww / 2, y - wh + 13, ww, wh - 13);
          c.fill();
          c.fillStyle = 'rgba(170,215,235,0.35)';
          c.fillRect(x - ww / 2, y - wh + 12, ww, 8);
          c.fillStyle = 'rgba(255,255,255,0.7)';
          c.fillRect(x - 1, y - wh + 4, 2, wh - 4);
        }
      }
      // attic oval windows
      for (const u of [0.32, 0.68]) {
        c.fillStyle = '#f6f0e2';
        c.beginPath();
        c.ellipse(u * w, h * 0.1, 14, 10, 0, 0, TAU);
        c.fill();
        c.fillStyle = '#2b3542';
        c.beginPath();
        c.ellipse(u * w, h * 0.1, 10, 7, 0, 0, TAU);
        c.fill();
      }
      // sandstone base with the great bone gallery and the ground-floor openings
      const sg = c.createLinearGradient(0, base, 0, h);
      sg.addColorStop(0, '#e6d6b6');
      sg.addColorStop(1, '#cdb894');
      c.fillStyle = sg;
      c.fillRect(0, base, w, h - base);
      c.fillStyle = 'rgba(120,95,60,0.15)';
      for (let y = base + 8; y < h; y += 10) c.fillRect(0, y, w, 1);
      const gy = base + 10;
      const gh = (h - base) * 0.48;
      c.fillStyle = '#34404e';
      c.beginPath();
      c.moveTo(14, gy + gh);
      for (let x = 14; x <= w - 14; x += 6) c.lineTo(x, gy + 8 - 7 * Math.sin(((x - 14) / (w - 28)) * Math.PI * 3));
      c.lineTo(w - 14, gy + gh);
      c.closePath();
      c.fill();
      c.strokeStyle = 'rgba(214,176,110,0.8)';
      c.lineWidth = 1.5;
      for (let i = 0; i < 9; i++) {
        c.beginPath();
        c.arc(20 + i * 27, gy + 22, 11, 0, TAU);
        c.stroke();
      }
      for (let i = 0; i < 26; i++) {
        c.fillStyle = ['#e88a3a', '#3d6fb5', '#5fb38a', '#d9c24a'][i % 4];
        c.globalAlpha = 0.8;
        c.beginPath();
        c.arc(16 + rng() * (w - 32), gy + 10 + rng() * (gh - 18), 3, 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
      c.strokeStyle = 'rgba(120,95,60,0.4)';
      c.lineWidth = 2;
      c.beginPath();
      for (let x = 0; x <= w; x += 4) c.lineTo(x, base + 3 * Math.sin((x / w) * Math.PI * 4));
      c.stroke();
      const fy = gy + gh + 8;
      for (const u of [0.17, 0.5, 0.83]) {
        c.fillStyle = '#2f3843';
        c.beginPath();
        c.ellipse(u * w, fy + 16, 30, 18, 0, Math.PI, 0);
        c.rect(u * w - 30, fy + 16, 60, h - fy - 16);
        c.fill();
        c.fillStyle = 'rgba(255,210,140,0.3)';
        c.fillRect(u * w - 26, h - 26, 52, 26);
      }
    });

    // ---- Casa Amatller: pink sgraffito, gothic windows, a glazed stepped gable ----
    region('ama', (w, h) => {
      const gTop = h * (0.3 / 1.8);
      c.fillStyle = '#f3dccd';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(200,120,110,0.35)';
      c.lineWidth = 1;
      for (let y = gTop + 6; y < h * 0.82; y += 12) {
        for (let x = 6; x < w; x += 12) {
          c.beginPath();
          c.arc(x, y, 3, 0, TAU);
          c.stroke();
        }
      }
      // ceramic gable: red and gold lozenges
      for (let y = 0; y < gTop + 6; y += 8) {
        for (let x = 0; x < w; x += 8) {
          c.fillStyle = ((x + y) / 8) % 2 ? '#c9452f' : '#e9b730';
          c.beginPath();
          c.moveTo(x + 4, y);
          c.lineTo(x + 8, y + 4);
          c.lineTo(x + 4, y + 8);
          c.lineTo(x, y + 4);
          c.fill();
        }
      }
      c.fillStyle = '#f7efe2';
      c.fillRect(0, gTop + 4, w, 4);
      for (let f = 0; f < 4; f++) {
        const y = gTop + 18 + f * 34;
        for (const u of f === 0 ? [0.5] : [0.25, 0.5, 0.75]) {
          const x = u * w;
          c.fillStyle = '#efe6d6';
          c.fillRect(x - 10, y - 2, 20, 28);
          c.fillStyle = '#2f3640';
          pointed(x, y + 24, 14, 24);
          c.fill();
          c.fillStyle = 'rgba(255,255,255,0.75)';
          c.fillRect(x - 0.75, y + 4, 1.5, 20);
        }
        if (f === 0) {
          // the oriel on the first floor
          c.fillStyle = '#d9c6a8';
          c.fillRect(w * 0.12, y - 2, w * 0.76, 30);
          c.fillStyle = '#33404c';
          for (let i = 0; i < 4; i++) c.fillRect(w * 0.16 + i * w * 0.18, y + 4, w * 0.12, 18);
        }
      }
      const by = h * 0.82;
      c.fillStyle = '#ddc9a8';
      c.fillRect(0, by, w, h - by);
      c.fillStyle = '#3b2e26';
      for (const u of [0.28, 0.72]) {
        c.beginPath();
        c.ellipse(u * w, by + 14, 16, 10, 0, Math.PI, 0);
        c.rect(u * w - 16, by + 14, 32, h - by - 14);
        c.fill();
      }
    });

    // ---- the Cathedral facade (1.7 wide, 1.62 high to the gable) ----
    region('cath', (w, h) => {
      const X = (u) => ((u + 0.85) / 1.7) * w;
      const Y = (v) => ((1.62 - v) / 1.62) * h;
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#efe8da');
      g.addColorStop(1, '#d8cdb6');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      ashlar(w, h, 9, 0.12);
      grit(w, h, 500, 0.08);
      // blind arcading under the cornice and across the gable
      c.strokeStyle = 'rgba(110,90,62,0.55)';
      c.lineWidth = 1.5;
      for (let u = -0.8; u < 0.8; u += 0.075) {
        pointed(X(u + 0.035), Y(1.05), 9, 22);
        c.stroke();
      }
      c.fillStyle = 'rgba(110,90,62,0.35)';
      c.fillRect(0, Y(1.17), w, 4);
      c.fillRect(0, Y(0.5), w, 3);
      // side bays: tall lancets
      for (const s of [-1, 1]) {
        for (const u of [0.48, 0.66]) {
          c.fillStyle = '#323a4a';
          pointed(X(s * u), Y(0.6), 13, 70);
          c.fill();
          c.strokeStyle = 'rgba(230,220,200,0.8)';
          c.lineWidth = 1.2;
          c.beginPath();
          c.moveTo(X(s * u), Y(0.6));
          c.lineTo(X(s * u), Y(0.6) - 60);
          c.stroke();
        }
        c.fillStyle = '#3b2e26';
        pointed(X(s * 0.57), Y(0), 18, 42);
        c.fill();
      }
      // great portal with archivolts and statues in the jambs
      const px = X(0);
      const pw = X(0.24) - X(-0.24);
      for (let k = 0; k < 5; k++) {
        c.fillStyle = k % 2 ? '#cfc2a6' : '#b9ab8f';
        pointed(px, Y(0), pw - k * 9, Y(0) - Y(0.82) - k * 5);
        c.fill();
      }
      c.fillStyle = '#c9bc9f';
      pointed(px, Y(0.38), pw - 45, Y(0.38) - Y(0.7));
      c.fill();
      for (let i = 0; i < 5; i++) {
        c.fillStyle = 'rgba(120,96,64,0.6)';
        c.fillRect(px - 8 - i * 7, Y(0.62) + 8, 4, 10);
      }
      c.fillStyle = '#3a2c22';
      c.fillRect(px - pw / 2 + 24, Y(0.38), pw - 48, Y(0) - Y(0.38));
      c.fillStyle = '#d8ccb2';
      c.fillRect(px - 2, Y(0.38), 4, Y(0) - Y(0.38));
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          c.fillStyle = '#e8dfcc';
          c.fillRect(px + s * (pw / 2 - 8 - i * 6) - 2, Y(0.36), 4, 16);
          c.beginPath();
          c.arc(px + s * (pw / 2 - 8 - i * 6), Y(0.36) - 3, 2.5, 0, TAU);
          c.fill();
        }
      }
      // great window over the portal
      c.fillStyle = '#2e3d5c';
      pointed(px, Y(0.9), 52, Y(0.9) - Y(1.36));
      c.fill();
      c.strokeStyle = '#e6dcc6';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(px, Y(0.9));
      c.lineTo(px, Y(1.22));
      c.moveTo(px - 13, Y(0.9));
      c.lineTo(px - 13, Y(1.14));
      c.moveTo(px + 13, Y(0.9));
      c.lineTo(px + 13, Y(1.14));
      c.stroke();
      c.beginPath();
      c.arc(px, Y(1.26), 9, 0, TAU);
      c.stroke();
      for (let i = 0; i < 12; i++) {
        c.fillStyle = ['#c9452f', '#e9b730', '#3f74c8'][i % 3];
        c.fillRect(px - 22 + rng() * 44, Y(1.2) + rng() * (Y(0.9) - Y(1.2)), 3, 4);
      }
      // gable rose
      c.fillStyle = '#2e3d5c';
      c.beginPath();
      c.arc(px, Y(1.42), 14, 0, TAU);
      c.fill();
      c.strokeStyle = '#e6dcc6';
      c.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) {
        c.beginPath();
        c.moveTo(px, Y(1.42));
        c.lineTo(px + Math.cos((i / 8) * TAU) * 14, Y(1.42) + Math.sin((i / 8) * TAU) * 14);
        c.stroke();
      }
    });

    // ---- openwork tracery for the spires: 8 faces of an octagon ----
    region('trac', (w, h) => {
      c.fillStyle = '#e8dfca';
      c.fillRect(0, 0, w, h);
      grit(w, h, 200, 0.08);
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = '#000';
      for (let k = 0; k < 8; k++) {
        const x0 = k * 32;
        for (let j = 0; j < 4; j++) {
          const y0 = j * 64;
          pointed(x0 + 16, y0 + 60, 24, 50);
          c.fill();
          c.beginPath();
          c.arc(x0 + 16, y0 + 5, 3, 0, TAU);
          c.fill();
        }
      }
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#e8dfca';
      for (let k = 0; k < 8; k++) {
        for (let j = 0; j < 4; j++) {
          c.fillRect(k * 32 + 15, j * 64 + 22, 2, 38);
          c.beginPath();
          c.arc(k * 32 + 16, j * 64 + 22, 5, 0, TAU);
          c.lineWidth = 2;
          c.strokeStyle = '#e8dfca';
          c.stroke();
        }
      }
      c.fillStyle = 'rgba(120,96,64,0.45)';
      for (let k = 0; k <= 8; k++) c.fillRect(k * 32 - 2, 0, 4, h);
      for (let j = 0; j < 4; j++) c.fillRect(0, j * 64 + 60, w, 3);
    });

    // ---- Gothic Quarter house: stone, shutters, balconies, laundry, a senyera ----
    region('goth', (w, h) => {
      c.fillStyle = '#f1e8d6';
      c.fillRect(0, 0, w, h);
      ashlar(w, h, 8, 0.1);
      grit(w, h, 400, 0.1);
      const fh = h / 5;
      const shut = ['#4f7a5a', '#7a5a3c', '#5b7486', '#8a4a36'];
      for (let f = 0; f < 5; f++) {
        const y0 = h - (f + 1) * fh;
        c.fillStyle = 'rgba(110,90,62,0.3)';
        c.fillRect(0, y0 + fh - 3, w, 3);
        for (let k = 0; k < 4; k++) {
          const cx = k * 64 + 32;
          if (f === 0) {
            c.fillStyle = k === 1 ? '#3b2a20' : '#2c3640';
            c.beginPath();
            c.ellipse(cx, y0 + 18, 16, 10, 0, Math.PI, 0);
            c.rect(cx - 16, y0 + 18, 32, fh - 18);
            c.fill();
            if (k !== 1) {
              c.fillStyle = 'rgba(255,205,130,0.35)';
              c.fillRect(cx - 13, y0 + 30, 26, fh - 30);
              c.fillStyle = ['#c9452f', '#2f7a5c', '#e2a93a', '#3f6fa8'][k];
              c.fillRect(cx - 18, y0 + 4, 36, 5);
            }
            continue;
          }
          c.fillStyle = '#2e3640';
          c.fillRect(cx - 8, y0 + 8, 16, 30);
          c.fillStyle = 'rgba(180,210,230,0.3)';
          c.fillRect(cx - 8, y0 + 8, 16, 8);
          const sc = shut[Math.floor(rng() * 4)];
          c.fillStyle = sc;
          if (rng() < 0.3) c.fillRect(cx - 8, y0 + 8, 16, 30);
          else {
            c.fillRect(cx - 16, y0 + 8, 7, 30);
            c.fillRect(cx + 9, y0 + 8, 7, 30);
          }
          c.fillStyle = 'rgba(90,70,45,0.45)';
          c.fillRect(cx - 11, y0 + 5, 22, 3);
          if (f <= 2 || rng() < 0.4) {
            c.fillStyle = 'rgba(30,28,28,0.85)';
            c.fillRect(cx - 14, y0 + 30, 28, 1.5);
            for (let x = cx - 14; x <= cx + 14; x += 3.5) c.fillRect(x, y0 + 30, 1, 9);
            c.fillStyle = 'rgba(100,80,60,0.5)';
            c.fillRect(cx - 15, y0 + 39, 30, 3);
            if (rng() < 0.6) {
              for (let i = 0; i < 3; i++) {
                c.fillStyle = rng() < 0.6 ? '#d8452f' : '#e86a9a';
                c.beginPath();
                c.arc(cx - 9 + i * 9, y0 + 29, 3.5, 0, TAU);
                c.fill();
                c.fillStyle = '#4c8a3a';
                c.fillRect(cx - 11 + i * 9, y0 + 31, 5, 3);
              }
            }
          }
          if (rng() < 0.12) {
            // a senyera hanging from the balcony
            for (let i = 0; i < 9; i++) {
              c.fillStyle = i % 2 ? '#d22f27' : '#f6c83a';
              c.fillRect(cx - 9 + i * 2, y0 + 39, 2, 16);
            }
          } else if (rng() < 0.2) {
            c.fillStyle = 'rgba(60,60,60,0.6)';
            c.fillRect(cx - 18, y0 + 40, 36, 1);
            for (let i = 0; i < 4; i++) {
              c.fillStyle = ['#ffffff', '#5aa7d6', '#e8762c', '#f2c230', '#d8452f'][Math.floor(rng() * 5)];
              c.fillRect(cx - 16 + i * 9, y0 + 41, 6, 6 + rng() * 5);
            }
          }
        }
      }
    });

    // ---- Placa Reial: ochre arcades and balconies ----
    region('real', (w, h) => {
      c.fillStyle = '#f6e6c6';
      c.fillRect(0, 0, w, h);
      grit(w, h, 300, 0.07);
      const fl = [[h - 64, 64], [h - 128, 64], [h - 192, 64], [16, 48]];
      c.fillStyle = '#fffaf0';
      c.fillRect(0, 0, w, 16);
      c.fillStyle = 'rgba(120,95,60,0.45)';
      for (let x = 2; x < w; x += 8) c.fillRect(x, 4, 3, 10);
      c.fillRect(0, 14, w, 2);
      for (let k = 0; k < 4; k++) {
        const cx = k * 64 + 32;
        c.fillStyle = 'rgba(255,255,255,0.65)';
        c.fillRect(k * 64, 16, 5, h - 80);
        // arcade
        const [ay, ah] = fl[0];
        c.fillStyle = '#3a2e26';
        c.beginPath();
        c.arc(cx, ay + 26, 24, Math.PI, 0);
        c.rect(cx - 24, ay + 26, 48, ah - 26);
        c.fill();
        c.fillStyle = 'rgba(255,200,120,0.45)';
        c.fillRect(cx - 18, ay + 40, 36, ah - 40);
        c.strokeStyle = '#fffaf0';
        c.lineWidth = 3;
        c.beginPath();
        c.arc(cx, ay + 26, 25, Math.PI, 0);
        c.stroke();
        for (let f = 1; f < 4; f++) {
          const [y, fh] = fl[f];
          const wh = fh - 18;
          c.fillStyle = '#fffaf0';
          c.fillRect(cx - 13, y + 5, 26, wh + 4);
          c.fillStyle = '#34404c';
          c.fillRect(cx - 10, y + 8, 20, wh);
          c.fillStyle = 'rgba(170,210,230,0.35)';
          c.fillRect(cx - 10, y + 8, 20, 7);
          c.fillStyle = '#4f7a5a';
          c.fillRect(cx - 17, y + 8, 6, wh);
          c.fillRect(cx + 11, y + 8, 6, wh);
          c.fillStyle = 'rgba(30,28,28,0.85)';
          c.fillRect(cx - 18, y + wh - 2, 36, 1.5);
          for (let x = cx - 18; x <= cx + 18; x += 3) c.fillRect(x, y + wh - 2, 1, 10);
          c.fillStyle = '#fffaf0';
          c.fillRect(cx - 20, y + wh + 8, 40, 3);
        }
      }
    });

    // ---- the bridge over Carrer del Bisbe ----
    region('brdg', (w, h) => {
      c.fillStyle = '#e4dbc6';
      c.fillRect(0, 0, w, h);
      ashlar(w, h, 8, 0.12);
      c.fillStyle = 'rgba(110,90,62,0.5)';
      c.fillRect(0, 12, w, 4);
      c.fillRect(0, h - 14, w, 4);
      for (let x = 2; x < w; x += 10) {
        c.beginPath();
        c.moveTo(x, 12);
        c.lineTo(x + 5, 2);
        c.lineTo(x + 10, 12);
        c.fill();
      }
      // flamboyant window: an ogee arch with tracery
      c.fillStyle = '#2e3846';
      c.beginPath();
      c.moveTo(34, h - 18);
      c.lineTo(34, 60);
      c.bezierCurveTo(34, 40, 64, 44, 64, 20);
      c.bezierCurveTo(64, 44, 94, 40, 94, 60);
      c.lineTo(94, h - 18);
      c.fill();
      c.strokeStyle = '#efe6d2';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(64, h - 18);
      c.lineTo(64, 56);
      c.moveTo(49, h - 18);
      c.lineTo(49, 64);
      c.moveTo(79, h - 18);
      c.lineTo(79, 64);
      c.stroke();
      for (const x of [49, 79]) {
        c.beginPath();
        c.arc(x, 56, 7, Math.PI, 0);
        c.stroke();
      }
      c.beginPath();
      c.arc(64, 42, 8, 0, TAU);
      c.stroke();
      for (const x of [14, 114]) {
        c.fillStyle = 'rgba(90,72,50,0.5)';
        pointed(x, h - 22, 12, 46);
        c.fill();
      }
      // the skull with a dagger, under the window
      c.fillStyle = '#f4efe2';
      c.beginPath();
      c.arc(64, h - 9, 4, 0, TAU);
      c.fill();
      c.fillStyle = '#2e3846';
      c.fillRect(62, h - 10, 1.5, 1.5);
      c.fillRect(65, h - 10, 1.5, 1.5);
    });

    // ---- trencadis: broken tiles, mostly cream, white and brown, some blue ----
    region('tren', (w, h) => {
      c.fillStyle = '#5d5248';
      c.fillRect(0, 0, w, h);
      shards(w, h, 2600, ['#f4efe2', '#ffffff', '#e8d6b0', '#b07a4a', '#8a5a3a', '#f4efe2', '#ffffff', '#6fa8d6', '#e9c46a'], 2, 3.6, 1);
    });

    // ---- Park Guell gatehouse wall: rubble stone with a chequered mosaic band ----
    region('guell', (w, h) => {
      c.fillStyle = '#9a6e48';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) {
        const x = rng() * w;
        const y = 24 + rng() * (h - 24);
        c.fillStyle = ['#c08a5a', '#b37a4c', '#d29c68', '#a87650'][Math.floor(rng() * 4)];
        c.beginPath();
        c.ellipse(x, y, 5 + rng() * 6, 3 + rng() * 4, rng(), 0, TAU);
        c.fill();
      }
      for (let x = 0; x < w; x += 8) {
        for (let y = 2; y < 22; y += 8) {
          c.fillStyle = ((x + y - 2) / 8) % 2 ? '#2f6fc4' : '#f4f1e8';
          c.fillRect(x, y, 8, 8);
        }
      }
      for (const x of [30, 98]) {
        c.fillStyle = '#2e2a26';
        c.beginPath();
        c.ellipse(x, 66, 10, 15, 0, 0, TAU);
        c.fill();
        c.strokeStyle = '#f4efe2';
        c.lineWidth = 2;
        c.stroke();
      }
    });

    // ---- the dragon's scales: pink and gold to green to blue along the ridge ----
    region('scale', (w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#d0604a');
      g.addColorStop(0.3, '#d29a3a');
      g.addColorStop(0.55, '#3f9a62');
      g.addColorStop(0.8, '#2f7aa8');
      g.addColorStop(1, '#3a4fa0');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (let y = 0, k = 0; y < h + 8; y += 8, k++) {
        for (let x = (k % 2) * 8; x < w + 8; x += 16) {
          c.fillStyle = 'rgba(255,255,255,0.14)';
          c.beginPath();
          c.arc(x, y, 7, 0, Math.PI);
          c.fill();
          c.strokeStyle = 'rgba(20,30,50,0.35)';
          c.lineWidth = 1;
          c.beginPath();
          c.arc(x, y, 7.5, 0, Math.PI);
          c.stroke();
        }
      }
    });

    // ---- blue and white chequer for Park Guell's tower ----
    region('chk', (w, h) => {
      for (let y = 0; y < h; y += 8) {
        for (let x = 0; x < w; x += 8) {
          c.fillStyle = ((x + y) / 8) % 2 ? '#2f6fc4' : '#f4f1e8';
          c.fillRect(x, y, 8, 8);
        }
      }
      c.fillStyle = 'rgba(60,50,40,0.25)';
      for (let y = 0; y < h; y += 8) c.fillRect(0, y, w, 1);
    });
  });
  return tex;
}

// ---------- people and small things ----------

const SHIRTS = ['#d8452f', '#2f6fc4', '#f2c230', '#ffffff', '#4c9a5a', '#e8762c', '#3a3f4a', '#c9506a', '#7fd0d4'];
const SKIN = ['#f1c9a5', '#d9a77e', '#b07a52', '#7a5238'];

function folk(b, x, z, rng, y = Y0, s = 1) {
  b.add(G.cyl(0.018 * s, 0.026 * s, 0.075 * s, 5, { base: true }), '#3a3f4a', { at: [x, y, z] });
  b.add(G.cyl(0.024 * s, 0.02 * s, 0.07 * s, 5, { base: true }), SHIRTS[Math.floor(rng() * SHIRTS.length)], { at: [x, y + 0.07 * s, z] });
  b.add(G.ico(0.019 * s, 0), SKIN[Math.floor(rng() * SKIN.length)], { at: [x, y + 0.16 * s, z], mat: 'flat' });
}

function tinyCar(b, x, z, ry, color) {
  b.add(G.box(0.26, 0.07, 0.12, { base: true }), color, { at: [x, Y0 + 0.02, z], rot: [0, ry, 0], mat: 'paint' });
  b.add(G.box(0.14, 0.05, 0.1, { base: true }), color === '#1d1f23' ? '#f6c81f' : '#2b3542', { at: [x, Y0 + 0.09, z], rot: [0, ry, 0], mat: 'paint' });
}

// Four-armed cross of Gaudi (Casa Batllo, Park Guell).
function gaudiCross(b, x, y, z, s, color = '#f1eadb') {
  b.add(G.box(0.03 * s, 0.17 * s, 0.03 * s, { base: true }), color, { at: [x, y, z], mat: 'paint' });
  b.add(G.box(0.13 * s, 0.028 * s, 0.028 * s), color, { at: [x, y + 0.11 * s, z], mat: 'paint' });
  b.add(G.box(0.028 * s, 0.028 * s, 0.13 * s), color, { at: [x, y + 0.11 * s, z], mat: 'paint' });
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    b.add(G.ico(0.02 * s, 0), '#d9b45a', { at: [x + dx * 0.066 * s, y + 0.11 * s, z + dz * 0.066 * s], mat: 'paint' });
  }
  b.add(G.ico(0.02 * s, 0), '#d9b45a', { at: [x, y + 0.18 * s, z], mat: 'paint' });
}

// The six-armed lamp Gaudi designed for Placa Reial, crowned by Mercury's helmet.
function gaudiLamp(b, x, z, s = 1) {
  const P = (dx, dy, dz) => [x + dx * s, Y0 + dy * s, z + dz * s];
  b.add(G.cyl(0.07 * s, 0.09 * s, 0.1 * s, 8, { base: true }), '#d6c9ae', { at: P(0, 0, 0) });
  b.add(G.cyl(0.022 * s, 0.032 * s, 0.56 * s, 8, { base: true }), '#9a2f24', { at: P(0, 0.1, 0), mat: 'paint' });
  for (const y of [0.3, 0.6]) b.add(G.cyl(0.036 * s, 0.036 * s, 0.025 * s, 8), '#d9b45a', { at: P(0, y, 0), mat: 'metal' });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const cx = Math.cos(a);
    const sz = Math.sin(a);
    b.add(G.tube([P(0, 0.58, 0), P(cx * 0.08, 0.6, sz * 0.08), P(cx * 0.15, 0.66, sz * 0.15), P(cx * 0.16, 0.72, sz * 0.16)], 0.008 * s, 6, 4), '#9a2f24', { mat: 'paint' });
    b.add(G.box(0.035 * s, 0.06 * s, 0.035 * s), '#fff1c4', { at: P(cx * 0.16, 0.75, sz * 0.16), mat: 'glow' });
    b.add(G.cone(0.03 * s, 0.03 * s, 4), '#3a2a22', { at: P(cx * 0.16, 0.795, sz * 0.16), rot: [0, Math.PI / 4, 0] });
  }
  b.add(G.sphere(0.05 * s, 8, 6), '#d9b45a', { at: P(0, 0.8, 0), scale: [1, 0.8, 1], mat: 'metal' });
  for (const sx of [-1, 1]) b.add(G.cone(0.02 * s, 0.07 * s, 4), '#d9b45a', { at: P(sx * 0.05, 0.83, 0), rot: [0, 0, sx * 0.9], mat: 'metal' });
  b.add(G.cone(0.012 * s, 0.06 * s, 4, { base: true }), '#d9b45a', { at: P(0, 0.83, 0), mat: 'metal' });
}

// A clipped plane tree. lo = far away: a single crown.
function tree(b, x, z, s = 1, seed = 1, lo = false, y = Y0) {
  const r = mulberry(seed * 17 + 3);
  const leaf = r() > 0.5 ? '#3c8244' : '#4a8f45';
  b.add(G.cyl(0.028 * s, 0.042 * s, 0.5 * s, 5, { base: true }), '#7a5a3e', { at: [x, y, z] });
  b.add(G.ico(0.34 * s, lo ? 0 : 1), leaf, { at: [x, y + 0.7 * s, z], scale: [1, 0.85, 1], to: '#8cc264', mat: 'flat' });
  if (!lo) b.add(G.ico(0.22 * s, 1), leaf, { at: [x + 0.2 * s, y + 0.58 * s, z + 0.1 * s], to: '#8cc264', mat: 'flat' });
}

// ---------- the Gothic Quarter ----------

// A stone house of the old town: textured street faces, a tiled or terraced roof.
function stoneHouse(b, tb, x0, x1, zf, zb, floors, rng, o = {}) {
  const w = x1 - x0;
  const dp = zf - zb;
  const FH = 0.24;
  const H = floors * FH;
  const wall = o.wall || ['#f0e2c8', '#e8d6b4', '#f3e9d6', '#e6cfa8', '#efdcc0'][Math.floor(rng() * 5)];
  const cx = (x0 + x1) / 2;
  const cz = (zf + zb) / 2;
  b.add(G.box(w, H, dp, { base: true }), shade(wall, 0.72), { at: [cx, Y0, cz], to: shade(wall, 0.9) });
  const face = (ax, az, bx, bz, len) => {
    const bays = Math.max(1, Math.min(4, Math.round(len / 0.2)));
    const off = Math.floor(rng() * (5 - bays)) / 4;
    twall(tb, 'goth', ax, az, bx, bz, Y0, H, wall, [off, off + bays / 4, 0, floors / 5]);
  };
  face(x0, zf + 0.003, x1, zf + 0.003, w);
  if (o.left) face(x0 - 0.003, zb, x0 - 0.003, zf, dp);
  if (o.right) face(x1 + 0.003, zf, x1 + 0.003, zb, dp);
  b.add(G.box(w + 0.03, 0.03, dp + 0.03, { base: true }), mixc(wall, '#ffffff', 0.3), { at: [cx, Y0 + H, cz] });
  if (o.roof === 'flat' || (o.roof === undefined && rng() < 0.5)) {
    b.add(G.box(w - 0.04, 0.012, dp - 0.04, { base: true }), '#c9b89a', { at: [cx, Y0 + H + 0.02, cz] });
    if (rng() < 0.6) {
      b.add(G.box(0.1, 0.09, 0.08, { base: true }), '#f3ece0', { at: [cx + (rng() - 0.5) * w * 0.5, Y0 + H + 0.02, cz + (rng() - 0.5) * dp * 0.4] });
    }
    if (rng() < 0.6) {
      const lz = cz + (rng() - 0.5) * dp * 0.3;
      for (let i = 0; i < 3; i++) b.add(G.box(0.05, 0.05, 0.004), SHIRTS[Math.floor(rng() * SHIRTS.length)], { at: [cx - w * 0.25 + i * w * 0.22, Y0 + H + 0.08, lz] });
    }
    if (rng() < 0.5) b.add(G.ico(0.05, 0), '#4f8f45', { at: [x0 + 0.07, Y0 + H + 0.05, zf - 0.07], mat: 'flat' });
  } else {
    b.add(G.prism(dp + 0.04, 0.16, w + 0.04), ROOFS[Math.floor(rng() * ROOFS.length)], { at: [cx, Y0 + H + 0.02, cz], rot: [0, Math.PI / 2, 0], to: '#d98a5e' });
  }
  if (rng() < 0.7) b.add(G.box(0.05, 0.14, 0.05, { base: true }), '#b9694a', { at: [x1 - 0.08, Y0 + H, zb + 0.08] });
}

// Octagonal openwork spire: a pierced belfry and a pierced cone, ringed with pinnacles.
function openSpire(b, tb, x, y, z, r, hb, hs) {
  const belfry = new THREE.CylinderGeometry(r, r * 1.04, hb, 8, 1, true);
  belfry.translate(0, hb / 2, 0);
  tb.add(fitUV(belfry, reg('trac', 0, 1, 0, 0.36)), { at: [x, y, z], rot: [0, Math.PI / 8, 0], color: '#e9e0cc' });
  const cone = new THREE.ConeGeometry(r * 0.96, hs, 8, 1, true);
  cone.translate(0, hs / 2, 0);
  tb.add(fitUV(cone, reg('trac', 0, 1, 0.36, 1)), { at: [x, y + hb, z], rot: [0, Math.PI / 8, 0], color: '#f1e9d6' });
  b.add(G.cyl(r * 0.3, r * 0.3, hb + hs * 0.6, 6, { base: true }), '#b9ad94', { at: [x, y, z] });
  b.add(G.cyl(r * 1.12, r * 1.12, 0.03, 8), '#d8ccb2', { at: [x, y + hb, z], rot: [0, Math.PI / 8, 0] });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    b.add(G.cone(0.018, 0.12, 4, { base: true }), '#e6dcc6', { at: [x + Math.cos(a) * r * 1.05, y + hb, z + Math.sin(a) * r * 1.05] });
  }
  for (let k = 1; k < 4; k++) {
    const t = k / 4;
    const rr = r * 0.96 * (1 - t);
    for (let i = 0; i < 8; i += 2) {
      const a = (i / 8) * TAU + Math.PI / 8 + k * 0.4;
      b.add(G.ico(0.012, 0), '#efe6d2', { at: [x + Math.cos(a) * rr, y + hb + t * hs, z + Math.sin(a) * rr], mat: 'flat' });
    }
  }
  b.add(G.ico(0.025, 0), '#e6dcc6', { at: [x, y + hb + hs + 0.01, z], mat: 'flat' });
  return y + hb + hs;
}

function cathedral(b, tb, CX, FZ) {
  const stone0 = '#a39780';
  const stone1 = '#d1c7b1';
  const BH = 1.18;
  const D = 1.9;
  // the Pla de la Seu and the steps
  b.add(G.box(2.0, 0.012, 1.0, { base: true }), '#ddd2bc', { at: [CX, Y0, FZ + 0.5] });
  for (let i = 0; i < 3; i++) b.add(G.box(0.95 - i * 0.12, 0.025 * (3 - i), 0.08, { base: true }), '#e6dcc8', { at: [CX, Y0, FZ + 0.25 - i * 0.08] });
  // nave and aisles, with a higher clerestory and a low-pitched roof
  b.add(G.box(1.7, BH, D, { base: true }), stone0, { at: [CX, Y0, FZ - D / 2], to: stone1 });
  b.add(G.box(0.72, 0.3, D - 0.15, { base: true }), '#c4b8a0', { at: [CX, Y0 + BH, FZ - D / 2 - 0.08], to: '#e0d6c0' });
  b.add(G.prism(0.76, 0.16, D - 0.15), '#9d9280', { at: [CX, Y0 + BH + 0.3, FZ - D / 2 - 0.08], to: '#bdb29c' });
  b.add(G.box(1.64, 0.02, D - 0.06, { base: true }), '#b0a48d', { at: [CX, Y0 + BH, FZ - D / 2] });
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const z = FZ - 0.35 - k * 0.36;
      b.add(G.box(0.07, 0.12, 0.09, { base: true }), stone1, { at: [CX + s * 0.84, Y0 + BH, z] });
      b.add(G.cone(0.03, 0.18, 4, { base: true }), '#e6dcc6', { at: [CX + s * 0.84, Y0 + BH + 0.12, z] });
    }
  }
  // two octagonal bell towers over the transept
  for (const s of [-1, 1]) {
    b.add(G.cyl(0.15, 0.17, 1.62, 8, { base: true }), stone0, { at: [CX + s * 0.62, Y0, FZ - 1.55], to: stone1 });
    b.add(G.cyl(0.18, 0.18, 0.05, 8, { base: true }), '#e6dcc6', { at: [CX + s * 0.62, Y0 + 1.62, FZ - 1.55] });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      b.add(G.box(0.04, 0.05, 0.04, { base: true }), '#e6dcc6', { at: [CX + s * 0.62 + Math.cos(a) * 0.16, Y0 + 1.67, FZ - 1.55 + Math.sin(a) * 0.16] });
    }
  }
  // the facade: textured front, a solid gable behind it
  const fpts = [[-0.85, 0], [0.85, 0], [0.85, 1.2], [0.42, 1.2], [0, 1.62], [-0.42, 1.2], [-0.85, 1.2]];
  tb.add(fitUV(shapeGeo(fpts), reg('cath')), { at: [CX, Y0, FZ + 0.004], color: '#ddd3c2' });
  b.add(G.extrude([[-0.42, 1.2], [0.42, 1.2], [0, 1.62]], 0.14), stone1, { at: [CX, Y0, FZ - 0.07] });
  b.add(G.box(1.76, 0.04, 0.1), '#e8dfcc', { at: [CX, Y0 + 1.2, FZ - 0.02] });
  // buttresses with pinnacles either side of the portal
  for (const bx of [-0.3, 0.3]) {
    b.add(G.box(0.08, 1.24, 0.12, { base: true }), stone0, { at: [CX + bx, Y0, FZ + 0.06], to: stone1 });
    b.add(G.cone(0.05, 0.3, 4, { base: true }), '#e6dcc6', { at: [CX + bx, Y0 + 1.24, FZ + 0.06], rot: [0, Math.PI / 4, 0] });
  }
  // a hood-mould round the portal and a wimperg above it
  const arch = archPts(0.5, 0.84, 5).slice(2).map(([x, y]) => [CX + x, Y0 + y, FZ + 0.03]);
  b.add(G.tube(arch, 0.018, 14, 4), '#efe7d6');
  for (const s of [-1, 1]) strut(b, [CX + s * 0.26, Y0 + 0.82, FZ + 0.03], [CX, Y0 + 1.08, FZ + 0.03], 0.014, '#efe7d6');
  b.add(G.cone(0.022, 0.12, 4, { base: true }), '#efe7d6', { at: [CX, Y0 + 1.06, FZ + 0.03] });
  // crockets up the gable and a cross at the top
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    for (const s of [-1, 1]) b.add(G.cone(0.018, 0.07, 4, { base: true }), '#efe7d6', { at: [CX + s * 0.42 * (1 - t), Y0 + 1.2 + 0.42 * t, FZ] });
  }
  b.add(G.box(0.02, 0.14, 0.02, { base: true }), '#efe7d6', { at: [CX, Y0 + 1.62, FZ] });
  b.add(G.box(0.08, 0.02, 0.02), '#efe7d6', { at: [CX, Y0 + 1.72, FZ] });
  // the two openwork spires of the facade, on square towers
  for (const s of [-1, 1]) {
    const tx = CX + s * 0.71;
    b.add(G.box(0.3, 1.3, 0.3, { base: true }), stone0, { at: [tx, Y0, FZ - 0.1], to: stone1 });
    b.add(G.box(0.34, 0.04, 0.34, { base: true }), '#e6dcc6', { at: [tx, Y0 + 1.3, FZ - 0.1] });
    openSpire(b, tb, tx, Y0 + 1.34, FZ - 0.1, 0.13, 0.32, 0.62);
  }
  // the great spire over the crossing (the cimbori), crowned by St Helena
  const sz = FZ - 0.62;
  b.add(G.cyl(0.27, 0.29, 0.22, 8, { base: true }), stone0, { at: [CX, Y0 + BH + 0.28, sz], rot: [0, Math.PI / 8, 0], to: stone1 });
  const top = openSpire(b, tb, CX, Y0 + BH + 0.5, sz, 0.23, 0.42, 0.9);
  b.add(G.lathe([[0.03, 0], [0.025, 0.04], [0.018, 0.08], [0.022, 0.1], [0.012, 0.13], [0, 0.14]], 6), '#e2b84a', { at: [CX, top, sz], mat: 'metal' });
}

// Carrer del Bisbe and the neo-Gothic bridge between the Generalitat and the canons' house.
function bisbeBridge(b, tb, x0, x1, z, y) {
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const bh = 0.34;
  const bd = 0.22;
  b.add(G.box(w, bh, bd, { base: true }), '#c3b79e', { at: [cx, Y0 + y, z], to: '#d9cfb8' });
  for (const s of [1, -1]) {
    const g = new THREE.PlaneGeometry(w, bh);
    g.translate(0, bh / 2, 0);
    tb.add(fitUV(g, reg('brdg')), { at: [cx, Y0 + y, z + s * (bd / 2 + 0.003)], rot: [0, s > 0 ? 0 : Math.PI, 0], color: '#f6f0e4' });
  }
  b.add(G.box(w + 0.02, 0.03, bd + 0.04, { base: true }), '#e2d8c4', { at: [cx, Y0 + y + bh, z] });
  b.add(G.box(w + 0.02, 0.025, bd + 0.02), '#b3a68d', { at: [cx, Y0 + y - 0.01, z] });
  for (let i = 0; i <= 4; i++) {
    for (const s of [1, -1]) b.add(G.cone(0.014, 0.07, 4, { base: true }), '#efe7d6', { at: [x0 + 0.01 + (i / 4) * (w - 0.02), Y0 + y + bh + 0.03, z + s * (bd / 2 + 0.01)] });
  }
}

function placaReial(b, tb, x0, x1, zf, zb, rng) {
  const H = 0.86;
  const D = 0.32;
  const ochre = '#ecc88a';
  const wing = (ax, az, bx, bz, faces) => {
    const cx = (ax + bx) / 2;
    const cz = (az + bz) / 2;
    const w = Math.abs(bx - ax);
    const d = Math.abs(bz - az);
    b.add(G.box(w, H, d, { base: true }), shade(ochre, 0.8), { at: [cx, Y0, cz], to: ochre });
    b.add(G.box(w + 0.03, 0.035, d + 0.03, { base: true }), '#fbf3e2', { at: [cx, Y0 + H, cz] });
    b.add(G.box(w - 0.06, 0.012, d - 0.06, { base: true }), '#c9b08a', { at: [cx, Y0 + H + 0.01, cz] });
    for (const f of faces) {
      const len = Math.hypot(f[2] - f[0], f[3] - f[1]);
      const n = Math.max(1, Math.round(len / 0.27 / 4));
      for (let i = 0; i < n; i++) {
        const a = i / n;
        const e = (i + 1) / n;
        const bays = Math.max(1, Math.min(4, Math.round(len / n / 0.27)));
        twall(tb, 'real', f[0] + (f[2] - f[0]) * a, f[1] + (f[3] - f[1]) * a, f[0] + (f[2] - f[0]) * e, f[1] + (f[3] - f[1]) * e, Y0, H, '#ffffff', [0, bays / 4, 0, 1]);
      }
      // a ledge for each floor
      const ang = -Math.atan2(f[3] - f[1], f[2] - f[0]);
      const nx = Math.sin(ang);
      const nz = Math.cos(ang);
      for (const y of [0.25, 0.5, 0.71]) {
        b.add(G.box(len, 0.014, 0.035), '#fbf3e2', { at: [(f[0] + f[2]) / 2 + nx * 0.016, Y0 + y, (f[1] + f[3]) / 2 + nz * 0.016], rot: [0, ang, 0] });
      }
    }
  };
  const e = 0.004;
  wing(x0, zb + D, x1, zb, [[x0 + D, zb + D + e, x1 - D, zb + D + e]]);
  wing(x0, zf, x0 + D, zb + D, [[x0 + D + e, zf, x0 + D + e, zb + D], [x0, zf + e, x0 + D, zf + e]]);
  wing(x1 - D, zf, x1, zb + D, [[x1 - D - e, zb + D, x1 - D - e, zf], [x1 - D, zf + e, x1, zf + e]]);
  // the square: paving, palms, the Three Graces, Gaudi's lamps, cafe tables
  const ix0 = x0 + D;
  const ix1 = x1 - D;
  const iz0 = zb + D;
  b.add(G.box(ix1 - ix0, 0.012, zf - iz0, { base: true }), '#efe5d0', { at: [(ix0 + ix1) / 2, Y0, (zf + iz0) / 2] });
  const mx = (ix0 + ix1) / 2;
  const mz = (zf + iz0) / 2;
  for (const [dx, dz] of [[-0.85, -0.3], [0.85, -0.3], [-0.95, 0.08], [0.95, 0.08]]) palm(b, mx + dx, mz + dz, 0.95, Math.round(dx * 10 + dz * 7 + 50));
  b.add(G.cyl(0.2, 0.22, 0.07, 14, { base: true }), '#e6dcc6', { at: [mx, Y0, mz] });
  b.add(G.cyl(0.17, 0.17, 0.02, 14, { base: true }), '#59b6d9', { at: [mx, Y0 + 0.06, mz], mat: 'paint' });
  b.add(G.lathe([[0.04, 0], [0.025, 0.1], [0.05, 0.13], [0.03, 0.22], [0.06, 0.26], [0.015, 0.3], [0, 0.32]], 8), '#d7c7a4', { at: [mx, Y0 + 0.06, mz], mat: 'metal' });
  b.add(G.cone(0.015, 0.08, 5), '#e8f7ff', { at: [mx, Y0 + 0.42, mz], mat: 'glow' });
  gaudiLamp(b, mx - 0.42, mz, 0.85);
  gaudiLamp(b, mx + 0.42, mz, 0.85);
  for (let i = 0; i < 6; i++) {
    const tx = ix0 + 0.2 + i * ((ix1 - ix0 - 0.4) / 5);
    const tz = iz0 + 0.1;
    b.add(G.cyl(0.035, 0.035, 0.07, 6, { base: true }), '#f4f1ea', { at: [tx, Y0, tz] });
    b.add(G.cyl(0.004, 0.004, 0.22, 4, { base: true }), '#e8e2d4', { at: [tx, Y0, tz] });
    b.add(G.cone(0.11, 0.045, 8, { base: true }), i % 2 ? '#f4efe2' : '#c9452f', { at: [tx, Y0 + 0.2, tz] });
  }
  for (let i = 0; i < 16; i++) folk(b, ix0 + 0.1 + rng() * (ix1 - ix0 - 0.2), iz0 + 0.12 + rng() * (zf - iz0 - 0.15), rng);
}

function gothicQuarter(b, tb, rng) {
  // old-town paving
  b.add(G.box(3.4, 0.008, 3.2, { base: true }), '#d3c8b2', { at: [2.15, Y0, -3.45] });
  // Placa Reial at the front, open towards the promenade
  placaReial(b, tb, 0.5, 3.66, -0.7, -2.0, rng);
  // the Cathedral on its square
  cathedral(b, tb, 2.8, -2.95);
  for (let i = 0; i < 12; i++) folk(b, 2.0 + rng() * 1.6, -2.1 - rng() * 0.7, rng);
  orangeTree(b, 2.05, -2.2, 0.7, 3, true);
  orangeTree(b, 3.55, -2.2, 0.7, 4, true);
  // Carrer del Bisbe: the Generalitat on the left, the canons' house on the right
  b.add(G.box(0.3, 0.01, 2.6, { base: true }), '#bfb39b', { at: [1.33, Y0, -3.25] });
  stoneHouse(b, tb, 0.5, 1.18, -2.03, -3.3, 5, rng, { right: true, roof: 'flat', wall: '#e9dcc2' });
  stoneHouse(b, tb, 0.5, 1.18, -3.34, -4.5, 4, rng, { right: true, roof: 'tile' });
  stoneHouse(b, tb, 1.48, 1.9, -2.03, -2.9, 4, rng, { left: true, roof: 'tile', wall: '#efe0c4' });
  stoneHouse(b, tb, 1.48, 1.9, -2.94, -3.9, 5, rng, { left: true, roof: 'flat' });
  bisbeBridge(b, tb, 1.18, 1.48, -2.45, 0.68);
  for (let i = 0; i < 5; i++) folk(b, 1.24 + rng() * 0.18, -2.0 - rng() * 1.6, rng);
  // a knot of narrow streets behind the cathedral
  stoneHouse(b, tb, 0.5, 0.95, -4.55, -5.0, 4, rng, {});
  stoneHouse(b, tb, 1.5, 1.92, -3.95, -4.9, 4, rng, { left: true });
  stoneHouse(b, tb, 3.72, 4.08, -2.03, -2.6, 4, rng, { left: true, right: true });
  stoneHouse(b, tb, 3.72, 4.08, -2.64, -3.3, 5, rng, { left: true });
}

// ---------- Passeig de Gracia: Casa Amatller and Casa Batllo ----------

function passeig(b, tb, eix, rng, FZ) {
  // the Passeig's pavement with its hexagonal tiles
  b.add(G.box(3.0, 0.01, -0.52 - FZ, { base: true }), '#cfd3cf', { at: [10.05, Y0, (FZ - 0.52) / 2] });
  // ----- Casa Amatller -----
  const ax = 9.32;
  const aw = 0.56;
  const AH = 1.48;
  b.add(G.box(aw, AH, 0.7, { base: true }), '#c9a998', { at: [ax, Y0, FZ - 0.35], to: '#e9cbbb' });
  const steps = [];
  const st = [[0.28, 0], [0.28, 1.48], [0.22, 1.48], [0.22, 1.57], [0.15, 1.57], [0.15, 1.66], [0.08, 1.66], [0.08, 1.75]];
  for (const p of st) steps.push(p);
  for (let i = st.length - 1; i >= 0; i--) steps.push([-st[i][0], st[i][1]]);
  tb.add(fitUV(shapeGeo(steps), reg('ama')), { at: [ax, Y0, FZ + 0.003], color: '#ffffff' });
  const gable = steps.filter(([, y]) => y >= 1.48);
  b.add(G.extrude(gable, 0.7), '#d9a690', { at: [ax, Y0, FZ - 0.35], to: '#c9452f' });
  b.add(G.cyl(0.006, 0.006, 0.16, 4, { base: true }), '#2a3038', { at: [ax, Y0 + 1.75, FZ - 0.02], mat: 'metal' });
  b.add(G.box(0.46, 0.02, 0.05), '#efe6d6', { at: [ax, Y0 + 0.47, FZ + 0.025] });
  // ----- Casa Batllo -----
  const bx = 10.17;
  const bw = 1.0;
  const BH = 1.75;
  b.add(G.box(bw, BH, 0.7, { base: true }), '#9fb4b0', { at: [bx, Y0, FZ - 0.37], to: '#cfe0da' });
  const fg = new THREE.PlaneGeometry(bw, BH, 12, 1);
  fg.translate(0, BH / 2, 0);
  {
    const p = fg.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.022 * Math.sin((p.getX(i) / bw) * Math.PI * 4) + 0.02);
    fg.computeVertexNormals();
  }
  tb.add(fitUV(fg, reg('bat')), { at: [bx, Y0, FZ], color: '#ffffff' });
  // the bone gallery of the main floor and the ground-floor pillars
  const ug = 0.72;
  b.add(G.box(bw - 0.04, 0.03, 0.1), '#e3d3b2', { at: [bx, Y0 + (1 - ug) * BH * 0.52 + 0.012, FZ + 0.06] });
  b.add(G.box(bw - 0.04, 0.028, 0.08), '#e3d3b2', { at: [bx, Y0 + (1 - ug) * BH - 0.02, FZ + 0.06] });
  const bone = [[0.012, 0], [0.02, 0.03], [0.012, 0.09], [0.016, 0.14], [0.024, 0.19], [0.014, 0.21]];
  for (let i = 0; i < 7; i++) {
    const x = bx - bw / 2 + 0.07 + (i / 6) * (bw - 0.14);
    b.add(G.lathe(bone, 6), '#e6d8bc', { at: [x, Y0 + (1 - ug) * BH * 0.52 + 0.03, FZ + 0.09] });
  }
  for (let i = 0; i < 4; i++) {
    const x = bx - bw / 2 + 0.03 + (i / 3) * (bw - 0.06);
    b.add(G.lathe([[0.03, 0], [0.022, 0.07], [0.026, 0.14], [0.038, 0.2]], 6), '#d9c7a4', { at: [x, Y0, FZ + 0.06] });
  }
  // the mask balconies
  const mask = [[-0.065, 0], [0.065, 0], [0.072, 0.03], [0.058, 0.062], [0.028, 0.078], [0, 0.068], [-0.028, 0.078], [-0.058, 0.062], [-0.072, 0.03]];
  const eye = (sx) => {
    const pts = [];
    for (let i = 0; i < 6; i++) pts.push([sx * 0.03 + Math.cos((-i / 6) * TAU) * 0.014, 0.045 + Math.sin((-i / 6) * TAU) * 0.01]);
    return pts;
  };
  const mg = G.extrude(mask, 0.014, { holes: [eye(-1), eye(1)], curveSegments: 2 });
  for (const [v, n] of [[0.4, 3], [0.53, 3], [0.66, 3], [0.78, 2]]) {
    const us = n === 3 ? [0.2, 0.5, 0.8] : [0.2, 0.8];
    for (const u of us) {
      const x = bx + (u - 0.5) * bw;
      const wz = 0.022 * Math.sin(((u - 0.5)) * Math.PI * 4) + 0.02;
      b.add(mg, '#efe8d8', { at: [x, Y0 + v * BH - 0.035, FZ + wz + 0.03], scale: [0.85, 0.6, 1], mat: 'paint' });
    }
  }
  // the dragon's back: scaled ridge, spine of round tiles, and the turret with its cross
  const ry = Y0 + BH;
  b.add(G.box(bw + 0.02, 0.03, 0.72, { base: true }), '#e9e2d0', { at: [bx, ry - 0.005, FZ - 0.36] });
  const hump = new THREE.CylinderGeometry(0.2, 0.11, 0.66, 12, 1, true, 0, Math.PI);
  hump.rotateZ(Math.PI / 2);
  hump.scale(1, 1.35, 1);
  tb.add(fitUV(hump, reg('scale')), { at: [bx + 0.1, ry + 0.02, FZ - 0.28], color: '#ffffff' });
  for (const [ex, r, s] of [[bx + 0.1 - 0.33, 0.2, -1], [bx + 0.1 + 0.33, 0.11, 1]]) {
    const cap = new THREE.CircleGeometry(r, 8, 0, Math.PI);
    b.add(cap, s < 0 ? '#c9705a' : '#3f5fb0', { at: [ex, ry + 0.02, FZ - 0.28], rot: [0, s * Math.PI / 2, 0], scale: [1, 1.35, 1], mat: 'paint' });
  }
  for (let i = 0; i <= 9; i++) {
    const t = i / 9;
    const r = 0.2 + (0.11 - 0.2) * t;
    b.add(G.sphere(0.024, 6, 4), i % 2 ? '#e9c46a' : '#d07a4a', { at: [bx - 0.23 + t * 0.66, ry + 0.02 + r * 1.35 + 0.01, FZ - 0.28], mat: 'paint' });
  }
  const tx = bx - 0.34;
  const tz = FZ - 0.08;
  const tower = new THREE.CylinderGeometry(0.06, 0.068, 0.36, 10, 1, true);
  tower.translate(0, 0.18, 0);
  tb.add(fitUV(tower, reg('tren')), { at: [tx, ry, tz], color: '#f2e6d8' });
  b.add(G.sphere(0.072, 10, 7), '#d9b45a', { at: [tx, ry + 0.42, tz], scale: [1, 1.2, 1], mat: 'paint' });
  gaudiCross(b, tx, ry + 0.49, tz, 0.95);
  for (let i = 0; i < 4; i++) {
    const cx = bx + 0.05 + i * 0.1;
    b.add(G.cyl(0.025, 0.03, 0.12, 6, { base: true }), '#e9dcc0', { at: [cx, ry, FZ - 0.62] });
    b.add(G.ico(0.035, 0), ['#3d6fb5', '#5fb38a', '#e88a3a', '#d9c24a'][i], { at: [cx, ry + 0.14, FZ - 0.62], scale: [1, 0.7, 1], mat: 'paint' });
  }
  // the neighbours: an Eixample house on either side
  eixBuilding(eix, b, [[10.67, FZ], [11.28, FZ], [11.28, FZ - 0.7], [10.67, FZ - 0.7]], ['street', 'party', 'court', 'party'], rng, { floors: 5, style: 1, wall: '#f0d6a6' });
  eixBuilding(eix, b, [[8.7, FZ - 0.05], [9.03, FZ - 0.05], [9.03, FZ - 0.7], [8.7, FZ - 0.7]], ['street', 'party', 'court', 'street'], rng, { floors: 4, style: 0, wall: '#f6e6c6' });
  for (let i = 0; i < 14; i++) folk(b, 8.8 + rng() * 2.5, -0.6 - rng() * (FZ + 0.62) * -1, rng);
}

// ---------- Park Guell: the gatehouses, the dragon stair, the hypostyle hall ----------

function parkGuell(b, tb, rng, PX, FZ) {
  const wallC = '#b8875a';
  // front wall with mosaic medallions, parted for the gate
  for (const [x0, x1] of [[PX - 2.6, PX - 1.65], [PX + 1.65, PX + 2.8]]) {
    b.add(G.box(x1 - x0, 0.26, 0.12, { base: true }), '#9a6e48', { at: [(x0 + x1) / 2, Y0, FZ], to: wallC });
    b.add(G.box(x1 - x0 + 0.02, 0.04, 0.14, { base: true }), '#f4efe2', { at: [(x0 + x1) / 2, Y0 + 0.26, FZ] });
    for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.4) {
      b.add(G.cyl(0.06, 0.06, 0.02, 10), ['#2f6fc4', '#e9c46a', '#4c9a5a'][Math.floor(rng() * 3)], { at: [x, Y0 + 0.15, FZ + 0.065], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
    }
  }
  b.add(G.box(3.3, 0.01, 2.6, { base: true }), '#d9c49c', { at: [PX, Y0, FZ - 1.25] });
  // the two gatehouses
  const house = (x, z, mushroom) => {
    const body = new THREE.BoxGeometry(0.62, 0.46, 0.54);
    body.translate(0, 0.23, 0);
    tb.add(fitUV(body, reg('guell')), { at: [x, Y0, z], color: '#ffffff' });
    const roof = G.lathe([[0.44, 0], [0.46, 0.03], [0.42, 0.08], [0.33, 0.16], [0.22, 0.22], [0.1, 0.26], [0, 0.27]], 10);
    tb.add(fitUV(roof, reg('tren')), { at: [x, Y0 + 0.46, z], scale: [0.82, 1, 0.74], color: '#ffffff' });
    b.add(G.torus(0.44, 0.025, 4, 14), '#fbf6ea', { at: [x, Y0 + 0.47, z], rot: [Math.PI / 2, 0, 0], scale: [0.82, 0.74, 1] });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      b.add(G.ico(0.035, 0), '#fbf6ea', { at: [x + Math.cos(a) * 0.36, Y0 + 0.52, z + Math.sin(a) * 0.33], mat: 'flat' });
    }
    if (mushroom) {
      b.add(G.cyl(0.03, 0.04, 0.16, 6, { base: true }), '#fbf6ea', { at: [x, Y0 + 0.7, z] });
      b.add(G.dome(0.12, 10, 5), '#d8452f', { at: [x, Y0 + 0.84, z], scale: [1, 0.8, 1], mat: 'paint' });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        b.add(G.ico(0.016, 0), '#ffffff', { at: [x + Math.cos(a) * 0.08, Y0 + 0.89, z + Math.sin(a) * 0.08], mat: 'flat' });
      }
    } else {
      const t = new THREE.CylinderGeometry(0.075, 0.095, 0.82, 10, 1, true);
      t.translate(0, 0.41, 0);
      tb.add(fitUV(t, reg('chk')), { at: [x - 0.2, Y0 + 0.3, z + 0.12], color: '#ffffff' });
      b.add(G.sphere(0.08, 10, 6), '#f4efe2', { at: [x - 0.2, Y0 + 1.14, z + 0.12], scale: [1, 0.8, 1], mat: 'paint' });
      gaudiCross(b, x - 0.2, Y0 + 1.18, z + 0.12, 1.1);
    }
  };
  house(PX - 1.35, FZ - 0.45, false);
  house(PX + 1.35, FZ - 0.45, true);
  // the dragon stair: two flights between mosaic walls, the lizard on the landing
  const sx0 = PX - 0.45;
  const sx1 = PX + 0.45;
  const n = 9;
  const z0 = FZ - 0.55;
  const step = 0.14;
  for (let i = 0; i < n; i++) {
    b.add(G.box(sx1 - sx0, (i + 1) * 0.05, step, { base: true }), '#dccbaa', { at: [PX, Y0, z0 - i * step - step / 2], to: '#efe3c8' });
    for (const s of [-1, 1]) b.add(G.box(0.08, 0.12, step, { base: true }), ['#2f6fc4', '#f4efe2', '#e9c46a', '#d07a4a', '#4c9a5a'][(i + (s > 0 ? 2 : 0)) % 5], { at: [s < 0 ? sx0 : sx1, Y0 + (i + 1) * 0.05, z0 - i * step - step / 2], mat: 'paint' });
  }
  const lz = z0 - 3.5 * step;
  const ly = Y0 + 4 * 0.05;
  const lizard = [[0, 0.07, 0.11, 0.05, '#4fae5a'], [0, 0.07, 0.04, 0.065, '#f2c230'], [0, 0.065, -0.04, 0.06, '#3f74c8'], [0, 0.06, -0.11, 0.045, '#e8762c'], [0.02, 0.05, -0.17, 0.032, '#4fae5a'], [0.05, 0.04, -0.21, 0.022, '#3f74c8']];
  for (const [dx, dy, dz, r, c] of lizard) b.add(G.ico(r, 1), c, { at: [PX + dx, ly + dy, lz + dz], scale: [1.2, 0.7, 1], mat: 'paint' });
  b.add(G.ico(0.04, 1), '#4fae5a', { at: [PX, ly + 0.09, lz + 0.17], scale: [1, 0.7, 1.3], mat: 'paint' });
  for (const [dx, dz] of [[-1, 0.08], [1, 0.08], [-1, -0.08], [1, -0.08]]) b.add(G.box(0.07, 0.02, 0.025), '#f2c230', { at: [PX + dx * 0.07, ly + 0.03, lz + dz], rot: [0, 0, dx * 0.5], mat: 'paint' });
  for (let i = 0; i < 14; i++) b.add(G.ico(0.012, 0), ['#d8452f', '#ffffff', '#2f6fc4', '#f2c230'][i % 4], { at: [PX + (rng() - 0.5) * 0.08, ly + 0.11, lz + 0.1 - i * 0.02], mat: 'paint' });
  b.add(G.cyl(0.12, 0.13, 0.06, 10, { base: true }), '#e6dcc6', { at: [PX, ly - 0.08, lz + 0.3] });
  // the hypostyle hall and the serpentine bench on its terrace
  const hz = z0 - n * step - 0.38;
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 6; k++) {
      const x = PX - 0.75 + k * 0.3;
      const z = hz + 0.22 - r * 0.22;
      b.add(G.cyl(0.042, 0.05, 0.46, 8, { base: true }), '#f1ebdc', { at: [x, Y0, z], to: '#fbf8f0' });
      b.add(G.cyl(0.065, 0.045, 0.04, 8, { base: true }), '#f1ebdc', { at: [x, Y0 + 0.46, z] });
    }
  }
  b.add(G.box(1.8, 0.07, 0.72, { base: true }), '#e6dcc6', { at: [PX, Y0 + 0.5, hz] });
  b.add(G.box(1.82, 0.025, 0.74, { base: true }), '#efe7d6', { at: [PX, Y0 + 0.57, hz] });
  const pal = ['#f4efe2', '#2f6fc4', '#e9c46a', '#4c9a5a', '#d07a4a', '#ffffff', '#5aa7d6', '#c9452f'];
  let prev = null;
  for (let i = 0; i <= 30; i++) {
    const x = PX - 0.88 + (i / 30) * 1.76;
    const z = hz + 0.3 - 0.07 * (1 - Math.cos((i / 30) * TAU * 3));
    if (prev) {
      const ang = -Math.atan2(z - prev[1], x - prev[0]);
      b.add(G.box(Math.hypot(x - prev[0], z - prev[1]) + 0.01, 0.07, 0.045, { base: true }), pal[Math.floor(rng() * pal.length)], { at: [(x + prev[0]) / 2, Y0 + 0.595, (z + prev[1]) / 2], rot: [0, ang, 0], mat: 'paint' });
    }
    prev = [x, z];
  }
  for (let i = 0; i < 12; i++) folk(b, PX - 0.8 + rng() * 1.6, hz - 0.3 + rng() * 0.5, rng, Y0 + 0.595);
  for (let i = 0; i < 8; i++) folk(b, PX - 1.1 + rng() * 2.2, FZ - 0.15 - rng() * 0.3, rng);
  // carob trees and pines round the park
  for (const [x, z, s] of [[PX - 2.2, FZ - 1.4, 0.9], [PX + 2.3, FZ - 1.3, 0.95], [PX - 1.6, FZ - 2.2, 0.85], [PX + 1.7, FZ - 2.3, 0.9]]) {
    PROPS.tree(b, x, z, { y: Y0, kind: 'pine', scale: s * 0.85, leaf: '#3f7a3a', leaf2: '#7fae58' });
  }
}

// ---------- La Rambla and the rest of the playing field ----------
// Everything the walker can step on gets only flat paint: one atlas of decals
// laid on the paving in a single transparent mesh.

const FAT = 512;
const FREG = {
  miro: [0, 0, 256, 256],
  dapple: [256, 0, 256, 256],
  grille: [0, 256, 128, 128],
  leaves: [128, 256, 128, 128],
  stall: [256, 256, 256, 64],
  kiosk: [256, 320, 256, 64],
  chalk: [0, 384, 128, 128],
  panot: [128, 384, 128, 128],
  manhole: [256, 384, 128, 128],
  hop: [384, 384, 128, 128],
};

function freg(name) {
  const [x, y, w, h] = FREG[name];
  const e = 1;
  return [(x + e) / FAT, (x + w - e) / FAT, 1 - (y + h - e) / FAT, 1 - (y + e) / FAT];
}

let fieldTexCache = null;
let fieldTexLanguage;
function fieldTex() {
  if (fieldTexCache && fieldTexLanguage === language.locale) return fieldTexCache;
  fieldTexLanguage = language.locale;
  fieldTexCache = canvasTex(FAT, FAT, (c) => {
    c.clearRect(0, 0, FAT, FAT);
    const rng = mulberry(1992);
    const region = (name, fn) => {
      const [x, y, w, h] = FREG[name];
      c.save();
      c.translate(x, y);
      c.beginPath();
      c.rect(0, 0, w, h);
      c.clip();
      fn(w, h);
      c.restore();
    };
    // Miro's mosaic in the middle of La Rambla
    region('miro', (w) => {
      const R = w / 2 - 3;
      const m = w / 2;
      c.fillStyle = '#efe9dc';
      c.beginPath();
      c.arc(m, m, R, 0, TAU);
      c.fill();
      c.save();
      c.beginPath();
      c.arc(m, m, R - 6, 0, TAU);
      c.clip();
      const blob = (x, y, rx, ry, a, col) => {
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(x, y, rx, ry, a, 0, TAU);
        c.fill();
      };
      blob(m - 40, m - 30, 46, 34, 0.4, '#2f5fb4');
      blob(m + 46, m + 10, 30, 42, -0.3, '#d8302a');
      blob(m - 20, m + 50, 34, 20, 0.2, '#f2c230');
      blob(m + 30, m - 58, 18, 18, 0, '#f2c230');
      blob(m - 70, m + 30, 14, 22, 0.5, '#3a8f4a');
      blob(m + 75, m - 45, 12, 12, 0, '#d8302a');
      c.strokeStyle = '#1d1d1f';
      c.lineWidth = 9;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(m - 95, m - 10);
      c.bezierCurveTo(m - 40, m - 90, m + 30, m + 80, m + 95, m - 5);
      c.stroke();
      c.lineWidth = 6;
      c.beginPath();
      c.arc(m + 46, m + 10, 30, 0.5, 3.8);
      c.stroke();
      c.beginPath();
      c.moveTo(m - 30, m + 40);
      c.lineTo(m - 10, m + 80);
      c.moveTo(m - 60, m - 70);
      c.lineTo(m - 30, m - 50);
      c.stroke();
      blob(m - 10, m - 6, 9, 9, 0, '#1d1d1f');
      // tesserae
      c.strokeStyle = 'rgba(255,255,255,0.35)';
      c.lineWidth = 1;
      for (let i = -m; i < m; i += 7) {
        c.beginPath();
        c.moveTo(0, m + i);
        c.lineTo(w, m + i);
        c.moveTo(m + i, 0);
        c.lineTo(m + i, w);
        c.stroke();
      }
      c.restore();
      c.strokeStyle = '#8f8a80';
      c.lineWidth = 6;
      c.beginPath();
      c.arc(m, m, R - 3, 0, TAU);
      c.stroke();
    });
    // dappled shade of a plane tree's crown
    region('dapple', (w, h) => {
      // a soft round pool of shade, broken by small sunflecks
      const g0 = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.48);
      g0.addColorStop(0, 'rgba(40,52,44,0.3)');
      g0.addColorStop(0.6, 'rgba(40,52,44,0.22)');
      g0.addColorStop(1, 'rgba(40,52,44,0)');
      c.fillStyle = g0;
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 46; i++) {
        const a = rng() * TAU;
        const r = Math.sqrt(rng()) * w * 0.4;
        const x = w / 2 + Math.cos(a) * r;
        const y = h / 2 + Math.sin(a) * r;
        const s = 4 + rng() * 9;
        const g = c.createRadialGradient(x, y, 0, x, y, s);
        g.addColorStop(0, 'rgba(0,0,0,0.85)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.fillRect(x - s, y - s, s * 2, s * 2);
      }
      c.globalCompositeOperation = 'source-over';
    });
    // an iron tree grille round a bed of earth
    region('grille', (w) => {
      const m = w / 2;
      c.fillStyle = '#b9ad98';
      c.fillRect(6, 6, w - 12, w - 12);
      c.fillStyle = '#7a6a58';
      c.beginPath();
      c.arc(m, m, 54, 0, TAU);
      c.fill();
      c.strokeStyle = '#4a4440';
      c.lineWidth = 4;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU;
        c.beginPath();
        c.moveTo(m + Math.cos(a) * 20, m + Math.sin(a) * 20);
        c.lineTo(m + Math.cos(a) * 52, m + Math.sin(a) * 52);
        c.stroke();
      }
      for (const r of [20, 36, 52]) {
        c.beginPath();
        c.arc(m, m, r, 0, TAU);
        c.stroke();
      }
      c.fillStyle = '#4a3a2c';
      c.beginPath();
      c.arc(m, m, 17, 0, TAU);
      c.fill();
      c.fillStyle = '#6b5440';
      c.beginPath();
      c.arc(m, m, 11, 0, TAU);
      c.fill();
    });
    // fallen plane leaves
    region('leaves', (w, h) => {
      for (let i = 0; i < 22; i++) {
        const x = 10 + rng() * (w - 20);
        const y = 10 + rng() * (h - 20);
        const s = 5 + rng() * 4;
        c.save();
        c.translate(x, y);
        c.rotate(rng() * TAU);
        c.fillStyle = ['#c98a2e', '#d9a640', '#a8642a', '#b9a03a', '#8a9a3a'][Math.floor(rng() * 5)];
        c.beginPath();
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * TAU;
          c.lineTo(Math.cos(a) * s, Math.sin(a) * s);
          c.lineTo(Math.cos(a + 0.6) * s * 0.45, Math.sin(a + 0.6) * s * 0.45);
        }
        c.fill();
        c.restore();
      }
    });
    // painted outlines where the flower stalls and kiosks stand
    const outline = (w, h, label, icon, tint) => {
      c.fillStyle = tint;
      c.fillRect(4, 4, w - 8, h - 8);
      c.strokeStyle = 'rgba(255,255,255,0.95)';
      c.lineWidth = 5;
      c.setLineDash([12, 6]);
      c.strokeRect(4, 4, w - 8, h - 8);
      c.setLineDash([]);
      c.fillStyle = 'rgba(255,255,255,0.95)';
      c.font = 'bold 26px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(label, w / 2, h / 2 + 1, w - 80);
      icon(26, h / 2);
      icon(w - 26, h / 2);
    };
    region('stall', (w, h) => outline(w, h, t('flowers'), (x, y) => {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        c.fillStyle = 'rgba(240,120,150,0.85)';
        c.beginPath();
        c.arc(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 5, 0, TAU);
        c.fill();
      }
      c.fillStyle = 'rgba(250,210,70,0.95)';
      c.beginPath();
      c.arc(x, y, 4, 0, TAU);
      c.fill();
    }, 'rgba(90,160,70,0.45)'));
    region('kiosk', (w, h) => outline(w, h, t('kiosk'), (x, y) => {
      c.fillStyle = 'rgba(255,255,255,0.8)';
      c.fillRect(x - 9, y - 11, 18, 22);
      c.fillStyle = 'rgba(80,90,110,0.7)';
      for (let i = 0; i < 4; i++) c.fillRect(x - 6, y - 7 + i * 5, 12, 2);
    }, 'rgba(60,110,170,0.42)'));
    // chalk drawing: the sun and Sant Jordi's dragon
    region('chalk', (w) => {
      c.lineCap = 'round';
      c.lineWidth = 3.5;
      c.strokeStyle = 'rgba(250,215,80,0.85)';
      c.beginPath();
      c.arc(40, 40, 16, 0, TAU);
      c.stroke();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        c.beginPath();
        c.moveTo(40 + Math.cos(a) * 21, 40 + Math.sin(a) * 21);
        c.lineTo(40 + Math.cos(a) * 29, 40 + Math.sin(a) * 29);
        c.stroke();
      }
      c.strokeStyle = 'rgba(110,200,120,0.85)';
      c.beginPath();
      c.moveTo(20, 100);
      c.bezierCurveTo(40, 70, 60, 120, 80, 90);
      c.bezierCurveTo(95, 70, 110, 80, 112, 64);
      c.stroke();
      c.strokeStyle = 'rgba(240,90,80,0.85)';
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.moveTo(34 + i * 14, 92 - (i % 2) * 6);
        c.lineTo(40 + i * 14, 80 - (i % 2) * 6);
        c.lineTo(46 + i * 14, 92 - (i % 2) * 6);
        c.stroke();
      }
      c.strokeStyle = 'rgba(120,180,240,0.85)';
      c.beginPath();
      c.arc(108, 62, 6, 0, TAU);
      c.stroke();
      void w;
    });
    // a patch of panots: the flower tiles of Barcelona's pavements
    region('panot', (w) => {
      const n = 4;
      const s = w / n;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const x = i * s;
          const y = j * s;
          c.fillStyle = 'rgba(150,140,128,0.55)';
          c.fillRect(x + 1, y + 1, s - 2, s - 2);
          c.fillStyle = 'rgba(205,196,182,0.9)';
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * TAU + Math.PI / 4;
            c.beginPath();
            c.ellipse(x + s / 2 + Math.cos(a) * s * 0.2, y + s / 2 + Math.sin(a) * s * 0.2, s * 0.17, s * 0.1, a, 0, TAU);
            c.fill();
          }
          c.beginPath();
          c.arc(x + s / 2, y + s / 2, s * 0.08, 0, TAU);
          c.fill();
          for (const [cx, cy] of [[x, y], [x + s, y], [x, y + s], [x + s, y + s]]) {
            c.beginPath();
            c.arc(cx, cy, s * 0.12, 0, TAU);
            c.fill();
          }
        }
      }
    });
    // a cast-iron manhole cover with the city's name
    region('manhole', (w) => {
      const m = w / 2;
      c.fillStyle = '#4e5156';
      c.beginPath();
      c.arc(m, m, m - 6, 0, TAU);
      c.fill();
      c.strokeStyle = '#6e7278';
      c.lineWidth = 3;
      for (const r of [m - 10, m - 26]) {
        c.beginPath();
        c.arc(m, m, r, 0, TAU);
        c.stroke();
      }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        c.beginPath();
        c.moveTo(m + Math.cos(a) * (m - 26), m + Math.sin(a) * (m - 26));
        c.lineTo(m + Math.cos(a) * (m - 10), m + Math.sin(a) * (m - 10));
        c.stroke();
      }
      c.fillStyle = '#7a7e84';
      c.font = 'bold 20px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('BCN', m, m);
    });
    // hopscotch in pink and blue chalk
    region('hop', (w, h) => {
      c.strokeStyle = 'rgba(245,160,200,0.85)';
      c.lineWidth = 3;
      const s = 22;
      const cells = [[0, 0], [0, 1], [-0.5, 2], [0.5, 2], [0, 3], [-0.5, 4], [0.5, 4]];
      for (const [i, j] of cells) c.strokeRect(w / 2 + i * s - s / 2, h - 12 - (j + 1) * s * 0.98, s, s * 0.98);
      c.strokeStyle = 'rgba(140,190,250,0.85)';
      c.beginPath();
      c.arc(w / 2, h - 12 - 5.4 * s, s * 0.5, Math.PI, 0);
      c.stroke();
    });
  });
  return fieldTexCache;
}

// A flat decal on the ground, w along x and dp along z, turned by `rot`.
function decal(list, name, x, z, w, dp, rot, y) {
  const g = new THREE.PlaneGeometry(w, dp);
  g.rotateX(-Math.PI / 2);
  const f = fitUV(g, freg(name));
  if (rot) f.rotateY(rot);
  f.translate(x, y, z);
  for (const k of Object.keys(f.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') f.deleteAttribute(k);
  list.push(f);
}

// A slender iron lamp with a crook and a lantern, for the hedges.
function slenderLamp(b, x, z, s = 1) {
  const iron = '#2a3038';
  const P = (dx, dy) => [x + dx * s, PAVE_H + dy * s, z];
  b.add(G.cyl(0.016 * s, 0.026 * s, 1.0 * s, 6, { base: true }), iron, { at: P(0, 0), mat: 'metal' });
  b.add(G.cyl(0.035 * s, 0.04 * s, 0.08 * s, 6, { base: true }), iron, { at: P(0, 0), mat: 'metal' });
  b.add(G.tube([P(0, 0.95), P(0.02, 1.08), P(0.1, 1.15), P(0.19, 1.1), P(0.2, 1.03)], 0.01 * s, 10, 4), iron, { mat: 'metal' });
  b.add(G.tube([P(0, 0.8), P(0.06, 0.86), P(0.06, 0.94), P(0, 0.95)], 0.007 * s, 6, 3), iron, { mat: 'metal' });
  b.add(G.cone(0.05 * s, 0.05 * s, 6), iron, { at: P(0.2, 1.02), mat: 'metal' });
  b.add(G.cyl(0.035 * s, 0.025 * s, 0.08 * s, 6), '#fff3c9', { at: P(0.2, 0.96), mat: 'glow' });
}

function pigeon(b, x, z, a, rng) {
  const y = PAVE_H;
  b.add(G.ico(0.026, 0), rng() < 0.3 ? '#8f8a86' : '#6f737c', { at: [x, y + 0.025, z], scale: [1.5, 0.8, 0.9], rot: [0, a, 0], mat: 'flat' });
  b.add(G.ico(0.014, 0), '#5f646c', { at: [x + Math.cos(a) * 0.035, y + 0.045, z - Math.sin(a) * 0.035], mat: 'flat' });
}

function buildField(ctx) {
  const { game, field: F } = ctx;
  const d = F.d;
  const b = ctx.bake;
  const list = [];
  const maxHalf = Math.max(...F.half);
  const cL = Math.max(0, CENTER - maxHalf - 3);
  const cR = Math.min(game.cells[0].length - 1, CENTER + maxHalf + 3);
  const rng = mulberry(404 + Math.round(d * 100));
  const Ys = PAVE_H + 0.004;
  const Yd = PAVE_H + 0.006;
  const Yl = PAVE_H + 0.008;

  // ---- La Rambla: every run of promenade rows ----
  const runs = [];
  game.rows.forEach((row, r) => {
    if (row.kind !== 'safe' || row.style !== 'rambla') return;
    const last = runs[runs.length - 1];
    if (last && last[1] === r - 1) last[1] = r;
    else runs.push([r, r]);
  });
  for (const [rA, rB] of runs) {
    const zA = rA * d;
    const zB = (rB + 1) * d;
    const W = zB - zA;
    const zc = (zA + zB) / 2;
    const tz = [zA + Math.min(0.32, W * 0.15), zB - Math.min(0.32, W * 0.15)];
    for (let c = cL; c <= cR; c++) {
      const k = c - CENTER;
      const x = F.x(c);
      // the plane trees' grilles along both edges, and their dappled shade
      if (((k % 2) + 2) % 2 === 0) {
        for (const z of tz) {
          decal(list, 'grille', x, z, 0.3, 0.3, 0, Yd);
          decal(list, 'dapple', x + 0.45, z + (z < zc ? 0.15 : -0.15), 2.0, Math.min(1.6, W * 0.66), rng() * TAU, Ys);
        }
      }
      // fallen leaves
      for (let i = 0; i < 2; i++) {
        decal(list, 'leaves', x - 0.5 + rng(), zA + 0.25 + rng() * (W - 0.5), 0.55, 0.55, rng() * TAU, Yl);
      }
      // down the middle: Miro's mosaic, stalls and kiosks, chalk
      const m = ((k % 9) + 9) % 9;
      if (k === 2) {
        const D = Math.min(1.35, W * 0.62);
        decal(list, 'miro', x, zc, D, D, 0.3, Yd);
        for (let i = 0; i < 5; i++) {
          const a = rng() * TAU;
          pigeon(b, x + Math.cos(a) * (D * 0.55 + 0.1), zc + Math.sin(a) * (D * 0.4), rng() * TAU, rng);
        }
      } else if (m === 6) {
        decal(list, 'stall', x + 0.5, zc, 1.7, 0.42, 0, Yd);
      } else if (m === 0) {
        decal(list, 'kiosk', x + 0.5, zc, 1.3, 0.34, 0, Yd);
      } else if (k === -3 || k === 11 || k === -16) {
        decal(list, 'chalk', x, zc, 0.62, 0.62, 0.2, Yd);
      } else if (k === 7 || k === -10) {
        decal(list, 'hop', x, zc, 0.6, 0.6, Math.PI / 2, Yd);
      }
    }
  }

  // ---- the other cells the walker uses: panots, manholes, a few leaves ----
  game.rows.forEach((row, r) => {
    if (row.kind === 'lane' || row.kind === 'goal' || row.style === 'rambla') return;
    const z = F.z(r);
    for (let c = cL; c <= cR; c++) {
      const cell = game.cells[r][c];
      if (!cell || cell.k !== 'walk' || cell.style === 'hedge') continue;
      const k = c - CENTER;
      const x = F.x(c);
      const h = ((k * 7 + r * 13) % 11 + 11) % 11;
      if (h === 3) decal(list, 'panot', x + 0.1, z, 0.56, Math.min(0.56, d * 0.56), 0, Yd);
      else if (h === 7) decal(list, 'manhole', x - 0.15, z + d * 0.18, 0.36, 0.36, rng() * TAU, Yd);
      else if (h === 9) decal(list, 'leaves', x, z, 0.5, 0.5, rng() * TAU, Yl);
    }
  });

  // ---- slender lamps rising out of the hedges by the photo spots ----
  game.rows.forEach((row, r) => {
    const cells = game.cells[r];
    for (let c = cL; c <= cR; c++) {
      if (!cells[c] || cells[c].style !== 'hedge') continue;
      if (!cells[c - 1] || cells[c - 1].style !== 'hedge' || !cells[c + 1] || cells[c + 1].style !== 'hedge') continue;
      if ((((c - CENTER) % 4) + 4) % 4 !== 2) continue;
      slenderLamp(b, F.x(c), F.z(r));
    }
  });

  const object = new THREE.Group();
  object.name = 'barcelona-field';
  if (list.length) {
    const mesh = new THREE.Mesh(
      mergeGeometries(list, false),
      new THREE.MeshStandardMaterial({
        map: fieldTex(), transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }),
    );
    for (const g of list) g.dispose();
    mesh.receiveShadow = true;
    mesh.renderOrder = 1;
    object.add(mesh);
  }
  return { object };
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
  localisedSigns: true,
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

  // The landmark band. Heroes within x 0.8 to 12.2 so that an upright phone
  // shows them: Placa Reial and the Cathedral on the left, the Sagrada Familia
  // in the middle, Casa Batllo and La Pedrera on the right with Torre Glories
  // behind. The beach and the W Hotel dress the left wing, Park Guell the right.
  build() {
    const b = new Bake();
    const rng = mulberry(404);
    const object = new THREE.Group();
    object.name = 'barcelona-band';
    const eix = new TexBake();
    const sp = new TexBake();
    const gl = new TexBake();
    const sail = new TexBake();
    const at = new TexBake();

    // ----- the sea, the beach and the W Hotel on its breakwater -----
    const sea = seaMesh();
    object.add(sea.mesh);
    const WX = 0.75;
    const WZ = -5.3;
    seafront(b, rng, WX, WZ);
    b.add(rb(2.2, 0.2, 1.5, 0.07, { base: true }), '#cfc3aa', { at: [WX - 0.1, Y0 - 0.08, WZ], to: '#e6dcc6' });
    wHotel(b, sail, WX + 0.15, WZ);
    palm(b, WX - 0.95, WZ + 0.55, 0.95, 31);
    palm(b, WX - 0.6, WZ + 0.62, 1.05, 32);
    for (const [x, s] of [[-8.6, 1.1], [-7.1, 1.15], [-5.5, 1.05], [-4.0, 1.15], [-1.4, 1.1], [0.0, 1.05]]) palm(b, x, -1.25, s, Math.round(x * 3 + 60));
    for (let i = 0; i < 30; i++) folk(b, -10 + rng() * 10, -0.95 - rng() * 0.9, rng, Y0 + 0.015);

    // ----- the Gothic Quarter -----
    gothicQuarter(b, at, rng);
    // Via Laietana between the old town and the Sagrada Familia
    b.add(G.box(0.36, 0.008, 4.4, { base: true }), '#5b5e64', { at: [3.9, Y0, -2.75] });
    for (let i = 0; i < 4; i++) tinyCar(b, 3.82 + (i % 2) * 0.16, -1.2 - i * 0.95, Math.PI / 2, ['#1d1f23', '#c2483e', '#f1ece0', '#2f3f55'][i]);

    // ----- Sagrada Familia with a crane over the unfinished Glory front -----
    const SX = 6.75;
    const SZ = -3.0;
    sagrada(b, sp, SX, SZ);
    const jib = crane(b, 4.5, -4.55, 2.8);
    object.add(jib);
    // Placa de Gaudi: the pond that mirrors the facade, lawns and trees
    b.add(G.cyl(1, 1, 0.03, 24, { base: true }), '#6fae58', { at: [SX, Y0, -0.98], scale: [1.75, 1, 0.34] });
    b.add(G.cyl(1, 1, 0.02, 24, { base: true }), '#e6dcc6', { at: [SX, Y0 + 0.02, -0.98], scale: [1.2, 1, 0.22] });
    b.add(G.cyl(1, 1, 0.02, 24, { base: true }), '#3aa6cf', { at: [SX, Y0 + 0.028, -0.98], scale: [1.12, 1, 0.185], mat: 'paint' });
    for (const [x, z, s] of [[-1.55, -0.95, 0.8], [1.55, -0.98, 0.85]]) tree(b, SX + x, z, s, Math.round(x * 10));
    for (let i = 0; i < 18; i++) folk(b, SX - 1.8 + rng() * 3.6, -0.6 - rng() * 0.25, rng);
    for (let i = 0; i < 8; i++) folk(b, SX - 1.2 + rng() * 2.4, -1.35 - rng() * 0.08, rng, Y0 + 0.08);

    // ----- Passeig de Gracia: Casa Amatller and Casa Batllo -----
    const FZ = -0.92;
    passeig(b, at, eix, rng, FZ);
    modernistaLamp(b, 8.62, -0.68, 0, 1);
    modernistaLamp(b, 11.45, -0.68, Math.PI, 2);
    for (const [x, z] of [[9.4, -2.0], [10.25, -2.05], [9.85, -2.75]]) tree(b, x, z, 0.75, Math.round(x * 9));

    // ----- La Pedrera and Torre Glories -----
    pedrera(b, 12.55, -1.95, rng);
    for (let i = 0; i < 6; i++) folk(b, 11.6 + rng() * 1.9, -0.65 - rng() * 0.2, rng);
    const GX = 11.55;
    const GZ = -3.85;
    glories(b, gl, GX, GZ);
    for (let i = 0; i < 6; i++) {
      const a = -2.6 + (i / 5) * 2.0;
      tree(b, GX + Math.cos(a) * 1.25, GZ + Math.sin(a) * 1.1, 0.6, i + 40, true);
    }

    // ----- Park Guell -----
    parkGuell(b, at, rng, 17.4, -0.85);

    // ----- Eixample -----
    const backX = [3.4, 6.15, 8.9, 11.65, 14.4, 17.15, 19.9, 22.65, 25.4];
    backX.forEach((x, i) => eixBlock(eix, b, x, -6.3, 2.3, i + 1));
    [14.2, 16.6, 19.0, 21.4, 23.8].forEach((x, i) => eixBlock(eix, b, x, -4.15, 1.9, i + 21, { d: 0.5 }));
    eixBlock(eix, b, 21.65, -1.72, 1.9, 31, { d: 0.5 });
    eixBlock(eix, b, 24.15, -1.72, 1.9, 32, { d: 0.5 });
    // streets and their plane trees
    const road = '#5b5e64';
    b.add(G.box(30, 0.008, 0.18, { base: true }), road, { at: [17, Y0, -5.06] });
    for (let i = 0; i < backX.length - 1; i++) b.add(G.box(0.42, 0.008, 2.3, { base: true }), road, { at: [backX[i] + 1.375, Y0, -6.3] });
    for (let x = 2.2; x < 26; x += 0.85) tree(b, x, -4.97, 0.45, Math.round(x * 7), true);
    for (let i = 0; i < 10; i++) tinyCar(b, 2.5 + i * 2.4 + rng(), -5.06, 0, ['#1d1f23', '#c2483e', '#f1ece0', '#2f3f55', '#e8c057'][i % 5]);
    for (const [x, s] of [[20.3, 1.1], [23.0, 1.15], [25.4, 1.1]]) palm(b, x, -2.95, s, Math.round(x * 5));

    // ----- assemble -----
    object.add(b.build());
    object.add(eix.build(new THREE.MeshStandardMaterial({ map: eixampleTex(), vertexColors: true, roughness: 0.92 })));
    object.add(sp.build(new THREE.MeshStandardMaterial({ map: spireTex(), vertexColors: true, roughness: 0.95 })));
    const gTex = gloriesTex();
    object.add(gl.build(new THREE.MeshStandardMaterial({
      map: gTex, vertexColors: true, roughness: 0.28, metalness: 0.2, emissive: new THREE.Color('#ffffff'), emissiveMap: gTex, emissiveIntensity: 0.16,
    })));
    object.add(sail.build(new THREE.MeshStandardMaterial({ map: sailTex(), vertexColors: true, roughness: 0.16, metalness: 0.3 })));
    const aTex = atlasTex();
    const atMesh = at.build(new THREE.MeshStandardMaterial({ map: aTex, vertexColors: true, roughness: 0.6, metalness: 0.05, alphaTest: 0.5, side: THREE.DoubleSide }));
    atMesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: aTex, alphaTest: 0.5, side: THREE.DoubleSide });
    object.add(atMesh);

    // ----- things that move -----
    const fleet = new THREE.Group();
    const boats = [
      [-0.9, -2.75, 0.4, '#ffffff', '#2f6fc4', '#f2c230'],
      [-3.6, -4.3, -0.5, '#f4f1ea', '#d8452f', '#ffffff'],
      [-6.9, -3.1, 0.9, '#ffffff', '#2f7a5c', '#e8452f'],
      [-2.4, -6.2, 2.6, '#f4f1ea', '#2f6fc4', '#ffffff'],
      [-5.2, -6.6, -0.2, '#ffffff', '#e8762c', '#ffffff'],
    ].map(([x, z, ry, hull, stripe, s2], i) => {
      const g = sailboat(hull, stripe, s2);
      g.position.set(x, Y0 + 0.005, z);
      g.rotation.y = ry;
      fleet.add(g);
      return { g, ph: i * 1.7 };
    });
    object.add(fleet);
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
      gulls.position.set(-1.6, 2.3, -3.2);
      object.add(gulls);
    }

    return {
      object,
      update(t) {
        sea.map.offset.set(t * 0.014, t * 0.008);
        jib.rotation.y = -2.0 + Math.sin(t * 0.13) * 0.4;
        for (const o of boats) {
          o.g.rotation.z = Math.sin(t * 1.1 + o.ph) * 0.06;
          o.g.position.y = Y0 + 0.008 + Math.sin(t * 1.4 + o.ph) * 0.012;
        }
        gulls.rotation.y = t * 0.22;
        gulls.position.y = 2.3 + Math.sin(t * 0.5) * 0.12;
      },
    };
  },

  // La Rambla's paint and paving, and lamps in the hedges; see buildField.
  field(ctx) {
    return buildField(ctx);
  },
};
