# Doomsday Book scenarios time out on CI (GM-101, GM-103)

Status: plan, waiting for the author's go-ahead (2026-12-15). Blocks PR #115 (remove pytest), whose required `tests / smoke` runs every scenario.

## What we know (measured, 2026-12-15)

- **Same failure on `main`.** GM-101 and GM-103 hit the 60 s scenario timeout on the push run of `main` at `662a64a` and twice on #115. On CI, on the same game code, GM-101 took 44.6 s, 29.4 s, 33.2 s, 34.6 s, then over 60 s twice: no commit made it slow, the runner's speed decides. Locally it takes 10-11 s, 17-20 s on two CPUs with both scenarios at once.
- **Not stuck at dawn.** Locally every step of GM-101 takes 1-3 s, spread evenly (opening a plain HTML tab: 1.0 s). On CI the 60 s simply run out at whatever step is running; "I sleep until dawn" is near the end.
- **The game screen saturates the page.** Measured with a throwaway probe on the idle dawn screen: the app alone draws at 60 fps; with the game open, 25 fps (17 fps on two CPUs, worst frame 100 ms). A phone-sized canvas (370x772 instead of 1260x828) does not reliably help.
- **The cost is the browser's drawing, not the game's code.** A 3 s CPU profile of the idle dawn screen: 96% native time, the game's and Phaser's JavaScript under 4%. The test browser has no GPU, so the WebGL canvas is drawn on the CPU, every frame, even when nothing moves.
- **Why that slows every step.** Each step waits on the page: a click waits for the element to stay still over animation frames, `view()` checks on every frame, and every `__gameState()` read needs the busy page thread. On a runner several times slower than this machine, each of those waits costs several times more.

Reduced motion is on (the default) and the speed is 1, so there are no title cards; this is not the title-card timing of issue #94, though it is likely the same family (a busy page on a slow runner).

## Plan

Each step answers one question with a number; we stop and decide when a number says the idea does not work.

1. **Measure on CI (one diagnostic run, not merged).** A draft PR whose Doomsday start step prints the frame rate and worst frame on the idle dawn screen, and the time of each GM-101 step. Question: is CI's frame rate low (expected: under 10 fps), and does the time per step follow it? If CI draws at a healthy rate, this plan is wrong and we stop and look again.
2. **Find the cheapest way to make drawing cheap in tests, locally first.** Candidates, each measured with the frame-rate probe on two CPUs, in this order:
   - a. Chromium flags for the test browser (`playwright.config.js` `launchOptions`): another software GL backend or GPU setting. Test-only, no app change.
   - b. Under the test hook only, Phaser draws at a lower frame limit, so the page thread is free between frames (engine `shell.js`, needs a version bump). The game logic still steps with real time, so outcomes do not change.
   - Not on the list: rendering only when something changes (a game behaviour change that needs its own Q&A), a smaller viewport (changes what the scenarios check), and raising the timeout with `$testInfo.slow()` (hides the cause; it may only be a stopgap if the author asks).
   Done when the idle dawn screen draws at 50 fps or more on two CPUs, and GM-101 takes under 10 s there.
3. **Confirm on CI** with the same diagnostics: GM-101 and GM-103 well under 30 s across two runs. Then remove the diagnostics and open the fix PR (one change).
4. **Unblock #115:** after the fix merges, #115 needs a fresh CI run on the new `main` (GitHub's "Update branch", with rebase).

## Out of scope

- Moving Doomsday Book onto the page clock the test owns (after the migration, as decided).
- Issue #94 (GM-106) itself, unless step 1 shows the same cause; then the fix may close it too.
