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
7. **Test games for the shell.** (built 2026-12-15; the last step)

## Decisions so far

<!-- the index: one line per resolved ticket, enough to judge relevance, then open the link for the detail -->

- Move to Playwright Test (author, 2026-12-13): "i want a plan for migration to playwright test".
- [Decisions from the author's Q&A](decisions.md) (2026-12-13/14, 16 questions, all recommendations accepted): keep Gherkin with playwright-bdd 9.2.1 and `@playwright/test` 1.63.0 (the browser sessions already have); plain JavaScript; `package.json` at the root; steps in `tests/steps/` and `games/<slug>/tests/steps.js`; one project per area (`app`, `shell`, `game-<slug>`); one `tests/fixtures.js` with mocks and viewport from tags; a Node test server; `affected.py` keeps file-level selection; 0 retries, traces on failure; one runner per scenario during the move; easy fixed waits replaced while porting; docs move with the code; skeleton ports 08 Themes; app features in four PRs.
- **Spice Run's steps race the game** (found 2026-12-14 while porting): most Spice Run scenarios steer the player in a loop (read `__gameState()`, press keys, read again) while the game runs in real time, so the outcome depended on machine speed (the known flaky GM-16, GM-74 and similar). The author chose a page clock the test owns (Playwright's `page.clock`, no app change) over a step hook in the game's test mode. A throwaway spike showed KAPLAY's loop runs on Playwright's page clock and a fixed key script ends in the same state every run, idle or loaded, given two conditions: a fixed page time before Play (KAPLAY's `maxFPS: 60` updates on every other 16 ms fake frame, which ones depending on the start time), and steps that advance the clock instead of waiting on `requestAnimationFrame` or `waitForFunction`. Built in the Spice Run port (`CLOCKED`, `tick`, `waitGame` in `tests/steps/games.js`; `tests/README.md` Determinism rules). Other games may move to the same clock later, after this effort (author: "they are not so flaky, so we must finish this migration first and then will see").
  - Longer term: rule checks (rocks, device, waves, visions) belong in Node simulation tests like Doomsday Book's `sim/`, which needs Spice Run's logic split out of `game.js`: a separate game change.

- **Removing pytest** (step 5, 2026-12-14): `tests/requirements.txt` went whole, not only its pytest lines, because nothing else used Playwright for Python and the browser-free checks need only the standard library. With one runner, `PORTED` in `playwright.config.js` became `FEATURES`, and `check_affected.py` fails when a feature file on disk is not listed there exactly once, under its project (otherwise a new feature file would never run). `tests/steps/common.js` now selects every project, since every project loads it.

- **Per-area CI** (step 6, 2026-12-15): a `checks` job runs `tools/check.sh fast` and prints the affected projects as JSON (`tools/affected.py --json`); a matrix job named after each project runs `tools/check.sh area <project>` (its affected smoke, then regression scenarios); `gate` fails when any job failed or was cancelled, or `checks` did not pass, and passes over skipped jobs (conventions on `main`, areas a change does not reach). The bump and commit checks stay in `conventions`. `tools/check.sh game <slug>` runs that game's sim tests and every scenario of its project, whatever changed. The author switches the ruleset's required check from `tests / smoke` to `tests / gate`: the PR that adds it no longer reports `tests / smoke`, so the switch comes before its merge.

- **Test games for the shell** (step 7, 2026-12-15): `tests/fixtures/games/test-kaplay` (beta, KAPLAY, on *Rendezvous with Rama*) and `test-phaser` (released, Phaser, on *Ringworld*). The shell steps serve a catalog listing only them and answer `games/<slug>/…` from that folder (`page.route`, no app change). Choices made in the build, within the 2026-12-13 decisions: the beta one is on KAPLAY, because most shell scenarios need a beta game and GM-92 needs KAPLAY; GM-04 (Play opens the game screen) and GM-07 (pause, resume, restart) became outlines that run on both, so Phaser is checked beyond GM-24; the scenarios name the games by status ("the beta test game"), the books stand only in the test games' `game.json`. A run ends with the key X. No game setting: no shell scenario needs one (GM-44 checks that a game without settings offers only Sound and Vibration), so per "they grow only when a shell scenario needs something" it was left out. `games/<slug>/` now selects only that game; `games/catalog.js` selects `01-library-browsing.feature` ("Books with a game" counts released games); `tests/fixtures/games/` selects the shell. Repo check DI-20: each game has a `@smoke` scenario; a test game keeps its folder as slug, no real game's slug, a known book with no real game, and imports nothing.

## Not yet specified

- Nothing open.

## Out of scope

<!-- work ruled beyond the destination; never graduates -->
- Moving the browser-free Python checks or the games' `node --test` sim tests to another tool.
- Visual snapshot tests and other browsers (Firefox, WebKit): possible later on the new runner, a separate effort.
- Changing any scenario's behaviour or wording beyond what porting needs.
