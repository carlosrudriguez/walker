/**
 * London's own detail in the playing field: lamp posts in the hedge, LOOK RIGHT
 * and LOOK LEFT painted on the road, the Abbey Road nameplate beside the zebra
 * crossing, and the river traffic of ./boats.js. Nothing here stands on a cell
 * the walker can use. The painted words follow the player's language.
 * Uses kit.js, the levels in ground.js, the columns of world.js and i18n.js.
 */
import { language, t } from '../../../i18n.js';
import { THREE, G, canvasTex, mulberry } from '../../kit.js';
import { PAVE_H as P } from '../../ground.js';
import { CENTER } from '../../../world.js';
import { mergeGeometries } from '../../../../vendor/BufferGeometryUtils.js';
import { river } from './boats.js';
import { C } from './forms.js';

// a slender London lamp post for the hedge
function fieldLamp(b, x, y, z) {
  b.add(G.cyl(0.03, 0.04, 0.12, 6, { base: true }), C.iron, { at: [x, y, z], mat: 'paint' });
  b.add(G.cyl(0.013, 0.02, 0.86, 6, { base: true }), C.iron, { at: [x, y + 0.1, z], mat: 'paint' });
  b.add(G.box(0.18, 0.012, 0.012), C.iron, { at: [x, y + 0.84, z], mat: 'paint' });
  b.add(G.cyl(0.06, 0.035, 0.12, 6, { base: true }), C.lamp, { at: [x, y + 0.95, z], mat: 'glow' });
  b.add(G.cone(0.08, 0.055, 6, { base: true }), C.iron, { at: [x, y + 1.07, z], mat: 'paint' });
}

// Road paint and the street nameplate, in one small atlas. Cached: the field is
// rebuilt on every resize.
let PAINT_TEX = null;
let paintTexLanguage;
function paintTex() {
  if (PAINT_TEX && paintTexLanguage === language.locale) return PAINT_TEX;
  paintTexLanguage = language.locale;
  PAINT_TEX = canvasTex(512, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const worn = (x0, y0, ww, hh, n) => {
      c.globalCompositeOperation = 'destination-out';
      const rng = mulberry(x0 * 7 + y0 + 3);
      for (let i = 0; i < n; i++) {
        c.fillStyle = `rgba(0,0,0,${0.15 + rng() * 0.3})`;
        c.fillRect(x0 + rng() * ww, y0 + rng() * hh, 2 + rng() * 9, 1 + rng() * 2.5);
      }
      c.globalCompositeOperation = 'source-over';
    };
    c.fillStyle = '#f2efe4';
    c.font = 'bold 44px Arial, Helvetica, sans-serif';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillText(t('lookRight'), 4, 34, 196);
    c.textAlign = 'right';
    c.fillText(t('lookLeft'), 508, 34, 190);
    // arrows
    const arrow = (x, dir) => {
      c.beginPath();
      c.moveTo(x, 34);
      c.lineTo(x - dir * 22, 16);
      c.lineTo(x - dir * 22, 27);
      c.lineTo(x - dir * 44, 27);
      c.lineTo(x - dir * 44, 41);
      c.lineTo(x - dir * 22, 41);
      c.lineTo(x - dir * 22, 52);
      c.closePath();
      c.fill();
    };
    arrow(252, 1);
    arrow(260, -1);
    worn(0, 0, 512, 64, 260);
    // the nameplate: white enamel, black letters, the postal district in red
    c.fillStyle = '#1c1d1f';
    c.fillRect(0, 128, 512, 128);
    c.fillStyle = '#f6f4ec';
    c.fillRect(7, 135, 498, 114);
    c.fillStyle = '#1c1d1f';
    c.textAlign = 'left';
    c.font = 'bold 62px Arial, Helvetica, sans-serif';
    c.fillText('ABBEY ROAD', 22, 181, 336);
    c.fillStyle = '#c5161d';
    c.fillText('NW8', 372, 181, 118);
    c.fillStyle = '#1c1d1f';
    c.font = 'bold 25px Arial, Helvetica, sans-serif';
    c.fillText(t('westminster'), 24, 228, 330);
  });
  return PAINT_TEX;
}

// a piece of the atlas laid on the ground, its top edge away from the camera
function decal(x, y, z, w, h, u0, u1, v0, v1, tilt = 0) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  g.rotateX(-Math.PI / 2 + tilt);
  g.translate(x, y, z);
  return g;
}

export function field(ctx) {
  const { game, field: F } = ctx;
  const d = F.d;
  const b = ctx.bake;
  const object = new THREE.Group();
  object.name = 'london-field';
  const anim = [];
  const maxHalf = Math.max(...F.half);
  const xL = F.x(CENTER - maxHalf) - 3.5;
  const xR = F.x(CENTER + maxHalf) + 3.5;

  // lamp posts standing in the hedge, clear of the photo spots
  const far = game.cells[0];
  for (let c = CENTER - F.half[0] - 2; c <= CENTER + F.half[0] + 2; c++) {
    if (!far[c] || far[c].style !== 'hedge') continue;
    if ((far[c - 1] && far[c - 1].style !== 'hedge') || (far[c + 1] && far[c + 1].style !== 'hedge')) continue;
    if ((((c - CENTER) % 4) + 4) % 4 !== 2) continue;
    fieldLamp(b, F.x(c), P + 0.03, F.z(0));
  }

  // ----- the Thames -----
  let w0 = -1;
  let w1 = -1;
  game.rows.forEach((r, i) => {
    if (r.kind !== 'water') return;
    if (w0 < 0) w0 = i;
    w1 = i;
  });
  const bridges = game.features.filter((f) => f.type === 'bridge');
  if (w0 >= 0) anim.push(river(ctx, bridges, [w0, w1], [xL, xR], object));

  // ----- paint on the road, and the Abbey Road nameplate -----
  const paint = [];
  const bridgeX = bridges.map((f) => {
    const bx = ctx.box(f);
    return (bx.x0 + bx.x1) / 2;
  });
  for (let r = 1; r < F.rows - 1; r++) {
    const row = game.rows[r];
    const next = game.rows[r + 1];
    if (!row || row.kind !== 'lane' || !row.lane || !next || (next.kind !== 'safe' && next.kind !== 'start')) continue;
    const u0 = row.lane.dir < 0 ? 0 : 0.5; // traffic from the right, or from the left
    const hh = Math.min(0.26, d * 0.23);
    const z = (r + 1) * d - 0.05 - hh / 2;
    const put = (x) => paint.push(decal(x, 0.012, z, hh * 4, hh, u0, u0 + 0.5, 0.75, 1));
    if (r + 1 === w0 - 1) {
      for (const x of bridgeX) put(x);
      continue;
    }
    const half = F.half[r];
    for (let c = CENTER - half + 1; c < CENTER + half; c++) {
      if ((((c - CENTER) % 6) + 6) % 6 !== 2) continue;
      const cells = game.cells[r];
      if ((cells[c] && cells[c].zebra) || (cells[c - 1] && cells[c - 1].zebra) || (cells[c + 1] && cells[c + 1].zebra)) continue;
      put(F.x(c));
    }
  }
  for (const f of game.features) {
    if (f.type !== 'zebra') continue;
    const bx = ctx.box(f);
    // the street nameplate lies on the near pavement beside the crossing, tipped up a little to be read
    let sx = bx.x0 - 1.0;
    if (sx - 0.8 < F.x0) sx = bx.x1 + 1.0;
    const sz = bx.z1 + Math.min(0.5, d * 0.42);
    paint.push(decal(sx, P + 0.036, sz, 1.4, 0.35, 0, 1, 0, 0.5, 0.16));
    b.add(G.box(1.44, 0.012, 0.39, { base: true }), '#2a2c2f', { at: [sx, P, sz] });
    b.add(G.box(1.44, 0.05, 0.03, { base: true }), '#2a2c2f', { at: [sx, P, sz - 0.18] });
  }
  const paintMesh = new THREE.Mesh(
    mergeGeometries(paint, false),
    new THREE.MeshStandardMaterial({ map: paintTex(), transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  );
  for (const g of paint) g.dispose();
  paintMesh.receiveShadow = true;
  paintMesh.name = 'london-paint';
  paintMesh.renderOrder = 1;
  object.add(paintMesh);

  return {
    object,
    update(t) {
      for (let i = 0; i < anim.length; i++) anim[i](t);
    },
  };
}
