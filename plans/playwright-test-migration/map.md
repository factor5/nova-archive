# Move the browser tests to Playwright Test

## Destination

Every browser scenario (`tests/features/*.feature` and `games/<slug>/tests/*.feature`) runs on Playwright Test (the JavaScript runner, `@playwright/test`) instead of pytest-bdd, with the same scenario ids, the same Gherkin files and the same rules (`CLAUDE.md` Tests, `games/README.md` 9.1). The Python step code, `tests/conftest.py`, `tests/test_features.py`, `tests/pytest.ini` and the pytest lines of `tests/requirements.txt` are gone. `tools/check.sh`, `tools/affected.py` and CI run the new runner. One game's steps reach only that game's scenarios, and CI runs one job per area behind a single required check.

## Notes

- Asked for by the author on 2026-12-13, after the step-isolation snag in [Separation between games](../../tests/README.md#separation-between-games-decided-2026-12-13-not-built-yet): the author chose to move to Playwright Test rather than patch pytest-bdd.
- Read first: `tests/README.md` (all of it), `games/README.md` 9.1, `CLAUDE.md` Tests and Done means, `tools/affected.py`, `tools/check.sh`, `.github/workflows/tests.yml`.
- Where we start (2026-12-13): 322 scenarios in 17 feature files (13 app/shell, 4 games); 5,641 lines of Python step code and wiring; 148 fixed waits (`check_waits.py` baseline); 57 `@smoke`; tags `@mobile`, `@desktop`, `@firebase-mock`, `@ol-mock`, `@sw`, `@manual`, `@wip`; pytest 9.1.1, pytest-bdd 9.0.1, Playwright for Python 1.63.0, pytest-xdist; Node 20 (`.nvmrc`) already in CI for the games' `sim/` tests.
- What does **not** move: the browser-free checks stay in Python (`check_repo.py`, `gen_facts.py`, `check_bump.py`, `check_commits.py`, `check_affected.py`, `check_waits.py`), and the games' `sim/` tests stay on `node --test`. The app itself does not change: the test hooks (`window.__gameTest`, `window.__gameState()`, the selectors in `tests/README.md`) stay as they are. No version bump is needed, because nothing the app serves changes.
- Candidate tools (to confirm in the tickets): `@playwright/test` and `playwright-bdd` 9.x (keeps the `.feature` files, turns each into a Playwright test; needs Node ≥ 20 and `@playwright/test` ≥ 1.44). Pin exact versions released at least two weeks earlier; changing them later still happens in its own PR (`CLAUDE.md`).
- What the move gives us: the same language as the app and games; built-in **projects** (one per area), which give step isolation and per-area CI without custom code; traces, an HTML report and screenshots on failure (would have helped with the GM-106 first-dawn timeout, issue #94); auto-waiting assertions everywhere.
- What it costs: rewriting ~5,600 lines of step code; for a while two runners side by side; new install steps in CI and in the session start hook; updating the docs, skills and permissions that name pytest.
- You cannot judge fun or feel; this effort changes no game behaviour, so no playtest is needed. A scenario that fails after porting is a porting bug until shown otherwise; never weaken it to get green.

## Effect on the earlier separation plan

The three PRs in `tests/README.md` "Separation between games" are replaced:
1. **Step isolation**: dropped as a pytest change; it comes from per-area projects in the new runner (ticket 03).
2. **Test games for the shell**: still wanted and runner-independent; built after the shell has moved (ticket 08).
3. **CI per area and `tests / gate`**: built in the new runner (ticket 07).

The `tests/README.md` section is updated when ticket 01 is resolved, so it no longer says those three PRs are next.

## Proposed order of work (each step its own PR, each in a fresh session; ask the author before coding)

1. **Skeleton**: `package.json` with pinned versions, `playwright.config`, shared fixtures (fresh context, mocks, web server, viewports, console errors), one small app feature ported end to end, `tools/check.sh` running both runners. Both runners stay green.
2. **App features**, a few files per PR (for example 01–04, 05–08, 09–12). Each PR deletes the Python steps it replaces and lowers the fixed-wait baseline.
3. **The shell** (13-games) and the shared game steps (`tests/steps/games.py`).
4. **One PR per game**: Forever War, Neuromancer, Doomsday Book, then Dune (the largest, ~1,200 lines).
5. **Remove pytest**: delete the Python wiring, `pytest.ini`, the pytest pins; `tools/affected.py` speaks projects and tags only.
6. **Per-area CI jobs and `tests / gate`** (the author switches the branch ruleset once), plus `tools/check.sh game <slug>`.
7. **Test games for the shell** (the earlier PR 2, now on the new runner).

## Decisions so far

<!-- the index: one line per resolved ticket, enough to judge relevance, then open the link for the detail -->

- Move to Playwright Test (author, 2026-12-13): "i want a plan for migration to playwright test".

## Not yet specified

<!-- each ticket: a question for the author, with the agent's recommendation; resolved ones move to "Decisions so far" with a file of their own -->

1. **Gherkin or plain specs.** Keep the `.feature` files with playwright-bdd, or rewrite the scenarios as plain `test()` code? *Recommendation:* keep Gherkin. The scenarios are the spec you read and can follow by hand, the ids stay put, and only the step code is rewritten.
2. **JavaScript or TypeScript** for the step code. *Recommendation:* plain JavaScript ES modules, like the rest of the repo (no build step); add JSDoc only where it helps.
3. **Where steps live, and how a game's steps are kept to its own scenarios.** *Recommendation:* shared app steps in `tests/steps/*.js`, shared game steps in `tests/steps/games.js`, each game's steps in `games/<slug>/tests/steps.js`; one Playwright project per area (`app`, `shell`, `game-<slug>`), each project loading only its own features and steps.
4. **Where `package.json` and `node_modules` live.** At the repo root (simplest for `npx playwright test`; GitHub Pages also serves `package.json`, which is harmless) or in `tests/`? *Recommendation:* the repo root, with `node_modules/` in `.gitignore` and `package-lock.json` committed.
5. **Tags and selection.** Gherkin tags become Playwright tags (`@smoke`, `@mobile`, …); areas become projects. `tools/affected.py` prints projects plus a tag filter instead of a pytest `-m` expression; `check_affected.py` follows. *Recommendation:* as described, and `@manual` and `@wip` scenarios skipped by tag, as today.
6. **Running both side by side.** During steps 1–4 a scenario runs on exactly one runner: once ported, its Python steps are deleted in the same PR, and pytest no longer collects it. `check_waits.py` counts fixed waits in both (`waitForTimeout` as well as `wait_for_timeout` and `time.sleep`). *Recommendation:* as described; no area is ever unrun.
7. **CI shape.** One job per area plus `tests / gate` (as decided on 2026-12-13), the Chromium install cached, the HTML report and traces uploaded as an artifact when a job fails. Retries: *recommendation* 0, so a flaky scenario stays visible, and traces kept for failures only (`retain-on-failure`).
8. **Test games for the shell** (decided on 2026-12-13): unchanged in substance; confirm they come after the shell has moved, not before.
9. **Fixed waits while porting.** Port each step one-for-one, or replace a fixed wait with a condition whenever it is easy? *Recommendation:* replace when easy, in the same PR, and lower the baseline; leave the hard ones as they are and say so in the PR.
10. **Browser in agent sessions.** The cloud sessions ship a Chromium for Playwright for Python 1.63. The JS runner may want a different build. *Recommendation:* the session start hook runs `npx playwright install chromium` (pinned version), and the config falls back to an installed browser only if that fails.
11. **Docs, skills and permissions.** `CLAUDE.md` (Tests), `tests/README.md`, `games/README.md` 9.1, each game's README test section, the `tdd` and `implement` skills, `.claude/settings.json` permissions (`npx playwright test …`) and `.claude/hooks/session_start.sh` change with the PR that changes the behaviour, not in a separate sweep.

## Out of scope

<!-- work ruled beyond the destination; never graduates -->
- Moving the browser-free Python checks or the games' `node --test` sim tests to another tool.
- Visual snapshot tests and other browsers (Firefox, WebKit): possible later on the new runner, a separate effort.
- Changing any scenario's behaviour or wording beyond what porting needs.
