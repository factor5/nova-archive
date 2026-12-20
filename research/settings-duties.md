# What the engine's Settings does today, rule by rule

Research for the wayfinder ticket "What the engine's Settings does today, rule by rule" (map "Game settings panel"), 2026-12-20.

**Source:** the repo itself at `origin/main` 188b258. Every `file:line` below is at that commit. The wrap rule for long labels (`.gset.gwrap`) was on branch `long-tour-ship-build-2` (PR #161) when the ticket was written. Since then it has been merged by rebase: it is on `main` (commits 7dd1f37, 6c9924e, 188b258), and the remote branch is gone. So the line numbers are the same on `main` and on the branch.

**Files:** `games/engine/shell.js` (engine), `games/engine/shell.css` (engine layout), `js/games.js` (host bridge), `js/views.js` (the About page switch), `games/engine/README.md` (contract, Settings section l.129-132), `games/README.md` 4.8 (design, l.126-144). Scenarios: `tests/features/13-games.feature` (shell, test games with no difficulty or options), `games/dune/tests/dune.feature`, `games/forever-war/tests/forever-war.feature`. Steps: `tests/steps/games.js` l.331-393.

**Per game or shared:** each row below is marked **[shared]** (the same for every game, in the engine or host), **[manifest]** (driven by `game.json`: `difficulty`, `settings[]`, `playtest`), or **[host]** (in `js/games.js` or the app, outside the engine).

Manifests today: Spice Run (`dune`): `difficulty: true` plus Joystick size, Silent ring, Hunting mark and the playtest Start at level (1-10). Long Tour (`forever-war`): Ship (Random + 10 ships). Doomsday Book and Icebreaker (`neuromancer`): none, so their panel has only Sound and Vibration. Shell test games (`tests/fixtures/games/`): none.

## 1. Which settings exist (the definitions)

| # | Duty | Where | Kind | Scenario |
|---|---|---|---|---|
| 1.1 | Difficulty is built into the engine: the fixed list `[easy, normal, hard]` with labels Easy/Normal/Hard, row label "Difficulty", default `normal`. It is offered only if the manifest has `"difficulty": true`, and always first among the game's rows | `shell.js:26`, `:31` | engine list, manifest switch | GM-45 (row present, "Normal" first), GM-44 (absent for a game without it) |
| 1.2 | The game's own `settings[]` follow, in manifest order. A definition is skipped silently when it has no `id`, has `id: "difficulty"`, or has no non-empty `options` array | `shell.js:32` | manifest | GM-45/GM-62 (exact row list, Spice Run), GM-113 (Ship row) |
| 1.3 | A definition with `"playtest": true` is kept only when the host passes `playtest: true`. Otherwise the game never gets that key in `settings` (it plays with its own fallback, documented as "as with that setting's default") | `shell.js:27-32` | manifest + host flag | GM-62 (row offered with tools on); GM-45 (row absent with tools off) |
| 1.4 | Default: `default` if the key is present, else the first option's value. Nothing checks that `default` is one of the options | `shell.js:35` | manifest | indirectly GM-113 (Random), GM-45 ("Normal"), GM-62 ("1") |
| 1.5 | Values are JSON primitives compared with `===` (they go through `JSON.stringify` into `data-v` and `JSON.parse` back). README: strings, numbers or `true`/`false` | `shell.js:143`, `:186`; `engine/README.md:46` | shared | GM-47, GM-52 (booleans and the `'auto'`/`true`/`false` mix) |
| 1.6 | No repo check validates `settings` in `game.json` (no rule in `tests/support/*.py` or `tools/*.py`) | — | — | none |

## 2. Saving, loading, cleaning stale values

| # | Duty | Where | Kind | Scenario |
|---|---|---|---|---|
| 2.1 | The host keeps Sound and Vibration ("prefs") under one localStorage key for all games, `nova-games-prefs` = `{sound, vibrate}`. Default both on (anything but `false` counts as on). Read once, when a game opens | `js/games.js:11`, `:36-37`, `:81` | host, shared | GM-19 (sound kept across reopen), GM-21 (vibration kept), GM-44 (sound set in the panel kept) |
| 2.2 | The engine merges `{sound:true, vibrate:true}` with `opts.prefs` and hands it to audio. It writes back with `savePrefs({sound, vibrate})` on every sound or vibration change, from the panel, the top bar button or M | `shell.js:75-76`, `:81`, `:84`, `:157` | engine | GM-19, GM-21 |
| 2.3 | The host keeps each game's settings under `nova-games-settings` = `{<slug>: {...}}`. Read once when the game opens (`settings(slug)`); `saveSettings(slug, s)` replaces that game's whole object | `js/games.js:30-33`, `:82` | host, per game | GM-45 (difficulty kept: reopen shows "Difficulty: Hard"), GM-114 (Ship kept within a session) |
| 2.4 | **Cleaning:** on open, `cleanSettings` keeps each saved value only if it is still one of that row's options; anything else falls back to the default. Keys for rows not offered (removed settings, playtest settings with the tools off) are dropped. `difficulty` is always present, `'normal'` for a game without it | `shell.js:36-41`, `:78` | engine, shared | **none** (no scenario seeds a stale or unknown saved value) |
| 2.5 | Cleaning happens in memory only. Stale keys stay in localStorage until the next change, when `saveSettings(cfg)` overwrites the game's object with the cleaned set. Side effect: with the playtest tools off, changing any setting wipes the saved playtest value (Start at level), because it is not in `cfg` | `shell.js:159` | engine + host | none |
| 2.6 | Every choice in the panel saves at once (no Cancel). Sound and vibration apply at once; game settings are saved to `cfg` but apply from the next run (section 4) | `shell.js:155-160` | shared | GM-44 (sound at once), GM-46 (difficulty later) |
| 2.7 | The playtest switch: host key `nova-games-playtest`, set from the About page checkbox "Playtest tools in games" (this device only). Read when a game opens, so switching it needs the game to be reopened | `js/games.js:14-17`, `:82`; `js/views.js:121`, `:126` | host | GM-62 ("the playtest tools are switched on", `tests/steps/games.js:379`) |

## 3. What the panel shows, and when

| # | Duty | Where | Kind | Scenario |
|---|---|---|---|---|
| 3.1 | A **Settings** button on the start, pause and game-over screens (never in play) | `shell.js:119`, `:123`, `:134`, `:171` | shared | GM-44 (start and pause), GM-45 (game over) |
| 3.2 | Opening it keeps the phase as it was (`data-phase` unchanged), records where it came from (`setFrom = phase`) and sets `#gameRoot[data-panel=settings]`. Any `setPhase` clears `data-panel` | `shell.js:184`, `:151`, `:108` | shared | GM-21, GM-44 (step "the setting … is" checks `data-panel=settings`) |
| 3.3 | Rows in order: Sound (On/Off, always), Vibration (On/Off, only if `navigator.vibrate` exists: `audio.canVibrate`), then Difficulty and the game's rows (1.1-1.3). Each row is `.gset` `role=group` `aria-label=<label>`, its label `.gsetl`, the choices `.gseg` buttons; the chosen one is a filled `.gbtn` with `aria-pressed=true`, the others `.gbtn.ghost` | `shell.js:140-149`; `audio.js:46` | shared | GM-44 ("only Sound, Vibration"), GM-45, GM-62 (exact lists); the steps stub `navigator.vibrate`, so the Vibration row always shows in tests (`tests/steps/games.js:11-12`, `:24`). The no-vibration case is **not covered** |
| 3.4 | The row label is `label` or, if missing, the raw `id` | `shell.js:149` | manifest | none |
| 3.5 | Labels are text only (escaped); a choice cannot have a picture. This is the limit the author named ("text only as now", `games/README.md:143`); Long Tour's ship pictures wait for it | `shell.js:142-143` | shared | — |
| 3.6 | A tap on a choice saves it (2.6) and redraws the whole panel | `shell.js:186` | shared | GM-21, GM-44, GM-47 … |
| 3.7 | The top bar's sound button and the M key also redraw the open panel, so the Sound row stays in step | `shell.js:183`, `:194` | shared | none (GM-19 tests M outside the panel) |
| 3.8 | Clicks play the shared UI click; turning vibration on gives a 30 ms `switch` buzz; turning sound on unlocks audio and clicks | `shell.js:84`, `:157`, `:159` | shared | none for the panel's sounds |
| 3.9 | A game setting with the id `sound` or `vibrate` would be caught by the Sound/Vibration branches of `setOne` and never saved. Nothing forbids those ids (only `difficulty` is reserved) | `shell.js:156-158`, `:32` | — | none |
| 3.10 | The game cannot add, hide or redraw rows: the engine builds the whole panel from the manifest. A game styles it only through `frame.css` hooks (`.gsets`, `.gset`, `.gsetl`, `.gseg`, `.gnote`, `engine/README.md:125`) | `shell.js:146-150` | shared | — |

## 4. Defaults and "from the next run"

| # | Duty | Where | Kind | Scenario |
|---|---|---|---|---|
| 4.1 | Two copies: `cfg` (what is chosen) and `runCfg` (what the running run started with). `newGame()` copies `cfg` into `runCfg` and gives the game a copy as `settings` (with `difficulty` always set) | `shell.js:78`, `:101`, `:103` | shared | GM-46, GM-47, GM-52, GM-114 |
| 4.2 | **Done** (or Escape) from the pause screen goes back to the pause screen; the run goes on unchanged | `shell.js:162` | shared | GM-44, GM-46 |
| 4.3 | **Pause note:** while `cfg` differs from `runCfg` in any offered row, the pause screen says "The new settings start with the next run. Restart to use them now." (`.gnote`). The note shows on every later pause of that run, not just the first | `shell.js:131`, `:133` | shared | GM-46 (step checks `.gnote` contains "next run") |
| 4.4 | Done from the **start** screen starts a fresh run (`newGame()`) only if something changed, then shows the start screen again | `shell.js:163` | shared | GM-45 (start screen names the new difficulty) |
| 4.5 | Done from the **game-over** screen always starts a fresh run and shows the **start** screen (not game over, and not straight into play), changed or not | `shell.js:163` | shared | GM-45 (after a run: Settings, Done, start screen says "Difficulty: Hard") |
| 4.6 | Restart and Play again apply the chosen settings (`newGame()`) | `shell.js:182` | shared | GM-46, GM-47, GM-52, GM-114 |
| 4.7 | Sound and vibration are not part of `cfg`: they change at once, even mid-run, and never trigger the pause note | `shell.js:156-157`, `:131` | shared | GM-44 |

## 5. Best score per difficulty

| # | Duty | Where | Kind | Scenario |
|---|---|---|---|---|
| 5.1 | **Host storage:** `nova-games-best` = `{key: n}`; key `<slug>` for Normal (kept from before difficulty existed, so old scores count as Normal), `<slug>@easy`, `<slug>@hard`. `saveBest` writes only a higher score and returns whether it was a new best | `js/games.js:19-23` | host | GM-11, GM-27 (Normal); GM-45 (Hard) |
| 5.2 | **Top bar** "Best": the best for the run's difficulty, set at each `newGame()` (so it changes with the difficulty only when a new run starts); updated on a new best at game over | `shell.js:61`, `:79`, `:101`, `:167` | engine | **none checks `#gBest`** |
| 5.3 | The game gets `best` (the best at the start of the run, for its difficulty) | `shell.js:103` | engine | none in the shell |
| 5.4 | Mid-run cue `ui.best()` once when the score passes a best above 0; not in a test run | `shell.js:104` | engine | none (GM-22/GM-31 check only `newbest`, the game-over flourish) |
| 5.5 | **Start screen** "Difficulty: Hard" (`.gdiff`) when the game has difficulty and the run's difficulty is not Normal | `shell.js:92-93`, `:122` | engine | GM-45 |
| 5.6 | **Game over:** "New best score!" with the `newBest` flourish, else "Best: n", or "Best (Hard): n" off Normal | `shell.js:166-170` | engine | GM-11/GM-27 (flow); the "Best (Hard)" label is **not checked** |
| 5.7 | **Book page** best line `#bookBest`: "Best: 12" if only Normal has a score, else "Best: Easy 20 · Normal 12 · Hard 5" (only difficulties with a score, in that order); nothing at all with no score | `js/games.js:24-29`, `:59`, `:63` | host | GM-11, GM-27, GM-33 ("Best: n"), GM-45 ("Best: Hard n"), GM-62 (none) |
| 5.8 | The difficulty names and order exist twice: the engine's `DIFF` (`shell.js:26`) and the host's own copy in `bestLine` (`js/games.js:26`), plus the host's `@<difficulty>` key rule | both | split | — |

## 6. Playtest settings and test runs

| # | Duty | Where | Kind | Scenario |
|---|---|---|---|---|
| 6.1 | A **test run** is a run whose `runCfg` has any playtest setting away from its default | `shell.js:94` | engine, manifest | GM-62 |
| 6.2 | A test run saves no best (`saveBest` not called), gives no mid-run best cue, and no new-best flourish | `shell.js:104`, `:166` | engine | GM-62 (book page shows no best; no "New best score!") |
| 6.3 | The start screen and the game-over screen say "Test run: the best score is not saved" (`.gtest`) | `shell.js:95`, `:122`, `:170` | engine | GM-62 (game over only; the start-screen note is **not checked**) |
| 6.4 | With the tools off the playtest row is not offered and the game does not get the key (1.3), so a test run cannot happen | `shell.js:32` | engine | GM-45 (row absent) |

## 7. Focus, Escape, P and M

| # | Duty | Where | Kind | Scenario |
|---|---|---|---|---|
| 7.1 | On every phase change, focus goes to the canvas in play, else to the panel's first button (Start, Resume, Play again) | `shell.js:115-116` | shared | none for focus |
| 7.2 | Opening Settings focuses the first button (Sound: On). After a choice, the redraw puts focus back on the button just pressed (matched by `data-k` and `data-v`); after the sound button or M, on the Sound row's current choice | `shell.js:152-153`, `:183`, `:186`, `:194` | shared | none |
| 7.3 | Done/Escape leaves focus on the first button of the screen it returns to, not on the Settings button that opened the panel | `shell.js:161-163` via `:116` | shared | none |
| 7.4 | **Escape** in the panel = Done (click sound, back as in 4.2-4.5). In play, Escape or P pauses. On the pause screen P resumes but Escape does nothing; on the start and game-over screens Escape does nothing (it does not close the game) | `shell.js:192-193` | shared | GM-44 (Escape from the panel on the start screen); pausing by key is not covered |
| 7.5 | **M** toggles sound (not with Ctrl, Cmd or Alt) in any phase, including in the panel (3.7). P has no modifier check | `shell.js:194` | shared | GM-19 (M outside the panel) |
| 7.6 | The keys are listened for on `document`, removed on close | `shell.js:198`, `:217` | shared | — |
| 7.7 | The game layer is `role=dialog aria-modal`; there is no focus trap in the panel | `shell.js:57` | shared | — |

## 8. Layout (`shell.css`)

| # | Duty | Where | Kind | Scenario |
|---|---|---|---|---|
| 8.1 | **Portrait:** panel at most 340 px wide; rows stacked; each row's choices share one line of buttons (`flex:1`) | `shell.css:25`, `:31-33` | shared | GM-48, GM-63, GM-114 ("fits without scrolling": `#gPanel` has no vertical or horizontal overflow, `tests/steps/games.js:373-376`) |
| 8.2 | **Landscape** (`max-height:520px`): the settings panel up to 640 px wide, rows in a 3-column grid, smaller buttons (38 px high); action buttons in a row | `shell.css:38-42` | shared | GM-48, GM-63, GM-114 |
| 8.3 | **Many rows:** more than six rows (`2 + defs.length > 6`, counted with Vibration even when that row is hidden) adds `.gsets.many`: in landscape a 780 px panel and 4 columns; a row with more than four choices (`.gset.wide`) spans two columns. No effect in portrait | `shell.js:142`, `:147`; `shell.css:43-45` | shared | GM-63 (Spice Run with Start at level: 7 rows) |
| 8.4 | **Wrap rule (PR #161, now on main):** a row whose labels add up to more than 24 characters gets `.gset.gwrap`. Portrait: three choices to a line. Landscape: the row spans the whole grid, the label beside the choices, six to a line | `shell.js:139-142`; `shell.css:34-35`, `:46-48` | shared | GM-114 (Long Tour's Ship, 11 choices: fits in portrait and landscape) |
| 8.5 | The wrap rule was the agent's choice, "waiting for the author's word" | `engine/README.md:132`, `games/README.md:140` | — | — |
| 8.6 | In landscape the engine hides **every** game's `.gpanel::before` (`display:none!important`) to save height. That pseudo-element is drawn by the games' own `frame.css` (Dune's ◆ ◆ ◆, Long Tour's and Icebreaker's bars) | `shell.css:49`; `games/dune/frame.css:33`, `games/forever-war/frame.css:33`, `games/neuromancer/frame.css:37` | shared, reaches into games | indirectly GM-48 |
| 8.7 | The panel scrolls (`overflow:auto`, `max-height: 100% - 24px`) if it is still too tall; the scenarios require that it does not need to | `shell.css:25` | shared | GM-48, GM-63, GM-114 |
| 8.8 | Each game restyles the panel through its own `frame.css` (Doomsday Book: colours of `.gpanel`, `.gbtn`, `.gnote`) | e.g. `games/doomsday-book/frame.css:35-42` | per game | — |

## Duties split between host and engine

- **The host stores, the engine decides.** The host owns the three storage keys and the playtest switch. The engine validates, picks defaults, cleans, and decides when to save. The engine never sees localStorage.
- **Best score per difficulty is split three ways.** The engine picks the difficulty and shows the top bar, start and game-over lines. The host owns the key format (`slug` vs `slug@hard`) and the book page line, with its own copy of the difficulty list and labels (5.8). A new difficulty, or difficulty labels set by a game, would need both files changed.
- **Sound and vibration are shared across games (one host key); difficulty and options are per game (keyed by slug).** Both go through the same panel.
- **Difficulty is engine code, not manifest data.** The game only switches it on. What Easy and Hard change is in each game's `tuning.js` (`games/README.md:137`).

## Surprises and gaps

1. **Cleaning stale values is in memory only (2.4, 2.5).** With the playtest tools off, changing any setting silently deletes a saved playtest value. No scenario covers cleaning.
2. **Done from game over always starts a new run and lands on the start screen (4.5).** Done from the start screen does so only if something changed.
3. **On the pause screen Escape does nothing**, while P resumes (7.4). Escape never leaves the game.
4. **Focus after Done** goes to the first button of the screen, not back to Settings (7.3).
5. **`many` counts the Vibration row even where it is hidden** (8.3), so on a phone with no vibration a game with exactly five settings gets the four-column layout with six rows.
6. **The engine hides every game's `.gpanel::before` in landscape** (8.6): engine CSS that knows about game ornaments.
7. **Reserved ids are not enforced:** `sound` and `vibrate` as game setting ids would break silently (3.9). `default` is not checked against the options (1.4). No repo check validates manifest settings (1.6).
8. **Not covered by any scenario:** the top bar best (5.2), "Best (Hard)" on game over (5.6), the test-run note on the start screen (6.3), focus (7.1-7.3), Escape/P pausing (7.4), the panel redraw on M or the sound button (3.7), the panel without Vibration (3.3), the mid-run best cue (5.4), and the Phaser test game's panel (GM-21 and GM-44 run only the KAPLAY test game). The settings scenarios with difficulty and options are game scenarios (Spice Run, Long Tour), not shell ones: the shell test games declare no difficulty or settings.
9. The wrap rule (8.4) is still marked as the agent's choice, waiting for the author.
