# Tests

Behaviour-driven scenarios for Nova Archive. They are written in Gherkin (Given / When / Then) so that the same files can be:

1. **Run by hand** by a person following the steps in a browser.
2. **Run by an AI** that drives a browser (for example with Playwright) and checks each step.
3. **Automated later** in CI on every pull request (see "Roadmap to CI").

Nothing here changes the app. The scenarios describe what the app does at version 17 and later; when behaviour changes, change the scenario in the same pull request.

## Layout

```
tests/
  README.md                 this file
  features/                 the scenarios, one file per area
    01-library-browsing.feature
    02-reading-status.feature
    03-ratings-and-notes.feature
    04-reading-lists.feature
    05-book-page.feature
    06-my-books.feature
    07-open-library.feature
    08-themes.feature
    09-persistence-and-sync.feature
    10-offline-and-updates.feature
    11-navigation-and-accessibility.feature
    12-data-integrity.feature
    13-games.feature        the shared game shell (each game's own scenarios: games/<slug>/tests/)
  fixtures/facts.json       numbers and example books taken from data.json (generated)
  fixtures.js               Playwright Test: the per-scenario browser context, mocks and viewport (`env`)
  steps/                    step code: *.py for pytest-bdd, *.js for Playwright Test (see "Automated runner")
  support/
    gen_facts.py            regenerates / verifies fixtures/facts.json
    serve.mjs               the Playwright Test web server (no-store caching, no dependencies)
    mocks/                  test doubles for Firebase and Open Library
```

`playwright.config.js`, `package.json` and `package-lock.json` sit at the repository root; `node_modules/` and the generated `.features-gen/` are ignored by git.

## Determinism rules

The scenarios are written so that two runs give the same result.

- **Start clean.** Every scenario starts from an empty browser profile: no local storage, no service worker (unless the scenario is tagged `@sw`), no cookies. "Given a fresh browser profile" means exactly that.
- **No real network services.** The app talks to three outside services. In tests they are always replaced:
  - Firebase (`www.gstatic.com/firebasejs/*` and `firebase-config.js`) by the files in `support/mocks/`. Without the mock `firebase-config.js` the app runs in "local only" mode, which is the default for most scenarios.
  - Open Library (`openlibrary.org`, `covers.openlibrary.org`) by canned answers from `support/mocks/openlibrary.json`.
  - Google Fonts (`fonts.googleapis.com`, `fonts.gstatic.com`): block them. Layout checks must not depend on the web font.
- **No clocks and no randomness in assertions.** Dates are asserted as "today" or relative days, never as fixed timestamps, unless the scenario sets the browser clock first (`Given the browser clock is set to ...`). The "Surprise me" button is random, so its scenarios assert properties (unread, matches filters) and not a specific book.
- **The data is real and fixed.** Scenarios use `data.json` as shipped. The numbers in the scenarios (for example 361 Hugo books) come from `fixtures/facts.json`. When the award data changes, regenerate the facts, then fix the scenarios. CI runs `python3 tests/support/gen_facts.py --check` so a data change cannot slip through without updating the tests.
- **Viewport.** Scenarios tagged `@mobile` use 390 x 844 (a phone). Scenarios tagged `@desktop` use 1280 x 800. Untagged scenarios must pass in both.
- **Reduced motion.** Run with `prefers-reduced-motion: reduce` so animations and smooth scrolling do not make assertions flaky.
- **No fixed waits in new steps.** `page.wait_for_timeout`, `page.waitForTimeout` and `time.sleep` pass on a fast machine and fail on a slow one (GM-59, GM-61). Wait for a condition instead (`expect(...)`, `page.wait_for_function`, `window.__gameState()`), and drive game time and randomness with `window.__gameTest`. On Playwright Test, a step that must let the app's own timers run takes over the page clock (`page.clock.install()`, then `page.clock.runFor(ms)`), as RL-44 does. A game listed in `CLOCKED` in `tests/steps/games.js` (*Spice Run* and *The Weight of the Living*, KAPLAY and Phaser) runs wholly on a page clock the test owns: `startPlaying` installs it and stops it at a fixed page time before Play, waits for the game's own "run under way" condition (listed with it in `CLOCKED`), and from then on game time moves only when a step advances it (`tick`, `frames`, `waitGame`, `phase`). The page draws no frames between steps, so a slow machine only makes each drawn frame take longer: the real time of a scenario is the frames it draws times their cost, and the test browser draws WebGL on the CPU (a Phaser title-card frame about 110 ms here), so keep the frame count low, for example with a higher test-hook speed. A step that steers the player then presses keys, advances the game a set time and reads the state, the same on every machine, instead of racing the running game. `support/check_waits.py` fails if the count of fixed waits grows; lower its `BASELINE` when you remove some.
- **Pinned tools.** `requirements.txt` and `package.json` (with `package-lock.json`) pin exact versions, and `.python-version` / `.nvmrc` set the Python and Node that CI uses.

## Tags

| Tag | Meaning |
|---|---|
| `@smoke` | Fast, essential. Run on every pull request. About a third of all scenarios. |
| `@regression` | Everything else. Run before merging to main (and nightly). |
| `@mobile`, `@desktop` | Needs that viewport. |
| `@firebase-mock` | Needs the Firebase mocks routed in. |
| `@ol-mock` | Needs the Open Library mocks routed in. |
| `@sw` | Needs the service worker enabled (not blocked). |
| `@manual` | Cannot be automated against mocks. Needs a real device, real Firebase or a human eye. |
| `@area-id` such as `@LIB-03` | Stable scenario id for reports and traceability. Never reuse an id. |

## Test hooks (selectors)

Scenarios talk about things a user sees. Automation maps them to these stable hooks.

| Thing | Hook |
|---|---|
| Header: read counter, total, progress bar | `#hudRead`, `#hudTotal`, `#hudBar` |
| Sync status (text is its accessible name) | `#sync`, `#syncTxt` |
| Theme button, sign-in/out button, back-to-top | `#themeBtn`, `#authBtn`, `#toTop` |
| Toast message | `#toastRoot .toast` |
| Tabs | `nav.tabs a[data-tab="library" \| "lists" \| "about"]`, count in `#listCount` |
| Now reading row and cards | `#nowReading`, `#nowReading .ncard` |
| Library filters | `#q`, `#result`, `#read`, `#decade`, `#source`, `#group`, `#sort`, `#awardPills .pill[data-aw]` |
| Result count, cards, group headings | `#count`, `#results .card`, `.group h2` |
| Card parts | `.card[data-id]`, `h3 a`, `.author`, `.badges .b`, `.rate .st` |
| Actions (buttons) | `[data-act="read"]`, `start`, `stop`, `finish`, `note`, `addlist`, `more`, `reset`, `surprise`, `addall`, `addbook`, `clearauthor` |
| Modal | `#ovRoot .modal` |
| Lists page | `#newListName`, `[data-act="newlist"]`, `.litem`, `#listName`, `#lsort`, `.item`, `[data-act="up" \| "down" \| "rm" \| "copylist" \| "dellist"]` |
| Book page | `.bpage`, `.bhead h2`, `#bookInfo`, `#pageNote`, `#pageFin`, `table.aw tbody tr`, `.sy`, `#cbT`, `#cbA`, `#cbY`, `#cbSave`, `#cbDel` |
| Games | `#gamesToggle` (About), `#bookGame`, `#playBtn`, `#bookBest` (book page); `#gameRoot[data-phase=start\|play\|paused\|over]`, `link[data-game-css]` (frame stylesheet), `.gframe`, `.gc`, `#gCanvas`, `#gPanel`, `#gScore`, `#gBest`, `#gFinal`, `[data-g="back" \| "pause"]`. Test hook `window.__gameTest = {seed, speed}`, state via `window.__gameState()` |
| Add-a-book dialog | `#abQ`, `#abRes`, `#abT`, `#abA`, `#abY`, `#abMsg`, `[data-act="absave"]` |
| Theme in effect | attribute `data-theme` on `<html>`; saved choice in local storage key `nova-theme` |
| Saved user data (local copy) | local storage key `nova-archive-v1` (JSON) |
| Fake cloud / fake sign-in | local storage keys `fake-fs`, `fake-auth` (only with the mocks) |

## Step glossary

Automation implements these once; features reuse them. Steps are written in plain language on purpose.

**Setup**
- `Given a fresh browser profile` : empty storage, service worker blocked, outside services blocked.
- `Given the app is open on the <tab> tab` : load `/#library`, `/#lists` or `/#about` and wait for the cards or the page.
- `Given Firebase is configured with the test double` : route the mock `firebase-config.js` and SDK files.
- `Given I am signed in as "<email>"` : set `fake-auth`, then load the app.
- `Given the cloud holds <something> for my account` : seed `fake-fs` for `users/u1`.
- `Given Open Library answers with "<fixture>"` : route the canned response.
- `Given the browser is offline` : switch the browser context offline.
- `Given the viewport is a phone` / `a desktop`.

**Actions** use the visible label: `When I tap "Mark read" on "Dune"`, `When I choose "Hugo" in the award filter`, `When I type "dune" in the search box`, `When I open the book page for "Dune"`.

**Assertions** use what is visible: `Then the result count is 361`, `Then "Dune" shows a "✓ Read" button`, `Then the sync status reads "Cloud synced"`, `Then the saved data contains ...` (reads the local copy or the fake cloud document).

## How to run

**By hand.** Serve the repository folder (for example `python3 -m http.server 8000`), open `http://localhost:8000/` in Chrome, and follow a scenario. For scenarios tagged `@firebase-mock` or `@ol-mock`, use the real services if you prefer, or skip them. Scenarios tagged `@manual` are meant for a person.

**By an AI with Playwright.** Give it this README and a feature file. It should serve the folder, create a fresh browser context per scenario, route the mocks as described, implement the glossary steps, and report pass or fail per scenario id.

## Automated runner

**Two runners for now.** The scenarios are moving from pytest-bdd to Playwright Test ([the plan](../plans/playwright-test-migration/map.md)). Each feature file runs on exactly one of them: the files listed in `PORTED` in `playwright.config.js` run on Playwright Test, and `tests/test_features.py` leaves them out of pytest; every other file runs on pytest-bdd. `tools/check.sh` runs both. Moved so far: every app feature, `01` to `12`, the shell, `13-games`, *Long Tour* (`games/forever-war`), *Icebreaker* (`games/neuromancer`), *The Weight of the Living* (`games/doomsday-book`) and *Spice Run* (`games/dune`): every feature file. pytest-bdd runs no scenario any more; its wiring goes in the next step of the plan.

**Playwright Test** (`@playwright/test` 1.63.0 with `playwright-bdd` 9.2.1, pinned in `package.json`). The same Gherkin files; one Playwright project per area (`app`, `shell`, `game-forever-war`, `game-neuromancer`, `game-doomsday-book` and `game-dune`), each loading only its own features and steps. `tests/fixtures.js` gives every scenario a fresh browser context with the mocks, and the viewport from `@mobile`; shared app steps are in `tests/steps/*.js` (`common.js` holds the helpers), each feature's own in `tests/steps/<area>.js`. The `shell` project loads only `common.js` and `games.js` (the shared game steps, and the helpers each game's steps import); a `game-<slug>` project loads those and the game's own `games/<slug>/tests/steps.js`. A step that plays a whole run calls `$testInfo.slow()`, which triples the 60-second scenario timeout. A ported step is deleted from the Python files in the same pull request, unless an unported feature still uses it. Step patterns are anchored regular expressions, and each step line must match exactly one of them (playwright-bdd refuses ambiguous steps); a `(\d+)` group arrives as a number, every other group as a string. `@manual` and `@wip` scenarios are left out; there are no retries, and a failure keeps its trace and screenshot in `test-results/`.

```
npm ci                                                      # once; agent sessions already have the browser in /opt/pw-browsers
npx playwright install chromium                             # elsewhere, the browser build the pin expects
npx bddgen && npx playwright test                           # every ported scenario (bddgen turns the features into tests)
npx bddgen && npx playwright test --grep @TH-05             # one scenario by id; --grep @smoke for the smoke set
npx playwright show-trace test-results/<test>/trace.zip     # look at a failure step by step
```

**pytest-bdd** and Playwright for Python (Chromium). No feature file runs on it any more. What is left until it is removed: `tests/steps/common.py`,
the browser, mocks and local web server in `tests/conftest.py`.

```
pip install -r tests/requirements.txt
python -m playwright install chromium
tools/check.sh                                              # what CI runs on a pull request: fast checks, then the affected scenarios
tools/check.sh full                                         # every scenario (what CI runs on main)
tools/check.sh fast                                         # browser-free checks only
python -m pytest tests -m "smoke and not manual" -n 4      # the CI "smoke" job
python -m pytest tests -m "not smoke and not manual and not wip" -n 4   # the CI "regression" job
python -m pytest tests -k "LIB-01 or dune"                  # a single scenario or topic
```

**Status.** Every feature file has step definitions and passes (01–13 and every game, all on Playwright Test). Only `@manual` scenarios (real device, real Firebase, human eye) and the two `@wip` ones (PW-05, PW-08) are skipped.

Run one feature file with its number: `python -m pytest tests -m f13`, one game with `-m game_dune` (slug, hyphens as underscores).
That is intentional: they are the backlog. To automate one, add the missing steps to `tests/steps/*.js` (a game's own: `games/<slug>/tests/steps.js`)
(reuse the existing ones where the wording matches) and, when it passes reliably, nothing else is needed:
CI selects by tag: every scenario that is not `@manual` or `@wip` runs on every pull request, split into the two jobs above.

CI (`.github/workflows/tests.yml`) runs on every pull request and every push to `main`:
two parallel jobs. On a pull request both run only the scenarios its changes can affect (next section); on `main` they run every scenario. **smoke**: facts check, repository checks, then the smoke scenarios (the fast gate).
**regression**: all remaining scenarios. The branch ruleset requires **tests / smoke**; add **tests / regression**
as a second required check to make the full suite a gate too.

## Affected scenarios

So that a change to one game does not run every game's scenarios, `tools/check.sh` asks `tools/affected.py` which scenarios
the branch's changes (since the merge base with `origin/main`, plus uncommitted files) can reach, and runs only those.
`python3 tools/affected.py --why` shows the choice file by file. With `--playwright` it prints the same choice as Playwright Test
runs: one line per project, followed by feature files when only those changed (a change to `08-themes.feature` runs that file only).

| Changed | Runs |
|---|---|
| Docs (`*.md`), `tools/`, the browser-free checks, `.claude/`, `.github/` | no browser scenarios (the fast checks still run) |
| `games/<slug>/…` | that game (`game_<slug>`) and the shell (`shell`, 13-games, which launches real games) |
| `games/catalog.js` | the shell (the game whose `game.json` changed adds its own) |
| `games/engine/`, `js/games.js`, `tests/steps/games.js` | the shell and every game (`f13`) |
| `tests/features/NN-….feature` | that feature (`fNN`) |
| other `tests/steps/`, `tests/fixtures/`, `tests/support/mocks/` | the app's features (`app`, 01-12) |
| `index.html`, `sw.js` with only the version bump | nothing (every game PR bumps them) |
| anything else: app code, CSS, data, `sw.js`, test wiring (`conftest.py`, `steps/common.py`, `fixtures.js`, `support/serve.mjs`, `playwright.config.js`, `package.json`, `package-lock.json`), `tools/affected.py`, a new top-level file | everything |

When in doubt it runs everything, and every push to `main` runs the full suite as the safety net. A new game needs no change here:
its folder name gives its marker. If a scenario depends on files outside its area, add the path rule in `tools/affected.py`
and a case in `tests/support/check_affected.py` (a fast check), in the same pull request.

Later: Firestore rules tests with the Firebase emulator (`@SY-30`) and visual snapshots per theme.

## Separation between games (decided 2026-12-13, not built yet)

Goal, in the author's words: "tests for one game not interfere another. changes on common parts should still run all affected tests."
Decided in the author's Q&A on 2026-12-13. **Build plan replaced on 2026-12-14:** the browser tests move to Playwright Test first ([the plan](../plans/playwright-test-migration/map.md)), which builds these goals in its own PRs; the three PRs below will not be built as written. Until then the sections above describe what runs today.

**What interferes today.** (1) The shell scenarios (13-games) play real games (Icebreaker, Spice Run for GM-92), and every game's PR runs them, so a broken Icebreaker fails a Dune PR. (2) Every game's `steps_<slug>.py` loads into one pytest session, visible to every scenario, so one game's step could silently replace another's. (3) CI has one smoke and one regression job, so one red game turns the whole job red. A browser crash leaking to later scenarios on the same worker is known but not addressed.

**Decisions.**
- **Common parts stay as they are** (table above): `games/engine/`, `js/games.js` and `tests/steps/games.py` run the shell and every game; app code, CSS, data, `conftest.py` and `steps/common.py` run everything; `main` runs everything.
- **Step isolation.** Each game gets its own test module and `conftest.py` in `games/<slug>/tests/`, so its steps reach only its own scenarios. Shared game steps stay in `tests/steps/games.py`; shared fixtures (browser, server, `env`) stay in `tests/conftest.py`.
- **Test games for the shell.** The shell scenarios stop playing real games. They play test games: tiny fake games that exist only for tests, in `tests/fixtures/games/`, never listed in the shipped catalog. While a shell scenario runs, the tests serve a catalog that lists only the test games, each on a book that has no real game, named once in the shell steps (the scenarios no longer name Icebreaker or Spice Run).
  - Two of them: one on KAPLAY and one on Phaser, so the shell is checked on both renderers (GM-92 moves to the KAPLAY one); one `beta` and one `released` (GM-23, GM-24).
  - Contents, no more than the shell scenarios need: some text on screen, a tap adds a point, a run can be ended on command, one sound, one vibration, one setting. They grow only when a new shell scenario needs something.
  - A change inside one game's folder then runs only that game's scenarios (`game_<slug>`); the shell runs when the shell or a test game changes.
- **Proof a real game still launches.** Each game's own `@smoke` scenario that starts a run. A repo check fails when a game package has no `@smoke` scenario.
- **CI per area.** One job per affected area: `tests / app`, `tests / shell`, `tests / game-<slug>`; each runs its smoke, then its regression scenarios. A pull request runs only the affected areas, `main` runs all of them. A gather job, **`tests / gate`**, passes only when every job that ran passed; it becomes the one required check, so regression gates merges too. The author switches the branch ruleset from `tests / smoke` to `tests / gate` once, when that PR merges.
- **One game locally.** `tools/check.sh game <slug>` runs that game's sim tests and scenarios; `tools/check.sh` with no argument keeps running what the change affects.

**Build order, three PRs, each in a fresh session (ask the author before coding):**
1. Each game's own test module and `conftest.py` (step isolation).
2. The two test games, the shell scenarios moved onto them, `tools/affected.py` and `check_affected.py` updated, and the repo check for a `@smoke` scenario per game.
3. Per-area CI jobs, `tests / gate`, and `tools/check.sh game <slug>`.

## Writing new scenarios

- One behaviour per scenario. Give it an id tag, and `@smoke` only if it is essential.
- Describe what a user sees, not how the code works.
- Prefer a `Scenario Outline` with an `Examples` table over copy and paste.
- If a number comes from the data, put it in `gen_facts.py` first.
- When a bug is fixed, add the scenario that would have caught it.

## Browser-free checks

`python3 tests/support/check_repo.py` implements the scenarios in `12-data-integrity.feature`
(plus the version/precache consistency in `10-offline-and-updates.feature` PW-11) and the repo rules for games: DI-17 (layering, `games/README.md` 4.0), DI-18 (the catalog and each package's files) and DI-19 (a game's `sim/` stays plain JavaScript).
`python3 tests/support/gen_facts.py --check` confirms `tests/fixtures/facts.json` matches `data.json`.
`check_waits.py` is the fixed-wait ratchet (both languages). `check_affected.py` pins the scenario selection rules of `tools/affected.py`. `check_bump.py [BASE]` fails when a branch changes served files without a version bump,
and `check_commits.py [BASE]` rejects merge commits, leftover fixup/WIP commits and subjects outside the house style (BASE defaults to `origin/main`;
the CI job **tests / conventions** runs both against the PR base).
All exit non-zero on failure and need no browser; `tools/check.sh fast` runs them all, and they are the first CI step.

**Simulation tests in Node.** A game that splits its rules into `games/<slug>/sim/` tests them in `games/<slug>/tests/sim/*.test.js` with Node's own runner (`node --test`, Node from `.nvmrc`, no dependencies). `tools/check.sh` (every mode but `regression`) runs them for each game changed since the base, and for every game with `full`. Rules and logic only, never tuning values.
