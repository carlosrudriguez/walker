# Controls (input handling in `js/main.js`)

Movement and confirmation use `move(dir)` (which forwards to `game.input(dir)` while playing) or `confirm()` (the current screen's primary action).

In [pass-and-play](pass-and-play.md), use Tab between option groups and the arrow keys within each group. Escape returns from setup. Ready starts each turn with a fresh key press or drag required for movement.

## Language selection

Tab to the [language selector](localisation.md) beside How to play. The browser handles keys while the selector has focus, so arrows and Enter can change language without starting a city.

## Keyboard

| Key | Action |
| --- | --- |
| Arrow keys, W A S D | Move one cell |
| Hold a direction | Repeats after 0.2 s, then every 0.11 s (one hop) |
| Enter, Space | Confirm: skip the arrival card, or press the screen's primary button |
| P, Esc | Pause and resume (on the title screen, Esc closes how-to) |
| C | Collect a gold star while a [City Star](city-stars.md) is visible |
| M | Sound on and off |

Browser key repeat is ignored (`e.repeat`); the game does its own repeat in `step()` using `held` and `holdT`, so the pace matches the hop time on every system. Keys combined with Ctrl, Alt or Cmd are left to the browser. Losing window focus clears any held direction.

## Touch

Drag anywhere on the scene with one finger or a pen. A movement of 16 CSS pixels along the dominant axis starts a hop. Keep dragging to take more steps, turn or reverse. During a hop the origin follows the pointer, so stopping or lifting leaves no queued step. Taps and small tremors leave the walker still. Tap or click a City Star or the star above them to collect it. Moving 10 CSS pixels cancels the tap, even if the pointer returns.

Only the primary pointer controls the walker. Release, cancellation, lost capture, a change of mode or field, a hit or a photo ends the gesture. Start a fresh drag after resuming.

Mouse clicks on the scene do nothing; the mouse is for buttons.

## Automatic pause

A brief loss of window focus leaves play running during a drag or on a device whose primary pointer is coarse, such as a phone. On a desktop with a mouse, losing focus outside a drag pauses play.

Hiding the page pauses play on every device. Switching back leaves the game paused. Choose **Resume** and start a fresh drag or key press to move.

## Sound unlock

Browsers only allow audio after a gesture, so every key press, touch and button click calls `sfx.unlock()` first. See [audio.md](audio.md).

## Adding a control

Route it through `move()` or `confirm()` rather than calling the game directly, so modes are respected (for example, a move during the arrival card skips the card instead of moving). If you add a gamepad, poll it in `step()` next to the key-repeat code.
