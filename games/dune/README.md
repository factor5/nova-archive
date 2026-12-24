# Spice Run (*Dune*)

The pilot book game. This folder is its self-contained package. General rules and the process are in [`../README.md`](../README.md); the engine contract is in [`../engine/README.md`](../engine/README.md).

This README says what the game is **now**. Code comments cite its section numbers, so they stay fixed.

| Doc | What |
|---|---|
| `README.md` | The game as it is: plot moments, text, design, frame, tuning, playtest log, tests, sound, settings, architecture |
| [`levels-spec.md`](levels-spec.md) | The levels: what each one brings, their design in detail, and the open questions |
| [`HISTORY.md`](HISTORY.md) | The decision record: the level tasks as built, the polish Q&A, the move to Phaser |
| [`IDEAS.md`](IDEAS.md) | Every idea, numbered, in groups: which are done, open, postponed (with return triggers), not recommended or dropped |
| [`GLOSSARY.md`](GLOSSARY.md) | The player-facing words |

## 1. Overview
| | |
|---|---|
| Book | *Dune*, Frank Herbert (`dune--frank-herbert`; Hugo 1966, Nebula 1965) |
| Game | Spice Run, top-down survival, a score run in levels |
| Slug | `dune` |
| Status | released (passed the success test) |
| Identity and text | `game.json` |
| Rules | `sim/` (the pure simulation; section 12) |
| Drawing | `scenes/` (world, HUD, the HTML vision card, every word in `scenes/text.js`), `storm.js` (the storm's look) |
| Glue | `game.js` (ticks, actions, events to the scenes and sounds) |
| Input | `input.js` (the joystick, held keys and the button hit test) |
| Tuning | `sim/tuning.js` (rule values, with `D` for difficulty); `tuning.js` (look, input and sound: `C`, `JOY` for joystick sizes, `S` for sound levels) |
| Settings | Difficulty, joystick size, silent ring, buttons, hunting mark, start at level (section 11); `startrow.js` (the Start at level stepper) |
| Sound and vibration | `sounds.js` (section 9) |
| Frame | `frame.css` |
| Tests | `tests/dune.feature`, `tests/steps.js` (Playwright Test, project `game-dune`); `tests/sim/*.test.js` (Node) (section 8) |
| Architecture | Phaser 4 in three layers, moved from KAPLAY on 2026-12-23 (section 12; the port's record in `HISTORY.md`) |

## 2. Plot moments (approved by the author)
Drafted from the Wikipedia plot section of *Dune* (novel) in our own words; no names, generic terms for places and peoples ("the desert planet", "the desert people").

**Source quality:** the plot section is complete (about 8,500 characters) but focused on politics. Sandworms guarding spice, the escape into a sandstorm and spice visions are covered. "Walking without rhythm" is supported only indirectly (a song reference in the article's Cultural influence section); the author confirmed it fits the book. Thumpers, stillsuits and spice blows are not on the page. Rocks, water and the noise device are the author's own additions, each confirmed as fitting the book.

| # | Moment | Use in the game |
|---|---|---|
| 1 | After a betrayal, the heir of a noble house and his mother flee into the open desert; a sandstorm hides them from their pursuers. | Intro line: why the storm is behind you; a vision line |
| 2 | In the deep desert spice is concentrated enough to bring visions; it is the most valuable substance there is. | What you collect; the vision card between levels |
| 3 | Giant sandworms make harvesting spice deadly. | The worm; game-over "Taken by the worm" |
| 4 | Desert people walk without rhythm so the worm does not sense them. | The noise rule; the worm tip; a vision line |
| 5 | The desert people take the fugitives in; in the end they ride giant sandworms into battle. | A vision line; riding the worm from level 10 (`levels-spec.md` 2.13) |

## 3. Text in the game
In `game.json` (`intro`, `help`, `tips`; the score is labelled "Spice" via `scoreLabel`) and, for every word in the game itself (the vision card, the HUD, the buttons, the game-over line), `scenes/text.js`. All approved by the author unless marked as a draft.

- **Intro** (start screen, from moments 1 and 3): "Betrayed and hunted, you have fled into the deep desert. The storm that hid you is still at your back, and something vast moves under the sand."
- **How to play** (start screen):
  - "Drag anywhere to move (arrow keys or WASD on a keyboard, hold Shift to run)."
  - "The further you drag, the faster you go, and the more noise you make. Noise draws the worm."
  - "The storm moves in from the top. Collect spice to push it back."
  - "The worm cannot go onto rock: on rock you are safe from it."
  - "From level 6, pick up the flask of water and tap its button (Space on a keyboard) to pour it: a worm that reaches the puddle is stuck there for a moment." (draft: "tap" became "tap its button")
  - "From level 7, pick up the device among the rocks and tap its button (E on a keyboard) to plant it: for a few seconds both worms go for its beat instead of your noise." (draft)
  - "From level 8 the storm comes in waves: listen for the wind rising before it surges. Rich patches of spice appear now and then, far away; take them before they fade." (draft)
  - "From level 9, every fifth spice in a level brings a vision: time slows, and you see where each worm is heading." (draft)
  - "From level 10 you can ride a worm: tap Ride (R on a keyboard) next to a worm stuck in the water, or next to a surfaced worm while you are silent. Steer it to sweep up spice, but keep out of the storm." (draft)
  - "Collect the spice target to clear a level; each level brings something new."
- **Vision card** (between levels, HTML over the canvas): "LEVEL N CLEARED", "Spice: n" (the run's total), one vision line, the name of what comes next, and "Tap to continue".
  - Vision lines, one after each level, then round again from level 5:
    1. (moment 2) "The spice is thick here. For a moment you see the desert ahead as if you had already crossed it."
    2. (moment 1) "Dawn. Somewhere behind the storm, the ones who betrayed you are still searching."
    3. (moment 5) "In a vision you glimpse riders on the backs of the great worms."
    4. (moment 4) "The desert people walk without rhythm. The sand carries no sound of them."
  - What comes next: "Night falls" (before level 2), "The worm dives" (3), "Night, and the worm dives while it hunts" (4), "The worm is faster now" (5), "A flask of water; the worm listens closer" (6), "Two worms now, and a device among the rocks" (7, draft). The card before level 8: "The storm comes in waves; rich spice glints far off" (draft); before level 9: "The spice opens your eyes; the worm searches longer" (draft); before level 10: "Climb onto the worm and ride" (draft).
- **HUD** (top right of the play area): "Level 2 · 5/12" (the level, its spice so far and its target).
- **Buttons** (bottom left, or bottom right with the Buttons setting, while you carry the item): "Pour" under the flask, "Plant" under the device; from level 10 "Ride" while a worm can be mounted and "Dismount" while you ride (drafts).
- **Under the noise meter:** "noise"; "NOISE: LOUD, the worm hears you" while it hears you; "Worm searching where it heard you" while it still hunts after you went quiet; "The worm is under the sand" while it is under and neither hears you nor searches; "The worm is stuck in the water" (awaiting explicit approval); "The worms go for the device" while the device beats (draft); "Riding the worm" while you ride and "The worm is about to dive" over its last 2 s (drafts).
- **Game over:** under the score, the level reached, the time played and the near misses: "Reached level 5 · 3:12 · 4 near misses" ("1 near miss" for one; section 10.4; the wording awaits the author's approval).
- **Tips** (game-over screen, one per way of losing, since each needs different advice):
  - *Taken by the worm* (moment 4): "Tip: the desert people walk without rhythm. Slow, soft steps do not carry through the sand, so stay inside the inner ring when the worm is near."
  - *Lost in the storm*: "Tip: every spice you gather pushes the storm back. Creeping keeps you safe from the worm, but not from the storm."

## 4. Design sheet
- **Goal:** collect as much spice as possible before being caught, clearing level after level.
- **Core tension (greed vs noise):** moving fast makes noise, and noise draws the sandworm. Moving slowly is quiet, but the storm closes in, so you cannot just creep.
- **World:** the shorter side of the play area is always 360 units, so the game feels the same on any screen. Turning the phone scales every position with the screen.
- **Controls (touch):** a floating joystick. Put a thumb down anywhere and drag; how far you drag sets speed, and speed is noise. Full speed at 110 px of drag (about 18 mm on the reference phone), nothing within 8 px, and a curved response (speed = drag^1.6), so the silent walking range is about 60 px (about 10 mm). An inner ring on the joystick marks the silent range. Once the thumb passes the edge, the base follows it, so changing direction is immediate. What you carry has its own button in a bottom corner, the left one by default (Buttons setting, section 11), so the joystick thumb does not land on it; a second thumb can press it while the first drags: Pour for the water (level 6 on), Plant for the device (level 7 on). A button shows only while you carry its item, and is dimmed on rock, where it does nothing.
- **Controls (keyboard):** arrow keys or WASD walk silently; hold Shift to run; Space pours water; E plants the device.
- **Noise:** rises quickly with speed and fades slowly; silent below 35% of full speed. Above the hearing level the meter turns dark and reads "NOISE: LOUD, the worm hears you".
- **Worm:** surfaces at a random point on the left, right or bottom edge (never the top, where the storm is), at least 140 units from you where possible, heading inward. Roams at 35 units/s. When it hears you it heads for the place it last heard you, hunting at 58, up to 105 at full noise (you run at 140). It speeds up gradually (40 units/s per second) and turns at a limited rate, so a sidestep can save you. When it reaches the last place it heard you and hears nothing, it goes back to roaming. While it hunts, its rings pulse faster and thicker, and that place can be marked on the sand (a ring with a cross, and a dotted line from the worm's head to it; the Hunting mark setting, section 11): while you are loud the mark sits on you; once you go quiet it stays behind, so you can see whether you have slipped away.
- **Storm:** a band that moves in from the top and speeds up with difficulty. Each spice pushes it back 28 units. From level 8 it comes in waves (`levels-spec.md` 2.10): a cycle of 20 s, a lull at half speed, then a 4 s surge at 3×, about the same pace on average. 2 s before each surge the wind rises and the front churns higher and darkens (a short pulse within 200 units of it; with reduced motion it darkens without the churn); during the surge the wind roars and the stripes race. Spice pushes it back as usual. Each level starts its cycle with a lull.
- **Spice:** 4 on the sand at a time, a new one shortly after each pickup, never right next to you, never inside the storm or on rock.
- **Rich spice patches** (level 8 on, `levels-spec.md` 2.10): once a level, at a random time 10 to 40 s in, 3 to 5 pieces appear close together (within 36 units), at least half the shorter side of the screen from you, never within 120 units of the storm's front, on rock or within 60 units of a worm's head; of the places that fit, the one nearest where the first worm is heading, so taking it is a risk. Each piece is one spice: it counts toward the target and pushes the storm back, and is not replaced; the usual 4 spice keep coming. Pieces not taken within 15 s fade over the last 3 s and are gone; the storm takes any it reaches; a patch does not carry over. Drawn like spice but larger, hotter orange with a pale gold glow and a pale rim, with a sparkle as it appears (none with reduced motion).
- **Levels** ([`levels-spec.md`](levels-spec.md)): a level ends when you collect its spice target: 8, 12, 16, then 20 for each level after. A vision card makes the break (the run's clock is stopped: nothing moves); it stays 8 s (+3 s when it names something new), and a tap or key goes on after 0.6 s. The next level starts with the storm back at its start, the worm resurfacing at an edge away from you, new spice and no noise; you stay where you are. Pause, the background and Back to book work during the card as at any other time. What each level adds:

  | Level | New |
  |---|---|
  | 1 | Rocks (every level) |
  | 2 | Night |
  | 3 | The worm dives while it roams |
  | 4 on | Night, and the worm dives also while it hunts |
  | 5 on | A faster hunting worm |
  | 6 on | A flask of water, and sharper hearing |
  | 7 on | A second worm, and the noise device |
  | 8 on | Storm waves (a lull, then a surge), and a rich spice patch once a level (`levels-spec.md` 2.10) |
  | 9 on | Visions every fifth spice (`levels-spec.md` 2.12), and longer hunts (2.6) |
  | 10 on | Riding the worm (`levels-spec.md` 2.13) |

- **Night** (level 2, and from level 4 on): the sand darkens to a deep blue-grey over 1.5 s at the start of the level (at once with reduced motion), never mid-level. The spice and the noise meter keep their colours, and the player's cloak turns a cooler, moonlit blue-grey with a pale moonlight edge (10.5); the dune lines, the HUD text and the joystick turn pale, and the noise meter's background brightens. The worm's body and the sand round it are drawn 55% fainter, but its rings turn pale and stay as clear as by day, and its sound is unchanged, so danger never depends on sight alone.
- **Rocks** (every level, as a refuge): one to three patches of rock (radius 22 to 38) placed at the start of the level, never in the storm, under you, where the worm surfaces or under spice, with room for the worm to pass between them and the edges. The worm cannot go onto rock: it steers round any rock in its way (it sees one 70 units ahead) and slides along the edge if its turn is too wide. Standing on rock is safe from the worm: while it hunts you there it circles close by, and if you go quiet it gives up once it is as close as the rock lets it get. The storm still comes, so you cannot wait there. Drawn as grey stone with a dark edge, a lighter facet and cracks; at night darker stone with a pale edge.
- **Diving** (level 3 while it roams; from level 4 also while it hunts): every 7 to 12 s above the sand the worm dives. It sinks out of sight over 0.5 s, harmless from the moment it starts to sink, and stays under 3 to 5 s. A roaming worm heads somewhere new as it goes under. In level 3 it waits to dive until it stops hunting; if it hears you while under, it comes up once it is within 90 units of where it heard you. Under the sand it moves, hears and steers round rocks, but cannot take you. Nothing of it shows except a hump of sand moving above its head every 1.6 s for 0.5 s (10.6), and the hunting mark loses its dotted line; you hear its rumble at 55% and its growl at 30%. It never comes up within 70 units of you or on rock: first a ring of soft puffs of sand closes in on the place for 1.2 s while it holds still, round a swelling mound (10.6), and if you step into the ring it stays under 0.8 s longer.
- **Water** (level 6 on): one flask per level lies on the sand, away from rock, you, the storm and the worm. Walk over it to pick it up (you carry one at most); its button (Pour) or Space pours a puddle where you stand (not on rock). A surfaced worm that reaches the puddle is stuck there for 3 s, thrashing and harmless, then roams on, having lost you; the puddle is used up. An untouched puddle dries up after 12 s. A flask or puddle does not carry over to the next level.
- **Two worms** (level 7 on): 15 s into the level a second worm surfaces at an edge as far as it can from you and from the first worm. It roams, hunts, dives, steers round rocks and falls into the puddle like the first, each hearing you on its own, but moves at 0.9× the first worm's speeds and speed-up, and its rumble and growl are deeper (0.72× the pitch), so the two are told apart by ear. It goes when the level ends. The line under the noise meter says stuck or searching if either worm is, and "under the sand" only while both are.
- **The noise device** (level 7 on): one per level lies on a rock (an iron stake with a pale steel cap, a steel ring pulsing out from it). Walk over it to pick it up; its button (Plant) or E plants it where you stand (not on rock). It beats for 8 s, a thump every 0.5 s with a ring going out on each and an arc around it that shrinks with the time left. While it beats, both worms go for it and do not hear you (your noise does not speed them up either), so you can run; touching a worm still ends the run, and a worm stuck in the puddle stays stuck. A surfaced worm that reaches it swallows it. When it is swallowed, runs out or the storm takes it, the worms roam until they hear you again. The hunting mark (if shown) sits on the device. An unused device does not carry over.
- **Visions** (level 9 on, `levels-spec.md` 2.12): the 5th, 10th and 15th spice of a level (patch pieces count) each bring a vision for 3 s. Time eases down to half speed, holds, and eases back; everything slows, you too. A dotted line shows the route each worm will take over the next 3 s if it hears nothing new, worked out by playing the worms forward (round rocks, through a dive, to a beating device): gold for the first worm, rose for the second, smaller and fainter where it runs under the sand. A soft amber haze lies at the screen's edges (pulsing gently, still with reduced motion). The worms' own random draws come from a stream of their own, so the route shown is the one they take. The spice that clears a level brings the card instead; a vision during a vision starts it again.
- **Longer hunts** (level 9 on, `levels-spec.md` 2.6): a hunting worm that reaches the place it last heard you, hearing nothing, keeps searching there 4 s more before it roams: it circles close round the place (round the rock, if the place is on one), still hunting, so the hunting mark and "Worm searching where it heard you" stay. If it hears you meanwhile it hunts you as usual. Both worms, above and under the sand.
- **Riding the worm** (level 10 on, `levels-spec.md` 2.13): a worm whose head is within 45 units of you, either stuck in the water or simply above the sand while you are silent (your noise has died away to nothing; either worm, not while it sinks, is under or rises), glows pale gold, and a **Ride** button (R on a keyboard) shows next to the others, on the side away from the screen edge. It mounts the worm: you sit on its head and the joystick steers it, at up to 190 units/s, turning toward the joystick (it never stops: let go and it keeps on at 0.4× that). It cannot go onto rock (it slides along the edge), and its head sweeps up spice within 22 units, each piece counting toward the target as usual; clearing the level ends the ride. You are silent while riding: the other worm cannot hear you and roams (one hunting you when you climb on loses you), and it cannot take you. The storm still kills. The ridden worm has a gold rim, which flickers over the last 2 s with a warning growl; after 10 s, or on **Dismount** (R), it dives and drops you where you are, on foot and silent, and heads away from you, roaming. While you ride only Dismount shows; Pour and Plant come back after. Visions still come and slow the ride.
- **Lose:** the worm reaches you ("Taken by the worm"), or the storm covers you ("Lost in the storm").
- **Score:** spice collected over the whole run (all levels). Best score kept locally, per run and per difficulty; no best per level.
- **Difficulty** (worm speed and turning, storm speed): each level starts a step harder (+0.15) and rises a little within the level (+0.2 over its first 60 s), up to 1.8×. Level 1 runs 1 to 1.2×, level 2 1.15 to 1.35×, level 3 1.3 to 1.5×. From level 5 difficulty keeps rising in a new way each level ([`levels-spec.md`](levels-spec.md) 2.6), the same step on Easy, Normal and Hard: from level 5 the hunting worm is 1.15× faster and speeds up 1.15× faster (roaming is unchanged); from level 6 it hears you at 0.8× the hearing level (the mark on the noise meter moves with it).
- **Feedback:** level and spice target at the top right; noise meter with a hearing-level mark and a line on what the worm is doing; soft, faint rings around the worm's head (one slow ring while roaming, three faster, a little stronger, while hunting); the hunting mark (if shown); the worm's ridged body behind its head, its mouth wider and glowing while it hunts (10.6); a striped storm band with a ragged front.
- **Art:** shapes on a sand palette. Danger is shown by shape and motion, not only colour (rings, stripes, the LOUD label). No screen shake with reduced motion.

## 5. Decorative frame
`frame.css`, loaded only when the game opens. CSS and inline SVG only.
- Palette: dark rust, spice orange, gold and sand.
- Top bar: a banner with a gold rule and a dune-wave edge; the title in serif capitals between spice diamonds.
- Play area: a diamond-chain border (gold diamonds with spice centres on dark rust), a gold inner rule, and an eight-point star in each corner.
- Panels: parchment with a gold and rust double rule, three spice diamonds above the title, rust buttons.

## 6. Tuning
Rule values and the difficulty table `D` are in `sim/tuning.js`; look, input and sound values (`nightFade`, `nightFaint`, `waveEvery`, `waveShow`, `flaskR`, `patchFade`, `nearSpray`, `visionDot`, `shakeTime`, `shakePx`, the storm's `galeSettle`, `stripeSpeed` and `surgeStripes`, `btnR`, `btnGap`, the player's look (`figSize`, `turn`, `strideWalk`, `strideRun`, `printFade`, `puffLife`, `puffSpeed`), the worm's look (`wormSegs`, `wormGap`, `wormTail`, `trailStep`, `furrowLife`, `craterLife`, `craterOpen`, `emerge`, `pourFor`, `sweepSpeed`, `holeClose`, `mouthShut`), the joystick, `S`) are in `tuning.js` (world units and seconds; joystick and buttons in CSS pixels). Values from the levels on are first guesses, to be confirmed in playtests.

| Area | Values |
|---|---|
| Player | `maxSpeed` 140, `quietBelow` 0.35 |
| Noise | `noiseUp` 2.5, `noiseDown` 0.6, `hearAt` 0.3 |
| Worm | `wormRoam` 35, `wormHunt` 58, `wormHuntLoud` 47, `wormAccel` 40, `wormBrake` 80, `wormTurn` 2.2, `wormStartAway` 140 |
| Storm | `stormSpeed` 9, `stormPush` 28 |
| Spice | `spiceCount` 4, `pickup` 15, `respawn` 0.6 |
| Difficulty | `maxDiff` 1.8 |
| Levels | `targets` 8, 12, 16, 20 (the last repeats), `levelStep` 0.15, `levelRamp` 0.2, `levelRampSeconds` 60. Aim: an average Normal run reaches level 3 to 4 in 2 to 5 minutes |
| Vision card | `cardSeconds` 8, `cardPerNews` 3, `cardSkipAfter` 0.6 |
| Night | `nightFade` 1.5 (seconds for night to fall), `nightFaint` 0.55 (how much fainter the worm's body and the sand round it are) |
| Rocks | `rockMin` 22, `rockMax` 38 (radius of each patch), `rockLook` 70 (how far ahead the worm sees a rock) |
| Diving | `diveEvery` 7 to 12 s, `diveFor` 3 to 5 s, `diveSink` 0.5, `surfaceWarn` 1.2, `surfaceAway` 70, `surfaceNear` 90, `waveEvery` 1.6, `waveShow` 0.5; sound `underGain` 0.55, `underGrowl` 0.3, `diveGain` 0.12, `riseGain` 0.2, `riseVibrate` 200 |
| Harder levels | `wormFaster` 1.15 (level 5 on: hunt speed, its loud part and its speed-up) |
| Water | `hearSharper` 0.8 (level 6 on), `flaskR` 7, `puddleR` 24, `puddleLast` 12, `wormStuck` 3; sound `waterGain` 0.14 |
| Two worms | `worm2At` 15 (seconds into the level), `worm2Slow` 0.9 (its speeds and speed-up as a share of the first's); sound `worm2Deep` 0.72 |
| Noise device | `deviceR` 7 (drawn size; a worm swallows it within `wormR` + `deviceR`), `deviceBeat` 8 (seconds it beats), `deviceEvery` 0.5 (seconds between thumps); sound `beatGain` 0.2, `deviceGain` 0.14 |
| Storm waves | `stormCycle` 20, `stormSurgeLast` 4, `stormSurge` 3, `stormLull` 0.5, `stormWarn` 2 (level 8 on; factors on `stormSpeed`, so every difficulty takes the same step); sound `gustGain` 0.22, `surgeGain` 0.26, `galeWind` 0.18, `surgeVibrate` 200 |
| Rich patches | `patchAt` 10 to 40 s, `patchMin` 3, `patchMax` 5, `patchSpread` 36, `patchLast` 15, `patchFade` 3, `patchFront` 120, `patchWorm` 60, `richR` 8 (level 8 on); sound `patchGain` 0.1, `richGain` 0.13 |
| Near misses | `nearMiss` 1.5 (times the catch distance `wormR` + `playerR`), `nearPast` 3 (units it moves away from its closest point before it counts), `nearRearm` 2 (times the range it goes back before another can count), `nearSpray` 0.5 s; sound `nearGain` 0.24 |
| Visions | `visionEvery` 5, `visionAhead` 3, `visionLast` 3 (real time), `visionSlow` 0.5, `visionEase` 0.6, `visionDot` 9 (level 9 on); sound `visionGain` 0.12, `visionPitch` 196, `visionDip` 0.55, `visionChime` 0.08 |
| Longer hunts | `searchLonger` 4, `searchR` 36 (level 9 on) |
| Riding | `mountRange` 45 (stuck or silent), `rideLast` 10 (author), `rideWarn` 2, `rideSpeed` 190, `rideIdle` 0.4, `rideAccel` 160, `rideTurn` 3.2, `rideSweep` 22 (level 10 on); sound `rideGain` 0.24 |
| Buttons | `btnR` 28, `btnGap` 14 (CSS pixels) |
| The player's look | `figSize` 1 (about 24 units long, 12 wide), `turn` 0.1 s, `strideWalk` 5.5, `strideRun` 12, `printFade` 2 s (author), `puffLife` 0.45 to 0.65 s, `puffSpeed` 18 back and 14 to the sides; first guesses from the prototype (10.5) |
| The worm's look | `wormSegs` 16, `wormGap` 5.5, `wormTail` 0.4 (of the head's thickness), `trailStep` 3, `furrowLife` 3 s, `craterLife` 1.6 s, `craterOpen` 0.2 s, `emerge` 0.35 s, `pourFor` 0.9 s, `sweepSpeed` 2.6 (times its speed, at least 40), `holeClose` 0.4 s, `mouthShut` 0.35 s; first guesses from the prototype (10.6) |
| Joystick | `joyR` 110 (Settings: Small 85, Normal 110, Large 140), `joyDead` 8, `joyCurve` 1.6 |
| Difficulty (`D`) | Normal is the values above. **Easy:** `quietBelow` 0.45, `hearAt` 0.4, `wormRoam` 28, `wormHunt` 42, `wormHuntLoud` 30, `wormAccel` 25, `wormTurn` 1.8, `stormSpeed` 6, `stormPush` 32, `maxDiff` 1.4, `levelStep` 0.2 (level 1 runs 1 to 1.2×, level 2 1.2 to 1.4×). **Hard** (first guess): `wormHunt` 66, `wormHuntLoud` 56, `wormAccel` 50, `stormSpeed` 11, `maxDiff` 2.1, `levelStep` 0.2, `levelRamp` 0.25 |

## 7. Playtest log
| Round | Feedback | Change | PR |
|---|---|---|---|
| 1 | "The touch control is too unresponsive; it's almost impossible to move slow." | Joystick radius 60 → 110 px, dead zone, curved response (silent range about 3.5 → 10 mm); base follows the thumb; inner ring | #12 |
| 2 | "The worm starts moving too fast when it detects me." | Hunt speed 70–130 → 58–105; gradual speed-up instead of a jump | #13 |
| — | "It feels OK now." Stop rule passed. | Intro line and tips; decorative frame; turning the phone mid-run fixed | #14 |
| — | "I need some sound." | Sound effects and vibration (section 9), mute and vibration switches | #16 |
| — | "The worm always appears from the same place at the bottom." | It surfaces at a random point on the left, right or bottom edge, away from you | #17 |
| Easy 1 | "Even on Easy I barely survive to 10 spice." | Easy only. A rough simulation showed the storm alone is survivable on every difficulty, so the worm is what ends Easy runs. Easy now: silent up to 45% of full speed (was 35%), the worm hears from 0.4 (was 0.3), roams at 28 (35), hunts at 42 to 72 (50 to 88), speeds up and turns more slowly; the storm moves at 6 (7), each spice pushes it back 32 (28), difficulty rises more slowly to 1.4×. Then: "It's much better now." | #29 |
| Levels 1 | (levels spec agreed, task 1) | Levels with spice targets, the vision card, the level in the HUD, "Reached level N" on the game-over screen; difficulty per level instead of over the whole run (before: 1 to 1.8× over 2 minutes) | #30 |
| Levels 2 | "Playing feels OK." "Increase the card time by 4 s." "It's not clear whether the worm will stop chasing me when I stop making noise; sometimes it stops, sometimes not." | The vision card stays 8 s (was 4), +3 s when it names something new. While the worm hunts, the place it last heard you is marked on the sand with a dotted line from its head, its rings pulse faster and thicker, and the line under the noise meter says "Worm searching where it heard you" after you go quiet. Night in level 2 and from level 4 on (task 2) | #31 |
| Levels 3 | "It works nicely." The mark and the dotted line should be a setting: on by default on Easy, off on Normal unless turned on. | New setting Hunting mark: Auto (on for Easy, off for Normal and Hard), On, Off. The faster rings and the line under the noise meter stay on for everyone | #32 |
| Levels 4 | (task 3) | Rocks in level 3 and from level 4 on: the worm cannot go onto them, so standing on rock is safe from it. Card names then "Rocks ahead" and "Night and rocks" | #33 |
| Levels 5 | "The idea for the rocks was not raising the difficulty but the opposite; I prefer to have them from level 1." | Rocks in every level. The worm dives: in level 3 while it roams, from level 4 also while it hunts (task 4) | #34 |
| Levels 6 | "The worm's visibility while it dives should be minimal: just a little wave appearing above the worm on some interval, curving toward its direction; the rest of the time completely invisible, except the sound, which should remain as is." | Under the sand nothing of the worm shows (before: a faint ridge, a bow wave and fainter rings) except a small arc above its head every 1.6 s for 0.5 s; the hunting mark keeps its ring and cross but not the dotted line. Sound unchanged | #35 |
| Levels 7 | "The idea is to increase the difficulty by using different approaches, so write them as ideas in the doc; keep rising and decide for each next level." Same step for Easy, Normal and Hard; card name "The worm is faster now". | From level 5 the hunting worm is 1.15× faster and speeds up 1.15× faster; ideas for later steps written down (now `IDEAS.md` group C) (task 5) | #37 |
| Levels 8 | Water: a flask on the sand, one per level, no carry-over; poured as a puddle trap where the worm stays surfaced and stuck; harder step: sharper hearing; card name "A flask of water; the worm listens closer". | From level 6 a flask of water per level, poured as a puddle that holds a surfaced worm for 3 s; the worm hears you at 0.8× the hearing level (task 6) | #38 |
| Levels 9 | Level 7: both worms hunt by noise; the second surfaces about 15 s in, far from you and the first, a little slower, its rumble deeper; the device draws both; two buttons on screen; no extra harder step; two PRs, the second worm first. | From level 7 a second worm surfaces 15 s into the level, at 0.9× the speed, with a deeper rumble and growl; card name draft "Two worms now" (task 7 part 1) | #39 |
| — | "Before task 7 part 2 I need a way to start the game on a particular level, like a test mode, so I can play and validate easily." A Settings row, shown only with a testing switch, and no best score for such runs. | Playtest tools: a switch on the About page shows a Start at level setting (1 to 7); a run started above level 1 saves no best score and says so (section 11) | #40 |
| Levels 10 | (task 7 part 2) | From level 7 a noise device lies on a rock, one per level: planted on the sand it beats for 8 s and both worms go for it instead of your noise; a worm that reaches it swallows it. Buttons on screen for the water (Pour) and the device (Plant) replace the tap to pour; E plants on a keyboard. Card name before level 7 "Two worms now, and a device among the rocks" (draft) | #42 |
| Levels 11 | (task 8 part 1) | From level 8 the storm comes in waves: a 20 s cycle of a lull at half speed and a 4 s surge at 3×, with rising wind and a churning, darker front 2 s before each surge. Card name before level 8 "The storm comes in waves" and its How to play line (drafts) | #43 |
| Levels 12 | (task 8 part 2) | From level 8 a rich spice patch once a level: 3 to 5 pieces far from you, ahead of the first worm, fading after 15 s; a shimmer as it appears and a richer chime per piece. Card name before level 8 "The storm comes in waves; rich spice glints far off" and the How to play line extended (drafts) | #45 |
| Levels 13 | (task 9 part 1) | From level 9 every fifth spice in a level brings a 3 s vision: time eases to half speed and back, each worm's route over the next 3 s is drawn as a dotted line, an amber haze lies at the edges, and a shimmering drone plays while the worms and the wind dip. Card name before level 9 and a How to play line (drafts). Start at level offers level 9 | #47 |
| Levels 14 | (task 9 part 2) | From level 9 a hunting worm that reaches where it heard you keeps searching there 4 s more, circling close round the place, before it roams | #48 |
| Levels 15 | (task 10 part 1) | From level 10 a worm stuck in the water can be ridden: Ride button (R), 10 s ride steered with the joystick, sweeping up spice, warning over the last 2 s, Dismount; the storm still kills, the other worm roams. Card name before level 10 and a How to play line (drafts). Start at level offers level 10 | #50 |
| Levels 16 | (task 10 part 2) | From level 10 a surfaced worm whose head is close to you can also be ridden once you are silent (your noise has died away); How to play line completed (draft) | #51 |
| — | "It doesn't sit well on landscape mode. Better make it look one and the same like in the portrait mode" (2026-12-20, all games, after the new Settings panel) | Every panel (start, pause, game over, Settings) looks the same on a phone on its side as upright: Settings panes stacked with Done at the bottom, buttons in a column; a panel too tall scrolls; the ornament above a panel now shows on its side too (`../README.md` 4.8) | #177 |
| — | "Their icons appear in the bottom right corner and I can easily click on them accidentally because I usually put the joystick there" (2026-12-23, the water and device buttons) | New setting Buttons: Left (default) or Right, the corner the buttons sit in; the row mirrors on the left | #223 |
| — | (the Buttons setting's build, 2026-12-23) With the extra row the Settings panel no longer fit an upright phone with the playtest tools on (GM-63); the author chose "use the stepper for start at level" | Start at level becomes a one-line stepper instead of ten buttons on four lines; it stops at 1 and 10 rather than wrapping, and its arrows, not each level, are its controls (approved by the author, 2026-12-23: "its ok as is") | #223 |
| Look 1 | (ideas 55 to 60, the player's look, 2026-12-23) | The disc becomes a painted, slim hooded walker with a cast shadow and no outlines, moonlit at night; it turns to face where it moves (the worm's way while riding), leaves footprints that fade over 2 s (scuffed with puffs of sand at a run, none while riding), and its cloak trails and flaps with speed (10.5). Waits for the author's phone playtest | #227 |
| Look 2 | (ideas 63 to 69, 71, 73 and 74, the worm's look, 2026-12-23) | The ridge of circles becomes a ridged body (style B) with a shaded head and a round mouth with rings of teeth, wider and glowing orange while it hunts; a bow wave ahead of a hunting worm and a furrow behind; it bursts out of a crater as it surfaces, sand pouring off its back, and dives head first into a hole that closes over it; under the sand a borderless hump instead of the small wave; coiled with spray in the water; sparks as it swallows the device (10.6). Waits for the author's phone playtest | #229 |
| Look 3 | "make the ridges softer and less visible"; "the animation when it appears is still the old one"; the rings "too striky. Soften them and maybe make them lighter or semi transparent because they are too distracting now", then "make them even more faint" (2026-12-24, on the prototype's round 3 to 5) | The ridges about half as strong and more blurred; coming up, a swelling, trembling mound of sand inside a ring of soft puffs closing in (before: a flat brown disc, a hard ring and dots); the rings round the head and the splash rings soft, light by day and at most 20% (roaming) and 28% (hunting) opaque (before: hard dark lines at up to 80%). Waits for the author's phone playtest | #229 |

## 8. Game-specific tests
In `tests/dune.feature` (the shared shell is covered by `tests/features/13-games.feature` at the repo root). Level tests use the engine's test hook: one spice per level and a still worm unless noted, so they check the wiring, not the tuning. The steps read `window.__gameState()`: the simulation's state under its own names (`end` for a finished run, `mode` for the card, `worms[0]` for the first worm, a worm's own fields for hearing, diving and being stuck), the query results under the queries' names, `buttons` and `view` in CSS pixels, and `options` (the drawing settings). `test.tuning` takes rule values only (a key not in `sim/tuning.js` throws); the vision card's words are read from the HTML card.

**Core**
- GM-09: the keyboard moves the player.
- GM-10: dragging moves the player, and a long drag makes noise.
- GM-11: a full run (fixed seed, 3× speed) collects spice, ends, and keeps the best score.
- GM-16: changing direction after a long drag is immediate (the base follows the thumb): the player comes back left (a wait for that, not a fixed time).
- GM-18: turning the phone mid-run keeps the game going.
- GM-22: a full run plays its key sounds (start, footsteps, spice, the ending, new best) and vibrates (spice, the ending, new best). Only that each moment fires; how it sounds is for the playtest.

**Settings**
- GM-45: choosing Hard is kept, the run plays on Hard, and its best score is kept separately ("Best: Hard n" on the book page); Settings and Done on the game-over screen go back to it, and Play again plays on Hard.
- GM-46: a difficulty chosen while paused starts with the next run.
- GM-47: joystick size and the silent ring reach the game.
- GM-127: the Buttons setting reaches the game: left by default, right once set (where the buttons sit is in `text.test.js`).
- GM-48: the settings panel (Spice Run has the most rows) fits an upright phone without scrolling; on its side it looks the same (panes stacked, Done below) and scrolls to Done.
- GM-52: the Hunting mark setting reaches the game: off on Normal and on on Easy with Auto (the default), and on on Normal when set to On.
- GM-62: with the playtest tools on, Settings offers Start at level (a stepper); a run started at level 4 is in level 4, and its game-over screen says the best score is not saved, and none is kept.
- GM-63: with the playtest tools on, the settings panel (eight rows, Start at level a one-line stepper) still fits an upright phone; on its side it looks the same and scrolls to Done.

**Levels**
- GM-49: reaching a level's spice target shows the vision card with the run's clock stopped; a tap on it starts level 2 with the storm back at its start.
- GM-50: the game-over screen names the level reached, the time played and the near misses, as the game kept them.
- GM-51: level 2 is played at night, level 3 by day. How night looks and reads is for the playtest.
- GM-53: from level 1 rocks lie on the sand, away from the spice and from where the worm surfaced; walking onto a rock while the worm hunts you, it never goes onto a rock, comes round to yours, and you stay alive; the worm never dives in level 1 (the worm always hears you and would dive soon and often where diving is on, and the storm stands still).
- GM-54: in level 3 a roaming worm dives and comes up behind the warning ring, away from you and never on rock.
- GM-55: in level 3 a hunting worm does not dive.
- GM-56: from level 4 a hunting worm dives, passes under you, and does not take you while under (GM-54 to GM-56: the run starts at that level, the worm dives soon and often, the storm stands still).
- GM-57: starting at level 4 the worm is the usual one, the card names "The worm is faster now", and level 5 has the faster worm.
- GM-58: starting at level 5 there is no water and the usual hearing, the card names "A flask of water; the worm listens closer", and level 6 has a flask (not on rock) and the sharper hearing.
- GM-59: in level 6 you pick up the flask, a tap on the play area no longer pours it, its button pours a puddle where you stand, and a hunting worm that reaches it is stuck above the sand without taking you (a slow worm that always hears you and never dives, a puddle that does not dry up while it comes, the storm stands still).
- GM-60: starting at level 6 there is one worm, the card names "Two worms now", level 7 starts with one worm, and a second comes, away from you and from the first (it comes after 3 s and the worms stay still).
- GM-64: in level 7 you pick up the device from a rock, step off and plant it with its button; while it beats both worms go for it and not for you (they always hear you), and a worm swallows it (slow test worms, a device that beats long).
- GM-65: planted with E, the device draws both worms; when it runs out they hunt you by your noise again (still worms, a device that beats briefly).
- GM-66: starting at level 7 the storm is steady, the card names "The storm comes in waves; rich spice glints far off", and level 8 starts with the storm in a lull.
- GM-67: in level 8 a warning comes before every surge and a lull after it, the storm moves faster in each surge than in the lulls, and the gathering and the surge play their sounds (a short cycle, a slow storm, a still worm). Only the order and that a surge is faster, never the tuned lengths or speeds.
- GM-68: in level 8 a spice picked up during a surge still pushes the storm back (a surge that lasts, a slow storm, a still worm).
- GM-69: level 7 has no rich patch; in level 8 one appears with 3 to 5 pieces, none on rock or in the storm, and plays its shimmer (the patch comes at once).
- GM-70: in level 8 every piece of a rich patch picked up counts toward the level target and the score, plays the rich chime, and the patch is gone once emptied (the patch comes at once and lasts, no other spice, the storm stands still, a worm that never hears you).
- GM-71: in level 8 a rich patch left alone is gone once it fades, and no other comes in that level (the patch comes at once and lasts a short time; the look's fade is not set). Only that it goes, never the tuned times.
- GM-74: starting at level 8 no vision comes (a vision at every spice through the test hook), the card names "The spice opens your eyes; the worm searches longer", and in level 9 a spice brings a vision with its sound (still worms, the storm stands still).
- GM-75: in level 9 game time runs slower in the middle of a vision than after it (a long, deep vision through the test hook; only slower, never the tuned depth or length).
- GM-76: in level 9 a vision shows a route for each of the two worms, starting at its head, and each worm keeps to its route while the vision lasts (you stand still and pick up the one spice at once, both worms are there from the start and roam slowly, never hearing you or diving, so nothing can end the run by chance). The routes are exact when nothing new happens, so the worms keep to them within 0.5 units.
- GM-77: in level 8 a hunting worm that loses you gives up as soon as it reaches where it last heard you.
- GM-78: in level 9 it keeps hunting round that place after it gets there, nearer it than you, then roams (GM-77 and GM-78: you make a noise until it hunts you, then walk quietly away; it never dives, hunts at a steady pace, no second worm, small rocks, a short search, the storm stands still; never the tuned search time or circle).
- GM-79: in level 9 there is no riding, the card names "Climb onto the worm and ride", and level 10 has riding (one spice per level, still worms).
- GM-80: in level 9 a worm stuck in the water offers no Ride button.
- GM-81: in level 10 no Ride button shows just after you pour, while the worm is still far; once it is stuck in the water then Ride mounts it (you sit on its head, only Dismount shows, its sound and buzz), steering it to a spice counts the spice while you still ride, steering it down you face its way and have left no footprints since you climbed on (10.5), and Dismount leaves you on foot, silent, with the worm going under.
- GM-82: in level 10 a ride (mounted with R) ends by itself, with its warning and its dive sounds, leaving you on foot with the worm going under; meanwhile the second worm, which hears you on foot, never hunts you.
- GM-83: in level 10 steering a ridden worm up into the storm ends the run with "Lost in the storm" (the storm starts lower and stands still).
- GM-84: in level 10, having run up close to a surfaced worm that stays put and never hears you, no Ride button shows while your noise dies away; once you are silent it shows, and R mounts the worm (you move slowly through the test hook so key taps stop you at a set distance; never the tuned range).
- GM-79 to GM-83: the worm always hears you, hunts slowly, never dives on its own and stays stuck long; no patch or vision; a long ride turns tighter and slower so short key taps can steer it to a spice; never the tuned ride time, speed or range.
- GM-61: in level 7 both worms hunt you by your noise and neither goes onto rock while you stand on one (the worms always hear you and never dive, the second comes at once, the storm stands still).

**Polish** (section 10.4)
- GM-72: standing still until a hunting worm is close, then running away from it counts one near miss and plays its sound and buzz (a slow worm that always hears you, a wide range so the test sees it inside; never the tuned range).
- GM-73: a hunting worm that comes within range while you stand on rock counts no near miss.

**The player's look** (section 10.5)
- GM-128: walking right with the keys, the figure faces right and leaves footprints; walking up, then standing still, it still faces up. Only that the look follows how you move, never its sizes or timings. Riding: GM-81.

**The worm's look** (section 10.6)
- GM-129: in level 3, with a worm that dives quickly and stays under a while, the body follows the head while it is above the sand; it dives into a hole; once it has slid in no body shows while it is under, and the hump shows only while it is under; it comes up out of a crater. Only what shows and when, never sizes or timings.
- GM-59 also checks that the worm stuck in the water is drawn coiled.

**Manual**
- GM-14: the playtest checklist on the phone.

**Node** (`node --test games/dune/tests/sim/*.test.js`, run by `tools/check.sh` when the game changes): one file per rule area (start, noise, worms, rocks, diving, storm, spice and patches, water, device, two worms, visions, riding, levels and card, near misses, end and world), the invariants over the seeded spice seeker on 20 seeds (`invariants.test.js`), `input.test.js`, the storm look (`storm.look.test.js`: gale 0 when steady and in a lull, rising through the warning, full in a surge) and the words (`text.test.js`: the news for each level, the game-over words for each way of dying, every status line and button label). Logic only, never tuning values.

## 9. Sound and vibration
Sound effects only, no music. Everything is made in code (`sounds.js`, on the engine's audio service); no sound files. Levels and ranges are `S` in `tuning.js`, balanced in playtests. Phone speakers play little below about 150 Hz, so the low sounds carry their weight in the harmonics above that.

| Moment | Sound | Vibration |
|---|---|---|
| Start screen | Quiet desert wind with a slow, deep thrum | |
| Worm roaming | Rumble and growl under the sand; louder, brighter and faster-pulsing as it gets closer (from 260 units away), panned toward it | |
| Worm hears you | A falling growl as it starts to hunt | Double pulse |
| Worm hunting | The same rumble, harder and with a quicker pulse | |
| Second worm (level 7 on) | Its own rumble and growl, the same as the first worm's but deeper (0.72× the pitch and filter) and pulsing slower, panned toward it; a burst of sand as it surfaces | |
| Worm dives | A soft falling hiss of sand; under the sand its rumble drops to 55% and duller, its growl to 30%, still panned toward it | |
| Worm coming up | A rising swell of sand and growl under the warning ring, then a burst of sand as it breaks the surface | Short pulse, if it is within 200 units |
| Footsteps | Sand shuffles, one every 16 units walked; soft at a walk, louder and brighter at a run | |
| Storm | Wind that swells and rises as the edge gets near (from 190 units), grit when it is very close | Light pulses while it is right on you |
| Storm waves (level 8 on) | A surge gathering: the wind rises over 2 s, louder the closer the front, and the steady wind swells. The surge breaking: a roar of wind and sand; the wind stays up while it runs | Double pulse as it gathers, if you are within 200 units of the front |
| Spice | A short bright chime | Tiny tick |
| Riding (level 10 on) | Climbing on: a rising roar and a burst of sand as it heaves free of the water. Its warning over the last 2 s: two falling growls. Getting off: a soft thump under the hiss of it diving | Long double pulse; a double pulse; a short pulse |
| Rich spice patch (level 8 on) | As it appears: a rising shimmer, panned toward it. Each piece picked up: a richer chime, a chord with a bright top | None; a tick |
| Noise device | Picking it up: a metallic clink. Planting: a dull thud. While it beats: a steady knock every 0.5 s, panned toward it, louder the closer you are. A worm swallows it: a deep growl over a crunch of metal. It runs out: two last, fainter knocks | Tiny tick; a tick; none; a double pulse |
| Water | Picking up the flask: a short slosh and a clink. Pouring: a falling splash. The worm stuck in the puddle: a wavering growl and a long splash | Tiny tick; a tick; a stutter of short pulses |
| Vision (level 9 on) | As it begins: a soft, slow swell of falling high tones over a hush of sand. While it lasts: a low shimmering drone that bends down with the slow motion; the worms' rumble and growl and the wind dip | |
| Near miss | A sharp hiss of sand and a growl falling away, panned toward the worm, with a softer rush of sand on the other side | Short buzz |
| Level cleared | The worm and the storm fall quiet under the vision card; a rising chime | Double tick |
| Taken by the worm | Roar and crunch, then silence | Long buzz |
| Lost in the storm | The wind howls up, then fades | Building pattern |

The engine adds the sounds every game shares (button clicks, pause and resume, Start and Play again, the new-best cue during a run and the flourish on the game-over screen) and the settings: a sound button in the top bar (or **M**), and "Vibration: on/off" on the start and pause screens. See `../engine/README.md`.

## 10. Ideas and polish
Every idea, built or not, is in [`IDEAS.md`](IDEAS.md). This section keeps only the polish (idea 5), which code comments cite as 10.4 (how it was decided is in `HISTORY.md` 10.4), the player's look (ideas 55 to 60, 10.5) the worm's look (ideas 63 to 74, 10.6), both built 2026-12-23, the sand, light, rocks and storm (groups M, N and O with 105 to 107, 10.7) and the worm in the sand (146 to 148, 10.8), decided 2026-12-24 and not built yet.

### 10.4 Polish: near misses and the stats line
The surfacing warning is the diving worm's ring (section 4, Diving).
- **A near miss:** a surfaced worm that is hunting (either worm, from level 7) passes with its head just outside catch range (`nearMiss`, 1.5× the catch distance) and you are not caught. It counts once the worm, inside the range, moves `nearPast` away from its closest point, so the sound comes just after the closest moment, and once per pass: a new one needs the worm to move `nearRearm` back out first. It does not count while you stand on rock, nor for a roaming or diving worm, nor for the storm.
- **Feedback:** a sharp hiss of sand with a growl that sweeps past, panned toward the worm; a short vibration; a brief spray of sand at the worm's head (none with reduced motion). No text during play.
- **Stats line on the game-over screen:** the run's time and its near misses join the level line under the score, for example "Reached level 5 · 3:12 · 4 near misses" (section 3). Time is minutes and seconds of play, without the vision cards or pauses.
- **Tests:** GM-72, GM-73 and GM-50 (section 8).

### 10.5 The player's look (ideas 55 to 60)
Decided 2026-12-23 in the author's Q&A, from three rounds of a throwaway prototype (branch `prototype/spice-run-player`, `games/dune/prototype-player.html`, never merged): today's disc beside three shaded styles of a hooded walker, A painted, B sculpted, C soft toy. **The author picked A, slim, without halo:** "i like the painted version, without halo, slim shape". Built 2026-12-23; the author's phone playtest after the merge decides how it feels. Looks only: no rule changes, and the catch distance stays `playerR` 9.
- **The figure (55):** a hooded walker seen from above instead of the disc: narrow shoulders, a small hood a little longer than wide, with a dark face opening at the front so the front reads at a glance, and a long cloak that ends in a point behind, with firm corners rather than round ones ("by tiny i didnt mean smaller. Now the figure is too rounded."). Drawn at full size, about 24 units long and 12 wide, so it is larger than the catch circle.
- **Colour:** a dusty grey-tan cloak, darker and greyer than today's cream ("Make the figure a bit darker, more grayish").
- **Depth, painted (style A):** soft shading along one fixed light from the top left (where the rocks' lighter facet faces), a soft highlight on the hood, a darker hem, the hood's soft shade on the shoulders, folds as soft wide shading, a pale edge on the side towards the light, and a soft shadow cast on the sand to the lower right. **No outlines** or other pen-like lines (the author asked for "a variant without the pen like strokes", then chose it).
- **Night:** the cloak turns cooler and darker, a moonlit blue-grey, with a pale moonlight edge on the lit side ("During the night shouldnt the look change a bit, i mean the color"). Once built, this replaces "the player keeps its colours" in Night (section 4).
- **No halo (60):** the cast shadow alone lifts the figure off the sand, by day and at night.
- **Facing (56):** the figure turns smoothly towards where it moves (about 0.1 s), keeps its facing when you stop, and faces the worm's way while you ride.
- **Footprints (57):** pairs of small dents in the sand, each with a lit lip on the side away from the light. Walking silently: small, close and neat. Running: longer and further apart, with a scuff behind each and a few kicked-up grains. They fade over **2 s** (the author's answer: "let them fade after 2 s"). None while riding. Darker shades on the night sand.
- **Puffs (58):** running, each footstep kicks a small puff of sand back that fades in about half a second; none while walking silently or riding.
- **The cloak (59):** its hem trails further back and flaps faster and wider the faster you go, hangs still when you stand, and flaps in the wind while you ride.
- **Reduced motion:** the cloak hangs still and there are no puffs; the turning and the footprints stay.
- **Not taken:** the flask and device on the figure (61) and a pulse of sound from your steps (62), both dropped (`IDEAS.md`, Dropped).
- **First guesses** (the prototype's numbers, for the author's playtest, never pinned by tests): the turn's 0.1 s, the strides (5.5 units walking, 12 running), the puffs' life (0.45 to 0.65 s), the figure's size and proportions, the colours.
- **Build:** one pull request for ideas 55 to 60. The figure is drawn by the world scene with its colours in `scenes/look.js`; the facing, footprints and puffs are the scenes' own state, worked out from how the player moves, never rules in `sim/`. The gradients and the blurred shadow cost more than today's three circles, so the build checks the frame cost with a one-off probe in headless Chromium with the CPU slowed, against today's disc. Tests check wiring only: the figure faces the way it last moved, footprints appear while you walk and not while you ride; no sizes or timings. The author playtests it on the phone after the merge, and the playtest log gets its row with the build.
- **How it was built:** `scenes/figure.js` works out the look state each frame from the player's moves on the run's clock (`walker()`, `track()`: the facing, the cloak's speed, a footprint every stride, the puffs) and paints the figure with Canvas 2D, as the prototype did (Phaser's `Graphics` has no gradients or blurred shadows), into a canvas texture the world scene shows as an image over the world and under the storm. The texture is painted again only when the figure changes, so a figure standing still costs nothing more. Footprints are drawn on the world's `Graphics` under the rocks, so any left on stone are hidden; they are swept away at a new level, as the near-miss sprays are. A jump of the player (mounting, getting off) leaves no footprint. The tests read the facing and the count of footprints from `__gameState().look` (GM-128, GM-81).
- **Frame cost** (the one-off probe, 2026-12-23: headless Chromium, 390 × 844 at pixel ratio 3, level 2 at night, about 5 s of walking and running, then 2.5 s standing; `origin/main`'s disc against the figure): standing, the same as the disc. Moving, script time per second 6 % → 10 % at full CPU speed and 17 % → 27 % with the CPU slowed 4 times; a frame on average 25.6 → 27.7 ms and 46.6 → 51.6 ms. Headless Chromium draws WebGL in software, so the frames are slow for both; the phone draws it on its GPU. Without the shadow's blur it costs about the same, so the cost is the gradients and sending the texture each frame. The playtest on the phone decides whether it plays smoothly (GM-14).

### 10.6 The worm's look (ideas 63 to 75)
Once 10.8 is built, it changes how the surfaced worm's body, banks, shadow and colour are drawn; the rest below stays.

Decided 2026-12-23 in the author's Q&A, from two rounds of a throwaway prototype (branch `prototype/spice-run-worm`, `games/dune/prototype-worm.html`, never merged): today's ridge beside three styles, A painted (soft shading without outlines, like the walker in 10.5), B ridged (a smooth body with ring ridges), C half-buried (only arcs of its back break the sand, the head fully out), each shown roaming, hunting, diving, stuck in water and at night. **The author picked B and kept 67 and 68:** "i like the option B, keep 67 and 68". Built 2026-12-23; the author's phone playtest after the merge decides how it feels. Looks only: no rule changes.
- **The body, ridged (style B, 63):** one smooth tube from the head back, about 16 segments 5.5 units apart along the worm's trail, as thick as the head (`wormR`) at the front and tapering to about 40% at the tail. Drawn as layers: sand banked along both sides, a soft shadow to the lower right (the light from the top left, as the walker's), a dark underside, the body's brown, and a lit stripe along its back on the side towards the light; ring ridges across the body at every segment, a dark line with a lit line just ahead of it, bowed backwards. The head is a shaded dome with two ridges round the mouth.
- **Taken with it:** a round mouth with rings of teeth, opening wider while it hunts and closing while it roams (64); sand pouring off its back as it surfaces and a churned furrow behind it that fades (65); a bow wave of sand ahead of a hunting worm, growing with its speed (66); under the sand, a moving hump with grains trickling off it instead of the small wave, still only every 1.6 s (69), **borderless**: its lit side and its shaded side fade out into the sand, with no rim and no hard shadow, by day and at night (the author: "make the hump of the worm under the sand borderless to look more natural"), its two sides strong enough to spot at a glance; a hunting worm's head darkens and its mouth glows deep orange, with the rings, never instead of them (71); a worm stuck in water coils, with spray rising where it meets the puddle (73); a worm swallowing the device closes its mouth over it with a burst of steel sparks (74).
- **Surfacing as an eruption (67, taken):** when the warning ring has closed, a crater of sand opens where it comes up and fills back in over about 1.5 s, grains fly up and fall back round it, and the head rises out of it, small at first with its shadow further off, as the body streams out behind.
- **Diving as a sweep (68, taken):** the head goes down first into a hole in the sand where it dives and the body slides in after it, each part shrinking as it goes under; once all of it is in, the sand closes over the hole. The sweep is look only and may outlast the rule's 0.5 s sink: the worm is harmless from the moment it starts to sink, as today, and the hump appears where the head really is.
- **Not taken:** the rings as ripples in the sand (70), the second worm drawn differently (72), a heat shimmer (75), all dropped (`IDEAS.md`, Dropped).
- **The body is harmless:** only the head catches you, as today's ridge; the catch distance stays `wormR`.
- **Night:** as today, the body and the sand round it are drawn 55% fainter, and the rings turn pale and stay as clear as by day.
- **Riding:** the pale gold glow on a worm you can mount and the gold rim on the worm you ride (flickering before it dives) stay, on the new head. Anything more about riding is group T.
- **Reduced motion:** no pouring sand, bow wave, sparks, spray or flying grains, and no thrashing; the body still follows the head, coils and slides under, and the crater and the hump still show.
- **First guesses:** the body's length and thickness, the ridges, the teeth, the hump, the crater's and the sweep's timings and the colours start as the prototype's numbers, for the author's playtest, never pinned by tests.
- **Build:** one pull request for every idea taken, with a frame-cost check against today's ridge as for the walker (10.5). The worm's look state (its segments, the hump, the coil) is the scenes' own, worked out from the worm's positions and state, never rules in `sim/`. Tests check wiring only: the body follows the head; no body shows while the worm is under, and the hump only then; a stuck worm is drawn coiled; a worm that surfaces leaves a crater, and one that dives leaves a hole. No sizes or timings. The author playtests it on the phone after the merge, and the playtest log gets its row with the build.
- **How it was built** (2026-12-23, redrawn 2026-12-24 for the frame cost below): `scenes/worm.js` works out each worm's look state every frame on the run's clock (`wormLook()`, `trackWorm()`: its trail, the furrow, the mouth, the coil, the crater, the sweep) and draws it as images, the way the Long Tour draws its glows and bodies (`../forever-war/HISTORY.md`). One texture is painted once with Canvas 2D gradients (`wormTextures()`): a soft round glow, a body segment shaded from the light at the top left with its rim feathered, the segment with a soft ridge across it for each of 16 directions, and the mouth with its teeth for 11 openings and 5 steps of the hunting glow. The world shows them from two pools of images (`imagePool()`), one under the rings and one over them: the sand banked along the body, its shadow, the furrow, the hole, the crater and the hump are tinted glows stretched into ovals; the body is one segment image each, the overlapping segments blending into one tube with the lit side along its back; the head is a segment tinted darker while it hunts, with the mouth on top. Everything is soft, with no outlines (the author prefers soft gradients to drawn lines). At night the images are tinted towards the night sand, as faint as before. The worm's look follows the rules' states: it starts the sweep when the worm starts to sink (a dive, or the end of a ride), and the crater when it comes up from a dive, both from the state as it changes; the second worm's crater and the swallow come from the `wormSurfaced` and `deviceSwallowed` events, a frame later. The hump shows where the head really is, even while the body is still sliding into its hole. The flying bits (pouring sand, grains, spray, sparks) move on the run's clock and are swept away at a new level. The rings, the rise ring, the hunting mark, the splash rings and the ride's glow stay on a `Graphics` between the two pools; the ridden worm's gold rim, the near-miss sprays, a vision's routes and the player's puffs are on another over them. The tests read what was drawn from `__gameState().look.worms` (GM-129, GM-59).
- **Softer still** (the author on the prototype, 2026-12-24, playtest log Look 3): the ridges are faint soft bands; coming up, a mound of sand swells and trembles inside a ring of soft puffs of churned sand closing in (`drawRise()`), in place of the flat disc and the hard ring; the rings round the head and the splash rings in the water are a soft ring texture, tinted and faint (`drawRings()`), drawn with the bodies under the heads. The rings still tell roaming (one slow ring) from hunting (three faster), as does the mouth.
- **Frame cost.** The first build drew the worm with Phaser's `Graphics` shapes: a band of four-sided pieces and discs per layer, the ridges bowed lines, the teeth triangles, the soft parts stacked discs, about 250 shapes per worm each frame. CI draws WebGL in software, and there every Spice Run scenario took 2 to 2.5 times as long as on `main`; five two-worm and ride scenarios timed out (#229). A probe (level 7, two worms roaming, the page clock, the CPU slowed 4 times; 2026-12-24) showed the script's own work barely grew; the time went to drawing pixels. The scenarios with the worm's images shrunk to nothing ran as fast as on `main`, so what costs is how many pixels the worm covers and how many times, not how many images there are. Hence one image per segment with the ridge painted in, glows merged along the body (one oval over every few segments), and one texture so they draw together. After: the probe at a median of 8.7 s on `main` against 9.2 s (it was 9.3 against 11.2 s with the shapes), and the Spice Run scenarios 5% slower than on `main` in all (327 s against 312 s, on one machine). The phone draws on its GPU; its playtest decides whether it plays smoothly (GM-14).

### 10.7 Sand, light, rocks and the storm (groups M, N and O, with 105 to 107)
Decided 2026-12-24 in the author's Q&A, run to settle how the three groups depend on each other before any is built, "to prevent double work or rework later". Not built yet. The styles were then picked from seven rounds of a throwaway prototype (below); where a bullet here and the prototype's picks differ, the picks win. Looks and the sounds that go with them only: no rule changes.

**What they share (built first, so no idea edits the drawings twice):**
- **One light source for the whole world:** a look function worked out each frame gives the sand's colours, the light's colour and how dark it is; the sand, the rocks, the worm (`sands()` in `worm.js`), the figure's night colours and the rings read it instead of each mixing its own day and night colours. The level's sand colour (79), night and dusk (86), the storm's shadow (94) and the surge tint (96) all go through it.
- **The light stays fixed at the top left,** for the sun by day and the moon at night, as the walker, the worm and the rocks are lit today, so the worm's painted directions and the figure's shading never change: shadows fall to the lower right.
- **The view stays top-down:** there is no sky, so no horizon (82, dropped) and no moons; stars (87) become faint glints on the night sand.
- **One wind,** blowing from the storm (the top) down the field, its strength following the storm's gale (`storm.js`). Ripples (77), blown grains (78, 93, 96) and dust devils (81) all move with it.

**The sand (group M):**
- **One soft texture per level,** painted once with gradients (as the worm's textures are), in place of today's flat colour and dune lines: open flats, low swells with lit and shaded sides and patches of lighter and darker sand (76, style C of the prototype), wind ripples that drift by moving the texture, never as drawn lines (77), the sand darker toward the edges where worms surface (83).
- **The sand's colour by level (79, with 144 folded in):** warm colours only, a little darker each level, from pale gold at level 1 to deep orange at level 10, the darkest (the prototype's round 2: "the change should be less drastic … the 7 and 9 look too unrealistic"; no red-brown). No ash grey: rocks are grey stone and must stay "clearly unlike sand".
- **Small details (80, with 144's "more bones" deeper in):** bones, half-buried machinery, dead plants (small curved dry tufts), painted soft into the level's texture and seen on every level (bones a little paler than that level's sand, machinery and plants a little darker), placed at random from the run's seed as the rocks are, never shaped or coloured like spice, the flask, the device or rock; the storm passes over them. No use in play.
- **Dust devils (81, kept by the author against the agent's advice that they could read like a worm's signs):** a pale, soft spiral, its arms trailing the way it turns and its middle turning faster, that always moves down the field with the wind, never stops and never grows out of a ring (unlike the rising worm's ring of puffs); a few per level, by day only (at night a faint shape reads too much like the hump), no sound, none with reduced motion.

**Day, night and light (group N):**
- **Night is a tint** of the sand texture and what lies on it, from the light source, in place of today's dark rectangle. Still "the sand palette darkens, not the whole screen" (`levels-spec.md` 2.3).
- **Dusk (86)** is the fade night already has at the start of a level: the sand goes orange, then violet, then night blue. Never mid-level; at once with reduced motion.
- **Sun shadows (84):** the shadows that exist (the player, the worm, and the rocks below) are longer by day, shorter and softer at night, always to the lower right.
- **Moonlight (88):** pale highlights on the dune crests and the rocks' rims at night.
- **Glints (87):** faint, still glints on the night sand in place of stars; no moons.
- **Not recommended:** heat haze (85), for the same reason as the worm's heat shimmer (75): it distorts the field and costs frame time. Idea 141 (group W) is the same case.
- **Moved:** spice glowing at night (89) to group P, with 98; dawn on the vision card (90) to group U, with 126. Each is decided with its group.

**Rocks (105, 106 and 107, taken from group Q; the author: "do the rocks part too … it is related to the world look"):**
- **Sandstone ledges (style B of the prototype):** each rock stands a little out of the sand, painted once at the level's start with the same light: a lit top face, a side wall toward the lower right with soft layers in the stone, and a soft cast shadow to the lower right (105), small stones and gravel round it (106), sand drifted against its storm side (107). It stays an image over the footprints, so footprints on stone stay hidden.
- **A sharp shape without a drawn edge:** the silhouette stays crisp, with a stone texture and a clear change from sand to stone, but no pencil outline; at night a pale moonlit rim (88). Once built, this replaces "hard shapes with a dark edge" in `levels-spec.md` 2.4 and section 4 (Rocks); still clearly unlike sand by day and at night.
- 108 (a safe ring on the rock) and 109 (a worm's furrow round it) stay in group Q.

**The storm (group O):**
- **The band (91, style A of the prototype, layered dust):** soft layers of dust moving at different speeds, darker at the back, replace the stripes, so its motion stays a visible danger signal; the front becomes a sharp change in how dense the dust is, no drawn line, as easy to read at night and churning higher in a surge as today.
- **Lightning (92):** a flash lights the storm band only, never the field (a flash over the field would hide the rings); rare in a lull, more often in a surge, never a fast strobe, none with reduced motion. **With a soft, distant thunder roll** of about 6 s (the author: "twice as long" as the prototype's first 3 s), panned toward the flash, quieter than the warning gust so it never sounds like a warning.
- **Blown grains (78, 93, 96) as one grain system:** thin streams across the field, more as the storm comes close; grains thrown ahead of the front; in a surge grains streak across the field, in a lull it clears. Grains fly over everything. Swept away at a new level.
- **The storm's shadow (94) and the surge tint (96)** darken or tint the sand and what lies on it, through the light source, never the player, the spice, the rings or the HUD.
- **The gust (95):** the front pulls back with a visible gust when spice pushes it back.
- **Buried (97):** spice, the flask and the device the storm takes go under with a small swirl instead of vanishing.

**Later groups that will read the light source** (nothing built now): the frame cooling at night (31), the frame darkening on the storm's side (32), the vignette toward the storm (137).

**Prototype (seven rounds, 2026-12-24):** branch `prototype/spice-run-sand-storm`, `games/dune/prototype-sand-storm.html`, never merged: today's look beside three styles of sand and rocks (A rolling dunes with boulders, B crested dunes with sandstone ledges, C open flats with rubble) and three storms (A layered dust, B rolling wall, C streaming veil), by day, at dusk, at night and in a surge, at every level's colour. **The author picked:** "i like the stone look from B", "i prefer the C open flat look of the sand and dunes", "storm A". Round 2 made the colour change gentler, put the details on every level at random, doubled the thunder and turned the dust devils' arms to trail. Rounds 3 to 7 were about the worm the prototype showed as a stand-in: it "looks like it's flying around instead of crawling … those worms in the book are enormous creatures and are in fact moving like half buried in the sand". That became a change to the game's worm (10.8).

**Build: three pull requests, in this order,** each leaving the game whole, each with the author's phone playtest after the merge:
1. **Sand and light source:** the light source, the wind (direction and strength), the sand texture (76, 77, 79 with 144, 80, 83), night and dusk moved onto it (86). The dark rectangle and the dune lines go.
2. **Light on things:** sun shadows (84), moonlit crests and rims (88), glints (87), the rocks (105, 106, 107).
3. **The storm and blown sand:** the band and front (91), lightning and thunder (92), the grains (78, 93, 96), the storm's shadow (94), the gust (95), buried swirls (97), dust devils (81).
4. **The worm in the sand (10.8, ideas 146 to 148),** after the three, as its own pull request.

**Tests (wiring, never values):** `__gameState().look` shows the level's sand palette, how dark it is and the wind. Scenarios check that each level picks its palette; night levels turn dark and day levels do not; the same seed gives the same details; grains are swept away at a new level; with reduced motion there is no lightning, no dust devils, no drift and no dusk fade.

**Frame cost:** each pull request runs the one-off probe of 10.5 (same screen and level, `origin/main` against the change) and records it here; the author's playtest decides whether it plays smoothly.

**First guesses:** colours, texture details, timings, how often lightning flashes and how many grains and dust devils start as the prototype's numbers, for the author's playtest, never pinned by tests.

### 10.8 The worm in the sand (ideas 146 to 148)
Decided 2026-12-24 by the author on rounds 3 to 7 of the sand prototype (10.7), where the worm shown was a stand-in. The game's worm (10.6) still looked as if it sat on the sand; the author: "it looks like it's flying around instead of crawling/dragging on the sand. Those worms in the book are enormous creatures and are in fact moving like half buried in the sand." Not built yet; the fourth build of 10.7. It changes how 10.6 draws the surfaced worm; the mouth, the rings, coming up, diving, the hump, the coil and the sparks stay as built. Looks only: no rule changes, and the catch distance stays `wormR`.
- **Sunk in the sand (146):** the body's sides fade into the sand, so only the line of its back shows clearly, with no round outline sitting on the sand ("it still looks odd and like planted on top"). The prototype cuts the body with one soft mask along its spine.
- **A smooth body (146):** one smooth tube with faint ridges, not a row of shaded discs ("now it looks more like a wood screw").
- **Banks (146):** two small, smooth ridges of sand along its sides, only a step lighter (the top-left side) and darker (the other) than that level's sand, so they never glare on darker sand; none round the front of the head ("make the piled sand before the worm much smaller, now it looks like halo"); smaller near the head.
- **Trough and shadow (146):** behind it a short, faint trough close to the sand's colour, fading within about 45 units ("it has very long tail looking like a shadow … too dark"); no shadow, since it lies in the sand, except a faint one under a rising arch.
- **Colour (147):** a pale, dusty yellow ochre by day, darker than the palest sand so it still reads on level 1 ("make it more lighter, or yellowish rather. Now it is brown"); at night the moonlit blue-grey of round 6, which the author liked ("it looks much better during the night"). The author on round 7: "yes, keep it that way." The prototype's numbers: by day lit `rgb(214, 186, 128)`, shade `rgb(118, 94, 60)`; at night lit `rgb(132, 128, 162)`, shade `rgb(34, 32, 52)`.
- **Rare arches (148):** "make it arching very rarely": now and then (every 9 to 17 s in the prototype) one hump of its back rises and rolls from the head to the tail. None with reduced motion.
- **The rings:** the stand-in's ring started tight round the head at full strength, and with the gap of sand inside it read as a halo; the prototype then faded it in as it left the head. The game's rings are already soft and faint (Look 3) and are the danger signal, so they stay as built; the playtest after the build decides whether they need the fade in.
- **Tests (wiring, never values):** as 10.6's; no sizes, colours or timings.
- **Frame cost:** the mask is one more full-screen draw per worm; the build runs the probe of 10.5 against `origin/main` and records it here.

## 11. Settings
Part of the Settings panel all games share (main spec 4.8). Normal is the approved tuning; Hard is still a first guess.

| Setting | Choices | Default | What it changes |
|---|---|---|---|
| Difficulty | Easy, Normal, Hard | Normal | How fast the worm hunts and speeds up, how fast the storm moves, and how hard the game gets over the levels (`D` in `sim/tuning.js`) |
| Joystick size | Small, Normal, Large | Normal | How far you drag for full speed: 85, 110 or 140 px. A larger joystick gives more room for slow, silent walking |
| Silent ring | On, Off | On | Shows or hides the inner ring on the joystick that marks the silent range |
| Buttons | Left, Right | Left | Which bottom corner the Pour, Plant, Ride and Dismount buttons sit in. Pick the side away from your joystick thumb: a touch on a button presses it, never starts the joystick |
| Hunting mark | Auto, On, Off | Auto | Shows or hides the mark where the hunting worm last heard you, and the dotted line from its head to it. Auto: on for Easy, off for Normal and Hard |
| Start at level | 1 to 10 | 1 | Playtest setting, shown only with **Playtest tools in games** on (About page): the run starts at that level. A run started above level 1 saves no best score. A stepper on one line (a custom row, `startrow.js`): "Previous level" ◀, the level, "Next level" ▶; it stops at 1 and at 10 (the arrow there is disabled), and the left and right arrow keys step too, so the panel fits an upright phone. Its controls are the two arrows, named "Previous level" and "Next level", with the level read out as it changes, not one control per level (accepted by the author, 2026-12-23) |

Difficulty and options apply from the next run; best scores are kept per difficulty.

## 12. Architecture
Phaser 4 in the three layers of *The Weight of the Living* ([`../doomsday-book/README.md`](../doomsday-book/README.md) section 6, [ADR 0001](../../docs/adr/0001-phaser-and-three-layers.md)). Moved from KAPLAY on 2026-12-23, decided in the wayfinder map [Spice Run on Phaser](https://github.com/factor5/nova-archive/issues/207); the port's reasons, plan, tickets and build notes are in [`HISTORY.md`](HISTORY.md) section 12. Terms as in [`GLOSSARY.md`](GLOSSARY.md): the **vision card** is the break between levels, a **vision** is the level 9 slow motion that shows where the worms are heading.

### 12.2 Layers and files
- **`sim/`:** pure and seeded, with no Phaser, page or engine, and no wall-clock or timer calls (DI-19). `newRun(seed, {w, h}, {difficulty, level, tuning}) → state`, `step(state, action) → {state, events}`, `canDo(state, action)`, and read-only queries (12.4). Rule numbers, with the difficulty table `D`, are in `sim/tuning.js`.
- **`scenes/`:** Phaser presentation: `world.js` (the world on the engine's `fit()` camera), `hud.js` (haze, noise meter, status, level, buttons, joystick), `card.js` (the HTML vision card), `look.js` (colours and the item drawings the world and the buttons share), `figure.js` (the player's look: its facing, footprints and puffs worked out from how the player moves, and the figure painted with Canvas 2D, 10.5), `worm.js` (the worms' look: worked out from their positions and state, and drawn as images of soft textures painted once, 10.6). Scenes draw the state and play events, and never work out rules. Every player-facing word is in `scenes/text.js`.
- **`game.js`** (glue): the only file that knows all layers. It runs the tick accumulator, checks keys and buttons with `canDo` and sends actions to `step`, hands each frame's events to the scenes and `sounds.js`, and reports score and game over to the engine. It knows nothing of visions. It also lays out the buttons (`buttonsFor`).
- **`input.js`** (package root): the joystick, the held keys and the button hit test (12.5).
- **`storm.js`** (package root, outside `sim/`): the storm's look, the stripes and the gale worked out from the storm's wave phase, read by the world scene and `sounds.js`.
- **`sounds.js`:** reads the state each frame and the frame's events (12.4).
- **`tuning.js`** (package root): look, input and sound values only (`C`, `JOY`, `S`).

### 12.3 Time: fixed ticks and the vision's slow motion
- The simulation moves only in fixed ticks of 1/60 s (`TICK`) and never gets a `dt`; `game.js` adds the engine's `dt` to an accumulator and runs as many ticks as fit. Pause and the test hook's `speed` change only how much `dt` reaches the accumulator. "Same run" means the same JavaScript engine.
- **The vision's slow-down is a rule in the simulation:** every tick is 1/60 s of real time; the vision's own clock and the vision card's timer move a full tick, everything else moves `scale/60`. `timeScale(s)` and `visionDepth(s)` drive the haze, the drone and the sound dip.
- **The worms' routes** (`vision.paths`) come from the simulation's own worm step run on copies of the worms and their random stream, worked out in the tick that starts the vision: per worm its head, then one point `{x, y, under}` per predicted tick (the scenes space the dots by `visionDot`); the ridden worm's entry is `null`. With nothing new happening the worms land on their routes exactly. A route goes wrong when you make new noise, the device stops beating, you mount or dismount, or the second worm surfaces.

### 12.4 State, actions and events
- **Actions:** `{type: 'tick', move: {x, y, amount}}`; `pour`, `plant`, `mount`, `dismount`, `goOn` (the glue sends one only when `canDo` allows it; `step` throws otherwise; R sends `dismount` while riding, `mount` otherwise); `{type: 'resize', w, h}` (positions scale across and down separately; rock sizes are not scaled; the storm scales only when above 0).
- **Starting a run:** `newRun` applies `D`, starts at `level` (the playtest setting "Start at level", or the test hook's `level`), lays the `tuning` overrides on top (an unknown key throws) and keeps the merged numbers in the state as `tuning`.
- **State** is plain data, copied on every tick: `w, h` (shorter side 360), `tuning`, `mode` (`play` or `card`; in `card` only the card's timer counts, `goOn` is allowed after `cardSkipAfter`, and the card ends by itself after `card.last`), the player, noise, `worms` by index (`ride.worm` points at the ridden one), rocks, storm, spice and patch, flask and puddle, device, ride, vision, near misses, level, `card: {t, last}`, two random streams (rules and worms), and after death `end: {by}` (every action then throws).
- **No look state in the simulation:** dune lines, rock outlines and cracks, the worms' looks (their trails, furrows, mouths, coils, craters and dives, from their positions and state each frame, 10.6), the near-miss sprays (from `nearMiss`), the game-over shake and the player's facing, footprints and puffs (from how the player moves, 10.5) are the scenes' own, from their seeded randomness.
- **Queries** (`canRide`, `rideable`, `onRock`, `wavePhase`, `hearAt`, `target`, `night`, `faster`, `sharper`, `timeScale`, `visionDepth` …) are read-only functions used by the scenes, the glue and the tests, never stored. **Drawn rule numbers** (the worm's size, the puddle and device radii, the silent ring `quietBelow` …) come from the state's `tuning`, so an override is drawn as the rules use it.
- **Events** are one-off moments, past tense, carrying a worm index and positions, never words: `spicePicked`, `patchPicked`, `patchAppeared`; `wormHunts`, `wormDived`, `wormRising`, `wormSurfaced`, `wormStuck`, `nearMiss`; `flaskTaken`, `poured`, `deviceTaken`, `planted`, `deviceBeat`, `deviceSwallowed`, `deviceEnded {by}`; `stormGathers`, `stormSurges`, `visionStarted`; `mounted`, `rideWarned`, `dismounted {by}`; `levelCleared {level}`, `levelStarted {level, by}`, `died {by}`.
- **How the glue uses events:** it collects them from every tick of a frame, in order, and hands that one list to the world scene and `sounds.js`. `spicePicked` and `patchPicked` become `onScore`; `died` becomes `onGameOver`, with the words from `scenes/text.js`. The world scene starts a near miss's spray from `nearMiss` and the game-over shake from `died`.

### 12.5 Input
- **The game's own listeners:** the canvas's pointer events in CSS pixels and `window` key listeners; Phaser input is not used. `input.js` returns the shaped move (a unit direction `x, y` and `amount` 0 to 1, with the dead zone, curve and keyboard diagonals); keys walk at `WALK` (inside the silent ring) and run with Shift. `destroy()` removes every listener.
- **Two fingers:** `input.js` hit-tests the buttons in its `pointerdown`, so a touch on a button never starts the joystick; a tap on the vision card lands on the card, never on the canvas; a joystick finger held through the card stays held and steers again once the card goes.
- The joystick size and the buttons' side (Settings) are input values (`buttonsFor` in `game.js` places the buttons for both the HUD and the hit test); the silent ring and the hunting mark are drawing options for the scenes.

### 12.6 Drawing, HTML layer and look
- **The world** (`scenes/world.js`): Phaser `Graphics` on the `fit()` camera. Night is a dark rectangle drawn first (a camera filter would darken the rings too), and the worm's images get their night faintness by hand, tinted towards the night sand (`worm.js`, 10.6). The storm front's stripes and gale come from `storm.js`. The player is a figure painted with Canvas 2D into a canvas texture (`figure.js`), shown as an image between the world's `Graphics` and a second `Graphics` for the storm, which passes over it.
- **HUD, joystick and buttons** (`scenes/hud.js`): on a camera in CSS pixels (zoom = pixel ratio), `monospace` text. The vision haze is 32 rectangles in 8 steps. The Pour, Plant, Ride and Dismount buttons use the same flask, device and worm-head drawings as the world (`scenes/look.js`), show and dim (on rock) as before and line up at the bottom, from the left or the right edge as the Buttons setting says (the row is mirrored on the left).
- **The vision card** (`scenes/card.js`): HTML in the engine's `layer`, styles in `frame.css` (`.game-dune .dsc`): "LEVEL n CLEARED", the spice, the vision line, what comes next, a shrinking bar (a CSS width set each frame) and "Tap to continue" after `cardSkipAfter`. A `pointerdown` anywhere on it goes on; keys go on through a `window` listener, except the engine's keys and held keys repeating.
- **The game-over shake** is the game's own, from the scenes' seeded randomness; none with reduced motion.

### 12.7 Tests
Section 8. The browser steps read the simulation's names; `CLOCKED` is `__gameState().t > 0`; the test hook's speed stays 3.
