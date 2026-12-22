import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { CITIES } from '../js/cities.js';
import { routeProgress, nextStop } from '../js/progress.js';
import { visitorName, visitor } from '../js/gfx/visitors.js';
import { Game } from '../js/world.js';

const ids = CITIES.map((c) => c.id);
test('route order and spinning treats', () => {
  assert.deepEqual(ids, [
    'copenhagen',
    'geneve',
    'paris',
    'amsterdam',
    'london',
    'barcelona',
    'berlin',
    'buenosaires',
    'mexico',
    'belgrade',
    'rome',
    'tbilisi',
    'rio',
    'santiago',
    'lima',
  ]);
  for (const city of CITIES) {
    assert.ok(city.treatName);
    const data = readFileSync(new URL('../assets/souvenirs/' + city.id + '.webp', import.meta.url));
    assert.equal(data.toString('ascii', 8, 12), 'WEBP');
  }
});

test('new stops pair each City Star with its local treat', () => {
  for (const [id, star, treat] of [
    ['geneve', 'Watchmaker', 'Chocolate bar'],
    ['amsterdam', 'Anne Frank', 'Stroopwafel'],
    ['berlin', 'Raver', 'Pretzel'],
    ['belgrade', 'Tito', 'Ćevapi'],
    ['rio', 'Samba dancer', 'Brigadeiro'],
  ]) {
    // Berlin's, Geneve's and Rio's skylines are modelled in 3D, so they have no picture.
    if (!['berlin', 'geneve', 'rio'].includes(id)) {
      const skyline = readFileSync(new URL('../assets/skylines/' + id + '.webp', import.meta.url));
      assert.equal(skyline.toString('ascii', 8, 12), 'WEBP');
    }
    assert.equal(visitorName(id), star);
    assert.ok(visitor(id).includes(star));
    assert.equal(CITIES.find((city) => city.id === id).treatName, treat);
  }
});

test('old route unlocks survive without awarding new stamps', () => {
  for (const [unlocked, index] of [0, 2, 4, 5, 7, 8, 10, 11, 13, 14].entries()) {
    const progress = routeProgress({ unlocked }, CITIES);
    assert.equal(progress.stamps.length, unlocked);
    assert.equal(nextStop(progress, CITIES), index);
    assert.deepEqual(routeProgress(progress, CITIES), progress);
  }
  const veteran = routeProgress({ unlocked: 9, finished: true }, CITIES);
  assert.equal(veteran.stamps.length, 10);
  assert.equal(veteran.unlocked, 14);
  assert.equal(veteran.finished, false);
  for (const id of ['geneve', 'amsterdam', 'berlin', 'belgrade', 'rio']) {
    assert.equal(ids[nextStop(veteran, CITIES)], id);
    veteran.stamps.push(id);
  }
  assert.ok(routeProgress(veteran, CITIES).finished);
});

test('Amsterdam requires a lateral walk between canals, even on phones', () => {
  const city = CITIES.find((c) => c.id === 'amsterdam');
  const traffic = city.rows.filter((r) => r.kind === 'lane');
  assert.equal(traffic.length, 5);
  assert.equal(traffic.filter((r) => r.surface === 'bike').length, 4);
  assert.deepEqual(
    traffic.filter((r) => r.surface !== 'bike').map((r) => r.types),
    [{ car: 1 }]
  );
  for (let width = 4; width <= 24; width++) {
    const game = new Game(city, { view: { half: Array(city.rows.length + 2).fill(width), d: 1 } });
    const spans = game.features.map((f) => f.c0);
    assert.equal(new Set(spans).size, 5);
  }
});

test('tram collisions follow the full carriages and leave the platforms clear', () => {
  for (const [id, type, length] of [['geneve', 'tram', 4.4], ['berlin', 'longTram', 7.6]]) {
    const game = new Game(CITIES.find((city) => city.id === id));
    const track = game.streams.find((s) => s.surface === 'rail');
    const z = track.path.z;
    for (const car of track.vehicles) {
      assert.equal(car.type, type);
      const rear = track.phase0 + car.x0;
      for (const x of [rear + 0.1, rear + length / 2, rear + length - 0.1]) {
        assert.equal(game.hazard(0, x, z, false)?.vehicle, car);
        assert.equal(game.hazard(0, x, z - 1, false), null);
        assert.equal(game.hazard(0, x, z + 1, false), null);
      }
      assert.equal(game.hazard(0, rear - 0.25, z, false), null);
      assert.equal(game.hazard(0, rear + length + 0.25, z, false), null);
    }
  }
});

test('every city builds on the narrowest and widest fields, solo and in pairs', () => {
  for (const city of CITIES) {
    const R = city.rows.length + 2;
    for (const width of [4, 27, 28]) {
      for (const seed of [1, 2, 3, city.seed]) {
        for (const team of [null, { starter: 1, characters: ['Woman', 'Man'] }]) {
          assert.doesNotThrow(() => new Game(city, { seed, team, view: { R, d: 1, half: Array(R).fill(width) } }), `${city.id} at ${width}`);
        }
      }
    }
  }
});
