// Small synthesised sound effects. No audio files: everything is generated
// with the Web Audio API, and nothing plays until the first key or tap.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.on = true;
  }

  get enabled() {
    return this.on;
  }

  // Muting also silences notes of a jingle that are already scheduled.
  set enabled(v) {
    this.on = !!v;
    if (this.master) this.master.gain.value = this.on ? 0.5 : 0;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.on ? 0.5 : 0;
      this.master.connect(this.ctx.destination);
    }
    // iOS also reports `interrupted`, after a call or a change of app
    if (this.ctx.state !== 'running' && this.ctx.state !== 'closed') this.ctx.resume().catch(() => {});
  }

  tone(freq, dur, { type = 'square', vol = 0.2, slide = 0, delay = 0 } = {}) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, { vol = 0.25, delay = 0, freq = 1800 } = {}) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  play(name) {
    switch (name) {
      case 'hop':
        this.tone(520, 0.07, { type: 'triangle', vol: 0.16, slide: 240 });
        break;
      case 'bump':
        this.tone(140, 0.08, { type: 'square', vol: 0.1, slide: -40 });
        break;
      case 'souvenir':
        this.tone(880, 0.09, { vol: 0.12 });
        this.tone(1320, 0.14, { vol: 0.12, delay: 0.08 });
        break;
      case 'heart':
        [660, 880, 1100, 1320].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', vol: 0.16, delay: i * 0.07 }));
        break;
      case 'close':
        this.tone(1200, 0.06, { type: 'sine', vol: 0.14 });
        this.tone(1600, 0.1, { type: 'sine', vol: 0.14, delay: 0.05 });
        break;
      case 'die':
        this.noise(0.25, { vol: 0.35, freq: 900 });
        this.tone(300, 0.4, { type: 'sawtooth', vol: 0.16, slide: -240 });
        break;
      case 'timeout':
        this.tone(440, 0.18, { vol: 0.14 });
        this.tone(330, 0.3, { vol: 0.14, delay: 0.18 });
        break;
      case 'photo':
        this.noise(0.05, { vol: 0.3, freq: 5000 });
        this.noise(0.08, { vol: 0.25, freq: 3000, delay: 0.09 });
        this.tone(1568, 0.2, { type: 'sine', vol: 0.12, delay: 0.16 });
        break;
      case 'clear':
        [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', vol: 0.2, delay: i * 0.11 }));
        break;
      case 'over':
        [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.26, { type: 'triangle', vol: 0.2, delay: i * 0.2 }));
        break;
      case 'win':
        [523, 659, 784, 1047, 1319, 1047, 1319, 1568].forEach((f, i) => this.tone(f, 0.2, { type: 'triangle', vol: 0.2, delay: i * 0.13 }));
        break;
      case 'siren':
        this.tone(900, 0.16, { type: 'sine', vol: 0.1, slide: 300 });
        this.tone(1200, 0.16, { type: 'sine', vol: 0.1, slide: -300, delay: 0.16 });
        break;
      case 'tick':
        this.tone(1000, 0.04, { type: 'square', vol: 0.08 });
        break;
      case 'start':
        this.tone(660, 0.1, { type: 'triangle', vol: 0.16 });
        this.tone(990, 0.16, { type: 'triangle', vol: 0.16, delay: 0.1 });
        break;
    }
  }
}
