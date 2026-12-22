/**
 * The water of the city: the harbour with the quayside mirrored in it, the lake
 * in Tivoli, and the Sound beyond the quay, climbing to the sky wall. Harbour
 * and lake are one mesh with one painting; the ripples scroll over all three.
 * update(t) moves them. Uses kit.js, ./land.js and ../shared/.
 */
import { THREE, canvasTex, mulberry } from '../../kit.js';
import { SHORE_Z } from '../shared/front.js';
import { BANK, HEAD, KERB, QUAY, SIZE, sea } from './land.js';

const LEVEL = 0.012,
  FAR = (SHORE_Z + 0.05) / SIZE, // the sky wall, in the city's own scale
  X1 = 52,
  W = 4096,
  H = 512, // the harbour; the lake is painted below it
  LAKE_H = 256;
/** The lake's middle, half its size, and its level. */
export const LAKE = { x: -1.3, z: -2.95, rx: 1.95, rz: 0.88, y: 0.135 };

function ripples() {
  return canvasTex(256, 256, (c, w, h) => {
    const img = c.createImageData(w, h),
      K = (Math.PI * 2) / w,
      waves = [[3, 1, 1, 0.3], [-2, 4, 0.8, 1.7], [5, -3, 0.5, 4.1], [7, 6, 0.3, 2.2], [1, -8, 0.36, 5.3], [11, 2, 0.2, 0.9], [-6, 9, 0.22, 3.3]];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let u = 0,
          v = 0;
        for (const [kx, ky, a, ph] of waves) {
          const d = Math.cos((kx * x + ky * y) * K + ph) * a * -0.09;
          u += d * kx;
          v += d * ky;
        }
        const l = 1 / Math.hypot(u, v, 1);
        img.data.set([(u * l * 0.5 + 0.5) * 255, (v * l * 0.5 + 0.5) * 255, (l * 0.5 + 0.5) * 255, 255], (y * w + x) * 4);
      }
    c.putImageData(img, 0, 0);
  }, { data: true, repeat: [1, 1] });
}

/** What the harbour mirrors: [x0, x1, colour, how far it reaches towards us, strength]. */
export const MIRROR = [
  [2.95, 5.6, '#0c1218', 2.7, 0.85], [3.95, 4.45, '#dfeaf0', 2.2, 0.35], [5.7, 7.4, '#8c4a34', 1.5, 0.4],
  [11.25, 12.5, '#7c4030', 3.0, 0.9], [19.2, 22.3, '#5f8a48', 1.3, 0.4],
];

function painting(mirror, hulls) {
  const rand = mulberry(91),
    ux = W / (X1 - BANK),
    uz = H / (KERB - QUAY);
  return canvasTex(W, H + LAKE_H, (c) => {
    const X = (x) => (x - BANK) * ux,
      Z = (z) => (z - QUAY) * uz;
    const wash = (y0, y1, stops) => {
      const g = c.createLinearGradient(0, y0, 0, y1);
      stops.forEach(([k, s]) => g.addColorStop(k, s));
      c.fillStyle = g;
      c.fillRect(0, y0, W, y1 - y0);
    };
    wash(0, H, [[0, '#4f8fb4'], [0.35, '#3a80ab'], [1, '#1f6592']]);
    let lean = () => 0;
    // a smear of one colour hanging down from the far side, broken by the ripples
    const smear = (x0, x1, y0, reach, colour, strength, k = ux) => {
      const n = Math.round((x1 - x0) / 5);
      for (let i = 0; i < n; i++) {
        const x = x0 + rand() * (x1 - x0),
          l = reach * (0.45 + 0.55 * rand()),
          g = c.createLinearGradient(0, 0, 0, l);
        g.addColorStop(0, colour);
        g.addColorStop(1, colour + '00');
        c.fillStyle = g;
        c.globalAlpha = Math.min(1, strength * (0.2 + 0.35 * rand()));
        // a reflection runs towards the viewer, so away from the middle it leans
        c.setTransform(1, 0, lean(x), 1, x, y0);
        c.fillRect(0, 0, 3 + rand() * k * 0.14, l);
        c.setTransform(1, 0, 0, 1, 0, 0);
      }
      c.globalAlpha = 1;
    };
    lean = (x) => (((6.5 - BANK - x / ux) / 48) * ux) / uz;
    c.save();
    c.beginPath();
    c.rect(0, 0, W, H);
    c.clip();
    smear(0, X(HEAD), 0, 0.95 * uz, '#8c9490', 0.8);
    for (const [x0, x1, colour, reach, strength] of mirror) smear(X(x0), X(x1), 0, reach * uz, colour, strength);
    for (const [x, z, l, colour, tall] of hulls) smear(X(x - l / 2), X(x + l / 2), Z(z), tall * uz, colour, 0.95);
    // dark under the quay and beside the near kerb
    const foot = c.createLinearGradient(0, 0, 0, 0.45 * uz);
    foot.addColorStop(0, 'rgba(14,38,52,0.85)');
    foot.addColorStop(1, 'rgba(14,38,52,0)');
    c.fillStyle = foot;
    c.fillRect(0, 0, X(HEAD), 0.45 * uz);
    const near = c.createLinearGradient(0, H - 0.3 * uz, 0, H);
    near.addColorStop(0, 'rgba(14,44,64,0)');
    near.addColorStop(1, 'rgba(14,44,64,0.6)');
    c.fillStyle = near;
    c.fillRect(0, H - 0.3 * uz, W, 0.3 * uz);
    // light on the small waves, wider towards us
    for (let i = 0; i < 5200; i++) {
      const y = rand() * H,
        k = 0.4 + y / H;
      c.fillStyle = ['rgba(226,243,252,0.30)', 'rgba(150,200,226,0.34)', 'rgba(14,58,88,0.30)', 'rgba(255,255,255,0.22)'][i % 4];
      c.fillRect(rand() * W, y, (8 + rand() * 34) * k, 1.4 + 1.8 * k);
    }
    c.restore();
    // the lake: sky, the white Nimb and the lacquered Pagoda upside down, reeds
    const w = 1024;
    lean = () => 0.1;
    c.save();
    c.beginPath();
    c.rect(0, H, w, LAKE_H);
    c.clip();
    wash(H, H + LAKE_H, [[0, '#6f9c9a'], [0.5, '#4f8fa6'], [1, '#2f7490']]);
    smear(0, w * 0.62, H, 190, '#fff4dc', 1.1, 70);
    for (const u of [0.13, 0.3, 0.47]) smear(w * u - 26, w * u + 26, H, 215, '#4c9c8c', 1.1, 60);
    smear(w * 0.74, w, H, 225, '#b8352c', 1.2, 70);
    smear(w * 0.8, w * 0.95, H, 150, '#e8b440', 0.9, 60);
    for (let i = 0; i < 700; i++) {
      const y = H + rand() * LAKE_H;
      c.fillStyle = ['rgba(236,248,250,0.36)', 'rgba(18,70,84,0.3)', 'rgba(255,236,190,0.3)'][i % 3];
      c.fillRect(rand() * w, y, 8 + rand() * 30, 2);
    }
    c.restore();
  });
}

function sheet(points, uv, ripple) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(points.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('uv1', new THREE.Float32BufferAttribute(ripple, 2));
  return g;
}

const material = (map, normalMap, k) => {
  normalMap.channel = 1;
  return new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(k, k), roughness: 0.2, metalness: 0.12, envMapIntensity: 1.1 });
};

/** `mirror` and `hulls` tell the painter what stands and floats where. */
export function harbour(mirror, hulls) {
  const ripple = ripples(),
    points = [],
    uv = [],
    small = [];
  const put = (x, y, z, u, v) => {
    points.push(x, y, z);
    uv.push(u, v);
    small.push(x / 1.9, z / 1.9);
  };
  const share = H / (H + LAKE_H);
  const corner = (x, z) => put(x, LEVEL, z, (x - BANK) / (X1 - BANK), 1 - (share * (z - QUAY)) / (KERB - QUAY));
  for (const [x, z] of [[BANK, KERB], [X1, KERB], [X1, QUAY], [BANK, KERB], [X1, QUAY], [BANK, QUAY]]) corner(x, z);
  const pond = (a, r) => {
    const [x, z] = [LAKE.x + Math.cos(a) * LAKE.rx * r, LAKE.z - Math.sin(a) * LAKE.rz * r];
    put(x, LAKE.y, z, (0.5 + (Math.cos(a) * r) / 2) * (1024 / W), (1 - share) * (0.5 + (Math.sin(a) * r) / 2));
  };
  for (let i = 0; i < 28; i++) {
    const [a, c] = [(i / 28) * Math.PI * 2, ((i + 1) / 28) * Math.PI * 2];
    pond(0, 0);
    pond(a, shore(a));
    pond(c, shore(c));
  }
  const near = new THREE.Mesh(sheet(points, uv, small), material(painting(mirror, hulls), ripple, 0.3));

  // the Sound: one long strip rising to the far shore
  const rand = mulberry(12),
    zs = [QUAY, -6.2, -10, -14, FAR],
    [p2, u2, s2] = [[], [], []];
  for (let i = 1; i < zs.length; i++) {
    const [a, d] = [zs[i - 1], zs[i]];
    for (const [x, z] of [[HEAD, a], [64, a], [64, d], [HEAD, a], [64, d], [HEAD, d]]) {
      p2.push(x, sea(z), z);
      u2.push((x - HEAD) / 20, (QUAY - z) / (QUAY - FAR));
      s2.push(x / 2.4, z / 2.4);
    }
  }
  const map = canvasTex(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#a3cde0');
    g.addColorStop(0.45, '#6fafd0');
    g.addColorStop(1, '#4f8fb4');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1900; i++) {
      const v = rand() * h;
      c.fillStyle = ['rgba(255,255,255,0.2)', 'rgba(210,236,246,0.24)', 'rgba(28,96,140,0.18)'][i % 3];
      c.fillRect(rand() * w, v, 6 + rand() * (10 + v * 0.05), 1 + v / 300);
    }
  });
  map.wrapS = THREE.RepeatWrapping;
  const sound = new THREE.Mesh(sheet(p2, u2, s2), material(map, ripple, 0.16));
  near.receiveShadow = sound.receiveShadow = true;
  return {
    objects: [near, sound],
    update(t) {
      ripple.offset.set((t * 0.013) % 1, (t * 0.021) % 1);
    },
  };
}

/** The lake's uneven shore, as a share of its radius at angle a. */
export const shore = (a) => 0.94 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 5);
