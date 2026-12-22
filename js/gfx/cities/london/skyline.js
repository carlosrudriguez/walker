/**
 * The London skyline: composition only. Every model lives in its own file; this
 * one says where each stands, gathers what is still into as few meshes as
 * possible, and moves the Eye, the two flags and the light on Canary Wharf.
 */
import { Bake, THREE, flag, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { SHORE_Z, grade, hideBacks } from '../shared/front.js';
import { peel } from '../shared/skins.js';
import { COOL, peelFine } from './forms.js';
import { peelSigns } from './signs.js';
import { elizabethTower } from './elizabeth.js';
import { MAST, centralTower, victoriaTower } from './victoria.js';
import { palaceFront } from './palace.js';
import { trafalgar } from './trafalgar.js';
import { nationalGallery, stMartin } from './gallery.js';
import { westFront } from './abbey.js';
import { nave } from './nave.js';
import { DECK, HUB, countyHall, eyeStand, eyeWheel } from './eye.js';
import { stPauls } from './stpauls.js';
import { dome } from './dome.js';
import { forecourt, palace } from './buckingham.js';
import { fortress, raven, whiteTower, yeoman } from './tower.js';
import { bishopsgate, btTower, cheesegrater, gherkin, office, shard, steeple, tower42, walkieTalkie } from './city.js';
import { farRows, nearRows } from './rows.js';
import { house } from './terraces.js';
import { pub, station } from './shops.js';
import { bus, busShelter, cab, phoneBox, pillarBox } from './traffic.js';
import { bench, embankment, lampPost, lamplight, paving, sideStreet } from './street.js';
import { lawn, oldPalaceYard, park, parliamentSquare, planeTree } from './parks.js';
import { londoner, newsStand, pigeon } from './people.js';
import { queenAnne } from './statues.js';
import { royalStandard, unionJack } from './flags.js';
import { farCity } from './horizon.js';

const EYE = [10.15, -4.6],
  VICTORIA = [2.85, -2.6],
  PALACE = [6.05, 1.5, -8.2];

const put = (b, [x, y, z], fn, turn = 0, scale = 1) => b.sub({ at: [x, y, z], rot: [0, turn, 0], scale }, (p) => fn(p));

function landmarks(b) {
  put(b, [-3.45, 0, -2.2], (p) => trafalgar(p, 4.1));
  put(b, [-3.85, 0.2, -5.2], (p) => nationalGallery(p, 4.4));
  put(b, [-1.35, 0.2, -7.4], stMartin);
  put(b, [0.98, 0, -2.0], (p) => {
    westFront(p);
    nave(p);
  }, 0.5);
  put(b, [VICTORIA[0], 0, VICTORIA[1]], victoriaTower);
  put(b, [5.42, 0, -2.3], (p) => palaceFront(p, 3.95));
  put(b, [4.5, 0.9, -3.6], centralTower);
  put(b, [7.85, 0, -2.6], elizabethTower, 0, 0.985);
  put(b, PALACE, (p) => {
    palace(p);
    forecourt(p);
  });
  put(b, [EYE[0], 0, EYE[1]], eyeStand);
  put(b, [10.4, 0.3, -9], countyHall);
  put(b, [13.55, 0, -2.0], (p) => {
    stPauls(p);
    p.sub({ at: [0, 1.95, -2.3] }, dome);
  }, 0.1);
  put(b, [17.75, 0, -1.0], fortress);
  put(b, [17.6, 0.4, -2.9], whiteTower);
}

function theCity(b) {
  const k = 1.12;
  // the three everyone knows are drawn larger than their neighbours
  put(b, [16.8, 0, -8.7], (p) => gherkin(p, 2.65), 0, 1.6);
  put(b, [19.98, 0, -10.6], tower42, 0, 1.2);
  put(b, [18.3, 0, -9.6], cheesegrater, 0, k);
  put(b, [19.1, 0, -10.9], bishopsgate, 0, k);
  put(b, [20.05, 0, -8.5], (p) => walkieTalkie(p, 2.35), 0, 1.6);
  put(b, [21.65, 0, -8.9], (p) => shard(p, 3.7), 0, 1.45);
  put(b, [15.95, 0, -6.4], steeple);
  for (const [x, z, w, h, d, tone, seed] of [[16.9, -7.6, 0.9, 1.35, 0.6, '#8b979e', 2], [18.7, -7.8, 0.8, 1.1, 0.5, '#a39d90', 3], [19.7, -7.4, 0.8, 1.5, 0.6, '#7f909a', 4], [20.6, -7.3, 0.7, 1.2, 0.6, '#97a1a6', 5]]) office(b, x, z, w, h, d, tone, seed);
  put(b, [-10.3, 0, -8.2], btTower);
}

function streets(b, light) {
  const rand = mulberry(77);
  paving(b);
  embankment(b, -22.4, 35.4, light);
  oldPalaceYard(b, 3.7, 7.1, -1.55, -1.0, rand);
  parliamentSquare(b, 0.15, 2.05, -1.12, -0.66, rand);
  park(b, 2.4, 8.9, -4.4, -6.7, -9.4, PALACE[1], rand);
  lawn(b, 8.75, 12.0, -3.5, -2.6);
  // between the clock tower and St Paul's: a pub, two phone boxes, the station
  house(b, 9.12, 0, -1.75, 0.96, rand, { kind: 'red', floors: 2, top: 'gable', shop: pub(1), d: 0.8 });
  station(b, 11.15, -1.35);
  phoneBox(b, 9.88, -1.2, 0.05);
  phoneBox(b, 10.2, -1.2, 0.02);
  phoneBox(b, 2.35, -0.9, 0.1);
  phoneBox(b, -5.55, -0.8, 0.2);
  phoneBox(b, 20.1, -0.75, -0.25);
  phoneBox(b, -11.2, -0.8, 0.2);
  for (const x of [-0.2, 12.05, -6.62, 24.5]) pillarBox(b, x, -0.62);
  busShelter(b, 14.0, -0.62);
  busShelter(b, -9.9, -0.7);
  busShelter(b, 21.6, -0.7);
  put(b, [13.35, 0, -0.95], (p) => queenAnne(p, 0, 0, 0, 0.62));
  sideStreet(b, 15.34, 0.62, -0.42, -7);
  bus(b, 15.3, 0.012, -2.6, { scale: 0.82 });
  cab(b, 15.42, 0.012, -1.2);
  // the road before the gallery
  bus(b, -5.75, 0.2, -4.25, { turn: Math.PI / 2 - 0.12, scale: 0.72 });
  cab(b, -2.4, 0.2, -4.2, { turn: -Math.PI / 2, scale: 0.82 });
  yeoman(b, 16.2, 0, -0.62);
  for (const [x, z, a] of [[16.65, -0.62, 0.4], [18.6, -0.6, 2.6], [18.95, -0.66, 0]]) raven(b, x, 0, z, a);
  newsStand(b, 12.45, 0, -0.95, rand);
  for (const x of [-8.7, 4.4, 6.4, 19.3, 26.1]) bench(b, x, -0.62);
  for (const [x, z, s] of [[-0.95, -1.5, 1.25], [8.55, -4.4, 1.5], [11.95, -4.2, 1.5], [12.2, -5.6, 1.6], [8.7, -6.2, 1.6], [-5.75, -3.1, 1.35], [15.95, -3.4, 1.3], [19.35, -3.2, 1.45], [18.85, -4.4, 1.5], [16.2, -5.2, 1.5], [20.85, -4.3, 1.4], [-12.7, -1.2, 1.5], [22.9, -1.35, 1.3], [-17.6, -1.2, 1.5], [28.2, -1.15, 1.5], [31.6, -1.15, 1.5], [1.9, -5.4, 1.6]]) planeTree(b, x, 0, z, s, rand);
  for (const x of [-20.4, -18.3, -14.1, -12.2, -10.6, -8.6, -5.05, -1.55, 0.05, 2.6, 5.4, 8.35, 10.6, 12.75, 16.0, 19.75, 22.4, 24.9, 27.2, 29.6, 32.2]) {
    const z = -0.52;
    lampPost(b, x, z);
    light(x, 0.96, z);
  }
  crowd(b, rand);
}

function crowd(b, rand) {
  const some = (n, x0, x1, z0, z1) => {
    for (let i = 0; i < n; i++) londoner(b, x0 + ((i + 0.15 + rand() * 0.7) / n) * (x1 - x0), 0, z0 + rand() * (z1 - z0), rand);
  };
  some(6, -20, -11.5, -0.9, -0.45);
  some(6, -11, -5.6, -1.0, -0.42);
  some(7, -5.2, -1.4, -1.15, -0.45);
  some(4, -4.4, -2.4, -3.4, -3.2);
  some(4, -0.7, 2.4, -0.55, -0.45);
  some(5, 2.6, 8.4, -0.78, -0.45);
  some(7, 8.6, 12.9, -1.0, -0.45);
  some(5, 13.9, 15.1, -1.2, -0.45);
  some(5, 16.4, 20, -0.62, -0.45);
  some(5, 20.4, 25.5, -1.1, -0.45);
  some(4, 26, 33, -0.9, -0.45);
  for (let i = 0; i < 6; i++) londoner(b, EYE[0] - 0.7 + i * 0.28, DECK, EYE[1] + 0.21, rand);
  for (let i = 0; i < 9; i++) pigeon(b, -5.1 + rand() * 3.3, 0, -1.62 - rand() * 0.25, rand);
  for (const x of [-4.75, -4.62, -2.9, -1.95, 6.05, 16.1, 16.22]) pigeon(b, x, 0.16, -0.24, rand);
}

export function buildSkyline() {
  const b = new Bake(),
    spots = [];
  const light = (x, y, z) => spots.push([x, 0.035, z - 0.05, 1.7, 0.85, true], [x, y, z + 0.04, 0.6, 0.6, false]);
  landmarks(b);
  theCity(b);
  nearRows(b);
  farRows(b);
  streets(b, light);
  for (const [x, z, w] of [[-6.36, -1.75, 2], [9.12, -1.45, 1.6], [10.95, -1.05, 1.8], [-3.45, -3.6, 3.4], [-3.85, -4.5, 3], [2.85, -1.75, 1.6], [13.4, -1.3, 2.2], [24.84, -1.75, 2]]) spots.push([x, 0.04, z, w, 0.9, true]);

  const object = new THREE.Group();
  const still = [peelFine(b), peelSigns(b), ...peel(b), ...b.build().children];
  still.forEach(hideBacks);
  const { wheel, turn } = eyeWheel();
  wheel.position.set(EYE[0], HUB, EYE[1]);
  const jack = flag(unionJack, { h: 0.42, w: 0.78 }),
    royal = flag(royalStandard, { h: 0.3, w: 0.46 });
  // their staffs are part of the towers
  for (const f of [jack, royal]) {
    f.remove(f.children[0]);
    // no shadow: the shadow pass would keep hold of the cloth's texture
    f.children[0].castShadow = false;
  }
  jack.position.set(VICTORIA[0], MAST - 0.5, VICTORIA[1]);
  royal.position.set(PALACE[0], PALACE[1] + 1.2, PALACE[2] - 0.3);
  object.add(...still, wheel, jack, royal);
  object.position.y = PAVE_H;
  grade(object, COOL);
  const { panels, blink } = farCity(SHORE_Z + 0.03);
  object.add(...panels, lamplight(spots));
  return {
    object,
    update(t) {
      turn(-0.06 * t);
      jack.userData.update(t);
      royal.userData.update(t);
      blink(t);
    },
  };
}
