# Move the browser tests to Playwright Test

## Destination

Every browser scenario (`tests/features/*.feature` and `games/<slug>/tests/*.feature`) runs on Playwright Test (the JavaScript runner, `@playwright/test`) instead of pytest-bdd, with the same scenario ids, the same Gherkin files and the same rules (`CLAUDE.md` Tests, `games/README.md` 9.1). The Python step code, `tests/conftest.py`, `tests/test_features.py`, `tests/pytest.ini` and the pytest lines of `tests/requirements.txt` are gone. `tools/check.sh`, `tools/affected.py` and CI run the new runner. One game's steps reach only that game's scenarios, and CI runs one job per area behind a single required check.

## Notes

- Asked for by the author on 2026-12-13, after the step-isolation snag in [Separation between games](../../tests/README.md#separation-between-games-decided-2026-12-13-not-built-yet): the author chose to move to Playwright Test rather than patch pytest-bdd.
- Read first: `tests/README.md` (all of it), `games/README.md` 9.1, `CLAUDE.md` Tests and Done means, `tools/affected.py`, `tools/check.sh`, `.github/workflows/tests.yml`.
- Where we start (2026-12-13): 322 scenarios in 17 feature files (13 app/shell, 4 games); 5,641 lines of Python step code and wiring; 148 fixed waits (`check_waits.py` baseline); 57 `@smoke`; tags `@mobile`, `@desktop`, `@firebase-mock`, `@ol-mock`, `@sw`, `@manual`, `@wip`; pytest 9.1.1, pytest-bdd 9.0.1, Playwright for Python 1.63.0, pytest-xdist; Node 20 (`.nvmrc`) already in CI for the games' `sim/` tests.
- What does **not** move: the browser-free checks stay in Python (`check_repo.py`, `gen_facts.py`, `check_bump.py`, `check_commits.py`, `check_affected.py`, `check_waits.py`), and the games' `sim/` tests stay on `node --test`. The app itself does not change: the test hooks (`window.__gameTest`, `window.__gameState()`, the selectors in `tests/README.md`) stay as they are. No version bump is needed, because nothing the app serves changes.
- Tools (decided, see [decisions](decisions.md)): `@playwright/test` 1.63.0 and `playwright-bdd` 9.2.1. Changing the pins later happens in its own PR (`CLAUDE.md`).
- What the move gives us: the same language as the app and games; built-in **projects** (one per area), which give step isolation and per-area CI without custom code; traces, an HTML report and screenshots on failure (would have helped with the GM-106 first-dawn timeout, issue #94); auto-waiting assertions everywhere.
- What it costs: rewriting ~5,600 lines of step code; for a while two runners side by side; new install steps in CI and in the session start hook; updating the docs, skills and permissions that name pytest.
- You cannot judge fun or feel; this effort changes no game behaviour, so no playtest is needed. A scenario that fails after porting is a porting bug until shown otherwise; never weaken it to get green.

## Effect on the earlier separation plan

The three PRs in `tests/README.md` "Separation between games" are replaced (its goals and decisions still stand):
1. **Step isolation**: dropped as a pytest change; one Playwright project per area gives it.
2. **Test games for the shell**: still wanted; the last PR of this effort.
3. **CI per area and `tests / gate`**: built on the new runner.

## Order of work

Each step is its own PR, each in a fresh session; ask the author before coding.

1. **Skeleton**: `package.json` with the pins, `playwright.config.js`, `tests/fixtures.js`, `tests/support/serve.mjs`, `08-themes.feature` ported, `tools/check.sh` running both runners, `check_waits.py` counting both languages.
2. **App features**, four PRs: 01, 02, 03; then 04, 06; then 05, 07, 11; then 09, 10, 12.
3. **The shell** (13-games) and the shared game steps (`tests/steps/games.js`).
4. **One PR per game**: Forever War, Neuromancer, Doomsday Book, then Dune (the largest).
5. **Remove pytest**: the Python wiring, `pytest.ini`, the pytest pins.
6. **Per-area CI jobs and `tests / gate`** (the author switches the branch ruleset once), plus `tools/check.sh game <slug>`.
7. **Test games for the shell.**

## Decisions so far

<!-- the index: one line per resolved ticket, enough to judge relevance, then open the link for the detail -->

- Move to Playwright Test (author, 2026-12-13): "i want a plan for migration to playwright test".
- [Decisions from the author's Q&A](decisions.md) (2026-12-13/14, 16 questions, all recommendations accepted): keep Gherkin with playwright-bdd 9.2.1 and `@playwright/test` 1.63.0 (the browser sessions already have); plain JavaScript; `package.json` at the root; steps in `tests/steps/` and `games/<slug>/tests/steps.js`; one project per area (`app`, `shell`, `game-<slug>`); one `tests/fixtures.js` with mocks and viewport from tags; a Node test server; `affected.py` keeps file-level selection; 0 retries, traces on failure; one runner per scenario during the move; easy fixed waits replaced while porting; docs move with the code; skeleton ports 08 Themes; app features in four PRs.

## Not yet specified

- **Spice Run's steps race the game (found 2026-12-14 while porting, branch `tests-pw-dune`; open, for the author).** Most Spice Run scenarios steer the player in a loop: read `__gameState()`, press keys, wait, read again, while the game runs in real time. Each call into the page took 100 to 400 ms on a loaded 4-core machine, and the player keeps moving meanwhile, so the outcome depends on machine speed: a walk circles a spice without ever reaching the 15-unit pick-up range, the storm wins, a 3-second ride ends before it is read. The Python steps have the same design and pass by timing luck (on `main`, pytest passed all 46 with 2 workers here); the known flaky scenarios (GM-16, GM-74, GM-106) are that luck running out. The port so far is one-for-one with tuned walking (held keys, one-frame taps for the last 30 units, one-frame card taps); its full runs went 29, 41, 37, 41 and 45 passing of 46 as the walking changed, and the last change (tap zone 40 to 30) has not had a full run. Tuning waits only moves the race around.
  - Proposed: the test owns game time. Then "walk to the spice" is: press keys, advance the game a set number of steps, read the state, the same on every machine. Two ways: (a) Playwright's page clock (`page.clock.install()`, `runFor(ms)`, as RL-44 does), which fakes `requestAnimationFrame`, `performance.now` and timers, no app change, but whether KAPLAY's loop runs on it is unchecked (next: a throwaway spike); (b) a step hook in the game's test mode (`__gameTest.manual`, `window.__gameStep(n)`), certain to work but it changes engine or game code, against "the app does not change" above, so it needs the author's decision and its own Q&A.
  - Spike for (a), 2026-12-14 (throwaway script, not committed): **KAPLAY's loop runs on the page clock, and the run comes out the same every time.** With the clock paused, the game's `t` stayed put through 1.5 s of real waiting; `runFor(1000)` moved it about 2.9 s at speed 3. A fixed key script (right 400 ms, up 300 ms, idle 2 s, left 250 ms of page time, seed 7, speed 3) ended in the same state, player, worm, storm and `t` alike, in 4 of 4 runs on an idle machine and 3 of 3 with 8 busy loops on 4 cores; only the real time grew (about 1.2 s per 1 s of page time under load). No page errors.
    - Condition 1, a fixed page time before Play: KAPLAY's `maxFPS: 60` gathers frame time and updates only past 1/60 s, so with the fake clock's 16 ms frames it updates every other frame, and which frames depends on the page time KAPLAY starts at. What worked: `page.clock.install({time})` and pause it before loading; while waiting for the app, advance it in 16 ms steps; `pauseAt(<fixed time>)` before tapping Play; wait for the start screen in real time only (the clock stays put); tap Start; from then on, only `runFor(ms)`.
    - Condition 2: `frames(env, n)` (tests/steps/games.js) waits on `requestAnimationFrame`, which never fires while the clock is paused, and a `waitForFunction` on the game state never sees the game move. Steps then read: press keys, `runFor(ms)`, read the state.
  - Longer term: rule checks (rocks, device, waves, visions) belong in Node simulation tests like Doomsday Book's `sim/`, which needs Spice Run's logic split out of `game.js`: a separate game change.
  - Until decided: `tests-pw-dune` is not ready to merge; pytest no longer runs Spice Run on that branch.

## Out of scope

<!-- work ruled beyond the destination; never graduates -->
- Moving the browser-free Python checks or the games' `node --test` sim tests to another tool.
- Visual snapshot tests and other browsers (Firefox, WebKit): possible later on the new runner, a separate effort.
- Changing any scenario's behaviour or wording beyond what porting needs.
