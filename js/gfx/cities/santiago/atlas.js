/**
 * One canvas that carries many painted fronts. cell() reserves a patch and keeps
 * its painter; quad(), box() and sheet() lay patches on walls, tinted by vertex
 * colour, so that a whole district is a single draw call. mesh() paints the
 * canvas and closes the atlas. ./fronts.js and ./glass.js paint the patches.
 * Uses three.js and canvasTex() from kit.js.
 */
import { THREE, canvasTex, col } from '../../kit.js';

const GAP = 6; // clear pixels round a patch, so that no neighbour bleeds in

export class Atlas {
  constructor(size, scale) {
    this.size = size;
    this.scale = scale; // pixels per scene unit
    this.cells = [];
    this.shelf = { x: GAP, y: GAP, h: 0 };
    this.p = [];
    this.u = [];
    this.c = [];
  }

  // Reserve w x h scene units. paint(c, W, H) draws in pixels, y down.
  cell(w, h, paint, scale = this.scale) {
    const W = Math.round(w * scale),
      H = Math.round(h * scale),
      s = this.shelf;
    if (s.x + W + GAP > this.size) {
      s.x = GAP;
      s.y += s.h + GAP * 2;
      s.h = 0;
    }
    if (s.y + H + GAP > this.size) throw new Error('Santiago: the atlas is full');
    const cell = { x: s.x, y: s.y, W, H, w, h, paint };
    s.x += W + GAP * 2;
    s.h = Math.max(s.h, H);
    this.cells.push(cell);
    return cell;
  }

  // Corners: bottom left, bottom right, top right, top left, seen from outside.
  // `part` picks a region of the patch, [u0, v0, u1, v1] with v upwards.
  quad(cell, a, b, c, d, { lo = '#ffffff', hi = lo, part = [0, 0, 1, 1] } = {}) {
    const [u0, v0, u1, v1] = part,
      U = (u) => (cell.x + 0.5 + u * (cell.W - 1)) / this.size,
      V = (v) => 1 - (cell.y + 0.5 + (1 - v) * (cell.H - 1)) / this.size,
      low = col(lo),
      high = col(hi);
    for (const [p, u, v, k] of [[a, u0, v0, low], [b, u1, v0, low], [c, u1, v1, high], [a, u0, v0, low], [c, u1, v1, high], [d, u0, v1, high]]) {
      this.p.push(p[0], p[1], p[2]);
      this.u.push(U(u), V(v));
      this.c.push(k.r, k.g, k.b);
    }
  }

  // The front and the two sides of a block whose front stands on z, centred on
  // x. `side` names another patch for the flanks; `turn` swings the block.
  box(cell, x, y, z, w, h, d, { side = cell, turn = 0, flank = '#d3dbe8', lo, hi, part, back = false, ...o } = {}) {
    const cs = Math.cos(turn),
      sn = Math.sin(turn),
      P = (u, v, e) => [x + u * cs + e * sn, y + v, z - u * sn + e * cs],
      r = w / 2,
      cut = Math.min(1, d / side.w);
    this.quad(cell, P(-r, 0, 0), P(r, 0, 0), P(r, h, 0), P(-r, h, 0), { lo, hi, part, ...o });
    const dim = { lo: col(lo || '#ffffff').clone().multiply(col(flank)), hi: col(hi || lo || '#ffffff').clone().multiply(col(flank)), part: [0, 0, cut, 1] };
    this.quad(side, P(r, 0, 0), P(r, 0, -d), P(r, h, -d), P(r, h, 0), dim);
    this.quad(side, P(-r, 0, -d), P(-r, 0, 0), P(-r, h, 0), P(-r, h, -d), dim);
    if (back) this.quad(side, P(r, 0, -d), P(-r, 0, -d), P(-r, h, -d), P(r, h, -d), dim);
  }

  // A curved skin: at(u, v) gives a point for u and v from 0 to 1.
  sheet(cell, at, nu, nv, { lo = '#ffffff', hi = lo } = {}) {
    const a = col(lo),
      b = col(hi);
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const [u0, u1, v0, v1] = [i / nu, (i + 1) / nu, j / nv, (j + 1) / nv];
        this.quad(cell, at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1), { lo: a.clone().lerp(b, v0), hi: a.clone().lerp(b, v1), part: [u0, v0, u1, v1] });
      }
  }

  mesh(material, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    const map = canvasTex(this.size, this.size, (c) => {
      for (const { x, y, W, H, paint } of this.cells) {
        c.save();
        // a rim of the same paint keeps the edges clean when the patch is small
        c.beginPath();
        c.rect(x - GAP, y - GAP, W + GAP * 2, H + GAP * 2);
        c.clip();
        c.translate(x, y);
        paint(c, W, H);
        c.restore();
      }
    });
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, vertexColors: true, ...material }));
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}
