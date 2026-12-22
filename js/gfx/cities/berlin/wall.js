/**
 * The East Side Gallery: a stretch of concrete Wall with its rounded top,
 * painted with the two kissing profiles, bright abstract panels and the Berlin
 * bear. The same small texture carries the dedication over the Reichstag's
 * columns, so all lettering and murals cost one draw call. Uses kit.js.
 */
import { THREE, G, canvasTex, mulberry } from '../../kit.js';
import { box } from '../shared/streets.js';

export const WALL = { w: 4.66, h: 0.86, d: 0.16 };
const W = 2048,
  H = 378, // the mural
  FOOT = 86; // the dedication below it

const INK = '#231c38';

function path(c, pts, fill, line = 0) {
  c.beginPath();
  c.moveTo(...pts[0]);
  // smooth curve through the points
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      p = pts[i];
    if (p.length === 4) c.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    else c.lineTo(p[0] ?? a[0], p[1]);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (!line) return;
  c.lineWidth = line;
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.stroke();
}

function blob(c, x, y, rx, ry, turn, fill, line = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (line) {
    c.lineWidth = line;
    c.strokeStyle = INK;
    c.stroke();
  }
}

// A head in profile facing right, lips at x = 0. Mirror it for the other one.
function profile(c, { skin, shade, hair, coat, shirt }) {
  path(c, [[-420, 400], [-400, 330, -300, 300], [-170, 372], [-70, 400]], coat, 7);
  path(c, [[-262, 308], [-180, 380], [-96, 352], [-70, 400], [-260, 400]], shirt, 6);
  path(c, [
    [-252, 330], [-256, 250, -286, 190], [-300, 40, -170, 14], [-70, 2, -44, 60], [-34, 92, -44, 112], [-42, 126, -14, 162],
    [8, 190, -4, 200], [-14, 208, -24, 206], [-8, 216, 2, 224], [2, 236, -14, 240], [2, 246, 0, 258], [-6, 270, -20, 272], [-10, 300, -34, 322], [-60, 342, -104, 330], [-120, 372, -150, 384],
  ], skin, 7);
  path(c, [[-104, 330], [-150, 312, -178, 262], [-150, 330, -132, 366]], shade);
  path(c, [[-250, 300], [-330, 210, -312, 100], [-290, -10, -160, 0], [-70, -6, -42, 62], [-90, 58, -128, 84], [-150, 110, -146, 160], [-166, 166, -176, 196], [-196, 176, -214, 200], [-226, 250, -222, 292]], hair, 7);
  // ear, brow, closed eye, cheek and mouth
  blob(c, -190, 208, 25, 36, -0.15, skin, 6);
  c.lineCap = 'round';
  c.strokeStyle = INK;
  const stroke = (width, ...p) => {
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(p[0], p[1]);
    c.quadraticCurveTo(p[2], p[3], p[4], p[5]);
    c.stroke();
  };
  stroke(14, -118, 104, -84, 82, -50, 106);
  stroke(8, -106, 140, -80, 152, -56, 136);
  stroke(4, -108, 128, -82, 118, -56, 130);
  stroke(5, -66, 196, -76, 214, -62, 230);
  stroke(5, -30, 206, -36, 212, -34, 200);
  stroke(6, -16, 240, -36, 242, -48, 234);
  stroke(5, -196, 196, -178, 200, -186, 226);
  stroke(4, -124, 256, -106, 280, -84, 284);
}

function abstract(c, rand) {
  // left: a violet field with feathers and rainbow bands
  c.fillStyle = '#6a4ac8';
  c.fillRect(0, 0, 430, H);
  const waves = ['#ff5a4a', '#ff9a2e', '#ffd23c', '#3cc6c0', '#3a78e8', '#fff2e4'];
  for (let k = 0; k < 6; k++)
    path(c, [[40 + k * 34, -10], [150 + k * 34, 80, 70 + k * 34, 180], [0 + k * 34, 290, 130 + k * 34, 400], [170 + k * 34, 400], [44 + k * 34, 290, 110 + k * 34, 180], [190 + k * 34, 80, 80 + k * 34, -10]], waves[k], 3);
  for (let i = 0; i < 9; i++) blob(c, 24 + rand() * 90, 200 + rand() * 160, 16 + rand() * 22, 9 + rand() * 14, rand() * 3, waves[i % 6], 3);
  // right: hearts, rays and a rainbow over a turquoise ground
  c.fillStyle = '#19a9d8';
  c.fillRect(1090, 0, 560, H);
  path(c, [[1090, 0], [1330, 0], [1270, 120, 1150, 210], [1090, 250]], '#7a3cc4');
  const rainbow = ['#6a3cc8', '#2f7ae8', '#23c0c8', '#7ad03c', '#ffd32e', '#ff8a28', '#f03c3c'];
  rainbow.forEach((tone, i) => {
    const r = 318 - i * 36;
    c.beginPath();
    for (let k = 0; k <= 30; k++) {
      const a = Math.PI + (k / 30) * Math.PI * 0.62,
        q = r + 13 * Math.sin(k * 1.5);
      c.lineTo(1650 + q * Math.cos(a), 330 + q * Math.sin(a));
    }
    c.lineTo(1650, 400);
    c.lineTo(1650 - r, 400);
    c.closePath();
    c.fillStyle = tone;
    c.fill();
  });
  blob(c, 1604, 74, 36, 36, 0, '#ffe04a', 5);
  for (let i = 0; i < 10; i++) {
    const a = i * 0.628;
    path(c, [[1604 + 44 * Math.cos(a - 0.15), 74 + 44 * Math.sin(a - 0.15)], [1604 + 74 * Math.cos(a), 74 + 74 * Math.sin(a)], [1604 + 44 * Math.cos(a + 0.15), 74 + 44 * Math.sin(a + 0.15)]], '#ff9a2e');
  }
  const heart = (x, y, s, tone) => path(c, [[x, y + s], [x - s * 1.5, y - s * 0.1, x - s * 0.75, y - s * 0.75], [x - s * 0.2, y - s * 0.95, x, y - s * 0.35], [x + s * 0.2, y - s * 0.95, x + s * 0.75, y - s * 0.75], [x + s * 1.5, y - s * 0.1, x, y + s]], tone, 5);
  heart(1190, 92, 58, '#ff3f7c');
  heart(1296, 60, 26, '#ffd23c');
  for (let i = 0; i < 4; i++) path(c, [[1130 + i * 44, 390], [1140 + i * 44, 280, 1196 + i * 40, 236 - i * 22], [1192 + i * 44, 300, 1168 + i * 44, 390]], ['#ff4f9a', '#ffb52e', '#7a4ae0', '#5ad06a'][i], 4);
  for (let i = 0; i < 16; i++) blob(c, 1130 + rand() * 260, 160 + rand() * 190, 5 + rand() * 8, 5 + rand() * 8, 0, ['#fff4e4', '#ffd23c', '#ff5a8a'][i % 3]);
}

// The bear of the city's arms, upright and facing left.
function bear(c) {
  c.fillStyle = '#d9cfdc';
  c.fillRect(1650, 0, W - 1650, H);
  c.save();
  c.translate(1846, 0);
  const black = '#17142a';
  path(c, [[-30, 96], [40, 70, 72, 130], [104, 200, 84, 268], [70, 312, 14, 312], [-40, 300, -42, 240], [-34, 180, -56, 150]], black); // body
  path(c, [[-46, 120], [-92, 98, -88, 62], [-118, 66, -128, 52], [-108, 42, -84, 36], [-60, 14, -26, 20], [-24, 2, -4, 8], [12, 22, 6, 44], [40, 90, 30, 140]], black); // head and neck
  path(c, [[-90, 62], [-108, 78, -126, 74], [-104, 92, -76, 86]], black); // lower jaw
  path(c, [[-88, 60], [-116, 66, -122, 64], [-110, 76, -86, 74]], '#e23c3c'); // tongue
  blob(c, -56, 40, 5, 5, 0, '#fff');
  const limb = (pts, w) => {
    c.strokeStyle = black;
    c.lineWidth = w;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(...pts[0]);
    for (const p of pts.slice(1)) c.lineTo(...p);
    c.stroke();
  };
  limb([[-20, 140], [-84, 156], [-124, 124]], 34);
  limb([[-20, 186], [-84, 208], [-128, 190]], 34);
  limb([[-6, 284], [-52, 300], [-46, 346], [-78, 352]], 40);
  limb([[52, 280], [66, 318], [40, 346], [4, 352]], 42);
  limb([[88, 262], [122, 250], [128, 214], [112, 196]], 12);
  for (const [x, y] of [[-124, 124], [-128, 190], [-78, 352], [4, 352]])
    for (let i = -1; i <= 1; i++) limb([[x, y + i * 9], [x - 26, y + i * 12 - (y > 300 ? 0 : 6)]], 6);
  c.restore();
}

function paint(c) {
  const rand = mulberry(31);
  abstract(c, rand);
  c.fillStyle = '#5a3fb8';
  c.fillRect(330, 0, 770, H);
  path(c, [[330, 0], [560, 0], [470, 180, 520, 378], [330, 378]], '#3f8ae0');
  path(c, [[900, 0], [1100, 0], [1100, 378], [1010, 378], [1080, 190, 900, 0]], '#2fb4c8');
  const x = 716;
  c.save();
  c.translate(x, 0);
  c.save();
  c.translate(4, 0);
  c.scale(-1, 1);
  profile(c, { skin: '#ffc21c', shade: '#e89a10', hair: '#b8402e', coat: '#2c9a5a', shirt: '#ffe24a' });
  c.restore();
  profile(c, { skin: '#f3a3a6', shade: '#d67c8a', hair: '#3b2038', coat: '#2a5cc0', shirt: '#eef2ff' });
  c.restore();
  bear(c);
  // joints between the slabs, a little dirt and a white border
  c.fillStyle = '#1b173044';
  for (let i = 1; i < 5; i++) c.fillRect((i * W) / 5 - 3, 0, 6, H);
  c.fillStyle = '#e6dcea';
  c.fillRect(0, H - 10, W, 10);
  c.clearRect(0, H, W, FOOT); // the letters stand on the stone itself
  c.fillStyle = '#5b3a2c';
  c.font = '700 66px Georgia, "Times New Roman", serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.letterSpacing = '26px';
  c.fillText('DEM DEUTSCHEN VOLKE', W / 2 + 13, H + FOOT / 2 + 3);
}

// The concrete, its rounded top and its foot. The front face stands on z = 0.
export function wall(b) {
  const { w, h, d } = WALL;
  box(b, '#b9adba', 0, h / 2 + 0.03, -d / 2, w, h + 0.06, d, '#ddd2dc');
  box(b, '#9a8fa2', 0, 0.025, 0.02, w + 0.1, 0.05, d + 0.16, '#c4b8c6');
  b.add(G.cyl(0.095, 0.095, w + 0.05, 16), '#a89cac', { at: [0, h + 0.1, -d / 2], rot: [0, 0, Math.PI / 2], to: '#eee4ea' });
  for (let i = -2; i <= 2; i++) b.add(G.torus(0.096, 0.005, 4, 16), '#7d7288', { at: [(i * w) / 5 + w / 10, h + 0.1, -d / 2], rot: [0, Math.PI / 2, 0] });
}

// Mural and dedication as one mesh; each place is [x, y, z, width, height].
export function prints(mural, dedication) {
  const total = H + FOOT;
  const map = canvasTex(W, total, paint);
  const position = [],
    uv = [];
  for (const [[x, y, z, w, h], v0, v1] of [[mural, FOOT / total, 1], [dedication, 0, FOOT / total]]) {
    const u0 = v0 ? 0 : 0.14,
      u1 = 1 - u0;
    const [l, r, t, m] = [x - w / 2, x + w / 2, y + h / 2, y - h / 2];
    position.push(l, m, z, r, m, z, r, t, z, l, m, z, r, t, z, l, t, z);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 0.9, transparent: true }));
  mesh.receiveShadow = true;
  return mesh;
}
