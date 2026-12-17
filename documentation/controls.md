# Controls (input handling in `js/main.js`)

All input ends in one of two calls: `move(dir)` (which forwards to `game.input(dir)` while playing) or `confirm()` (the current screen's primary action).

## Keyboard

| Key | Action |
| --- | --- |
| Arrow keys, W A S D | Move one cell |
| Hold a direction | Repeats after 0.2 s, then every 0.11 s (one hop) |
| Enter, Space | Confirm: skip the arrival card, or press the screen's primary button |
| P, Esc | Pause and resume (on the title screen, Esc closes how-to) |
| M | Sound on and off |

Browser key repeat is ignored (`e.repeat`); the game does its own repeat in `step()` using `held` and `holdT`, so the pace matches the hop time on every system. Keys combined with Ctrl, Alt or Cmd are left to the browser. Losing window focus pauses the game.

## Touch

- **Swipe** on the scene (`#game`): every 22 px of travel in one direction is one move, so a long drag makes several moves without lifting.
- **Tap** (under 350 ms, no swipe): step forward.
- **Pad** (`#dpad`, buttons `.pad[data-dir]`): press to move, hold to repeat. The empty corners of the pad let touches through to the scene.

The first touch adds `body.touch`, which shows the pad. It floats over the bottom-right corner of the playing field (the field runs to the bottom of the screen; the walker starts in the middle, clear of it). Devices that report a coarse pointer get `body.touch` at start-up.

Mouse clicks on the scene do nothing; the mouse is for buttons.

## Sound unlock

Browsers only allow audio after a gesture, so every key press, touch and button click calls `sfx.unlock()` first. See [audio.md](audio.md).

## Adding a control

Route it through `move()` or `confirm()` rather than calling the game directly, so modes are respected (for example, a move during the arrival card skips the card instead of moving). If you add a gamepad, poll it in `step()` next to the key-repeat code.
