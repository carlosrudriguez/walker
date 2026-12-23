# Controls (input handling in `js/main.js`)

Movement and confirmation use `move(dir)` (which forwards to `game.input(dir)` while playing) or `confirm()` (the current screen's primary action).

At each arrival, tap or click anywhere or press a key such as Enter to dismiss the boarding pass. The game consumes that input, so the walker stays still and shortcuts need a fresh press. A modifier key on its own (Shift, Ctrl, Alt, Cmd), a combination with Ctrl, Alt or Cmd, or a function key (F5 to reload, F11, F12) does not dismiss the pass and keeps its usual browser action.

In [pass-and-play](pass-and-play.md), use Tab between option groups and the arrow keys within each group. Escape returns from setup. Ready starts each turn with a fresh key press or drag required for movement.

## Home Screen taps on iPhone

Installed apps use the same pointer events for controls and movement. A single touch on a control activates it on pointer release. A subsequent browser click is discarded to avoid a second activation. If the touch lands on the surface behind a control, the game checks visible control bounds relative to the app origin. An open dialog limits this search to its own controls. A resize, cancellation, second finger or movement over 10 pixels discards the pending tap.

## Language selection

Tap or click the [language button](localisation.md) beside How to play, then choose a language. On a keyboard, Tab to the button and press Enter or Space to open the list. Move with Up and Down, jump to the first or last option with Home or End, or type an initial. Pressing E repeatedly cycles between English and Español.

Enter or Space confirms a choice. Escape returns to the button. Tab, tapping outside or leaving the window closes the list without changing language. Game shortcuts are suspended while the picker has focus.

## Keyboard

| Key | Action |
| --- | --- |
| Arrow keys, W A S D | Move one cell |
| Hold a direction | Repeats after 0.2 s, then every 0.11 s (one hop) |
| Enter, Space | Press the screen's primary button |
| P, Esc | Pause and resume (on the title screen, Esc closes how-to) |
| C | Collect a gold star while a [City Star](city-stars.md) is visible |
| M | Mute both channels or restore the previous mix during the session |

Browser key repeat is ignored (`e.repeat`); the game does its own repeat in `step()` using `held` and `holdT`, so the pace matches the hop time on every system. Keys combined with Ctrl, Alt or Cmd are left to the browser. Losing window focus clears any held direction.

## Touch

Drag anywhere on the scene with one finger or a pen. A movement of 16 CSS pixels along the dominant axis starts a hop. Keep dragging to take more steps, turn or reverse. During a hop the origin follows the pointer, so stopping or lifting leaves no queued step. Taps and small tremors leave the walker still. Tap or click a City Star or the star above them to collect it. Moving 10 CSS pixels cancels the tap, even if the pointer returns.

Only the primary pointer controls the walker. Release, cancellation, lost capture, a change of mode or field, a hit or a photo ends the gesture. Start a fresh drag after resuming.

Use the mouse for buttons and City Stars. Movement on a desktop uses the keyboard.

## Automatic pause

A brief loss of window focus leaves play running during a drag or on a device whose primary pointer is coarse, such as a phone. On a desktop with a mouse, losing focus outside a drag pauses play.

Hiding the page pauses play on every device. Switching back leaves the game paused. Choose **Resume** and start a fresh drag or key press to move.

## Settings

The cog opens a modal dialog. Tab moves between controls, Space toggles a switch, arrow keys select a solo character and Escape closes the dialog. The game ignores shortcuts while the dialog is open. Changes apply immediately.

## Sound unlock

Browsers require a user gesture to start audio. Supported game keys, pointer presses on the field, boarding-pass dismissal and any click on the page call `sfx.unlock()` to create or resume the audio context. See [audio.md](audio.md).

## Adding a control

Handle the boarding pass with `dismissIntro()` before processing movement or shortcuts. Route other input through `move()` or `confirm()` so modes are respected. If you add a gamepad, poll it in `step()` next to the key-repeat code.
