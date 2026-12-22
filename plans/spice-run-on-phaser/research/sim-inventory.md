# What Spice Run's simulation must carry: findings

Date: 2026-12-22. Ticket: [#208](https://github.com/factor5/nova-archive/issues/208), part of the map [#207 Spice Run on Phaser](https://github.com/factor5/nova-archive/issues/207). Sources: the repo only, at `main` `e70e03a`. Line numbers are for that commit. `game.js` means `games/dune/game.js`; `steps.js` means `games/dune/tests/steps.js`. The precedent is Long Tour (`games/forever-war/README.md` section 10, `games/forever-war/sim/`).

This is an inventory, not a set of decisions. Where the code leaves a choice open, the options are listed with what the code implies. The choice is up to the author.

## Short answer

- Almost all of `game.js`'s run state is **rules**. The **look** state is small: `dunes`, the rock outlines (`pts`, `cracks`), `dark`, `stripes`, `gale`, `shake`, `sprays`, `patch.age`, the worm `trail`, and the vision's dotted `paths`. **No rule reads any of them.** But rule code writes several of them (the trail inside `wormStep`, the sprays inside `nearStep`, `gale` and `stripes` inside `update`), and `gale` also drives a sound.
- **Look draws use the rule stream `R`**: the dune lines (`game.js:100`), the rock outlines (`game.js:166-168`) and the game-over shake (`game.js:665`). So changing the look today would change where spice, rocks and worms land. `WR` (the worms' stream) has no look draws.
- `tuning.js` `C` mixes about 80 rule numbers with about 10 look or input values. About 15 rule values are also drawn (`wormR`, `puddleR`, `deviceR`, `quietBelow`...). `S` is all sound. `JOY` and the joystick keys are input. Difficulty (`D`) and `test.tuning` are merged into one flat `C` (`game.js:69`), and scenarios override keys on both sides of the split, `patchFade` (look) among them.
- `snd.tick` gets 9 inputs every frame. Every one comes from rule state except `share`, which is the raw input amount. About 25 one-off sounds fire from rule moments. Each is a candidate event, and some carry a distance or a left/right offset from the player.
- `state()` has 50 top-level fields. About 20 of them are derived. Scenarios read most of them. `dark` and `visions` are never read, and `longer` is read only for its comment. `cardNext` hands the tests an English sentence.
- The run depends on the screen in two ways. The world is `W × H` units, with the shorter side 360 (`game.js:80`). The buttons, joystick and HUD are in screen pixels. Turning the phone scales positions by different amounts across and down, and it is done from `draw()`, not `update()` (`game.js:663`, `314-322`).

## 1. Rules and look

### 1.1 Rule state (what the simulation must carry)
Everything below lives in the closure of `start()` (`game.js:66-917`). Fields are listed by area. Every one is read by a rule.

| Area | State | Where | Notes |
|---|---|---|---|
| Player | `P.x`, `P.y` | `82`, moved `563-565`, `505` (ride) | `P.vx`, `P.vy` are declared but never used (`82`). |
| Noise | `noise` | `83`, `566-568`, set to 0 by ride, mount and dismount (`482`, `489`, `561`), and at the start of a level (`261`) | Hearing threshold `hearAt()` derived (`119`). |
| Clock | `t` (game time, scaled), `tInLevel` | `83`, `92`, `553` | `t` is the game-over line's time (`344`) and the tests' `CLOCKED` check (`tests/steps/games.js:51`). `diveStep` stamps `underAt=t` (`400`, `405`). |
| Run | `score`, `alive`, `level`, `levelSpice`, `cardEnd` | `83`, `92`, `258` | `level` starts at `test.level`, then `settings.start`, then 1 (`92`). |
| Card | `card` `{level, line, next, t, dur}` | `254`, ticks in real time (`549`) | `card.t` gates the tap (`cardSkipAfter`, `271`). `line` and `next` are English strings (`32-39`). |
| Storm | `storm`, `wave` (time into the cycle) | `83`, `86`, `593`, `602` | `wavePhase()` derived (`88`). `gale` and `stripes` are look (1.2). |
| Spice | `spice[]` `{x,y}`, `spawnT[]` (respawn timers) | `95`, `83`, `610-636` | |
| Rocks | `rocks[]` `{x, y, r, pts, cracks}` | `97`, `157-172` | `x, y, r` are rules. `pts` and `cracks` are look (1.2), and they are drawn from `R`. |
| Water | `flask`, `carried`, `puddle` `{x, y, t}` | `104`, `182-191`, `229-232`, `578-580` | |
| Device | `device`, `carriedDevice`, `beacon` `{x, y, t, beat}` | `107`, `193-198`, `234-242`, `582-588` | `beacon.beat` times the thump sound and the ring look. |
| Patch | `patchT`, `patch` `{pieces, t, age}` | `110`, `202-227`, `620-634` | `age` is look only (the sparkle, `697`). |
| Near misses | `nearMisses`, and per worm `nearArmed`, `nearBest` | `112`, `139`, `348-357` | |
| Vision | `vision` `{t, paths}` | `115`, `538-551` | `vision.t` is rule state, because `timeScale()` slows every rule (`545`, `552`). `paths` is look data that the rules compute (1.3). |
| Ride | `ride` `{w, t, warned}` | `117`, `478-508` | `w` is an object reference to a worm. A plain-data state needs an index (`state()` already turns it into one, `910`). |
| Worms | `worms[]`, each `{x, y, sx, sy, dir, state, tx, ty, speed, orbit, dive, diveT, rx, ry, underAt, stuck, search, nearArmed, nearBest, second, slow, trail}` | `136-140` | `worm` is `worms[0]`, the same object, reset in place (`146`). `trail` is look (1.2). |
| Random | `R`, `WR` positions | `74`, `77` | Section 2. |

Rules also read three things that are not run state:
- **`playing`**: the engine's phase (`904`). It gates `canUse()` (pour, plant), `goOn()` (the card tap) and `mountable()` (`228`, `271`, `474`).
- **`card`**: it stops the clock. `update()` only ticks the card while it shows (`549`).
- **Settings**: `settings.difficulty`, `settings.start`, and `test.tuning` and `test.level` at start (`69`, `92`). `mark` and `ring` are look settings (`70-72`).

### 1.2 Look state

| Look state | Written at | Read by rules? | Notes |
|---|---|---|---|
| `dunes` (14 sine lines) | `100`, drawn `669-673` | No | Drawn from **`R`** at start, before the worm and rocks are placed. |
| Rock `pts`, `cracks` | `166-168` | No | Drawn from **`R`**, between the draws for each rock's place (`162`). |
| `dark` (night fade) | `555` (game `dt`, at once with reduced motion) | No | Exposed in `state()` (`907`), read by no step. It depends only on `level` and the time in the level, so the scenes could compute it. |
| `stripes` | `601` (in `update`) | No | Advances 2.5× faster in a surge. |
| `gale` (0..1) | `599` (in `update`) | No | Drives the front's churn (`821-824`) **and** the wind sound (`snd.tick`, `639`). It is derived from `wave` with a 0.6 s decay, so it depends on its own past value. |
| `shake` | set in `end()` (`343`, not with reduced motion), decays in `draw()` with `k.dt()` (`665`) | No | Uses **`R`** in `draw()` (`665`). This happens only after `alive=false`, when no rule draws from `R` again. |
| `sprays[]` | pushed in `nearStep` (`355`, not with reduced motion), aged and removed in `update` (`576`) | No | Aged by `C.nearSpray`. |
| `patch.age` | `622` | No | The sparkle in the first second (`697`). |
| Worm `trail[]` | `fillTrail` (`145`), `trailOn` called from `wormStep` (`448`) and `rideStep` (`504`), scaled on resize (`319`) | **No**: no rule reads it | `predict` copies it for every clone (`525`), but only the drawing (`736-739`) reads it. `C.wormLen` sets its length. |
| `vision.paths` | `predict()` (`523-537`) | No | Computed by stepping clones of the worms with the rule code `wormStep`. Drawn at `804-811`. Exposed and checked by tests (`steps.js:796-820`). |
| Ring pulses, wave arcs, rise grains, the stuck splash, the mount glow, the ride flicker, the spice and flask bobbing, the haze | `draw()` only, from `t`, `vision.t`, `worm.underAt`, `worm.diveT`, `beacon.beat`, `ride.t` | — | They use game time `t` as their clock. That clock is rule state. |

**Look state a rule reads:** none. The links run the other way:
- Rule code writes `trail`, `sprays`, `gale` and `stripes`.
- The look reads rule timers: `worm.diveT` for the sink fade and the rise ring (`734`, `753`), `worm.underAt` for the wave arc (`743`), `beacon.beat` and `beacon.t` (`721-723`), `patch.t` for the fade (`690`), `ride.t` for the flicker (`791`), `puddle.t` (`707`).
- `mountable()`, a rule query, is also used by the drawing (`729`) and by `buttons()`.

### 1.3 Rules that are partly look
- **Vision routes**: the vision is a rule (it slows time, `545`). Its routes are a prediction made by running the rules forward on copies of the worms (`523-537`). The tests check that the worms then follow those routes (`steps.js:810-820`, within 15 units). Options:
  - (a) The sim computes `paths` when the vision starts and keeps them in the state, as today.
  - (b) The sim exposes a pure `predict(state)` that the scenes call once.

  Either way `predict` must step the same `wormStep` with the same fixed tick as play. Today it uses a 1/60 s step (`529`), but play steps with a variable `dt` (section 4). That is why the tests allow 15 units of slack.
- **`wave` and `gale`**: `wave` is a rule. `gale` is look and sound, derived from `wave` with a decay.

### 1.4 Inputs that change rules (for the actions ticket)
- **Move**: `input()` (`324-339`) gives a unit direction and an amount 0..1, from the joystick (dead zone, `joyR`, curve) or the keys (`0.34` walking, `1` with Shift, `338`). The amount sets both the speed (`563`) and the noise target (`567`).
- **Discrete actions**:
  - pour: button or Space (`229`, `289`, `305`)
  - plant: button or E (`234`, `306`)
  - mount and dismount: button or R (`478`, `487`, `307`)
  - go on from the card: any tap or key after `cardSkipAfter` (`271`, `287`, `309`)
  - resize (`314`)
- **Hit-tests in screen pixels**: the buttons sit in canvas pixels (`280-285`), and a tap on one never starts the joystick (`288-289`).

## 2. Random draws

| Stream | Seed | Draws |
|---|---|---|
| `R` | `seed` (`74`) | The dune lines (look, 56 draws, `100`). `wormStart` for both worms: side, point, first heading target and **the first `diveT`** (`127-137`). `placeRocks`: count, radius, position, **and the look outline and cracks** (`160-168`). `placeSpice` (`175-179`). `placeFlask` (`186`). `placeDevice` (`196-197`). `placePatch`: count, centre, pieces (`203-214`). `schedulePatch` (`227`). The shake (look, in `draw()`, `665`). |
| `WR` | `seed ^ 0x5bd1e995` (`77`) | Only through `wrnd`, `roamTo`'s default (`149`) and `env.rnd` in play (`512`). Roam targets in `wormStep` (`417`, `429`, `432`). Dive timings and the roam target in `diveStep` (`398`, `400`, `406`). Also `roamTo` called **outside** the worm step: `placeRocks` (`171`, at a level start), `beaconGone` (`241`), `mount` (the other worm, `484`), `dismount` (8 draws, `493`). |
| `predict`'s copy | `rng(0)` set to `WR.get()` (`524`) | The clones' `env.rnd` (`526`), and `roamTo(c, env.rnd)` on a swallow (`528`). |

What this means:
- **Look draws from a rule stream:** the dunes, the rock outlines and the shake all use `R`. Because the dunes and the outlines come before and between rule draws, they shift every later rule draw. The shake does not, because it only runs after the run ends. `WR` has no look draws. The Long Tour precedent: "No presentation randomness in the state: stars, the shake and every look use the scenes' own seeded randomness" (`games/forever-war/README.md` 10.4). Moving these draws off `R` changes where everything lands for a given seed. No scenario depends on particular positions for a seed: the steps read positions from the state.
- **Where WR stays exact:** `WR` is kept to the worms so a vision's route is the one they take (`75-77`). Several things break that during a vision:
  - The second worm surfacing draws from `R`, and `predict` has no path for it.
  - `mount` and `dismount` draw `WR` outside `wormStep`.
  - A level start calls `roamTo` from `placeRocks`.
  - `predict` uses `noise: 0` (`526`): "as if it heard nothing new".
  - Play's variable `dt` differs from `predict`'s 1/60 s.
- **Position in the state:** both streams expose `get` and `set` (`24-26`), as Long Tour's `rng.js` keeps a position number in the state.

## 3. Tuning split

### 3.1 How the values combine (`game.js:69`)
`C = Object.assign({}, BASE, D[settings.difficulty] || {}, {joyR: JOY[settings.joystick] || BASE.joyR}, test.tuning || {})`

- The later source wins, so `test.tuning` overrides everything: difficulty and joystick size too.
- On top of `C`, level rules multiply some values in code:
  - `wormFaster` from level 5 (`440`, `443`)
  - `hearSharper` from level 6 (`119`)
  - `worm2Slow` for the second worm (`140`, `442-443`)
  - `diffNow()` from `levelStep`, `levelRamp` and `maxDiff` (`518`), which scales the worm's turning, speeds and speed-up (`438`, `442-443`) and the storm (`602`)
  - `stormSurge` and `stormLull` (`597`)
- **`D` touches rule values only:** `quietBelow`, `hearAt`, `wormRoam`, `wormHunt`, `wormHuntLoud`, `wormAccel`, `wormTurn`, `stormSpeed`, `stormPush`, `maxDiff`, `levelStep`, `levelRamp` (`tuning.js:94-96`). `quietBelow` is also drawn, as the silent ring (`868`).
- **Long Tour's sim takes no tuning overrides.** `newRun(seed, {w, h})` reads `sim/tuning.js` directly, and its glue passes `test` only for `hitStop` (`games/forever-war/game.js:46`).
- **Spice Run's scenarios lean on `test.tuning`.** Keys they set (`steps.js:182-1033`): `wormRoam`, `wormHunt`, `wormHuntLoud`, `targets`, `cardSeconds`, `worm2At`, `worm2Slow`, `stormSpeed`, `stormStart`, `hearAt`, `diveEvery`, `diveFor`, `surfaceWarn`, `puddleLast`, `wormStuck`, `deviceBeat`, `nearMiss`, `stormCycle`, `stormSurgeLast`, `stormWarn`, `spiceCount`, `pickup`, `respawn`, `patchAt`, `patchLast`, **`patchFade`** (look), `visionEvery`, `visionLast`, `visionSlow`, `visionEase`, `searchLonger`, `rockMin`, `rockMax`, `rideLast`, `rideSpeed`, `rideTurn`, `maxSpeed`. So the sim needs a way to take `D` and test overrides. Options:
  - (a) `newRun(seed, area, tuning)` with the merged rule values carried in the state or passed with each action.
  - (b) A `tuning` field on the state.
  - (c) The glue merges `D` and `test.tuning` once and splits the result between the sim and presentation tuning.

  `patchFade` shows that a test override can fall on the look side.

### 3.2 `C` key by key (use sites in `game.js`)

**Rule only:**
- `side` (`80`)
- `maxSpeed` (`563`), `noiseUp`, `noiseDown` (`568`), `hearAt` (`119`)
- `wormRoam`, `wormHunt`, `wormHuntLoud`, `wormTurn`, `wormAccel`, `wormBrake` (`136`, `438-443`), `wormStartAway` (`125`)
- `stormSpeed` (`602`), `stormPush` (`613`, `628`)
- `spiceCount` (`244`, `263`), `pickup` (`188`, `579`, `583`, `606`), `respawn` (`610`, `612`)
- `maxDiff`, `levelStep`, `levelRamp`, `levelRampSeconds` (`518`), `targets` (`73`)
- `cardSeconds`, `cardPerNews` (`254`)
- `rockMin`, `rockMax` (`162`), `rockLook` (`365`, `377`)
- `diveEvery` (`137`, `406`), `diveFor` (`400`), `surfaceAway` (`403`), `surfaceNear` (`402`)
- `wormFaster` (`440`), `hearSharper` (`119`), `puddleLast` (`231`), `wormStuck` (`451`), `worm2At` (`572`), `worm2Slow` (`140`)
- `stormSurgeLast` (`87`), `stormSurge`, `stormLull` (`597`)
- `patchAt` (`227`), `patchMin`, `patchMax`, `patchSpread`, `patchFront` (`203`), `patchWorm` (`211`), `patchLast` (`223`)
- `nearMiss` (`118`), `nearPast` (`353`), `nearRearm` (`350`)
- `visionEvery` (`615`, `630`), `visionAhead` (`530`), `visionSlow` (`545`)
- `searchLonger` (`431`), `searchR` (`436`)
- `mountRange` (`476`), `rideLast` (`480`), `rideSpeed`, `rideIdle` (`481`, `500`), `rideAccel` (`501`), `rideTurn` (`499`), `rideSweep` (`606`)

**Rule, and also read by the drawing or HUD:**
- `playerR` (rules `118-603`, also `813-814`)
- `wormR` (catch, `keepOff`, near range, puddle, swallow; drawn `738-799`)
- `spiceR` (spice stays off rock by `spiceR+4`, `176`; drawn `684-685`)
- `richR` (patch spacing `203`, `215`; drawn `690`)
- `puddleR` (catch `451`; drawn `708-710`)
- `deviceR` (swallow `453`; drawn `716-724`, `882`)
- `stormStart` (`83`, `261`, `613`, `628`; state `905`)
- `stormCycle`, `stormWarn` (`87-88`, `593`, `598`; the state's `wave.left` `908`)
- `diveSink` (`397`, `490`; the fade `734`)
- `surfaceWarn` (`403`; the ring `753`)
- `deviceBeat` (`236`; arc `723`)
- `deviceEvery` (`587`; ring `721`)
- `visionLast`, `visionEase` (`542`, `551`; fade `805`; state `910`)
- `visionDot` (route dot spacing in `predict`, `534`)
- `rideWarn` (`507`; flicker `791`; HUD line `849`)
- `cardSkipAfter` (`271`; "Tap to continue" `899`)
- `quietBelow` (noise `567`; silent ring `868`)

**Look only:** `nightFade` (`555`), `nightFaint` (`735`), `waveEvery`, `waveShow` (`743-745`), `wormLen` (trail, `145`, `466`), `flaskR` (`875`), `patchFade` (`690`), `nearSpray` (`576`, `797`).

**Input (screen pixels):** `btnR` (`281`), `joyR` (`295`, `328`, drawn `866-869`), `joyDead` (`327-328`, `868`), `joyCurve` (`329`, `868`). `JOY` (`tuning.js:99`) only picks `joyR`. Long Tour keeps the joystick in the package `tuning.js` (`games/forever-war/README.md` 10.2, `games/forever-war/sim/tuning.js:2-3`).

**`S`** (`tuning.js:102-125`) is all sound and vibration, read only by `sounds.js`. Some of its ranges are in world units: `wormHearRange`, `stormHearRange`, `stepLen`, `riseVibrate`, `surgeVibrate`.

**Stale:** `README.md` section 6 names `rampSeconds` "no longer used", and it is not in `tuning.js` either.

## 4. Time
- **The engine loop:** the engine caps `dt` at 0.1 s × test speed and calls `update()` in slices of at most 1/30 s (`games/engine/shell.js:279-280`). Spice Run integrates with that variable `dt`. Long Tour's sim uses fixed 1/60 s ticks through a glue accumulator (`games/forever-war/README.md` 10.3).
- **Two clocks in `update(real)`** (`547-553`):
  - The card and the vision run on unscaled `real` time.
  - Everything else runs on `dt = real × timeScale()`, where `timeScale` drops to `visionSlow` during a vision.
  - Options for fixed ticks: (a) the sim scales its own tick length while a vision shows. (b) The glue feeds the accumulator less while the vision clock still counts whole ticks; this needs the vision timer to count real ticks. (c) Something else.

  Long Tour's hit-stop changes only what reaches the accumulator (10.3). That is like (b), but there the slowing is not a rule. Here the vision is part of the rules and comes from rule state.
- **Speed during a vision:** `steps.js:822-827` checks that game time ran slower in the middle of a vision than after it, with `s.t` against `performance.now()`. So `t` must be game time (scaled).

## 5. Sound inputs

### 5.1 Read every frame: `snd.tick` (`game.js:638-639`, `sounds.js:177-198`)

| Input | Source | Rule or look |
|---|---|---|
| `dt` | game `dt` (scaled) | — (`stormBuzzT` countdown, `sounds.js:186`) |
| `worm`, `worm2` | `ear(w)`: `{dist, dx, hunt: state==='hunt', under: dive!=='up'}` per worm, `null` before the second surfaces | rule |
| `moved` | distance walked this step, 0 while riding (`570`) | rule; footsteps every `S.stepLen` (`sounds.js:189-197`) |
| `share` | `d`, the **input amount** 0..1 from `input()`, not the actual speed (`558`, `639`); still set while riding | input |
| `stormGap` | `P.y - playerR - storm` | rule |
| `gale` | `gale` (0..1) | look state (1.2) |
| `vision` | `visionDepth()` (`540-544`) | derived from rule `vision.t` |
| `scale` | `timeScale()` | derived |

`sounds.js` keeps its own state between ticks: `walked`, `side`, `stormBuzzT` (`sounds.js:151`). The engine phase reaches it through `phase(p)` (`904`).

### 5.2 One-off sounds (event candidates)

| Sound call | Fired at | Moment | Carries |
|---|---|---|---|
| `warn()` | `420` | a worm starts hunting **by your noise** (not when the device draws it) | — |
| `dive()` | `397` | starts to sink | — |
| `rise(dist)` | `403` | the warning ring starts | distance to you |
| `surfaced()` | `406`, `147` | comes up; the second worm surfaces | — |
| `stuck()` | `513` (via `env.trap`) | a worm is caught by the puddle | — |
| `swallow()` | `514` (via `env.swallow`) | the device is swallowed | — |
| `nearMiss(dx)` | `354` | near miss counted | the worm's x offset |
| `spice()` | `612` | spice picked up | — |
| `richSpice()` | `627` | patch piece picked up | — |
| `patch(dx)` | `223` | patch appears | the patch's x offset |
| `water()`, `pour()` | `579`, `231` | flask picked up; poured | — |
| `device()`, `plant()` | `583`, `236` | device picked up; planted | — |
| `beat(dist, dx)` | `587` | each thump every `deviceEvery` | distance and x offset |
| `deviceEnds()` | `586` | runs out or lost to the storm (`beacon.y < storm`) | — |
| `gust(gap)`, `surge(gap)` | `595`, `596` | wave phase enters `warn` or `surge` | the storm's gap to you |
| `vision()` | `538` | a vision starts | — |
| `mount()`, `rideWarn()`, `dismount()` | `485`, `507`, `495` | ride starts, warning, ends (button, R, time `604`) | — |
| `cleared()` | `255` | level target reached, the card shows | — |
| `caught()`, `lost()` | `343` | run ends, by worm or by storm | — |
| `phase(p)`, `stop()` | `904`, `912` | engine phase; destroy | — |

Notes:
- `predict` runs the worms with `quiet = sounds(null)` (`78`, `526`), so a vision makes no sound from its playback. In a pure sim, events from the prediction would simply be dropped.
- Vibration comes from inside `sounds.js` (`a.vibrate`), on the same calls. The screen shake comes from `end()` (`343`).
- `onScore(score)` is called on every pickup (`612`, `627`). `onGameOver(score, reason, {detail})` is built with English words in `end()` (`343-344`). In Long Tour the words live in `scenes/text.js`.
- Sound names the scenarios check in the log (`window.__gameAudio().log`):
  - `start, step, spice, caught|storm-lost, newbest` (`dune.feature:51-52`)
  - `device-swallowed`, `device-ends` (`steps.js:518`, `529`)
  - `storm-gathers`, `storm-surges` (`606`)
  - `spice-patch` (`675`), `rich-spice` (counted, `691`)
  - `near-miss` (`dune.feature:329`), `vision` (`345`)
  - `ride`, `ride-warn`, `ride-off` (`400`, `415`)

## 6. `state()` and the scenarios

`state()` is at `game.js:905-910`. **Raw** means a copy of run state. **Derived** means computed when called. "Steps" counts the step definitions in `steps.js` whose own body reads the field: a regex count over the `Given` bodies, checked by hand. Helpers are listed separately. Shared steps in `tests/steps/games.js` are named where they read the field.

| Field | Raw or derived | Steps | Also read by |
|---|---|---|---|
| `difficulty` | derived from settings | 0 | shared step "the game runs on …" (`tests/steps/games.js:410-414`) |
| `joyR` | merged tuning | 1 | |
| `ring`, `mark` | settings | 1 each | |
| `x`, `y` | raw `P` | about 13 directly (the regex cannot tell them apart from other objects' `.x`) | `walk` (every walking step), shared `playerX` (`games.js:31`) |
| `noise` | raw | 5 | `recordHunt` |
| `storm` | raw | 8 | `recordWaves` |
| `stormStart` | tuning | 3 | |
| `score` | raw | 8 | `recordWaves` |
| `alive` | raw | 40 | `walk`, `until` (every wait), all recorders |
| `t` | raw (game time) | about 8 | `CLOCKED` (`games.js:51`), recorders |
| `level` | raw | 18 | `recordVisions` |
| `levelSpice` | raw | 5 | |
| `target` | derived `targetOf(level)` | 1 | |
| `card` | derived `!!card` | 14 | `recordVisions` |
| `cardNext` | raw **English string** (`NEXT`, `39`) | 1 (`steps.js:251-254`, compares the text) | |
| `night`, `faster` | derived from level | 1 each | |
| `sharper` | derived from level | 2 | |
| `hearAt` | derived `hearAt()` | 1 | `recordHunt` |
| `flask` | raw | 4 | |
| `carried` | raw | 5 | |
| `device` | raw | 2 | `walkClose` target |
| `carriedDevice` | raw | 4 | |
| `beacon` `{x, y, t}` | raw | 7 | |
| `buttons` `[{id, x, y, r}]` | **derived, canvas pixels** (`buttons()`, `280-285`) | 5 | `tapButton` (used by 2 steps) |
| `view` `{w, h}` | **derived, `k.width()`/`k.height()`** | 0 | `tapButton`, `offRock`, `quietWay` (3 helpers; 3 steps through them) |
| `puddle` | raw | 3 | |
| `dark` | raw look | **0** | |
| `rocks` `[{x, y, r}]` | raw (drops `pts`, `cracks`) | 9 | `offRock` |
| `onRock` | derived `rockAt(P)` | 4 | `offRock` |
| `cardEnd` | raw | 1 (`steps.js:296`) | |
| `worm` `{x, y, start, state, dive, under, rise, heard, stuck}` | first worm, partly derived | 12 | the card step compares the whole JSON (`steps.js:275`) |
| `waves` | derived | 2 | |
| `wave` `{phase, left}` | derived | 3 | `recordWaves` |
| `two` | derived | 2 | |
| `worms[]` `{x, y, start, second, state, under, stuck, heard, searchLeft, ridden, dive}` | partly derived | 19 | `recordVisions`, `recordHunt`, ride recorder, `offRock`, `quietWay` |
| `spice` | raw | 2 | `walkToSpice` (4 steps) |
| `patch` `{pieces, left}` | raw | 6 | |
| `nearMisses` | raw | 4 | |
| `nearRange` | derived | 2 | |
| `visions`, `longer` | derived | **0** | |
| `rides` | derived | 1 | |
| `canRide` | derived `!!mountable()` | 2 | |
| `ride` `{left, worm}` | raw, ref turned into an index | 8 | ride recorder |
| `vision` `{left, scale, paths}` | partly derived | 4 | `recordVisions` |

Derived fields: `difficulty`, `target`, `card`, `night`, `faster`, `sharper`, `hearAt`, `buttons`, `view`, `onRock`, `waves`, `wave`, `two`, `nearRange`, `visions`, `longer`, `rides`, `canRide`, the worms' `under`, `rise`, `heard`, `stuck` and `ridden`, and `vision.left` and `vision.scale`. `buttons` and `view` are the only screen-pixel fields. They depend on the KAPLAY canvas, not on run state, apart from which buttons show. Long Tour's `state()` returns the sim state as it is, plus the ship, family and seed (`games/forever-war/game.js:126`). Spice Run's tests rely on the derived and renamed shape above.

Not exposed: `tInLevel`, `spawnT`, raw `wave`, `gale`, `stripes`, `shake`, each worm's `dir`, `speed`, `orbit`, `diveT`, `underAt`, `nearArmed`, `nearBest` and `trail`, `beacon.beat`, `patchT`, `vision.t`, `card.t` and `card.dur`.

## 7. Screen size

- **`measure()`** (`79-80`): `u = min(k.width(), k.height()) / C.side` pixels per unit, then `W = k.width()/u`, `H = k.height()/u`. The shorter side is 360 units and the other is longer. The test checks this (`steps.js:131-132`).
- **Rule positions from `W` and `H`**:
  - the player's start at `(W/2, H·0.62)` (`82`)
  - worm surfacing on the left, right or bottom edge at `y ≥ H·0.35`, with its first target in `W·0.2-0.8`, `H·0.45-0.85` (`128`, `134`)
  - how far the second worm tries to start: `min(W, H)·0.6` (`125`)
  - `roamTo` within `W`, `H` (`151`)
  - rocks at `y ≥ H·0.3` (`162`)
  - spice, flask and device within `W`, `H` (`175`, `186`, `197`)
  - the patch at least `min(W, H)/2` from you, and inside `H` (`204`, `210`)
  - worms clamped to `0..W`, `0..H` (`445-446`), the player and the ridden worm clamped to `playerR` (`502-505`, `564-565`)
- **Screen pixels**: the buttons (`btnR`, 14 px margins, `281-283`) and their hit-test (`288`). The joystick (`joyR`, `joyDead` in canvas pixels via `pos()`, `276`, `295`, `327-329`), so the same drag gives the same amount on any screen. The noise meter width `min(160, width·0.42)` (`840`), the card layout (`890`) and the haze (`830`).
- **Turning the phone** (`312-322`):
  - It is detected in **`draw()`** by comparing `k.width()`/`k.height()` with the last seen size (`663`). KAPLAY resizes the canvas after the window event (`311`).
  - `measure()` again, then scale by `sx = W/W0` and `sy = H/H0` separately. Portrait to landscape on the test phone (390×844 to 844×390, `tests/steps/games.js:305`) makes `W` go 360→779 and `H` 779→360, so roughly `sx ≈ 2.16` and `sy ≈ 0.46`.
  - The player, spice, flask and patch pieces are clamped (`fit`, `317-318`). The puddle and the planted device are clamped to 0. The device on the ground and the rock centres are scaled but not clamped. **The rock radii and outlines are not scaled.** Worms are clamped to 0, and their trail, `tx/ty` and `rx/ry` are scaled. The vision paths are scaled (`320`). The storm is scaled by `sy` only when `storm > 0` (`321`).
  - No placement rule runs again. So after a turn, spice or the player can end up on a rock, or a worm inside one, until `offRock` pushes it out on the next step.
  - Timers, `noise`, `wave` and `spawnT` are not touched.
  - Long Tour's `resize` action does the same kind of scaling, with separate factors across and down (`games/forever-war/sim/index.js:99-105`).
- **Scenarios that turn the phone:** GM-18 (`dune.feature:41-45`): the run goes on, the player is on screen, the play area is wider. GM-48 and the playtest-tools variant (`dune.feature:130-137`, `438-446`) look at the panel only.

## 8. Other facts for the next tickets
- **`k` reaches into the rules** in three places: `input()` reads `k.isKeyDown` (`332-338`), `measure()` and `buttons()` read `k.width()`/`k.height()`, and the resize check runs in `draw()`. Long Tour has its own `input.js` with `window` key listeners (`games/forever-war/README.md` 10.5).
- **Words in `game.js`:** the card lines (`LINES`, `32-37`), what's next (`NEXT`, `39`), the HUD line (`849`), the level label (`851`), the button labels (`862`), the card texts (`893-899`) and the game-over detail (`344`). `scenes/text.js` holds them in Long Tour.
- **Reduced motion** never changes a rule. It changes `dark` (at once), the sprays, the shake, the churn, the ride flicker speed, the patch sparkle and the device pulse.
- **`P.vx`, `P.vy`** are unused (`82`).
