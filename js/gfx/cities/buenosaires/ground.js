/**
 * The ground of the skyline: setts everywhere; a painted strip in front with
 * the flags of the pavements, the rose and cream chequer of the Plaza de Mayo,
 * the terracotta rings of the Plaza de la República, the cobbles of Caminito
 * and the brick quay of Puerto Madero, sprinkled with jacaranda blossom; and
 * the Avenida 9 de Julio running away behind the Obelisco. Uses kit.js, and
 * the places given in ./skyline.js.
 */
import { THREE, G, canvasTex, mulberry } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';

const X0 = -22,
  X1 = 36,
  Z0 = -4.4,
  Z1 = -0.3,
  U = 4096 / (X1 - X0);

const PETALS = ['#8c68d4', '#a98de9', '#c0a6f6', '#7850c4'];

function paint(c, w, h, { mayo, republic, boca, quay, trees }) {
  const rand = mulberry(1107),
    X = (x) => (x - X0) * U,
    Z = (z) => (z - Z0) * U;
  const tiles = ([x0, x1, z0, z1], a, d, tone) => {
    for (let j = 0, z = z0; z < z1; j++, z += d) for (let i = 0, x = x0 - (j % 2 ? a / 2 : 0); x < x1; i++, x += a) {
        c.fillStyle = tone(i, j, rand());
        const from = Math.max(x, x0);
        c.fillRect(X(from) + 0.7, Z(z) + 0.7, (Math.min(x + a, x1) - from) * U - 1.4, Math.min(d, z1 - z) * U - 1.4);
      }
  };
  const shade = (r, g, b) => (i, j, k) => 'rgb(' + [r, g, b].map((v) => Math.round(v * (0.9 + k * 0.14))).join(',') + ')';
  const all = [X0, X1, Z0, Z1];
  c.fillStyle = '#b4a48e';
  c.fillRect(0, 0, w, h);
  tiles(all, 0.36, 0.18, shade(226, 214, 194));
  c.fillStyle = '#a87c70';
  c.fillRect(X(mayo[0]), Z(mayo[2]), (mayo[1] - mayo[0]) * U, (mayo[3] - mayo[2]) * U);
  for (let j = 0; mayo[2] + j * 0.2 < mayo[3]; j++) for (let i = 0; mayo[0] + i * 0.2 < mayo[1]; i++) {
      c.fillStyle = shade(...((i + j) % 2 ? [246, 222, 204] : [222, 146, 126]))(0, 0, rand());
      c.fillRect(X(mayo[0] + i * 0.2) + 0.6, Z(mayo[2] + j * 0.2) + 0.6, 0.2 * U - 1.2, 0.2 * U - 1.2);
    }
  // rings and spokes round the obelisk
  const [ox, oz] = republic;
  for (let k = 0; k < 7; k++) {
    const r = 2.15 - k * 0.12;
    c.fillStyle = k % 2 ? '#f0e4d0' : '#cc7c60';
    c.beginPath();
    c.ellipse(X(ox), Z(oz), r * U, r * 0.82 * U, 0, 0, 7);
    c.fill();
  }
  c.strokeStyle = 'rgba(130,90,70,0.5)';
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * 6.2832;
    c.beginPath();
    c.moveTo(X(ox) + Math.cos(a) * 1.4 * U, Z(oz) + Math.sin(a) * 1.15 * U);
    c.lineTo(X(ox) + Math.cos(a) * 2.15 * U, Z(oz) + Math.sin(a) * 1.76 * U);
    c.stroke();
  }
  c.fillStyle = '#6c6258';
  c.fillRect(X(boca[0]), Z(boca[2]), (boca[1] - boca[0]) * U, (boca[3] - boca[2]) * U);
  tiles(boca, 0.13, 0.085, (i, j, k) => shade(...(k > 0.8 ? [196, 160, 138] : [176, 166, 152]))(i, j, rand()));
  c.fillStyle = '#7c4438';
  c.fillRect(X(quay[0]), Z(quay[2]), (quay[1] - quay[0]) * U, (quay[3] - quay[2]) * U);
  tiles(quay, 0.16, 0.07, (i, j, k) => shade(...(k > 0.75 ? [206, 134, 108] : [190, 112, 88]))(i, j, rand()));
  for (let x = quay[0]; x < quay[1]; x += 2.4) {
    c.fillStyle = '#d8ccba';
    c.fillRect(X(x), Z(quay[2]), 0.1 * U, (quay[3] - quay[2]) * U);
  }
  // blossom, thick under the trees and blown thinly along the pavement
  const petal = (x, z) => {
    c.fillStyle = PETALS[Math.floor(rand() * 4)];
    c.beginPath();
    c.ellipse(X(x), Z(z), 1.2 + rand(), 0.8 + rand() * 0.6, rand() * 3, 0, 7);
    c.fill();
  };
  for (const [x, z, r] of trees) {
    c.fillStyle = '#6c5040';
    c.fillRect(X(x - 0.17), Z(z - 0.13), 0.34 * U, 0.26 * U);
    for (let i = 0; i < 260 * r; i++) {
      const a = rand() * 6.3,
        d = 1.05 * r * Math.pow(rand(), 0.7);
      petal(x + d * Math.cos(a), z + 0.7 * d * Math.sin(a));
    }
  }
  for (let i = 0; i < 900; i++) petal(X0 + rand() * (X1 - X0), Z0 + rand() * (Z1 - Z0));
}

export function groundPanel(places) {
  const map = canvasTex(4096, Math.round((Z1 - Z0) * U), (c, w, h) => paint(c, w, h, places));
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.95 }));
  panel.position.set((X0 + X1) / 2, 0.008, (Z0 + Z1) / 2);
  panel.receiveShadow = true;
  return panel;
}

/** The avenue: asphalt, kerbs, lanes and a crossing, from z = from to `to`. */
export function avenue(b, x, half, from, to) {
  const d = from - to,
    z = (from + to) / 2;
  clad(b, 'setts', G.box(66, 0.02, 20), '#b8aa98', { at: [6.5, -0.006, -10] });
  box(b, '#ece2d0', x, 0.012, z, half * 2 + 0.16, 0.024, d, '#ece2d0');
  box(b, '#50525a', x, 0.02, z, half * 2, 0.024, d);
  for (const e of [-1, 1]) box(b, '#f0c840', x + e * 0.02, 0.033, z, 0.014, 0.004, d - 0.5);
  for (const u of [-0.5, 0.5]) for (let v = from - 0.5; v > to; v -= 0.42) box(b, '#f8f4e8', x + u * half * 0.96, 0.033, v, 0.022, 0.004, 0.22);
  for (let u = -half + 0.09; u < half; u += 0.17) box(b, '#f8f4e8', x + u, 0.033, from - 0.18, 0.085, 0.004, 0.24);
}
