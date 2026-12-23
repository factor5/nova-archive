# Spice Run: ideas

Every idea for Spice Run, built or not, in one place: the improvement ideas collected after the game passed the success test (until 2026-12-23 in `README.md` section 10), the ideas for later harder steps (until then in `levels-spec.md` 2.6), the ideas put off in Q&As and wayfinder tickets (until then in `POSTPONED.md`) and the open candidates the docs named. Ideas sit in parent groups (gameplay, controls, technical), then in lettered groups. The numbers stay fixed, so the author can pick ideas by number and older docs that say "idea 4" still point at the right one; a new idea takes the next free number.

## How this list works
- **DONE:** built. `README.md` says how it works now (section 4, and `levels-spec.md` section 2 for each level) and `HISTORY.md` how it was decided and built.
- **POSTPONED:** the author put it off rather than dropped it. It waits in the **Postponed** table below with where it came from, why it waits and its **return trigger**: *Next playtest* (looked at after any playtest) or *When <decision> is made*. When a trigger comes, the agent lists the ideas waiting on it and the author decides for each: keep waiting, drop it, or start on it now. Nothing leaves the table without the author's answer, and nothing on it is built without one (`../README.md`, "Postponed ideas"). Any option turned down "for later" in a Q&A or a wayfinder ticket is added here in the same commit.
- **NOT RECOMMENDED:** the agent advises against it; kept so it is not proposed again.
- **Unmarked:** not picked yet.
- **Dropped:** moves to the **Dropped** table with the date and the author's reason; never deleted.
- Every idea the author picks goes through a spec Q&A first, then its own build PR with a phone playtest and a row in the playtest log (`../README.md`, "No code before decisions").
- The main spec limits still apply: runs of 2 to 5 minutes, sound effects only, new text drawn from a plot moment and approved by the author (`README.md` section 2).
- Size is the agent's rough guess for ideas not built yet: **S** small, **M** medium, **L** large.

## Status

| Group | Status |
|---|---|
| **Gameplay** | |
| A (1, 10, 23), levels and the run | 1 and 10 built; 23 not taken up |
| B (3, 4, 6, 7, 8, 11, 12), new things in the levels | All built (levels 1 to 10) |
| C (13 to 19), harder steps for later levels | 13, 14 and 18 built (levels 5, 6 and 9); 15 to 17 and 19 not picked yet |
| D (2, 20), spice and score | 2 built (rich patches, level 8); 20 an open candidate |
| E (5), polish | Built; peak noise dropped |
| **Controls** | |
| F (9), noise | Not recommended |
| **Technical** | |
| G (21, 22), after the Phaser port | 21 postponed; 22 not picked yet |

Next is not decided; each new level or feature starts with the author's Q&A. Open candidates: ripening spice (20) and a harder step for a level after 10 (group C). The postponed idea's trigger, the next playtest, is still to come.

## Gameplay

### A. Levels and the run
Levels (10) are the frame for the others: stages within one run rather than separate games from a menu, so a run still lasts 2 to 5 minutes and the score stays "spice collected". The vision card (1) makes the break between levels and carries the story. The level plan and its design are in [`levels-spec.md`](levels-spec.md).

10. **DONE** **Levels.** Each level ends after a set amount of spice, then the next starts harder or with something new: goals within a run, a sense of progress, and a place for new features. From the author.
1. **DONE** **Spice visions.** At spice milestones a short vision: a dotted line shows where the worm will head next for a few seconds, with one line of story text. A reward for scoring that gives the run stages. From Claude (plot moment 2). Built in two parts: the vision card between levels gives the story line; the worm-path vision is level 9 (author, 2026-12-03: every fifth spice, with slow motion, no story text; `levels-spec.md` 2.12).
23. **M** **Start from a level you have reached**, as a menu. Not taken up; starting at a chosen level exists only as a playtest setting (`README.md` section 11).

### B. New things in the levels
3. **DONE** **Something new for long runs.** A second worm, or a storm that comes in waves instead of a steady crawl. From Claude. Both built: the second worm (level 7), storm waves (level 8).
4. **DONE** **Ride the worm.** When the worm surfaces next to you while you are silent, a quick tap mounts it. You steer it for a few seconds, sweeping up spice, then it dives and you are on foot again. The big twist: the hunter turns into a reward. A worm stuck in a water puddle could be the moment to climb on. From Claude (plot moment 5). Built for level 10 (author, 2026-12-03: mount a worm stuck in the water, or a surfaced worm close by while silent, with a Ride button; 10 s ride with Dismount; steer and sweep spice; the storm still kills; `levels-spec.md` 2.13).
6. **DONE** **Water.** A flask on the sand, poured as a puddle that traps the worm for a moment. A defensive tool, limited to one per level so it does not remove the danger. From the author. Built (level 6).
7. **DONE** **The worm dives.** From time to time it goes under the sand, can change direction while hidden, then surfaces somewhere new, with a warning and only its sound and a small wave to give it away. From the author. Built (levels 3 and 4).
8. **DONE** **Night.** At night the worm is harder to see; you play by sound and by the noise meter. Its rings and sound stay clear, so danger never depends on sight alone. From the author. Built (level 2, and from level 4).
11. **DONE** **Rocks.** One to three patches of rock; the worm cannot go onto rock, so standing on it is safe. A refuge, not a fortress: no spice on rock, and the storm still comes. From the author. Built (every level).
12. **DONE** **A noise device.** Found among the rocks, one per level. Planted on the sand, it beats out a rhythm for 8 s that draws the worms more strongly than your steps, so you can run freely; a worm that reaches it swallows it. The opposite of walking without rhythm (plot moment 4). From the author. Built (level 7).

### C. Harder steps for later levels
From level 5 difficulty rises in a different way each level, one step picked in that level's Q&A, the same step on Easy, Normal and Hard (author, 2026-12-01: "keep rising and decide for each next level"; `levels-spec.md` 2.6). Levels 7, 8 and 10 took no extra step.

13. **DONE** **A faster worm.** While it hunts, the worm is faster and speeds up faster. Built (level 5).
14. **DONE** **Sharper hearing.** The worm hears you at a lower noise. Built (level 6).
15. **S** **Sharper turning:** the worm turns faster, so a late sidestep throws it off less often.
16. **S** **More dives:** shorter time above the sand between dives, so it comes up somewhere unexpected more often.
17. **S** **A faster storm:** less time to pick a route, and spice pushes it back a little less.
18. **DONE** **Longer hunts.** A worm that loses you keeps searching where it last heard you before it roams. Built (level 9).
19. **S** **Scarcer spice:** fewer pieces on the sand at a time, or spread further apart.

### D. Spice and score
2. **DONE** **Spice that pays for risk.** Spice grows in value the longer it lies on the sand, or rare rich patches (3 to 5 together) appear far away or near the worm's path. Makes greed vs noise a decision on every pickup. From Claude. Rich patches built (level 8; author, 2026-12-01: fits the book, though spice blows are not on the plot page); the other half is idea 20.
20. **M** **Ripening spice:** spice grows in value the longer it lies on the sand (the half of idea 2 not taken up yet). An open candidate.

### E. Polish
5. **DONE** **Polish.** A warning before the worm surfaces; near-miss feedback (sound and vibration when it barely misses); a stats line on the game-over screen (time survived, peak noise, near misses). From Claude. Built: the surfacing warning (the ring), near misses and the stats line (`README.md` 10.4). Peak noise dropped (see Dropped).

## Controls

### F. Noise
9. **NOT RECOMMENDED** **Rhythm-based noise.** Noise depends on keeping an irregular step, as in the book, not just on speed. From Claude. It makes the touch control harder to judge, and that control took two playtest rounds to get right.

## Technical

### G. After the Phaser port
21. **POSTPONED** **S** **Rocks scaled when the phone turns.** Today a turn scales every position across and down but keeps each rock's size, and places nothing again, so spice or the player can land on a rock until the next step pushes them off (see Postponed).
22. **M** **Vision routes that stay right.** A vision's route goes wrong when you make new noise, the device stops beating, you mount or dismount (both draw from the worms' random stream), or the second worm surfaces (it has no route). The port kept these limits and named fixing them as a new idea (`HISTORY.md` 12.3).

## Postponed

| Idea | From | Why it waits | Return trigger |
|---|---|---|---|
| 21. Rocks scaled when the phone turns | [Spice Run's simulation actions, state and events](https://github.com/factor5/nova-archive/issues/210), 2026-12-22 | The Phaser port keeps the game exactly as it is; fixing this is a change of behaviour | Next playtest |

## Dropped

| Idea | From | Dropped | Reason |
|---|---|---|---|
| 24. One joystick shared by Spice Run and Long Tour, moved into the engine | [Spice Run on Phaser](https://github.com/factor5/nova-archive/issues/207) | 2026-12-22 | "This would tie games and i wont be able to tweak a single game without affecting the others." |
| 25. Peak noise on the game-over stats line (part of idea 5) | Polish Q&A (`HISTORY.md` 10.4) | 2026-12-02 | Every run reaches full noise, so it would nearly always read 100% |
