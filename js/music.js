// Eight bars of 4/4 at 128 bpm. Each row is a bar: bass root, chord,
// then pairs of sixteenth-note position and MIDI pitch for the melody.
const scores = [
  // Green Light — bouncing offbeats and a bright, glassy lead.
  [
    [41, [57,60,64,67], [0,72, 3,76, 6,79, 10,81, 14,79]],
    [43, [55,59,62,69], [2,74, 6,71, 10,67]],
    [45, [57,60,64,71], [0,72, 3,76, 6,79, 10,76, 13,72]],
    [40, [55,59,62,64], [2,71, 6,67, 12,69, 14,71]],
    [41, [57,60,64,67], [0,72, 3,76, 6,79, 10,81, 14,84]],
    [43, [55,59,62,69], [2,83, 6,79, 10,74]],
    [36, [55,59,64,67], [0,76, 4,74, 7,72, 12,67]],
    [36, [55,60,64,69], [2,69, 6,72, 12,67, 14,69]],
  ],
  // Night Bus — minor ninths, broken drums and a soft bell.
  [
    [38, [53,57,60,64], [2,69, 5,72, 10,76]],
    [38, [53,57,60,64], [4,74, 10,69, 13,65]],
    [34, [53,57,60,62], [2,69, 5,72, 10,77]],
    [36, [52,55,59,62], [4,76, 8,72, 14,67]],
    [38, [53,57,60,64], [2,69, 5,72, 10,76]],
    [41, [53,57,60,67], [4,79, 7,76, 10,72]],
    [43, [53,58,62,69], [2,70, 6,69, 10,65]],
    [33, [52,55,61,64], [0,64, 6,69, 12,73]],
  ],
  // Postcard Dash — octave bass and a short pulse-wave call and response.
  [
    [40, [56,59,63,66], [0,76, 2,71, 6,80, 8,76, 12,83]],
    [35, [54,59,63,68], [2,78, 4,75, 10,71, 14,75]],
    [37, [56,59,61,64], [0,76, 2,71, 6,80, 8,76, 12,83]],
    [33, [52,56,59,61], [2,81, 4,76, 10,73, 14,71]],
    [40, [56,59,63,66], [0,76, 2,71, 6,80, 8,83, 12,88]],
    [35, [54,59,63,68], [2,87, 4,83, 10,78]],
    [33, [52,56,59,61], [0,81, 3,80, 6,76, 10,73, 12,76]],
    [35, [54,59,63,68], [0,78, 3,75, 6,71, 12,75, 14,78]],
  ],
];

export const sampleRate = 24000;
const step = 15 * sampleRate / 128;
const wave = cycles => Math.sin(2 * Math.PI * cycles);

export function renderLoop(cityIndex) {
  const track = cityIndex % scores.length;
  const mix = new Float32Array(15 * sampleRate);
  // Reuse each one-shot within the score. Wrap tails and echoes over the
  // downbeat so the buffer can repeat without a gap or a cut-off note.
  const samples = new Map();
  function play(at, voice, note, volume) {
    const key = voice + note;
    if (!samples.has(key)) samples.set(key, synthesise(voice, note, track));
    const data = samples.get(key);
    const start = Math.round(at * step);
    for (let i = 0; i < data.length; i++) mix[(start + i) % mix.length] += volume * data[i];
  }

  scores[track].forEach(([root, chord, melody], bar) => {
    const start = 16 * bar;
    const kicks = [[0, 6, 8], [0, 7, 10], [0, 4, 8, 12]][track];
    for (const beat of kicks) play(start + beat, 'kick', 0, .34);
    for (const beat of [4, 12]) play(start + beat, 'snare', 0, .17);
    for (let i = 0; i < 16; i += 2) play(start + i, 'hat', 0, i % 4 ? .065 : .025);
    if (bar % 4 === 3) play(start + 15, 'snare', 0, .08);

    const bass = [[0, 3, 6, 10, 12], [0, 7, 10, 14], [0, 2, 6, 8, 10, 14]][track];
    for (const beat of bass) play(start + beat, 'bass', root + (beat === 10 ? 12 : 0), .22);
    if (track === 2) {
      [0, 1, 3, 2, 1, 2, 3, 1].forEach((n, i) => play(start + i * 2, 'pluck', chord[n], .08));
    } else {
      for (const beat of track === 0 ? [2, 6, 10, 14] : [0, 8]) {
        for (const note of chord) play(start + beat, track === 0 ? 'pluck' : 'pad', note, .055);
      }
    }
    for (let i = 0; i < melody.length; i += 2) {
      play(start + melody[i], 'lead', melody[i + 1], .14);
      play(start + melody[i] + 3, 'lead', melody[i + 1], .032);
    }
  });
  return mix;
}

function synthesise(voice, note, track) {
  const hz = 440 * 2 ** ((note - 69) / 12);
  const length = { kick: .28, snare: .18, hat: .07, bass: .29, pluck: .24, pad: 1.1, lead: [.38, .7, .23][track] }[voice];
  const data = new Float32Array(Math.round(sampleRate * length));
  let seed = 23, previous = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / sampleRate;
    const p = hz * t;
    const x = t / length;
    let sample;
    if (voice === 'kick') {
      sample = wave(52 * t + 2.3 * (1 - Math.exp(-60 * t)));
    } else if (voice === 'snare' || voice === 'hat') {
      seed = (1664525 * seed + 1013904223) >>> 0;
      const noise = seed / 2147483648 - 1;
      sample = voice === 'hat' ? noise - previous : noise * .8 + wave(185 * t) * .55;
      previous = noise;
    } else if (voice === 'bass') {
      sample = wave(p) + .4 * wave(2 * p) + .19 * wave(3 * p);
    } else if (voice === 'pad') {
      sample = (wave(p) + wave(p * 1.005)) * Math.sin(Math.PI * x) * 2;
    } else if (voice === 'pluck') {
      sample = wave(p) + .35 * wave(2 * p);
    } else if (track === 2) {
      sample = wave(p) + .31 * wave(3 * p) + .16 * wave(5 * p);
    } else {
      sample = wave(p + .13 * wave(p * (track ? 3 : 2)) * Math.exp(-6 * x)) + .25 * wave(p * 1.004);
    }
    data[i] = sample * Math.min(1, t * 250) * (1 - x) ** 2;
  }
  return data;
}

// Web Audio keeps time independently of the frame rate. Keep only three
// buffers and resume at the same beat after a pause or a change of player.
export class Music {
  buffers = [];
  loops = []; // rendered but not yet handed to Web Audio
  offset = 0;

  select(cityIndex) {
    this.stop();
    this.track = cityIndex % scores.length;
    this.offset = 0;
    // Render before the boarding pass, not on the frame in which play starts.
    if (!this.buffers[this.track]) this.loops[this.track] ??= renderLoop(this.track);
  }

  play(ctx) {
    if (!ctx || this.source) return;
    if (!this.buffers[this.track]) {
      const data = this.loops[this.track];
      const buffer = ctx.createBuffer(1, data.length, sampleRate);
      buffer.copyToChannel(data, 0);
      this.buffers[this.track] = buffer;
      this.loops[this.track] = null;
    }
    this.source = ctx.createBufferSource();
    this.source.buffer = this.buffers[this.track];
    this.source.loop = true;
    this.gain = ctx.createGain();
    this.source.connect(this.gain).connect(ctx.destination);
    const now = ctx.currentTime;
    this.gain.gain.setValueAtTime(0, now);
    this.gain.gain.linearRampToValueAtTime(.19, now + .03);
    this.started = now - this.offset;
    this.source.start(now, this.offset);
  }

  stop() {
    if (!this.source) return;
    const now = this.source.context.currentTime;
    this.offset = (now - this.started) % this.source.buffer.duration;
    this.gain.gain.cancelScheduledValues(now);
    this.gain.gain.setTargetAtTime(0, now, .008);
    this.source.stop(now + .05);
    this.source = null;
  }
}
