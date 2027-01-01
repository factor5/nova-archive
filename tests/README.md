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
  fixtures/games/           the shell's two test games, never shipped (fixtures/games/README.md)
  fixtures.js               Playwright Test: the per-scenario browser context, mocks and viewport (`env`)
  steps/                    step code for Playwright Test (see "Automated runner")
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
- **Viewport.** Scenarios tagged `@mobile` use 390 x 844 (a phone). Scenarios tagged `@desktop` use 1280 x 800. Untagged scenarios must pass in both. One exception: *Spice Run*'s feature is tagged `@mobile` as a whole (approved by the author, 2026-12-24): a game made for the phone, whose full-screen sand costs every frame in the test browser's software WebGL, so its scenarios run in the phone window only (`games/dune/README.md` section 8).
- **Reduced motion.** Run with `prefers-reduced-motion: reduce` so animations and smooth scrolling do not make assertions flaky.
- **No fixed waits in new steps.** `page.wait_for_timeout`, `page.waitForTimeout` and `time.sleep` pass on a fast machine and fail on a slow one (GM-59, GM-61). Wait for a condition instead (`expect(...)`, `page.wait_for_function`, `window.__gameState()`), and drive game time and randomness with `window.__gameTest`. On Playwright Test, a step that must let the app's own timers run takes over the page clock (`page.clock.install()`, then `page.clock.runFor(ms)`), as RL-44 does. A game listed in `CLOCKED` in `tests/steps/games.js` (*Spice Run*, *Long Tour*, *Icebreaker*, *The Weight of the Living* and *Wildward*, all on Phaser) runs wholly on a page clock the test owns: `startPlaying` installs it and stops it at a fixed page time before Play, waits for the game's own "run under way" condition (listed with it in `CLOCKED`), and from then on game time moves only when a step advances it (`tick`, `frames`, `waitGame`, `phase`). The page draws no frames between steps, so a slow machine only makes each drawn frame take longer: the real time of a scenario is the frames it draws times their cost, and the test browser draws WebGL on the CPU (a Phaser title-card frame about 110 ms here), so keep the frame count low, for example with a higher test-hook speed (*Long Tour*'s "fast" runs at 30, not the usual 3; `FAST` in `tests/steps/games.js`). A game's own test-only options under the hook (passed to it as `test`) are in `GAME_OPTS` there: *Long Tour*'s hit-stop on a kill is off, so its scenarios keep their timings. A step that steers the player then presses keys, advances the game a set time and reads the state, the same on every machine, instead of racing the running game. `support/check_waits.py` fails if the count of fixed waits grows; lower its `BASELINE` when you remove some.
- **Pinned tools.** `package.json` (with `package-lock.json`) pins exact versions, and `.python-version` / `.nvmrc` set the Python (for the browser-free checks, standard library only) and Node that CI uses.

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
| Tabs | `nav.tabs a[data-tab="library" \| "lists" \| "games" \| "about"]`, count in `#listCount` |
| Now reading row and cards | `#nowReading`, `#nowReading .ncard` |
| Library filters | `#q`, `#result`, `#read`, `#decade`, `#source`, `#group`, `#sort`, `#awardPills .pill[data-aw]` |
| Result count, cards, group headings | `#count`, `#results .card`, `.group h2` |
| Card parts | `.card[data-id]`, `h3 a`, `.author`, `.badges .b`, `.rate .st` |
| Actions (buttons) | `[data-act="read"]`, `start`, `stop`, `finish`, `note`, `addlist`, `more`, `reset`, `surprise`, `addall`, `addbook`, `clearauthor` |
| Modal | `#ovRoot .modal` |
| Lists page | `#newListName`, `[data-act="newlist"]`, `.litem`, `#listName`, `#lsort`, `.item`, `[data-act="up" \| "down" \| "rm" \| "copylist" \| "dellist"]` |
| Book page | `.bpage`, `.bhead h2`, `#bookInfo`, `#pageNote`, `#pageFin`, `table.aw tbody tr`, `.sy`, `#cbT`, `#cbA`, `#cbY`, `#cbSave`, `#cbDel` |
| Games | `#gameList .gamecard[data-game]`, `.gbest`, `.gbeta`, `[data-play]` (Games tab); `#gamesToggle` (About), `#bookGame`, `#playBtn`, `#bookBest` (book page); `#gameRoot[data-phase=start\|play\|paused\|over]`, `link[data-game-css]` (frame stylesheet), `.gframe`, `.gc`, `#gCanvas`, `#gPanel`, `#gScore`, `#gBest`, `#gFinal`, `[data-g="back" \| "pause"]`. Test hook `window.__gameTest = {seed, speed}`, state via `window.__gameState()` |
| Add-a-book dialog | `#abQ`, `#abRes`, `#abT`, `#abA`, `#abY`, `#abMsg`, `[data-act="absave"]` |
| Theme in effect | attribute `data-theme` on `<html>`; saved choice in local storage key `nova-theme` |
| Saved user data (local copy) | local storage key `nova-archive-v1` (JSON) |
| Fake cloud / fake sign-in | local storage keys `fake-fs`, `fake-auth` (only with the mocks) |

## Step glossary

Automation implements these once; features reuse them. Steps are written in plain language on purpose.

**Setup**
- `Given a fresh browser profile` : empty storage, service worker blocked, outside services blocked.
- `Given the app is open on the <tab> tab` : load `/#library`, `/#lists`, `/#games` or `/#about` and wait for the cards or the page.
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

Every scenario runs on Playwright Test; the move from pytest-bdd ([the plan](../plans/playwright-test-migration/map.md)) removed the Python runner on 2026-12-14. Each feature file is listed once, under its project, in `FEATURES` in `playwright.config.js`; `check_affected.py` fails when one is missing, so a new feature file (or a new game's) must be added there.

**Playwright Test** (`@playwright/test` 1.63.0 with `playwright-bdd` 9.2.1, pinned in `package.json`). The same Gherkin files; one Playwright project per area (`app`, `shell`, `game-forever-war`, `game-neuromancer`, `game-doomsday-book`, `game-dune` and `game-deathworld`), each loading only its own features and steps. `tests/fixtures.js` gives every scenario a fresh browser context with the mocks, and the viewport from `@mobile`; shared app steps are in `tests/steps/*.js` (`common.js` holds the helpers), each feature's own in `tests/steps/<area>.js`. The `shell` project loads only `common.js` and `games.js` (the shared game steps, and the helpers each game's steps import); a `game-<slug>` project loads those and the game's own `games/<slug>/tests/steps.js`. A step that plays a whole run calls `$testInfo.slow()`, which triples the 60-second scenario timeout. Step patterns are anchored regular expressions, and each step line must match exactly one of them (playwright-bdd refuses ambiguous steps); a `(\d+)` group arrives as a number, every other group as a string. `@manual` and `@wip` scenarios are left out; there are no retries, and a failure keeps its trace and screenshot in `test-results/`.

```
npm ci                                                      # once; agent sessions already have the browser in /opt/pw-browsers
npx playwright install chromium                             # elsewhere, the browser build the pin expects
npx bddgen && npx playwright test                           # every scenario (bddgen turns the features into tests)
npx bddgen && npx playwright test --grep @TH-05             # one scenario by id; --grep @smoke for the smoke set
npx playwright show-trace test-results/<test>/trace.zip     # look at a failure step by step
```

```
tools/check.sh                                              # what CI runs on a pull request: fast checks, then the affected scenarios
tools/check.sh full                                         # every scenario (what CI runs on main)
tools/check.sh fast                                         # browser-free checks only
tools/check.sh smoke                                        # fast checks + the affected smoke scenarios (regression: the rest)
tools/check.sh area shell                                   # one CI area job: that project's affected smoke, then regression scenarios
tools/check.sh game dune                                    # one game: its sim tests, then all its scenarios
```

**Status.** Every feature file has step definitions and passes (01–13 and every game, all on Playwright Test). Only `@manual` scenarios (real device, real Firebase, human eye) and the two `@wip` ones (PW-05, PW-08) are skipped.

Run one area with its project, `npx bddgen && npx playwright test --project game-dune`, or one feature file by path: `npx playwright test --project app tests/features/08-themes.feature`.
That is intentional: they are the backlog. To automate one, add the missing steps to `tests/steps/*.js` (a game's own: `games/<slug>/tests/steps.js`)
(reuse the existing ones where the wording matches) and, when it passes reliably, nothing else is needed:
CI selects by tag: every scenario that is not `@manual` or `@wip` runs on every pull request it can be affected by.

CI (`.github/workflows/tests.yml`) runs on every pull request and every push to `main`:
- **tests / conventions** (pull requests only): version bump and commit checks against the PR base.
- **tests / checks**: the browser-free checks (`tools/check.sh fast`), then the areas the change can affect (`tools/affected.py --json`, next section); every area on `main`.
- **tests / app**, **tests / shell**, **tests / game-\<slug\>**: one job per affected Playwright project, in parallel; each runs its smoke, then its regression scenarios (`tools/check.sh area <project>`), so one red game does not hide the others' results. A failed job uploads its report and traces as the artifact `playwright-<project>`.
- **tests / gate**: passes only when every job that ran passed (a skipped job is fine, a failed or cancelled one is not). It is the one required check in the branch ruleset, so regression scenarios gate merges too. A new game needs no workflow change: its project joins the matrix.

## Affected scenarios

So that a change to one game does not run every game's scenarios, `tools/check.sh` asks `tools/affected.py` which scenarios
the branch's changes (since the merge base with `origin/main`, plus uncommitted files) can reach, and runs only those.
It prints the choice as Playwright Test runs: one line per project, followed by feature files when only those changed (a change
to `08-themes.feature` runs that file only); `python3 tools/affected.py --why` also shows the choice file by file. The table names
the scopes it uses: `fNN` one app feature, `app` all of 01-12, `shell` 13-games, `game_<slug>` one game (project `game-<slug>`),
`f13` the shell and every game.

| Changed | Runs |
|---|---|
| Docs (`*.md`), `tools/`, the browser-free checks, `.claude/`, `.github/` | no browser scenarios (the fast checks still run) |
| `games/<slug>/…` | that game only (`game_<slug>`): the shell plays test games, not real ones |
| `games/catalog.js` | `01-library-browsing.feature` and `11-navigation-and-accessibility.feature` ("Books with a game" counts the released games, the Games tab lists them; the game whose `game.json` changed adds its own) |
| `tests/fixtures/games/` (the shell's test games) | the shell (`shell`, 13-games) |
| `games/engine/`, `tests/steps/games.js` | the shell and every game (`f13`) |
| `js/games.js` | the shell and every game (`f13`), and `11-navigation-and-accessibility.feature` (it draws the Games tab) |
| `tests/features/NN-….feature` | that feature (`fNN`) |
| other `tests/steps/` (not `common.js`), other `tests/fixtures/`, `tests/support/mocks/` | the app's features (`app`, 01-12) |
| `index.html`, `sw.js` with only the version bump | nothing (every game PR bumps them) |
| anything else: app code, CSS, data, `sw.js`, test wiring (`steps/common.js`, which every project loads, `fixtures.js`, `support/serve.mjs`, `playwright.config.js`, `package.json`, `package-lock.json`), `tools/affected.py`, a new top-level file | everything |

When in doubt it runs everything, and every push to `main` runs the full suite as the safety net. A new game needs no change here:
its folder name gives its scope (its feature file still goes in `FEATURES`, see above). If a scenario depends on files outside its area, add the path rule in `tools/affected.py`
and a case in `tests/support/check_affected.py` (a fast check), in the same pull request.

Later: Firestore rules tests with the Firebase emulator (`@SY-30`) and visual snapshots per theme.

## Separation between games (decided 2026-12-13)

Goal, in the author's words: "tests for one game not interfere another. changes on common parts should still run all affected tests."
Decided in the author's Q&A on 2026-12-13. **Build plan replaced on 2026-12-14:** the browser tests moved to Playwright Test first ([the plan](../plans/playwright-test-migration/map.md)), which builds these goals in its own PRs; the three PRs below were not built as written. All built: step isolation (one project per area), CI per area with `tests / gate` and `tools/check.sh game <slug>`, and the test games for the shell (the plan's last step, 2026-12-15).

**What interfered** (before the move and this build). (1) The shell scenarios (13-games) played real games (Icebreaker, Spice Run for GM-92), and every game's PR ran them, so a broken Icebreaker failed a Dune PR. (2) Every game's steps loaded into one pytest session, visible to every scenario, so one game's step could silently replace another's (solved by the move: each Playwright project loads only its own steps). (3) CI had one smoke and one regression job, so one red game turned the whole job red. A browser crash leaking to later scenarios on the same worker is known but not addressed.

**Decisions.**
- **Common parts stay as they are** (table above): `games/engine/`, `js/games.js` and `tests/steps/games.js` run the shell and every game; app code, CSS, data, `fixtures.js` and `steps/common.js` run everything; `main` runs everything.
- **Step isolation.** A game's steps reach only its own scenarios. Built by the move to Playwright Test: one project per game, loading `tests/fixtures.js`, the shared `tests/steps/common.js` and `games.js`, and the game's own `games/<slug>/tests/steps.js`.
- **Test games for the shell.** The shell scenarios stop playing real games. They play test games: tiny fake games that exist only for tests, in `tests/fixtures/games/`, never listed in the shipped catalog. While a shell scenario runs, the tests serve a catalog that lists only the test games, each on a book that has no real game, named once in the shell steps (the scenarios no longer name Icebreaker or Spice Run). Built: the books are named in the test games' `game.json` files and the scenarios say "the beta test game" or "the released test game"; GM-04 and GM-07 run on both (`tests/fixtures/games/README.md`).
  - Two of them, one `beta` and one `released` (GM-23, GM-24). Until KAPLAY left the repo (2026-12-27) one ran on KAPLAY and one on Phaser.
  - Contents, no more than the shell scenarios need: some text on screen, a tap adds a point, a run can be ended on command, one sound, one vibration, one setting. They grow only when a new shell scenario needs something.
  - A change inside one game's folder then runs only that game's scenarios (`game_<slug>`); the shell runs when the shell or a test game changes.
- **Proof a real game still launches.** Each game's own `@smoke` scenario that starts a run. A repo check (DI-20) fails when a game package has no `@smoke` scenario.
- **CI per area.** One job per affected area: `tests / app`, `tests / shell`, `tests / game-<slug>`; each runs its smoke, then its regression scenarios. A pull request runs only the affected areas, `main` runs all of them. A gather job, **`tests / gate`**, passes only when every job that ran passed; it becomes the one required check, so regression gates merges too. The author switches the branch ruleset from `tests / smoke` to `tests / gate` once, when that PR merges.
- **One game locally.** `tools/check.sh game <slug>` runs that game's sim tests and scenarios; `tools/check.sh` with no argument keeps running what the change affects.

**Original build order** (superseded by the plan above), three PRs:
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
(plus the version/precache consistency in `10-offline-and-updates.feature` PW-11) and the repo rules for games: DI-17 (layering, `games/README.md` 4.0), DI-18 (the catalog and each package's files), DI-19 (a game's `sim/` stays plain JavaScript), DI-20 (each game has a `@smoke` scenario; the shell's test games keep their own slugs and books and import nothing), DI-21 (no game declares a setting with a shared setting's id: `sound`, `vibrate`, `difficulty`), DI-22 (every setting's default is one of its choices), DI-23 (a setting marked `"row": "custom"` has a row in `game.js`'s `rows`, and `rows` has none for a setting not so marked; Node imports each `game.js` to list them), DI-24 (every `game.json` names a known `renderer`) and DI-25 (`bestPer` names a setting with a default that is not for playtests). DI-11 also fails when a precached module imports, statically, a file that is not precached.
`python3 tests/support/gen_facts.py --check` confirms `tests/fixtures/facts.json` matches `data.json`.
`check_waits.py` is the fixed-wait ratchet (both languages). `check_affected.py` pins the scenario selection rules of `tools/affected.py`. `check_bump.py [BASE]` fails when a branch changes served files without a version bump,
and `check_commits.py [BASE]` rejects merge commits, leftover fixup/WIP commits and subjects outside the house style (BASE defaults to `origin/main`;
the CI job **tests / conventions** runs both against the PR base).
All exit non-zero on failure and need no browser; `tools/check.sh fast` runs them all, and they are the first CI step.

**Simulation tests in Node.** A game that splits its rules into `games/<slug>/sim/` tests them in `games/<slug>/tests/sim/*.test.js` with Node's own runner (`node --test`, Node from `.nvmrc`, no dependencies). `tools/check.sh` (every mode but `regression`) runs them for each game changed since the base, and for every game with `full`. Rules and logic only, never tuning values.
