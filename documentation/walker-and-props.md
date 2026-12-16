# The walker and interactive props (`js/gfx/walker.js`, `js/gfx/props.js`)

## The walker

A cheerful tourist: straw sun hat with a red band, red jacket, blue backpack, camera round the neck. About 0.77 units tall, built from nine rigid parts (legs, torso, arms, head, hat, camera) posed in code every frame, about ten draw calls.

```js
createWalker() // returns { object, update(s) }
```

`update(s)` receives everything it needs each frame and positions the figure itself:

| Field | Meaning |
| --- | --- |
| `t`, `dt` | Clock and frame time in seconds |
| `x`, `z` | Centre of the walker in cells; `y` is the ground height under them |
| `k`, `hopping` | Progress `0..1` through the current hop (0.11 s), and whether one is in progress |
| `face` | `'up'` (away from the camera, `-z`), `'down'`, `'left'`, `'right'` |
| `state`, `stateT` | `'idle'`, `'hop'`, `'photo'` (1.0 s) or `'dead'` (1.15 s); `stateT` counts down |
| `cause`, `knock` | For `dead`: `'hit'` or `'time'`, and the x direction (-1, 0, 1) of the vehicle |
| `deadX`, `deadY`, `deadZ` | Where it happened |

Animations: idle (breathing, the odd look around), hop (squash, stretch, limb swing, smooth turn), photo (flash, then a cheer), hit (tumbles away in the knock direction, hat flies off), time (shrugs and sits down). A contact shadow and a faint light ring under the feet keep the figure readable on any surface.

The pavement is 0.12 higher than the road; the stage interpolates `y` across a hop, so the walker steps up and down kerbs.

## Props

```js
createSpot(city)        // { object, update(t, taken) }
createItem(kind, city)  // { object, update(t) }      kind: 'souvenir' | 'heart'
createWarning()         // { object, update(t, strength) }   strength 0..1
```

- **Photo spot**: a pulsing pad with a floating camera in viewfinder brackets. Once taken it becomes a small easel with a snapshot and a green tick. Origin is the cell centre on the ground.
- **Souvenir**: a spinning gold coin showing the city's emoji (`city.souvenir`), drawn on a canvas texture; a star is drawn underneath in case the device has no emoji font.
- **Heart**: a glossy red heart, pulsing.
- **Warning**: a striped post with a warning triangle and an amber beacon beside an express lane. Hidden at strength 0, faster and brighter towards 1.

Textures are cached per colour and emoji, so creating an item mid-game is cheap.

## Working on them

`dev/walker-test.html` lays out several walkers frozen at different moments of one animation:

```bash
node dev/shot.mjs "dev/walker-test.html?wait=dev/view.html&anim=hop&n=6" /tmp/hop.png 1280 800
node dev/shot.mjs "dev/walker-test.html?wait=dev/view.html&anim=hit&props=1" /tmp/hit.png 1280 800
```

`anim` is `idle`, `hop`, `photo`, `hit`, `time` or `faces`; `props=1` adds a row of every prop; `warn=0..1` forces the warning strength. In the normal viewer: `dev/view.html?city=paris&player=1&col=6&row=5&state=hop&face=left&items=1&spots=1`.

Check both a day city and a dusk city (Tbilisi or Lima), on asphalt and on pavement, at game-camera size: the walker is only about 45 px tall on screen.

## Known rough edges

See [COLLABORATION.md](COLLABORATION.md).
