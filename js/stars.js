import { CENTER } from './world.js';

// A visit belongs to the city attempt, across lives, resizes and team turns.
export function savedStars(ids, cities) {
  return cities.map(c => c.id).filter(id => Array.isArray(ids) && ids.includes(id));
}

export class Visit {
  constructor(id, stars, random = Math.random) {
    this.id = id;
    this.stars = stars;
    this.age = -2 - random() * 4;
    this.position = random();
    this.visible = false;
  }

  update(dt, active) {
    if (active) this.age += dt;
    this.visible = active && this.age >= 0 && this.age < 3 && !this.stars.includes(this.id);
  }

  collect() {
    if (!this.visible) return false;
    this.visible = false;
    this.stars.push(this.id);
    return true;
  }
}

// The near pavement is continuous in most cities, but Lima has a cycle ramp.
export function pavementSpot(game, position) {
  const row = game.last;
  const limit = game.half[row] - 1;
  const spots = [];
  for (let col = CENTER - limit; col <= CENTER + limit; col++) {
    const cell = game.cellAt(col, row);
    if (Math.abs(col - CENTER) < 2 || cell.k !== 'walk' || cell.style !== 'pave' || cell.zebraKerb) continue;
    if (game.team?.atStop({col, row})) continue;
    spots.push({col, row});
  }
  const clear = spots.filter(({col}) => [game.player, game.team?.waiting.position].every(p =>
    !p || p.row < row - 1 || Math.abs(p.col - col) >= 2));
  const choices = clear.length ? clear : spots;
  return choices[Math.floor(position * choices.length)];
}
