# Slippage (*Doomsday Book*)

The fourth book game, the first after the cap of 3 was lifted (section 2 of [`../README.md`](../README.md)). This folder is its self-contained package; the engine contract is in [`../engine/README.md`](../engine/README.md). Decisions were settled in a Q&A with the author on 2026-12-03. Nothing is built yet: the build follows in its own PRs (section 10).

## 1. Overview
| | |
|---|---|
| Book | *Doomsday Book*, Connie Willis (`doomsday-book--connie-willis`; Hugo 1993, Nebula 1992, Locus 1993) |
| Game | Slippage, tap-to-move nursing game in a plague village, then a short map puzzle to the drop point |
| Slug | `doomsday-book` |
| Status | spec agreed (2026-12-03); the rough build ships as `beta` |
| Identity and text | `game.json` |
| Logic and drawing | `game.js` |
| Tuning | `tuning.js` |
| Sound and vibration | `sounds.js` (section 9) |
| Frame | `frame.css` (section 5) |
| Tests | `tests/doomsday-book.feature`, `tests/steps_doomsday-book.py` (section 8) |

**Why this game:** the heart of the book is a historian who cannot catch the plague nursing a village that can. One person, too many sick, and only choosing where to be: a tap-only time-management game, a kind not yet in the app (the earlier games are drag-to-move survival, a shooter and a tap puzzle). The run ends the way the book does, when the net opens again and she has to find her way back to the drop.

**Title (author's choice):** *Slippage*, the net's own word for landing at the wrong time. She meant to arrive decades earlier and slipped into the plague year; the whole story turns on it.

## 2. Plot moments (approved by the author, 2026-12-03)
Written in our own words; no names, generic terms ("the historian", "the mentor", "the technician", "the priest", "the net").

**Source quality:** the Wikipedia plot section was read as a reference only (about 600 to 700 words; it covers the whole arc to the ending, with no real-world context). The author approved these moments as written.

| # | Moment | Use in the game |
|---|---|---|
| 1 | A historian from future Oxford is sent back through the time net to a village in the 1320s. | Intro line |
| 2 | The technician who set the coordinates falls ill with a new flu; Oxford is quarantined, the net is shut, and she is stranded. | Intro line; why the rescue window is days away |
| 3 | She arrives ill in the plague year, 1348, loses the drop point, pretends to have lost her memory, and is taken in by the family at the manor. | The **drop-point map** (4.6): she has to find her way back |
| 4 | She cannot catch the plague, and nurses the dying alongside the village priest. | The **nursing phase**, the core loop (4.2 to 4.5) |
| 5 | Her mentor recovers, comes through the net with a boy, and finds her as the last one left alive. | The **rescue window** that ends the nursing phase |

## 3. Text in the game
Final wording is drafted in the build PR from the approved moments, in our own words, and goes in `game.json` (`intro`, `help`, `tips`). Draft:

- **Blurb** (book page): "Slipped into the plague year, you can't catch it, but everyone around you can. Nurse the village until the net opens, then find your way back to the drop."
- **Intro** (from moments 1 to 3): "You were meant to land decades earlier. The net slipped, Oxford shut it behind you, and the plague has just reached the village."
- **How to play:**
  - "Tap a house to go there. While you stay, the fever inside goes down."
  - "A fever left too long spreads to the house next door."
  - "Hold on until the net opens. Everyone still alive then is your score."
- **Score label:** "Saved".
- **Tips** (game-over screen), one per way a run ends badly: a run where everyone was lost (nursing phase), and *Stranded* (missed the window, PR 2).

## 4. Design sheet

### 4.1 Run shape
1. **Nursing phase** (the core loop, PR 1): a fixed-length stretch of winter days, about 3 minutes, until the rescue window opens.
2. **Drop-point phase** (PR 2): a short map puzzle to reach the drop before the window closes.

Fixed length, so every run has a clear finish, as the book's rescue does (author's choice: "hold until the rescue").

### 4.2 Village and controls (nursing phase)
- The village is **one screen of houses** (the manor, the church, cottages), seen from above, with the historian as a small figure.
- **Tap a house** (or click): she walks there. While she stands at a house, the fever of the villager inside goes down. That is the whole control; no joystick, no menus, no remedy choice.
- The game is about **choosing where to be**: one historian, too many sick.

### 4.3 Sickness and spread
- Each sick villager has a **fever** that rises over time and is shown on the house (a glow or bar, told apart by shape as well as colour).
- The plague **starts in one house** (the traveller who brought it) and spreads **house to neighbour**: a fever left at its peak too long passes to the next house. Where she stands slows the spread, so the player can plan.
- A fever that stays at the peak too long and is not tended means that villager is **lost**.

### 4.4 Losses (shown gently)
Author's choice: losses are shown, gently, not grimly. A lost villager's **house candle goes out and a bell tolls**. Nothing gory; shapes drawn in code. A lost villager stays lost for the rest of the run.

### 4.5 Score and end of the nursing phase
- **Score: "Saved"**, the number of villagers alive when the rescue window opens.
- If everyone is lost before the window, the run ends early with a score of 0 (and its tip).
- In PR 1 the run ends when the window opens, with the score. From PR 2 that moment starts the drop-point phase instead.

### 4.6 Drop-point phase (PR 2)
- A **small map** of tracks, the wood and landmarks out of the village. **Tap the turnings in the right order** to find the drop point: a tiny mapping puzzle (author's choice over a drag-to-walk or a lead-the-survivors walk).
- A short timer: the window stays open only so long.
- **Reaching the drop banks the score** (villagers saved). **Missing the window ends the run as "Stranded" with no score.** So the walk is a real risk, but nursing makes the score.
- Exact map layout, size and timer are decided when PR 2 starts (a short follow-up Q&A if needed).

### 4.7 World and art
- Same world rule as the other games: the shorter side of the play area is always 360 units, and the village stays centred and scaled when the phone turns.
- Shapes drawn in code: a snowy winter village, warm candlelit windows, fever shown on the houses.
- No screen flashes with reduced motion.

### 4.8 Left out on purpose (section 9.3 of the main spec)
Until the author has played the core loop twice: no Oxford half of the story, no difficulty or options, no story screens, no remedies or supplies to carry.

## 5. Decorative frame
`frame.css`, loaded only when the game opens. CSS and inline SVG only. Author's choice: **two-era split**.
- A medieval border (manuscript-style vines and corners) with a thin modern "net" line running through it, a nod to the time travel.
- Panels in the same style. Clearly different from the app's themes and from the other three games' frames.

## 6. Tuning
All values go in `tuning.js` when the game is built. First guesses, checked by the author's playtests, not by tests: run length (about 3 minutes), number of houses, fever rise and tending speeds, how long a peak fever lasts before it spreads or a villager is lost, walking speed.

## 7. Playtest log
| Round | Feedback | Change | PR |
|---|---|---|---|
| — | (spec) | Spec agreed in the author's Q&A (2026-12-03) | this PR |

## 8. Game-specific tests
Author's choice: **smoke plus logic**. In `tests/doomsday-book.feature`, steps in `tests/steps_doomsday-book.py`. No tests for tuning values; no fixed waits (game time and randomness driven by `window.__gameTest`).
- Smoke with a fixed seed: the game loads, a tap on a house moves her there, tending lowers that house's fever, a run ends.
- Logic that could break silently: the plague spreads only to neighbouring houses; a lost villager stays lost; the score is the number of villagers alive when the window opens; the best score is kept.
- PR 2 adds: the right turnings reach the drop and bank the score; missing the window ends the run as "Stranded" with no score.
- Manual: the playtest checklist on the phone (`../README.md` 9.2).
- Scenario ids are taken from the next free GM numbers in the build PR.

## 9. Sound and vibration
Sound effects only, made in code on the engine's audio service, designed in the build PR. Key moments: arriving at a house, a fever breaking, the plague reaching a new house, a villager lost (a soft tolling bell, with a vibration), the net opening.

## 10. Build plan (author's choice)
1. This PR: spec (docs only).
2. PR 1: rough playable **nursing phase** in `beta` (the run ends when the window opens), with tests. The author plays it.
3. PR 2: the **drop-point map** phase, after the author has played the nursing phase.
4. Playtest rounds, then the success test (`../README.md` section 2).
