import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game, CENTER } from '../js/world.js';
import { Visit, savedStars, pavementSpot } from '../js/stars.js';
import { CITIES } from '../js/cities.js';
import { visitor } from '../js/gfx/visitors.js';

test('older and damaged saves, unknown cities and duplicates', () => {
  for (const data of [null, undefined, 'rome', {}]) assert.deepEqual(savedStars(data, CITIES), []);
  assert.deepEqual(savedStars(['rome', 'rome', 'missing'], CITIES), ['rome']);
});

test('one three-second opportunity per attempt, measured in active time', () => {
  const stars = [];
  const v = new Visit('rome', stars, () => 0.5);
  v.update(3.9, true);
  assert(!v.collect());
  v.update(0.2, true);
  assert(v.visible);
  v.update(30, false);
  assert(!v.collect());
  v.update(2.89, true);
  assert(v.visible);
  v.update(0.02, true);
  assert(!v.collect());
  v.update(20, true);
  assert(!v.visible);
  const retry = new Visit('rome', stars, () => 0);
  retry.update(2, true);
  assert(retry.collect());
  assert(!retry.collect());
  assert.deepEqual(stars, ['rome']);
});

test('every city has a unique portrait and a permanent star shared between modes', () => {
  const stars = [];
  const portraits = new Set();
  for (const {id} of CITIES) {
    portraits.add(visitor(id));
    for (const first of [true, false]) {
      const v = new Visit(id, stars, () => 0);
      v.update(3, true);
      assert.equal(v.collect(), first);
    }
  }
  assert.equal(portraits.size, CITIES.length);
  assert.deepEqual(stars, CITIES.map(c => c.id));
});

test('all visitor positions stay on the pavement in solo and pairs, including Lima', () => {
  for (const city of CITIES) {
    for (const width of [4, 5, 6, 10, 16, 24]) {
      for (const team of [null, { starter: 1, characters: ['Woman', 'Man'] }]) {
        const game = new Game(city, {team, view: {half: Array(city.rows.length + 2).fill(width), d: 1}});
        for (let i = 0; i < 100; i++) {
          const {row, col} = pavementSpot(game, i / 100);
          assert(game.inView(col, row));
          assert(Math.abs(col - CENTER) >= 2);
          assert.equal(game.cellAt(col, row).k, 'walk');
          assert(!game.cellAt(col, row).ramp);
          assert(!game.team?.atStop({col, row}));
        }
      }
    }
  }
});
