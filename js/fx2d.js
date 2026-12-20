// Screen-space effects drawn on a transparent canvas above the 3D scene:
// particle bursts, floating score text and the camera flash.

export class Fx {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.parts = [];
    this.texts = [];
    this.shake = 0;
    this.flash = 0;
    this.scale = 1; // grows with the size of the scene on screen
    this.dpr = 1;
    this.dirty = false; // something is drawn on the canvas
  }

  resize(w, h, unit) {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.w = w;
    this.h = h;
    this.dirty = false; // resizing clears the canvas
    this.scale = Math.max(0.55, Math.min(1.6, unit / 50));
  }

  clear() {
    this.parts.length = 0;
    this.texts.length = 0;
  }

  burst(x, y, colors, n = 12, speed = 160) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * this.scale * (0.4 + Math.random() * 0.8);
      this.parts.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40 * this.scale,
        life: 0.5 + Math.random() * 0.4, age: 0,
        col: colors[(Math.random() * colors.length) | 0],
        size: (3 + Math.random() * 4) * this.scale, star: Math.random() < 0.5,
      });
    }
  }

  text(x, y, str, col = '#ffffff') {
    this.texts.push({ x, y, str, col, age: 0, life: 1.1 });
  }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 2.6);
    this.flash = Math.max(0, this.flash - dt * 2.2);
    for (const p of this.parts) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * this.scale * dt;
    }
    keepLive(this.parts);
    for (const s of this.texts) s.age += dt;
    keepLive(this.texts);
  }

  draw() {
    const busy = this.parts.length > 0 || this.texts.length > 0 || this.flash > 0;
    if (!busy && !this.dirty) return; // nothing to draw and nothing to wipe
    this.dirty = busy;
    const c = this.ctx;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    for (const p of this.parts) {
      const k = 1 - p.age / p.life;
      c.globalAlpha = Math.min(1, k * 1.6);
      c.fillStyle = p.col;
      if (p.star) {
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.age * 9);
        c.fillRect(-p.size, -p.size / 3, p.size * 2, (p.size * 2) / 3);
        c.fillRect(-p.size / 3, -p.size, (p.size * 2) / 3, p.size * 2);
        c.restore();
      } else {
        c.beginPath();
        c.arc(p.x, p.y, p.size * k, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.globalAlpha = 1;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const size = Math.round(20 * this.scale);
    c.font = `800 ${size}px "Avenir Next", "Segoe UI", system-ui, sans-serif`;
    for (const s of this.texts) {
      const k = s.age / s.life;
      c.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
      const y = s.y - 40 * this.scale * (1 - Math.pow(1 - k, 2));
      c.lineWidth = Math.max(3, size / 5);
      c.lineJoin = 'round';
      c.strokeStyle = 'rgba(20,24,30,0.85)';
      c.strokeText(s.str, s.x, y);
      c.fillStyle = s.col;
      c.fillText(s.str, s.x, y);
    }
    c.globalAlpha = 1;
    if (this.flash > 0) {
      c.fillStyle = `rgba(255,255,255,${Math.min(1, this.flash)})`;
      c.fillRect(0, 0, this.w, this.h);
    }
  }
}

// Drop finished effects in place, without making a new array every frame.
function keepLive(list) {
  let n = 0;
  for (const e of list) if (e.age < e.life) list[n++] = e;
  list.length = n;
}
