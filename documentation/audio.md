# Sound (`js/audio.js`)

All sound is synthesised with the Web Audio API. There are no audio files.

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

## Notes

- There is no music and no ambient traffic sound yet.
- Nobody has listened to these sounds on real speakers during development (the work was done in a headless browser), so levels and character are untested by ear.
- Adding a sound: add a `case` in `play()` built from `tone` and `noise`, then call it from `main.js`.
