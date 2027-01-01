# How to build a theme

For whoever builds the next Icebreaker theme. With this file, the starter and the theme's own prototype you should not need to read another theme, or the prototype's `engine.js`. What a theme must look like is decided in [`../README.md`](../README.md) section 11; this file only says how to build it.

## 1. What to read
1. `../README.md` 11.2 (the theme's row), 11.3 (what holds in every theme), 11.5 (how it is built, and the words on the case) and 11.6.
2. This file, and the comment at the top of `board.js` (what a theme supplies, and `viewOf`: all it is told).
3. The starter, `../tests/theme-starter/`: `index.js`, `parts.js`, `wall.js`.
4. From the branch `prototype/icebreaker-look`, folder `games/neuromancer/prototype-look/`: `theme-<id>.js`, `theme-<id>.css`, and only the theme's own sections in `ROUND-2.md`, `ROUND-3.md` or `ROUND-4.md` (`grep -n '^## '` finds them; the lines "Learned" and the author's verdict matter most).

Look up a helper with `grep -n '^export' scenes/kit.js scenes/brush.js scenes/line.js`; read its body only if the name and comment are not enough. Open another theme only for one named thing: a line that is liquid (`biomech`), a turn drawn as a morph from baked shapes (`synapse`), something that sinks and fades, light that ripples over the background (`coolant`), neighbours that react to a turn (`plague`), a tile torn out of the wall, with several tiles in the air at once (`hollow`), a line of several strands whose colour changes along the way, and a tile that turns in layers (`network`), or a background whose light, colour and slow turning are separate pictures, and a model in 3D drawn once (`station`).

## 2. Start from the starter
It is a whole, playable theme in plain grey. From `games/neuromancer/`, for a theme with the id `attic` (put your own):
```sh
cp -r tests/theme-starter scenes/attic
sed -i 's#\.\./\.\./scenes/#../#; s/starter/attic/g; s/Starter/Attic/g; s/STARTER/WORDS ON THE CASE/' scenes/attic/*.js
```
Then wire it in, and look at it before changing any picture:

| Where | What |
|---|---|
| `tuning.js`, `LOOK.turn` | its `{up, turn, down}`, 0.625 s in all (11.3); then `turn: LOOK.turn.attic` in its `index.js` |
| its `shard.js` | its shard: one thing out of the theme's own world that the player would want to win, in its materials and with a light in it, readable at 56 px a tile and within .3 of the tile's middle. It turns with its tile, so it has no top or bottom. `shardPictures` (`shard.js`) makes its pictures, `board.js` draws them |
| its `parts.js`, the last of `PARTS` | `frostPictures` (`frost.js`): name the pictures its locked ICE is made of, and frost grows as that ICE over a tile, from the locked one beside it |
| its `index.js`, `ice` | the colour of its locked ICE, for the light at the edge of frost |
| its `index.js`, `shard` | the colour of the shard's light; not the live line's, and easy to see on the tiles |
| `scenes/themes.js` | the import and its place in `THEMES` |
| `game.json`, setting `theme` | `["attic", "Attic"]`, in the same place |
| `frame.css` | its section: copy the last theme's, change the `--f-*` colours first, then the shapes |
| `icons/attic.webp` | its icon for Settings, once its look is done: `node games/neuromancer/tests/theme-viewer/icons.mjs attic` from the repo's folder; again whenever the look changes (README 11.9) |
| `help/attic.webp` | its pictures for How to play, made the same way and as often: `node games/neuromancer/tests/theme-viewer/help.mjs attic` (README 12.7) |
| `tests/neuromancer.feature`, GM-164 | a row |
| `../../tools/bump.py` | once; it also writes `games/catalog.js` |
| `README.md` | the drawing row in the file table, section 5 (the frame), 7 (playtest log), 11 (status), 11.6, 11.7 (file table; own choices; compared; measured) |

Correct the copied head comments, so they describe the new theme. Replace the starter's parts one at a time.

## 3. From the prototype to here
The maths is the same, so shapes and materials (`(x, y, o) => …`) can be copied as they are. Around them:

| Prototype | Here |
|---|---|
| `hash`, `noise`, `sdBox`, `sdSeg`, `sdHex`, `wireD`, `rise`, `sstep`, `lerp`, `clamp`, `stencil` | the same names in `kit.js`; `fbm` is `cloud` there |
| `makeMap`, `shade`, `lamplight`, `paint`, `blurred` | the same, but generators: call them with `yield*` |
| `for q … shade(m, env, {q})` | `quarters(pics, name, m, env)`, drawn with `putTurned` |
| `this.pic.x` made in `*bake` | `pics.x` in one of the generators in `PARTS`; short ones, so the loading bar moves |
| `*fit(view)`, `this.fitted` | `sheets(spec)`; a sheet's key names everything it depends on |
| `put(g, picture, x, y, cs, {a, rot, scale, add})` | `layer.put('name', x, y, {a, rot, scale, add})`; `cell` for a size other than the grid's |
| `glow(g, x, y, r, c, a, ry)` | `layer.glow(x, y, r, c, a, ry)`, always added light |
| `sizedTo` | not needed: `packParts` makes each picture at its size on the screen, `sizes` names the exceptions |
| strokes along `liveRuns(v)` | `brush.strips(depth).draw(liveRuns(light, v, BEND), width, colour, alpha)` |
| a line's colour as a gradient over the grid | points `[x, y, u]` and a picture of the colours: `strips.draw(…, 'spectrum')` |
| a round picture turned, then squashed (`rotate` inside `scale(1, flat)`), and cut in halves | `brush.plates(depth).put(name, x, y, near, {spin, tilt, flat})` |
| `tinted(picture, colour)` | `layer.put(…, {col})` |
| `way`, a point on the line in even steps | `evenly` in `line.js` |
| the order of the calls | the layers' depths |
| `ctx.filter`, clips, gradients drawn each frame | no such thing: bake a picture and stretch, tint or fade it |
| `still(g, v)`, `live`, `ground`, `hud` | `rest(v)`, `live(v, dt)`, `ground(v)`, `hud(v)` |
| `landed`, `joined`, `cracked`, `burned`, `crept`, `broke` | `moment(e, v)`; `burned` is `struck`; `crept` comes when frost locks a tile and when it is shaken off |
| `v.s.grid.cells`, `v.s.clock`, `v.s.breakers`, `v.lit` | `v.cells`, `v.clock`, `v.breakers.held`, `v.light` |
| `v.sinceLost` | `v.sinceStrike`, `null` until black ICE strikes |
| `v.depth` for the background's colour | two pictures, this grid's step and the one before, mixed by `v.deepening` |
| the texts under the grid | only `v.arming`; the rest are HTML |

## 4. Faults made before
- **A speed that changes, multiplied by the time.** `now * (1 + 2 * surge)` jumps when `surge` does. Add it up: `flow += dt * (1 + 2 * surge)`. The prototypes do it wrong nearly everywhere: search the source for `now *` and `v.now`.
- **Reduced motion.** With `v.still` nothing may move by itself: not the liquid in the line, nor what is added up from `dt`. Two screenshots a moment apart must be the same.
- **The strike.** When `sinceStrike` is a number the light dies (`dying`), and what the line drives stops with it.
- **Light that turns with the part.** It must stay at the top left: `putTurned` for a tile, `flat: true` for a wheel.
- **`rest(v)` runs only when a part leaves or lands.** What breathes or glows belongs in `live`. A `busy` tile belongs in `live` too.
- **Every layer and strip needs `begin()` and `end()`** in the frame it is drawn in, or old pictures stay.
- **A T:** its two arms share the way in. Draw a moving thing there once, not twice.
- **Pictures kept across grids** (`pics.wall`) must have no `.c`, or `packParts` packs them with the tiles.
- **Resting lines and the live line:** unlit lines dim but readable, the live line the brightest thing on the screen; the low clock in a colour of its own.
- **Nothing that looks drawn:** no hard lines, soft gradients. And the turn, the coupling, the finished line and the cracked core get the finest detail.
- **Narrow phones:** a spaced-out title is cut off beside the score, and "Normal" or a theme's name spills over its button. Look at 390 px in play and in Settings.

## 5. Look at it
```sh
node games/neuromancer/tests/theme-viewer/shots.mjs attic /tmp/attic.png                          # every state, in one picture
node games/neuromancer/tests/theme-viewer/shots.mjs attic /tmp/attic.png round strike --scale=2   # some, as sharp as on a phone
node games/neuromancer/tests/theme-viewer/shots.mjs attic /tmp/attic.png deep --size=800x300      # a phone on its side
```
Run it from the repo's folder (it needs `npm ci` once). The states are in `../tests/theme-viewer/page.html`: the first grid, black ICE at rest and arming, grid 13, part of a line, a line filling, a line lit up to the core, the core cracking, tiles going up and round, a hold, a lock breaking, frost half grown and about to lock, the strike and after it, the low clock, and two with reduced motion. It ends with an error if a page has one, or if anything moves with reduced motion, and prints how long the pictures took to make.

Then the app itself: the start screen, play, pause, Settings and the grid card, at 390 px. Set the theme with `localStorage['nova-games-settings'] = '{"neuromancer":{"theme":"attic"}}'` and the beta switch with `localStorage['nova-games-beta'] = '1'`.

Compare with the prototype side by side, measure how long the pictures take (each theme opened on its own), and write what differs into 11.7.

## 6. Spend less on it
- **Two sessions.** Build, wire in and commit in the first; `/clear`, then compare, measure, review and ship in the second.
- **Small screenshots:** all states once at `--scale=1`; after that only the states you changed.
- When two themes need the same thing, move it to the kit or the brush, and add it here if section 3 or 4 should know.
