# Spice Run levels: spec

The run is a series of levels. Each level ends when you collect its spice target, a vision card makes the break, and each new level brings something new. This file is the design for every level, in more detail than the design sheet in `README.md` section 4. Code comments cite its section numbers, so they stay fixed.

- Game overview, texts, tuning, playtest log and tests: [`README.md`](README.md).
- The ideas these levels came from, and those still open: [`IDEAS.md`](IDEAS.md).
- How each level was built (the tasks and their PRs): [`HISTORY.md`](HISTORY.md), "Levels: the tasks as built".
- General rules for all games: [`../README.md`](../README.md) (content rules in section 5, settings in 4.8, tests in 9.1, PRs in 9.4).
- Engine contract: [`../engine/README.md`](../engine/README.md).

**Where things stand:** levels 1 to 10 are built. Nothing beyond level 10 is agreed yet (section 4). Open questions are in section 5.

## 1. The levels
| Level | Spice target | New in this level | Running total |
|---|---|---|---|
| 1 | 8 | Rocks (2.4) | 8 |
| 2 | 12 | Night (2.3) | 20 |
| 3 | 16 | The worm dives while it roams (2.5) | 36 |
| 4 | 20 | Night, and the worm dives also while it hunts (2.5) | 56 |
| 5 | 20 | The hunting worm is faster (2.6) | 76 |
| 6 | 20 | A flask of water, and the worm hears you sooner (2.7) | 96 |
| 7 | 20 | A second worm (2.8) and the noise device (2.9) | 116 |
| 8 | 20 | Storm waves and rich spice patches (2.10) | 136 |
| 9 | 20 | Visions every fifth spice (2.12), and the worm hunts longer (2.6) | 156 |
| 10 and on | 20 each | Riding the worm (2.13) | |

Rocks lie on the sand in every level. Night and diving while it hunts stay on from level 4, the faster worm from level 5, water and sharper hearing from level 6, the second worm and the device from level 7, storm waves and rich patches from level 8, visions and longer hunts from level 9, riding from level 10.

Ground rules:
- **A level ends when you collect its spice target.** Spice stays the score: the total spice of the run, shown in the top bar.
- **Between levels the storm resets**, and the vision card makes the break.
- **The best score is per run** (total spice) and per difficulty. There is no best per level.
- The targets are tuning (`sim/tuning.js`). Aim: an average run on Normal reaches level 3 to 4 within 2 to 5 minutes.

## 2. Design
### 2.1 Difficulty over a run
Each level starts a step harder and rises a little within the level:

`diff = min(maxDiff, 1 + levelStep * (level - 1) + levelRamp * min(1, tInLevel / levelRampSeconds))`

Tuning: `levelStep` 0.15, `levelRamp` 0.2, `levelRampSeconds` 60; `maxDiff` is the cap (1.8 on Normal, reached in level 5). Easy and Hard (`D` in `sim/tuning.js`) set their own values, so Easy keeps its approved feel in levels 1 and 2.

From level 5 difficulty keeps rising in a different way each level (2.6). Easy, Normal and Hard take the same step: each step is a factor on that difficulty's own value.

### 2.2 The vision card (between levels)
Modelled on Icebreaker's grid card (`../neuromancer/README.md` section 3).
- HTML over the canvas, shown when the target is reached. The run's clock stops: the worm, the storm and the player do not move.
- It shows "Level N cleared", the spice count, one vision line (section 3), the name of what comes next, a thin bar for how long it stays, and "Tap to continue".
- It stays 8 s, plus 3 s if it names something new; a tap (or a key) goes on after 0.6 s.
- Then the next level starts: the storm back at its start, the worm resurfacing at an edge away from you (the `wormStart()` rule), new spice, noise at zero; the player stays where they are.
- Pause, going to the background and Back to book work during the card as at any other time.

### 2.3 Night (level 2, and from level 4 on)
- The sand palette darkens (not the whole screen), so the player, the spice and the noise meter stay easy to read.
- The worm's body is a moonlit blue-grey close to the sand's and the sand round it is fainter, but its rings and its sound still give it away: danger never depends on sight alone (`README.md` section 4, Art).
- Night falls with a short fade at the start of the level, through a dusk of orange and violet (`README.md` 10.7), never mid-level. With reduced motion there is no fade.

### 2.4 Rocks (every level)
Rocks are a refuge that makes the game easier, not harder. The author decided they fit the book.
- One to three patches, placed at the start of the level: never in the storm, where the worm surfaces, under the player or covering a spice.
- The worm cannot go onto rock. It steers around it, and while hunting it circles close by. On rock you are safe from the worm, nothing more: no spice grows on rock and the storm still comes, so you cannot wait there.
- Drawn as sandstone ledges standing a little out of the sand, crisp but with no drawn edge, in grey stone with its own texture, a lit top, a shaded side wall and a soft shadow, with a pale moonlit rim at night, clearly unlike sand also at night (`README.md` 10.7).

### 2.5 Diving (level 3 while it roams; from level 4 also while it hunts)
- Every 7 to 12 s above the sand the worm dives. It sinks out of sight over half a second and is harmless from the moment it starts to sink. A roaming worm picks somewhere new to head for as it goes under, so it can change direction while hidden.
- **Level 3:** it does not dive while it hunts; it dives a little after it gives up. If it hears you while under, it hunts underground and comes up once it is near where it heard you.
- **Level 4 on:** it dives also while it hunts, and keeps hunting underground.
- **Under the sand** it moves, hears and steers round rocks, but cannot take you. It stays under 3 to 5 s.
- **Seen and heard while under:** nothing of the worm shows except a hump of sand moving above its head every 1.6 s for 0.5 s, its lit and shaded sides fading into the sand (`README.md` 10.6; a short pale arc until 2026-12-23). The hunting mark keeps its ring and cross but not the dotted line from the worm's head. The rumble plays at 55% and the growl at 30%, still panned toward it. The line under the noise meter says "The worm is under the sand" (unless it hears you or is searching).
- **Coming up:** never within 70 units of you (it stays under a little longer instead) and never on rock. First a ring of soft puffs of sand closes in on the place for 1.2 s while it holds still, round a rising, trembling mound of sand, with a growl, and a short vibration if it is within 200 units of you. If you step into the ring, it stays under a moment longer. Then it breaks the surface with a burst of sand and is dangerous again.

### 2.6 Harder levels (level 5 on)
Each step stacks on the per-level difficulty (2.1) and stays on in every later level. One step is picked per level, in that level's Q&A.
- **Level 5: a faster worm.** While it hunts, its speed (including the part that grows with your noise) and its speed-up after hearing you are `wormFaster` (1.15) times what they were, above and under the sand. Roaming speed is unchanged, so the quiet stretches stay calm.
- **Level 6: sharper hearing** (2.7).
- **Level 7: no extra step**; the second worm is hard enough.
- **Level 8: no extra step** (author, 2026-12-01); storm waves are enough, and the rich patches give something back.
- **Level 9: longer hunts** (author, 2026-12-03; `IDEAS.md` idea 18). Today a hunting worm that reaches the place it last heard you and hears nothing goes back to roaming at once. From level 9 it keeps searching there for `searchLonger` (4 s, first guess) more: it circles close round that place, still counts as hunting (the hunting mark and "Worm searching where it heard you" stay), and hears you as usual; if it hears you again it hunts you as before. On rock it searches from as close as the rock lets it get. Both worms, above and under the sand.
- **Level 10: no extra step** (author, 2026-12-03); riding is new enough to learn.
- **Ideas for later steps** (not decided) are in `IDEAS.md`, group C.

### 2.7 Water and sharper hearing (level 6 on)
Water is a tool against the worm; the author decided it fits the book.
- **The flask:** one per level, placed at the start of the level on sand, far enough from rock that picking it up never leaves you on rock, away from you, the storm and the worm; the storm takes it if it reaches it first. Drawn as a dusty blue glass flask lying on its side, with a faint pale glow and a glint now and then (`README.md` 10.14). Walk over it to pick it up (the spice pickup range); you carry one at most, shown as its button in a bottom corner (2.11). An unused flask or puddle is gone when the level ends.
- **Pouring:** its button (Pour, 2.11), or Space on a keyboard, pours a puddle of radius `puddleR` (24) where you stand. Not on rock: the button then does nothing and you keep the flask. An untouched puddle dries up after `puddleLast` (12 s), its water shrinking inside a damp patch that keeps the trap's size (`README.md` 10.14), or when the storm reaches it.
- **The trap:** when a worm above the sand gets its head within `puddleR` + half its radius of the middle, it is stuck for `wormStuck` (3 s). It stays above the sand and does not move, hear, dive or take you; it thrashes (its head shakes, unless reduced motion is on) inside splashing rings, with a wavering growl, a long splash and a stutter of vibration. The line under the noise meter says "The worm is stuck in the water". The puddle is used up, though its damp patch still shows until the worm breaks free; the worm then roams on, having lost you. Under the sand it passes under a puddle without harm; if it comes up in one, it is caught.
- Poured at your feet as the worm comes for you, the puddle catches it before it reaches you: a last-moment save, once per level. From level 10 it is also a moment to climb on and ride it (2.13).
- **Sharper hearing:** the worm hears you at `hearSharper` (0.8) times the hearing level, on every difficulty; the mark on the noise meter moves with it.

### 2.8 Two worms (level 7 on)
- **The second worm** surfaces `worm2At` (15 s) into the level, at a point on the left, right or bottom edge as far as it can from you and from the first worm (it tries for 0.6 of the shorter side, never less than `wormStartAway`), with a burst of sand. It is gone when the level ends; the next level brings it again after `worm2At`.
- **It behaves like the first:** it roams, hunts by your noise (sharper hearing included), dives, steers round rocks, can be caught by the puddle (the first worm to reach it uses it up) and takes you if it touches you above the sand. Each worm hears and moves on its own.
- **A little slower:** its roam and hunt speeds and its speed-up are `worm2Slow` (0.9) times the first worm's, after the faster-worm step.
- **Told apart by ear:** its own rumble and growl, panned toward it, pitched and filtered `worm2Deep` (0.72) lower and pulsing slower. It is drawn like the first worm.
- **The line under the noise meter:** stuck or searching if either worm is; "The worm is under the sand" only while both are.

### 2.9 The noise device (level 7 on)
The device fits the book (author's decision): the opposite of walking without rhythm, since rhythm is what calls the worm. Generic wording, no book term.
- **Finding it:** one per level, lying on one of the rocks (on sand if a level has none, a fallback that does not happen today); walk over it to pick it up (the spice pickup range). You carry one at most; the storm takes it if it reaches it first. An unused device does not carry over.
- **Planting it:** its own button (Plant, 2.11) or E on a keyboard plants it where you stand. Not on rock, like the water: the button then does nothing and you keep it. It beats for `deviceBeat` (8 s), a thump every `deviceEvery` (0.5 s).
- **While it beats** both worms go for it and do not hear you; your noise does not speed them up either, so you can run freely. Touching a worm above the sand still ends the run, and a worm stuck in the puddle stays stuck until its time is up. They keep diving as usual. A surfaced worm whose head comes within `wormR` + `deviceR` swallows it.
- **Afterwards:** when it is swallowed, runs out or the storm takes it, both worms roam on (having lost the beat) until they hear you again, so a loud player is hunted again at once.
- **Readable:** the device drawn as a rusty iron stake with a dull steel cap, a soft ring spreading round it on its rock; once planted, it hammers and sinks deeper with every thump, each sending out a ring of rippling sand, and a soft arc around it shrinks with the time left (`README.md` 10.14). A carried device shows as its button. The hunting mark (if shown) sits on the device. The line under the noise meter says "The worms go for the device". Its own knock through the sand, panned toward it and louder the closer you are; a clink when picked up, a thud when planted, a deep growl over a crunch of metal when swallowed, two last fainter knocks when it runs out.
- **Decided, not built yet: the worms circle it before one eats it** (author, 2026-12-26, after playing). The bullets above describe the game as it is until then.
  - **Why:** "current behavior doesn't work as expected and doesnt leave much time for me to run farther away which was the idea". Today the first worm to touch the device swallows it: in about 200 simulated plantings (level 7, still player) that took a median of 1.7 s, 2.1 s at most in nine out of ten, and never the full 8 s.
  - **Circling:** every worm goes for the device, circles it 2 or 3 times (picked at random for each worm), then eats it. The first worm to complete its laps eats it, and the other leaves too, even in the middle of a lap.
  - **No time limit:** the device does not run out; it beats until a worm eats it ("it should not stop. A worm eats it either way. Its purpose was to attract the worm").
  - **Diving:** a worm that arrives under the sand comes up first, and no worm dives while it circles, so you always see them.
  - **While it beats:** the worms do not hear you, however loud you are. Touching a worm still ends the run.
  - **Afterwards:** as today, both roam on, and hunt you again only if they hear you.
  - **Unchanged, not discussed:** the storm still takes the device when it reaches it, a worm stuck in the puddle stays stuck until its time is up, and an unused or beating device does not carry over to the next level.
  - **What follows from no time limit** (worked out from the decision, not asked one by one): `deviceBeat` goes, and with it all that showed or marked the end of its time (`README.md` 10.14): the shrinking arc, the weaker last thumps, the dent, the two fainter knocks and their double pulse. The stake can no longer sink by the time left; first guess: it sinks over its first thumps, then stays at that depth and keeps hammering.
  - **For the build:** with no time limit, every planting must end with the device eaten or taken by the storm, so laps must also complete for a device planted against an edge, in a corner or right beside a rock, where a full circle has no room. Check that in the simulation over many seeds and places. A worm close by when you plant still does its laps. Visions play copies of the worms forward, so the laps must be part of the worm's own state. The size and speed of the circle are tuning, first guesses (at today's level 7 speed a lap takes about 2 s by estimate).
  - **Texts and tests it touches:** the How to play line ("for a few seconds both worms go for its beat") and the comments and sections that say the device runs out (`README.md` 3, 4, 6, 8, 9 and 10.14); `device.test.js`, `items.look.test.js`; GM-64, GM-65 and GM-158, which use a device that beats long or briefly.

### 2.10 Storm waves and rich spice patches (level 8 on)
Decided by the author in the task 8 Q&A (2026-12-01). Rich patches fit the book (author's decision: spice blows are not on the plot page, like rocks, water and the device). Values marked as first guesses are tuning for the phone playtest.

**Storm waves: surge, then lull.**
- The storm no longer crawls at a steady pace. It moves in a cycle of `stormCycle` (20 s): a lull at `stormLull` (0.5) times its usual speed, then a surge of `stormSurgeLast` (4 s) at `stormSurge` (3) times. Over a cycle it keeps about the same average pace as before (16 s × 0.5 + 4 s × 3 = 20 s × 1), so the level gets harder through the rhythm, not through a faster storm. Both factors stack on the per-level difficulty (2.1), on every difficulty. First guesses.
- The first surge of a level comes a full lull after the level starts, so a level never opens with one. The vision card stops the cycle with the run's clock; the next level starts it again from a lull.
- **Warning:** `stormWarn` (2 s) before each surge the wind rises (its own gust, louder the closer you are to the front), and the storm's front churns higher and darkens. A short vibration if you are within 200 units of the front. With reduced motion the front darkens without the churn. No text line: sound and the front are the warning, so danger never depends on one sense alone.
- **During the surge** the wind roars, the band's dust moves faster, grains streak across the field and the sand turns a dusty red (`README.md` 10.7); the front stays darker until the surge ends.
- **Spice push unchanged:** every spice pushes the storm back `stormPush` (28), in a lull or a surge, never above its start. Things the storm reaches are lost as today (spice, the flask, a puddle, the device, a patch).

**Rich spice patches.**
- **One patch per level** from level 8, appearing at a random time `patchAt` (10 to 40 s) into the level, if the level is still going. First guess.
- **Where:** 3 to 5 pieces (`patchMin`/`patchMax`) close together (within `patchSpread`, 36 units), at least half the shorter side of the screen from you, preferring a spot ahead of the first worm (where it is heading), so taking it is a risk. Never in the storm (nor within 120 units of its front, so a patch does not appear only to be swallowed at once), on rock, or within reach of a worm's head.
- **Each piece is one spice**, counts toward the level target and pushes the storm back like any other; picking up the last piece needed ends the level as usual. The usual 4 spice keep coming alongside; patch pieces are not replaced when taken.
- **It fades:** pieces not taken within `patchLast` (15 s) fade over the last 3 s and are gone; the storm takes any it reaches. A patch does not carry over to the next level.
- **Readable:** pieces drawn like spice but larger and brighter, with a soft glow; the patch bursts out of the sand in a soft fan of dust and leaves a faint stain (no burst with reduced motion; `README.md` 10.9). A rising shimmer sound panned toward it when it appears, and a richer chime for each piece picked up. Clear at night as by day.

### 2.11 Screens and controls
- **HUD:** the level's number in a gold ring and "5/12" beside it in the canvas at the top right (the noise meter is at the top left; `README.md` 10.13).
- **Game over:** "Reached level N" under the score, through the engine's optional detail line (`onGameOver(score, reason, {detail})`, see `../engine/README.md`). The tips stay keyed by reason.
- **Item buttons:** round buttons in a bottom corner (the left by default, the right with the Buttons setting, `README.md` section 11), since the flask and the device can be carried at once: Pour (the flask) and Plant (the device), `btnR` 19 px (28 until the HUD's new look, `README.md` 10.13), the flask nearest the corner whenever you carry it. From level 10 Ride shows beside them while a worm can be mounted; during a ride only Dismount shows, in the corner (2.13). Each shows only while you carry its item, dimmed while you stand on rock. A touch on a button never starts the joystick, so a second thumb can press it while the first drags. Keyboard: Space pours, E plants (next to WASD), R rides or dismounts.
- **What the tests read** (`__gameState()`): `README.md` section 8.

### 2.12 Visions (level 9 on)
Decided by the author in the task 9 Q&A (2026-12-03); idea 1 in `IDEAS.md`. Values marked as first guesses are tuning for the phone playtest.
- **When:** every fifth spice picked up in a level (the 5th, 10th and 15th of 20; patch pieces count) brings a vision, from level 9. The spice that clears the level brings the vision card instead. A vision that comes while one is still showing starts it again.
- **What it shows:** for each worm on the map, above or under the sand, a dotted line along the route it will take over the next `visionAhead` (3 s, first guess). The game plays each worm forward from where it is as if it heard nothing new, so the line bends round rocks, follows a dive and heads for the device if one is beating; it is drawn once when the vision starts and fades out as the vision ends. Each worm's line in its own shade, so the two are told apart. No story text.
- **Slow motion:** time eases down to `visionSlow` (0.5, first guess) of normal speed, holds, then eases back, over `visionLast` (3 s, first guess) in all. Everything slows the same: you, the worms, the storm and its cycle, spice, timers. The run's time on the game-over line counts play time as it passes on screen.
- **Look and sound:** a soft amber haze at the edges of the screen while it lasts, pulsing gently (still under reduced motion). A low shimmering drone that bends with the slow motion while the other sounds dip. No vibration, no text.
- **Readable:** the paths and the haze are clear at night as by day.

### 2.13 Riding the worm (level 10 on)
Decided by the author in the task 10 Q&A (2026-12-03); idea 4 in `IDEAS.md`, from plot moment 5 (the desert people ride the great worms). Values marked as first guesses are tuning for the phone playtest; points marked *(to confirm)* were filled in by Claude after the Q&A and are open to the author.
- **When you can climb on** (two ways, author's choice "both ways"):
  1. **A worm stuck in a water puddle** (2.7): while it is held there and you are within `mountRange` of its head, you can climb on. The puddle is used up. *(Part 1, built.)*
  2. **A surfaced worm close by while you are silent:** either worm, above the sand and not diving, its head within `mountRange` of you, while you are silent: walking inside the silent ring or standing still, once the noise of any running has died away to nothing (the noise meter empty). *(Part 2, built.)*
- **Control:** a round **Ride** button joins Pour and Plant in their bottom corner (2.11) while a worm can be mounted, R on a keyboard; the worm's head glows while the chance lasts. No tap on the worm itself and no mounting by walking into it, so the drag-anywhere joystick is never confused with a mount.
- **The ride:** `rideLast` (10 s, author) at most. The joystick steers the worm, faster than you walk (`rideSpeed`, first guess), and the ridden worm cannot go onto rock (it slides along the edge) *(to confirm)*. Its wide head sweeps up any spice it passes over, at the normal value; that spice counts toward the target, so a ride can clear the level, and the vision card then ends the ride. Visions (2.12) still come and slow the ride too *(to confirm)*.
- **What can still hurt you:** the storm: riding into it ends the run ("Lost in the storm"). The other worm cannot take you while you ride (author); it cannot hear you on a worm's back, so it roams, and the two worms pass through each other. No near misses count during a ride *(to confirm)*. The ridden worm ignores a beating device *(to confirm)*.
- **How it ends:** after `rideLast`, with a warning over its last `rideWarn` (2 s, first guess) *(look and sound to confirm)*, the worm dives and drops you on the sand; a **Dismount** button (in Ride's place; R again on a keyboard) jumps off earlier, for example next to a rock or before the storm. Either way you land where you are, on foot, with noise at zero, and the worm dives and resurfaces away from you, roaming, having lost you *(to confirm)*.
- **No extra harder step** in level 10 (2.6).

## 3. Texts
Every word the levels added (vision lines, what the card names as coming next, How to play lines, buttons, the lines under the noise meter) is in `README.md` section 3, with which are still drafts. New text is in our own words, from the approved plot moments (`README.md` section 2), no names, and the author approves it before it ships.

## 4. Next levels
Nothing is agreed beyond level 10. A new level starts with the author's Q&A (`/grill-me`), its decisions written here, then its build in its own PR, followed by a phone playtest. The build updates `README.md` in the same PR (design sheet section 4, texts section 3, tuning section 6, playtest log section 7, tests section 8) and runs `python3 tools/bump.py`. Candidates are in `IDEAS.md` (group C for a harder step). How levels 1 to 10 were built, task by task: `HISTORY.md`, "Levels: the tasks as built".

## 5. Open questions for the author
- From the task 10 Q&A (2.13): the card name before level 10 ("Climb onto the worm and ride") and the How to play line for level 10 (drafts, section 3), the button labels "Ride" and "Dismount", and the points marked *(to confirm)* in 2.13.
- Texts from the task 9 Q&A for approval (drafts, section 3): the card name before level 9 ("The spice opens your eyes; the worm searches longer") and the How to play line for level 9.
- The game-over line from the polish Q&A (`README.md` 10.4, `HISTORY.md` 10.4): "Reached level 5 · 3:12 · 4 near misses".
- Texts from the task 8 Q&A for approval (drafts, section 3): the How to play line for level 8. (The card name before level 8 was approved 2026-12-24, `README.md` 10.9.)
- The card name before level 7: "Two worms now, and a device among the rocks" is in the game as a draft.
- Texts from task 7 part 2 for approval: the How to play line for the device, the water line now saying "tap its button", the button labels "Pour" and "Plant", and "The worms go for the device" under the noise meter.
- The How to play line and the stuck line from task 6 (section 3) shipped without an explicit approval.

## 6. Rules for every task
- **Tests cover wiring and logic that could break silently, never tuning values** (targets, speeds, durations). The author checks feel on the phone (`../README.md` 9.1).
- **Reaching a level in a test:** the engine's test hook `window.__gameTest.game` reaches the game as `test`; Spice Run reads `test.level` (the level to start at) and `test.tuning` (overrides for the rule values in `sim/tuning.js`; a key not there throws). Level tests use one spice per level and a still worm, so they check the wiring, not the tuning. See `../engine/README.md`.
- New text only from approved plot moments, in our own words, approved by the author before it ships (`../README.md` 5.3).
- Every change from a playtest goes in the playtest log with its PR number.
- Each PR from a new branch; never force-push; if a push is rejected, stop and ask.
