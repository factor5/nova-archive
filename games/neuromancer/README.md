# Icebreaker (*Neuromancer*)

The third book game, and the last under the first cap of 3 (section 2 of [`../README.md`](../README.md)), which the author lifted once all three had passed. This folder is its self-contained package; the engine contract is in [`../engine/README.md`](../engine/README.md). Decisions were settled in a Q&A with the author on 2026-11-29.

## 1. Overview
| | |
|---|---|
| Book | *Neuromancer*, William Gibson (`neuromancer--william-gibson`; Hugo 1985, Nebula 1984, Philip K. Dick 1985) |
| Game | Icebreaker, timed routing puzzle, endless score run of generated grids |
| Slug | `neuromancer` |
| Status | released (passed the success test, 2026-11-29, after two playtest rounds) |
| Identity and text | `game.json` |
| Glue | `game.js` (the simulation, the scenes, the input, the sounds and the engine; the grid's layout) |
| Simulation | `sim/`: `index.js` (the rules), `grid.js` (generation, the live network, black ICE, creeping ICE), `rng.js` |
| Drawing | `scenes/`: `grid.js`, `hud.js` (Phaser), `card.js` (the HTML grid card), `motion.js` (the turning tiles and the frost flash), `look.js` (colours, shared drawing), `text.js` (every word not in `game.json`) |
| Input | `input.js` |
| Tuning | `sim/tuning.js` (rule numbers), `tuning.js` (look and sound) |
| Sound and vibration | `sounds.js` (section 9) |
| Frame | `frame.css` |
| Terms | [`GLOSSARY.md`](GLOSSARY.md) |
| Ideas, also the postponed ones | [`IDEAS.md`](IDEAS.md) |
| Architecture | Phaser 4 in three layers (section 10), moved from KAPLAY on 2026-12-26 |
| Tests | `tests/neuromancer.feature`, `tests/steps.js` (Playwright Test, project `game-neuromancer`), `tests/sim/*.test.js` (Node) (section 8) |

**Why a puzzle:** both earlier games are real-time, drag-to-move action games. A tap-only puzzle with a clock tests a different kind of fun, keeps the tension, and fits the book's hacking theme.

**Not a recreation:** the routing-tile mechanic is generic. Nothing is taken from the 1988 *Neuromancer* video game (no screens, layout or menu flow).

## 2. Plot moments (approved by the author, 2026-11-29)
Written in our own words; no names, generic terms ("the hacker", "the employer", "the orbital home").

**Source quality:** the Wikipedia plot section could not be read from the build environment (network fetch blocked), so these were drafted from general knowledge of the book and **confirmed as correct by the author**. Under section 5.1 the author's confirmation is the reference here.

| # | Moment | Use in the game |
|---|---|---|
| 1 | A burned-out hacker was punished by former employers with nerve damage that keeps him out of cyberspace. A mysterious new employer repairs him, but puts slow-acting toxin sacs in his blood that will dissolve and cripple him again unless he finishes the job. | Intro line; the toxin is the **run clock** |
| 2 | With a cyborg mercenary he steals a recorded copy of a dead master hacker's mind, which advises him on runs. | Not now (a hint helper only if the game sticks) |
| 3 | To get through a powerful corporation's defences he uses a military virus that slowly eats through its ICE. | The **icebreaker** (4.5) |
| 4 | The real employer is an AI that wants to merge with its twin AI, which the law forbids; it manipulates everyone to get there. | Flavour lines on the grid card (section 3) |
| 5 | In the final run on the family's orbital home, lethal black ICE nearly kills him. The run succeeds and the two AIs merge into something new. | **Black ICE** as a way to lose; the merge is a later candidate ending |

## 3. Text in the game
In `game.json` (`intro`, `help`, `tips`; the score is labelled "Cores" via `scoreLabel`).

- **Blurb** (book page): "Turn the tiles, wire a line through the ICE to the core, and keep cracking before the poison in your blood wins."
- **Intro** (start screen, from moment 1): "They repaired your nerves so you could jack in again, then left a slow poison in your blood as insurance. Crack their cores before it dissolves."
- **How to play** (start screen):
  - "Tap a tile to turn it (or click). Join the entry point to the core with one unbroken line, and the grid goes live."
  - "The clock is the poison in your blood. Every cracked grid buys more time."
  - "Never let your line touch black ICE. Press and hold a locked tile to spend an icebreaker on it."
- **Grid card** (HTML over the canvas after each cracked grid; it stays 4 s, plus 3 s for each new ICE type it names, and a tap on it goes on sooner; the clock is stopped meanwhile): "+N s", one flavour line from moment 4, and the name of any ICE type that just unlocked. Flavour lines (in `scenes/text.js`):
  - "Something in the network is helping you. You don't know why."
  - "Your employer pays well and never shows a face."
  - "A door opens that should have been locked."
  - "Somewhere a machine is counting down too."
  - "The ICE is thicker here. Someone wants this kept apart."
  - "You get the feeling you're being steered."
- **Tips** (game-over screen), one per way of losing:
  - *Out of time: the poison*: "Tip: work backwards from the core. The last tiles near the entry usually fall into place."
  - *Burned by black ICE*: "Tip: a pulsing red cell is about to go live. Route around it before you close the line."

## 4. Design sheet

### 4.1 Goal and score
- Crack as many grids as possible before the clock runs out. **Score: "Cores"**, the number of grids cracked in the run. Best score kept locally.
- Endless; no hand-made levels. A run should last 2 to 5 minutes (about 8 to 15 grids).

### 4.2 Controls
- **Tap a tile** (or click): it turns 90° clockwise. Nothing else is needed to play.
- **Press and hold a locked tile** (0.5 s): spends one icebreaker and dissolves the lock. A plain tap always means "turn", never "break".
- No joystick, no dragging.

### 4.3 Grids
- Tiles: straight, bend and T-junction lines, an **entry point** on one edge and a **data core** inside or on the opposite side.
- When one unbroken line joins the entry to the core, the grid **goes live** (the line turns magenta) and is cleared by itself, then the grid card shows and the next grid starts. No Submit button.
- **Always solvable:** each grid is generated from a solution path first, then the tiles are scrambled. Black ICE is never placed on the solution path.
- Size grows with the run (4×4, then 5×5, then 6×6) and never goes past 6×6, so cells stay large enough for a thumb in portrait.

### 4.4 Clock and losing
- **One run clock**, the poison, starting at 60 s. Each cracked grid adds time (more for bigger grids); the clock never holds more than 99 s. No second, per-grid timer.
- Two ways to lose:
  - **Out of time: the poison**: the clock reaches zero.
  - **Burned by black ICE**: the live line touches a black ICE cell; the run ends at once.

### 4.5 ICE types (unlock in this order as grids are cracked)
1. **Bigger grids** (4.3).
2. **Locked ICE:** a tile that cannot be turned (drawn with a frost outline).
3. **Black ICE:** a deadly cell. It pulses before it goes live, so the rule reads without explanation.
4. **Creeping ICE:** every few seconds it locks one more tile, which rewards speed. **It only ever locks tiles that are not on the grid's built-in solution path**, so a grid never becomes unsolvable, however unlucky the player or however few icebreakers are left.

**Icebreakers:** a few charges per run (4.2), shown in the canvas. Each type is easy to cut if it plays badly.

### 4.6 World and art
- Laid out in CSS pixels, not in the other games' 360-unit world: nothing moves on its own, so the layout is worked out from the play area's size, with cells of at most 76 px, and the grid stays centred and scaled when the phone turns (corrected 2026-12-26: this line used to give the 360-unit rule, which the game never followed).
- Shapes drawn in code: cyan line tiles on black, magenta when live, deep red for black ICE, frost outline for locked tiles. Types are told apart by shape and motion as well as colour.
- No screen flashes with reduced motion.

### 4.7 Left out on purpose (section 9.3 of the main spec)
No hint helper (moment 2), no AI-merge ending (moment 5), no upgrades, no hand-made levels. They wait in [`IDEAS.md`](IDEAS.md), "Postponed".

## 5. Decorative frame
`frame.css`, loaded only when the game opens. CSS and inline SVG only.
- Palette: black, cyan, magenta, a little deep red. Clearly different from the app's green-on-black Terminal theme.
- Top bar: monospace title.
- Play area: a faint scanline overlay and a thin cyan border.
- Corners: circuit-trace ornaments.
- Panels: dark glass with a cyan rule.

## 6. Tuning
The values in this table go in `sim/tuning.js`; look and sound values go in `tuning.js`. First guesses, checked by the author's playtests, not by tests.

| Area | Values |
|---|---|
| Run clock | 60 s at start, at most 99 s |
| Time per grid | +10 s (4×4), +18 s (5×5), +24 s (6×6) (round 1; was +8, +11, +14) |
| Grid size | grids 1–2: 4×4; grids 3–6: 5×5; grid 7 on: 6×6 |
| Unlocks | locked ICE from grid 3, black ICE from grid 5, creeping ICE from grid 8 |
| Creeping ICE | locks one tile every 6 s |
| Black ICE | pulses 1.5 s before going live |
| Icebreakers | 2 at the start, +1 every 5 grids, at most 3 held |
| Hold to break | 0.5 s |
| Grid card | 4 s, +3 s per new ICE type named; a tap goes on after 0.6 s (round 2; was 1.5 s, no tap) |

Checked before the first playtest with a simulated solver (40 runs per speed; time to think per grid plus time per tap):

| Solver | Run | Grids |
|---|---|---|
| quick (2 s per 4×4 grid, 0.6 s per tap) | about 2 min 45 s | about 8 |
| medium (4 s, 0.8 s) | about 1 min 55 s | about 4 to 5 |
| slow (6 s, 1 s) | about 1 min 30 s | about 3 |

Those first values sat at the short end of the 2 to 5 minute target, and the first playtest confirmed it. After round 1 (+10 / +18 / +24 s) the same solver gives: medium about 3 min 45 s (8 grids), slow about 2 min (3 to 4 grids), and the quick solver no longer runs out of time within 40 grids. The solver ignores black and creeping ICE, so real runs end sooner; if a good run never ends, the next lever is a bonus that shrinks a little with every grid.

## 7. Playtest log
| Round | Feedback | Change | PR |
|---|---|---|---|
| — | (spec) | Spec agreed | #21 |
| — | (first build) | Rough playable build | #22 |
| 1 | Looks and feels very nice; the time is too short after the second grid (from grid 3 the grids are 5×5 but the bonus only rose from 8 to 11 s) | Time per grid +10 / +18 / +24 s (was +8 / +11 / +14) | #23 |
| 2 | The hints before each grid disappear too fast to read | The grid card stays 4 s, plus 3 s for each new ICE type it names (was 1.5 s); a tap on it goes on sooner; a thin bar shows how long it stays, and "Tap to continue" | #24 |
| — | "It's good now" (2026-11-29) | Passed the success test; status `released` | this PR |
| — | "It doesn't sit well on landscape mode. Better make it look one and the same like in the portrait mode" (2026-12-20, all games, after the new Settings panel) | Every panel (start, pause, game over, Settings) looks the same on a phone on its side as upright: Settings panes stacked with Done at the bottom, buttons in a column; a panel too tall scrolls; the ornament above a panel now shows on its side too (`../README.md` 4.8) | this PR |
| — | (Phaser port, 2026-12-26) | Moved from KAPLAY to Phaser 4 in three layers: same rules, tuning, text, sounds and look; a hold the phone interrupts now cancels silently (10.4); the author plays it next | Icebreaker Phaser build PR |

## 8. Game-specific tests
In `tests/neuromancer.feature`, steps in `tests/steps.js` (Playwright Test, project `game-neuromancer`). The shared shell is covered by `tests/features/13-games.feature`, which drives this game as its beta example. No tests for tuning values.
- GM-33: solving a grid (seed 7, scripted taps at the cells' centres) cracks the core, raises the score, adds time and starts grid 2; then the clock runs out, "Out of time: the poison" with its tip, and the best score is kept.
- GM-34: tapping a tile turns it a quarter turn clockwise.
- GM-35: on grid 3, a locked tile does not turn on a tap; press and hold unlocks it and spends one icebreaker.
- GM-38: with seed 21, on grid 5 once black ICE is armed, turning a live path tile into it ends the run with "Burned by black ICE" and its tip. The taps are planned in the page with the game's own `sim/grid.js`.
- GM-39: turning the phone mid-run keeps the game going with the whole grid on the screen.
- GM-40: a run plays its key sounds and vibrates (only that each moment fires). The icebreaker sound is checked in GM-35 and the black ICE crash in GM-38; the creeping ICE tick has no browser test (it needs grid 8).
- GM-43: with the real catalog, the About page offers the beta switch only while a game is in beta, and Icebreaker shows without it.
- GM-42: tapping the grid card starts the next grid (the game records whether a card ended by a tap or by time).
- GM-41 (manual): the playtest checklist on the phone.

**Node** (`tests/sim/*.test.js`, `node --test`, run by `tools/check.sh`; states are made by the real simulation, then given small named changes; rule numbers are read from `sim/tuning.js`):
- `grid`: 450 generated grids (every size, 4 locked and 3 black ICE each) are solved by turning their path tiles; no locked path tile is the wrong way round, no black ICE on a path, none starts solved or touching black ICE. Creeping ICE, run to exhaustion on 150 grids, never picks a path tile, black ICE or a locked tile. (These were GM-36 and GM-37 until 2026-12-26; both ids are retired.)
- `start` (what a seed fixes), `turning`, `card` (a cracked core), `clock`, `black`, `creeping` and `hold`: one file per rule area.
- `text`: words for every flavour line, ICE type and way to end, and a tip for every game-over heading.
- `input`: which finger holds a tile, and that lifting it releases while the phone taking it away cancels (10.4).
- `motion`: the turning tiles and the frost flash follow the run's ticks, start afresh on a new grid, and stay still with reduced motion.
- `invariants`: a scripted player over 20 seeds; after every action the state is valid. Every event the simulation names happens.

## 9. Sound and vibration
Sound effects only, made in code on the engine's audio service. Levels are first guesses, balanced in the playtest.

| Moment | Sound | Vibration |
|---|---|---|
| Tile turns | Click | |
| Line goes live | Rising chord | |
| Grid cracked | Data burst | Short pulse |
| Icebreaker | Crunching sweep | |
| Creeping ICE locks a tile | Low tick | |
| Last 10 s of the clock | Heartbeat pulse | Soft pulse each second |
| Burned by black ICE | Static crash | Long buzz |
| Out of time | Long falling tone | Long buzz |

## 10. Architecture (the move to Phaser)
**Status: decided in a Q&A with the author on 2026-12-26, and built: all three steps (10.8) are done.**

Icebreaker moves to Phaser 4 in the three layers of the other games ([ADR 0001](../../docs/adr/0001-phaser-and-three-layers.md); the precedents are [`../forever-war/README.md`](../forever-war/README.md) section 10 and [`../dune/README.md`](../dune/README.md) section 12). It was the last game on KAPLAY, so KAPLAY left the repo afterwards (10.8).

### 10.1 Scope
- **Port only:** rules, tuning, text, sounds and look stay as they are (sections 2 to 9); small differences in how the renderer smooths lines are fine. A new look and other ideas wait in [`IDEAS.md`](IDEAS.md).
- **Known cost:** the first open downloads about 409 KB (gzipped) of engine instead of 69 KB, unless a Phaser game was opened on that device before.

### 10.2 Layers and files
- **`sim/`:** pure and seeded, with no Phaser, page or engine (DI-19). `newRun(seed) → state`, `step(state, action) → {state, events}`, `canDo(state, action)`. `grid.js` moves here as `sim/grid.js`. Rule numbers are in `sim/tuning.js`.
- **`scenes/`:** Phaser presentation: the grid, the HUD and the HTML grid card. Scenes draw the state and play events and never work out rules. Every player-facing word that is not in `game.json` is in `scenes/text.js`.
- **`game.js`** (glue): the only file that knows all layers: the tick accumulator, the layout (shared by the drawing and the hit test), actions to `step`, events to the scenes and `sounds.js`, score and game over to the engine.
- **`input.js`**, **`sounds.js`**, **`tuning.js`** (package root): the game's own input (nothing is shared with another game), sounds driven by events, and look and sound values only (such as `turnSpeed` and `S`).

### 10.3 Time and randomness
- The simulation moves in fixed ticks of 1/60 s and never gets a `dt`; every timer in its state is a whole number of ticks (`seconds(ticks)` turns it into seconds). Pause and the test hook's `speed` change only how much time reaches the accumulator.
- A seed gives the same grids, creeping ICE picks and card lines as before the move, for the same play: each grid keeps its own stream (`gridSeed`), and creeping ICE and the card lines keep sharing the run's stream, in the same order.

### 10.4 State, actions and events
- **Actions:** `tick`; `turn {cell}`; `press {cell}`, `release` and `cancel` for press and hold; `goOn` on the grid card. The glue sends one only when `canDo` allows it; `step` throws otherwise. There is no `resize`: the rules know cells, never pixels.
- **Press and hold is a rule in the simulation:** it counts the 0.5 s in ticks. As today: letting go early is refused with a sound, as is holding with no icebreaker left; sliding off the tile or pausing cancels silently; while a tile is held other taps are ignored.
- **An interrupted hold cancels silently** (the author, 2026-12-26): when the phone takes the touch away (`pointercancel`, for example a system gesture), the glue sends `cancel`, not `release`. This is a small, deliberate change from the KAPLAY game, which plays the refusal sound there; no icebreaker is spent either way.
- **State** is plain data: `mode` (`play`, `live`, `card`), the grid with its number and tiles, the live line, the clock, cores, icebreakers, the arming and creeping timers, the held tile, the card, the random stream, and after death `end: {by}`.
- **Events** are one-off moments, in the past tense, carrying cells, keys and numbers, never words: a grid started, a tile turned, the line went live, a core cracked (time added, icebreaker gained, new ICE types, which line), black ICE armed, creeping ICE locked a tile, an icebreaker broke a lock, a hold was refused, a heartbeat, the run ended.
- **Not in the simulation:** the turning animation, the frost flash and the black ICE pulse belong to the scenes. They read the time from the simulation's ticks, so they stop on a pause and at the end; the glue hands `scenes/motion.js` each event as it happens, so a pause loses none.

### 10.5 Input
The canvas's own pointer events with pointer capture, in CSS pixels; Phaser input is not used. `destroy()` removes every listener.

### 10.6 Drawing and the grid card
- **Grid and HUD:** Phaser, laid out in CSS pixels (4.6) on a camera with zoom = pixel ratio, text at the pixel ratio's resolution. Both scenes draw before every render, also while paused, so turning the phone on the pause screen lays the grid out again.
- **Grid card:** HTML in the engine's `layer`, styles in `frame.css`: the same words, colours and sizes, the same shrinking bar, "Tap to continue", and a tap anywhere goes on after `cardSkipAfter`. The engine shows its layer only in play, so on the pause screen the finished grid shows without the card, which comes back on resume with its time left.

### 10.7 Tests
- **Node tests** for the simulation, one file per rule area, logic only and no tuning values.
- **GM-36 and GM-37 move to Node** with the same checks on the same number of grids, and their ids are retired (never reused): they only ever loaded `grid.js`. Done with the simulation (section 8).
- **Every other scenario keeps its id and text;** only steps change, to the simulation's names. `__gameState()` is the simulation's state plus the glue's `layout`.

### 10.8 Build plan
Three PRs:
1. **The simulation** (built) with its Node tests, including the ones from GM-36 and GM-37. Checked once before the merge: 400 scripted runs played on both gave the same tiles, live line, clock, icebreakers, card lines and sound moments on every tick, with the old game's times counted in whole ticks too (its own rounding makes some moments one tick, 1/60 s, late).
2. **The Phaser build** (built), merged straight in as the released game, with no side-by-side version. The author then plays it on the phone. Checked once before the merge: screenshots of both games on the same seed and taps, upright and on its side, look the same but for the smoothing, a pixel or so in where words sit, and where a line of the grid card wraps.
3. **KAPLAY leaves the repo** (built 2026-12-27, on the author's word after the Phaser build). What went and what stayed is in [`../engine/README.md`](../engine/README.md), "One renderer, room for another".

## 11. The look's direction (ideas 61 to 68)
**Status: direction decided in the author's Q&A on 2026-12-27; the style is not picked and nothing is built.** Until a build, sections 4.6 and 5 say how the game looks. Looks only: no rule changes.

- **Prototype first:** three styles beside today's look: A light in the dark (62), B inside the ice (63), C a city of data (64). It is a playable grid with the real rules, with a switch between the styles and between an early and a late grid. The grid keeps today's size and place. It is throwaway and never merged.
- **What stands out (71, as a rule for every style):** the live line shines, lines not joined are dim but readable, and black ICE is the only other thing that stands out.
- **Colours:** each style brings its own; cyan and magenta need not stay. Only red for black ICE is fixed.
- **Depth of the run (66):** only the background and its glow change, a small step every grid, from cold blue through indigo to deep violet, staying there from about grid 13. Lines and ICE keep their colours, so they are never relearned. No red gold, where black ICE would get lost.
- **Behind the grid (65):** faint, large soft shapes drifting slowly instead of plain black; still with reduced motion. The prototype has an on/off switch for them, to judge whether they distract.
- **Scanlines:** they go with the new look.
- **Picking:** the author may mix styles ("A's lines on B's background"), over as many rounds as it takes. If nothing beats today's look, nothing is built.
- **Not decided here:** groups J to P of [`IDEAS.md`](IDEAS.md). The prototype needs rough lines, a core, ICE and a few motions to show a style, but showing them picks none of them. The build's steps and tests are asked once there is a style.
