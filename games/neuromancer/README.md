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
| Logic and drawing | `game.js` |
| Grid logic | `grid.js` (generation, the live network, black ICE, creeping ICE; pure functions, also loaded by the logic tests) |
| Tuning | `tuning.js` |
| Sound and vibration | `sounds.js` (section 9) |
| Frame | `frame.css` |
| Tests | `tests/neuromancer.feature`, `tests/steps.js` (Playwright Test, project `game-neuromancer`) (section 8) |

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
- **Grid card** (drawn in the canvas after each cracked grid; it stays 4 s, plus 3 s for each new ICE type it names, and a tap on it goes on sooner; the clock is stopped meanwhile): "+N s", one flavour line from moment 4, and the name of any ICE type that just unlocked. Flavour lines (in `game.js`):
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
- Same world rule as the other games: the shorter side of the play area is always 360 units, and the grid stays centred and scaled when the phone turns.
- Shapes drawn in code: cyan line tiles on black, magenta when live, deep red for black ICE, frost outline for locked tiles. Types are told apart by shape and motion as well as colour.
- No screen flashes with reduced motion.

### 4.7 Left out on purpose (section 9.3 of the main spec)
Until the author has played the core loop twice: no hint helper (moment 2), no AI-merge ending (moment 5), no upgrades, no hand-made levels.

## 5. Decorative frame
`frame.css`, loaded only when the game opens. CSS and inline SVG only.
- Palette: black, cyan, magenta, a little deep red. Clearly different from the app's green-on-black Terminal theme.
- Top bar: monospace title.
- Play area: a faint scanline overlay and a thin cyan border.
- Corners: circuit-trace ornaments.
- Panels: dark glass with a cyan rule.

## 6. Tuning
All values go in `tuning.js`. First guesses, checked by the author's playtests, not by tests.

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

## 8. Game-specific tests
In `tests/neuromancer.feature`, steps in `tests/steps.js` (Playwright Test, project `game-neuromancer`). The shared shell is covered by `tests/features/13-games.feature`, which drives this game as its beta example. No tests for tuning values.
- GM-33: solving a grid (seed 7, scripted taps at the cells' centres) cracks the core, raises the score, adds time and starts grid 2; then the clock runs out, "Out of time: the poison" with its tip, and the best score is kept.
- GM-34: tapping a tile turns it a quarter turn clockwise.
- GM-35: on grid 3, a locked tile does not turn on a tap; press and hold unlocks it and spends one icebreaker.
- GM-36: 450 generated grids (every size, 4 locked and 3 black ICE each) are solved by turning their path tiles; no locked path tile is the wrong way round, no black ICE on a path, none starts solved or touching black ICE.
- GM-37: creeping ICE, run to exhaustion on 150 grids, never picks a path tile, black ICE or a locked tile.
- GM-38: with seed 21, on grid 5 once black ICE is live, turning a live path tile into it ends the run with "Burned by black ICE" and its tip. The taps are planned in the page with the game's own `grid.js`.
- GM-39: turning the phone mid-run keeps the game going with the whole grid on the screen.
- GM-40: a run plays its key sounds and vibrates (only that each moment fires). The icebreaker sound is checked in GM-35 and the black ICE crash in GM-38; the creeping ICE tick has no browser test (it needs grid 8).
- GM-43: with the real catalog, the About page offers the beta switch only while a game is in beta, and Icebreaker shows without it.
- GM-42: tapping the grid card starts the next grid (the game records whether a card ended by a tap or by time).
- GM-41 (manual): the playtest checklist on the phone.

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
