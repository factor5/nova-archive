# Decisions from the author's Q&A

Type: grilling
Status: resolved

Three rounds, 2026-12-13 and 2026-12-14. The author accepted every recommendation ("yes all" each round). Questions 1–10 were round 1, 11–15 round 2, 16 round 3.

## Facts looked up before deciding

- Agent cloud sessions cannot download browsers: the Playwright download hosts are blocked by the session's network policy.
- Sessions ship Playwright for JavaScript 1.63.0 with Chromium build 1243 in `/opt/pw-browsers`. That is the build Playwright for Python 1.63.0 (today's pin) uses; Playwright 1.65 needs build 1254.
- playwright-bdd 9.2.1 needs Node ≥ 20 (`.nvmrc` is 20) and `@playwright/test` ≥ 1.44, and lets each Playwright project list its own feature and step files.

## Runner and tools

1. **Keep Gherkin.** The `.feature` files stay the scenarios, run with playwright-bdd; scenario ids do not move; only step code is rewritten.
2. **Plain JavaScript** ES modules for steps and setup, JSDoc only where a shape is not obvious. No TypeScript.
3. **`package.json` and `package-lock.json` at the repo root**, `node_modules/` in `.gitignore`. Pages serving `package.json` is harmless, and it is not a served change for the version bump.
4. **Pins:** `@playwright/test` 1.63.0 (the same browser build as today and as agent sessions) and `playwright-bdd` 9.2.1. Upgrades come later, in their own PR.
5. **Browser:** agent sessions use their installed Chromium; CI installs the same build with `npx playwright install --with-deps chromium`. No environment change.

## Layout

6. **Steps:** shared app steps in `tests/steps/*.js`, shared game steps in `tests/steps/games.js`, each game's steps in `games/<slug>/tests/steps.js`.
7. **One Playwright project per area:** `app`, `shell`, `game-<slug>`. Each project loads only its own features and the shared steps it needs, so one game's steps never reach another game's scenarios. This replaces the earlier pytest step-isolation PR. playwright-bdd's generated tests go in `.features-gen/`, ignored by git.
8. **One `tests/fixtures.js`** replaces the `Env` class: a fresh browser context per scenario, the Firebase, Open Library and font mocks switched by the same tags as today, console errors collected, and the viewport taken from `@mobile` / `@desktop`. No separate viewport projects.
9. **Test server:** `tests/support/serve.mjs`, a dependency-free Node static server sending `Cache-Control: no-store`, started by Playwright's `webServer`.

## Selection and CI

10. **`tools/affected.py` keeps today's detail:** it prints the projects to run, and the changed feature files when only a feature file changed (a change to `05-book-page.feature` runs that file only). `tools/check.sh` calls `npx playwright test` with them, `@smoke` or not `@smoke` as today, skipping `@manual` and `@wip`. `tests/support/check_affected.py` keeps its cases, rewritten for the new output.
11. **CI:** 0 retries; trace, screenshot and HTML report kept for failed scenarios only and uploaded as an artifact when a job fails. One job per area plus `tests / gate`, as decided on 2026-12-13 (`tests/README.md`).

## How the move runs

12. **One runner per scenario.** When a scenario is ported, its Python steps are deleted in the same PR; `tools/check.sh` runs both runners until pytest is removed, and no area is ever unrun. A step used by a ported and an unported feature exists in both languages until the last feature using it is ported; its Python copy goes in that PR.
13. **Fixed waits:** replace a fixed wait with a condition whenever it is easy, in the PR that ports it, and lower the baseline; the PR lists the hard ones it kept. `check_waits.py` counts both languages (`waitForTimeout` as well as `wait_for_timeout` and `time.sleep`).
14. **Docs move with the code.** Each PR updates the docs, skills (`tdd`, `implement`), `.claude/settings.json` permissions and `.claude/hooks/session_start.sh` that its change makes wrong. No cleanup PR at the end.
15. **The skeleton ports `08-themes.feature`** (9 scenarios, 156 lines of steps, no game code).
16. **The app features follow in four PRs**, grouped by shared steps: (1) 01, 02, 03; (2) 04, 06; (3) 05, 07, 11; (4) 09, 10, 12.

The test games for the shell come last, after pytest is gone and CI is split (question 8 in round 1).
