import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Visit, savedStars } from '../js/stars.js';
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
