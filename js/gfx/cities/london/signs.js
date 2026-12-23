/**
 * Everything in the skyline that is drawn rather than built: the Great Clock's
 * dials, the clocks of St Paul's and the Abbey, shop fascias in
 * English whatever the player's language, the pub's painted sign, wordless pictograms for the station and the
 * bus stop, a map and posters. All share one atlas and one draw call. stamp()
 * adds a picture to a Bake, peelSigns() takes them all out as one mesh.
 * Generic words and pictograms only. Uses kit.js.
 */
import { THREE, canvasTex } from '../../kit.js';
import { mergeGeometries } from '../../../../vendor/BufferGeometryUtils.js';

const SIZE = 1024;
const WORDS = { books: 'BOOKS', fish: 'FISH & CHIPS', tea: 'TEA ROOM', tailor: 'TAILOR', crown: 'THE CROWN', ales: 'ALES & PIES', florist: 'FLORIST', bakery: 'BAKERY' };
export const SHOPS = Object.keys(WORDS);
const PAINT = { books: '#1f4a3a', fish: '#7a1f24', tea: '#1d2f55', tailor: '#2b2b2e', crown: '#14301f', ales: '#14301f', florist: '#5b2a5e', bakery: '#8a621f' };
export const shopPaint = (name) => PAINT[name];

// name: [x, y, width, height] in the atlas
const CELLS = {
  clock: [0, 0, 512, 512],
  paul: [0, 512, 192, 192], abbey: [192, 512, 192, 192],
  crownSign: [384, 512, 160, 192],
  train: [544, 512, 160, 160], bus: [704, 512, 160, 160],
  map: [864, 512, 160, 192], poster: [0, 704, 128, 192], poster2: [128, 704, 128, 192], stop: [256, 704, 384, 56],
};
SHOPS.forEach((name, i) => (CELLS[name] = [512, i * 64, 512, 64]));

const circle = (c, x, y, r, fill) => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
};
const HOURS = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

function hand(c, a, back, len, wide, ink) {
  c.save();
  c.rotate(a);
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(-wide * 0.5, back);
  c.lineTo(-wide, -len * 0.55);
  c.lineTo(0, -len);
  c.lineTo(wide, -len * 0.55);
  c.lineTo(wide * 0.5, back);
  c.fill();
  c.restore();
}

// The Great Clock: white opal glass, black numerals and hands, a gilded frame.
function greatClock(c, w) {
  const gold = '#e2b94e';
  c.fillStyle = '#1c2a4a';
  c.fillRect(0, 0, w, w);
  c.strokeStyle = gold;
  c.lineWidth = 18;
  c.strokeRect(10, 10, w - 20, w - 20);
  c.lineWidth = 4;
  c.strokeRect(32, 32, w - 64, w - 64);
  for (const x of [66, w - 66])
    for (const y of [66, w - 66]) {
      for (const [u, v] of [[-13, 0], [13, 0], [0, -13], [0, 13]]) circle(c, x + u, y + v, 11, gold);
      circle(c, x, y, 7, '#1c2a4a');
    }
  c.save();
  c.translate(w / 2, w / 2);
  circle(c, 0, 0, 218, gold);
  const g = c.createRadialGradient(0, 0, 10, 0, 0, 206);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.7, '#fdf8ea');
  g.addColorStop(1, '#efe6cc');
  circle(c, 0, 0, 206, g);
  c.strokeStyle = '#20232a';
  for (const [r, l] of [[200, 9], [148, 5], [88, 4]]) {
    circle(c, 0, 0, r);
    c.lineWidth = l;
    c.stroke();
  }
  // the iron tracery that holds the glass
  c.strokeStyle = 'rgba(40,36,30,0.4)';
  c.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const a = (i / 12) * Math.PI + Math.PI / 24;
    c.beginPath();
    c.moveTo(Math.cos(a) * (i % 2 ? 30 : 88), Math.sin(a) * (i % 2 ? 30 : 88));
    c.lineTo(Math.cos(a) * 146, Math.sin(a) * 146);
    c.stroke();
  }
  c.fillStyle = '#16181c';
  for (let i = 0; i < 60; i++) {
    c.save();
    c.rotate((i / 30) * Math.PI);
    c.fillRect(i % 5 ? -1.6 : -4, -198, i % 5 ? 3.2 : 8, 14);
    c.restore();
  }
  c.font = 'bold 38px Georgia, serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  HOURS.forEach((n, i) => {
    c.save();
    c.rotate((i / 6) * Math.PI);
    c.fillText(n, 0, -165, 58);
    c.restore();
  });
  hand(c, -1.01, 26, 122, 13, '#191b20'); // ten past ten
  hand(c, 1.08, 40, 188, 8, '#191b20');
  circle(c, 0, 0, 17, gold);
  circle(c, 0, 0, 8, '#191b20');
  c.restore();
}

function dial(c, w, ground, ink) {
  c.save();
  c.translate(w / 2, w / 2);
  circle(c, 0, 0, w * 0.5, ink);
  circle(c, 0, 0, w * 0.44, ground);
  c.fillStyle = ink;
  for (let i = 0; i < 12; i++) {
    c.save();
    c.rotate((i / 6) * Math.PI);
    c.fillRect(-w * (i % 3 ? 0.012 : 0.024), -w * 0.41, w * (i % 3 ? 0.024 : 0.048), w * 0.11);
    c.restore();
  }
  hand(c, -1.01, w * 0.05, w * 0.24, w * 0.026, ink);
  hand(c, 1.08, w * 0.07, w * 0.37, w * 0.018, ink);
  circle(c, 0, 0, w * 0.035, ink);
  c.restore();
}

function crownPicture(c, w, h) {
  c.fillStyle = '#7a1f24';
  c.fillRect(0, 0, w, h);
  c.strokeStyle = '#e6bb4c';
  c.lineWidth = 9;
  c.strokeRect(7, 7, w - 14, h - 14);
  c.fillStyle = '#e6bb4c';
  c.beginPath();
  c.moveTo(30, 132);
  for (const [x, y] of [[22, 70], [52, 100], [80, 50], [108, 100], [138, 70], [130, 132]]) c.lineTo(x, y);
  c.fill();
  for (const [x, y] of [[22, 64], [80, 44], [138, 64]]) circle(c, x, y, 10, '#ffe08a');
  c.fillStyle = '#f6efe0';
  c.fillRect(28, 136, 104, 18);
  for (let i = 0; i < 4; i++) circle(c, 44 + i * 24, 145, 5, ['#2f5a9c', '#c5262c'][i % 2]);
}

// The front of a train or a bus, white on a coloured board.
function vehicle(c, w, board, bus) {
  c.fillStyle = board;
  c.beginPath();
  c.roundRect(3, 3, w - 6, w - 6, 22);
  c.fill();
  c.strokeStyle = '#ffffff';
  c.lineWidth = 6;
  c.stroke();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.roundRect(42, 28, 76, 92, bus ? 10 : [32, 32, 10, 10]);
  c.fill();
  if (bus) for (const x of [46, 98]) c.fillRect(x, 116, 16, 16);
  else for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(80 + s * 24, 122);
    c.lineTo(80 + s * 40, 142);
    c.lineTo(80 + s * 26, 142);
    c.lineTo(80 + s * 12, 122);
    c.fill();
  }
  c.fillStyle = board;
  c.fillRect(50, bus ? 40 : 50, 60, 32);
  for (const x of [56, 104]) circle(c, x, 100, 7, board);
}

function pinned(c, w, h, kind) {
  c.fillStyle = kind ? '#f3d9a2' : '#f4f2ea';
  c.fillRect(0, 0, w, h);
  if (kind) {
    // posters for a show and a day by the sea: shapes, no words
    c.fillStyle = kind === 1 ? '#7a2c5c' : '#3a7ea8';
    c.fillRect(8, 8, w - 16, h - 16);
    circle(c, w / 2, h * 0.4, w * 0.26, '#ffcf5a');
    c.fillStyle = kind === 1 ? '#f4efe2' : '#e8c98a';
    c.fillRect(8, h * 0.62, w - 16, h * 0.16);
    c.fillStyle = '#ffffff';
    for (const k of [0.84, 0.9]) c.fillRect(w * 0.2, h * k, w * 0.6, 5);
    return;
  }
  // a street map: a bent blue river among grey streets
  c.strokeStyle = '#c9cdd0';
  c.lineWidth = 4;
  for (let i = 1; i < 7; i++) {
    c.strokeRect(-10, i * 30 - 12, w + 20, 30);
    c.strokeRect(i * 26, -10, 26, h + 20);
  }
  c.strokeStyle = '#6fa8c8';
  c.lineWidth = 14;
  c.beginPath();
  c.moveTo(-10, h * 0.7);
  c.bezierCurveTo(w * 0.4, h * 0.9, w * 0.35, h * 0.3, w * 0.62, h * 0.42);
  c.bezierCurveTo(w * 0.8, h * 0.5, w * 0.8, h * 0.72, w + 10, h * 0.52);
  c.stroke();
}

function paint(c) {
  const draw = {
    clock: greatClock, paul: (k, w) => dial(k, w, '#1c2230', '#e6bb4c'), abbey: (k, w) => dial(k, w, '#1f2c4e', '#e6bb4c'),
    crownSign: crownPicture, train: (k, w) => vehicle(k, w, '#1d3f94', false), bus: (k, w) => vehicle(k, w, '#b8232a', true),
    map: (k, w, h) => pinned(k, w, h, 0), poster: (k, w, h) => pinned(k, w, h, 1), poster2: (k, w, h) => pinned(k, w, h, 2),
  };
  const words = (k, w, h, text, ground, ink) => {
    k.fillStyle = ground;
    k.fillRect(0, 0, w, h);
    k.strokeStyle = ink;
    k.globalAlpha = 0.55;
    k.lineWidth = 2;
    k.strokeRect(6, 6, w - 12, h - 12);
    k.globalAlpha = 1;
    k.fillStyle = ink;
    k.font = '700 ' + Math.round(h * 0.66) + 'px Georgia, "Times New Roman", serif';
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    k.fillText(text, w / 2, h * 0.54, w - 40);
  };
  for (const name of SHOPS) draw[name] = (k, w, h) => words(k, w, h, WORDS[name], PAINT[name], name === 'crown' || name === 'ales' ? '#f0c95e' : '#f8f2e2');
  draw.stop = (k, w, h) => words(k, w, h, 'BUS STOP', '#b8232a', '#ffffff');
  for (const [name, [x, y, w, h]] of Object.entries(CELLS)) {
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    draw[name](c, w, h);
    c.restore();
  }
}

// A picture `w` by `h` facing +z, or a round one when `round` is set.
export function stamp(b, name, x, y, z, w, h = w, { rot = [0, 0, 0], round = false } = {}) {
  const [u, v, cw, ch] = CELLS[name];
  const g = (round ? new THREE.CircleGeometry(0.5, 20) : new THREE.PlaneGeometry(1, 1)).toNonIndexed(),
    uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (u + 1 + uv.getX(i) * (cw - 2)) / SIZE, 1 - (v + 1 + (1 - uv.getY(i)) * (ch - 2)) / SIZE);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(w, h, 1)));
  (b.parts.signs || (b.parts.signs = [])).push(g);
}

export function peelSigns(b) {
  const list = b.parts.signs;
  delete b.parts.signs;
  const map = canvasTex(SIZE, SIZE, paint);
  const mesh = new THREE.Mesh(mergeGeometries(list, false), new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.42, roughness: 0.6 }));
  for (const g of list) g.dispose();
  return mesh;
}
