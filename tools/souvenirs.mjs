// Check the city coin goal independently of rendering and storage.
import assert from 'node:assert/strict';
import { CITIES } from '../js/cities.js';
import { Game, SOUVENIR_COST } from '../js/world.js';

function takeCoin(game) {
  const { col, row } = game.items.find(item => item.kind === 'souvenir');
  Object.assign(game.player, { col, row });
  game.land();
  assert.equal(game.events.at(-1).coins, game.coins);
}

assert.equal(SOUVENIR_COST, 3);
for (const city of CITIES) {
  let game = new Game(city);
  takeCoin(game);
  game.respawn(false);
  assert.equal(game.items.length, 2);
  takeCoin(game);
  game.respawn(true);
  game = new Game(city, { carry: game.snapshot() });
  assert.equal(game.coins, 2);
  takeCoin(game);
  assert.equal(game.coins, SOUVENIR_COST);
  takeCoin(game);
  assert.equal(game.score, 400);
  assert.equal(new Game(city).coins, 0);

  const pair = new Game(city, { team: { starter: 0, characters: ['Woman', 'Man'] } });
  takeCoin(pair);
  Object.assign(pair.player, pair.team.stops[0]);
  pair.land();
  assert.equal(pair.team.active, 1);
  pair.team.ready = false;
  takeCoin(pair);
  takeCoin(pair);
  assert.equal(pair.coins, SOUVENIR_COST);
}
console.log('Coin progress passed for all cities.');
