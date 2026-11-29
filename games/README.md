# Book games: design and approach

This document covers what applies to **all** book games: goals, scope, architecture, content rules, testing and process. Everything game-related lives in this `games/` folder, outside the app source: the engine in `engine/` (contract in [`engine/README.md`](engine/README.md)) and one self-contained package per game (section 6).

Status: **pilot *Spice Run* (*Dune*) passed the success test** (2026-11-28: the author has played it many times and it is good); it is `released` and shows to everyone. **Game 2, *Long Tour* (*The Forever War*) passed the success test** (2026-11-29: the author played it and likes it as a first version; improvements follow as playtest rounds); it becomes `released` in the *Icebreaker* build PR. **Game 3, *Icebreaker* (*Neuromancer*), the last under the cap: spec agreed**, rough playable build next. Decisions were settled in Q&As with the author on 2026-11-28 and 2026-11-29.

## 1. The idea (author's words, lightly edited)

Introduce some interactivity in the app: a simple game for each of the winner books, based on the book's plot.

Follow-up: a data-only quiz is not interactive enough. The author prefers real games: **puzzle, mapping, top-down RPG, run and gun, questing** and similar. Start with a few to see how it goes, using either an open-source light game engine or a handcrafted one. Spoilers are not a concern.

One game per winner book is out of scope: 296 of the 1,329 books have at least one win, and handcrafting that many is not realistic.

## 2. Goals and non-goals

### Goals
- Small, real games (not quizzes) tied to individual books, played on the author's phone.
- Audience: the author. Other visitors may see the games once they are released, but nothing is tuned for them (no tutorials, no onboarding).
- Short sessions: **2 to 5 minutes per run**, with a reason to replay (score or time), not a long campaign.

### Success and stop rule
- **Success:** the author finishes the first game on the phone at least twice unprompted and wants another one.
- **Stop:** if it is not fun or not comfortable after two rounds of playtest changes, the games idea stops there.

### Scope cap
- **At most 3 games.** Build one, play it, then decide on the next. More than 3 only after all 3 have been played.
- One game at a time: the next game does not start until the current one has passed or failed the success test.

### Non-goals
- A game for every winner book.
- Data-only quizzes (may return later as a cheap extra, see section 11).
- Music. Games have sound effects only (4.6).
- Syncing results to Firestore for now.
- Menus, levels, story screens or achievements before a game's core loop has been played (see 9.3).

## 3. Player experience and navigation

- **Entry point:** a **Play** button in a "Game" panel on the book page, shown only for books that have a game. A small game icon next to the title on the book's card opens the book page scrolled to that panel. No Games tab or library filter while there are at most 3 games.
- **Beta switch:** until the author approves a game, it is hidden for everyone. **"Show games (beta)"** on the About page shows games on that device (local storage, not synced). The switch is removed once games are released.
- **Shell around every game:** start screen (title, intro line, how to play), pause, restart, score and best score, game-over screen (reason, score, tip), and an always visible **Back to book**. The game never traps the user.
- **Decorative frame:** every game has its own frame around the play area, in the spirit of its book (4.6). Not bare borders.
- **Pause:** automatic when the tab is hidden or the app goes to the background; manual pause button.
- **Orientation:** designed for portrait, still playable in landscape, never scrolls. Turning the phone mid-run keeps the game going.
- **Spoilers:** allowed. Games may show plot events and endings. Games are not locked behind marking a book read.

## 4. Technical architecture

### 4.0 Layers and folders
```
js/ css/                 the Nova Archive app (knows nothing about games, except the bridge)
js/games.js              bridge: card game icon, Game panel, beta switch, best scores, sound settings, #play route; the only app file that imports from games/
games/catalog.js         generated list of games (from each game.json), precached
games/engine/            engine: game layer, loop, KAPLAY; knows nothing about the app or any game
games/<slug>/            one package per game: code, text, tuning, frame, docs, tests, assets
```
- **Rules:** the app imports from `games/` only through the bridge; nothing in `games/` imports from the app; a game imports only from its own package and gets everything else through the engine's contract. `tests/support/check_repo.py` (DI-17) fails CI if any rule breaks.
- The engine has no Nova Archive names in it: the host passes the game's manifest and a few callbacks (`games/engine/README.md`).

### 4.1 Engine
- **KAPLAY** (successor to Kaboom), copied into the repo at `games/engine/vendor/kaplay.mjs`, pinned to a version noted in the file header.
- Measured before committing: **KAPLAY 3001.0.19, `dist/kaplay.mjs`: 188.5 KB minified, 69 KB gzipped**, under the ~250 KB limit, so LittleJS was not needed. MIT licence, copied as `games/engine/vendor/kaplay.LICENSE.md`.
- KAPLAY is given the game stage as its `root`; without one it sets `width`, `height` and `margin` on the app's `<html>` and `<body>`. After `quit()` the shell clears KAPLAY's module state (`_k.k = null`) so the next Play starts clean.
- Fits the existing setup: plain ES module, no build step.

### 4.2 Files and loading
| Path | What | Loaded |
|---|---|---|
| `js/games.js` | Bridge (see 4.0) | Always (precached, keep it small) |
| `games/catalog.js` | List of games, generated by `tools/bump.py` from every `game.json` | Always (precached) |
| `games/engine/shell.js`, `shell.css` | Game layer: bar, frame, panels, loop, auto-pause | On Play |
| `games/engine/audio.js` | Sound and vibration service | On Play |
| `games/engine/vendor/kaplay.mjs` | KAPLAY | On Play |
| `games/<slug>/game.js`, `tuning.js`, `sounds.js` | The game | On Play |
| `games/<slug>/frame.css` | The game's decorative frame | On Play, if `frame` is set |

- The engine finds a game's files relative to itself (`games/<slug>/…`), so the host page's location does not matter.
- Route: `#play/<book id>` shows the book page with the game layer on top, so the phone's Back button closes the game.

### 4.3 Game package contract
In short (details in [`engine/README.md`](engine/README.md)):
- `game.json`: identity and text: `slug`, `bookId`, `title`, `genre`, `blurb`, `status`, `scoreLabel`, `background`, `frame`, `intro`, `help`, `tips`.
- `game.js`: `export default function start(k, {seed, canvas, reducedMotion, audio, onScore, onGameOver}) -> {update(dt), draw(), destroy(), phase?(p), state?()}`.
- The **engine owns the loop**: `update(dt)` only while playing (steps of at most 1/30 s), `draw()` every frame. Pause needs nothing from the game.
- Resizing: KAPLAY resizes the canvas after the window's resize event, so a game checks the canvas size each frame and keeps its objects in place relative to the screen.
- Test hook: `window.__gameTest = {seed, speed}`, set by the test suite before Play; the engine then exposes `window.__gameState()` and `window.__gameAudio()` (the sound log and audio state). Never set in normal use.

### 4.4 Catalog entry (from `game.json`)
| Field | Example | Notes |
|---|---|---|
| `bookId` | id from `data.json` | Book ids are stable; the repo check verifies it exists |
| `slug` | `dune` | Must match the package folder name |
| `title` | "Spice Run" | Original game title |
| `genre` | "Top-down survival" | |
| `blurb` | one line | Own wording, shown on the book page |
| `status` | `beta` / `released` | `beta` shows only with the switch on |

### 4.5 Timing
- All movement and timers use **elapsed time (delta time), never frame counts**. The reference phone has a high refresh-rate screen (up to 144 Hz); frame-based speed would make the game run faster there.
- The frame rate is capped at 60 fps (KAPLAY `maxFPS`) and the canvas pixel density at 2, to spare the battery.

### 4.6 Graphics, frame, sound and vibration
- Graphics drawn in code: shapes and a small palette. No image files, no cover art, no character likenesses.
- **Decorative frame per game:** the engine provides the hooks and the game's `frame.css` styles them:
  - `.game-<slug>`: the whole layer (background, colours);
  - `.gbar`, `.gtitle`: the top bar;
  - `.gframe`: the frame around the play area (padding and border pattern);
  - `.gc.tl`, `.gc.tr`, `.gc.bl`, `.gc.br`: corner ornaments (hidden unless styled);
  - `.gpanel`, `.gintro`, `.gtip`: start, pause and game-over panels.
- Ornaments are CSS and inline SVG only. The frame must leave the play area at least the screen width minus 80 px, and panels must fit a landscape phone without scrolling.
- **Sound effects, no music,** made in code with the Web Audio API (no sound files, nothing to license, almost nothing to download). The engine's audio service (`engine/audio.js`) plays the shared sounds (buttons, pause, start, new best) and gives each game helpers for one-shots and continuous layers; each game defines its own sounds (for example `dune/sounds.js`).
- **Vibration** (`navigator.vibrate`) at key moments where the device supports it (Android; iPhones do nothing).
- **Settings, one for all games, kept on the device:** sound on/off (top bar button, or **M**) and vibration on/off (start and pause screens). Both on by default. Audio is suspended while paused, in the background and when muted.

### 4.7 Offline and caching
- Rely on the existing service worker (network first, cache fallback for same-origin files): **a game works offline after it has been played once**.
- Game code, frame styles and the engine stay out of the precache, so the install size is the same for people who never play.
- Known limit: each app update starts a new cache, so after an update a game must be played once online again before it works offline.
- Version bump with `python3 tools/bump.py` for every app change, as usual.

## 5. Content and rights

### 5.1 Plot source
- For each game, Claude reads the book's **Wikipedia plot section as a reference only**, while writing the game, never at runtime.
- Claude proposes the **genre** (with a one-line reason; the author decides) and **3 to 5 plot moments** written in Claude's own words, and says how complete the source was. Books without a usable Wikipedia plot are flagged; the author's corrections carry more weight there, or another book is chosen.
- The **author approves or corrects** the plot moments before any story text is written. The author is the fact-checker; Claude does not invent plot details.

### 5.2 Copyright stance
- Original mechanics, original wording, art drawn in code.
- Allowed: the book title as a label, and generic in-world terms (for example spice, sandworm, ICE).
- Not allowed: character names, quotes from the books, cover art, and **no text copied word for word from Wikipedia** (its text is CC BY-SA), Goodreads or other plot summaries.
- Places and peoples get generic terms too ("the desert planet", "the desert people").

### 5.3 Text in the game
- One intro line on the start screen, drawn from the approved plot moments.
- Short tips on the game-over screen, one per way of losing.
- More story text (for example milestone lines) only if the game sticks.

## 6. Game packages

Each game is a folder `games/<slug>/`:

| File | What |
|---|---|
| `game.json` | Identity and text (catalog entry, intro, how to play, tips) |
| `game.js` | Logic and drawing (the engine contract) |
| `tuning.js` | Tuning values, with comments |
| `sounds.js` | Sounds and vibration (optional) |
| `frame.css` | Decorative frame (if `frame` is set) |
| `README.md` | The game's spec: plot moments, text, design, frame, tuning, playtest log, tests |
| `tests/<slug>.feature`, `tests/steps_<slug>.py` | Game-specific scenarios and steps |
| `assets/` | Files the game needs, if any |

**Adding a game:** create the folder with the files above, run `python3 tools/bump.py` (rebuilds the catalog and precache list), and run the repo check and tests. Removing a game is deleting its folder and bumping again.

| Game | Book | Status | Package |
|---|---|---|---|
| Spice Run | *Dune* | released | [`dune/`](dune/README.md) |
| Long Tour | *The Forever War* | beta (passed; `released` in the Icebreaker build PR) | [`forever-war/`](forever-war/README.md) |
| Icebreaker | *Neuromancer* | spec agreed | [`neuromancer/`](neuromancer/README.md) |

## 7. Data and sync
- **Best score per game in local storage only.** Nothing written to `users/<uid>`; the Firestore document and the data-integrity checks are unchanged.
- Syncing results may be added later if the author cares about scores across devices.

## 8. Phone requirements and performance
- **Reference phone:** Motorola Edge 30 (installed Android PWA).
- **Frame rate:** target 60 fps, never below 30 fps on the reference phone.
- **Start time:** about 1 second from tapping Play. This is a soft target, not a hard requirement: report if it is far off, do not over-tune.
- Touch only on the phone; keyboard also works on desktop.
- Large touch targets for shell buttons.

## 9. Test plan and process

### 9.1 Automated (pytest-bdd + Playwright)
- `tests/features/13-games.feature` covers the shared shell: beta switch, Play, frame stylesheet, start screen, pause, resume and restart, auto-pause, back by button and by browser, best score, phone layout, the sound button (mute, kept, M key), audio stopping on pause and in the background, the vibration switch, the game icon on book cards, and a released game showing without the switch (GM-24). It drives Long Tour as the example beta game; Spice Run is the released one.
- Steps any game can use (moving with the keyboard, turning the phone, the play area filling a wide screen) live in `tests/steps/games.py`.
- Each game keeps its own scenarios in `games/<slug>/tests/`; `tests/test_features.py` and `tests/conftest.py` pick them up, and `-m f13` runs all game tests.
- Per game: a smoke check with a **fixed random seed** (loads, responds to input, a run can end) and tests for game logic that could break silently.
- **What gets an automated test:** the shell and wiring, and logic that could break silently. **Tuning values** (speeds, ranges, curves) get no tests: they change on purpose after playtests, and the author's playtests check them.
- Scenario ids are unique across all feature files (repo check DI-16). Retired, never reused: GM-15, GM-17.
- Existing smoke scenarios keep gating merges via CI.

### 9.2 Manual playtest (author, on the phone)
Checklist for each playtest build:
- Starts quickly and plays smoothly.
- Controls feel right.
- The rules are understandable without explanation.
- A run lasts 2 to 5 minutes.
- Pause, background and resume work; Back to book always reachable.
- Portrait and landscape both usable.
- Works offline after the first play.
- Sound clear and balanced on the phone speaker; vibration noticeable but not too much.
- Would you play again?

Claude cannot judge fun or touch feel; that comes only from the author's playtests.

### 9.3 Scope rule while building
Nothing beyond a game's core loop until the author has played it twice: no menus, levels, story screens or achievements.

### 9.4 Feedback and PRs
- After playing, the author leaves short notes in a PR comment or in chat ("worm too fast", "joystick drifts"). Claude turns them into changes and records them in the game's playtest log.
- Each change ships in its own pull request, from a **new branch** (merged branches are deleted automatically).

## 10. Milestones
1. ~~PR 1: spec with all decisions.~~ Done (#10).
2. ~~PR 2: engine, shell, registry, beta switch, Play button, rough playable *Dune*, tests.~~ Done (#11).
3. ~~Playtest changes for *Dune*.~~ Rounds 1 and 2 done (#12, #13). Then intro, tips and decorative frame (#14), the move to self-contained packages under `games/` (#15), and sound and vibration.
4. ~~The author plays until *Dune* passes or fails the success test.~~ Passed (2026-11-28).
5. ~~Game 2, *Long Tour* (*The Forever War*): spec and plot moments (#19), rough playable build, *Spice Run* `released`, then playtests.~~ Passed (2026-11-29); playtest improvements continue in their own PRs.
6. **Now:** game 3, *Icebreaker* (*Neuromancer*), the last under the cap: ~~spec and plot moments~~ (this PR), then the rough playable build (with *Long Tour* `released` and the shell tests moved to *Icebreaker* as their beta example), then playtests. Same success test and stop rule as section 2.
7. **Then:** once a game is approved, its status becomes `released`; when all are approved, the beta switch is removed.

GitHub Pages serves only `main`, so pull requests cannot be tried on the phone before merging; the beta switch is how unapproved games ship safely.

## 11. Later candidates (not committed)
- Other game ideas (only after all 3 games have been played, section 2): *The Martian* (resource puzzle: plan potato plots and water on a small base grid), *Hyperion* (quest with branching pilgrim stories).
- Cheap extras: data-only quiz modes, daily random book, "guess the book from three clues".
- Music, synced scores, a Games tab, if games multiply.

## 12. Risks
| Risk | Mitigation |
|---|---|
| Wrong plot details | Wikipedia as reference, own wording, author approves before text is written (5.1) |
| Scope creep | Cap of 3 games, one at a time, core-loop-only rule (9.3), stop rule (2) |
| Not fun on a phone | Rough playable build early, author playtests, two rounds then stop |
| Performance or battery on the phone | Delta-time movement, frame cap, engine size limit, reference phone |
| Copyright | Original mechanics, wording and art; no names, quotes, covers or copied text (5.2) |
| Engine heavier than expected | Measured before committing (4.1) |
| Unfinished games visible to visitors | Beta switch, hidden by default |

## 13. Constraints from the existing app
- Static site on GitHub Pages, ES modules, no build step (`js/`, `css/`, `tools/bump.py` keeps the version consistent).
- Installable Android PWA with a service worker (network first for same-origin files, cache fallback).
- Tests: pytest-bdd with Playwright (`tests/`), smoke scenarios gate merges via CI.
- `tools/bump.py` precaches the top-level `css/*.css` and `js/*.js` plus `games/catalog.js`; the engine and game packages stay out of the precache (4.7). Keep the bridge and the catalog small, since every install downloads them.
