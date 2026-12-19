# Research: the engine time step for a real-time simulation (Long Tour on Phaser)

Wayfinder map: Long Tour on Phaser (#129). Ticket: #132, "Engine time step for a real-time simulation". Researched 2026-12-19, read-only, against `origin/main` at `487cbd5`.

**Question.** Under the engine's Phaser config, what `dt` does a game's `update(dt)` or a scene's `update` receive, and how does it vary with frame rate, the test hook's `speed`, pause and the test-owned page clock (`CLOCKED`)? Can a real-time simulation stepped from there give the same run for the same seed and inputs on any machine, and how does The Weight of the Living use Phaser's clock today?

This file reports facts and what follows from the code. It makes no decision.

## Sources

| Source | How it was read |
|---|---|
| `games/engine/shell.js`, `games/engine/README.md` | repo |
| `games/engine/vendor/phaser-4.3.0.mjs` (minified, the whole bundle is on line 7) | repo; modules found by their method names, quoted below by module id |
| Phaser 4.3.0 source `src/core/TimeStep.js` | `raw.githubusercontent.com/phaserjs/phaser/v4.3.0/src/core/TimeStep.js`, reachable; its logic matches the vendored module 65898 |
| Phaser docs (`docs.phaser.io`, `newdocs.phaser.io`) | **blocked** by this environment's network (HTTP 403 from the proxy); the JSDoc in `TimeStep.js` above stands in for them |
| Playwright 1.63.0 clock (`node_modules/playwright-core/lib/coreBundle.js`) | repo (installed package); `playwright.dev/docs/clock` **blocked** (403) |
| ECMA-262 (`raw.githubusercontent.com/tc39/ecma262/main/spec.html`) | reachable; section "Function Properties of the Math Object" |
| `games/doomsday-book/game.js`, `scenes/cards.js`, `scenes/map.js` | repo |
| `games/forever-war/game.js` | repo |
| `tests/steps/games.js`, `tests/README.md` | repo |
| A re-implementation of Phaser's `stepLimitFPS` + `smoothDelta` and the engine loop in Node, fed with synthetic frame times | written for this note (Appendix); not a browser measurement |

## 1. The chain from a browser frame to `update(dt)`

1. **Frame source.** Phaser's `RequestAnimationFrame` (vendored module 43092) calls the time step with the rAF timestamp (`forceSetTimeOut` is off by default). The engine config sets `fps: {limit: 60}`, plus `panicMax: 0` only when the test hook's `speed` is not 1 (`shell.js:258`). Everything else is Phaser's default: `fps.min` 5, `fps.target` 60, `deltaHistory` 10, `panicMax` 120, `smoothStep` true (module 65898, `initialize`; `TimeStep.js` v4.3.0).
2. **Smoothing** (`smoothDelta`, `TimeStep.js:594`). For each browser frame, raw delta = `max(0, now − lastTime)`. Then:
   - while the cool-down counter is above 0, or the window is not in focus, the delta is clamped to 16.67 ms (`_target`). The counter is set to `panicMax` (120 frames by default) by `resetDelta` (`TimeStep.js:521`), which runs at start, on `focus` and on `resume` (page visible again);
   - a delta over 200 ms (`_min` = 1000 / `fps.min`) is **replaced** by the history slot it is about to overwrite (the delta from 10 frames earlier), at most 200 ms. So a long frame is dropped, not clamped to 200 ms;
   - the returned value is the **mean of the last 10** such deltas, not the frame's own delta.
3. **FPS limit** (`stepLimitFPS`, `TimeStep.js:691`). With `limit` 60 the smoothed deltas are summed; Phaser calls `Game.step(time, delta)` only when the sum since the last call reaches 16.67 ms, passing the sum, and keeps the remainder (`_limitDelta %= 16.67`).
4. **`Game.step`** (vendored, `step:function(t,e)`) emits `step` (the engine listens), then `scene.update(t, e)`, then renders and emits `postrender` (the engine's `draw`). The engine never pauses the `Phaser.Game` itself.
5. **The engine's handler** (`shell.js:285`): `syncScenes()` then `step(delta / 1000)`.
6. **The engine loop** (`shell.js:200-203`), shared with KAPLAY: only in phase `play`, `t = min(dt, 0.1) × speed`, then `game.update(s)` in pieces of `s = min(t, 1/30)` until `t` is spent (or the phase leaves `play`). So `update(dt)` gets **variable** sizes: whole 1/30 s pieces plus a remainder. It is not a fixed step, and the README says only "in steps of at most 1/30 s" (`README.md:59`, `:84`).

## 2. What the other Phaser clocks get

| Consumer | Time it receives | `speed` | Engine pause |
|---|---|---|---|
| `game.update(dt)` | Phaser delta (smoothed, limited) ÷ 1000, capped at 0.1 s, × speed, cut into ≤ 1/30 s pieces | multiplied | not called outside `play` (`shell.js:201`) |
| Scene `update(time, delta)` | Phaser's loop `delta` in ms, as is (`SceneManager.update` → `Systems.step`) | **not** multiplied: the engine sets only `time.timeScale` and `tweens.timeScale` (`shell.js:279`) | not called: the scene is paused (`shell.js:280`); `SceneManager.update` steps only scenes with status ≤ RUNNING |
| `this.time` (Clock: `delayedCall`, `addEvent`) | the loop `delta` × `timeScale` (vendored Clock `update`) | multiplied | stops with the scene |
| `this.tweens` | **wall clock**: `Date.now()` in `TweenManager.getDelta`, at most 240 updates/s (`gap` 1000/240), with lag smoothing `maxLag` 500 ms / `lagSkip` 33 ms; each tween × its and the manager's `timeScale` | multiplied | stops with the scene; see the resume note below |
| Arcade physics (not enabled: the engine config has no `physics`) | its own fixed step: `fixedStep` true, `fps` 60, an accumulator of the loop delta with no cap on steps per frame (vendored `World.update`) | — | — |

**Tween resume (derived from `getDelta`).** `TweenManager.start` registers only `UPDATE` and `SHUTDOWN`; nothing resets its time on a scene resume. On the first update after a resume, the gap since the last update counts in full if it is up to 500 ms; if it is longer, only 33 ms counts. So a pause shorter than half a second moves running tweens on by the pause's length when play resumes. Not checked in a browser.

## 3. How `dt` varies (simulation of steps 2–6, Appendix)

10 s of frames, speed 1 unless stated, `panicMax` 120 unless stated. "Game time" is the sum of all `update(dt)`.

| Frames | Engine steps | `update` calls | Game time | `update` sizes seen |
|---|---|---|---|---|
| 60 Hz, exact | 598 | 598 | 10.000 s | 33.3 ms once, then 16.67 |
| 60 Hz, ±2 ms jitter | 592 | 592 | 9.917 s | every value different (16.0–16.3, some ≈32) |
| 120 Hz | 602 | 602 | 10.04 s | 10–22.5 ms, irregular (limit 60 drops every other frame unevenly) |
| 144 Hz | 602 | 602 | 10.04 s | 11.8–20.8 ms, irregular |
| 30 Hz | 299 | 299 | **7.93 s** | 16.67 ms for the first 120 frames (cool-down clamp), then rising to 33.3 |
| 20 Hz | 199 | 274 | **5.85 s** | as 30 Hz, then 50 ms frames split 33.3 + 16.7 |
| 60 Hz with one 500 ms stall | 598 | 598 | 10.00 s for 10.5 s wall | the stall is dropped (> 200 ms) |
| 60 Hz with one 150 ms stall | 598 | 598 | 10.15 s for 10.15 s wall | the stall is spread over the next 10 frames (≈ 31.7 ms) |
| Page clock, 16 ms frames | 600 | 600 | 10.003 s | 16.0–16.47 ms, one ≈ 32 ms step every 25 frames (16 ms frames vs the 16.67 ms limit) |
| Page clock, speed 4, `panicMax` 0 | 600 | 1250 | 40.01 s | ≈ 64 ms per step split 33.3 + ≈ 30.7 |

What follows from the code and these numbers:

- **Frame rate.** On a steady display the step is ≈ 16.67 ms at 60 Hz and above (the limit), but at 120/144 Hz the step sizes are irregular. Below 60 Hz each step is larger. For the first 120 frames after start or after the page is shown again, each frame counts at most 16.67 ms, so a slow device (30 Hz) runs in slow motion for about 4 s of wall time; tests with `speed` ≠ 1 skip that (`panicMax` 0, `shell.js:255-258`, issue #94).
- **Long frames.** No catch-up spiral: a frame over 200 ms is dropped, a smaller spike is averaged over 10 frames, and the engine caps one step at 0.1 s of real time before `speed`.
- **Smoothing means game time ≠ wall time.** Each step is an average of past deltas, so the sum drifts from real time (−0.8 % with ±2 ms jitter above).
- **`speed`.** Multiplies the time per step, not the number of steps: at speed 4 each step becomes about two `update` calls. The 0.1 s cap is applied before `speed`.
- **Pause.** Outside `play` the shell does not call `update`, and no time builds up: on resume the next step is an ordinary frame. Phaser's loop keeps running and drawing while paused. Page hidden: Phaser's own `onHidden`/`onVisible` call `loop.pause`/`loop.resume` (`resume` → `resetDelta`, so the 120-frame cool-down again), and the engine pauses the game (`shell.js:194`). Window blur: the engine pauses the game (`shell.js:195`), and Phaser clamps every delta to 16.67 ms until focus returns.

## 4. The test-owned page clock

- `CLOCKED` lists Long Tour (still KAPLAY) and The Weight of the Living (Phaser) among others (`tests/steps/games.js:43-48`). `startPlaying` installs Playwright's clock, stops it at `PLAY_AT` **before** tapping Play, and only `tick`/`waitGame`/`frames` move it afterwards (`tests/steps/games.js:106-117`, `:49-54`; `tests/README.md:55`). So the `Phaser.Game` is created and booted while the clock is stopped.
- Playwright 1.63's clock fakes `requestAnimationFrame` (fires on 16 ms boundaries of fake time, `getTimeToNextFrame: 16 − ticks % 16`, called with `ticks`), `performance.now()` (returns `ticks`) and `Date.now()` (coreBundle.js). So Phaser's frame timestamps, its `resetDelta`, and the tween manager's `Date.now()` all run on the test's clock.
- On that clock every frame is 16 ms, so the `dt` sequence is a pure function of how many frames have run since Phaser's loop started, and the first ~10 steps also of the smoothing history.
- **Derived, not measured:** `waitGame` advances the clock in 96 ms checks (`3 * STEP`) until the start and play phases show (`tests/steps/games.js:59-68`, `:111-117`). How many checks that takes depends on how fast the page boots, so the number of Phaser frames before Start can differ between machines. In the simulation, 30 vs 36 warm-up frames give **different `update` sequences with the same total time**: at speed 1 from the first call; at speed 8 from the third. A simulation whose result depends on the exact step sizes could then differ between two clocked runs of the same seed. Doomsday Book is not affected (turn-based, no `update`).

## 5. Same run for the same seed and inputs on any machine?

Facts that bear on it:

- **Not from the engine as it is.** `update(dt)` sizes depend on the frame timestamps (sections 1, 3), and the engine does not offer a fixed step. A simulation integrating that `dt` directly gives the same run only for the same sequence of frame times, which in practice is only the page clock (and see the warm-up caveat in section 4).
- **What the contract allows.** A game may keep its own accumulator inside `update(dt)` and advance `sim/` in fixed steps (`README.md:59`, `:84` set only the upper bound 1/30 s). Then the number of sim steps over a run depends only on game time. Which sim step a player's input lands on still depends on real time; for a test, inputs keyed to sim steps or page-clock ticks are reproducible.
- **Floating point.** Basic arithmetic and `Math.sqrt` are exact IEEE-754 doubles in every engine. `Math.sin`, `cos`, `atan2`, `pow`, `hypot`, `exp`, `log` and `random` are "not precisely specified" by ECMA-262 (implementations are recommended, not required, to use fdlibm), so the same inputs can give different last bits on different browsers. Long Tour's `update` uses `Math.atan2`, `cos`, `sin`, `pow` and `hypot` today.
- **Long Tour today (KAPLAY).** Its rules RNG `R` is seeded (`games/forever-war/game.js:10`, `:40`; stasis on its own stream, `:41`). `update(dt)` integrates `dt` directly (`:148-156`). `draw()`, called every frame including while paused, takes values from the same `R` for screen shake (`:248`), so the rule stream's position depends on how many frames were drawn.

## 6. How The Weight of the Living uses Phaser's clock today

- It is turn-based: `sim/` is stepped by player actions (`S.step(s, a)`, `games/doomsday-book/game.js:76`). The returned object has **no `update` or `draw`** (`game.js:147-181`).
- **Tweens** for the title card (`scenes/cards.js:34-43`, durations "ms at test speed 1", `cards.js:8`) and for the "you" walk (`scenes/map.js:137`, `tweens.chain`).
- **`time.delayedCall`** for the card's hold (`cards.js:40`) and the dusk bells (`game.js:53`, `later()` on the map scene's clock, `game.js:102`). Both scale with `speed` and stop while paused.
- **Scene `update(time, delta)`**: the map scene adds the raw loop `delta` to its own `clock` and sky transition (`scenes/map.js:148-157`, used for torch flicker at `:171`). That time does not scale with `speed`.
- `requestAnimationFrame` once, to measure the map box after play starts (`game.js:155`).
- Its test state reports the card's loop frames and `game.loop.actualFps` to diagnose slow frames (`game.js:172-177`, issue #94).
- Phaser's own random generator gets a random seed and is for looks only (`shell.js:259`, `README.md:80`).

## Open, not answered here

- How the warm-up effect in section 4 shows in a real clocked browser run (only simulated here).
- Whether `Math.*` results actually differ between the browsers the author and CI use (not measured).

## Appendix: the simulation

Node script; it re-implements `smoothDelta` and `stepLimitFPS` from `TimeStep.js` v4.3.0 with the engine's config, and the loop in `shell.js:200-203`.

```js
function makeTS({limit=60,panicMax=120,min=5,target=60,hist=10}={}){
  const T={_target:1000/target,_min:1000/min,_limitRate:limit>0?1000/limit:0,hist:Array(hist).fill(1000/target),idx:0,
    cool:panicMax,inFocus:true,lastTime:0,_limitDelta:0,_stepDelta:0};
  T.smooth=d=>{if(T.cool>0||!T.inFocus){T.cool--;d=Math.min(d,T._target)}
    if(d>T._min){d=T.hist[T.idx];d=Math.min(d,T._min)}
    T.hist[T.idx]=d;T.idx=(T.idx+1)%hist;return T.hist.reduce((a,b)=>a+b,0)/hist};
  T.frame=(t,cb)=>{let d=Math.max(0,t-T.lastTime);d=T.smooth(d);T._stepDelta+=d;T._limitDelta+=d;
    if(T._limitDelta>=T._limitRate){T._limitDelta%=T._limitRate;const D=T._stepDelta;T._stepDelta=0;cb(t,D)}T.lastTime=t};
  return T;
}
// engine loop per Phaser step: let r=Math.min(delta/1000,0.1)*speed; while(r>1e-6){const s=Math.min(r,1/30);update(s);r-=s}
// inputs: frame timestamps at 1000/hz ms (optionally ±jitter or one stall), or 16 ms steps for Playwright's clock;
// warm-up test: N frames in phase 'start' (no update), then 125 frames of play, for N = 30 and 36.
```
