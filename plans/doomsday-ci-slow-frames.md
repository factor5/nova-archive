# Doomsday Book scenarios time out on CI (GM-101, GM-103)

Status: plan, waiting for the author's go-ahead (2026-12-15). Blocks PR #115 (remove pytest), whose required `tests / smoke` runs every scenario.

## The approach (author, 2026-12-15)

"This undeterministic behavior caused by criteria we dont control needs to be abstracted away again and this should always be the first approach." Same family as Spice Run's steps racing the game ([migration plan](playwright-test-migration/map.md), "Spice Run's steps race the game"): the result depends on how fast the machine runs the game in real time. The fix is the same: Doomsday Book's steps run on the page clock the test owns (`CLOCKED`, `tick`, `waitGame` in `tests/steps/games.js`). This brings forward the decision to move other games to the clock "after the migration", because this game now blocks the required check.

## What we know (measured, 2026-12-15)

- **Same failure on `main`.** GM-101 and GM-103 hit the 60 s scenario timeout on the push run of `main` at `662a64a` and twice on #115. On CI, on the same game code, GM-101 took 44.6 s, 29.4 s, 33.2 s, 34.6 s, then over 60 s twice: the runner's speed decides. Locally 10-11 s.
- **Not stuck at dawn.** Locally every step of GM-101 takes 1-3 s, spread evenly (opening a plain HTML tab: 1.0 s). On CI the 60 s run out at whatever step is running.
- **On a real clock the game screen saturates the page.** Idle dawn screen: the app alone draws at 60 fps; with the game open, 25 fps (17 on two CPUs). A CPU profile: 96% native drawing (WebGL on the CPU, the test browser has no GPU), the game's and Phaser's JavaScript under 4%. Every step waits on that busy page (clicks wait for still frames, `view()` checks every frame, each state read waits for the page thread).
- **Phaser runs on the page clock** (throwaway spike, three runs idle and three at once on two CPUs): paused, it draws 0 frames in 1 s of real time; `tick` of 1 s gives exactly 62 frames every run; a tab click takes 28-99 ms instead of about 1 s; the game state is identical in all six runs. So the page is idle between steps and the frames drawn are fixed by the test, not by the machine.

## Plan (one PR: "Doomsday Book steps run on the page clock the test owns", tests only, no app change, no bump)

1. **Clock the game:** add The Weight of the Living to `CLOCKED`. `startPlaying` then installs the clock before the book page and pauses at the fixed page time before Play, as for Spice Run.
2. **Port the waits:** `view()` in `games/doomsday-book/tests/steps.js` (the only real-time wait, 23 uses) goes through `waitGame`, which advances game time between checks. The issue #94 timer polling and its elapsed-seconds message in the start step go; the state dump on failure stays. Walks (tweens) and title cards (the two motion-on scenarios, speed 8) then move only as the test ticks.
3. **Verify locally:** the whole `game-doomsday-book` project, then `--repeat-each 5` with three workers on two CPUs. Done when every run passes and GM-101 takes well under 30 s under that load. If a scenario fails, it is read against the spike's facts first (the clock, not a new theory).
4. **CI:** the PR's own run is the confirmation (its changes select every game, through `tests/steps/games.js`). No diagnostic PR.
5. **Unblock #115:** after this merges, #115 needs a fresh CI run on the new `main` (GitHub's "Update branch", with rebase).

Not chosen: browser flags or a lower Phaser frame limit under the test hook (they make a slow machine less slow but keep the race), a smaller viewport (changes what the scenarios check), a longer timeout (hides the cause).

## Out of scope

- The other games (Long Tour, Icebreaker) on the clock: only if they show the same problem.
- Issue #94 (GM-106) is one of the motion-on scenarios this covers; if it passes reliably on the clock, the PR can close it.
