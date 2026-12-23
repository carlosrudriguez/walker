/**
 * Assembles the Lima skyline behind the far pavement and animates it: sea, beams
 * of the lighthouse, paragliders, fishing boats, flag, masts and drifting mist. The
 * numbers here are the composition; the models live beside this file, on the
 * levels set in ./land.js. Called through `build` in ../lima.js.
 */
import { THREE, Bake, canvasTex, flag, mulberry } from '../../kit.js';
import { mergeGeometries } from '../../../../vendor/BufferGeometryUtils.js';
import { PAVE_H } from '../../ground.js';
import { SHORE_Z, grade, hideBacks } from '../shared/front.js';
import { peel } from '../shared/skins.js';
import { clear, lightMesh, smooth, veil } from './forms.js';
import { HEAD, TOP, cliffTop, edgeZ, sea } from './land.js';
import { coast } from './coast.js';
import { pacific, fishingBoat } from './sea.js';
import { lighthouse, beams, LAMP } from './lighthouse.js';
import { parqueDelAmor } from './amor.js';
import { tower } from './towers.js';
import { WINGS, paraglider, soar } from './gliders.js';
import { farCity } from './horizon.js';
import { terrace, shoulder, doubleStair } from './bajada.js';
import { suspiros } from './suspiros.js';
import { ermita } from './ermita.js';
import { quarter, oldStreets } from './quarter.js';
import { park } from './park.js';
import { library, FLAG } from './library.js';
import { cathedral } from './cathedral.js';
import { palace } from './palace.js';
import { PLAZA, lowTown, plazaMayor } from './plaza.js';
import { cerro } from './cerro.js';
import { promenade } from './promenade.js';
import { hang } from './prints.js';
import { gather, skim } from './skim.js';

const LIGHTHOUSE = [1.45, -3.35],
  AMOR = [-1.95, -4.75],
  PARK = [9.02, 12.42],
  LIBRARY = [10.72, TOP, -4.5],
  ERMITA = [(HEAD[0] + HEAD[1]) / 2, TOP, -4.95],
  CATHEDRAL = [7.2, PLAZA, -11],
  PALACE = [9.95, PLAZA, -11];

function miraflores(b, far) {
  const rand = mulberry(77);
  coast(b);
  b.sub({ at: [LIGHTHOUSE[0], cliffTop(LIGHTHOUSE[1]), LIGHTHOUSE[1]] }, lighthouse);
  b.sub({ at: [AMOR[0], cliffTop(AMOR[1]), AMOR[1]], scale: 0.78 }, (p) => parqueDelAmor(p, rand));
  const kinds = ['slab', 'glass', 'piers', 'steps', 'brick', 'stone', 'slab', 'glass', 'steps', 'piers'];
  let n = 0;
  for (let x = 1.7; x > -30; n++) {
    const w = 0.72 + rand() * 0.5,
      z = edgeZ(x) - 1.75 - (Math.abs(x - w / 2 - AMOR[0]) < 1.85 ? 0.95 : 0) - (n % 2) * 0.25,
      far1 = Math.max(0, -x - 6) * 0.03;
    tower(far, { x: x - w / 2, y: cliffTop(z), z, w, h: 0.95 + rand() * 0.95 + far1, kind: kinds[n % kinds.length], roof: n, top: n % 4 === 1 ? 0.3 : 0 }, rand);
    if (n % 3 !== 2) tower(far, { x: x - w / 2 - 0.4, y: cliffTop(z - 1.7), z: z - 1.7, w: 0.8 + rand() * 0.4, h: 1.5 + rand() * 1.05 + far1, from: 4, kind: kinds[(n + 4) % kinds.length], roof: n + 2, top: n % 5 === 0 ? 0.35 : 0 }, rand);
    x -= w + 0.1 + rand() * 0.16;
  }
  // where the coast meets the old city
  tower(far, { x: 2.25, y: cliffTop(-7), z: -7, w: 0.95, h: 1.15, kind: 'piers', roof: 2 }, rand);
  tower(far, { x: 1.55, y: cliffTop(-7.4), z: -7.4, w: 0.8, h: 1.75, from: 3, kind: 'slab', roof: 1 }, rand);
}

// Red, white and red, upright.
function peru(c, w, h) {
  c.fillStyle = '#d91023';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffffff';
  c.fillRect(w / 3, 0, w / 3, h);
}

// Garua hanging over the city behind the front rows.
function garua() {
  const map = canvasTex(512, 128, (c, w, h) => {
    const rand = mulberry(7);
    for (let i = 0; i < 90; i++) {
      const [x, y, r] = [rand() * w, 38 + rand() * 52, 14 + rand() * 24];
      for (const dx of [-w, 0, w]) {
        const g = c.createRadialGradient(x + dx, y, 0, x + dx, y, r);
        g.addColorStop(0, 'rgba(255,255,255,0.15)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(x + dx - r, y - r, r * 2, r * 2);
      }
    }
  }, { repeat: [1, 1] });
  const sheet = (x, y, z, w, h, n, k) => {
    const g = new THREE.PlaneGeometry(w, h);
    g.translate(x, y, z);
    g.attributes.uv.array.forEach((v, i, a) => (a[i] = i % 2 ? v : v * n + k));
    return g;
  };
  const mesh = new THREE.Mesh(
    mergeGeometries([sheet(6.5, 2.9, -13.8, 90, 2.2, 5, 0), sheet(20, 2.35, -8.0, 50, 1.3, 3, 0.3), sheet(6, 2.4, -9.6, 16, 1.1, 1, 0.6), sheet(-22, 3.0, -9.5, 40, 1.5, 2, 0.5)]),
    new THREE.MeshBasicMaterial({ map, color: '#d2c2cc', opacity: 0.6, transparent: true, depthWrite: false, toneMapped: false })
  );
  mesh.renderOrder = 2;
  return mesh;
}

export function buildSkyline() {
  const object = new THREE.Group();
  object.name = 'lima-band';
  object.position.y = PAVE_H;
  const rand = mulberry(1535),
    near = new Bake(), // casts shadows
    lit = new Bake(), // stands under floodlights
    old = new Bake(), // the same, far off: only its plaster casts shadows
    far = new Bake(), // likewise
    bakes = [near, lit, old, far];
  miraflores(near, far);
  terrace(near, rand);
  shoulder(near, rand);
  suspiros(near);
  quarter(near, rand);
  park(near, ...PARK, rand);
  promenade(near, rand);
  doubleStair(near, (PARK[0] + PARK[1]) / 2);
  lit.sub({ at: ERMITA, rot: [0, -0.3, 0], scale: 1.25 }, ermita);
  lit.sub({ at: LIBRARY }, library);
  old.sub({ at: CATHEDRAL, scale: 0.65 }, cathedral);
  old.sub({ at: PALACE, scale: 0.65 }, palace);
  oldStreets(far, rand);
  plazaMayor(far, rand);
  lowTown(far, rand);
  const masts = cerro(far);

  bakes.forEach((b) => skim(b, b === far || b === old ? 0.0007 : 0.0004)); // first, as it leaves less to do
  veil(near, (z) => 0.5 * smooth((-z - 5.5) / 13));
  veil(old, () => 0.3);
  veil(far, (z) => 0.05 + 0.62 * smooth((-z - 4.5) / 13));
  const prints = hang(bakes),
    halos = lightMesh(bakes),
    maps = {}; // three Bakes wear the same plaster
  gather(bakes);
  const flooded = (b, light, o) => {
    const skins = peel(b, maps); // before the rest is built
    return clear(b.build(o).add(...skins), light).children;
  };
  const solid = [...peel(near, maps), ...near.build().children, ...flooded(lit, '0.42, 0.3, 0.16'), ...flooded(old, '0.34, 0.25, 0.15', { castShadow: false }), ...far.build({ castShadow: false }).children];
  for (const mesh of [...solid, prints]) hideBacks(mesh);

  halos.name = 'lima-halos';
  const water = pacific(),
    mist = garua(),
    blink = masts.build();
  object.add(...solid, prints, halos, mist, blink, ...water.meshes, ...farCity(SHORE_Z + 0.6));

  const beam = beams();
  beam.position.set(LIGHTHOUSE[0], cliffTop(LIGHTHOUSE[1]) + LAMP, LIGHTHOUSE[1]);
  const colours = flag(peru, { h: 1.05, w: 0.5 });
  colours.position.set(...LIBRARY.map((v, i) => v + FLAG[i]));
  const wings = WINGS.map((o) => {
    const wing = paraglider(o.colours, o.suit);
    wing.name = 'paraglider';
    wing.scale.setScalar(o.size);
    return wing;
  });
  const boats = [[-6.05, -1.65, '#2f74b0'], [-8.2, -2.4, '#d8502e'], [-11.8, -3.6, '#2f9a7c'], [-17, -6, '#e0a030']].map(([x, z, tone], i) => {
    const boat = fishingBoat(tone);
    boat.name = 'fishing-boat';
    boat.userData.x = x;
    boat.position.set(x, sea(z), z);
    boat.rotation.y = i % 2 ? Math.PI - 0.3 : 0.3;
    return boat;
  });
  object.add(beam, colours, ...wings, ...boats);
  clear(object);
  grade(object);

  // warm light in the Bajada and over the park, as on the field in front of them
  for (const [x, y, z, power] of [[5.1, 1.3, -1.6, 4], [10.72, 1.5, -2.0, 3]]) {
    const lamp = new THREE.PointLight('#ffad5c', power, 4.5, 1.6);
    lamp.position.set(x, y, z);
    object.add(lamp);
  }
  return {
    object,
    update(t) {
      water.update(t);
      colours.userData.update(t);
      beam.rotation.y = t * 0.55;
      mist.material.map.offset.x = t * 0.004;
      blink.visible = t % 1.8 < 1;
      WINGS.forEach((o, i) => soar(wings[i], o, t));
      boats.forEach((boat, i) => {
        boat.position.y = sea(boat.position.z) + 0.012 * Math.sin(t * 1.1 + i * 2);
        boat.rotation.z = 0.04 * Math.sin(t * 0.9 + i);
      });
    },
  };
}
