# Spice Run: decision history

The record of how Spice Run's move to Phaser was decided and built: the decisions from the wayfinder map, with links to the tickets that hold the reasons, the build plan and the build notes. Moved here from `README.md` on 2026-12-23, when the Phaser build landed, so the README can describe the game as it is now. The section numbers are the README's, so `README 12.x` in code comments and this record agree; where they differ, the README describes the game as it is.

## 12. Architecture: the move to Phaser (decided 2026-12-22, built 2026-12-23)
Spice Run moves from KAPLAY to Phaser 4, in the three layers of *The Weight of the Living* ([`../doomsday-book/README.md`](../doomsday-book/README.md) section 6, [ADR 0001](../../docs/adr/0001-phaser-and-three-layers.md)). Decided with the author in the wayfinder map [Spice Run on Phaser](https://github.com/factor5/nova-archive/issues/207); each point below links the ticket that holds the reasons. Long Tour's port ([`../forever-war/README.md`](../forever-war/README.md) section 10, map [Long Tour on Phaser](https://github.com/factor5/nova-archive/issues/129)) is the default throughout; this section spells out the whole shape and where Spice Run differs. Sections 1 to 11 describe the released KAPLAY game until the build lands (12.10). Terms as in [`GLOSSARY.md`](GLOSSARY.md): the **vision card** is the break between levels, a **vision** is the level 9 slow motion that shows where the worms are heading.

### 12.1 Why and how far
- **Why** (author): the same three reasons as Long Tour: testability (rules in a pure simulation with Node tests), the look (Phaser's richer drawing), and one engine (step two of moving every game off KAPLAY).
- **The full three-layer split:** `sim/`, `scenes/`, `game.js` glue, with Node tests for the simulation.
- **Port only:** gameplay, tuning, text, sounds, settings and the look stay as in sections 2 to 11; renderer smoothing differences are fine. New ideas go to [`POSTPONED.md`](POSTPONED.md).
- **Spice Run only.** Icebreaker stays on KAPLAY, and so does the engine's KAPLAY path.
- **Out of scope:** one joystick shared with Long Tour in the engine, dropped by the author: "This would tie games and i wont be able to tweak a single game without affecting the others." Spice Run gets its own `input.js` in Long Tour's shape (`POSTPONED.md`, Dropped).

### 12.2 Layers and files
- **`sim/`:** pure and seeded, with no Phaser, page or engine, and no wall-clock or timer calls (DI-19). `newRun(seed, {w, h}, {difficulty, level, tuning}) → state`, `step(state, action) → {state, events}`, `canDo(state, action)`, and read-only queries (12.4). Rule numbers, with the difficulty table `D`, are in `sim/tuning.js`.
- **`scenes/`:** Phaser presentation. Scenes draw the state and play events, and never work out rules. Every player-facing word is in `scenes/text.js`.
- **`game.js`** (glue): the only file that knows all layers. It runs the tick accumulator, checks keys and buttons with `canDo` and sends actions to `step`, hands each frame's events to the scenes and `sounds.js`, and reports score and game over to the engine. It knows nothing of visions.
- **`input.js`** (package root): the joystick, the held keys and the button hit test (12.5).
- **A storm look helper** (package root, outside `sim/`): the stripes and the gale worked out from the storm's wave phase, read by both the storm scene and `sounds.js` ([actions, state and events](https://github.com/factor5/nova-archive/issues/210) 2).
- **`sounds.js`** stays, reading the state and the frame's events (12.4).
- **`tuning.js`** (package root) keeps only look, input and sound values: the look-only numbers (night fade, the worm's night faintness, trail length, spray time, patch fade, the vision dots …), `JOY`, `btnR`, `joyDead`, `joyCurve` and `S`.

### 12.3 Time: fixed ticks and the vision's slow motion ([visions](https://github.com/factor5/nova-archive/issues/211), research [what the simulation must carry](https://github.com/factor5/nova-archive/issues/208))
- **As Long Tour:** the simulation moves only in fixed ticks of 1/60 s and never gets a `dt`; `game.js` adds the engine's `dt` to an accumulator and runs as many ticks as fit; pause and the test hook's `speed` change only how much `dt` reaches the accumulator, never the simulation. "Same run" means the same JavaScript engine.
- **The vision's slow-down is a rule in the simulation**, not the glue's clock. Every tick is 1/60 s of real time: the vision's own clock and the vision card's timer move a full tick; everything else (you, the worms, the storm and its cycle, spice, timers, the run's time) moves `scale/60`. The queries `timeScale(s)` and `visionDepth(s)` drive the haze, the drone and the sound dip. Chosen over slowing the glue's clock, which would step motion at 30 Hz at half speed: slow motion is a level rule and keeps today's smooth movement.
- **The worms' routes** come from the simulation's own worm step run on copies of the worms and of the worms' random stream, as today: no noise, the device and puddle as they are, no player, storm or spice; the ridden worm gets no route. The prediction takes the same scaled step sizes the real ticks will take, so with nothing new happening a route is exactly where the worms go.
- **Routes live in the state** as `vision.paths`, worked out in the tick that starts the vision (a vision during a vision replaces them), alongside `visionStarted`; cleared when the vision card starts or the run ends.
- Build note (PR 2): `vision.paths` holds, per worm, its head and then one point `{x, y, under}` per predicted tick (the scenes space the dots by `visionDot`); the ridden worm's entry is `null`. The prediction also follows the level's rising difficulty (`diff`), as the real ticks do. With nothing new happening (a calm storm, you silent) the worms land on their routes exactly, checked in `tests/sim/visions.test.js`.
- **Today's limits stay:** a route goes wrong when you make new noise, the device stops beating, you mount or dismount (both draw from the worms' stream), or the second worm surfaces (it has no route). Fixing any of them is a new idea for `POSTPONED.md`.

### 12.4 State, actions and events ([ticket](https://github.com/factor5/nova-archive/issues/210), research [what the simulation must carry](https://github.com/factor5/nova-archive/issues/208))
- **Actions:**
  - `{type: 'tick', move: {x, y, amount}}`: walking, noise, the worms, the storm, spice and every timer run inside it.
  - `pour`, `plant`, `mount`, `dismount`, `goOn`: as Long Tour's `pick`. `canDo(state, action)` says whether one can happen now, the glue sends it only then, and `step` throws otherwise. R sends `dismount` while riding, `mount` otherwise.
  - `{type: 'resize', w, h}`: **exactly as today**: positions scale across and down separately; rock sizes are not scaled, nothing is placed again, and the storm scales only when above 0. Scaling the rocks is postponed (`POSTPONED.md`).
- **Starting a run:** `newRun` applies the difficulty table `D`, starts at `level` (the playtest setting "Start at level"), lays the `tuning` overrides on top (an unknown key throws), and keeps the merged rule numbers in the state as `tuning`.
- **State** is plain data, copied on every tick (`step` never changes its input). It holds:
  - `w, h` (shorter side 360) and the merged `tuning`.
  - `mode`: `play` or `card`. In `card`, ticks run so the card's timer counts, and nothing else moves; `goOn` is allowed only once the card has shown for `cardSkipAfter`; the card ends by itself after its time. The engine's pause stops the ticks, so there is no `playing` flag.
  - the run's rule state: player, noise, worms, rocks, storm, spice and patch, flask and puddle, device, ride, vision, near misses, level and the card's timer.
  - **worms by index:** `worms[0]` is the first, `worms[1]` the second once it surfaces; a ride points at its worm with `ride.worm`.
  - two random streams: the rules' stream and the worms' own stream, each with its position as a separate number, so a copy follows the same turns the worms really take.
  - after death, `end: {by}`; every action then throws and `canDo` is false.
- **No look state and no look randomness in the simulation.** The dune lines, rock outlines and cracks, and the game-over shake use the scenes' own seeded randomness, so a seed lays out rocks, spice and worms differently from the KAPLAY build, with the rules unchanged. The scenes build the worm's trail from its positions each frame and start the near-miss sprays from `nearMiss`. `P.vx` and `P.vy` (unused) are dropped.
- **Queries:** derived values are read-only functions exported by `sim/` (`canRide`, `onRock`, `wavePhase`, `hearAt`, `target`, `night`, `faster`, `sharper`, `timeScale`, `visionDepth` …), used by the scenes, the glue and the tests, never stored in the state, so the Ride button can never show when the rules say no.
- **Drawn rule numbers come from the state's `tuning`** (the worm's size, the puddle and device radii, the silent ring `quietBelow`, the sink and warning-ring times …), so a difficulty or test override is drawn exactly as the rules use it: on Easy the silent ring is drawn at Easy's wider range.
- **Events** are one-off moments, past tense, carrying a worm index and positions, never words or distances: `spicePicked`, `patchPicked`, `patchAppeared`; `wormHunts` (heard you by your noise), `wormDived`, `wormRising`, `wormSurfaced` (the second worm too), `wormStuck`, `nearMiss`; `flaskTaken`, `poured`, `deviceTaken`, `planted`, `deviceBeat`, `deviceSwallowed`, `deviceEnded`; `stormGathers`, `stormSurges`, `visionStarted`; `mounted`, `rideWarned`, `dismounted` (by button or by time); `levelCleared`, `levelStarted`, `died {by}`. Build note (PR 1, keeping today's sounds): `deviceEnded` names how in `by` (`swallowed`, after `deviceSwallowed`; `time`; `storm`), so the sounds can keep today's silence after a swallow.
- Build note (PR 2): the card is `card: {t, last}` (seconds shown, seconds it lasts: `cardSeconds`, plus `cardPerNews` when the next level brings something new, `bringsNews(n)` for levels 2 to 10); `levelCleared {level}`, then `levelStarted {level, by}` with `by` `tap` (a `goOn`) or `time`. `dismounted` names `by` `button` or `time`. Beside `canRide(s)`, `rideable(s)` gives the index of the worm `mount` climbs onto (-1 if none). As in the KAPLAY game, the second worm takes its first step in the tick it surfaces: `wormSurfaced` carries where it came up (the worm keeps it as `sx`, `sy`), not where it is after that step.
- **How the glue uses events:** it collects them from every tick of a frame, in order, and hands that one list on. `spicePicked` and `patchPicked` become `onScore`; `died` becomes `onGameOver`, with the words from `scenes/text.js`.
- **Sounds:** `sounds.js` reads the worm rumbles, footsteps, storm buzz and vision drone from the state each frame, plus the frame's events, and works out distance and left/right from the player in the state. The gale comes from the storm look helper, and the input amount (`share`) from the glue's move.

### 12.5 Input ([buttons and card](https://github.com/factor5/nova-archive/issues/212))
- **The game's own listeners, as Long Tour:** the canvas's pointer events in CSS pixels and `window` key listeners; Phaser input is not used. `input.js` returns the shaped move (a unit direction `x, y` and `amount` 0 to 1, with the dead zone, curve and keyboard diagonals), as Long Tour's, and `destroy()` removes every listener.
- **Two fingers, as today (unlike Long Tour):** `input.js` hit-tests the buttons in its `pointerdown`; a touch on a button never starts the joystick; a tap on the vision card lands on the card, never on the canvas; a joystick finger held through the card stays held and steers again once the card goes. The joystick does **not** let go at the card.
- Build note (PR 1, as today): keys walk at `WALK` in `input.js` (0.34 of full speed, inside the silent ring) and run with Shift, as today.
- The joystick size (Settings) stays an input value; the silent ring and the hunting mark settings are drawing options for the scenes.

### 12.6 Drawing, HTML layer and look ([buttons and card](https://github.com/factor5/nova-archive/issues/212), research [drawing](https://github.com/factor5/nova-archive/issues/209))
- **The world** is drawn with Phaser `Graphics` on the engine's `fit()` camera; every part has a direct equivalent ([drawing](https://github.com/factor5/nova-archive/issues/209)): lines per segment (`lineBetween`) or a bevel join, `fillCircle`/`strokeCircle` for the worm, its trail and rings, `fillPoints`/`strokePoints` for rocks and the storm front, `Graphics.arc` for the device's shrinking arc, rows of small circles for the hunting mark's line and the vision routes.
- **Night** is a dark rectangle drawn first, or the camera background, not a camera filter (which would darken the rings and the HUD too). The worm's rim gets its night alpha by hand.
- **The vision haze** is 32 `fillRect` calls on the HUD camera, matching today's 8 steps; Phaser's round `Vignette` filter would change the look.
- **The game-over shake** is the game's own, from the scenes' seeded randomness.
- **HUD, joystick and the Pour, Plant, Ride and Dismount buttons:** Phaser, on a camera in CSS pixels (zoom = pixel ratio), text at the pixel ratio's resolution, `monospace`. The buttons use the same flask, device and worm-head drawings as the world, so each item's look lives in one place; they show and dim (on rock) as today and stay right-aligned at the bottom. Real HTML buttons were turned down: the icons would have had to be redrawn as SVG.
- **The vision card:** HTML in the engine's `layer`, like Long Tour's jump card: a dark backdrop, "LEVEL n CLEARED", the spice, the vision line and what comes next, words from `scenes/text.js`, styles in `frame.css` (scoped `.game-dune`). The shrinking bar is a CSS width set each tick; "Tap to continue" shows after `cardSkipAfter`. A `pointerdown` anywhere on the card goes on; keys keep a `window` listener with today's exceptions (the engine's keys, held keys repeating). Chosen for the phone's own text wrapping and sharp text.
- **Same look as today**, within renderer smoothing differences: stroke joins, rounder circles, and in-canvas text that may wrap a word differently.

### 12.7 Tests ([Node](https://github.com/factor5/nova-archive/issues/214), [browser](https://github.com/factor5/nova-archive/issues/213))
- **Node tests in `tests/sim/*.test.js`** (`node --test`, no new dependencies), as Long Tour, logic only and never tuning values (`../README.md` 9.1):
  - one file per rule area: start, noise, worms, rocks, diving, storm, spice and patches, water, device, two worms, visions, riding, levels and card, near misses, end and world; plus a `helpers.js` (`play`, `ticks`, `until`, `change`, `SEEDS`). Every state is built by the real simulation and then given a named `change`; numbers come from `sim/tuning.js`. What each file checks is listed in the [ticket](https://github.com/factor5/nova-archive/issues/214), point 2.
  - **no statistical tests** (dive timing, when patches appear, how surfacing spots spread); placement rules ("never on rock", "far from you") are "never" rules checked on every seed.
  - **Scripted player: a seeded spice seeker** with its own random stream outside the simulation: it heads for the nearest spice at a random speed with random detours, takes any action `canDo` allows with some chance, and taps `goOn` on the card. 20 seeds, two per starting level 1 to 10 (through `newRun`'s `level`), capped by ticks; a run need not end.
  - Build note (PR 2): heading straight for spice at a random speed, the seeker was taken by the worm within seconds on every seed, so its speeds lean inside the silent ring (now and then running or standing still), a hunting worm sends it to the nearest rock, and a surfaced worm close by makes it step away. It reaches the second worm, visions and rides (the test checks this), but no run reaches a level's target (quiet, it loses to the storm), so the card's rules are checked in `tests/sim/levels.test.js` instead. The whole Node suite takes about 4 s, so every invariant runs on every tick.
  - **Invariants, every tick:** JSON round-trip, `step` never changes its input, same seed and actions give the same run; `mode` is `play` or `card`; level, score and run time never go down; the player in bounds; at most 2 worms, the second only from level 7; no flask before level 6, device before 7, patch before 8, vision before 9, ride before 10; nothing moves in `card`; the storm never past its start; while riding you are on the ridden worm; `vision.paths` only during a vision; for every action `canDo` agrees with `step`. If the suite takes over about 10 s in CI, the round-trip and no-change checks run every 10th tick, and this section says so.
  - every word exists: `scenes/text.js` has the news for each level 2 to 10, the game-over words for each `died.by`, and every other line an event calls for.
  - `input.js` and the storm look helper get Node tests (gale 0 when steady and in a lull, rising during the warning, full in a surge).
- **Browser scenarios:** all 53 keep their ids and Gherkin text; only `tests/steps.js` changes. None moves down to Node, and there are no new ones (the HTML card is covered by GM-49 and GM-57).
  - **`test.tuning` is for rules only:** the glue passes it to `newRun`; a key not in `sim/tuning.js` throws. GM-71 stops setting `patchFade`, its only look key: the patch goes at `patchLast` whatever the fade.
  - **`__gameState()`** is the simulation state, plus the results of the queries the steps read under the queries' names, plus `buttons` (each `id`, `x`, `y`, `r`) and `view` in CSS pixels. No second test view: the steps move to the simulation's names (`mode`/`end` for `alive`, `worms[0]` for `worm`, a worm's own fields for `heard`/`under`/`stuck`).
  - `cardNext` leaves the state: GM-57, GM-58, GM-60 and GM-66 read the HTML card's text on the page.
  - **Speed stays 3** (3 ticks per drawn frame, about today's game time per frame), every step drives the page, `test.level` becomes `newRun`'s `level`, and `CLOCKED` stays `__gameState().t > 0`. Buttons are still pressed by position on the canvas; only the canvas locator changes if Phaser's differs.
  - **GM-76 checks the routes to rounding** (0.5 units instead of 15), since they are exact when nothing new happens.
  - A Node-built start state (`tests/start-state.mjs`) only if the build measures a scenario over the 60 s budget in CI.

### 12.8 Checks and docs
- The checks already handle a game with `sim/` (DI-17, DI-19 with its wall-clock and timer ban, the Node test run in `tools/check.sh`, CI, `tools/affected.py`, `bump.py`), as Long Tour's port showed.
- **Docs that list Spice Run under KAPLAY** change with the build: `../README.md` (the Phaser games), ADR 0001 (an update line), and `../../tests/README.md` (`CLOCKED`).
- **For the build to check:** CI time of the 53 scenarios on Phaser (a WebGL frame costs far more than a KAPLAY frame in the test browser); 12.7 says what to do if one passes 60 s.

### 12.9 Build plan and release ([ticket](https://github.com/factor5/nova-archive/issues/215))
Three pull requests, each on its own branch with its own version bump, each started with `/implement`. The split follows the Node test files (12.7).
1. **Core simulation** (built): `sim/` for start, noise, worms, rocks, diving, storm, spice and patches, water, device, near misses, end and world, with `sim/tuning.js`, `input.js` and their Node tests (`tests/sim/`); DI-19 already covered every game's `sim/`.
2. **The rest of the rules** (built): two worms, visions, riding, levels and card, with their Node tests and the spice seeker over 20 seeds.
3. **The Phaser build** (built): `scenes/`, the `game.js` glue, the storm look helper, `"renderer": "phaser"` in `game.json`, the HTML vision card and the moved scenario steps. It removes the KAPLAY code from the package.

**In between,** the KAPLAY game stays untouched: the simulation files are served but unused until the third PR, and the rule values sit in both tuning files (section 6). **Release** as Long Tour: the Phaser build merges as the released game, with no side-by-side switch, no `beta` and no checklist first. The author plays it after the merge, and anything wrong comes back as playtest notes (`/playtest-notes`).

Turned down: one simulation PR, a simulation PR per level group, re-wiring KAPLAY onto the simulation, `beta` during the port, and a baseline play of the KAPLAY build before the switch.

### 12.10 Changes to sections 1 to 11 when the build lands
- **1:** the files table gains `sim/`, `scenes/`, `input.js`, the storm look helper and the two tuning files; "Logic and drawing" is no longer one `game.js`.
- **3:** the vision card is HTML, not drawn in the canvas.
- **6:** the rule values and `D` are in `sim/tuning.js`; look, input and sound values stay in `tuning.js`.
- **8:** the test notes (the steps' state names, GM-71, GM-76, the Node tests) change.
- **12:** becomes the current-state architecture, as Long Tour's section 10.

### 12.11 Build notes (PR 3, the Phaser build)
- **Files:** `scenes/world.js` (the world scene, `dune-world`), `scenes/hud.js` (`dune-hud`), `scenes/card.js` (the HTML vision card), `scenes/look.js` (colours and the flask, device and worm-head drawings the world and the buttons share), `scenes/text.js`; `storm.js` is the storm look helper; `game.js` is the glue. The KAPLAY code is gone from the package.
- **The storm look** (`storm.js`) follows the run's time tick by tick: the gale settles towards 0 (steady or lull), rises through the warning and is full in a surge, and resets with a new level. The world scene draws the front from it, and `sounds.js` takes the gale from the glue.
- **The buttons** are laid out by `buttonsFor` in `game.js` (Pour, Plant, Ride from the right; Dismount alone while riding), read by the HUD to draw them, by `input.js` to hit-test them, and by the tests as `buttons`.
- **`__gameState()`** adds `options` (the silent ring, the hunting mark and the joystick radius) for GM-47 and GM-52, since those are drawing options, not rules.
- **The game-over shake and the near-miss sprays** start in the world scene from the frame's events (`died`, `nearMiss`), which the glue hands on with the list it gives `sounds.js`; the world takes them before each render, so the shake also runs once the engine has paused the scene at game over. None with reduced motion, as the KAPLAY game.
- **One shared step changed** besides `tests/steps.js`: "the game runs on" in `tests/steps/games.js` reads `alive` where a game keeps it and `!end` otherwise.
- **The look numbers** the scenes and `storm.js` use (the trail step, the shake, the gale's settling, the stripes, the button gap) are in `tuning.js` beside the others.
- **The card's layout** follows the KAPLAY card's (the bar 80 px narrower than the screen, at most 160 px; the title about a fifth of the way down) in CSS, so it may sit a few pixels differently.
- **CI time (12.8):** on this build's test browser the 46 automatic scenarios of the project ran in about 2.5 minutes; none came near the 60 s budget, so no Node-built start state was needed.

