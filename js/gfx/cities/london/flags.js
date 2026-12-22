/**
 * The two flags that fly over Westminster, drawn on a 2D canvas for flag() of
 * kit.js: the Union Jack with its offset red saltire, and the Royal Standard
 * with the lions of England, the lion of Scotland and the harp of Ireland.
 */
export function unionJack(c, w, h) {
  const bar = (x0, y0, x1, y1, wide, colour) => {
    c.strokeStyle = colour;
    c.lineWidth = wide;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
  };
  c.fillStyle = '#0b2a78';
  c.fillRect(0, 0, w, h);
  bar(0, 0, w, h, h * 0.22, '#ffffff');
  bar(w, 0, 0, h, h * 0.22, '#ffffff');
  // each arm of the red saltire lies half a stripe to one side, clockwise
  const l = Math.hypot(w, h),
    o = h * 0.037;
  for (const [x, y] of [[0, 0], [w, 0], [w, h], [0, h]]) {
    const dx = (w / 2 - x) / l,
      dy = (h / 2 - y) / l;
    bar(x + dy * 2 * o, y - dx * 2 * o, w / 2 + dy * 2 * o, h / 2 - dx * 2 * o, h * 0.075, '#cf142b');
  }
  c.fillStyle = '#ffffff';
  c.fillRect(w / 2 - h * 0.17, 0, h * 0.34, h);
  c.fillRect(0, h * 0.33, w, h * 0.34);
  c.fillStyle = '#cf142b';
  c.fillRect(w / 2 - h * 0.1, 0, h * 0.2, h);
  c.fillRect(0, h * 0.4, w, h * 0.2);
}

export function royalStandard(c, w, h) {
  const [u, v] = [w / 2, h / 2];
  const lion = (x, y, s, colour, up) => {
    c.save();
    c.translate(x, y);
    c.rotate(up ? -0.9 : 0);
    c.fillStyle = colour;
    c.beginPath();
    c.ellipse(0, 0, 9 * s, 3 * s, 0, 0, 7);
    c.fill();
    c.fillRect(6 * s, -6 * s, 6 * s, 6 * s);
    for (const k of [-7, -3, 3, 7]) c.fillRect(k * s, 0, 1.8 * s, 6 * s);
    c.fillRect(-12 * s, -6 * s, 2 * s, 7 * s);
    c.restore();
  };
  for (const [x, y] of [[0, 0], [u, v]]) {
    c.fillStyle = '#c8102e';
    c.fillRect(x, y, u, v);
    for (let i = 0; i < 3; i++) lion(x + u / 2, y + v * (0.2 + i * 0.3), 1.05, '#f4c430');
  }
  c.fillStyle = '#f4c430';
  c.fillRect(u, 0, u, v);
  c.strokeStyle = '#c8102e';
  c.lineWidth = 2;
  c.strokeRect(u + 4, 4, u - 8, v - 8);
  lion(u * 1.5, v * 0.52, 1.7, '#c8102e', true);
  c.fillStyle = '#1d3f94';
  c.fillRect(0, v, u, v);
  c.strokeStyle = '#f4c430';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(u * 0.32, v * 1.84);
  c.quadraticCurveTo(u * 0.3, v * 1.15, u * 0.42, v * 1.16);
  c.quadraticCurveTo(u * 0.56, v * 1.34, u * 0.68, v * 1.2);
  c.lineTo(u * 0.32, v * 1.84);
  c.stroke();
  c.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    c.beginPath();
    c.moveTo(u * (0.36 + i * 0.06), v * 1.24);
    c.lineTo(u * (0.34 + i * 0.05), v * (1.8 - i * 0.1));
    c.stroke();
  }
}
