# Spice Run levels: spec and task plan

Status: **agreed** (2026-11-29). Task 1 (levels framework) built; vision lines in section 3 approved by the author as written (2026-11-29). Task 2 (night) built (2026-11-30), with the card's time raised from 4 to 8 s after the playtest of task 1. Task 3 (rocks) built (2026-11-30); the author confirmed rocks fit the book (see 2.5). Task 4 (diving, with rocks moved to every level) agreed and built (2026-11-30, section 1.1 and 2.7); its card names and rocks line approved by the author. Levels 5 to 8 planned (author, 2026-11-30, section 1.2; tasks 5 to 8 in section 4), each with its own Q&A when its turn comes. Task 5 (level 5, a faster worm) agreed and built (2026-11-30, section 1.3 and 2.8). Task 6 (level 6, water and sharper hearing) agreed and built (2026-11-30, section 1.4 and 2.9); its card name approved by the author, its How to play line and HUD texts still to approve. Task 7 agreed (2026-11-30, section 1.5); part 1, the second worm, built (2026-11-30, section 2.10), its card name a draft for approval; part 2, the noise device, to build. Written so the work can start from a clean context: everything needed is in this file and the files it links.

Background: `README.md` section 10 (improvement ideas; 10.2 is the level plan this spec turns into tasks). General rules for all games: `../README.md` (content rules in section 5, settings in 4.8, tests in 9.1, PRs in 9.4). Engine contract: `../engine/README.md`.

## 1. Decisions (author, 2026-11-29)
1. **A level ends when you collect its spice target.** Spice stays the score.
2. **Between levels the storm resets**, and a short **vision card** makes the break.
3. **Best score stays per run** (total spice), per difficulty as now. No best per level.
4. **Order of new features:** level 1 is today's game, level 2 brings night, level 3 brings rocks.

### 1.1 Decisions for diving (author, 2026-11-30)
1. **Rocks from level 1.** Rocks are there to make the game easier (a refuge), not harder, so they lie on the sand in every level.
2. **Level 3: the worm dives** (`README.md` 10.1 idea 7), only while it roams. **Level 4 on: night, and it dives also while it hunts.**
3. **While it is under the sand** a faint ripple moves where it is (since playtest Levels 5: only a small wave above it from time to time, section 2.7) and its rumble stays on, quieter and panned toward it; before it comes up, a ring on the sand warns where.
4. **Under the sand it cannot take you.** It never comes up on you or on rock.

### 1.2 Plan for levels 5 to 8 (author, 2026-11-30)
1. **Level 5: a step harder**, for example a faster worm. No new feature.
2. **Level 6: water**, which helps the player (`README.md` 10.1 idea 6).
3. **Level 7: two worms, and the noise device** (ideas 3 and 12).
4. **Level 8: storm waves** (idea 3).
5. The other ideas come after these (`README.md` 10.3).

### 1.3 Decisions for harder levels (author, 2026-11-30, task 5 Q&A)
1. **Difficulty keeps rising after level 5**, each time in a different way: level 5 makes the worm faster, and each later level gets its own kind of step (ideas in section 2.8), picked level by level in that level's Q&A.
2. **Easy, Normal and Hard take the same step**: each step is a factor on that difficulty's own value.
3. Card name before level 5: **"The worm is faster now"**.

### 1.4 Decisions for water (author, 2026-11-30, task 6 Q&A)
1. **Water fits the book** as a tool against the worm (the author's call, as with rocks). It shows up as **a flask on the sand**, one per level from level 6; an unused flask does not carry over.
2. **Poured as a puddle trap**: a quick tap (Space on a keyboard) pours it where you stand; a worm that reaches the puddle is stuck there for a moment, **staying above the sand** (later this could become the moment to climb on and ride it, `README.md` 10.1 idea 4).
3. **Harder step for level 6: sharper hearing** (section 2.8 idea 4).
4. Card name before level 6: **"A flask of water; the worm listens closer"**.

### 1.5 Decisions for level 7 (author, 2026-11-30, task 7 Q&A)
1. **Both worms hunt by noise**, each like today's worm (roams, hunts when it hears you, dives as from level 4). The second surfaces about 15 s into the level at an edge far from you and from the first worm; it is a little slower and its rumble deeper, so the two are told apart by ear.
2. **The noise device draws both worms**: while it beats (8 s) both head for it and ignore your noise; a worm that reaches it swallows it; if the 8 s run out first, both go back to hunting by your noise.
3. **Two buttons on screen** for water and the device (instead of a tap), since both can be carried at once. Keyboard keys to be picked in the build (Space is taken by water today; WASD moves).
4. **No extra harder step at level 7**: the second worm is hard enough.
5. **Two PRs**: the second worm first, then the device.
6. Still open: the card name before level 7 (draft for approval: "Two worms now", in the build since part 1; to revise for the device in part 2), and whether the How to play line and HUD texts from task 6 are approved (PR #38 merged 2026-11-30 without an explicit word on them).

## 2. Design
### 2.1 Run structure
| Level | Spice to collect in the level | New | Running total at the end |
|---|---|---|---|
| 1 | 8 | Rocks (section 2.5; level 3 on until task 4) | 8 |
| 2 | 12 | Night (section 2.4) | 20 |
| 3 | 16 | The worm dives while it roams (section 2.7) | 36 |
| 4 | 20 | Night, and the worm dives also while it hunts (section 2.7) | 56 |
| 5 | 20 | The hunting worm is faster (section 2.8) | 76 |
| 6 | 20 | A flask of water, and the worm hears you sooner (section 2.9) | 96 |
| 7 | 20 | A second worm (section 2.10); the noise device to come (task 7 part 2) | 116 |
| 8 and on | 20 each | Planned (task 8): storm waves | |

Night and diving while it hunts stay on in every level from 4, and each new feature stays on in the levels after the one that brings it. The faster worm stays on from level 5, water and sharper hearing from level 6. The second worm stays on from level 7. Until task 7 part 2 and task 8 are built, levels 7 and on have no device and no storm waves.

Rocks lie on the sand in every level.

- The targets are tuning (in `tuning.js`), first guesses. Aim: an average run on Normal reaches level 3 to 4 within 2 to 5 minutes.
- The score is the total spice of the run, as now. The top bar keeps showing it.

### 2.2 Difficulty over a run
- Today difficulty rises with time over the whole run (`rampSeconds`, `maxDiff`). With levels, each level starts a step harder and rises a little within the level:
  `diff = min(maxDiff, 1 + levelStep * (level - 1) + levelRamp * min(1, tInLevel / levelRampSeconds))`.
- New tuning values (first guesses): `levelStep` 0.15, `levelRamp` 0.2, `levelRampSeconds` 60. `maxDiff` stays the cap. Easy and Hard (`D` in `tuning.js`) set their own values where needed, so Easy, which the author just approved (playtest "Easy 1"), keeps about the same feel in levels 1 and 2.

### 2.3 Between levels: the vision card
Follow Icebreaker's grid card (`../neuromancer/README.md` section 3 and its playtest round 2, which the author approved):
- Drawn in the canvas when the target is reached. The run's clock is stopped: the worm, the storm and the player do not move.
- It shows "Level N cleared", the spice count, one vision line (section 3) and the name of what comes next ("Night falls", "Rocks ahead"), a thin bar for how long it stays, and "Tap to continue".
- It stays 8 s (4 s until the playtest of task 1, 2026-11-30), plus 3 s if it names something new; a tap (or a key) goes on after 0.6 s.
- Then the next level starts: the storm back at its start, the worm resurfaces at an edge away from you (the current `wormStart()` rule), new spice, the player stays where they are, noise drops to zero.
- Pause, going to the background and Back to book work during the card as at any other time.

### 2.4 Night (level 2, and from level 4 on)
From `README.md` 10.1 idea 8:
- The sand palette darkens (not the whole screen), so the player, the spice and the noise meter stay easy to read.
- The worm is harder to see: its body and sand ridge are fainter, but its rings and its sound still give it away. Danger must not depend on sight alone (`README.md` section 4, Art).
- Night falls with a short fade at the start of the level, never in the middle of a level.
- With reduced motion: no fade, it is simply night.

### 2.5 Rocks (every level since task 4; level 3 and from level 4 on before)
From `README.md` 10.1 idea 11 (the author's idea):
- One to three patches of rock, placed at the start of the level: never in the storm, never where the worm surfaces, never under the player, never covering a spice.
- The worm cannot go onto rock. It steers around it, and while hunting it circles close by. On rock you are safe from the worm, nothing more: no spice grows on rock, and the storm still comes, so you cannot wait there.
- Drawn as hard shapes with a dark edge and a different texture, clearly unlike sand also at night.
- **Content check first:** see whether the plot page supports the worm not reaching people on rock. If not, the author decides whether it fits (as with walking without rhythm).
- **Content check (2026-11-30):** not done. The plot page could not be fetched from the session that built rocks (Wikipedia is not on its network allowlist), and the plot moments in `README.md` section 2 do not mention rock. Rocks are the author's own idea (`README.md` 10.1 idea 11). **Decided (author, 2026-11-30): it fits**, as with walking without rhythm.

### 2.7 Diving (level 3 while it roams; from level 4 also while it hunts)
From `README.md` 10.1 idea 7 (the author's idea) and the decisions in 1.1:
- Every 7 to 12 s above the sand (tuning) the worm dives. It sinks out of sight over half a second and is harmless from the moment it starts to sink. A roaming worm picks somewhere new to head for as it goes under, so it can change direction while hidden.
- In level 3 it does not dive while it hunts: it waits, and dives a little after it gives up. If it hears you while under, it hunts underground and comes up once it is near where it heard you.
- From level 4 it dives also while it hunts, and keeps hunting underground.
- Under the sand it moves, hears and steers round rocks as above, but cannot take you. It stays under 3 to 5 s (tuning).
- **Seen and heard while under:** (since playtest Levels 5, 2026-11-30) nothing of the worm shows, no body, ridge or rings, except a small wave that rises above its head every 1.6 s for 0.5 s: a short pale arc curving the way it is heading. The hunting mark keeps its ring and cross but loses the dotted line from the worm's head. (Before: a faint raised line along its path, a bow wave at its head and fainter rings.) The sound is unchanged: the rumble at 55% and the growl at 30%, still panned toward it. The line under the noise meter says "The worm is under the sand" (unless it hears you or is searching).
- **Coming up:** never closer to you than 70 units (it stays under a little longer instead) and never on rock (it cannot go onto rock even under the sand). First a ring on the sand closes in on the place for 1.2 s while it holds still, with a rising swell of sand and growl, and a short pulse if it is within 200 units of you. If you step into the ring, it stays under a moment longer. Then it breaks the surface (a burst of sand) and is dangerous again.
- A hunting worm under the sand keeps the hunting mark (if the setting shows it).
- Card names: "The worm dives" (before level 3), "Night, and the worm dives while it hunts" (before level 4). How to play gets a rocks line: "The worm cannot go onto rock: on rock you are safe from it." Both approved by the author (2026-11-30).

### 2.8 Harder levels (level 5 on)
Decisions 1.3. Each step stacks on the per-level difficulty (2.2), which on Normal reaches its cap (1.8) in level 5, and stays on in every later level.
- **Level 5: a faster worm.** While it hunts, its speed (with the part that grows with your noise) and how fast it speeds up after hearing you are `wormFaster` times (1.15, first guess) what they were. Roaming speed is unchanged, so the quiet stretches stay as calm. It applies under the sand as above it. Card name: "The worm is faster now".
- **Ideas for the next steps** (not decided; the author picks one per level, in that level's Q&A, alongside its new feature):
  1. **Sharper turning**: the worm turns faster, so a late sidestep throws it off less often.
  2. **More dives**: shorter time above the sand between dives (from level 4 it also dives while it hunts), so it comes up somewhere unexpected more often.
  3. **A faster storm**: less time to pick a route, and spice pushes it back a little less.
  4. **Sharper hearing** (taken for level 6, section 2.9): it hears you at a lower noise, so the silent walking range narrows.
  5. **Longer hunts**: after you go quiet it keeps searching around where it heard you for a while before giving up.
  6. **Scarcer spice**: fewer pieces on the sand at a time, or spread further apart, so each one is a longer walk.

### 2.9 Water and sharper hearing (level 6 on)
Decisions 1.4.
- **The flask:** one per level from level 6, placed at the start of the level on sand, far enough from rock that picking it up never leaves you on rock, away from you, the storm and the worm; the storm takes it if it reaches it first. Drawn as a small blue bottle with a pale glint, bright on the sand by day and at night. Walk over it to pick it up (the spice pickup range); you carry one at most, shown under the level at the top right with "Tap to pour". An unused flask or puddle is gone when the level ends.
- **Pouring:** a quick tap without dragging (shorter than `pourTap`, 0.3 s, and within the joystick's dead zone, so it never moves you), or Space on a keyboard, pours it where you stand: a puddle of radius `puddleR` (24). Not on rock (the worm cannot come there anyway); the tap then does nothing and you keep the flask. An untouched puddle dries up after `puddleLast` (12 s), fading over its last 3 s, or when the storm reaches it.
- **The trap:** when the worm, above the sand, gets its head within `puddleR` + half its radius of the middle, it is stuck for `wormStuck` (3 s): it stays above the sand, does not move, hear, dive or take you, and thrashes (its head shakes, unless reduced motion is on) inside splashing rings of water, with a wavering growl, a long splash and a stutter of vibration; the line under the noise meter says "The worm is stuck in the water". The puddle is used up. Then it roams on, having lost you, and hears you again as usual. Under the sand it passes under a puddle without harm; if it comes up in one, it is caught.
- Poured at your feet as the worm comes for you, the puddle catches it before it reaches you: a last-moment save, once per level.
- **Sharper hearing:** from level 6 the worm hears you at `hearSharper` (0.8, first guess) times the hearing level, for every difficulty; the mark on the noise meter moves with it.
- State exposes `flask`, `carried`, `puddle`, `sharper`, `hearAt` and the worm's `stuck`.

### 2.10 Two worms (level 7 on; task 7 part 1)
Decisions 1.5 (1 and 4).
- **The second worm** surfaces `worm2At` (15 s, first guess) into the level, at a point on the left, right or bottom edge as far as it can from you and from the first worm (it tries for 0.6 of the shorter side, never less than `wormStartAway`), with the burst of sand of a worm breaking the surface. It is gone when the level ends; the next level brings it again after `worm2At`.
- **It behaves like the first:** it roams, hunts when it hears you (the same hearing level, sharper from level 6), dives as from level 4, steers round rocks, can be caught by the puddle (the first worm to reach it uses it up) and takes you if it touches you above the sand. Each worm hears and moves on its own.
- **A little slower:** its roam and hunt speeds and its speed-up are `worm2Slow` (0.9, first guess) times the first worm's, after the faster-worm step.
- **Told apart by ear:** it has its own rumble and growl, panned toward it, pitched and filtered `worm2Deep` (0.72) lower and pulsing slower. It is drawn like the first worm.
- **The line under the noise meter** keeps its texts: stuck or searching if either worm is, "The worm is under the sand" only while both are.
- No extra harder step at level 7 (decision 1.5.4).
- Card name before level 7 (draft, for the author's approval): **"Two worms now"**. Part 2 may change it to name the device too.
- State exposes `two` and `worms` (each with `x`, `y`, `start`, `second`, `state`, `under`, `stuck`); `worm` stays the first worm.

### 2.6 Screens and text
- **HUD:** "Level 2 · 5/12" drawn in the canvas at the top right (the noise meter is at the top left).
- **Game over:** add a line "Reached level 3". This needs a small engine addition: an optional detail line, for example `onGameOver(score, reason, {detail})`, shown under the score. Update `../engine/README.md`. The tips stay keyed by reason.
- **How to play** (`game.json` `help`): one more line: "Collect the spice target to clear a level; each level brings something new."

## 3. Text needing the author's approval
Drafts in our own words, from the approved plot moments (`README.md` section 2); no names. **The author approves or rewrites these before they go in.**
| After level | Moment | Vision line (draft) |
|---|---|---|
| 1 | 2 | "The spice is thick here. For a moment you see the desert ahead as if you had already crossed it." |
| 2 | 1 | "Dawn. Somewhere behind the storm, the ones who betrayed you are still searching." |
| 3 | 5 | "In a vision you glimpse riders on the backs of the great worms." |
| 4 and on | 4 | "The desert people walk without rhythm. The sand carries no sound of them." (and further lines from moments 2 to 5, picked in turn) |
- Next-feature names on the card: "Night falls" (before level 2), "Rocks ahead" (before level 3), "Night and rocks" (before level 4). **Since task 4 (approved by the author, 2026-11-30):** "Night falls" (before level 2), "The worm dives" (before level 3), "Night, and the worm dives while it hunts" (before level 4). New How to play line (approved): "The worm cannot go onto rock: on rock you are safe from it."


## 4. Tasks
One PR each, each from a new branch started from the latest `main`, each followed by a phone playtest from the author. Update `README.md` in the same PR (design sheet section 4, text section 3, tuning section 6, playtest log section 7, tests section 8) and run `python3 tools/bump.py`.

### Task 1: levels framework
- Levels, targets and the per-level difficulty (2.1, 2.2); the vision card (2.3) with the approved lines (section 3); the HUD (2.6); the game-over detail line with its engine addition (2.6); the new help line. Levels 2 and 3 have no new feature yet (the card still says what is coming once those tasks land).
- Add the author's playtest note on the new Easy, "It's much better now" (2026-11-29), to the playtest log row "Easy 1".
- `state()` exposes `level`, `levelSpice`, `target` and whether the card is showing.
- Tests (no tuning values; see section 5): reaching a level's target shows the card and starts the next level with the storm back at its start; a tap on the card goes on; the game-over screen names the level reached.

### Task 2: night
- Night in level 2 and from level 4 on (2.4). State exposes `night`.
- Test: level 2 runs at night, level 3 does not. The look and readability are for the playtest.

### Task 3: rocks
- Content check first (2.5). Then rocks in level 3 and from level 4 on; worm steering around rock; rock never blocks spawning (2.5).
- Tests: in level 3 the worm never enters a rock (check its position against the rocks in `state()` over a fast run); spice and the worm's start are never on rock.

### Task 4: diving, and rocks from level 1
- Decisions 1.1, design 2.7. Rocks in every level; the worm dives in level 3 while it roams and from level 4 also while it hunts; it cannot take you while under; the ripple, the quieter rumble, the warning ring and its sounds.
- State exposes the worm's `dive` phase, `under` and the `rise` point while the ring shows.
- Tests (no tuning values; through the test hook a worm that dives soon and often): rocks from level 1 and no diving there; in level 3 a roaming worm dives and comes up behind the ring, away from you and never on rock; in level 3 a hunting worm does not dive; from level 4 a hunting worm dives and passes under you without taking you.

### Done
Tasks 1 to 6: levels framework (#30), night (#31), rocks (#33), diving and rocks from level 1 (#34; the look under the sand changed in #35), a faster worm in level 5 (#37), water and sharper hearing in level 6 (#38). Task 7 part 1: the second worm.

### Task 5: level 5, a faster worm
- Decisions 1.3, design 2.8. From level 5 the hunting worm is faster (`wormFaster`, a factor, so every difficulty takes the same step); the card before level 5 says "The worm is faster now".
- State exposes `faster`, and the card's next-feature name as `cardNext`.
- Test (no tuning values; one spice per level, a still worm): starting at level 4 the worm is the usual one; the card names "The worm is faster now"; level 5 has the faster worm.
- Tasks 6 to 8 each also pick one harder step from the ideas in 2.8 in their Q&A.

### Task 6: level 6, water and sharper hearing
- Decisions 1.4, design 2.9: the flask, pouring a puddle, the worm stuck at it, sharper hearing; card name "A flask of water; the worm listens closer".
- Texts for the author's approval: the How to play line "From level 6, pick up the flask of water and tap (Space on a keyboard) to pour it: a worm that reaches the puddle is stuck there for a moment."; the HUD "Tap to pour"; the line under the noise meter "The worm is stuck in the water".
- Tests (no tuning values): level 5 has no water and the usual hearing, the card names the water, level 6 has a flask (not on rock) and the sharper hearing; picking up the flask, a tap pours a puddle where you stand, and a hunting worm that reaches it is stuck above the sand without taking you (worm that always hears you, never dives, storm still).

### Task 7: level 7, two worms and the noise device (agreed, section 1.5; part 1 built, part 2 to build)
- **Part 1, the second worm (built 2026-11-30):** design 2.10. Tests (no tuning values): starting at level 6 there is one worm and the card names the second; level 7 starts with one worm, and a second comes, away from you and from the first (through the test hook it comes after 3 s); in level 7 both worms hunt you by your noise and neither goes onto rock while you stand on one.
- **Part 2, the noise device:** decisions 1.5 (2 and 3), two buttons on screen for water and the device; to build.
- A second worm (idea 3) and the noise device (idea 12, decided 2026-11-30: fits the book; one per level, found among the rocks, never carried over; planted with a quick tap, Space on a keyboard; beats for 8 s).
- Open for its Q&A: where and when the second worm surfaces; whether both hunt you at once or one roams; how their sounds stay apart; whether the device draws both worms; what happens if its 8 s run out before a worm reaches it (first guess: back to hunting by your noise). Large enough to split into two PRs (second worm first, then the device), decided in the Q&A.

### Task 8: level 8 and on, storm waves (planned)
- Idea 3: the storm comes in waves instead of a steady crawl. Open for its Q&A: the rhythm of the waves, how a wave is telegraphed (sound, the storm front), and how spice pushing the storm back works with waves.

### Later (not in this plan)
In this order unless the author picks otherwise (`README.md` 10.3): rich patches (idea 2, needs the author's book-fit decision), polish (idea 5: near-miss feedback, a stats line on the game-over screen; the surfacing warning is done with the ring), visions at milestones showing where the worm heads next (idea 1; the vision card covers the rest), riding the worm (idea 4, the largest build). Each from `README.md` 10.1, with its own Q&A when its turn comes.

## 5. Rules that apply to every task
- **Tests cover wiring and logic that could break silently, never tuning values** (targets, speeds, durations). The author checks feel on the phone (`../README.md` 9.1).
- To reach a level in a test without playing 8 spice by hand: add a test-only option to the engine's test hook (for example `window.__gameTest.settings`, passed to the game), or a bot step that collects spice at 3× speed. Decide in task 1 and record it in `../engine/README.md`. Decided: the test hook's `window.__gameTest.game` reaches the game as `test`; Spice Run reads `test.tuning` (overrides for `tuning.js`); the level tests use one spice per level and a still worm, so they check the wiring, not the tuning.
- New text only from approved plot moments, in our own words, approved by the author before it ships (`../README.md` 5.3).
- Every change from a playtest goes in the playtest log with its PR number.
- Each PR from a new branch; never force-push; if a push is rejected, stop and ask.
