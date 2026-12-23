/**
 * Assembles Santiago's skyline behind the far pavement and moves what moves: the
 * Bicentennial flag, the funicular, the cable car, the condors and the warning
 * lights. The numbers here are the composition, from the church of San Francisco
 * on the left to Sanhattan on the right; the models live beside this file.
 * Called through `build` in ../santiago.js.
 */
import { THREE, Bake, G, flag, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { hideBacks, grade } from '../shared/front.js';
import { peel } from '../shared/skins.js';
import { audiencia, bandstand, fountain, lawn, portal, valdivia } from './armas.js';
import { Atlas } from './atlas.js';
import { cathedral } from './cathedral.js';
import { church, entel } from './church.js';
import { condors } from './condors.js';
import { gam } from './gam.js';
import { cristobal } from './hill.js';
import { farCity } from './horizon.js';
import { santaLucia } from './lucia.js';
import { moneda } from './moneda.js';
import { folk } from './parts.js';
import { MAST, ciudadania, flagpole, forestal } from './plaza.js';
import { bench, cart, kiosk, lamp, paving, pigeons, planeTree, shelter } from './street.js';
import { costanera, mall, titanium } from './towers.js';
import { downtown, sanhattan } from './town.js';
import { carriages, railway, ropeway } from './transport.js';
import { palm } from '../shared/palms.js';

const PALACE = 3.0,
  POLE = 1.52,
  ARMAS = -2.25;

// [x, z, size, ochre]
const PLANES = [[-5.1, -0.62, 0.9, 1], [-9.75, -0.62, 1.0, 1], [-11.4, -0.62, 1.05, 1], [-13.2, -0.6, 1.0, 0], [-16, -0.6, 1.05, 1], [-19, -0.6, 1, 0], [11.95, -0.66, 0.9, 0], [16.9, -0.62, 1.0, 1], [18.5, -0.62, 0.95, 0], [21.6, -0.6, 1.0, 1], [24.6, -0.6, 1.05, 0], [27.6, -0.6, 1, 1], [30.6, -0.6, 1.05, 0]];
const LAMPS = [-14.6, -10.6, -7.4, -4.2, -0.15, 5.86, 8.2, 13.3, 17.7, 20.6, 23.2, 26.1, 29.2];
const BENCHES = [-9.1, -6.1, 19.1, 22.4, -15.2, 25.5];

// The Chilean flag.
function tricolour(c, w, h) {
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#d52b1e';
  c.fillRect(0, h / 2, w, h / 2);
  c.fillStyle = '#0039a6';
  c.fillRect(0, 0, h / 2, h / 2);
  c.fillStyle = '#ffffff';
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5,
      r = i % 2 ? h * 0.058 : h * 0.15;
    c.lineTo(h / 4 + Math.cos(a) * r, h / 4 + Math.sin(a) * r);
  }
  c.fill();
}
function cloth(at, h, w, fh) {
  const f = flag(tricolour, { h, w, fh });
  f.children[0].visible = false; // the masts are modelled with the square and the palace
  f.position.set(...at);
  return f;
}

function squareOfArms(b, n, rand) {
  const x = ARMAS;
  for (const s of [-1, 1]) lawn(n, x + s * 1.38 - 0.62, x + s * 1.38 + 0.62, -1.78, -1.42);
  valdivia(b, n, x - 1.28, -1.0, 0.95);
  fountain(b, n, x - 0.05, -1.05);
  bandstand(b, n, x + 1.2, -1.12);
  for (const [u, z, s] of [[-2.0, -1.55, 0.62], [-1.05, -1.6, 0.56], [0.92, -1.62, 0.56], [1.95, -1.6, 0.62], [-0.62, -0.62, 0.5], [0.52, -0.62, 0.5]]) palm(n, x + u, 0, z, s, 0.03, rand, 1.3, { trunk: 0.62, lush: true });
  for (let i = 0; i < 15; i++) folk(n, x - 1.9 + i * 0.27 + rand() * 0.14, 0, -0.55 - rand() * 0.8, rand);
  pigeons(n, x - 0.1, -0.5, 9, rand);
}

export function buildSkyline() {
  const object = new THREE.Group();
  object.position.y = PAVE_H;
  const b = new Bake(), // casts shadows
    n = new Bake(), // small parts and planting that need not
    q = new Atlas(2048, 270), // glass
    f = new Atlas(2048, 190), // painted fronts
    rand = mulberry(1541); // the year the city was founded
  paving(n, -20.5, 33.5, rand);

  // the old centre
  church(b, n, -8.42, -1.55);
  santaLucia(b, n, -6.42, -4.1, rand);
  portal(b, n, f, -4.48, -1.95);
  const antenna = entel(b, n, -4.3, -4.9);
  cathedral(b, n, ARMAS, -2.2);
  squareOfArms(b, n, rand);
  audiencia(b, n, f, -0.42, -2.3);
  downtown(b, n, f, rand);

  // the palace and its square
  const roof = moneda(b, n, f, PALACE, -1.75);
  ciudadania(b, n, PALACE, -1.33, rand);
  flagpole(b, n, POLE, -0.78);

  // the hill and the park
  const tips = cristobal(b, n);
  railway(b, n, rand);
  ropeway(b, n);
  forestal(b, n, 5.98, 8.06, -2.5, -0.72, rand);

  // Providencia and Sanhattan
  mall(n, q, 10.0, -1.85);
  const beacons = [costanera(n, q, 9.6, -3.5), titanium(n, q, 12.2, -4.4), antenna, ...tips];
  sanhattan(b, n, q, f, rand);
  gam(b, n, f, 14.55, -1.6, rand);

  // along the pavement
  for (const [x, z, s, dry] of PLANES) planeTree(b, n, x, z, s, rand, !!dry);
  for (const x of LAMPS) lamp(b, n, x, -0.3);
  for (const x of BENCHES) bench(n, x, -0.5);
  kiosk(b, n, 12.62, -0.72);
  shelter(b, n, 19.9, -0.62, rand);
  cart(b, n, -6.98, -0.5);
  for (let i = 0; i < 36; i++) folk(n, -19 + i * 1.45 + rand() * 0.8, 0, -0.24 - rand() * 0.34, rand);

  const maps = {}, // both Bakes wear some of the same skins
    quiet = [...peel(n, maps), ...n.build().children];
  for (const mesh of quiet) mesh.castShadow = false;
  const models = [...peel(b, maps), ...b.build().children, ...quiet, q.mesh({ roughness: 0.25, metalness: 0.35 }, 'glass'), f.mesh({ roughness: 0.88, color: '#eedfca' }, 'fronts')];
  models.forEach(hideBacks);
  // the few parts in a skin of their own stand too far back for their shadow to show
  for (const mesh of models) if (!mesh.name && mesh.geometry.attributes.position.count < 2400) mesh.castShadow = false;

  const flags = [cloth([POLE, 0, -0.78], MAST, 1.28, 0.84), cloth([roof[0], roof[1] - 0.6, roof[2]], 0.6, 0.34, 0.22)],
    rides = carriages(),
    birds = condors(),
    glow = new Bake();
  for (const at of beacons) glow.add(G.sphere(0.032, 8, 6), '#ff4a3a', { at, mat: 'glow' });
  const lights = glow.build();
  object.add(farCity(), ...models, ...flags, ...rides.objects, birds.object, lights);
  grade(object);
  return {
    object,
    update(t) {
      for (const cloth of flags) cloth.userData.update(t);
      rides.update(t);
      birds.update(t);
      lights.visible = t % 1.6 < 0.9;
    },
  };
}
