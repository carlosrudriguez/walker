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
