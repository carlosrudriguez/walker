/**
 * Weather painted on a city's sky wall: drifts of soft cloud. Used from a
 * backdrop() with the canvas the stage provides; depends on nothing else.
 */

// A drift of small puffs, white above and faintly blue beneath.
export function cloud(c, x, y, size, rand) {
  const puff = (u, v, r, colour, alpha) => {
    const g = c.createRadialGradient(u, v, 0, u, v, r);
    g.addColorStop(0, 'rgba(' + colour + ',' + alpha + ')');
    g.addColorStop(0.5, 'rgba(' + colour + ',' + alpha * 0.62 + ')');
    g.addColorStop(1, 'rgba(' + colour + ',0)');
    c.fillStyle = g;
    c.fillRect(u - r, v - r, 2 * r, 2 * r);
  };
  const heads = [];
  for (let i = 0; i < 4; i++) heads.push([(rand() - 0.5) * 2.6, 0.35 + rand() * 0.75]);
  for (let i = 0; i < 64; i++) {
    const k = (rand() + rand() - 1) * 2.3;
    let lift = 0.12;
    for (const [at, h] of heads) lift = Math.max(lift, h * (1 - Math.pow((k - at) / 0.62, 2)));
    const v = rand() * lift,
      r = size * (0.2 + 0.2 * rand());
    const low = v < 0.12;
    puff(x + k * size, y - v * size * 0.95, low ? r * 0.8 : r, low ? '214,232,247' : '255,255,255', low ? 0.3 : 0.5);
  }
}
