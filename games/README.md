# Book games: design and approach

This document covers what applies to **all** book games: goals, scope, architecture, content rules, testing and process. Everything game-related lives in this `games/` folder, outside the app source: the engine in `engine/` (contract in [`engine/README.md`](engine/README.md)) and one self-contained package per game (section 6).

Status: **pilot *Spice Run* (*Dune*) passed the success test** (2026-11-28: the author has played it many times and it is good); it is `released` and shows to everyone. **Game 2, *Long Tour* (*The Forever War*) passed the success test** (2026-11-29: the author played it and likes it as a first version; improvements follow as playtest rounds); it is `released`. **Game 3, *Icebreaker* (*Neuromancer*) passed the success test** (2026-11-29, after two playtest rounds); it is `released`. **All three games are released, and the author wants to go on with more games, one at a time** (2026-11-29): the cap of 3 is lifted (section 2). **Game 4, *The Weight of the Living* (*Doomsday Book*): built from a new spec** (Q&A with the author, 2026-12-12 to 2026-12-13, `doomsday-book/README.md`), after *Slippage* (real-time nursing) and *Hold the Bleed* (a containment puzzle) were played and rejected. It is a turn-based survival strategy game in a plague village, drawn with Phaser; the core build is in `beta` and the author plays it next. Decisions were settled in Q&As with the author on 2026-11-28 and 2026-11-29.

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

### Scope
- **One game at a time:** build one, play it, then decide on the next. The next game does not start until the current one has passed or failed the success test, and each game gets its own spec Q&A first. Exception (author, 2026-12-25): *Wildward* (then called *Deadly Zone*) goes ahead while *The Weight of the Living* is still in beta.
- **Award finalists count too** (author, 2026-12-25), not only winners; *Deathworld* is the first.
- The first cap (at most 3 games until all 3 had been played) was met and lifted by the author on 2026-11-29, after Spice Run, Long Tour and Icebreaker all passed.

### Non-goals
- A game for every winner book.
- Data-only quizzes (may return later as a cheap extra, see section 11).
- Music. Games have sound effects only (4.6).
- Syncing results to Firestore for now.
- Menus, levels, story screens or achievements before a game's core loop has been played (see 9.3).

## 3. Player experience and navigation

- **Entry point:** a **Play** button in a "Game" panel on the book page, shown only for books that have a game. A small game icon next to the title on the book's card opens the book page scrolled to that panel. In the Library, **"Books with a game"** in the Show filter lists every book with a game shown on this device (2026-11-29).
- **Games tab** (author's Q&A, 2026-12-29; it replaces "No Games tab for now"): getting to a game took a filter, the card's icon, then Play. A **Games** tab after My Lists makes it two taps.
  - Tabs: Library, My Lists, Games, About ("About the data" is shortened so four fit on a phone).
  - Each game is a card: title, genre, short description, best score, **Play**, and a smaller link to its book.
  - **Last played first**, from the start; games not played yet follow in catalog order. A game counts as played when its game screen opens; kept on this device only, like best scores.
  - The tab shows to **everyone**. Beta games are marked "beta" and show only with the beta switch on.
  - The Library's "Books with a game" filter and the card's game icon **stay** as they are.
  - **Leaving a game returns to where it was started**, the tab or the book page; a play address opened directly leaves to the book page. So the button says **Leave the game**, not "Back to book".
  - Not now: filters on the tab, home screen shortcuts (section 11).
- **Beta switch:** until the author approves a game, it is hidden for everyone. **"Show games (beta)"** on the About page shows games on that device (local storage, not synced). The About page offers the switch **only while some game is in beta**, so it disappears when every game is released and comes back by itself with the next game's rough build (decided 2026-11-29).
- **Shell around every game:** start screen (title, intro line, how to play), pause, restart, score and best score, game-over screen (reason, score, tip), and an always visible arrow back. The game never traps the user.
- **Back goes one step at a time in every game** (author's Q&A, 2027-01-01, after Wildward's menus, `deathworld/README.md` 28: "fix the navigation for all games", "yes all"):
  - The pause and game-over screens have **Start screen**. Only the start screen closes the game, with **Leave the game**.
  - The arrow in the top bar and the phone's back button go from play to the pause, from there to the start screen, and from there out of the game.
  - **Leaving in the middle of a run asks first:** "Your run will end, and its score will not count." A game that saves its progress asks only if something would be lost.
  - **Restart does not ask:** the button says what it does, and a question would slow down quick retries.
  - Each game keeps its own look and its own start screen.
- **Decorative frame:** every game has its own frame around the play area, in the spirit of its book (4.6). Not bare borders.
- **Settings:** a **Settings** button on the start, pause and game-over screens opens one panel with sound and vibration for all games, plus the game's difficulty (Easy / Normal / Hard) and its own options when it has them (4.8, decided 2026-11-29).
- **Pause:** automatic when the tab is hidden or the app goes to the background; manual pause button.
- **Orientation:** designed for portrait, still playable in landscape, never scrolls. Turning the phone mid-run keeps the game going.
- **Spoilers:** allowed. Games may show plot events and endings. Games are not locked behind marking a book read.

## 4. Technical architecture

### 4.0 Layers and folders
```
js/ css/                 the Nova Archive app (knows nothing about games, except the bridge)
js/games.js              bridge: card game icon, Game panel, beta switch, best scores, sound settings, #play route; the only app file that imports from games/
games/catalog.js         generated list of games (from each game.json), precached
games/engine/            engine: game layer, loop, Phaser; knows nothing about the app or any game
games/<slug>/            one package per game: code, text, tuning, frame, docs, tests, assets
```
- **Rules:** the app imports from `games/` only through the bridge; nothing in `games/` imports from the app; a game imports only from its own package and gets everything else through the engine's contract. A game's test steps (`games/<slug>/tests/`) are not served and may also import the shared test setup in `tests/`. `tests/support/check_repo.py` (DI-17) fails CI if any rule breaks.
- **A game's simulation** (`games/<slug>/sim/`, where a game splits its rules from its drawing, as every game now does) imports only from its own `sim/` folder and uses no `window`, `document`, `globalThis`, `Phaser`, `Math.random`, wall clock (`Date.now`, `new Date`, `performance.now`) or timer (`setTimeout`, `setInterval`, `requestAnimationFrame`) (repo check DI-19). Its tests run in Node (`games/<slug>/tests/sim/*.test.js`, `node --test`, no dependencies); `tools/check.sh` runs them when that game changes.
- The engine has no Nova Archive names in it: the host passes the game's manifest and a few callbacks (`games/engine/README.md`).

### 4.1 Engine
- Fits the existing setup: plain ES module, no build step.
- **Phaser 4** runs every game (author, 2026-12-12, for *Doomsday Book* first; [ADR 0001](../docs/adr/0001-phaser-and-three-layers.md)). Each `game.json` names it (`"renderer": "phaser"`, required), because another engine may join later for games closer to 3D (`engine/README.md`, "One renderer, room for another"). MIT licence, vendored unchanged as `games/engine/vendor/phaser-4.3.0.mjs`: **1,562 KB minified, 409 KB gzipped**. It loads only when a game opens, and the service worker caches it. A smaller custom build (225 KB gzipped) is revisited once the games' screens settle. The engine owns the one Phaser instance per game screen ([`engine/README.md`](engine/README.md), Phaser).
- The games before it ran on KAPLAY (3001.0.19, 69 KB gzipped); the last one, *Icebreaker*, moved on 2026-12-26 and KAPLAY left the repo on 2026-12-27.

### 4.2 Files and loading
| Path | What | Loaded |
|---|---|---|
| `js/games.js` | Bridge (see 4.0) | Always (precached, keep it small) |
| `games/catalog.js` | List of games, generated by `tools/bump.py` from every `game.json` | Always (precached) |
| `games/engine/difficulty.js` | The difficulty levels and their names, for the engine and the bridge | Always (precached, imported by `js/games.js`) |
| `games/engine/shell.js`, `shell.css` | Game layer: bar, frame, panels, loop, auto-pause | On Play |
| `games/engine/audio.js` | Sound and vibration service | On Play |
| `games/engine/vendor/phaser-4.3.0.mjs` | Phaser 4 | On Play |
| `games/<slug>/game.js`, `tuning.js`, `sounds.js` | The game | On Play |
| `games/<slug>/frame.css` | The game's decorative frame | On Play, if `frame` is set |

- The engine finds a game's files relative to itself (`games/<slug>/…`), so the host page's location does not matter.
- Route: `#play/<book id>` shows the book page with the game layer on top, so the phone's back button can stay inside it: it goes one step back (`engine/README.md`, One step back).

### 4.3 Game package contract
In short (details in [`engine/README.md`](engine/README.md)):
- `game.json`: identity and text: `slug`, `bookId`, `title`, `genre`, `blurb`, `status`, `scoreLabel`, `background`, `frame`, `intro`, `help`, `tips`, `renderer` (`"phaser"`, required, 4.1); optional `difficulty` and `settings` (4.8).
- `game.js`: `export default function start(game, {Phaser, fit, seed, canvas, layer, reducedMotion, audio, settings, best, progress, saveProgress, toStart, choice, onScore, onGameOver}) -> {destroy(), update?(dt), draw?(), phase?(p), state?(), sharedSounds?, menu?}`. `game` is the engine's `Phaser.Game`; `fit` is the 360-unit rule for a camera.
- Optional: `onGameOver`'s `steps` (the run's record) and the named exports `rows` (custom Settings rows) and `panel` (the game's own look for the panels).
- `layer`: an empty element over the canvas for the game's own HTML, shown only while playing ([`engine/README.md`](engine/README.md), The HTML layer).
- The **engine owns the loop**: `update(dt)` only while playing (steps of at most 1/30 s), `draw()` every frame. Pause needs nothing from the game.
- Resizing: the engine resizes the canvas with the play area; a game lays itself out again on the scale manager's `resize` event and keeps its objects in place relative to the screen.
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
- The frame rate is capped at 60 fps (Phaser's `fps.limit`) and the canvas pixel density at 2, to spare the battery.

### 4.6 Graphics, frame, sound and vibration
- Graphics drawn in code: shapes and a small palette. No image files, no cover art, no character likenesses. One exception (the author, 2026-12-28): small pictures a script makes only from the game's own drawing, never by hand, as Icebreaker's theme icons (`neuromancer/README.md` 11.9).
- **Decorative frame per game:** the engine provides the hooks and the game's `frame.css` styles them:
  - `.game-<slug>`: the whole layer (background, colours);
  - `.gbar`, `.gtitle`: the top bar;
  - `.gframe`: the frame around the play area (padding and border pattern);
  - `.gc.tl`, `.gc.tr`, `.gc.bl`, `.gc.br`: corner ornaments (hidden unless styled);
  - `.gpanel`, `.gintro`, `.gtip`: start, pause and game-over panels;
  - `.gstrip` and `data-*` on the game screen (decided 2026-12-21 in Long Tour's frame Q&A, built 2026-12-21, `engine/README.md`, "The frame's strip and marks"): `start()` gets `frame = {strip, set(name, value)}`; `strip` is an empty row under the top bar that shows only when the game fills it (with its own HTML, such as gauges) and moves to a column right of the play area on a phone on its side; `set` puts `data-<name>` on the game screen (`null` removes it) so `frame.css` can react to play, for example to a hit;
  - decided 2026-12-25 in Spice Run's menus Q&A (`dune/README.md` 10.12): optional hooks for a **How to play** panel (from the start and pause screens; built the same day, `helpMore` in `game.json`, `engine/README.md`, "How to play") and, built the same day, a run record at game over (Spice Run: the levels cleared; `steps`), the best score's look (`.gbest`) and a game's own painted look for the panels (`panel` in `game.js`; the build's choice, for the author to confirm). A game that does not use them looks and works as before. The other games may take them up later, each in its own pull request with its own drawings (the author: "I can later update the other games to use these hooks and draw their how to play and levels too");
  - the Settings panel's hooks (`engine/README.md`, "`frame.css`"): the look only (colours, fonts, borders, backgrounds, button styles); where panes and rows sit, their order and widths are the engine's. Inside its own custom rows a game styles anything.
- Ornaments are CSS and inline SVG, or canvases painted in code (Spice Run's rock ledge, `dune/README.md` 10.11, 2026-12-25); no image files. The frame must leave the play area at least the screen width minus 80 px. Panels (start, pause, game over, Settings) look the same on a phone on its side as upright, and scroll when they are too tall for the screen (the author, 2026-12-20, after playing the new Settings panel: "it doesn't sit well on landscape mode"; this replaces the rule that panels fit a landscape phone without scrolling). Built 2026-12-20: see 4.8, "Landscape same as upright".
- **Sound effects, no music,** made in code with the Web Audio API (no sound files, nothing to license, almost nothing to download). The engine's audio service (`engine/audio.js`) plays the shared sounds (buttons, pause, start, new best) and gives each game helpers for one-shots and continuous layers; each game defines its own sounds (for example `dune/sounds.js`). Decided 2026-12-28 in Icebreaker's sound Q&A, built 2026-12-29: an optional hook lets a game replace the shared sounds with its own (`sharedSounds`, `engine/README.md`, "The shared sounds"; `neuromancer/README.md` 9.1); a game that does not use it sounds as before.
- **Vibration** (`navigator.vibrate`) at key moments where the device supports it (Android; iPhones do nothing).
- **Sound and vibration settings, one for all games, kept on the device:** sound on/off (top bar button, **M**, or the Settings panel) and vibration on/off (Settings panel). Both on by default. Audio is suspended while paused, in the background and when muted.

### 4.7 Offline and caching
- Rely on the existing service worker (network first, cache fallback for same-origin files): **a game works offline after it has been played once**.
- Game code, frame styles and the engine stay out of the precache, so the install size is the same for people who never play. The one exception is the engine's tiny `difficulty.js`, which the app's bridge imports (repo check DI-11).
- A file a game needs only later, such as Icebreaker's theme icons, is fetched in the background when the game opens, so it is there offline too (the author, 2026-12-28).
- Known limit: each app update starts a new cache, so after an update a game must be played once online again before it works offline.
- Version bump with `python3 tools/bump.py` for every app change, as usual.

### 4.8 Settings (decided 2026-11-29; panel redesigned 2026-12-20)
One panel for every game, drawn by the engine in the game's frame style. It opens from **Settings** on the start, pause and game-over screens; **Done** (or Escape) goes back to the screen that opened it, with focus on its Settings button.

The panel's design was decided on the wayfinder map [Game settings panel](https://github.com/factor5/nova-archive/issues/162) (2026-12-20; reasons on its tickets, the split in [ADR 0002](../docs/adr/0002-settings-panel-game-rows-plug-in.md), diagrams in [`docs/settings-panel-architecture.md`](../docs/settings-panel-architecture.md)). It is built by the four pull requests under "Build plan" below; until each one merges, the code does as section 1 of the architecture file describes.

| Row | Shown | Kept | Applies |
|---|---|---|---|
| Sound | always | on the device, for all games | at once (the top bar button and **M** still work) |
| Vibration | where the device can vibrate | on the device, for all games | at once |
| Difficulty: Easy / Normal / Hard | if the game sets `"difficulty": true` | on the device, per game | from the next run |
| The game's own settings | if the game lists `settings` | on the device, per game | from the next run |
| Playtest settings (e.g. Spice Run's Start at level) | only with **Playtest tools in games** on (About page) | on the device, per game | from the next run |

- **Shared settings and game settings.** Sound, Vibration and Difficulty are the **shared settings**: they come first, look alike in every game, and a game cannot hide, replace or reorder them. A game's own rows are its **game settings**, after them. The engine draws the panel, places the rows, saves every choice and owns the timing; a game only fills the inside of its own rows ([ADR 0002](../docs/adr/0002-settings-panel-game-rows-plug-in.md)).
- **Two panes,** stacked: the shared settings first, then the game settings, a line between, and **Done** at the bottom, upright and on its side alike (until 2026-12-20 they sat side by side in landscape with Done beside the heading; see "Landscape same as upright" below). Labels sit beside their choices; a custom row can ask for its label above it (`"labelAbove": true`, 2026-12-28). In the game pane each row takes the whole width, one row per line; there are no row sizes and no columns to ask for (the author chose this layout, variant C, at the [prototype](https://github.com/factor5/nova-archive/issues/167)).
- **Two kinds of game row.** A **text row** is a list of text buttons the engine draws and handles, as before; a game with only text rows writes no settings code. A **custom row** is drawn in HTML and controlled by the game inside its own line: its buttons, taps, focus and keys, at a height it picks. A game marks it `"row": "custom"` in `game.json` and draws it from `game.js` (`engine/README.md`, "Settings"). One custom row sets one setting. A choice is one option in either kind.
- **Values are listed choices.** Every setting, text or custom, lists its choices in `game.json`, each with a text label, and its default is one of them. The label stays even when a custom row draws a picture: it is the accessible name of that choice's control, the fallback, and what the book page and tests use. A value that is not a listed choice is ignored. No sliders, live previews or sub-screens (not wanted by any game, 2026-12-20).
- **Normal is the tuning the author approved in playtests.** Each game decides what Easy and Hard change, in its `tuning.js` (Spice Run: the worm's hunting speed and the storm). Easy and Hard are first guesses until a playtest. The engine owns the three levels and their names (one small module, which the app imports too).
- **From the next run:** a change from the start screen starts the next run with it; from the game-over screen Done returns there and Play again starts the run with it; from the pause screen the run goes on unchanged and the pause screen says "Tap “Restart” to use them now". So a run never changes difficulty halfway and its score stays honest. A row cannot apply a choice in the middle of a run.
- **Best score per difficulty**, so an Easy run cannot set a best that Normal can never beat. The top bar shows the best for the run's difficulty; the start and game-over screens name the difficulty when it is not Normal. The book page shows "Best: 12", or "Best: Easy 20 · Normal 12 · Hard 5" once other difficulties have been played. Existing best scores count as Normal. A game can also keep one for each choice of one of its settings (`bestPer` in `game.json`; Icebreaker's boards, 2027-01-01).
- **Game settings** are for comfort and accessibility (control size, helper marks) or a choice of look only (Long Tour's ship), not to switch game features on and off (the exception, decided by the author 2027-01-01: each of Icebreaker's boards brings one special rule); a game describes them in its README.
- **Fitting upright is the game's job:** each game's Settings panel must fit an upright phone without scrolling, checked by a layout scenario. Icebreaker's may scroll (the author, 2026-12-28, for its theme icons). On its side the panel may scroll (next point); the engine keeps it scrollable, so a row is never out of reach.
- **Landscape same as upright** (the author, 2026-12-20, after playing the panel layout of PR 2 on the phone: "It doesn't sit well on landscape mode. Better make it look one and the same like in the portrait mode"). Decided in chat, built 2026-12-20:
  - Every panel (start, pause, game over and Settings) looks the same on its side as upright: Settings keeps its panes stacked, shared first, with Done at the bottom; the other panels keep their buttons in a column. The landscape-only sizes and placements in `engine/shell.css` go.
  - A panel taller than the screen scrolls; the author accepts that (asked: same layout with scrolling, or same layout with tighter landscape sizes; chose scrolling). On its side GM-48, GM-63, GM-114 and GM-120 now check that the panes are stacked with Done below them and that the panel stays on the screen and scrolls to Done; upright they still check that it fits without scrolling. GM-120 also checks that the pause screen keeps its buttons in a column on its side.
  - The games' own landscape panel rules go too (the author at the build): Spice Run, Long Tour and Icebreaker show their ornament above a panel on its side, and Long Tour's Ship picture keeps its upright size. Not changed: Long Tour's jump card squeezed on its side (the game's card, not an engine panel) and the Doomsday Book's map-and-panel landscape layout (the game's screen).
- **Every new game:** its spec Q&A decides whether it offers difficulty, what Easy and Hard change, and which settings it has, if any, and whether any needs a custom row. Difficulty and settings come after the game passes the success test, so Normal is tuned first; the rough build has only sound and vibration.
- **Playtest settings** (decided 2026-11-30) help the author test later parts of a game on the phone without playing up to them. They are marked `"playtest": true` in `game.json` and show only while the About page's switch **Playtest tools in games** is on (this device only). A saved playtest value is kept while the tools are off (2026-12-20). A run that uses one away from its default saves no best score and says so on the start and game-over screens.
- Not synced (section 7). No difficulty for Long Tour yet: it gets it in its own PR, with a playtest. Icebreaker has it since 2026-12-28 (`neuromancer/README.md` 6.1).

**Build plan** (2026-12-20, [Build plan](https://github.com/factor5/nova-archive/issues/170) and [scenarios](https://github.com/factor5/nova-archive/issues/171) tickets). Four pull requests, in this order, each one change with its own version bump and every game working after each merge; saved choices carry over.
1. **Settings data** (built 2026-12-20; nothing on screen changes): saved playtest values kept while the tools are off (values for settings no longer declared, and values that are not listed choices, are still dropped at the next save); one difficulty module imported by the engine and `js/games.js`; repo checks for the reserved ids `sound`, `vibrate` and `difficulty` and for a default that is not a listed choice. New scenario GM-116 on the released test game, which gains a playtest setting and Difficulty (the author's choice at the build: with the tools off the scenario needs a setting to change). The repo checks are DI-21 and DI-22.
2. **Panel layout** (built 2026-12-20; its landscape placement replaced the same day, "Landscape same as upright"): the two panes, Done beside the heading in landscape, one game row per line, `.gsets.many` and `.gset.gwrap` removed, the landscape rule hiding `.gpanel::before` moved from the engine into Spice Run's, Long Tour's and Icebreaker's `frame.css`, Done returning to the screen that opened Settings with focus on Settings. All four games move here, with no move PR of their own. GM-45 changes (Done on the game-over screen returns there; Play again starts a run on Hard); new GM-115 (Done from each screen, with focus) and a fit scenario for a test game with only the shared rows (it covers The Weight of the Living and Icebreaker), GM-120 on the released test game (GM-117 to GM-119 stay for the next two PRs). Made by the agent for the author's playtest to confirm or change: a row's choices wrap onto more lines when they do not fit its line (Spice Run's Start at level until its stepper on 2026-12-23, Long Tour's eleven ship names until the stepper), each at least 44 px wide; in landscape the choices and Done are 36 px tall, as in the prototype. The author playtests all four panels on the phone, upright and on its side.
3. **Custom rows** (built 2026-12-20): the `"row": "custom"` mark, the `rows` export from `game.js` (`rows[id](el, {value, choices, choose})`, returning an optional cleanup: the author's choice at the build), the text-row fallback, values that are not listed choices ignored, the repo check DI-23 for a mark without code or code without a mark; proved on the beta test game (new GM-117 and GM-118), Long Tour's Ship is the first real one (PR 4). The beta test game gains the two custom rows, so GM-44's "the settings offer only" line lists them too (the author's choice at the build: both test games were pinned by scenarios, and this was the smallest change).
4. **Long Tour: Ship stepper** (built 2026-12-20, `forever-war/README.md` 4.10): new GM-119; the PR removes the ship-pictures row from `forever-war/POSTPONED.md`. The author playtests it.

Unchanged through all four: GM-21, GM-44 (but for its row list, PR 3), GM-46, GM-47, GM-48, GM-52, GM-63, GM-113, GM-114. The steps "the setting X is Y" and "I set X to Y" work on both row kinds. Ids are as planned; the build takes the next free id if one has been used meanwhile. The start, pause and game-over panels stay as they are (out of scope).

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
- One intro line on the start screen, drawn from the approved plot moments. Wildward, with a story of its own, has a short page there instead (`deathworld/README.md` 24).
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
| `README.md` | The game's spec: plot moments, text, design, frame, tuning, difficulty and settings, playtest log, tests |
| `POSTPONED.md` | Postponed ideas, each with where it came from, why it waits and its return trigger (see below). A game with an `IDEAS.md` (Long Tour, Spice Run, Icebreaker, Wildward) keeps them in its **Postponed** table instead |
| `tests/<slug>.feature`, `tests/steps.js` | Game-specific scenarios and steps (Playwright Test, project `game-<slug>`) |
| `assets/` | Files the game needs, if any |

**Postponed ideas** (author, 2026-12-12): an idea the author puts off rather than drops is never lost. It goes into the game's postponed list (`POSTPONED.md`, or the **Postponed** table of its `IDEAS.md`) in the same commit as the decision, with where it came from, why it waits and its return trigger: *Next playtest*, *After playtest 2* (the scope rule, 9.3) or *When <decision> is made*. At each playtest `/playtest-notes` lists the ideas whose trigger has come and the author decides for each: keep waiting, drop it, or start on it now. Returning is the author's choice; a dropped idea moves to the file's **Dropped** table with the reason and is never deleted.

**Adding a game:** create the folder with the files above, run `python3 tools/bump.py` (rebuilds the catalog and precache list), and run the repo check and tests. Removing a game is deleting its folder and bumping again.

| Game | Book | Status | Package |
|---|---|---|---|
| Spice Run | *Dune* | released | [`dune/`](dune/README.md) |
| Long Tour | *The Forever War* | released | [`forever-war/`](forever-war/README.md) |
| Icebreaker | *Neuromancer* | released | [`neuromancer/`](neuromancer/README.md) |
| The Weight of the Living | *Doomsday Book* | beta (playtest round 1 built; the author plays it next) | [`doomsday-book/`](doomsday-book/README.md) |
| Wildward | *Deathworld* | beta (a new design, built in steps; a story of chapters, three of them built and the fourth begun) | [`deathworld/`](deathworld/README.md) |

## 7. Data and sync
- **Best score per game and difficulty (and per choice, with `bestPer`), and each game's settings, in local storage only** (4.8). Nothing written to `users/<uid>`; the Firestore document and the data-integrity checks are unchanged.
- **A game made anew under its old slug** sets `"edition"` in `game.json` (*Wildward*, 2026-12-29), so its best scores and saved progress start fresh.
- **A story longer than one run** saves its progress through the engine, on this device only like the best scores (*Wildward*, 2026-12-30, `engine/README.md`, `progress`).
- Syncing results may be added later if the author cares about scores across devices.

## 8. Phone requirements and performance
- **Reference phone:** Motorola Edge 30 (installed Android PWA).
- **Frame rate:** target 60 fps, never below 30 fps on the reference phone.
- **Start time:** about 1 second from tapping Play. This is a soft target, not a hard requirement: report if it is far off, do not over-tune.
- Touch only on the phone; keyboard also works on desktop.
- Large touch targets for shell buttons.
- **No text can be selected** in any game, for example by a long press: buttons (the author, 2027-01-01), and messages, dialogues and all other text (the author, 2027-01-02). One rule in `engine/shell.css` covers a game's own texts too.

## 9. Test plan and process

### 9.1 Automated (Playwright Test)
- `tests/features/13-games.feature` covers the shared shell: beta switch, Play, frame stylesheet, start screen, pause, resume and restart, auto-pause, back by button and by browser, best score, phone layout, the sound button (mute, kept, M key), a game's own shared sounds (GM-167), audio stopping on pause and in the background, the frame's strip and marks (GM-122 to GM-125), the vibration switch, How to play (GM-143), buttons whose text cannot be selected (GM-205), the panels' look and the run's record (GM-152) and the Settings panel (GM-21, GM-44, GM-115, GM-116, GM-120; custom rows and their text-row fallback, GM-117 and GM-118; a game's difficulty and options are tested with the game), the game icon on book cards, a released game showing without the switch (GM-24), and the Games tab: its cards, last played first, and leaving a game back to where it was started (GM-170 to GM-174). These scenarios play no real game: they play two test games (`tests/fixtures/games/`, one beta, one released, each on a book with no real game), served with a catalog that lists only them (step "the only games are the shell's test games" in `tests/steps/games.js`), so a broken game cannot fail the shell. GM-43 (with Icebreaker's scenarios) checks, with the real catalog, that the About page offers the switch only while a game is in beta.
- Steps any game can use (moving with the keyboard, turning the phone, the play area filling a wide screen, the game over screen, the best score, the sound log) live in `tests/steps/games.js`. Each game has its own Playwright Test project, `game-<slug>`, which loads `tests/fixtures.js`, `tests/steps/common.js`, `tests/steps/games.js` and the game's `tests/steps.js` only.
- Each game keeps its own scenarios in `games/<slug>/tests/`; `playwright.config.js` lists them in the game's project, and `npx playwright test --project game-<slug>` runs one game's. A change inside one game's folder runs only that game's scenarios (`tools/affected.py`, `tests/README.md` "Affected scenarios"). `tools/check.sh game <slug>` runs one game's sim tests and all its scenarios.
- Per game: a smoke check with a **fixed random seed** (loads, responds to input, a run can end) and tests for game logic that could break silently. The `@smoke` scenario is the proof that the real game still launches, since the shell plays only test games; repo check DI-20 fails when a game has none.
- **No fixed waits:** steps wait for a game state (`window.__gameState()`) and set speed and seed with `window.__gameTest`, so a test is not a race against the worm on a slow machine (repo check `check_waits.py`).
- **What gets an automated test:** the shell and wiring, and logic that could break silently. **Tuning values** (speeds, ranges, curves) get no tests: they change on purpose after playtests, and the author's playtests check them.
- Scenario ids are unique across all feature files (repo check DI-16). Retired, never reused: GM-15, GM-17, GM-36 and GM-37 (*Icebreaker*, now Node tests), GM-85 to GM-91 (*Slippage*), GM-92 (a KAPLAY fault), GM-93 to GM-100 (*Hold the Bleed*), GM-145 to GM-148 and GM-153 (*Deadly Zone*, *Wildward*'s first version).
- CI runs one job per game (`tests / game-<slug>`), beside `tests / app` and `tests / shell`, behind one required check, `tests / gate`, so every scenario that runs gates merges.
- Decided 2026-12-13: games stop sharing test state. Built: each game's own project and steps, CI per game, and the shell scenarios on test-only games (`tests/README.md`, "Separation between games").

### 9.2 Manual playtest (author, on the phone)

Before a playtest, robot players can show whether a game's choices are real: the method for all games is in [`evaluating-a-game.md`](evaluating-a-game.md).
Checklist for each playtest build:
- Starts quickly and plays smoothly.
- Controls feel right.
- The rules are understandable without explanation.
- A run lasts 2 to 5 minutes.
- Pause, background and resume work; the arrow back always reachable.
- Portrait and landscape both usable.
- Works offline after the first play.
- Sound clear and balanced on the phone speaker; vibration noticeable but not too much.
- If the game offers difficulty: Easy and Hard feel clearly easier and harder than Normal.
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
6. ~~Game 3, *Icebreaker* (*Neuromancer*): spec and plot moments (#21), rough playable build, *Long Tour* `released` (#22), playtest rounds 1 and 2 (#23, #24).~~ Passed (2026-11-29); `released`, the beta switch shows only while a game is in beta, the cap of 3 lifted.
7. Settings panel for all games, with difficulty and two options for *Spice Run* (2026-11-29, 4.8).
8. **Next:** *Spice Run* levels (`dune/README.md` section 10), then more games, one at a time, each with a spec Q&A, a rough playable build in beta, and playtests; same success test and stop rule as section 2. Once a game is approved, its status becomes `released`.
9. Game 4, *Doomsday Book*: first spec *Slippage* (2026-12-03, #54) and its nursing phase in `beta`, rejected after play; redesigned as *Hold the Bleed* (2026-12-05, #59), rejected after play; respecified as *The Weight of the Living* (2026-12-13), core build in `beta` (`doomsday-book/README.md` section 11).
10. Game 5, *Wildward* (*Deathworld*): first version, *Deadly Zone*, decided and built 2026-12-25, played twice, then set aside (branch `archive/deadly-zone-first-version`); a new design, agreed 2026-12-29, takes its place under the name *Wildward* (2026-12-29) and is built in steps (`deathworld/README.md` section 10).

GitHub Pages serves only `main`, so pull requests cannot be tried on the phone before merging; the beta switch is how unapproved games ship safely.

## 11. Later candidates (not committed)
- Other game ideas (one at a time, section 2): *The Martian* (resource puzzle: plan potato plots and water on a small base grid), *Hyperion* (quest with branching pilgrim stories).
- Cheap extras: data-only quiz modes, daily random book, "guess the book from three clues".
- Music, synced scores, if games multiply.
- Filters on the Games tab (genre, status, not played yet), at about 8 to 10 games; a genre filter first needs broader groups (Action, Puzzle, Strategy), as nearly every game has its own genre now.
- Home screen shortcuts to games (long-press the app icon, Android): a fixed list in the manifest, so it cannot follow the beta switch.

## 12. Risks
| Risk | Mitigation |
|---|---|
| Wrong plot details | Wikipedia as reference, own wording, author approves before text is written (5.1) |
| Scope creep | One game at a time, core-loop-only rule (9.3), stop rule (2) |
| Not fun on a phone | Rough playable build early, author playtests, two rounds then stop |
| Performance or battery on the phone | Delta-time movement, frame cap, engine size limit, reference phone |
| Copyright | Original mechanics, wording and art; no names, quotes, covers or copied text (5.2) |
| Engine heavier than expected | Measured before committing (4.1) |
| Unfinished games visible to visitors | Beta switch, hidden by default and offered only while a game is in beta |

## 13. Constraints from the existing app
- Static site on GitHub Pages, ES modules, no build step (`js/`, `css/`, `tools/bump.py` keeps the version consistent).
- Installable Android PWA with a service worker (network first for same-origin files, cache fallback).
- Tests: Gherkin scenarios on Playwright Test (`tests/`), gating merges via CI (`tests / gate`).
- `tools/bump.py` precaches the top-level `css/*.css` and `js/*.js` plus `games/catalog.js`; the engine and game packages stay out of the precache (4.7). Keep the bridge and the catalog small, since every install downloads them.
