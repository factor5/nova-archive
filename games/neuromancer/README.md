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
| Simulation | `sim/`: `index.js` (the rules), `grid.js` (generation, the live network, black ICE, where frost grows), `rng.js` |
| Drawing | `scenes/` (11.7): the shared base, `network/`, `foundry/`, `neon/`, `glass/`, `biomech/`, `synapse/`, `coolant/`, `plague/`, `hollow/` and `station/` (the themes), `card.js` (the HTML grid card), `loading.js` (the loading bar), `text.js` (every word not in `game.json`) |
| Settings | Difficulty (6.1), a text row; Board (11.4; the setting `theme`), a custom row in `themerow.js` |
| How to play | `whatiswhat.js` (12.7); its pictures, `help/<theme>.webp` |
| Input | `input.js` |
| Tuning | `sim/tuning.js` (rule numbers), `tuning.js` (look and sound) |
| Sound and vibration | `sounds.js` (what plays when) and `sounds/` (how it is made) (section 9) |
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
- **Start screen** (`help`): how to turn tiles and join the line, what the core gives, and that the clock is the poison.
- **How to play** (from the start and pause screens; those lines, then `helpMore`): a list of what is what, with a picture of each thing from the board in use (12.7).
- **Grid card** (HTML over the canvas after each cracked grid; it stays 4 s, plus 3 s for each new thing it names, and a tap on it goes on sooner; the clock is stopped meanwhile): "+N s", one flavour line from moment 4, the icebreakers gained, and one line for any ICE type or shard that is new on the next grid. Flavour lines (in `scenes/text.js`):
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
- **Press and hold a locked tile** (0.5 s): spends one icebreaker and dissolves the lock; with none left it spends 15 s of the clock, shown by a yellow-green ring in every board (12.2). A plain tap always means "turn", never "break". In Biomech a tile that has set takes the same hold (12.14).
- No joystick, no dragging.

### 4.3 Grids
- Tiles: straight, bend and T-junction lines, an **entry point** on one edge and a **data core** inside or on the opposite side.
- When one unbroken line joins the entry to the core (in Synapse to both cores, 12.15), the grid **goes live** (the light runs along the whole line to the core) and is cleared by itself, then the grid card shows and the next grid starts. No Submit button.
- **Always solvable:** each grid is generated from a solution path first, then the tiles are scrambled. Black ICE is never placed on the solution path. Some locks on it stand the wrong way round and have to be broken (12.2).
- Size grows with the run (4×4, then 5×5, then 6×6) and never goes past 6×6, so cells stay large enough for a thumb in portrait.

### 4.4 Clock and losing
- **One run clock**, the poison, starting at 60 s on Normal (6.1). Each cracked grid adds time (more for bigger grids); the clock never holds more than 99 s. No second, per-grid timer.
- Two ways to lose:
  - **Out of time: the poison**: the clock reaches zero.
  - **Burned by black ICE**: the live line touches a black ICE cell; the run ends at once.

### 4.5 ICE types (unlock in this order as grids are cracked)
1. **Bigger grids** (4.3).
2. **Locked ICE:** a tile that cannot be turned (drawn with a frost outline).
3. **Black ICE:** a deadly cell. It pulses before it goes live, so the rule reads without explanation.
4. **Frost** (12.6; creeping ICE until 2027-01-01): it grows from a locked tile onto one beside it for a few seconds, then locks it. Turning that tile shakes it off; breaking the lock it comes from stops it. It can take any tile but black ICE and some special tiles (12.12 to 12.14), also one of the route, so it rewards speed and attention.

**Icebreakers:** a few charges per run (4.2), shown in the canvas; more come from shards and from time over the clock's limit (12.2). Each type is easy to cut if it plays badly.

### 4.6 World and art
- Laid out in CSS pixels, not in the other games' 360-unit world: nothing moves on its own, so the layout is worked out from the play area's size, with cells of at most 76 px, and the grid stays centred and scaled when the phone turns (corrected 2026-12-26: this line used to give the 360-unit rule, which the game never followed). The case round the grid counts too: all of it shows between the HUD and the lower edge, so on a phone on its side the cells are a little smaller (2026-12-28).
- The look is a theme's (section 11), chosen in Settings. In Foundry: steel plates with copper lines, a blue-white arc along the live line, a red-lit saw for black ICE, a striped clamp with frost on a locked tile. Types are told apart by shape and motion as well as colour.
- With reduced motion the background and the effects stand still.

### 4.7 Left out on purpose (section 9.3 of the main spec)
No hint helper (moment 2), no AI-merge ending (moment 5), no upgrades, no hand-made levels. They wait in [`IDEAS.md`](IDEAS.md), "Postponed".

## 5. Decorative frame
`frame.css`, loaded only when the game opens. CSS only, in the colours and letters of the run's theme (11.5): the glue calls `frame.set('look', id)`, and the styles go by `data-look`. Clearly different from the app's themes in every look.

**Network** (also what shows for the moment before the game's code has loaded)
- Palette: a rack in blue-black metal, pale blue light; a fine line of light from turquoise to violet under the top bar and along the top of a panel.
- Letters: plain ones (SF Pro Display, Segoe UI, Roboto or the phone's own).
- Play area: a metal frame with a row of small lamps on each corner, one of them amber on the right.
- Panels and buttons have small round corners; the main buttons are pale blue, the others dark blue with a lit lower edge.
- Loading bar and grid card: clear blue, as the clock's.

**Foundry**
- Palette: dark painted steel, amber, a black and yellow hazard stripe.
- Letters: narrow (Roboto Condensed, Arial Narrow or the phone's own condensed font).
- Top bar: a steel beam with an amber title and a hazard stripe under it.
- Play area: a steel frame with a round bolt on each corner.
- Panels: a painted plate with a hazard stripe along its top; the main buttons amber, the others steel.
- Loading bar and grid card: the same amber lamp as the clock's.

**Neon city**
- Palette: dark violet panels with thin cyan edges, a cyan to magenta line of light under the top bar and along the top of a panel.
- Letters: a terminal's (the phone's own monospace font) for titles, buttons, numbers and the grid card.
- Panels and buttons have two round corners and two sharp ones; the main buttons are cyan, the others violet.
- Loading bar and grid card: cyan, as the clock's.

**Black glass**
- Palette: black gloss with one soft reflection across it, thin cyan edges, a cyan line of light under the top bar and along the top of a panel.
- Letters: light and spaced out (Helvetica Neue, Roboto or the phone's own font).
- Play area: a black frame with a thin angle of light on each corner.
- The buttons in the top bar have their corners cut off, panels and their buttons have sharp ones; the main buttons are pale cyan glass, the others black glass.
- Loading bar and grid card: cyan, as the clock's.

**Biomech**
- Palette: dark violet-grey cartilage, pale bone, a row of small vertebrae under the top bar and along the top of a panel.
- Letters: with serifs (Georgia, Noto Serif or the phone's own).
- Play area: a frame with soft round corners and a knuckle of bone on each.
- Panels and buttons are swollen and rounded, a little uneven; the main buttons are pale bone, the others cartilage.
- Loading bar and grid card: misty blue, as the clock's.

**Synapse**
- Palette: deep blue tissue under a wet film, soft pale blue light, no metal; a gleam under the top bar and along the top of a panel.
- Letters: round ones (the phone's own, Avenir Next or Nunito).
- Play area: a frame with wide round corners and a small lit cell on each.
- Panels and buttons are very round; the main buttons are pale blue, the others deep blue.
- Loading bar and grid card: clear blue, as the clock's.

**Coolant**
- Palette: black chrome with a wet blue shine, pale blue light; a clear hose under the top bar and along the top of a panel.
- Letters: narrow ones (the phone's own, Avenir Next Condensed or Roboto Condensed).
- Play area: a chrome frame with round corners and a round fitting with a blue eye on each.
- Panels and buttons are round-ended; the main buttons are pale polished chrome, the others dark chrome.
- Loading bar and grid card: clear blue, as the clock's.

**Plague**
- Palette: smoked violet glass with a lilac edge, like the lid of a culture dish; a lilac gleam under the top bar and along the top of a panel.
- Letters: a laboratory's (the phone's own monospace font) for titles, buttons, numbers and the grid card.
- Play area: a glass frame with wide round corners and a small cell with a lit nucleus on each.
- Panels and buttons are very round; the main buttons are pale lilac, the others dark violet.
- Loading bar and grid card: lilac, as the clock's.

**Hollow**
- Palette: wet concrete gone green, pale worn stone; a rail of iron studs under the top bar and along the top of a panel.
- Letters: heavy ones (Arial Black, Roboto Black or the phone's own bold); the small buttons in Settings have ordinary bold ones, which fit.
- Play area: a stone frame with moss in two of its corners and a round iron stud on each.
- Panels and buttons have small round corners; the main buttons are pale stone, the others dark green-grey.
- Loading bar and grid card: pale daylight, close to the clock's.

**Station**
- Palette: pale hull plates in the dark, brass, warm white light; a thin line of sunrise, blue to orange, under the top bar and along the top of a panel.
- Letters: light and clear (Avenir Next, Segoe UI, Roboto or the phone's own).
- Play area: a metal frame with a brass bolt on each corner.
- Panels and buttons have large round corners; the main buttons are warm white, the others grey plates, with a brass ring round those in the top bar.
- Loading bar and grid card: warm white, as the live line.

## 6. Tuning
The values in this table go in `sim/tuning.js`, with Easy's and Hard's (6.1, `D`); look and sound values go in `tuning.js`. First guesses, checked by the author's playtests, not by tests.

| Area | Values |
|---|---|
| Run clock | 60 s at start, at most 99 s |
| Time per grid | +10 s (4×4), +18 s (5×5), +24 s (6×6) (round 1; was +8, +11, +14) |
| Grid size | grids 1–2: 4×4; grids 3–6: 5×5; grid 7 on: 6×6 |
| Unlocks | locked ICE from grid 3, black ICE from grid 5, frost from grid 8 |
| Frost | rests 3 s, then grows for 4 s; after grid 13 it grows 0.4 s faster every 3 grids, down to 2.4 s |
| Black ICE | pulses 1.5 s before going live |
| Icebreakers | 2 at the start, at most 3 held |
| Locks in the way | none on 4×4, one on 5×5, one or two on 6×6 |
| Price of an icebreaker | 15 s: to buy one on the spot, or over the 99 s limit to fill one |
| Shards | on grid 3 and every second grid after it, up to 3 tiles off the route |
| Special tiles (12.9) | from grid 2; linked tiles: one pair on 4×4 and 5×5, two on 6×6; one-way tiles: two, three and four; dark tiles: three, six and nine; a crossing tile: one on every grid; brittle tiles: two, three and four; two cores on every grid |
| Hold to break | 0.5 s |
| Grid card | 4 s, +3 s per new thing named; a tap goes on after 0.6 s (round 2; was 1.5 s, no tap) |

Checked before the first playtest with a simulated solver (40 runs per speed; time to think per grid plus time per tap):

| Solver | Run | Grids |
|---|---|---|
| quick (2 s per 4×4 grid, 0.6 s per tap) | about 2 min 45 s | about 8 |
| medium (4 s, 0.8 s) | about 1 min 55 s | about 4 to 5 |
| slow (6 s, 1 s) | about 1 min 30 s | about 3 |

Those first values sat at the short end of the 2 to 5 minute target, and the first playtest confirmed it. After round 1 (+10 / +18 / +24 s) the same solver gives: medium about 3 min 45 s (8 grids), slow about 2 min (3 to 4 grids), and the quick solver no longer runs out of time within 40 grids. The solver ignores black and creeping ICE, so real runs end sooner; if a good run never ends, the next lever is a bonus that shrinks a little with every grid.

With the always-on rules (12.2, step 1) a simulated solver that takes every shard and ignores black and creeping ICE (14 runs each, 2026-12-31) gives on Normal: quick about 3 min (11 grids), medium about 2 min 30 s (6), slow about 2 min (4). Without the locks in the way the quick one got past 20 grids and the medium one to 14. On Hard: quick about 1 min 30 s (6 grids), medium the same (4), slow about 1 min 10 s (2). Bots, not players: first guesses for the playtest.

With frost (12.6) the same solver, which never shakes it off and breaks the route tiles it locks, gives on Normal: quick about 2 min 30 s (9 grids), medium about 2 min 25 s (6), slow about 2 min (4) (14 runs each, 2027-01-01). A player who shakes it off should last longer.

### 6.1 Difficulty (decided 2026-12-28 in the author's Q&A)
The author asked for Easy, Normal and Hard "like for the Spice Run", so it is the engine's shared setting (`../README.md` 4.8): in Settings, from the next run, with a best score for each. The author's answers:
- **It changes time and ICE:** the clock, and how early and how much ICE appears. Not the grid sizes: bigger grids sooner could make Hard's first minutes too steep.
- **Normal is the table above, unchanged.** Easy and Hard are first guesses until the author has played them.
- **Icebreakers, their price and shards are the same on all three.** How many locks block the way differs (decided 2026-12-31, 12.2).
- **Every grid can still be solved** on every difficulty (4.3), by breaking the locks in the way (12.2).

| | Easy | Normal | Hard |
|---|---|---|---|
| Clock at the start | 75 s | 60 s | 50 s |
| The board's special tiles from grid | 3 | 2 | 1 |
| Time per grid (4×4 / 5×5 / 6×6) | +13 / +24 / +32 s | +10 / +18 / +24 s | +8 / +14 / +18 s |
| Locked ICE from grid | 4 | 3 | 2 |
| Most locks in the way (4×4 / 5×5 / 6×6) | 0 / 1 / 1 | 0 / 1 / 2 | 1 / 1 / 3 |
| Black ICE from grid | 7 | 5 | 3 |
| Most black ICE on a grid | 2 | 3 | 4 |
| Black ICE pulses before going live | 2.5 s | 1.5 s | 1 s |
| Frost from grid | 10 | 8 | 6 |
| Frost rests / grows | 4 / 5 s | 3 / 4 s | 2 / 3 s |
| Frost grows at least | 3 s | 2.4 s | 1.8 s |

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
| — | "Just awesome now" (Foundry at the prototypes, 2026-12-27) | The new look, step 1 (11.6): the shared base and Foundry in place of the black, cyan and magenta look; a turn takes 625 ms, the core waits for the light, the game-over screen for the black ICE's strike. The build's own choices to confirm are in 11.7; the author plays it next | #275 |
| — | "It plays well on the phone"; "in landscape mode the board is cut out from above and below" (Foundry in the game, 2026-12-28) | On a phone on its side the whole case fits between the HUD and the lower edge, so the cells are about a tenth smaller there; upright nothing changes | Icebreaker landscape and difficulty PR |
| — | "Add a difficulty selector: easy, normal, hard like for the spice run" (2026-12-28) | Difficulty in Settings: Easy and Hard change the clock and the ICE (6.1), Normal stays as it was; the author plays Easy and Hard next | Icebreaker landscape and difficulty PR |
| — | Neon city approved at the prototypes (2026-12-27) | The new look, step 2 (11.6): Neon city, and the Theme row in Settings to choose it; Foundry stays the default and looks as before. The build's own choices to confirm are in 11.7; the author plays it next | Icebreaker Neon city PR |
| — | Black glass approved at the prototypes (2026-12-27) | The new look, step 3 (11.6): Black glass, a third choice in the Theme row; the other two look as before. The build's own choices to confirm are in 11.7; the author plays it next | Icebreaker Black glass PR |
| — | Biomech "awesome" at the prototypes (2026-12-27) | The new look, step 4 (11.6): Biomech, a fourth choice in the Theme row; the other three look as before. The build's own choices to confirm are in 11.7; the author plays it next | Icebreaker Biomech PR |
| — | Synapse approved at the prototypes (2026-12-27) | The new look, step 5 (11.6): Synapse, a fifth choice in the Theme row; the other four look as before. The build's own choices to confirm are in 11.7; the author plays it next | Icebreaker Synapse PR |
| — | Coolant approved at the prototypes (2026-12-27) | The new look, step 6 (11.6): Coolant, a sixth choice in the Theme row; the other five look as before. The build's own choices to confirm are in 11.7; the author plays it next | Icebreaker Coolant PR |
| — | Plague "i like it" at the prototypes (2026-12-27) | The new look, step 7 (11.6): Plague, a seventh choice in the Theme row; the other six look as before. The build's own choices to confirm are in 11.7; the author plays it next | Icebreaker Plague PR |
| — | Hollow "keep both" (beside Sewer) at the prototypes (2026-12-27) | The new look, step 8 (11.6), the last: Hollow, an eighth choice in the Theme row; the other seven look as before. The build's own choices to confirm are in 11.7; the author plays it next | Icebreaker Hollow PR |
| — | Network "approved, go with Spectrum" at the prototypes (2026-12-28) | The new look, step 10 (11.6): Network, a ninth choice in the Theme row and the new default; the other eight look as before. The build's own choices to confirm are in 11.7; the author plays it next | Icebreaker Network PR |
| — | Station "approved, go with Lamplight" at the prototypes (2026-12-28) | The new look, step 11 (11.6): Station, the tenth and last choice in the Theme row; the other nine look as before. The build's own choices are in 11.7 | #289 |
| — | "all fine" (Station on the phone, 2026-12-28) | Nothing to change; the build's own choices in step 11 are confirmed (11.7). The theme icons (idea 148) come next, starting with a Q&A | this PR |
| — | (theme icons Q&A, 2026-12-28) | An icon in place of the strip of colours on every theme's button, and bigger buttons under the "Theme" label (11.9); the author looks at them on the phone next | Icebreaker theme icons PR |
| — | Network, Foundry and Biomech approved as sound samples: "much better now" (2026-12-29) | The themes' own sounds and vibration, pull request 2 (9.1): these three in the game, the other seven sound as before. The build's own choices to confirm are in 9.2; the author plays it next | Icebreaker first three sounds PR |
| — | The other seven themes' samples: "i have doubts for some, but lets continue. I will see how it comes in practice" (2026-12-29) | The themes' own sounds and vibration, pull request 3 (9.1): Neon city, Black glass, Synapse, Coolant, Plague, Hollow and Station as sampled, so every theme has its own; the first three sound as before. The author plays it next and says which are in doubt | Icebreaker last seven sounds PR |
| — | "sounds good. go ahead with step 1" (the always-on rules, 2026-12-31) | Icebreakers that matter (12.3, step 1): locks in the way, shards, buying with poison, time over the limit; Settings says Board. The build's own choices to confirm are in 12.4; the author plays it next | Icebreaker icebreakers PR |
| — | "ok, i wiil, but i don't like how the shards look like. They just dont fit on these themes" (2026-12-31); of three looks on the real boards "i like option A", a part of the board, and "go ahead" to the ten sketches (2027-01-01) | Every board has a shard of its own in place of the one crystal (12.5); the rules are the same. The author looks at them on the phone next | Icebreaker shards PR |
| — | "cool. merged" (the shards), "yes, while test, go ahead with the next step" (2027-01-01) | Frost in place of creeping ICE (12.6), faster after grid 13, and the best scores start again. The author asked for two more things, each to be planned and then built on its own: an info screen that says what is what, and sounds for the new things, such as taking a shard | Icebreaker frost PR |
| — | "info screen A looks good to me too. You missed to explain how ice reakers are obtained in addition to getting a shard" (2027-01-01) | How to play as a list of what is what with pictures from the board in use, and every way to win an icebreaker in it (12.7) | Icebreaker How to play PR |
| — | "for the sounds i select B, the other sounds are ok" (2027-01-01, on samples for Network, Foundry and Biomech) | Sounds for taking a shard, a new icebreaker, frost starting and frost shaken off, in all ten voices (12.8) | Icebreaker shard and frost sounds PR |
| — | "yes all, go ahead" (the special rules, 2027-01-01) | Foundry's linked tiles, the first special rule, and a best score for each board (12.9, 12.10) | Icebreaker linked tiles PR |
| — | "go ahead with the next" (2027-01-01, with Foundry's linked tiles merged) | Neon city's one-way tiles, the second special rule (12.11) | Icebreaker one-way tiles PR |
| — | "go ahead" (2027-01-02, with Neon city's one-way tiles merged) | Black glass's dark tiles, the third special rule (12.12) | Icebreaker dark tiles PR |
| — | "yes all" (Network's crossing tiles, 2027-01-02) | Network's crossing tile, the fourth special rule (12.13) | Icebreaker crossing tiles PR |
| — | "all yes, go ahead" (Biomech, Synapse and Coolant, 2027-01-02) | Biomech's brittle tiles, the fifth special rule (12.14) | Icebreaker brittle tiles PR |
| — | The same "all yes, go ahead" (2027-01-02, with Biomech's brittle tiles merged) | Synapse's two cores, the sixth special rule (12.15) | Icebreaker two cores PR |

## 8. Game-specific tests
In `tests/neuromancer.feature`, steps in `tests/steps.js` (Playwright Test, project `game-neuromancer`). The shared shell is covered by `tests/features/13-games.feature`, which drives this game as its beta example. No tests for tuning values.
- GM-33: solving a grid (seed 7, scripted taps at the cells' centres) cracks the core, raises the score, adds time and starts grid 2; then the clock runs out, "Out of time: the poison" with its tip, and the best score is kept.
- GM-34: tapping a tile turns it a quarter turn clockwise.
- GM-35: on grid 3, a locked tile does not turn on a tap; press and hold unlocks it and spends one icebreaker.
- GM-200: a line through the shard of grid 3 wins an icebreaker as the core cracks, and the grid card says so; the shard, the crack and the icebreaker sound.
- GM-38: with seed 33, on grid 5 once black ICE is armed, turning a live path tile into it ends the run with "Burned by black ICE" and its tip. The game-over screen and the crash wait until the black ICE has struck. The taps are planned in the page with the game's own `sim/grid.js`. This one and GM-161 allow motion, as the light and the strike take their time only then.
- GM-39: turning the phone mid-run keeps the game going with the whole grid on the screen.
- GM-40: a run in Network plays its key sounds and vibrates (only that each moment fires). The held and broken lock and the refusal are checked in GM-35 and the black ICE crash in GM-38; the sounds of frost have no browser test (it needs grid 8).
- GM-43: with the real catalog, the About page offers the beta switch only while a game is in beta, and Icebreaker shows without it.
- GM-42: tapping the grid card starts the next grid (the game records whether a card ended by a tap or by time).
- GM-160: starting before the theme's pictures are made shows a loading bar that grows while the clock stands still; then the bar goes and the clock runs. The test option `bakeMs` (milliseconds of work a frame, 0 for one step) keeps the pictures from being ready.
- GM-161: with the line finished, the core does not crack, and the rules' half second does not start, before the light has reached it. At this speed the small vibrations of landing and joining are checked too: sped up, they give way to Start's. It and GM-160 also check that the theme opens and plays without errors.
- GM-162: Settings offers difficulty; one chosen while paused leaves the run alone and the next run plays on it.
- GM-163: Network is the default theme; another one chosen while paused leaves the run alone, is kept on the device and is worn, picture and frame, by the next run. Settings stays on the screen and scrolls to Done.
- GM-164: a theme other than the default plays through locked and black ICE to its strike without errors, with motion allowed, and plays its own sounds. A new theme adds a row to its examples; Network, the default, has GM-38, GM-160 and GM-161.
- GM-165: opening the game fetches every theme's icon, without opening Settings.
- GM-166: themes whose icons cannot be downloaded show their names and can be chosen.
- GM-201: How to play, from the pause screen, has a name and a picture from the board in use for each thing.
- GM-202: How to play without its pictures still has the names and words.
- GM-208: in Foundry, on grid 2, a tap on a linked tile turns both of the pair, and How to play has a row and a picture for linked tiles.
- GM-207: a best score on Foundry leaves Network's as it was; the top bar and the game-over screen show the run's board's, and the book page the highest.
- GM-211: in Neon city the grids with one-way tiles are solved along their arrows, and How to play has a row and a picture for them.
- GM-216: in Black glass, on grid 2, a tap on a dark tile turns and opens it, the grid is solved, and How to play has a row and a picture for dark tiles.
- GM-218: on Network the route of grid 2 runs twice through a crossing tile, the grid is solved, and How to play has a row and a picture for it.
- GM-221: in Biomech, on grid 2, a brittle tile sets after its last turn, a hold frees it for one icebreaker, the grid is solved, and How to play has a row and a picture for brittle tiles.
- GM-222: in Synapse, on grid 2, a line that reaches one of the two cores does not crack the grid, one that reaches both does, and How to play has a row and a picture for two cores.
- GM-41 (manual): the playtest checklist on the phone.

**Node** (`tests/sim/*.test.js`, `node --test`, run by `tools/check.sh`; states are made by the real simulation, then given small named changes; rule numbers are read from `sim/tuning.js`):
- `grid`: 450 generated grids (every size, 4 locked and 4 black ICE each, the most on any difficulty) are solved by breaking the locks in the way (1 to 3) and turning their path tiles; no lock in the way points at black ICE, without them no locked path tile is the wrong way round, no black ICE on a path, none starts solved or touching black ICE. The line can always run through a shard to the core. Frost, run to exhaustion on 150 grids, always picks a tile beside a locked one, never black ICE or a locked tile. (These were GM-36 and GM-37 until 2026-12-26; both ids are retired.)
- `difficulty`: a run plays by its difficulty's numbers and keeps it, anything unknown plays Normal, and the grids can be solved on all three.
- `solver`: a player that follows the rules, holds included, cracks grid after grid on every difficulty, breaking every lock in the way.
- `linked`: where a linked pair may be and that the same turns put both right, on 450 grids; from which grid, and only on a board with the rule; both turn, neither while one is locked, and a turn of one shakes frost off the other.
- `oneway`: one-way tiles on 450 grids, and that the path runs along every arrow once it stands right; the line follows an arrow and stops before one against it, without a loss; the drawing has the same arrow and light.
- `dark`: dark tiles on 450 grids: free, out of the line's sight and never pointing at black ICE, with the same grid under them as without; one opens as it is turned or as the line comes beside it, and stays open; frost passes them by; the drawing hides a dark tile's couplings too.
- `crossing`: a crossing tile on 450 grids: one on each, twice on the route, never locked nor beside black ICE, and every grid can be solved; the line runs straight over it and its lanes never join; it takes no tap, hold or frost; the light runs along each lane in its turn.
- `brittle`: brittle tiles on 450 grids: free, never an end of the route, with the same grid under them as without, and none needs more turns than it has; one sets with its last turn, and a hold frees it for an icebreaker or time; frost passes them by; the drawing turns a tile to stone only once it has landed.
- `twocores`: 450 grids with two cores: always two, at least two rows apart, and the route splits and reaches both; one alone is not enough, whichever it is; each lights up by its own line, and the crack waits for the light at both.
- `start` (what a seed fixes), `turning`, `card` (a cracked core), `clock`, `black`, `frost` and `hold`: one file per rule area.
- `text`: words for every flavour line, new thing on a grid card and way to end, a tip for every game-over heading, and in How to play words for every thing it names, the price of a lock, and how icebreakers are won and how many there can be, as the rules have them.
- `input`: which finger holds a tile, and that lifting it releases while the phone taking it away cancels (10.4).
- `motion`: after any quick taps every tile is drawn the way the rules have it; a new grid starts still; with reduced motion tiles stand right at once; the core waits for the light, and black ICE strikes once the tiles have landed and the light has reached it. What the sounds follow: a tile joins the line as it lands, and the light's way to the core counts down to nothing.
- `sounds`: every theme has a voice, with a sound for every moment, in every step, that can be heard and played, and its vibrations. Nothing on loudness, pitch or length.
- `moments`: which sound comes when, for the moments that wait for another one: frost, a new icebreaker after the crack, the shard as the light takes it.
- `studio`: preparing the next grid's pictures never drops those of the grid in play; the parts are made once.
- `themes`: the Board setting in `game.json` offers exactly the themes that exist, and each has its turn, its pictures, its icon file and its pictures for How to play.
- `invariants`: a scripted player over 20 seeds, on every difficulty; after every action the state is valid. Every event the simulation names happens.

## 9. Sound and vibration
Sound effects only, made in code on the engine's audio service. Every theme has sounds and vibration of its own: the decisions are in 9.1, what was built in 9.2. Levels are first guesses, balanced in the playtest.

### 9.1 A sound and a vibration for each theme (idea 145)
**Status: decided in a Q&A with the author on 2026-12-28; all ten themes are built (as built: 9.2), and the author judges the last seven in the game.** The author asked for "sound effects and vibration that are related with each theme and are clearly distinguishable, seriously sounding, compelling, dramatic, fearsome", and took the agent's recommendation on every question. The voices below are proposals in words: the author judges the real sounds on the phone. Network, Foundry and Biomech are approved as samples (2026-12-29). The other seven are built as sampled and judged in the game: the author has "doubts for some" (2026-12-29).

**How they are made:** in code, as in every game (`../README.md` 4.6), but with more weight than before: ringing metal, distortion and the echo of each theme's space. No sound files. If a theme still sounds artificial to the author, recordings with a free licence for what code cannot do are put to the author again.

**One idea per moment** (the author, 2026-12-29, after the first samples: "the effects became too cluttered"). It holds for all ten themes:
- A sound is one body in the theme's material, with at most one deep push under it. No chatter, debris or repeated clicks.
- Frequent sounds are nearly dry. Only the big moments get the room's echo, and that is smooth and short.
- Several tiles that join at once make one sound, the fullest of them.
- Vibration is as simple: nothing while the light runs, and a few clear beats elsewhere.

The first samples put about 14 small sounds and a long echo into one turn. The simpler ones were "much better", for all three themes.

**The voice of each theme:** one material and one space, so the theme can be named with closed eyes.

| Theme | Voice |
|---|---|
| Network | relays and deep data pulses in a huge cold server hall |
| Foundry | heavy steel, clamps, hydraulics, electric arc, a long hall echo |
| Neon city | buzzing high voltage, glass tubes, thunder far over the city |
| Black glass | almost silent; deep, pure glass tones and a sub-bass drop |
| Biomech | cracking bone, stretched tendons, a huge slow breath |
| Synapse | muffled, inside a skull; nerve snaps, swelling pressure |
| Coolant | pressure under water, groaning pipes, cracking ice |
| Plague | wet, swarming, skittering, insect-like |
| Hollow | grinding stone, tearing roots, drips in a deep cave |
| Station | hull groans, airlock thuds, jets, then the dead quiet of space |

**The moments, in every theme**

| Moment | Sound |
|---|---|
| Tile turns | A soft click as it is released, silence while it turns, then a deep thunk as it lands (chosen on 2026-12-29 over a whirr between the two, and over the thunk alone). This replaces the click at the tap. Small differences each time, and shorter and quieter than the big moments, as it is heard hundreds of times in a run |
| Tile joins the line (new) | Fuller and heavier with every tile joined, like something powering up; not a scale, which sounds playful |
| Line goes live, the light runs to the core (new: the run) | Builds up to the crack |
| Grid cracked | The release of that build-up |
| New grid arrives (new) | Its own sound |
| Locked ICE held (new), then broken | It strains while held, then breaks |
| Frost starts on a tile, is shaken off, or locks it | In the theme's material: a quiet warning as it starts, a short dry sound as it falls off, and the lock's own sound (12.8) |
| The light takes a shard | It is pulled in, and ends in a heavy catch (12.8) |
| A new icebreaker, from a shard or from time | Two strikes of the theme's material, the second heavier, once the crack has sounded (12.8) |
| Black ICE arms (new) | A rising growl, so the danger is heard |
| Refused tap or hold | A short dead knock |
| Last 10 s of the clock | A double heartbeat, faster and heavier towards zero |
| Burned by black ICE | Sudden and violent, the theme's most brutal sound, then cut to silence |
| Out of time | Slow: the heart stumbles, everything goes dull and far away, one last beat, then nothing |

- **Dangers keep the same gesture in every theme,** in the theme's own material: arming is always a rising growl, the heartbeat always a double beat, a refusal always a short dead knock. The player learns the warnings once.
- **Background sound only in danger:** a low, threatening sound while black ICE is arming and in the last 10 seconds. Otherwise silence between the moments, which makes them hit harder.
- **For the phone's own speaker first,** with extra depth on headphones. No volume setting.
- **Reduced motion:** a turn has only its thunk, as the tile turns at once. All other sounds and vibrations stay.

**Vibration.** A web page can only switch the motor on and off, not set its strength, and iPhones do nothing, so themes differ by rhythm: Foundry one solid thud, Plague a nervous flutter, Biomech a slow double throb. Each theme has its own rhythms on the big moments, plus a tiny tick when a tile locks in, which goes if it tires the author's hand. The heartbeat's vibration gets faster and heavier with its sound.

**The shared sounds** (Start, pause, buttons, best score) are light and cheerful and would break the mood. A small optional hook in the engine lets a game replace them, and each theme brings its own. A game that does not use the hook sounds as before.

**Tests** (wiring only; nothing on loudness, pitch or length): every theme has a sound for every moment, and the key moments still play and vibrate in a run.

**Order of the work**
1. These decisions.
2. A throwaway sample page for the phone, with a button for every moment and vibration included, for Network, Foundry and Biomech; then the author's verdict. Never merged. Done: approved on 2026-12-29 after two rounds, on the branch `prototype/icebreaker-sound`, `games/neuromancer/tests/sound-prototype/` (`simple.js` holds the approved sounds, `NOTES.md` what was learned).
3. The same page for the other seven themes, simple from the start and with only the click and the thunk for the turn; then the author's verdict. With it a small blind test over all ten: it plays a sound from a random theme and the author guesses which. Themes that are mixed up get a clearer voice. Done: the author heard them on 2026-12-29 ("i have doubts for some, but lets continue. I will see how it comes in practice"). Which ones are in doubt was not said, so the playtest after pull request 3 asks. Same branch and folder: `seven.js` holds the sounds, `NOTES.md` each theme's signature and what was learned.
4. Pull request 1: the engine's hook. Built 2026-12-29: `sharedSounds`, `../engine/README.md`, "The shared sounds". Icebreaker uses it since pull request 2.
5. Pull request 2: the shared sound base and Network, Foundry and Biomech. Built 2026-12-29 (9.2); the author plays it next.
6. Pull request 3: the other seven themes, as sampled; the sounds from before are gone. Built 2026-12-29 (9.2). The author plays it next and says which of the seven are in doubt.

**Postponed** ([`IDEAS.md`](IDEAS.md)): a hum that grows with the line (132), and black ICE that growls louder when the line is one tile away (the second half of 135).

### 9.2 The sounds as built (2026-12-29)
| File | What |
|---|---|
| `sounds.js` | Which sound and vibration belongs to which moment, in every theme |
| `sounds/kit.js` | How a sound is worked out as samples, its loudness, and the echo of a space. No Web Audio and no page, tested in Node |
| `sounds/player.js` | Plays them on the engine's audio context, through the theme's echo and a limiter of its own, as the author approved them |
| `sounds/<theme>.js` | The ten voices, a file each: a theme's sounds, its space and its vibrations. What a voice is: `sounds/index.js` |
| `tuning.js`, `SOUND` | Loudness, echo, steps and timings, the same for every theme |

- **The same sounds as the samples the author heard:** checked sample by sample against the prototype, all ten themes (the four sounds of 12.8 came later: the author heard them for three). Only the light's run and the arming growl come in other lengths, as they must fit the game.
- **Made ahead:** one sound a frame from the start screen on, beside the pictures; one that is wanted sooner is made on the spot. They stay for the next run and the next time the game opens, one theme's at a time.
- **The game drives the lengths.** The run of the light is as long as the light needs from the last tile's landing to the crack, less a short silence. The growl lasts as long as black ICE takes to arm on that difficulty, its vibration too. After a pause, a wait for pictures or a time without sound, both go on from where the game is.
- **A new theme's voice** is a file in `sounds/` and its line in `sounds/index.js`; the Node tests fail for a theme without one, and ask each for every sound and vibration.
- **Each of the last seven has one signature** that no other theme uses:

| Theme | Signature |
|---|---|
| Neon city | the steady buzz of high voltage, 120 times a second |
| Black glass | pure tones, no noise at all |
| Synapse | dull, and swells up to stop dead, the reverse of a struck sound; the ears ring after the hardest blows |
| Coolant | hollow pipes that waver, and ice that cracks with a falling chirp |
| Plague | insect whines that slide about, and a wet squelch |
| Hollow | gritty grinding stone, and a drip in a deep cave |
| Station | compressed air shut off at once, with almost no echo |

**The build's own choices, for the author to confirm in the playtest**
- **Quick taps on one tile:** every tap has its click, and the thunk comes once, as the tile lands. Tiles that land at the same moment make one thunk.
- **Joining the line** sounds when the tile lands, not at the tap, and grows with the number of tiles joined, side branches too, against the length of the grid's path. Taking a tile out and putting it back sounds again.
- **The heartbeat** follows the clock's last 10 seconds, from about one a second to about two; it is no longer tied to whole seconds.
- **Passing the best score** always comes with a cracked core, so its sound waits 1.2 s for the crack. **A new best** on the game-over screen waits until the end has sounded: 0.3 s after black ICE, 4.8 s after the poison, as the last beat comes that late. Play again before that leaves it out.
- **A small vibration never breaks off a big one:** the ticks for landing and joining are left out while any other one runs, and a join's goes before a landing's.
- **A join has a stronger tick than a landing,** as in the approved samples, though idea 137 had left that open ("not picked").

## 10. Architecture (the move to Phaser)
**Status: decided in a Q&A with the author on 2026-12-26, and built: all three steps (10.8) are done.**

Icebreaker moves to Phaser 4 in the three layers of the other games ([ADR 0001](../../docs/adr/0001-phaser-and-three-layers.md); the precedents are [`../forever-war/README.md`](../forever-war/README.md) section 10 and [`../dune/README.md`](../dune/README.md) section 12). It was the last game on KAPLAY, so KAPLAY left the repo afterwards (10.8).

### 10.1 Scope
- **Port only:** rules, tuning, text, sounds and look stay as they are (sections 2 to 9); small differences in how the renderer smooths lines are fine. A new look and other ideas wait in [`IDEAS.md`](IDEAS.md).
- **Known cost:** the first open downloads about 409 KB (gzipped) of engine instead of 69 KB, unless a Phaser game was opened on that device before.

### 10.2 Layers and files
- **`sim/`:** pure and seeded, with no Phaser, page or engine (DI-19). `newRun(seed, {difficulty, board}) → state`, `step(state, action) → {state, events}`, `canDo(state, action)`. `grid.js` moves here as `sim/grid.js`. Rule numbers are in `sim/tuning.js`.
- **`scenes/`:** Phaser presentation: the grid, the HUD and the HTML grid card (files: 11.7). Scenes draw the state and play events and never work out rules. Every player-facing word that is not in `game.json` is in `scenes/text.js`.
- **`game.js`** (glue): the only file that knows all layers: the tick accumulator, the layout (shared by the drawing and the hit test), actions to `step`, events to the scenes and `sounds.js`, score and game over to the engine.
- **`input.js`**, **`sounds.js`**, **`tuning.js`** (package root): the game's own input (nothing is shared with another game), sounds driven by events and by what goes on (`goingOn`), and look and sound values only (such as `LOOK` and `SOUND`).

### 10.3 Time and randomness
- The simulation moves in fixed ticks of 1/60 s and never gets a `dt`; every timer in its state is a whole number of ticks (`seconds(ticks)` turns it into seconds). Pause and the test hook's `speed` change only how much time reaches the accumulator.
- A seed gives the same grids, frost and card lines for the same play: each grid keeps its own stream (`gridSeed`), and frost and the card lines keep sharing the run's stream, in the same order.

### 10.4 State, actions and events
- **Actions:** `tick`; `turn {cell}`; `press {cell}`, `release` and `cancel` for press and hold; `goOn` on the grid card. The glue sends one only when `canDo` allows it; `step` throws otherwise. There is no `resize`: the rules know cells, never pixels.
- **Press and hold is a rule in the simulation:** it counts the 0.5 s in ticks. As today: letting go early is refused with a sound, as is holding with neither an icebreaker nor 15 s left; sliding off the tile or pausing cancels silently; while a tile is held other taps are ignored.
- **An interrupted hold cancels silently** (the author, 2026-12-26): when the phone takes the touch away (`pointercancel`, for example a system gesture), the glue sends `cancel`, not `release`. This is a small, deliberate change from the KAPLAY game, which plays the refusal sound there; no icebreaker is spent either way.
- **State** is plain data: the difficulty, `mode` (`play`, `live`, `card`), the grid with its number and tiles, the live line, the clock, cores, icebreakers, the time over the limit on its way to one, the arming timer, the frost and the time until the next, the held tile, the card, the random stream, and after death `end: {by}`.
- **Events** are one-off moments, in the past tense, carrying cells, keys and numbers, never words: a grid started, a tile turned, the line went live, a core cracked (time added, icebreakers gained, whether the line ran through a shard, what is new, which line), black ICE armed, frost started on a tile, was shaken off or locked it, a lock broke (paid with an icebreaker or with time), a brittle tile set or was freed (paid the same way), a hold was refused, a heartbeat, the run ended.
- **Not in the simulation:** the turning tiles, the path of the light and every effect belong to the scenes. `scenes/motion.js` moves them with the seconds the engine gives the glue in play, so they stop on a pause; the glue hands it each event as it happens, so a pause loses none. The glue asks it two things: whether the light has reached the core, before the `live` mode's ticks go on, and whether black ICE's strike has been seen, before it tells the engine that the run is over (11.5). The sounds follow it too: the tiles that land, those that turn to stone, those that have joined the line, and the light's way to the core and to the shard (9.2, 12.8).

### 10.5 Input
The canvas's own pointer events with pointer capture, in CSS pixels; Phaser input is not used. `destroy()` removes every listener.

### 10.6 Drawing and the grid card
- **Grid and HUD:** Phaser, laid out in CSS pixels (4.6) on a camera with zoom = pixel ratio, text at the pixel ratio's resolution. The scene draws before every render, also while paused, so turning the phone on the pause screen lays the grid out again.
- **Grid card:** HTML in the engine's `layer`, styles in `frame.css`: the words, a shrinking bar, "Tap to continue", and a tap anywhere goes on after `cardSkipAfter`. The engine shows its layer only in play, so on the pause screen the finished grid shows without the card, which comes back on resume with its time left.

### 10.7 Tests
- **Node tests** for the simulation, one file per rule area, logic only and no tuning values.
- **GM-36 and GM-37 move to Node** with the same checks on the same number of grids, and their ids are retired (never reused): they only ever loaded `grid.js`. Done with the simulation (section 8).
- **Every other scenario keeps its id and text;** only steps change, to the simulation's names. `__gameState()` is the simulation's state plus the glue's `layout` (and since the themes `look`: which theme the run wears, whether the pictures are ready, the light has arrived and the black ICE has struck).

### 10.8 Build plan
Three PRs:
1. **The simulation** (built) with its Node tests, including the ones from GM-36 and GM-37. Checked once before the merge: 400 scripted runs played on both gave the same tiles, live line, clock, icebreakers, card lines and sound moments on every tick, with the old game's times counted in whole ticks too (its own rounding makes some moments one tick, 1/60 s, late).
2. **The Phaser build** (built), merged straight in as the released game, with no side-by-side version. The author then plays it on the phone. Checked once before the merge: screenshots of both games on the same seed and taps, upright and on its side, look the same but for the smoothing, a pixel or so in where words sit, and where a line of the grid card wraps.
3. **KAPLAY leaves the repo** (built 2026-12-27, on the author's word after the Phaser build). What went and what stayed is in [`../engine/README.md`](../engine/README.md), "One renderer, room for another".

## 11. The new look: themes (ideas 61 to 68)
**Status: decided by the author on 2026-12-27, first the looks (three rounds of prototypes, nine themes), then the build (11.5). All of it is built: the shared base, the Theme row and ten themes, Foundry, Neon city, Black glass, Biomech, Synapse, Coolant, Plague, Hollow, Network and Station (11.6, 11.7), one theme per pull request.** Of the first nine themes only Sewer was left out. **On 2026-12-28 the author added the last two, a computer network and a space station (11.8): Network is the default, Station the last.** Looks only: no rule changes.

The prototype and its notes are on the branch `prototype/icebreaker-look`, which is never merged: `games/neuromancer/prototype-look/ROUND-2.md` (the first three themes), `ROUND-3.md` (the next six) and `ROUND-4.md` (Network and Station) hold the author's words, how each theme was made and what was learned. The build reads them first.

### 11.1 From one style to several themes
- The Q&A of 2026-12-27 planned one style, picked from three: light in the dark (62), inside the ice (63), a city of data (64). The author turned down 62 and 63 ("a bit childish, low detail, drawings") and found 64 "more promising but still drawn in low quality", with tiles loose "like a wooden domino".
- Instead the author asked for the cyberpunk of the book ("electro, robo, machine, industrial"), tiles that turn like real parts, and **different themes the player can change in the settings**: first three, then more "to increase the chance for playability".

### 11.2 The nine themes
Each theme has its own tiles, lines, ICE, entry point, core, frame, colours, background and effects. The author kept all nine at the prototypes; at the build's Q&A Sewer was left out of the build (11.5).

| Theme | World | Live line | How a tile turns | Locked ICE | Black ICE | Author's verdict |
|---|---|---|---|---|---|---|
| **Foundry** | steel plates, copper bars, a machine hall | blue-white arc | clamps open, the plate lifts, turns, drops and is clamped | hazard-striped clamp with frost | a saw with a red hub | "just awesome now" |
| **Neon city** | circuit modules, glass tubes, towers at night | magenta | the module rises off its lit well, turns, lands with sparks | block of cryo glass | a spiked sentinel with a red eye | approved |
| **Black glass** | round glossy rotors in a black slab, a glowing floor | amber | the rotor unlocks, sinks a little, spins, locks with a ring of light | cage of hard light | a black pyramid with red edges | approved |
| **Biomech** | bone plates, spines, a ribbed hall in fog | yellow-green | the plate is wrung round by its tendons and breathes out | shells of bone | a red eye behind claws | "awesome" |
| **Synapse** | dark blue cells, nerves, a blurred network | orange | a morph: the arms draw in, flow to their new sides, reach out | sheath of frozen gel | a dead cell with red claws | approved |
| **Coolant** | tanks of dark liquid, clear hoses, black chrome | white-blue | the hose sinks, fades, turns, rises and couples | frost and crystals from the corners | a pump with a red-lit impeller | approved |
| **Plague** | see-through violet cells, veins, dark plasma | crimson | the vein breaks into small viruses that swarm to the new sides | a smooth two-part capsule | a black hunter cell with **mint** light | "i like it" |
| **Sewer** | wet brick, rusted pipes, webs of fungus | poison green | the web tears, the pipe turns, the threads grow back | shelves of hard fungus | a toadstool with red gills | kept as it is, though its mushrooms and pipes look "stamped on" |
| **Hollow** | a second take on Sewer: the pipe and ghost fungus lie in the wall | poison green | the whole slab is pulled up, its threads tear, it drops back | dead, bleached fungus | a hole with red-glowing fungus | kept beside Sewer |

Two more, Network and Station, are described in 11.8.

### 11.3 What holds in every theme
- **Rules, grid size and grid place** stay as they are. Effects that seem to touch other tiles (Plague infecting its neighbours) are looks only.
- **A turn takes 625 ms,** split into up, round and down as suits the theme (today's takes about 70 ms). The author found 375 ms too fast to enjoy and 1000 ms too slow, then chose among 375, 500, 625 and 750 ms. As in the prototype, the rules turn the tile at once and the drawing follows; quick taps queue up in the air, and the light and the couplings keep pace with the turn.
- **Effects at the finest detail:** turning, joining, the finished line and the cracked core. "These effects of rotation, connection, completion, etc. are addictive. Keep them up at the finest detail." This is not where the build saves work.
- **What stands out (71):** the live line is the brightest thing; lines not joined are dim but readable.
- **Black ICE need not be red** (this replaces "only red for black ICE is fixed"): it is red in nine themes and mint in Plague, where the line is crimson. In every theme it differs at a glance, by shape too, from the line and from locked ICE.
- **Depth of the run (66):** only the background changes, a small step every grid, from blue to violet, staying there from about grid 13. Lines and ICE keep their colours.
- **Behind the grid (65):** each theme's background has its own slow movement.
- **Reduced motion:** the background and the effects stand still.
- **Soft gradients,** nothing that looks drawn. Today's scanlines go.

### 11.4 The theme setting
- One of the game's own settings in the Settings panel (`../README.md` 4.8): one of the built themes. Until 2027-01-01 it was a choice of look only, with one best score for all; now each brings its special rule and has its own best score (12.9).
- **A block of buttons, three to a line** (a custom row), each with the theme's icon over its name (11.9), so every theme is in view and one tap away. Not a stepper with a picture like Long Tour's Ship: a true picture of a theme needs all its preparation (11.5). Nine themes fill the block; the tenth, Station, stands alone on a fourth line (11.8).
- **Network is the default** (decided 2026-12-28, 11.8; before that, Foundry).
- It follows the panel's rules: kept on the device, and a change takes effect from the next run.

### 11.5 How it is built (the build's Q&A, 2026-12-27)
**Drawing: Phaser only.** The prototype is a page of its own that paints with the browser's 2D canvas, without Phaser. Keeping that drawing and letting Phaser show the result was turned down: "Combining native canvas drawing with phaser just seem overcomplication to me. It is like using two drawing engines in the same time."
- **Pictures made once:** a theme's plates, ICE and backgrounds are made in code when it loads and handed to Phaser as textures, as in Spice Run and Long Tour. This part of the prototype carries over almost unchanged.
- **Everything that moves** (turns, light, sparks, ICE, the background's movement) is drawn by Phaser and rewritten for each theme. Some effects will not match the prototype exactly, and a few of its colour-blending tricks need another way. Each theme is compared with the prototype side by side, and the author's phone playtest decides.
- **One shared base inside this package** handles the turning, the path of the light, the sparks and the timing of each moment. A theme only supplies its pictures and says what happens at each moment. It never touches the rules, and themes can be added, removed and reordered without touching one another.

**Preparation time.** A theme's pictures are made while the start screen shows. If the player taps Start sooner, a short loading bar shows and the clock waits. What depends on the grid's size is made behind the grid card. Measured on the prototype in headless Chromium, one page at a time, not on a phone: 1.3 s (Coolant) to 5.2 s (Hollow) on the first open, 0.3 to 0.5 s when the grid grows.

**Timing of the moments**
- **The core waits for the light:** it cracks only once the light has run the whole line to it, and the rules' 0.5 s starts then. The poison is stopped meanwhile. At the prototype's 9 tiles a second, a line of 12 tiles adds about 1.3 s.
- **Burned by black ICE:** the rules end the run at the tap, but the game-over screen waits until the tile has landed and the black ICE has struck (roughly 1 to 2 s), so the theme's strike is seen.

**Sound and vibration:** at first the same in every theme, with the click at the tap ("simple now"). "Sound effects and vibration will be decided later for each theme" (idea 145): decided on 2026-12-28, built theme by theme (9.1, 9.2).

**Frame, panels and grid card** follow the theme's colours and letters, so the whole screen belongs together.

**Words on the case.** Our own words replace the book names of the prototypes (`../README.md` 5.2). Foundry keeps "DANGER HIGH VOLTAGE".

| Theme | Words |
|---|---|
| Network | BACKBONE |
| Neon city | NEON ROW |
| Black glass | BLACK VAULT |
| Biomech | HOST BODY |
| Synapse | DEEP SIGNAL |
| Coolant | SUBZERO |
| Plague | STRAIN 11 |
| Hollow | UNDERCITY |
| Station | HIGH ORBIT |

**What goes, what waits**
- **Today's look goes** when Foundry arrives; it is not kept as a choice.
- **Sewer is left out:** the author may replace it with a new theme. It stays on the prototype branch (idea 146).
- **The story that leads from theme to theme,** with themes unlocked on the way, waits for its own Q&A (idea 144). Until then every built theme can be chosen from the start, and no unlocking code is written.

**Tests** (none for looks, colours or durations)
- **Node:** after any quick taps, the drawn tile ends up pointing the way the rules say.
- **Browser:**
  - every theme opens and plays without errors;
  - Network is the default (Foundry until step 10);
  - a chosen theme is kept and starts with the next run;
  - starting early shows the loading bar with the clock stopped;
  - the core waits for the light;
  - the game-over screen waits for the black ICE strike;
  - Settings fits an upright phone (since the icons, 11.9, it may scroll).

### 11.6 Build plan
Each step is one pull request with the tests that belong to it, and the author plays it on the phone after the merge, before the next one.

1. **The shared base and Foundry** (built 2026-12-27), which replaces today's look for everyone at once, with no playtest switch: the loading bar, the 625 ms turn, the core waiting for the light and the held-back game-over screen. No Theme row yet, as there is only one theme. If it runs badly on the phone, it is fixed or the pull request reverted before other themes follow.
2. **Neon city and the Theme row** in Settings (built 2026-12-28).
3. **Black glass** (built 2026-12-28).
4. **Biomech** (built 2026-12-28).
5. **Synapse** (built 2026-12-28).
6. **Coolant** (built 2026-12-28).
7. **Plague** (built 2026-12-28).
8. **Hollow** (built 2026-12-28).
9. **Prototypes of Network and Station** (11.8; both approved 2026-12-28), on the branch `prototype/icebreaker-look`, which is never merged. The author judges them on the phone; their verdict and what is still open go into 11.8 in a docs pull request.
10. **Network,** which is now the default (built 2026-12-28).
11. **Station,** the last theme (built 2026-12-28).

To check on the phone, from step 1 on: that quick turns run smoothly, that the wait on first open does not bother, and that four quick taps, which take 1.3 to 1.8 s to settle, do not cost the player the clock on a late grid.

The other visual ideas (groups J to P of [`IDEAS.md`](IDEAS.md)) are not picked one by one here; where a theme already shows one, the theme decides.

### 11.7 The shared base and the themes, as built
| File in `scenes/` | What |
|---|---|
| `motion.js` | What moves, as numbers only: each tile's lift, turn and drop, the couplings, the path of the light, the moments. No Phaser, tested in Node |
| `line.js` | The points of the live line, as far as the light has run; a theme's corners are round, square or cut off. Also a point on its way along a tile in even steps, for what the line carries |
| `kit.js` | The kit the pictures are made with: height maps, light on them, noise, words |
| `studio.js` | Makes a theme's pictures a little every frame and keeps them for the next run; what depends on the screen or the grid is made again only when that changes |
| `brush.js` | What a theme draws with, on Phaser: pictures, also bent ones and round ones lying flat, glows, soft lines, also ones that change colour along the way, words, sparks, in pools; a veil that darkens in rings round a point |
| `board.js` | The Phaser scene: works out what there is to see and calls the theme. What a theme must supply is written at its top |
| `frost.js` | Frost as it grows over a tile: pictures of each theme's own locked ICE, from each side, and how they are drawn |
| `shard.js` | What the themes' shards share: their size, their pictures, the light inside them. Each theme has its own in its folder's `shard.js` (12.5) |
| `themes.js` | The list of themes, by the ids the setting uses |
| `network/` | A theme: `circuits.js` (where the tracks and blocks on a wafer lie), `parts.js` (wafers in three layers, fibres, ICE, case, gauge), `mainboard.js` (the background), `index.js` (what is drawn when) |
| `foundry/` | A theme: `parts.js` (tiles, ICE, case, gauge), `hall.js` (the background), `link.js` (the marks of linked tiles, 12.10), `index.js` (what is drawn when) |
| `neon/` | A theme: `parts.js` (modules, tubes, ICE, case, gauge), `city.js` (the background), `arrow.js` (the arrows of one-way tiles, 12.11), `index.js` (what is drawn when) |
| `glass/` | A theme: `parts.js` (rotors, prisms, ICE, case, gauge), `plain.js` (the background), `iris.js` (the shutters of dark tiles, 12.12), `index.js` (what is drawn when) |
| `biomech/` | A theme: `parts.js` (plates, spine, ICE, case, gauge), `hall.js` (the background), `brittle.js` (the spikes and the stone of brittle tiles, 12.14), `index.js` (what is drawn when) |
| `synapse/` | A theme: `neuron.js` (the neuron's shape, at rest and at every point of its turn), `parts.js` (cells, neurons, ICE, case, gauge), `net.js` (the background), `index.js` (what is drawn when) |
| `coolant/` | A theme: `hose.js` (where a hose runs, for its picture and its liquid), `parts.js` (tanks, hoses, ICE, case, gauge), `wall.js` (the background), `index.js` (what is drawn when) |
| `plague/` | A theme: `vein.js` (the vein's shape, whole and broken into beads), `parts.js` (cells, veins, viruses, ICE, case, gauge), `plasma.js` (the background), `index.js` (what is drawn when) |
| `hollow/` | A theme: `stone.js` (brick, concrete, rust, moss), `fungus.js` (the ghost fungus, alive and dead), `threads.js` (the web, the frayed threads, the knots), `parts.js` (slabs, holes, ICE, case, gauge), `hall.js` (the background), `index.js` (what is drawn when) |
| `station/` | A theme: `parts.js` (modules, corridors, ICE, shuttle, bridge, case, gauge), `starbase.js` (the far station, a small model in 3D), `planet.js` (the sky, the planet and its air), `index.js` (what is drawn when) |

**To build a new theme, start with [`scenes/THEMES.md`](scenes/THEMES.md)** and the starter theme it copies, `tests/theme-starter/`: whole but plain, and never offered to players. `tests/theme-viewer/` takes pictures of any theme in every state. A new theme is a folder like `foundry/` with its turn in `tuning.js` (`LOOK.turn`), a line in `themes.js`, an option in `game.json`, a section in `frame.css`, an icon (11.9) and a row in GM-164. The Theme row (`themerow.js`) takes the names from `game.json` and the icons from `icons/<id>.webp`, so it needs no change; a button's accessible name is the theme's label, and the icon is only decoration.

**The build's own choices in step 1, for the author to confirm on the phone:**
- **The strike waits for the light too:** black ICE strikes once the tile has landed *and* the light has run up to it; otherwise the saw flared before anything had touched it. A long new stretch of line adds up to a second or so to the 1 to 2 s of 11.5.
- **"Burned by black ICE" sounds and vibrates at the strike,** not at the tap.
- **The grid card fades in** over about a second, so the light bursting from the core is seen first. It still takes a tap as early as before.
- **The loading bar can also show during a run,** with the clock stopped, for as long as the pictures for a new size take: when the phone is turned, when the grid card is tapped away very soon, or on Restart from a later grid. Play again's are made behind the game-over screen.
- **Leaving while black ICE strikes** counts as leaving a run: the score is kept only once the game-over screen shows, as before, and that now comes a second or two later.
- **On a phone on its side** there is no room under the case for "BLACK ICE ARMING", so it stands beside it.

**Foundry compared with the prototype,** side by side on the same screen size: the plates, the ICE, the case and the hall come from the same code and look the same. Rewritten for Phaser, and close but not identical: the arc's soft halo, the wave of light when the core cracks, and the sparks.

**Foundry measured** in headless Chromium at a phone's size, not on a phone: the pictures are ready about 3 s after the game opens (once; for a larger grid or a turned phone about 0.2 to 0.6 s more), and the game's own code takes about 2 ms a frame. That browser draws without a graphics chip, so its frame rate says nothing about the phone.

**The build's own choices in step 2, for the author to confirm on the phone:**
- **The chosen theme's button** in the Theme row is filled like a main button.
- **Neon city's main buttons are cyan,** not magenta: magenta stays the live line's.
- **The grid card's words are a little smaller in Neon city,** as terminal letters are wide and would wrap; so is the title in the top bar on a narrow phone.

**Neon city compared with the prototype,** side by side on the same screen size: the modules, the ICE, the case and the city come from the same code and look the same, but for where some towers stand, as the picture is a slightly different height. The moving parts are rewritten for Phaser and close but not identical.

**Neon city measured** the same way: the pictures are ready about 1.7 s after the game opens (Foundry 3.2 to 3.5 s in the same run).

**Fixed after step 3:** the pulses on Neon city's line jumped about at random as a grid cracked, a fault of the prototype too; they now speed up and slow down evenly (2026-12-28).

**The build's own choices in step 3, for the author to confirm on the phone:**
- **The title is smaller and closer on a narrow phone:** spaced out as in the prototype, it did not fit beside the score, the best score and the buttons.
- **The core's beams reach past the case,** faintly once it is lit and far as the grid cracks; in the prototype they stopped at its edge.
- **Two faults of the prototype are gone:** the ring lamps flickered at random as the grid cracked, and the lights on the floor all changed lanes at once in mid-run.
- **The low clock turns white,** as in the prototype: amber belongs to the line.

**Black glass compared with the prototype,** side by side on the same screen size: the rotors, the ICE, the case and the plain come from the same code and look the same. The moving parts are rewritten for Phaser and close but not identical.

**Black glass measured** the same way: the pictures are ready about 1.8 s after the game opens (Neon city 1.8 s and Foundry 3.2 s, each opened on its own the same day).

**The build's own choices in step 4, for the author to confirm on the phone:**
- **The main buttons are pale bone,** not yellow-green: that stays the live line's.
- **A plate is wrung round in one smooth bend;** the prototype turned it in 28 round slices, whose steps showed up close.
- **The tendons' ends fade out;** in the prototype they were cut off square and showed over the next plates.
- **The heart's beat and the pulses it sends speed up evenly** as a grid cracks; the prototype worked them out from the time, the fault fixed in Neon city after step 3.
- **The low clock turns orange,** as in the prototype.
- **The light over the case also falls on plates that breathe,** and its dark end on plates that turn; the prototype shaded only plates at rest, so a plate changed tone as it lifted.
- **The name at the top is set closer on narrow phones,** as in Black glass.

**Biomech compared with the prototype,** side by side on the same screen size: the plates, the ICE, the case and the hall come from the same code and look the same. The moving parts are rewritten for Phaser and close but not identical.

**Biomech measured** the same way: the pictures are ready about 2.5 s after the game opens (Black glass 1.8 s and Foundry 3.3 s, each opened on its own the same day), and the game's own code takes about 1.5 ms a frame at rest (Black glass 0.9, Foundry 1.1).

**The build's own choices in step 5, for the author to confirm on the phone:**
- **The main buttons are pale blue,** not orange: that stays the live line's.
- **The low clock turns white,** as in the prototype.
- **Impulses, the dead cells' claws and their glow change speed evenly** as a grid cracks or black ICE arms; the prototype worked them out from the time, the fault fixed in Neon city after step 3.
- **A cell being turned stays under the light over the case,** so its tone no longer changes as it lifts and lands.
- **The branches behind are smoother and grow in other places;** the prototype's thick ones showed the discs they are made of.
- **The name at the top and the words in Settings are set closer,** so they fit a narrow phone.

**Synapse compared with the prototype,** side by side on the same screen size: the cells, the neurons, the ICE and the case come from the same code and look the same. The moving parts are rewritten for Phaser and close but not identical.

**Synapse measured** the same way: the pictures are ready about 3.2 s after the game opens (Foundry 3.1 s and Biomech 2.3 s, each opened on its own the same day), as every shape of a turn is a picture of its own.

**The build's own choices in step 6, for the author to confirm on the phone:**
- **The main buttons are pale chrome,** not white-blue: that stays the live line's.
- **The low clock turns amber,** as in the prototype.
- **The liquid, the piston, the impellers, the core, the burst's bubbles and the glows change speed evenly** as a grid cracks or black ICE arms; the prototype worked them out from the time, the fault fixed in Neon city after step 3.
- **A sunk hose passes under the light of the line beside it,** and its rings are no longer cut off near the tile's edge.
- **The light on an impeller stays at the top left as it turns;** in the prototype it jumped back at every blade.
- **Bubbles travel on from tile to tile,** and the liquid that fills a T stays inside its joint.
- **The crystals of a broken lock come away one after another,** not all at once.
- **The name at the top and the words in Settings are set closer,** so they fit a narrow phone.

**Coolant compared with the prototype,** side by side on the same screen size: the tanks, the hoses, the ICE, the case and the hoses behind come from the same code and look the same. The moving parts are rewritten for Phaser and close but not identical.

**Coolant measured** the same way: the pictures are ready about 1.6 s after the game opens (Foundry 2.4 s and Synapse 2.8 s, each opened on its own the same day), and the game's own code takes about 1.2 ms a frame at rest (Foundry and Synapse 0.9).

**The build's own choices in step 7, for the author to confirm on the phone:**
- **The main buttons are pale lilac,** not crimson: that stays the live line's.
- **The low clock turns sulphur yellow,** as in the prototype.
- **The viruses in the line, the plunger, the hunter's arms and its light change speed evenly** as a grid cracks or black ICE arms; the prototype worked them out from the time, the fault fixed in Neon city after step 3. The plunger and the viruses in the line stop when black ICE strikes.
- **The virus that leaps into a neighbour** fades in as it leaves and sinks in as the tile comes to rest, and a quick tap draws it back; in the prototype it appeared and vanished at once.
- **The light on the viruses no longer turns with them,** and the giant sways instead of turning slowly round, for the same reason.
- **Each swarming virus has a longer trail,** and the pictures of a breaking vein are sharper and flow into one another.
- **The name at the top and the words in Settings are smaller and closer,** so they fit a narrow phone.

**Plague compared with the prototype,** side by side on the same screen size: the cells, the veins, the ICE, the case, the plasma and the giant virus come from the same code and look the same. The moving parts are rewritten for Phaser and close but not identical.

**Plague measured** in the theme viewer, headless and not on a phone: its pictures take about 1.8 s to make (Foundry 2.2 s, Synapse 2.2 s and Coolant 1.0 s, each opened on its own the same day). Frame rate was not measured. If quick turns stutter on the phone, start with the neighbours' shiver (`shivers` in `index.js`).

**The build's own choices in step 8, for the author to confirm on the phone:**
- **The main buttons are pale stone,** not green: that stays the live line's.
- **The low clock turns amber,** as in the prototype.
- **The light hands over softly to the pipe's glowing split** behind its bright head; in the prototype each slab switched from one picture to the other at once.
- **The clots of light, what runs from the drain, the spores and the red fungus's breath and embers change speed evenly** as a grid cracks or black ICE arms, and the red fungus swells and sinks back smoothly; the prototype worked them out from the time, the fault fixed in Neon city after step 3.
- **The torn threads follow their slab without a jump** as it starts to turn and to drop, and two slabs that turn side by side no longer cover each other with their holes.
- **The small letters in Settings are ordinary bold ones,** and the name at the top is set closer, so they fit a narrow phone.

**Hollow compared with the prototype,** by eye, at about the same screen size: the slabs, the fungus, the ICE, the case and the hall come from the same code and look the same. The moving parts are rewritten for Phaser and close but not identical.

**Hollow measured** in the theme viewer, headless and not on a phone: its pictures take about 2.5 s to make (Foundry 2.0 s, Synapse 2.1 s and Plague 1.6 s, each opened on its own the same day), the longest of the four. Frame rate was not measured.

**The build's own choices in step 10, confirmed by the author on the phone (2026-12-28):**
- **The main buttons are pale blue,** as no single colour belongs to the line here.
- **The low clock turns amber,** as in the prototype.
- **The colours of the line wander back and forth between turquoise and violet;** in the prototype they jumped from one end to the other. The light on the wafers changes softly too, no longer in three steps.
- **The packets of data have soft ends,** a bright head and a fading tail, and are a little longer for it.
- **The core's orbits run with their bright heads first;** in the prototype the bright end came last. Their colours come up as the light reaches the core, not at once.
- **The black cubes, the data behind and the orbits change speed evenly** as black ICE arms or a grid cracks, and the cubes calm down smoothly once it is armed.
- **A cipher ring let go turns back** to where it was; in the prototype it jumped. On breaking, the notches are always in line.
- **The rings of light on the processor are smooth arcs,** not rows of dots.
- **The fibres throw a shadow on the circuits** while a wafer is apart, and a wafer keeps its tone under the light over the case as it lifts.
- **The core's bursting orbits reach past the case,** as Black glass's beams do; in the prototype they stopped at its edge.
- **The name at the top is set closer on narrow phones,** so it fits.
- **Network's frame also shows while the game's code loads,** whatever theme is chosen; until now that was Foundry's.

**Network compared with the prototype,** side by side in the same moments: the wafers, the ICE, the port, the core, the case and the processor come from the same code and look the same. The moving parts are rewritten for Phaser and close but not identical.

**Network measured** in the theme viewer, headless and not on a phone: its pictures take about 0.9 to 1.1 s to make (Coolant 1.1 to 1.2 s, Plague 1.7 to 1.9 s and Foundry 2.2 to 3.3 s, each opened on its own the same day), the shortest of those. Working out what to draw takes 0.2 to 0.5 ms a frame (Coolant 0.15, Foundry up to 0.1). Frame rate was not measured. If it stutters on the phone, start with the data behind the grid (`ground` in `index.js`).

**The build's own choices in step 11, confirmed by the author on the phone ("all fine", 2026-12-28):**
- **The main buttons are warm white,** like the live line; the low clock turns orange, as in the prototype.
- **The cars of light have soft round ends** and are a little longer for it.
- **The black hole follows its arming smoothly** and calms down smoothly once it is armed.
- **The black hole swells for 1.1 s when it strikes,** to match the game's strike time; in the prototype it took 1.2 s.
- **Plates of ice let go sink back;** in the prototype they dropped at once.
- **The bridge's beam grows out within a fifth of a second and sweeps past the case** when the core cracks, as Network's orbits and Black glass's beams do; in the prototype it was there at once and stopped at the case's edge.
- **How far a hold has come shows as a ring of drops,** as in the other themes, not as a drawn arc.
- **A module keeps its tone under the light over the case as it lifts.**
- **The blinking lamps of the ships fade out** instead of switching off.
- **The berths overlap a little,** so no thin dark gap shows between two; the prototype had some.
- **The name at the top is set closer on narrow phones.** At 360 px it is still cut short during play.

**Station compared with the prototype,** side by side in the same moments: the modules, the corridors, the ICE, the shuttle, the bridge, the case, the far station and the planet come from the same code and look the same. The moving parts are rewritten for Phaser and close but not identical.

**Station measured** in the theme viewer, headless and not on a phone, each theme opened on its own in the same run: its pictures take about 2.0 s to make (Network 0.8 s, Foundry 1.9 s, Hollow 2.5 s); the prototype's took about 3.1 s. Working out what to draw takes 0.1 to 0.2 ms a frame. Frame rate was not measured. If it stutters on the phone, start with the background's large pictures (`ground` in `index.js`).

### 11.8 The last two themes: Network and Station
**Status: asked for by the author on 2026-12-28, after Hollow; both prototypes approved the same day, and both built (steps 10 and 11).** They complete the themes: ten in all. The names and the words on the case are decided: "Network" with "BACKBONE", "Station" with "HIGH ORBIT". What holds in every theme (11.3) holds for them too, and they are built like the others (11.5, `scenes/THEMES.md`).

**What the author decided**

| | Network | Station |
|---|---|---|
| World | a computer network | a space station |
| Verdict on the prototype | "approved, go with Spectrum" | "approved, go with Lamplight" |
| Live line | Spectrum: five fibres of light from turquoise over blue to violet | Lamplight: warm white |
| Place | the default theme, instead of Foundry | the last theme |

The other line colours that were tried (Turquoise and Gold; Aurora and Sunrise) are not built. The order: this plan, then the prototypes, then the build in the game.

**The approved looks.** The author's words asked for "some kind of network port" and a core "like abstract cpu or quantum computer" in Network, and for modules that can each be rotated to connect them in Station. The rest was the agent's proposal, approved as a whole; the details are in `ROUND-4.md` on the prototype branch.

| | Network | Station |
|---|---|---|
| Tiles | wafers of circuits with cut corners, over a socket of gold pins | station modules (solar cells, or living quarters) berthed in an open truss with brass nodes |
| Line | a ribbon of five glass fibres; packets of data run along it | a glazed corridor whose lamps come on; cars of white light run along it |
| How a tile turns (625 ms) | the wafer comes apart in three layers, which turn one after another and close again | the module undocks with a puff of air, is spun and braked by jets in its corners, and docks |
| Locked ICE | three frosted cipher rings | seven six-sided plates of ice |
| Black ICE | sixteen black cubes that glitch over a red light | a small black hole with a red-hot disc |
| Entry point | a network port with gold contacts | a moored shuttle |
| Core | a quantum computer's gold plates, seen from below, with orbits of light | a domed bridge with rings of windows and a turning beam |
| Background | one huge processor on a board of tracks | a ring station still being built, over a turning planet at sunrise |

**What the author's pictures show.** Four pictures for the mood only: nothing in them is copied, and they are not in the repo. Two are stock pictures and one looks like a starbase from a film, so the station's shape has to be our own (`../README.md` 5.2).
- **Network, 1:** a dark plain of thin light-blue circuit lines that run straight and turn at 45 and 90 degrees, with small orange points of light, going out of focus towards the horizon.
- **Network, 2:** a wall of circuits and tiny screens close up, sharp in the middle and blurred round it, in cyan, blue, magenta and red with a little orange and yellow.
- **Station, 1:** a ring of open trusses round a heavy core of machinery, with solar panels, dishes and copper and brass parts, above a blue planet with clouds and a sunrise.
- **Station, 2:** a glass globe full of lit decks, with arms out to round docks, rows of small windows, ships moored and passing, in deep blue space.

**To watch for in the build**
- **Network must not look like Neon city or Black glass.** Neon city already has circuit modules with cyan and magenta, Black glass cyan with an amber line.
- **Network needs more than thin lines:** the city of data (64) was turned down as "drawn in low quality", with loose tiles, and the author wants soft light and nothing that looks drawn (11.3).
- **As the default, Network is what a new player sees first,** so the time its pictures take counts most here (Coolant's 1.0 s to Hollow's 2.5 s in the theme viewer, not on a phone). The prototype took about 0.8 s.
- **Station's modules must read as one line when joined,** and the live line must stay brighter than the windows and the planet.
- **Station's pictures take long:** about 3.1 s in the prototype, as long as Hollow's in the same run (headless Chromium, not a phone).

**Decided after the prototypes** (the author, 2026-12-28)
- **Names:** "names are good", so Settings says Network and Station, and the cases say BACKBONE and HIGH ORBIT.
- **The Theme row gets a fourth line** of buttons. Network comes first, as the default, then the eight built themes in today's order, and Station last, alone on the new line. The buttons follow the order in `game.json` and the block wraps by itself, so this needs no code. Tried with ten buttons in headless Chromium: Settings fits without scrolling at 390 × 844, and scrolls a little on small phones (39 px at 360 × 640, 12 px at 375 × 667), where eight themes still fit.
- **An icon for each theme, later:** the author wants a dedicated, pregenerated picture on each button (idea 148). Not part of steps 10 and 11; decided in 11.9.
- **Network simply becomes the default,** with nothing done for settings already stored: "noone but me is still playing the game".

**Network became the default** in step 10: a theme stored on the device stays. The Settings panel stores all of a game's settings when any one is changed, so on a device where a setting was ever changed, Foundry stays until Network is picked in Settings. GM-163 expects Network as the default, and Foundry is among the examples of GM-164.

### 11.9 An icon for each theme
**Status: decided in a Q&A with the author on 2026-12-28 (idea 148), and built the same day.**

**Decided in round 1** (the author, 2026-12-28)
- **Icons are image files,** an exception to "no image files" (`../README.md` 4.6): small pictures made only from the game's own themes by a script, never by hand. Making them live is no option, as a theme's pictures take about 1 to 2.5 s to make.
- **The icon replaces the strip of colours** on a theme's button. The name stays under it, for reading and as the button's accessible name.
- **Three buttons to a line, as now.** Settings may scroll.
- **Samples first:** Network, Station and Hollow, each as a tile, a piece of the board and the theme's landmark, judged by the author in a copy of the Settings panel. They are on the branch `prototype/icebreaker-theme-icons`, which is never merged; the scripts that made them are in its `tests/theme-viewer/icons-prototype*`.

**Decided in round 2, after the samples** (the author, 2026-12-28)
- **An icon shows one tile close up, with the live line lit across it.** Not a piece of the board (crowded when small) nor the landmark (Hollow's is dim and says little about the theme).
- **Bigger icons:** the "Theme" label goes above the block, which then takes the panel's whole width. An icon is about 81 px wide on a 390 px screen, against 50 px beside the label. Settings scrolls more for it: in the sample, with three icons of ten, about 140 px at 360 × 640.
- **A small option in the engine** for that, as games may not move the Settings rows themselves (`../engine/README.md`): a custom row can ask for its label above it. Off unless asked for, so the other games stay as they are.
- **One script makes all ten icons,** run by hand when a theme's look changes. The automatic check only confirms that every theme has its icon file, not that the picture is current: comparing pictures would fail over tiny differences between computers.
- **The icons are saved on the device,** so they show offline too (how: "Changed at the pull request" below). The samples are 3 to 21 KB each (WebP, 315 × 210), so all ten should come to about 150 KB.
- **One pull request** for the script, the ten icons, the buttons, the engine's option, the exception in `../README.md` 4.6 and `../engine/README.md`, and the docs.

**As built** (2026-12-28)
- **The script:** `node games/neuromancer/tests/theme-viewer/icons.mjs [theme ...]`, from the repo's folder; without names it makes all ten, in a little over a minute. Run it for a new theme or when a theme's look changes, and look at the result.
- **What an icon shows:** grid 2 of the theme viewer's run (seed 7) with its line lit, and of it the first bend where the line comes from the left and goes down: the same tile in every theme, as high as the icon, with the edges of its neighbours.
- **The files:** `icons/<theme>.webp`, 315 × 210, 8 to 15 KB each, 121 KB in all.
- **The button:** the same narrow edge round the icon in every look, as in the sample, in place of each look's own spacing. The strips of colours are gone from the themes.
- **Settings' height** in headless Chromium: at 390 × 844 it fits or scrolls by at most 10 px, by the look; about 170 px at 375 × 667 and 180 px at 360 × 640. An icon is 81, 76 and 71 px wide there.

**Changed at the pull request** (the author, 2026-12-28)
- **Only players download the icons.** The first build put them in the app's precache, so everyone who installs the app would have downloaded them with every version. Now the game fetches all ten in the background when it opens (`fetchIcons` in `themerow.js`) and the service worker keeps them, like the rest of the game (`../README.md` 4.7): they show offline once the game has been opened online, and again after each app update.
- **If an icon cannot be downloaded,** its button shows only the theme's name. The author: "we can show the old colored buttons or simple labels"; the build took the labels, as the strips would need their colours back in all ten themes.

## 12. The campaign and the new rules (in discussion)
**Status: the approach was agreed with the author on 2026-12-31. The always-on rules are built (12.4, 12.6), and the first special rules, Foundry's linked tiles (12.10), Neon city's one-way tiles (12.11), Black glass's dark tiles (12.12), Network's crossing tiles (12.13), Biomech's brittle tiles (12.14) and Synapse's two cores (12.15); Coolant's rule is decided (12.9) but not built, and the other three and the campaign still need their Q&A.** The numbers are ideas in [`IDEAS.md`](IDEAS.md). "Board" is the author's word for a theme ([`GLOSSARY.md`](GLOSSARY.md)); the sections above still say theme.

**Agreed:** a small set of rules that always holds, and one special rule for each board. "It's an interesting approach. I like it." The reason: many ideas in groups A to E overlap, and all of them together "will make the game too complex". The author also wants a story for a campaign that links all ten boards.

**The proposal the author said yes to.** Its details still go through the Q&A:
- **Always on:** locks that block the way (1), frost that spreads from a locked tile (3) and that a turn shakes off (2), shards that give icebreakers (19), time over the clock's limit that becomes an icebreaker (28), an icebreaker for 15 s of the clock (33).
- **One special rule per board:**

| Board | Special rule |
|---|---|
| Network | crossing tiles (12); until 2027-01-01 none |
| Foundry | linked tiles (13) |
| Neon city | one-way tiles (11) |
| Black glass | dark tiles (15) |
| Biomech | brittle tiles (14) |
| Synapse | two cores (20) |
| Coolant | gates and keys (17) |
| Plague | walking black ICE (10) |
| Hollow | sleeping black ICE (9) |
| Station | two entry points (21) |

- **The campaign:** a board is a system of 4 or 5 grids (35), the last one a guardian grid (37) with the trace (8). Station ends with the merge (40).
- **The endless run** stays a mode of its own and keeps growing after grid 13 (30). Each board brings its special rule there too (the author, 2027-01-01, 12.9; the proposal had the always-on rules only).

### 12.1 The story of the campaign
**Decided in the author's Q&A, 2026-12-31.** One story over the ten boards, in the order they have in Settings. The outline is approved; the words of the pages and lines are not written yet and need the author's approval.

| Board | What happens |
|---|---|
| Network | Your nerves are repaired. A first test run. |
| Foundry | You break into a factory for the job's equipment. |
| Neon city | You find out who else was hired, and that you are being steered. |
| Black glass | You steal the recorded mind of a dead master hacker (moment 2). |
| Biomech | You break into the clinic that repaired you, and learn about the poison (moment 1). |
| Synapse | The man who gives you orders has a mind rebuilt by a machine. |
| Coolant | In the cooling halls you learn that your employer is an AI (moment 4). |
| Plague | You release the slow virus into the ICE (moment 3). |
| Hollow | The twin AI traps you in a false world. |
| Station | The final run on the orbital home; the two AIs merge (moment 5). |

- **What is ours, not the book's:** the factory, the clinic, the cooling halls and what is found in Neon city, made up to link the boards.
- **Confirmed by the author:** the go-between's rebuilt mind, and that the twin sets the trap in Hollow (a summary of the book names the employer's AI instead).
- **How it is told:** a short page when a board opens and when it ends, and one line on each grid's card. It speaks to "you", as the game does now.
- **Losing** restarts the board. Finished boards stay finished.
- **Unlocking:** in the campaign each board opens the next. The endless run keeps all ten boards free to pick.

### 12.2 The always-on rules
**Decided in the author's Q&A, 2026-12-31; built in two steps (12.3).** The numbers are first guesses for the playtest.
- **Built first, in the endless run,** so the author can play them before ten boards depend on them. The campaign comes after.
- **Locks that block the way (1):** one on a 5×5 grid, up to two on a 6×6. The other locks are harmless, and nothing tells them apart but looking for the route.
- **Frost (2, 3):** it grows from a locked tile onto a neighbour for a few seconds, then locks it. Turning that tile shakes it off; breaking the source stops it. It can take any tile, also on the live line, but for dark, crossing and brittle ones (12.12 to 12.14).
- **Shards (19):** a shard sits on a tile off the short route and gives one icebreaker if the live line runs through it when the core cracks. Shards replace the free icebreaker every 5 cores.
- **Buying with poison (33):** with no icebreaker left, holding a lock spends 15 s of the clock instead. The ring shows it in another colour; with less than 15 s left it does not work.
- **Time over the 99 s limit (28)** fills a new icebreaker, 15 s for one. At most three are held, as today.
- **Black ICE cannot be broken (4 is dropped).** The author asked "What the reason might be to want to break the black ice?", and there was hardly one: it is never on the built-in route. Sometimes a shard sits right beside it, so going close has a reward.
- **After grid 13 (30)** frost grows a little faster every few grids, down to a limit.
- **Easy and Hard** also change how many locks block the way and how fast frost grows, not the 15 s price.
- **Best scores start again,** as the new rules make the old ones hard to compare.

### 12.3 Build plan of the always-on rules (go-ahead for step 1: 2026-12-31, for step 2: 2027-01-01)
Each step is its own pull request, played by the author on the phone before the next.
1. **Icebreakers that matter** (built, 12.4)**:** blocking locks, shards, buying with poison, time over the limit. Creeping ICE stayed until step 2. The shard was one simple crystal in each board's colours; since 2027-01-01 each board has its own (12.5). Settings says "Board" instead of "Theme".
2. **Frost** (built, 12.6)**,** the faster frost after grid 13, and the best scores starting again.

### 12.4 Step 1 as built (2026-12-31)
- **A lock in the way** stands the wrong way round on the built-in route and never points at black ICE. There may be another route round it.
- **A shard** sits at the end of a branch of up to 3 tiles that can always be joined to the route, on tiles that are never locked. The route's tile where the branch leaves is a T. `board.js` draws it, on the tile (12.5).
- **The HUD's next icebreaker** glows more as time over the limit fills it.

**The build's own choices, for the author to confirm on the phone**
- **Which grids have shards:** grid 3 and every second one after it; in about half of them the shard is put beside black ICE where there is some.
- **A shard while you hold three icebreakers** gives nothing, and time over the limit is lost then too.
- **With less than 15 s left and no icebreaker,** a lock in the way can no longer be broken, so only another route helps.
- **The grid card before grid 3 says** "New: a shard. Run your line through it to win an icebreaker."
- **Winning a shard** had no sound of its own until 12.8. The shard rises and fades.
- **Easy never has more than one lock in the way; Hard has one already on its 4×4 grid and up to three on 6×6.**

### 12.5 The shards (looks approved by the author from sketches, 2027-01-01)
A shard is a thing out of the board's own world, in its materials and its light, that the player wins and takes along. The author chose this over a shard set into the tile and one of light only.

| Board | Its shard |
|---|---|
| Network | a processor of its own, gold pins round a lit grid of cells |
| Foundry | a fuse: a glass tube between brass caps, its wire aglow |
| Neon city | a coil of neon tube between two caps on a dark plate |
| Black glass | an orb of black glass in a steel ring, light caught in it |
| Synapse | a cluster of bubbles full of light in one thin skin |
| Coolant | a sealed cartridge: a chrome nut with a window on mint fluid |
| Plague | a strand of clean genes, wound |
| Hollow | a lump of amber that the roots have kept, a beetle in it |
| Station | a small probe: a body in gold foil, two wings of solar cells, a lamp |
| Biomech | a pearl held by claws of bone |

- **The same on every board,** so the player knows a shard by it: its place in the middle of the tile, its light that breathes, brighter once the line runs through it, and how it lifts off and fades as the core cracks.
- **It turns with its tile,** the light on it staying at the top left.
- **Changed from the sketches:** Coolant's fluid fills its window, as a level would stand on its side once the tile turns; Hollow's beetle is larger and the roots leave it free, as it was hard to see.

### 12.6 Step 2 as built: frost (2027-01-01)
Frost takes the place of creeping ICE, which locked only tiles nobody needed.
- **It rests, then grows on one tile** beside a locked one, picked at random; after a few seconds that tile is locked, and frost can go on from there. Each board shows it as its own locked ICE growing over the tile from the side it comes from, with a light at the edge that beats faster as the time runs out.
- **Turning the tile shakes it off.** That turns the tile out of place if it was right, so sometimes it is better to let it lock: a tile that stands right still carries the line. And a turn can point a live tile at black ICE, so look before you shake.
- **Breaking the lock it comes from stops it,** and so does finishing the line. With no locked tile on the grid there is no frost.
- **After grid 13** it grows faster, down to a limit (section 6).
- **Best scores start again:** `"edition": 2` in `game.json`. The old ones stay on the device but are not shown.

**The build's own choices, for the author to confirm on the phone**
- **It starts on the grids where creeping ICE did:** 10, 8 and 6 on Easy, Normal and Hard; its times are first guesses.
- **One tile at a time,** and after it is shaken off or has locked a tile it rests before the next.
- **The shard and its branch are not safe from it,** and it can lock a tile beside the shard that leads to black ICE.
- **It can grow on a live tile beside black ICE,** where the turn that shakes it off may burn you. In a count of 378 solved 6×6 grids one turn was deadly on about 3% of the live tiles.
- **Easy and Hard have their own limit** for how fast it gets.
- **Its sounds** are its own since 12.8; only the lock itself vibrates.
- **The short closing of a lock** (idea 91) is gone, since frost now shows it slowly; the Foundry keeps the snap of its brackets.
- **With reduced motion** it still grows, as it is part of the rules, but its light is steady and there are no sparks.

### 12.7 How to play: what is what (2027-01-01)
The author asked for "some help/info screen, explaining what is what", and chose the first of three sketches: a list (A), over a whole board with numbers (B) and one thing at a time (C).
- **A list on one page:** a picture, a name and a line or two for the line, the core, the poison, locked ICE, icebreakers, shards, black ICE and frost.
- **The pictures come from the board in use,** in its panel's look.
- **It says every way to get an icebreaker** (the author, on the sketch): the two at the start, shards, and time over the clock's limit.

**As built**
- **It is the engine's How to play** (`../engine/README.md`), on the start and pause screens, as in the other games. The words are `help` and `helpMore` in `game.json`; `whatiswhat.js` gives each its name and picture through the engine's hook for a panel's look.
- **The start screen is shorter:** it keeps the line, the core and the poison, and no longer names the ICE, icebreakers or shards, which the grid cards name as they come.
- **The pictures** are made from the game's own drawing by `node games/neuromancer/tests/theme-viewer/help.mjs [theme ...]`, from the repo's folder: one strip for each theme, about 35 KB. Run it for a new theme or when a theme's look changes, and look at the result.
- **Only the chosen board's strip is fetched,** in the background as a run is made, and the service worker keeps it. Without it the names and words stay.

### 12.8 Sounds for shards, icebreakers and frost (2027-01-01)
The author asked for "some sound change or addition to reflect the new additions, like taking a shard for example", heard samples on Network, Foundry and Biomech, and chose: "for the sounds i select B, the other sounds are ok". B is the shard that is pulled in; A rang once.

| Sound (`SOUND` in `tuning.js`) | When |
|---|---|
| `shard` | the light of a finished line takes the shard: half a second of pull, then a heavy catch |
| `gain` | a new icebreaker, from a shard or from time over the clock's limit, once the crack has sounded |
| `frost` | frost starts on a tile: quiet, a warning |
| `shake` | frost is shaken off: short and dry |

**The build's own choices, for the author to confirm on the phone**
- **The other seven voices** have the same four sounds in their own material, made like the three the author heard.
- **The catch comes as the light reaches the shard,** and always before the crack. Where the light is there sooner than half a second, the catch waits for the pull; with reduced motion the crack comes so soon that only the end of the pull is heard. A shard that was lit before the line was finished is caught in the same way.
- **A shard sounds also while you hold three icebreakers,** when it gives none; the sound of a new icebreaker is then left out.
- **When the best score is passed at the same crack,** its sound goes first and the icebreaker's after it.
- **Breaking the lock that frost comes from** has only the lock's sound: the frost goes with it.
- **Tapping the grid card away early** lets the icebreaker's sound come just after the next grid's.
- **No new vibrations:** the crack's own comes at the same time as the win.

### 12.9 The special rules (decided 2027-01-01)
**Decided in the author's Q&A, 2027-01-01,** on sketches of the first three rules on their boards.
- **Always on:** a board's special rule holds wherever the board is played, in the endless run as in the campaign. The author: "I didn't expect those to be present only during the campaign". No playtest setting.
- **Every board has one,** Network too: crossing tiles (12), where two lines pass over each other without touching. Chosen over restless tiles (16) and a hub open to all four sides, as the gentlest.
- **They come before the first locks:** from grid 3 on Easy, 2 on Normal and 1 on Hard.
- **How many** grows with the grid (first guesses for the playtest):

| Grid | Linked tiles | One-way tiles | Dark tiles |
|---|---|---|---|
| 4×4 | 1 pair | 2 | 3 |
| 5×5 | 1 pair | 3 | 6 |
| 6×6 | 2 pairs | 4 | 9 |

- **Linked tiles (Foundry):** two tiles with the same number and coloured corners turn together (look A; B was a drive shaft between them). While one of the two is locked, neither turns.
- **One-way tiles (Neon city):** the line stops at an arrow that points against it, and nothing is lost.
- **Dark tiles (Black glass):** a tile opens when the live line is beside it, or when it is turned once, and stays open. Black ICE, locks and shards are never hidden.
- **Crossing tiles (Network),** decided 2027-01-02 ("yes all") on a sketch and a check of 300 routes for each grid size:
  - Look B: one fibre ribbon runs over the other on a bridge, on a metal plate that is screwed down. The screws show that it doesn't turn (A was a wafer like the others).
  - A crossing is fixed: a tap does nothing, and it never locks or freezes.
  - One in every grid, whatever its size, always on the route: the built-in route crosses itself there.
  - It never lies next to black ICE.
  - The route gets one to four tiles longer. The seconds won for a grid stay as they are until the author has played it.
- **Brittle tiles (Biomech),** decided 2027-01-02 ("all yes") on sketches, as are the next two:
  - A brittle tile can be turned three times; then it sets like stone.
  - A set tile is freed like a lock, by holding it, for one icebreaker or 15 seconds, and then has three new turns. Every grid can be solved without freeing one.
  - Look B: three bone spikes, and every turn breaks one off, so the turns left can be counted at a glance (A was cracks that grow).
  - Two on 4×4, three on 5×5 and four on 6×6, about half of them on the route. Frost leaves them alone, as shaking it off would cost a turn.
- **Two cores (Synapse):** two brains on the right, at least two rows apart, on every grid. The line has to join both at the same moment, so it branches. The seconds won for a grid stay as they are until the author has played it.
- **A gate and its key (Coolant):** the gate opens once the line has touched its key, an orange hand wheel, and stays open after that. It is always on the last tile before the core, one on every grid: in the middle of the route there was a way round it on 18 to 43 of 100 grids.
- **Their order:** Biomech, Synapse, Coolant, each in a pull request of its own.
- **Each board has its own best score,** for each difficulty, as some boards will be harder than others.
- **Order:** linked tiles first, with the best scores, in one pull request; the author plays them before the next rule is built.

### 12.10 Linked tiles as built (2027-01-01)
- **In the rules:** `SPECIALS` in `sim/index.js` says which board has which rule, `linked` in `sim/tuning.js` how many pairs. A pair starts turned out of place, and the same number of turns always puts both right, so every grid can still be solved.
- **On the screen:** teal enamel plates with the pair's number, and corners round both tiles (`scenes/foundry/link.js`). They stay in place while the tiles turn under them.
- **The first time:** the grid card before the first pair names them. On Hard they are there from grid 1, which has no card before it. How to play has a row for them while Foundry is the board.
- **Best scores:** `"bestPer": "theme"` in `game.json` (`../engine/README.md`). The game-over screen names the board: "Best (Foundry, Hard)".

**The build's own choices, for the author to confirm on the phone**
- **Both tiles are always on the built-in route,** so the marks also tell where it runs. Most pairs are a straight and a bend: the straight looks right at every second turn, while the bend does not.
- **Never beside black ICE,** nor the tile at the entry, so that a turn made for one tile does not point the other at black ICE. On a few crowded 6×6 grids (up to about 4 in 100, deep in a run on Hard) there is then room for only one pair, rarely for none.
- **Never locked from the start:** only frost can lock one of a pair, from grid 10, 8 or 6 on Easy, Normal and Hard.
- **A tap while one of the two is locked** sounds the refusal, and both marks flash red; so they do when a hold on the locked one is refused.
- **Both turn with one sound,** the same as a single tile's.
- **Frost** on one of the two is shaken off by turning either.
- **The best score from before** the boards had their own counts for Network; the other nine start at 0. The Games tab and the book page show the highest of all boards.

### 12.11 One-way tiles as built (2027-01-01)
- **In the rules:** a tile's `out` is the side the line may leave it by, and turns with it; `outSol` is that side once the tile stands right. The line never comes in by it, so it stops before an arrow that points against it. An arrow only ever stops the line, so it never makes black ICE more dangerous.
- **On the screen:** three neon chevrons along the tube (`scenes/neon/arrow.js`): cyan, white once the line runs through, and blinking orange where the line has come against them. They show over the cryo glass of a lock.
- **The first time:** as with linked tiles, the grid card before the first ones names them (on Hard there is none), and How to play has a row for them while Neon city is the board.

**The build's own choices, for the author to confirm on the phone**
- **Half of them are on the built-in route** (two of three on 5×5), the others off it, so that an arrow does not give the route away. Foundry's pairs are always on it.
- **A straight can look right and point back:** then it takes two turns.
- **Straights and bends only,** never a tile that is locked from the start, a T, or on the way to the shard. Frost can lock one.
- **No new sound** when the line stops at an arrow: the turn's own sounds, and the orange.

### 12.12 Dark tiles as built (2027-01-02)
- **In the rules:** a tile is `dark` until it is turned or the live line is on it or beside it; it never goes dark again. The grid under them is the same as without them, so it can be solved the same way.
- **On the screen:** a shutter of nine black blades under the rotor's own latches (`scenes/glass/iris.js`), as on the sketch, which opens from the middle. No coupling shows between a dark tile and the one next to it, as it would tell how it lies.
- **The first time:** as with the other rules, the grid card before the first ones names them (on Hard there is none), and How to play has a row for them while Black glass is the board.

**The build's own choices, for the author to confirm on the phone**
- **Half of them are on the built-in route** (two of three on 4×4), the others off it, as with the arrows.
- **Never pointing at black ICE itself,** but it can lie beside it. The line can still run through a tile as it opens, and on through an open tile that points at black ICE: one turn then ends the run. It is rare. The open tile shows the danger, and turning the dark one first shows how it lies.
- **Never the tile at the entry,** nor one the line would open at once, so they are all still dark as the grid starts. On a few crowded grids there are fewer than in the table, very rarely none.
- **Frost passes them by,** as a lock is never hidden: an exception to 12.2, where it can take any tile. Once open, a tile can freeze like any other.
- **The first tap turns and opens** in one.
- **No new sound** as one opens: the turn's own sounds.

### 12.13 Crossing tiles as built (2027-01-02)
- **In the rules:** a tile with `cross` opens to all four sides, but the line only ever runs straight over it, and its two lanes never join. The route is made with the crossing in it, so `path` names that tile twice. Other boards' grids are the same as before.
- **On the screen:** look B of the sketch, in `scenes/network/parts.js`: a steel plate with four screws, and the ribbon from left to right on a bridge over the other one. Each lane lights up when the line runs along it.
- **The first time:** as with the other rules, the grid card before the first one names it (on Hard there is none), and How to play has a row for it while Network is the board.

**The build's own choices, for the author to confirm on the phone**
- **The route gets longer than the sketch's check said** (one to four tiles, 12.9): on average it has 2 more steps on 4×4, 4 on 5×5 and 5 or 6 on 6×6 than Network's routes before, the crossing counted twice. Not everything on it has to be turned, and a shorter way counts too.
- **Never at the edge of the grid,** where one of its lanes would lead nowhere.
- **It tells where the route runs,** as Foundry's pairs do. A shorter way that uses only one lane, or none, also counts.
- **The bridge always runs from left to right.** It makes no difference to the line.
- **A tap on it is silent,** with no sound of refusal and nothing lost.
- **The best scores on Network stay,** though its grids are no longer the same.

### 12.14 Brittle tiles as built (2027-01-02)
- **In the rules:** a brittle tile's `left` is the turns it has left, `TURNS` (three) at first; at 0 it is set. Three quarter turns put any tile right, whichever way round it starts, so no grid needs a tile freed. A set tile takes only a hold, which costs the same as a lock and gives it all its turns again. The grid under them is the same as without them.
- **On the screen:** look B, in `scenes/biomech/brittle.js`: a rim of yellow bone round the tile with three spikes, which stay in place as the tile turns under them. One snaps off with every turn. After the last a crust of stone grows over the tile, and the line still shows through.
- **The first time:** as with the other rules, the grid card before the first ones names them (on Hard there is none), and How to play has a row for them while Biomech is the board.

**The build's own choices, for the author to confirm on the phone**
- **Never the first or last tile of the route,** as there is no way round those.
- **Half of them are on the built-in route** (two of three on 5×5), the others off it. Never a tile that is locked from the start, or the shard's.
- **A tap on a set tile** sounds the refusal, as on a lock.
- **Its sounds:** turning to stone sounds like frost that locks a tile, as the stone starts to grow, and coming free like a lock that breaks.
- **A turn too many costs:** tiles only turn clockwise, so once the right way is passed it takes three more turns to come back. Then the tile has to be freed, or gone round.

### 12.15 Two cores as built (2027-01-02)
- **In the rules:** a grid's `r2` is the row of its second core, or null. The way to it branches off the route by the shortest way through the tiles beside it, and the tile where it leaves is a T. Checked on 1,500 grids of each size: a second core always fits. The grid cracks when the tiles beside both cores are on the live line and open to them.
- **On the screen:** two brains in the right side of the case. Each lights up as soon as the line reaches it and goes dark when it is cut off. Both burst as the grid cracks.
- **The first time:** as with the other rules, the grid card before the first ones names them (on Hard there is none), and How to play has a row for them while Synapse is the board.

**The build's own choices, for the author to confirm on the phone**
- **Two cores count as one** in the score, and win the time of one grid, as decided in 12.9.
- **One grid in four needs no extra tile:** the route already runs past the second core, and a T there reaches it. On the others the branch is one to five tiles long. Both ways together cover no more of the grid than one route does on the other boards.
- **A lock can stand in the way of either core,** no more of them than on the other boards, and black ICE never does.
- **Lighting the first brain has no sound of its own,** only the line's.
- **The line never has to split twice at one tile:** a shard's branch leaves the route somewhere else.
