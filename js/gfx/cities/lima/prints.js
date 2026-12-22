/**
 * One atlas for everything in the Lima skyline that is painted and not modelled:
 * murals, carved portals, latticed balconies and the library clock, with a second
 * sheet for what shines in the evening. print() hangs a picture in a Bake as a
 * part of its own; hang() takes them all out again as a single mesh. The painters
 * live in ./murals.js and ./oldtown-prints.js. Uses kit.js.
 */
import { THREE, G, canvasTex, col } from '../../kit.js';
import { mergeGeometries } from '../../../../vendor/BufferGeometryUtils.js';
import { birds, waves, woman } from './murals.js';
import { paintBalcony, paintDoor, paintPalace, paintPortal } from './oldtown-prints.js';

const W = 2048,
  H = 1024;
const REGIONS = {
  woman: [0, 0, 896, 384],
  waves: [0, 384, 896, 256],
  birds: [0, 640, 896, 256],
  palace: [896, 512, 672, 448],
  clock: [1344, 0, 128, 128],
  portal: [1600, 0, 352, 704],
  door: [1600, 704, 144, 256],
  balcony: [1760, 704, 256, 144],
  balconySide: [1760, 852, 80, 144],
};

/** Hang picture `name`, w x h, with the middle of its foot at (x, y, z); `crop` takes part of its width. */
export function print(b, name, x, y, z, w, h, { turn = 0, tint = '#ffffff', crop: [c0, c1] = [0, 1] } = {}) {
  const [X, Y, RW, RH] = REGIONS[name],
    g = G.plane(w, h).toNonIndexed(),
    uv = g.attributes.uv,
    c = col(tint);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (X + 1.5 + (c0 + uv.getX(i) * (c1 - c0)) * (RW - 3)) / W, 1 - (Y + 1.5 + (1 - uv.getY(i)) * (RH - 3)) / H);
  g.translate(0, h / 2, 0);
  g.rotateY(turn);
  g.translate(x, y, z);
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: uv.count * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3));
  (b.parts.print || (b.parts.print = [])).push(g);
}

// The clock of the Biblioteca Municipal.
function paintClock(P, X, Y, W) {
  const { c } = P;
  const cx = X + W / 2, cy = Y + W / 2, r = W / 2 - 4;
  c.fillStyle = '#f4ecd6';
  c.fillRect(X, Y, W, W);
  P.both((k, shining) => {
    k.fillStyle = shining ? '#8a744c' : '#fff1cc';
    k.beginPath();
    k.arc(cx, cy, r, 0, Math.PI * 2);
    k.fill();
  });
  c.strokeStyle = '#3a2a1c';
  c.lineWidth = 4;
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78);
    c.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
    c.stroke();
  }
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(cx, cy);
  c.lineTo(cx + r * 0.45, cy - r * 0.2);
  c.moveTo(cx, cy);
  c.lineTo(cx - r * 0.1, cy - r * 0.7);
  c.stroke();
}

function sheets() {
  let shine;
  const emissiveMap = canvasTex(W, H, (e) => {
    shine = e;
    e.fillStyle = '#000';
    e.fillRect(0, 0, W, H);
  });
  const map = canvasTex(W, H, (c) => {
    c.fillStyle = '#d8c8a8';
    c.fillRect(0, 0, W, H);
    const later = [];
    const P = {
      c,
      // something that is lit: once on the colour sheet, once on the shining one
      glow(fn) {
        fn(c);
        later.push(() => fn(shine));
      },
      both(fn) {
        fn(c, false);
        later.push(() => fn(shine, true));
      },
      // floodlight: the picture shines with its own colours, most near the ground
      flood(x, y, w, h, top, bottom) {
        shine.save();
        shine.beginPath();
        shine.rect(x, y, w, h);
        shine.clip();
        shine.drawImage(c.canvas, x, y, w, h, x, y, w, h);
        const g = shine.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, top);
        g.addColorStop(1, bottom);
        shine.globalCompositeOperation = 'multiply';
        shine.fillStyle = g;
        shine.fillRect(x, y, w, h);
        shine.restore();
      },
    };
    woman(P, REGIONS.woman);
    waves(P, REGIONS.waves);
    birds(P, REGIONS.birds);
    paintPalace(P, ...REGIONS.palace);
    paintPortal(P, ...REGIONS.portal);
    paintDoor(P, ...REGIONS.door);
    paintBalcony(P, ...REGIONS.balcony, 6);
    paintBalcony(P, ...REGIONS.balconySide, 2);
    paintClock(P, ...REGIONS.clock);
    for (const fn of later) fn();
  });
  return { map, emissiveMap };
}

/** Take every print out of the Bakes and return them as one mesh. */
export function hang(bakes) {
  const list = bakes.flatMap((b) => {
    const own = b.parts.print || [];
    delete b.parts.print;
    return own;
  });
  const material = new THREE.MeshStandardMaterial({ ...sheets(), emissive: '#ffffff', emissiveIntensity: 1.1, vertexColors: true, roughness: 0.9 }),
    mesh = new THREE.Mesh(mergeGeometries(list, false), material);
  for (const g of list) g.dispose();
  mesh.receiveShadow = true;
  return mesh;
}
