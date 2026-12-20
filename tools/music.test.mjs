import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderLoop, sampleRate, Music } from '../js/music.js';

test('three distinct 15-second loops repeat in order without clipping', () => {
  const loops = [0, 1, 2].map(renderLoop);
  for (const [index, data] of loops.entries()) {
    assert.equal(data.length, 15 * sampleRate);
    assert.ok(data.every(v => Math.abs(v) < 1));
    assert.ok(data.some(v => Math.abs(v) > .1));
    assert.ok(Math.abs(data[0] - data.at(-1)) < .02);
    assert.notDeepEqual(data, loops[(index + 1) % 3]);
    assert.deepEqual(data, renderLoop(index + 3));
  }
});

test('music resumes at the paused beat and a new level starts on beat one', () => {
  const music = new Music();
  const starts = [];
  const ctx = {
    currentTime: 1,
    createBuffer: (_, length, rate) => ({ duration: length / rate, copyToChannel() {} }),
    createBufferSource: () => ({
      context: ctx, connect: gain => gain, stop() {},
      start(now, offset) { starts.push([this.buffer, this.loop, offset]); },
    }),
    createGain: () => ({
      connect() {},
      gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} },
    }),
  };
  music.select(0);
  music.play(null);
  music.play(ctx);
  music.play(ctx);
  ctx.currentTime += 32;
  music.stop();
  ctx.currentTime += 5;
  music.play(ctx);
  music.select(3);
  music.play(ctx);
  const buffer = starts[0][0];
  assert.deepEqual(starts, [[buffer, true, 0], [buffer, true, 2], [buffer, true, 0]]);
  assert.equal(starts[2][0], buffer);
});
