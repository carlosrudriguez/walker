/**
 * Surface detail for Belgrade, painted instead of modelled: masonry with moss
 * and cracks, clay roof tiles, marble courses, copper sheets, board-marked
 * concrete, stucco, shop signs and foliage. Each skin is a pale tiling texture that multiplies the
 * vertex colours, so the palettes stay in the models. clad() adds a clad shape
 * to a Bake; peel() takes the clad parts out of the finished Bake as one mesh
 * per skin. Uses kit.js and the vendored geometry merger.
 */
import { THREE, canvasTex, col, mulberry } from '../../kit.js';
import { mergeGeometries } from '../../../../vendor/BufferGeometryUtils.js';

export const grey = (v, a = 1) => 'rgba(' + Math.round(255 * v) + ',' + Math.round(252 * v) + ',' + Math.round(246 * v) + ',' + a + ')';

// Soft blotches; they are drawn twice near the edges so that the skin tiles.
export function blotches(c, w, h, rand, n, tone, r0, r1) {
  for (let i = 0; i < n; i++) {
    const x = rand() * w,
      y = rand() * h,
      r = r0 + rand() * (r1 - r0);
    for (const u of [x - w, x, x + w])
      for (const v of [y - h, y, y + h]) {
        if (u + r < 0 || u - r > w || v + r < 0 || v - r > h) continue;
        const g = c.createRadialGradient(u, v, 0, u, v, r);
        g.addColorStop(0, tone);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(u - r, v - r, 2 * r, 2 * r);
      }
  }
}

function stone(c, w, h) {
  const rand = mulberry(5),
    rows = 64,
    dy = h / rows;
  c.fillStyle = '#9a8c80';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < rows; i++) {
    let x = -rand() * 30;
    const end = x + w;
    while (x < end - 1) {
      let l = 16 + rand() * 34;
      if (end - x - l < 14) l = end - x;
      const v = 0.8 + rand() * 0.2,
        warm = rand();
      for (const u of [x, x + w]) {
        c.fillStyle = warm < 0.12 ? '#dcc0a4' : warm > 0.9 ? '#c3c2bd' : grey(v);
        c.beginPath();
        c.roundRect(u + 1, i * dy + 1, l - 2, dy - 2, 3);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.35)';
        c.fillRect(u + 3, i * dy + 1.4, l - 6, 1.6);
        c.fillStyle = 'rgba(70,52,44,0.28)';
        c.fillRect(u + 2, (i + 1) * dy - 3.4, l - 4, 2);
        if (warm > 0.3 && warm < 0.42) {
          c.fillStyle = 'rgba(80,62,52,0.35)';
          c.fillRect(u + l * 0.4, i * dy + 4, 1.4, dy - 7);
        }
      }
      x += l;
    }
  }
  blotches(c, w, h, rand, 46, 'rgba(116,98,84,0.22)', 30, 130);
  blotches(c, w, h, rand, 24, 'rgba(118,132,74,0.3)', 14, 60);
  // cracks
  c.strokeStyle = 'rgba(64,48,42,0.5)';
  c.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    let x = 60 + rand() * (w - 120),
      y = 60 + rand() * (h - 160);
    c.beginPath();
    c.moveTo(x, y);
    for (let k = 0; k < 6; k++) c.lineTo((x += (rand() - 0.5) * 22), (y += 6 + rand() * 12));
    c.stroke();
  }
}

function tile(c, w, h) {
  const rand = mulberry(8),
    rows = 16,
    cols = 26,
    dy = h / rows,
    dx = w / cols;
  c.fillStyle = grey(0.42);
  c.fillRect(0, 0, w, h);
  for (let i = -1; i <= rows; i++) {
    const row = (i + rows) % rows;
    const pick = mulberry(row * 31 + 7);
    for (let j = 0; j < cols; j++) {
      const v = 0.74 + pick() * 0.26,
        x = (j + (row % 2) / 2) * dx;
      for (const u of [x, x - w]) {
        const g = c.createLinearGradient(0, i * dy, 0, (i + 1.25) * dy);
        g.addColorStop(0, grey(v * 0.62));
        g.addColorStop(0.4, grey(v));
        g.addColorStop(1, grey(Math.min(1, v * 1.06)));
        c.fillStyle = g;
        c.beginPath();
        c.roundRect(u + 0.8, i * dy, dx - 1.6, dy * 1.12, [0, 0, dx * 0.42, dx * 0.42]);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.22)';
        c.fillRect(u + dx * 0.22, i * dy + dy * 0.35, dx * 0.16, dy * 0.5);
      }
    }
  }
  blotches(c, w, h, rand, 20, 'rgba(96,70,58,0.22)', 20, 90);
  blotches(c, w, h, rand, 9, 'rgba(140,140,84,0.24)', 10, 40);
}

function marble(c, w, h) {
  const rand = mulberry(12),
    rows = 12,
    dy = h / rows;
  c.fillStyle = grey(0.985);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < rows; i++) {
    const n = 5 + (i % 2);
    for (let j = 0; j < n; j++) {
      const x = ((j + (i % 3) * 0.33) / n) * w,
        l = w / n;
      for (const u of [x, x - w]) {
        c.fillStyle = grey(0.93 + rand() * 0.07);
        c.fillRect(u + 1, i * dy + 1, l - 2, dy - 2);
        c.fillStyle = 'rgba(150,128,112,0.5)';
        c.fillRect(u, i * dy, 1.6, dy);
      }
    }
    c.fillStyle = 'rgba(150,128,112,0.55)';
    c.fillRect(0, i * dy, w, 1.8);
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.fillRect(0, i * dy + 1.8, w, 1.6);
  }
  blotches(c, w, h, rand, 24, 'rgba(178,156,138,0.16)', 40, 130);
  for (let i = 0; i < 70; i++) {
    const x = rand() * w,
      y = rand() * h;
    c.fillStyle = 'rgba(150,130,116,0.10)';
    c.fillRect(x, y, 1.5 + rand() * 3, 20 + rand() * 70);
  }
}

// One tile is four sheets wide, with standing seams between them.
function copper(c, w, h) {
  const rand = mulberry(15);
  c.fillStyle = grey(0.86);
  c.fillRect(0, 0, w, h);
  blotches(c, w, h, rand, 40, 'rgba(255,255,255,0.45)', 14, 70);
  blotches(c, w, h, rand, 22, 'rgba(40,92,84,0.15)', 24, 90);
  for (let i = 0; i < 150; i++) {
    c.fillStyle = i % 3 ? 'rgba(240,255,248,0.32)' : 'rgba(30,76,72,0.26)';
    c.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 20 + rand() * 110);
  }
  for (let j = 0; j < 4; j++) {
    const x = (j * w) / 4;
    for (let k = 0; k < 4; k++) {
      const y = ((k + (j % 2) / 2) * h) / 4;
      c.fillStyle = 'rgba(24,70,66,0.5)';
      c.fillRect(x, y, w / 4, 2.4);
      c.fillStyle = 'rgba(255,255,255,0.4)';
      c.fillRect(x, y + 2.4, w / 4, 1.6);
    }
    c.fillStyle = 'rgba(20,62,60,0.62)';
    c.fillRect(x, 0, 5, h);
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.fillRect(x + 5, 0, 4, h);
  }
}

function concrete(c, w, h) {
  const rand = mulberry(19),
    cols = 8,
    rows = 12;
  c.fillStyle = grey(0.93);
  c.fillRect(0, 0, w, h);
  for (let j = 0; j < cols; j++)
    for (let i = 0; i < rows; i++) {
      const x = (j * w) / cols,
        y = (i * h) / rows,
        u = w / cols,
        v = h / rows;
      c.fillStyle = grey(0.84 + rand() * 0.15);
      c.fillRect(x, y, u, v);
      for (let k = 1; k < 6; k++) {
        c.fillStyle = 'rgba(80,72,68,0.10)';
        c.fillRect(x + (k * u) / 6, y, 1.4, v);
      }
      c.fillStyle = 'rgba(70,62,60,0.5)';
      c.fillRect(x, y, u, 2);
      c.fillRect(x, y, 2, v);
      for (const [a, e] of [[0.2, 0.25], [0.8, 0.25], [0.2, 0.75], [0.8, 0.75]]) {
        c.beginPath();
        c.arc(x + a * u, y + e * v, 2, 0, 7);
        c.fill();
      }
    }
  for (let i = 0; i < 120; i++) {
    const y = Math.floor(rand() * rows) * (h / rows),
      x = rand() * w,
      l = 30 + rand() * 150,
      g = c.createLinearGradient(0, y, 0, y + l);
    g.addColorStop(0, i % 4 ? 'rgba(72,62,58,0.26)' : 'rgba(255,250,240,0.4)');
    g.addColorStop(1, 'rgba(72,62,58,0)');
    c.fillStyle = g;
    c.fillRect(x, y, 3 + rand() * 10, l);
  }
  blotches(c, w, h, rand, 18, 'rgba(96,86,80,0.18)', 40, 140);
}

function leaf(c, w, h) {
  const rand = mulberry(23);
  c.fillStyle = grey(0.62);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 2300; i++) {
    const x = rand() * w,
      y = rand() * h,
      k = i / 2300,
      r = 5 + rand() * 7,
      a = rand() * 3.1;
    c.fillStyle = grey(0.5 + 0.5 * Math.min(1, k * 0.75 + rand() * 0.3), 0.92);
    for (const u of [x - w, x, x + w])
      for (const v of [y - h, y, y + h]) {
        if (u < -14 || u > w + 14 || v < -14 || v > h + 14) continue;
        c.beginPath();
        c.ellipse(u, v, r, r * 0.52, a, 0, 7);
        c.fill();
      }
  }
}

function plaster(c, w, h) {
  const rand = mulberry(31);
  c.fillStyle = grey(0.96);
  c.fillRect(0, 0, w, h);
  blotches(c, w, h, rand, 50, 'rgba(255,255,255,0.5)', 20, 90);
  blotches(c, w, h, rand, 40, 'rgba(120,96,84,0.13)', 16, 80);
  for (let i = 0; i < 90; i++) {
    const y = rand() * h,
      l = 20 + rand() * 90,
      g = c.createLinearGradient(0, y, 0, y + l);
    g.addColorStop(0, 'rgba(96,74,66,0.2)');
    g.addColorStop(1, 'rgba(96,74,66,0)');
    c.fillStyle = g;
    c.fillRect(rand() * w, y, 2 + rand() * 6, l);
  }
}

// Shop signs, top to bottom: bakery, tavern, bookshop, florist.
export const SIGNS = 4;
function signs(c, w, h) {
  const names = [['ПЕКАРА', '#7c3f2c', '#ffe7b0'], ['КАФАНА', '#2f4a3c', '#ffe9b8'], ['КЊИЖАРА', '#2c3f60', '#fff0d4'], ['ЦВЕЋАРА', '#6c3450', '#ffe4e0']],
    dy = h / SIGNS;
  names.forEach(([name, ground, ink], i) => {
    c.fillStyle = ground;
    c.fillRect(0, i * dy, w, dy);
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.strokeRect(7, i * dy + 7, w - 14, dy - 14);
    c.fillStyle = ink;
    c.font = '700 ' + Math.round(dy * 0.56) + 'px Georgia, "Times New Roman", serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(name, w / 2, (i + 0.54) * dy, w - 60);
  });
}
// A board facing +z that shows sign number `i`.
export function signboard(b, i, w, h, at) {
  const g = new THREE.PlaneGeometry(w, h),
    uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / SIGNS);
  clad(b, 'signs', g, '#ffffff', { at, wrap: [1, 1] });
}

// [painter, pixels, scene units across one tile, brightness, casts a shadow]
export const SKINS = {
  stone: [stone, 1024, 3.4, 1.16, false],
  tile: [tile, 512, 0.86, 1.24, true],
  marble: [marble, 1024, 2.1, 1.04, true],
  copper: [copper, 512, 1, 1.14, true],
  concrete: [concrete, 1024, 3.0, 1.12, true],
  plaster: [plaster, 512, 1.7, 1.06, true],
  signs: [signs, 512, 1, 1.15, false],
  leaf: [leaf, 512, 0.5, 1.5, true],
};
const WARMTH = [0.97, 0.89, 0.81]; // as grade() in ../rio/shapes.js, which leaves textured parts alone
const deepen = (c) => WARMTH.map((k, i) => k * Math.pow([c.r, c.g, c.b][i], 1.32));

/**
 * Add `geometry` with a skin. The pattern follows the scene's own units;
 * `wrap: [across, up]` repeats it along the geometry's own uv instead, for
 * domes and shafts. `to` is the colour at the top, as in Bake.add().
 */
export function clad(b, skin, geometry, colour, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], to = colour, wrap } = {}) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  const s = typeof scale === 'number' ? [scale, scale, scale] : scale;
  g.scale(...s);
  const p = g.attributes.position,
    uv = new Float32Array(p.count * 2),
    own = g.attributes.uv,
    size = SKINS[skin][2];
  const e = new THREE.Vector3(),
    f = new THREE.Vector3(),
    q = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    q.fromBufferAttribute(p, i);
    e.fromBufferAttribute(p, i + 1).sub(q);
    f.fromBufferAttribute(p, i + 2).sub(q);
    // each face takes the pattern along its own level line and up its slope
    const n = e.cross(f).normalize(),
      across = Math.abs(n.y) > 0.98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(n.z, 0, -n.x).normalize(),
      up = n.cross(across);
    for (let k = i; k < i + 3; k++) {
      q.fromBufferAttribute(p, k);
      uv.set(wrap && own ? [own.getX(k) * wrap[0], own.getY(k) * wrap[1]] : [q.dot(across) / size, q.dot(up) / size], k * 2);
    }
  }
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1));
  g.applyMatrix4(m);
  g.computeBoundingBox();
  const y0 = g.boundingBox.min.y,
    span = Math.max(1e-6, g.boundingBox.max.y - y0),
    low = deepen(col(colour)),
    high = deepen(col(to)),
    colours = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = (p.getY(i) - y0) / span;
    for (let j = 0; j < 3; j++) colours[i * 3 + j] = low[j] + (high[j] - low[j]) * k;
  }
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  (b.parts[skin] || (b.parts[skin] = [])).push(g);
}

// Take every clad part out of the Bake and return one mesh per skin.
export function peel(b) {
  const meshes = [];
  for (const [skin, [paint, px, , bright, casts]] of Object.entries(SKINS)) {
    const list = b.parts[skin];
    delete b.parts[skin];
    if (!list) continue;
    const material = new THREE.MeshStandardMaterial({ map: canvasTex(px, px, paint, { repeat: [1, 1] }), vertexColors: true, roughness: 0.92 });
    material.color.setScalar(bright);
    const mesh = new THREE.Mesh(mergeGeometries(list, false), material);
    for (const g of list) g.dispose();
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    meshes.push(mesh);
  }
  return meshes;
}
