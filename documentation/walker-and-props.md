# The walker and interactive props (`js/gfx/walker.js`, `js/gfx/props.js`)

## The walker

A cheerful tourist: straw sun hat with a red band and a dark under-brim, red jacket, blue backpack with a water bottle and a map, camera round the neck. About 0.77 units tall, built from rigid parts posed in code every frame: about 10 draw calls (12 at most) and 6,000 triangles. He has a face, drawn as six swappable expressions: cheerful, blinking, wide-eyed mid-hop, delighted, dizzy spirals when hit, and sad.

```js
createWalker(character?, seat?) // returns { object, update(s) }
```

Both arguments are optional; without them you get the tourist described above. In pass-and-play the stage passes each player's `character` (`'Man'`, `'Woman'` or `'Non-binary'`: a different hair style and hat colours and shape) and `seat` (`0` or `1`: the colour of the hat band, matching that player's pins and stop markers).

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

Animations: idle (breathing, blinking, the odd look around), hop (squash, stretch, limb swing, smooth turn), photo (a selfie facing the player: camera held out at arm's length, flash, a little jump), hit (tumbles away in the knock direction, hat flies off, ends in a puff of dust and stars), time (shrugs and sits down). A contact shadow and a double light ring under the feet keep the figure readable on any surface; the ring follows the ground height at kerbs and tilts on ramps.

The pavement is 0.12 higher than the road; the stage interpolates `y` across a hop, so the walker steps up and down kerbs.

## Props

```js
createSpot(city)        // { object, update(t, taken) }
createItem(kind, city)  // { object, update(t, dt, push) }  kind: 'souvenir' | 'heart'; push: { x, z } or null
createWarning()         // { object, update(t, strength) }   strength 0..1
```

- **Photo spot**: a pulsing pad with a small tripod camera in the city's accent colour. Once taken it becomes a little easel holding a Polaroid-style snapshot with a green tick. Origin is the cell centre on the ground; the stage sets it at the height of that cell (Rome's spots stand on piazza paving in the middle of the field).
- **Gold coin** (internal kind `souvenir`): a spinning gold coin with a milled rim, a raised star on the canvas texture and a shine that sweeps across it.
- **Heart**: a glossy red heart, pulsing.
- **Knocked over by traffic** (coins and hearts): `push` is the direction of travel of a vehicle touching the pick-up, or null. The stage works it out each frame (`stage.pushAt()`, from each vehicle model's body bounds, measured once in its own frame without its ground decals; a vehicle on a raised deck passes over). The pick-up turns to face the push and tips flat onto the road in 0.2 s, sliding 0.14 along it, with its spin and sparkle stopped. It stays down while anything covers it; 0.12 s after the last vehicle clears it hops up, turns back to face the player during the hop, and wobbles upright, 0.9 s in all. A second knock mid-wobble falls from the pose it shows (lean, turn and hop), turning the shorter way round. The knock-down runs on `dt`, so it holds while the game is paused; the idle bob, spin and sparkle keep running as before. The glow on the road never moves. No sound. Purely visual: collection and traffic are unchanged.
- **Warning**: a striped post with a warning triangle and an amber beacon beside an express lane. Hidden at strength 0, faster and brighter towards 1.

Textures, geometry and materials are cached per colour, so creating an item mid-game is cheap; the glow quad under coins and hearts is one shared geometry. When an item is collected or replaced, the stage frees whatever of it nothing else still uses.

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
