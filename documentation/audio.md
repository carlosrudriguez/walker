# Sound (`js/audio.js`, `js/music.js`)

The game synthesises all sound locally. The MP3s under `dev/music/` are listening copies only.

## API

```js
const sfx = new Sfx();
sfx.unlock();        // call from a user gesture; creates or resumes the AudioContext
sfx.enabled = true;  // mute switch, saved in the player's progress; muting also silences notes already scheduled
sfx.play('hop');
```

Two building blocks: `tone(freq, dur, { type, vol, slide, delay })` (an oscillator with a quick attack and exponential decay, optional pitch slide) and `noise(dur, { vol, delay, freq })` (filtered white noise).

## Sounds

| Name | When |
| --- | --- |
| `hop`, `bump` | A move, a blocked move |
| `souvenir`, `heart`, `close` | Pick-ups and the close-call bonus |
| `photo` | Reaching a photo spot (shutter) |
| `die`, `timeout` | Hit by traffic, clock ran out |
| `siren` | An express vehicle's warning starts |
| `tick` | Each of the last eight seconds of a crossing |
| `start`, `clear`, `over`, `win` | City begins, city complete, game over, victory |

`main.js` decides when to play them: most from `game.events` in `handleEvents()`, the siren and tick from game state in `step()`.

## City music

Open [the listening page](../dev/music.html) on a local server to audition the loops through native audio controls. The MP3s use the full output of `renderLoop` before the in-game gain of 0.19.

| Loop | City numbers |
| --- | --- |
| Green Light | 1, 4, 7, 10, 13 |
| Night Bus | 2, 5, 8, 11, 14 |
| Postcard Dash | 3, 6, 9, 12, 15 |

Each score lasts eight bars at 128 bpm (15 seconds). `renderLoop` mixes mono samples at 24 kHz and wraps note tails and echoes to the start of the buffer. Web Audio loops the cached buffer independently of frame timing.

`Music` shares the unlocked effects context and connects through its own gain node. Selecting a city resets the playhead. Play starts after the boarding pass and any handoff. Pausing, muting music or passing to another player preserves the position. Results and menus stop playback. Opening Settings during play freezes the crossing and keeps the music audible while the player adjusts it.

## Notes

- There is no ambient traffic sound yet.
- Nobody has listened to these sounds on real speakers during development (the work was done in a headless browser), so levels and character are untested by ear.
- Adding a sound: add a `case` in `play()` built from `tone` and `noise`, then call it from `main.js`.
