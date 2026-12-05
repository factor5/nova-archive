# Hold the Bleed (*Doomsday Book*)

This folder is its self-contained package; the engine contract is in [`../engine/README.md`](../engine/README.md). The first design (*Slippage*, a real-time nursing game) was settled on 2026-12-03 and built in `beta`. After playing it the author rejected it (2026-12-05: "much darker, grim and desperate"; the gameplay was "kind of meaningless, requires no thinking, reflexes, speed or whatever"). This README is the **redesign agreed in a Q&A with the author on 2026-12-05**, now built as a rough playable version in `beta` (the rebuild replaced the nursing game in place).

## 1. Overview
| | |
|---|---|
| Book | *Doomsday Book*, Connie Willis (`doomsday-book--connie-willis`; Hugo 1993, Nebula 1992, Locus 1993) |
| Game | Hold the Bleed: a turn-based containment puzzle with cards in a plague village |
| Slug | `doomsday-book` (unchanged) |
| Status | `beta`: rough playable containment days (rebuild PR); the author plays it next |
| Identity and text | `game.json` |
| Logic and drawing | `game.js` |
| The village and the rules of a day (spread, cards, deaths, grief) | `village.js` |
| Tuning, including the deck | `tuning.js` |
| Sound and vibration | `sounds.js` (section 9) |
| Frame | `frame.css` (section 5) |
| Tests | `tests/doomsday-book.feature`, `tests/steps_doomsday-book.py` (section 8) |

**Why this game:** she is the only one in the village who understands how plague spreads, and it does not help. Every day she can see exactly where it will go next and has only a few terrible ways to stop it: board up a road, move a family, nail a sick house shut. The deaths fill her deck with grief until she can barely act. The grimness is in the choices, not in the pictures.

**Title (author's choice, 2026-12-05):** *Hold the Bleed*, replacing *Slippage*. The plague bleeds from house to house, and every day is spent trying to hold it.

## 2. Plot moments (approved by the author, 2026-12-03)
Written in our own words; no names, generic terms ("the historian", "the mentor", "the technician", "the priest", "the net").

**Source quality:** the Wikipedia plot section was read as a reference only (about 600 to 700 words; it covers the whole arc to the ending, with no real-world context). The author approved these moments as written.

| # | Moment | Use in the game |
|---|---|---|
| 1 | A historian from future Oxford is sent back through the time net to a village in the 1320s. | Intro line |
| 2 | The technician who set the coordinates falls ill with a new flu; Oxford is quarantined, the net is shut, and she is stranded. | Intro line; why the net opens only on the last day |
| 3 | She arrives ill in the plague year, 1348, loses the drop point, pretends to have lost her memory, and is taken in by the family at the manor. | The drop-point phase, kept for later (4.8) |
| 4 | She cannot catch the plague, and nurses the dying alongside the village priest. | The **containment days**, the core loop (4.1 to 4.6) |
| 5 | Her mentor recovers, comes through the net with a boy, and finds her as the last one left alive. | The **net opening** that ends a run |

## 3. Text in the game
Final wording is drafted in the rebuild PR, in our own words, and goes in `game.json` (`intro`, `help`, `tips`). Draft:

- **Blurb:** "The plague moves from house to house and you can see where it goes next. Board up the roads, seal the sick in, bury the dead. Hold until the net opens."
- **Intro:** "You can't catch it. Everyone else can. The net is shut, the ground is frozen, and the plague has reached the village."
- **How to play:**
  - "Each dawn the arrows show where the plague will spread at dusk."
  - "Tap a card, then tap a house or a road. End the day when you are done."
  - "Every death adds a grief card to your deck. Bury the dead to get one back."
- **Score label:** "Alive".
- **Tips**, one per way a run ends badly: *Broken* (a hand of only grief) and *The village is silent* (everyone lost).

## 4. Design sheet

### 4.1 Run shape
- A fixed number of **days** (first guess: 10). On the last dusk **the net opens** and the run ends.
- **Score: "Alive"**, the number of villagers still alive when the net opens. Most runs end with few.
- A run ends early as **Broken** when her whole hand is grief cards, and as **The village is silent** when everyone is dead. Both end with a score of 0.

### 4.2 The village (fixed)
- **One fixed village** for every run (author's choice: "let's try with a fixed one and see how it goes"), so it can be learned like a puzzle. Random villages are a later option only if the author asks.
- A small grid of **houses joined by roads** (first guess: about 9 houses, the church and the manor among them), seen from above on one screen.
- Each house shows how many people live in it. A house can be **well**, **sick**, **sealed**, **dead** (holding unburied dead) or **empty**.
- The plague starts in one or two houses on day 1. The layout and the start are written in the code as data, so they can be changed after a playtest.
- **As built (rebuild PR):** nine houses on a 3 x 3 grid joined by 12 roads (the church top middle, the manor bottom left, one empty cottage bottom middle), 22 people in all; the plague starts in the middle house (4 people). Layout and start are in `village.js`.
- **Why the middle house:** a simple scripted player (in a throwaway simulation of 300 runs, not a test) kept nearly everyone alive when the plague started in a corner, and almost no one when it started in two houses. Starting in the middle, about 6 runs in 10 reached the net and the rest ended Broken; over all runs it averaged about 9 of 22 alive. A first guess for the playtest, not a measure of fun.

### 4.3 A day
1. **Dawn:** she draws her hand. **Arrows** show exactly where the plague will spread at dusk. The spread is decided in advance and never random, so each day is a puzzle with full information.
2. **Her turn:** tap a card, then tap its target (a house or a road). Play as many cards from the hand as she wants, then tap **End day**.
3. **Dusk**, in this order:
   1. Spread along each arrow that is still open.
   2. Each sick house that was not tended loses one person.
   3. One grief card goes into the deck for each death.
   4. A bell tolls once for each death.
4. Cards that were not played are discarded. When the draw pile runs out, the discards are shuffled into a new one.
- **As built:** a tapped card rises and the places it can go get a pale ring; tapping the card again puts it back. A grief card shakes and knocks. During dusk the board darkens, the arrows that fired fade, and the bells toll one at a time; then the next hand is drawn. The HUD shows the day, the deck and its grief, the number alive, and a tally of the dead in fives. A hint line says what the chosen card needs.

### 4.4 Spread (first guesses, tuned in playtests)
- A **sick** house spreads to one road-connected well house each dusk.
- A **dead** house (unburied dead) spreads too, along all its roads. That is why the dead have to be buried.
- A **boarded** road stops all spread for the rest of the run.
- A **sealed** house never spreads.
- A house that catches it becomes sick. An empty house does not catch it.
- A sick house whose people all die becomes a dead house.
- **As built:** a sick house goes to the well house with the most people (ties: the first in the village's list). The arrows are worked out again after every card, so boarding up a road can send an arrow somewhere else. All spread at a dusk is decided from the board as it was at dusk, so a house that catches it does not pass it on the same night, and does not lose anyone that night.

### 4.5 Cards
Author's choices: a **hand of 4 from a starting deck of 10**. The mix is **configurable** in `tuning.js`; the first mix is the balanced one.

| Card | First count | Effect |
|---|---|---|
| Board up | 3 | Close one road for good. |
| Tend | 2 | Sit with one sick house. No one there dies tonight. A house tended on enough nights recovers (first guess: 2). |
| Move | 2 | Move a well family to an empty house. |
| Bury | 2 | Clear a dead house so it stops spreading, and remove one grief card from the deck. |
| Seal | 1 | Nail a sick house shut. It never spreads again and can never be tended; one person inside dies each night until none are left. Its dead stay sealed and do not spread. |
| **Grief** | 0 at the start | Added once for each death. Does nothing; it only takes a slot in the hand. |

Tend is a card (author's choice), not a free action.

**As built:** a house can be tended once a day; the tended nights need not be in a row, and a recovered family can catch it again. Move takes two taps (the family, then an empty house) and the empty house can be anywhere. New grief cards are shuffled into the draw pile, so they can come up the next day. Bury takes its grief card from the hand first (so she sees it go), then the discards, then the draw pile. The deck in `tuning.js` can also start with grief cards (`grief`, 0 in play; tests use it).

### 4.6 Deaths, shown bleak but not graphic
Author's choice: **bleak, not graphic**. Shrouded bodies at the doorways, dead houses marked, boards nailed over sealed doors, a bell for each death, and a tally that only grows. No gore and no close-ups of the disease. No screen flashes with reduced motion.

### 4.7 World and art
- Same world rule as the other games: the shorter side of the play area is always 360 units, and the village stays centred and scaled when the phone turns.
- Night and winter, frozen ground, dim light. Shapes drawn in code, no image files.
- The cards are drawn in the game area, below the village in portrait and beside it in landscape (worked out in the build).
- **As built:** dark timber houses on frozen ground. A sick house has a red cross painted on its door and pale figures, a sealed one boards nailed across its front, a house of the dead shrouds laid out in front of it (up to three), an empty one a dark door: told apart by shape as well as colour. A tended house has a candle at the door and pips over its roof for the nights tended. Boarded roads have a barricade of crossed planks. Cards look like sackcloth with a drawn icon; grief cards are black. In landscape the HUD and hint move to the left of the village when there is room.

### 4.8 Left out on purpose (section 9.3 of the main spec)
Until the author has played the core loop twice:
- **The drop-point phase** (moment 3: when the net opens, find the way back to the drop) is **kept for later** (author's choice), as a possible PR after that.
- No random villages, no difficulty settings, no story screens, no Oxford half, no priest's trust rule, and no extra cards (such as burning a house).

## 5. Decorative frame
`frame.css`, loaded only when the game opens. CSS and inline SVG only. Author's choice (2026-12-05): **rough timber and sackcloth**, replacing the two-era manuscript frame.
- Splintered boards, rope and nails for the border, like the wall of a pest house. Panels look like coarse sackcloth.
- Colours of soot, ash and old wood. No gilt and no sci-fi trace.
- Clearly different from the app's themes and from the other three games' frames.

## 6. Tuning
All values are in `tuning.js`, including the starting deck. They are first guesses, checked by the author's playtests and not by tests:

| Value | First guess |
|---|---|
| Days until the net opens | 10 |
| Hand | 4 cards |
| Starting deck | 10: Board up 3, Tend 2, Move 2, Bury 2, Seal 1 |
| Houses | about 9, fixed layout |
| Deaths in an untended sick house | 1 a night |
| Tended nights for a house to recover | 2 |
| Grief per death | 1 card |

## 7. Playtest log
| Round | Feedback | Change | PR |
|---|---|---|---|
| — | (spec) | First spec (*Slippage*) agreed in the author's Q&A (2026-12-03) | #54 |
| — | (first build) | Rough playable nursing phase in `beta` | — |
| 1 | Not dark enough; the frame and tone are wrong; the gameplay needs no thinking, reflexes or speed (2026-12-05) | Redesigned in a Q&A: *Hold the Bleed*, a turn-based containment puzzle with grief cards; timber and sackcloth frame | #59 |
| — | (rebuild) | Rough playable containment days in `beta`, replacing the nursing game | this PR |

## 8. Game-specific tests
Author's choice: **smoke plus logic**. In `tests/doomsday-book.feature`, steps in `tests/steps_doomsday-book.py`. No tests for tuning values; no fixed waits (the shuffle is driven by `window.__gameTest`).
- The old nursing scenarios GM-85 to GM-91 are removed in the rebuild. Their ids are retired and never reused; new scenarios take the next free ids.
- Smoke with a fixed seed: the game loads, playing a card on a target changes the board, End day runs the dusk, and a run ends at the net with the score kept as the best.
- Logic that could break silently:
  - Spread happens only along open roads, never across a boarded one and never out of a sealed house.
  - The arrows shown at dawn are exactly the spread that happens at dusk if nothing is played.
  - Each death adds exactly one grief card, and Bury removes one.
  - The dead stay dead.
  - The deck plus discards plus hand always holds every card.
  - A hand of only grief ends the run as Broken.
- Manual: the playtest checklist on the phone (`../README.md` 9.2).
- As built (rebuild PR); test tuning sets the deck (one kind of card) and the run length, never checked values:
  - GM-93 (smoke): with seed 7, a short run and a deck of Board up cards, boarding up the road the first arrow runs along closes it and no arrow uses it; End day spreads the plague and starts day 2; ending every day opens the net with "The net opens", the score is the number alive, the key sounds played, and the best score is kept.
  - GM-94: Move takes two taps, the family and then an empty house; the family moves and the card leaves the hand.
  - GM-95: 200 runs in the page with `village.js` and random plays: every dusk spread exactly along the arrows shown before it, only along open roads to well houses with people; a sick house spread to at most one house, sealed, well and empty houses to none; the plague spread in most runs (a Seal on day 1 can stop it at once).
  - GM-96: in the same runs, every death added one grief card, every Bury took one away while there was one, the cards are always the starting deck plus the grief added less the grief taken, no one came back from the dead, and people died in every run.
  - GM-97: a deck of only grief ends the run at the first dawn as "Broken" with 0 and its tip.
  - GM-98: with a deadly plague and no cards played, everyone dies and the run ends early as "The village is silent" with 0 and its tip; the spread and bell sounds played.
  - GM-99: turning the phone mid-run keeps the game going with the whole village and the cards on the screen.
  - GM-100 (manual): the playtest checklist on the phone.

## 9. Sound and vibration
Sound effects only, made in code on the engine's audio service and designed in the build PR. They stay low and sparse: hammering when a road is boarded or a house sealed, a spade in frozen ground for Bury, the plague reaching a house, and a single bell for each death (with a vibration). The net opening is a thin, cold tone, not a triumph.

**As built:** also a soft cloth touch when a card is picked up, a dull knock when a card cannot go where it was tapped, a candle for Tend and footsteps for Move. Hammering and the bell vibrate briefly.

## 10. Build plan
1. ~~First spec and rough nursing phase (*Slippage*)~~: built, played and rejected (2026-12-05).
2. This PR: the redesign spec (docs only).
3. ~~Rebuild PR: replace the nursing game in place with the containment days, the new title, the new frame, sounds and tests, still in `beta`.~~ Built (this PR). The author plays it.
4. Playtest rounds, then the success test (`../README.md` section 2). The drop-point phase can be considered only after the core loop has been played twice.
