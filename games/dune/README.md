# Spice Run (*Dune*)

The pilot book game. This folder is its self-contained package. General rules and the process are in [`../README.md`](../README.md); the engine contract is in [`../engine/README.md`](../engine/README.md); the level design and the remaining level work are in [`levels-spec.md`](levels-spec.md).

## 1. Overview
| | |
|---|---|
| Book | *Dune*, Frank Herbert (`dune--frank-herbert`; Hugo 1966, Nebula 1965) |
| Game | Spice Run, top-down survival, a score run in levels |
| Slug | `dune` |
| Status | released (passed the success test) |
| Identity and text | `game.json` |
| Logic and drawing | `game.js` |
| Tuning | `tuning.js` (`C` for the game, `D` for difficulty, `JOY` for joystick sizes, `S` for sound levels) |
| Settings | Difficulty, joystick size, silent ring, hunting mark, start at level (section 11) |
| Sound and vibration | `sounds.js` (section 9) |
| Frame | `frame.css` |
| Tests | `tests/dune.feature`, `tests/steps.js` (Playwright Test, project `game-dune`) (section 8) |
| Architecture | KAPLAY today; the move to Phaser 4 in three layers is decided and a third built: the core simulation (`sim/`, `input.js`, `tests/sim/`) is in, unused until the Phaser build (section 12.9) |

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
In `game.json` (`intro`, `help`, `tips`; the score is labelled "Spice" via `scoreLabel`) and, for text drawn in the canvas, `game.js`. All approved by the author unless marked as a draft.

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
- **Vision card** (between levels): "LEVEL N CLEARED", "Spice: n" (the run's total), one vision line, the name of what comes next, and "Tap to continue".
  - Vision lines, one after each level, then round again from level 5:
    1. (moment 2) "The spice is thick here. For a moment you see the desert ahead as if you had already crossed it."
    2. (moment 1) "Dawn. Somewhere behind the storm, the ones who betrayed you are still searching."
    3. (moment 5) "In a vision you glimpse riders on the backs of the great worms."
    4. (moment 4) "The desert people walk without rhythm. The sand carries no sound of them."
  - What comes next: "Night falls" (before level 2), "The worm dives" (3), "Night, and the worm dives while it hunts" (4), "The worm is faster now" (5), "A flask of water; the worm listens closer" (6), "Two worms now, and a device among the rocks" (7, draft). The card before level 8: "The storm comes in waves; rich spice glints far off" (draft); before level 9: "The spice opens your eyes; the worm searches longer" (draft); before level 10: "Climb onto the worm and ride" (draft).
- **HUD** (top right of the play area): "Level 2 · 5/12" (the level, its spice so far and its target).
- **Buttons** (bottom right, while you carry the item): "Pour" under the flask, "Plant" under the device; from level 10 "Ride" while a worm can be mounted and "Dismount" while you ride (drafts).
- **Under the noise meter:** "noise"; "NOISE: LOUD, the worm hears you" while it hears you; "Worm searching where it heard you" while it still hunts after you went quiet; "The worm is under the sand" while it is under and neither hears you nor searches; "The worm is stuck in the water" (awaiting explicit approval); "The worms go for the device" while the device beats (draft); "Riding the worm" while you ride and "The worm is about to dive" over its last 2 s (drafts).
- **Game over:** under the score, the level reached, the time played and the near misses: "Reached level 5 · 3:12 · 4 near misses" ("1 near miss" for one; section 10.4; the wording awaits the author's approval).
- **Tips** (game-over screen, one per way of losing, since each needs different advice):
  - *Taken by the worm* (moment 4): "Tip: the desert people walk without rhythm. Slow, soft steps do not carry through the sand, so stay inside the inner ring when the worm is near."
  - *Lost in the storm*: "Tip: every spice you gather pushes the storm back. Creeping keeps you safe from the worm, but not from the storm."

## 4. Design sheet
- **Goal:** collect as much spice as possible before being caught, clearing level after level.
- **Core tension (greed vs noise):** moving fast makes noise, and noise draws the sandworm. Moving slowly is quiet, but the storm closes in, so you cannot just creep.
- **World:** the shorter side of the play area is always 360 units, so the game feels the same on any screen. Turning the phone scales every position with the screen.
- **Controls (touch):** a floating joystick. Put a thumb down anywhere and drag; how far you drag sets speed, and speed is noise. Full speed at 110 px of drag (about 18 mm on the reference phone), nothing within 8 px, and a curved response (speed = drag^1.6), so the silent walking range is about 60 px (about 10 mm). An inner ring on the joystick marks the silent range. Once the thumb passes the edge, the base follows it, so changing direction is immediate. What you carry has its own button at the bottom right (a second thumb can press it while the first drags): Pour for the water (level 6 on), Plant for the device (level 7 on). A button shows only while you carry its item, and is dimmed on rock, where it does nothing.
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

- **Night** (level 2, and from level 4 on): the sand darkens to a deep blue-grey over 1.5 s at the start of the level (at once with reduced motion), never mid-level. The player, the spice and the noise meter keep their colours; the dune lines, the HUD text and the joystick turn pale, and the noise meter's background brightens. The worm's body and sand ridge are drawn 55% fainter, but its rings turn pale and stay as clear as by day, and its sound is unchanged, so danger never depends on sight alone.
- **Rocks** (every level, as a refuge): one to three patches of rock (radius 22 to 38) placed at the start of the level, never in the storm, under you, where the worm surfaces or under spice, with room for the worm to pass between them and the edges. The worm cannot go onto rock: it steers round any rock in its way (it sees one 70 units ahead) and slides along the edge if its turn is too wide. Standing on rock is safe from the worm: while it hunts you there it circles close by, and if you go quiet it gives up once it is as close as the rock lets it get. The storm still comes, so you cannot wait there. Drawn as grey stone with a dark edge, a lighter facet and cracks; at night darker stone with a pale edge.
- **Diving** (level 3 while it roams; from level 4 also while it hunts): every 7 to 12 s above the sand the worm dives. It sinks out of sight over 0.5 s, harmless from the moment it starts to sink, and stays under 3 to 5 s. A roaming worm heads somewhere new as it goes under. In level 3 it waits to dive until it stops hunting; if it hears you while under, it comes up once it is within 90 units of where it heard you. Under the sand it moves, hears and steers round rocks, but cannot take you. Nothing of it shows except a small wave above its head every 1.6 s for 0.5 s, a short arc curving the way it is heading, and the hunting mark loses its dotted line; you hear its rumble at 55% and its growl at 30%. It never comes up within 70 units of you or on rock: first a ring on the sand closes in on the place for 1.2 s while it holds still, and if you step into the ring it stays under 0.8 s longer.
- **Water** (level 6 on): one flask per level lies on the sand, away from rock, you, the storm and the worm. Walk over it to pick it up (you carry one at most); its button (Pour) or Space pours a puddle where you stand (not on rock). A surfaced worm that reaches the puddle is stuck there for 3 s, thrashing and harmless, then roams on, having lost you; the puddle is used up. An untouched puddle dries up after 12 s. A flask or puddle does not carry over to the next level.
- **Two worms** (level 7 on): 15 s into the level a second worm surfaces at an edge as far as it can from you and from the first worm. It roams, hunts, dives, steers round rocks and falls into the puddle like the first, each hearing you on its own, but moves at 0.9× the first worm's speeds and speed-up, and its rumble and growl are deeper (0.72× the pitch), so the two are told apart by ear. It goes when the level ends. The line under the noise meter says stuck or searching if either worm is, and "under the sand" only while both are.
- **The noise device** (level 7 on): one per level lies on a rock (an iron stake with a pale steel cap, a steel ring pulsing out from it). Walk over it to pick it up; its button (Plant) or E plants it where you stand (not on rock). It beats for 8 s, a thump every 0.5 s with a ring going out on each and an arc around it that shrinks with the time left. While it beats, both worms go for it and do not hear you (your noise does not speed them up either), so you can run; touching a worm still ends the run, and a worm stuck in the puddle stays stuck. A surfaced worm that reaches it swallows it. When it is swallowed, runs out or the storm takes it, the worms roam until they hear you again. The hunting mark (if shown) sits on the device. An unused device does not carry over.
- **Visions** (level 9 on, `levels-spec.md` 2.12): the 5th, 10th and 15th spice of a level (patch pieces count) each bring a vision for 3 s. Time eases down to half speed, holds, and eases back; everything slows, you too. A dotted line shows the route each worm will take over the next 3 s if it hears nothing new, worked out by playing the worms forward (round rocks, through a dive, to a beating device): gold for the first worm, rose for the second, smaller and fainter where it runs under the sand. A soft amber haze lies at the screen's edges (pulsing gently, still with reduced motion). The worms' own random draws come from a stream of their own, so the route shown is the one they take. The spice that clears a level brings the card instead; a vision during a vision starts it again.
- **Longer hunts** (level 9 on, `levels-spec.md` 2.6): a hunting worm that reaches the place it last heard you, hearing nothing, keeps searching there 4 s more before it roams: it circles close round the place (round the rock, if the place is on one), still hunting, so the hunting mark and "Worm searching where it heard you" stay. If it hears you meanwhile it hunts you as usual. Both worms, above and under the sand.
- **Riding the worm** (level 10 on, `levels-spec.md` 2.13): a worm whose head is within 45 units of you, either stuck in the water or simply above the sand while you are silent (your noise has died away to nothing; either worm, not while it sinks, is under or rises), glows pale gold, and a **Ride** button (R on a keyboard) shows left of the others. It mounts the worm: you sit on its head and the joystick steers it, at up to 190 units/s, turning toward the joystick (it never stops: let go and it keeps on at 0.4× that). It cannot go onto rock (it slides along the edge), and its head sweeps up spice within 22 units, each piece counting toward the target as usual; clearing the level ends the ride. You are silent while riding: the other worm cannot hear you and roams (one hunting you when you climb on loses you), and it cannot take you. The storm still kills. The ridden worm has a gold rim, which flickers over the last 2 s with a warning growl; after 10 s, or on **Dismount** (R), it dives and drops you where you are, on foot and silent, and heads away from you, roaming. While you ride only Dismount shows; Pour and Plant come back after. Visions still come and slow the ride.
- **Lose:** the worm reaches you ("Taken by the worm"), or the storm covers you ("Lost in the storm").
- **Score:** spice collected over the whole run (all levels). Best score kept locally, per run and per difficulty; no best per level.
- **Difficulty** (worm speed and turning, storm speed): each level starts a step harder (+0.15) and rises a little within the level (+0.2 over its first 60 s), up to 1.8×. Level 1 runs 1 to 1.2×, level 2 1.15 to 1.35×, level 3 1.3 to 1.5×. From level 5 difficulty keeps rising in a new way each level ([`levels-spec.md`](levels-spec.md) 2.6), the same step on Easy, Normal and Hard: from level 5 the hunting worm is 1.15× faster and speeds up 1.15× faster (roaming is unchanged); from level 6 it hears you at 0.8× the hearing level (the mark on the noise meter moves with it).
- **Feedback:** level and spice target at the top right; noise meter with a hearing-level mark and a line on what the worm is doing; rings around the worm's head (one slow ring while roaming, three faster, thicker rings while hunting); the hunting mark (if shown); a ridge of sand trailing the worm; a striped storm band with a ragged front.
- **Art:** shapes on a sand palette. Danger is shown by shape and motion, not only colour (rings, stripes, the LOUD label). No screen shake with reduced motion.

## 5. Decorative frame
`frame.css`, loaded only when the game opens. CSS and inline SVG only.
- Palette: dark rust, spice orange, gold and sand.
- Top bar: a banner with a gold rule and a dune-wave edge; the title in serif capitals between spice diamonds.
- Play area: a diamond-chain border (gold diamonds with spice centres on dark rust), a gold inner rule, and an eight-point star in each corner.
- Panels: parchment with a gold and rust double rule, three spice diamonds above the title, rust buttons.

## 6. Tuning
All values are in `tuning.js` (world units and seconds; joystick values in screen pixels). Until the Phaser build lands (12.9), the rule values and `D` are also in `sim/tuning.js`, which the released game does not read yet: change a rule value in both. Values from the levels on are first guesses, to be confirmed in playtests.

| Area | Values |
|---|---|
| Player | `maxSpeed` 140, `quietBelow` 0.35 |
| Noise | `noiseUp` 2.5, `noiseDown` 0.6, `hearAt` 0.3 |
| Worm | `wormRoam` 35, `wormHunt` 58, `wormHuntLoud` 47, `wormAccel` 40, `wormBrake` 80, `wormTurn` 2.2, `wormStartAway` 140 |
| Storm | `stormSpeed` 9, `stormPush` 28 |
| Spice | `spiceCount` 4, `pickup` 15, `respawn` 0.6 |
| Difficulty | `maxDiff` 1.8 (`rampSeconds` is no longer used) |
| Levels | `targets` 8, 12, 16, 20 (the last repeats), `levelStep` 0.15, `levelRamp` 0.2, `levelRampSeconds` 60. Aim: an average Normal run reaches level 3 to 4 in 2 to 5 minutes |
| Vision card | `cardSeconds` 8, `cardPerNews` 3, `cardSkipAfter` 0.6 |
| Night | `nightFade` 1.5 (seconds for night to fall), `nightFaint` 0.55 (how much fainter the worm's body and ridge are) |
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
| Buttons | `btnR` 28 (screen pixels) |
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
| Levels 7 | "The idea is to increase the difficulty by using different approaches, so write them as ideas in the doc; keep rising and decide for each next level." Same step for Easy, Normal and Hard; card name "The worm is faster now". | From level 5 the hunting worm is 1.15× faster and speeds up 1.15× faster; ideas for later steps in `levels-spec.md` 2.6 (task 5) | #37 |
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
| — | "It doesn't sit well on landscape mode. Better make it look one and the same like in the portrait mode" (2026-12-20, all games, after the new Settings panel) | Every panel (start, pause, game over, Settings) looks the same on a phone on its side as upright: Settings panes stacked with Done at the bottom, buttons in a column; a panel too tall scrolls; the ornament above a panel now shows on its side too (`../README.md` 4.8) | this PR |

## 8. Game-specific tests
In `tests/dune.feature` (the shared shell is covered by `tests/features/13-games.feature` at the repo root). Level tests use the engine's test hook: one spice per level and a still worm unless noted, so they check the wiring, not the tuning.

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
- GM-48: the settings panel (Spice Run has the most rows) fits an upright phone without scrolling; on its side it looks the same (panes stacked, Done below) and scrolls to Done.
- GM-52: the Hunting mark setting reaches the game: off on Normal and on on Easy with Auto (the default), and on on Normal when set to On.
- GM-62: with the playtest tools on, Settings offers Start at level; a run started at level 4 is in level 4, and its game-over screen says the best score is not saved, and none is kept.
- GM-63: with the playtest tools on, the settings panel (seven rows) still fits an upright phone; on its side it looks the same and scrolls to Done.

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
- GM-71: in level 8 a rich patch left alone is gone once it fades, and no other comes in that level (the patch comes at once and fades soon). Only that it goes, never the tuned times.
- GM-74: starting at level 8 no vision comes (a vision at every spice through the test hook), the card names "The spice opens your eyes; the worm searches longer", and in level 9 a spice brings a vision with its sound (still worms, the storm stands still).
- GM-75: in level 9 game time runs slower in the middle of a vision than after it (a long, deep vision through the test hook; only slower, never the tuned depth or length).
- GM-76: in level 9 a vision shows a route for each of the two worms, starting at its head, and each worm keeps to its route while the vision lasts (you stand still and pick up the one spice at once, both worms are there from the start and roam slowly, never hearing you or diving, so nothing can end the run by chance).
- GM-77: in level 8 a hunting worm that loses you gives up as soon as it reaches where it last heard you.
- GM-78: in level 9 it keeps hunting round that place after it gets there, nearer it than you, then roams (GM-77 and GM-78: you make a noise until it hunts you, then walk quietly away; it never dives, hunts at a steady pace, no second worm, small rocks, a short search, the storm stands still; never the tuned search time or circle).
- GM-79: in level 9 there is no riding, the card names "Climb onto the worm and ride", and level 10 has riding (one spice per level, still worms).
- GM-80: in level 9 a worm stuck in the water offers no Ride button.
- GM-81: in level 10 no Ride button shows just after you pour, while the worm is still far; once it is stuck in the water then Ride mounts it (you sit on its head, only Dismount shows, its sound and buzz), steering it to a spice counts the spice while you still ride, and Dismount leaves you on foot, silent, with the worm going under.
- GM-82: in level 10 a ride (mounted with R) ends by itself, with its warning and its dive sounds, leaving you on foot with the worm going under; meanwhile the second worm, which hears you on foot, never hunts you.
- GM-83: in level 10 steering a ridden worm up into the storm ends the run with "Lost in the storm" (the storm starts lower and stands still).
- GM-84: in level 10, having run up close to a surfaced worm that stays put and never hears you, no Ride button shows while your noise dies away; once you are silent it shows, and R mounts the worm (you move slowly through the test hook so key taps stop you at a set distance; never the tuned range).
- GM-79 to GM-83: the worm always hears you, hunts slowly, never dives on its own and stays stuck long; no patch or vision; a long ride turns tighter and slower so short key taps can steer it to a spice; never the tuned ride time, speed or range.
- GM-61: in level 7 both worms hunt you by your noise and neither goes onto rock while you stand on one (the worms always hear you and never dive, the second comes at once, the storm stands still).

**Polish** (section 10.4)
- GM-72: standing still until a hunting worm is close, then running away from it counts one near miss and plays its sound and buzz (a slow worm that always hears you, a wide range so the test sees it inside; never the tuned range).
- GM-73: a hunting worm that comes within range while you stand on rock counts no near miss.

**Manual**
- GM-14: the playtest checklist on the phone.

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

## 10. Improvement ideas
Collected after the game passed the success test. The main spec limits still apply: runs of 2 to 5 minutes, sound effects only, new text drawn from a plot moment and approved by the author (section 2). Each idea is its own PR with a playtest round and a row in the playtest log.

### 10.1 Ideas
| # | Idea | From | Status |
|---|---|---|---|
| 1 | **Spice visions.** At spice milestones a short vision: a dotted line shows where the worm will head next for a few seconds, with one line of story text. A reward for scoring that gives the run stages. | Claude (moment 2) | Partly done: the vision card between levels gives the story line. The worm-path vision is agreed for level 9 (author, 2026-12-03: every fifth spice, with slow motion, no story text; `levels-spec.md` 2.12) |
| 2 | **Spice that pays for risk.** Spice grows in value the longer it lies on the sand, or rare rich patches (3 to 5 together) appear far away or near the worm's path. Makes greed vs noise a decision on every pickup. | Claude | Rich patches done (level 8; author, 2026-12-01: fits the book, though spice blows are not on the plot page). Ripening spice not taken up |
| 3 | **Something new for long runs.** A second worm, or a storm that comes in waves instead of a steady crawl. | Claude | Done: second worm (level 7), storm waves (level 8) |
| 4 | **Ride the worm.** When the worm surfaces next to you while you are silent, a quick tap mounts it. You steer it for a few seconds, sweeping up spice, then it dives and you are on foot again. The big twist: the hunter turns into a reward. A worm stuck in a water puddle could be the moment to climb on. | Claude (moment 5) | Agreed for level 10 (author, 2026-12-03: mount a worm stuck in the water, or a surfaced worm close by while silent, with a Ride button; 10 s ride with Dismount; steer and sweep spice; the storm still kills; `levels-spec.md` 2.13). Done (level 10) |
| 5 | **Polish.** A warning before the worm surfaces; near-miss feedback (sound and vibration when it barely misses); a stats line on the game-over screen (time survived, peak noise, near misses). | Claude | Done: the surfacing warning (the ring), near misses and the stats line (section 10.4). Peak noise left out |
| 6 | **Water.** A flask on the sand, poured as a puddle that traps the worm for a moment. A defensive tool, limited to one per level so it does not remove the danger. | Author | Done (level 6) |
| 7 | **The worm dives.** From time to time it goes under the sand, can change direction while hidden, then surfaces somewhere new, with a warning and only its sound and a small wave to give it away. | Author | Done (levels 3 and 4) |
| 8 | **Night.** At night the worm is harder to see; you play by sound and by the noise meter. Its rings and sound stay clear, so danger never depends on sight alone. | Author | Done (level 2, and from level 4) |
| 9 | **Rhythm-based noise.** Noise depends on keeping an irregular step, as in the book, not just on speed. | Claude | **Not recommended:** it makes the touch control harder to judge, and that control took two playtest rounds to get right. Kept here so it is not proposed again |
| 10 | **Levels.** Each level ends after a set amount of spice, then the next starts harder or with something new: goals within a run, a sense of progress, and a place for new features. | Author | Done ([`levels-spec.md`](levels-spec.md)) |
| 11 | **Rocks.** One to three patches of rock; the worm cannot go onto rock, so standing on it is safe. A refuge, not a fortress: no spice on rock, and the storm still comes. | Author | Done (every level) |
| 12 | **A noise device.** Found among the rocks, one per level. Planted on the sand, it beats out a rhythm for 8 s that draws the worms more strongly than your steps, so you can run freely; a worm that reaches it swallows it. The opposite of walking without rhythm (moment 4). | Author | Done (level 7) |

### 10.2 How the ideas fit together
Levels (#10) are the frame for the others: stages within one run rather than separate games from a menu, so a run still lasts 2 to 5 minutes and the score stays "spice collected". The vision card (#1) makes the break between levels and carries the story. The level plan, its design and its remaining tasks are in [`levels-spec.md`](levels-spec.md). Starting from a level you have reached (as a menu) was not taken up; starting at a chosen level exists only as a playtest setting (section 11).

### 10.3 Order
Done: levels (#10), rocks (#11), night (#8), diving (#7), a faster worm in level 5, water (#6) and sharper hearing in level 6, the second worm (#3) and the noise device (#12) in level 7, storm waves (#3) and rich patches (#2) in level 8, polish (#5: near misses and the stats line), visions (#1) and longer hunts in level 9, riding the worm (#4) in level 10.

Next: not decided; each new level or feature starts with the author's Q&A. Open candidates: ripening spice (the other half of #2), and a harder step for a later level from `levels-spec.md` 2.6.

### 10.4 Polish: near misses and the stats line (agreed 2026-12-02; built)
Decisions from the author's Q&A for idea #5 (the surfacing warning is already done).
- **What counts as a near miss:** a surfaced worm that is hunting (either worm, from level 7) passes with its head just outside catch range, about 1.5× the catch distance, and you are not caught. It counts once per pass: a new one needs the worm to move clearly away first. It does not count while you stand on rock (you are safe there anyway), nor for a roaming or diving worm, nor for the storm. The exact range is a `tuning.js` value, set in playtests.
- **Feedback:** a sharp hiss of sand with a growl that sweeps past, panned toward the worm; a short vibration; a brief spray of sand at the worm's head (none with reduced motion). No text during play.
- **Stats line on the game-over screen:** the run's time and its near misses join the level line under the score, for example "Reached level 5 · 3:12 · 4 near misses" (wording a draft until the author approves it, section 3). Time is minutes and seconds of play, without the vision cards or pauses. Peak noise was left out: every run reaches full noise, so it would nearly always read 100%.
- **Shipping:** one PR for both, with one phone playtest round and a playtest log row.
- **Tests (wiring only, no tuning values):** a close pass by a hunting worm raises the near-miss count in `state()`; the same pass while you stand on rock does not; the game-over screen shows the time and near-miss count. Built: `state()` has `nearMisses` and `nearRange`; tests GM-72, GM-73 and GM-50 (section 8). A near miss counts once the worm, inside the range, moves `nearPast` away from its closest point, so the sound comes just after the closest moment.

Not recommended: rhythm-based noise (#9).

## 11. Settings
Part of the Settings panel all games share (main spec 4.8). Normal is the approved tuning; Hard is still a first guess.

| Setting | Choices | Default | What it changes |
|---|---|---|---|
| Difficulty | Easy, Normal, Hard | Normal | How fast the worm hunts and speeds up, how fast the storm moves, and how hard the game gets over the levels (`D` in `tuning.js`) |
| Joystick size | Small, Normal, Large | Normal | How far you drag for full speed: 85, 110 or 140 px. A larger joystick gives more room for slow, silent walking |
| Silent ring | On, Off | On | Shows or hides the inner ring on the joystick that marks the silent range |
| Hunting mark | Auto, On, Off | Auto | Shows or hides the mark where the hunting worm last heard you, and the dotted line from its head to it. Auto: on for Easy, off for Normal and Hard |
| Start at level | 1 to 10 | 1 | Playtest setting, shown only with **Playtest tools in games** on (About page): the run starts at that level. A run started above level 1 saves no best score |

Difficulty and options apply from the next run; best scores are kept per difficulty.

## 12. Architecture: the move to Phaser (decided 2026-12-22; the simulation built, the Phaser build next)
Spice Run moves from KAPLAY to Phaser 4, in the three layers of *The Weight of the Living* ([`../doomsday-book/README.md`](../doomsday-book/README.md) section 6, [ADR 0001](../../docs/adr/0001-phaser-and-three-layers.md)). Decided with the author in the wayfinder map [Spice Run on Phaser](https://github.com/factor5/nova-archive/issues/207); each point below links the ticket that holds the reasons. Long Tour's port ([`../forever-war/README.md`](../forever-war/README.md) section 10, map [Long Tour on Phaser](https://github.com/factor5/nova-archive/issues/129)) is the default throughout; this section spells out the whole shape and where Spice Run differs. Sections 1 to 11 describe the released KAPLAY game until the build lands (12.10). Terms as in [`GLOSSARY.md`](GLOSSARY.md): the **vision card** is the break between levels, a **vision** is the level 9 slow motion that shows where the worms are heading.

### 12.1 Why and how far
- **Why** (author): the same three reasons as Long Tour: testability (rules in a pure simulation with Node tests), the look (Phaser's richer drawing), and one engine (step two of moving every game off KAPLAY).
- **The full three-layer split:** `sim/`, `scenes/`, `game.js` glue, with Node tests for the simulation.
- **Port only:** gameplay, tuning, text, sounds, settings and the look stay as in sections 2 to 11; renderer smoothing differences are fine. New ideas go to [`POSTPONED.md`](POSTPONED.md).
- **Spice Run only.** Icebreaker stays on KAPLAY, and so does the engine's KAPLAY path.
- **Out of scope:** one joystick shared with Long Tour in the engine, dropped by the author: "This would tie games and i wont be able to tweak a single game without affecting the others." Spice Run gets its own `input.js` in Long Tour's shape (`POSTPONED.md`, Dropped).

### 12.2 Layers and files
- **`sim/`:** pure and seeded, with no Phaser, page or engine, and no wall-clock or timer calls (DI-19). `newRun(seed, {w, h}, {difficulty, level, tuning}) → state`, `step(state, action) → {state, events}`, `canDo(state, action)`, and read-only queries (12.4). Rule numbers, with the difficulty table `D`, are in `sim/tuning.js`.
- **`scenes/`:** Phaser presentation. Scenes draw the state and play events, and never work out rules. Every player-facing word is in `scenes/text.js`.
- **`game.js`** (glue): the only file that knows all layers. It runs the tick accumulator, checks keys and buttons with `canDo` and sends actions to `step`, hands each frame's events to the scenes and `sounds.js`, and reports score and game over to the engine. It knows nothing of visions.
- **`input.js`** (package root): the joystick, the held keys and the button hit test (12.5).
- **A storm look helper** (package root, outside `sim/`): the stripes and the gale worked out from the storm's wave phase, read by both the storm scene and `sounds.js` ([actions, state and events](https://github.com/factor5/nova-archive/issues/210) 2).
- **`sounds.js`** stays, reading the state and the frame's events (12.4).
- **`tuning.js`** (package root) keeps only look, input and sound values: the look-only numbers (night fade, the worm's night faintness, trail length, spray time, patch fade, the vision dots …), `JOY`, `btnR`, `joyDead`, `joyCurve` and `S`.

### 12.3 Time: fixed ticks and the vision's slow motion ([visions](https://github.com/factor5/nova-archive/issues/211), research [what the simulation must carry](https://github.com/factor5/nova-archive/issues/208))
- **As Long Tour:** the simulation moves only in fixed ticks of 1/60 s and never gets a `dt`; `game.js` adds the engine's `dt` to an accumulator and runs as many ticks as fit; pause and the test hook's `speed` change only how much `dt` reaches the accumulator, never the simulation. "Same run" means the same JavaScript engine.
- **The vision's slow-down is a rule in the simulation**, not the glue's clock. Every tick is 1/60 s of real time: the vision's own clock and the vision card's timer move a full tick; everything else (you, the worms, the storm and its cycle, spice, timers, the run's time) moves `scale/60`. The queries `timeScale(s)` and `visionDepth(s)` drive the haze, the drone and the sound dip. Chosen over slowing the glue's clock, which would step motion at 30 Hz at half speed: slow motion is a level rule and keeps today's smooth movement.
- **The worms' routes** come from the simulation's own worm step run on copies of the worms and of the worms' random stream, as today: no noise, the device and puddle as they are, no player, storm or spice; the ridden worm gets no route. The prediction takes the same scaled step sizes the real ticks will take, so with nothing new happening a route is exactly where the worms go.
- **Routes live in the state** as `vision.paths`, worked out in the tick that starts the vision (a vision during a vision replaces them), alongside `visionStarted`; cleared when the vision card starts or the run ends.
- Build note (PR 2): `vision.paths` holds, per worm, its head and then one point `{x, y, under}` per predicted tick (the scenes space the dots by `visionDot`); the ridden worm's entry is `null`. The prediction also follows the level's rising difficulty (`diff`), as the real ticks do. With nothing new happening (a calm storm, you silent) the worms land on their routes exactly, checked in `tests/sim/visions.test.js`.
- **Today's limits stay:** a route goes wrong when you make new noise, the device stops beating, you mount or dismount (both draw from the worms' stream), or the second worm surfaces (it has no route). Fixing any of them is a new idea for `POSTPONED.md`.

### 12.4 State, actions and events ([ticket](https://github.com/factor5/nova-archive/issues/210), research [what the simulation must carry](https://github.com/factor5/nova-archive/issues/208))
- **Actions:**
  - `{type: 'tick', move: {x, y, amount}}`: walking, noise, the worms, the storm, spice and every timer run inside it.
  - `pour`, `plant`, `mount`, `dismount`, `goOn`: as Long Tour's `pick`. `canDo(state, action)` says whether one can happen now, the glue sends it only then, and `step` throws otherwise. R sends `dismount` while riding, `mount` otherwise.
  - `{type: 'resize', w, h}`: **exactly as today**: positions scale across and down separately; rock sizes are not scaled, nothing is placed again, and the storm scales only when above 0. Scaling the rocks is postponed (`POSTPONED.md`).
- **Starting a run:** `newRun` applies the difficulty table `D`, starts at `level` (the playtest setting "Start at level"), lays the `tuning` overrides on top (an unknown key throws), and keeps the merged rule numbers in the state as `tuning`.
- **State** is plain data, copied on every tick (`step` never changes its input). It holds:
  - `w, h` (shorter side 360) and the merged `tuning`.
  - `mode`: `play` or `card`. In `card`, ticks run so the card's timer counts, and nothing else moves; `goOn` is allowed only once the card has shown for `cardSkipAfter`; the card ends by itself after its time. The engine's pause stops the ticks, so there is no `playing` flag.
  - the run's rule state: player, noise, worms, rocks, storm, spice and patch, flask and puddle, device, ride, vision, near misses, level and the card's timer.
  - **worms by index:** `worms[0]` is the first, `worms[1]` the second once it surfaces; a ride points at its worm with `ride.worm`.
  - two random streams: the rules' stream and the worms' own stream, each with its position as a separate number, so a copy follows the same turns the worms really take.
  - after death, `end: {by}`; every action then throws and `canDo` is false.
- **No look state and no look randomness in the simulation.** The dune lines, rock outlines and cracks, and the game-over shake use the scenes' own seeded randomness, so a seed lays out rocks, spice and worms differently from the KAPLAY build, with the rules unchanged. The scenes build the worm's trail from its positions each frame and start the near-miss sprays from `nearMiss`. `P.vx` and `P.vy` (unused) are dropped.
- **Queries:** derived values are read-only functions exported by `sim/` (`canRide`, `onRock`, `wavePhase`, `hearAt`, `target`, `night`, `faster`, `sharper`, `timeScale`, `visionDepth` …), used by the scenes, the glue and the tests, never stored in the state, so the Ride button can never show when the rules say no.
- **Drawn rule numbers come from the state's `tuning`** (the worm's size, the puddle and device radii, the silent ring `quietBelow`, the sink and warning-ring times …), so a difficulty or test override is drawn exactly as the rules use it: on Easy the silent ring is drawn at Easy's wider range.
- **Events** are one-off moments, past tense, carrying a worm index and positions, never words or distances: `spicePicked`, `patchPicked`, `patchAppeared`; `wormHunts` (heard you by your noise), `wormDived`, `wormRising`, `wormSurfaced` (the second worm too), `wormStuck`, `nearMiss`; `flaskTaken`, `poured`, `deviceTaken`, `planted`, `deviceBeat`, `deviceSwallowed`, `deviceEnded`; `stormGathers`, `stormSurges`, `visionStarted`; `mounted`, `rideWarned`, `dismounted` (by button or by time); `levelCleared`, `levelStarted`, `died {by}`. Build note (PR 1, keeping today's sounds): `deviceEnded` names how in `by` (`swallowed`, after `deviceSwallowed`; `time`; `storm`), so the sounds can keep today's silence after a swallow.
- Build note (PR 2): the card is `card: {t, last}` (seconds shown, seconds it lasts: `cardSeconds`, plus `cardPerNews` when the next level brings something new, `bringsNews(n)` for levels 2 to 10); `levelCleared {level}`, then `levelStarted {level, by}` with `by` `tap` (a `goOn`) or `time`. `dismounted` names `by` `button` or `time`. Beside `canRide(s)`, `rideable(s)` gives the index of the worm `mount` climbs onto (-1 if none). As in the KAPLAY game, the second worm takes its first step in the tick it surfaces: `wormSurfaced` carries where it came up (the worm keeps it as `sx`, `sy`), not where it is after that step.
- **How the glue uses events:** it collects them from every tick of a frame, in order, and hands that one list on. `spicePicked` and `patchPicked` become `onScore`; `died` becomes `onGameOver`, with the words from `scenes/text.js`.
- **Sounds:** `sounds.js` reads the worm rumbles, footsteps, storm buzz and vision drone from the state each frame, plus the frame's events, and works out distance and left/right from the player in the state. The gale comes from the storm look helper, and the input amount (`share`) from the glue's move.

### 12.5 Input ([buttons and card](https://github.com/factor5/nova-archive/issues/212))
- **The game's own listeners, as Long Tour:** the canvas's pointer events in CSS pixels and `window` key listeners; Phaser input is not used. `input.js` returns the shaped move (a unit direction `x, y` and `amount` 0 to 1, with the dead zone, curve and keyboard diagonals), as Long Tour's, and `destroy()` removes every listener.
- **Two fingers, as today (unlike Long Tour):** `input.js` hit-tests the buttons in its `pointerdown`; a touch on a button never starts the joystick; a tap on the vision card lands on the card, never on the canvas; a joystick finger held through the card stays held and steers again once the card goes. The joystick does **not** let go at the card.
- Build note (PR 1, as today): keys walk at `WALK` in `input.js` (0.34 of full speed, inside the silent ring) and run with Shift, as today.
- The joystick size (Settings) stays an input value; the silent ring and the hunting mark settings are drawing options for the scenes.

### 12.6 Drawing, HTML layer and look ([buttons and card](https://github.com/factor5/nova-archive/issues/212), research [drawing](https://github.com/factor5/nova-archive/issues/209))
- **The world** is drawn with Phaser `Graphics` on the engine's `fit()` camera; every part has a direct equivalent ([drawing](https://github.com/factor5/nova-archive/issues/209)): lines per segment (`lineBetween`) or a bevel join, `fillCircle`/`strokeCircle` for the worm, its trail and rings, `fillPoints`/`strokePoints` for rocks and the storm front, `Graphics.arc` for the device's shrinking arc, rows of small circles for the hunting mark's line and the vision routes.
- **Night** is a dark rectangle drawn first, or the camera background, not a camera filter (which would darken the rings and the HUD too). The worm's rim gets its night alpha by hand.
- **The vision haze** is 32 `fillRect` calls on the HUD camera, matching today's 8 steps; Phaser's round `Vignette` filter would change the look.
- **The game-over shake** is the game's own, from the scenes' seeded randomness.
- **HUD, joystick and the Pour, Plant, Ride and Dismount buttons:** Phaser, on a camera in CSS pixels (zoom = pixel ratio), text at the pixel ratio's resolution, `monospace`. The buttons use the same flask, device and worm-head drawings as the world, so each item's look lives in one place; they show and dim (on rock) as today and stay right-aligned at the bottom. Real HTML buttons were turned down: the icons would have had to be redrawn as SVG.
- **The vision card:** HTML in the engine's `layer`, like Long Tour's jump card: a dark backdrop, "LEVEL n CLEARED", the spice, the vision line and what comes next, words from `scenes/text.js`, styles in `frame.css` (scoped `.game-dune`). The shrinking bar is a CSS width set each tick; "Tap to continue" shows after `cardSkipAfter`. A `pointerdown` anywhere on the card goes on; keys keep a `window` listener with today's exceptions (the engine's keys, held keys repeating). Chosen for the phone's own text wrapping and sharp text.
- **Same look as today**, within renderer smoothing differences: stroke joins, rounder circles, and in-canvas text that may wrap a word differently.

### 12.7 Tests ([Node](https://github.com/factor5/nova-archive/issues/214), [browser](https://github.com/factor5/nova-archive/issues/213))
- **Node tests in `tests/sim/*.test.js`** (`node --test`, no new dependencies), as Long Tour, logic only and never tuning values (`../README.md` 9.1):
  - one file per rule area: start, noise, worms, rocks, diving, storm, spice and patches, water, device, two worms, visions, riding, levels and card, near misses, end and world; plus a `helpers.js` (`play`, `ticks`, `until`, `change`, `SEEDS`). Every state is built by the real simulation and then given a named `change`; numbers come from `sim/tuning.js`. What each file checks is listed in the [ticket](https://github.com/factor5/nova-archive/issues/214), point 2.
  - **no statistical tests** (dive timing, when patches appear, how surfacing spots spread); placement rules ("never on rock", "far from you") are "never" rules checked on every seed.
  - **Scripted player: a seeded spice seeker** with its own random stream outside the simulation: it heads for the nearest spice at a random speed with random detours, takes any action `canDo` allows with some chance, and taps `goOn` on the card. 20 seeds, two per starting level 1 to 10 (through `newRun`'s `level`), capped by ticks; a run need not end.
  - Build note (PR 2): heading straight for spice at a random speed, the seeker was taken by the worm within seconds on every seed, so its speeds lean inside the silent ring (now and then running or standing still), a hunting worm sends it to the nearest rock, and a surfaced worm close by makes it step away. It reaches the second worm, visions and rides (the test checks this), but no run reaches a level's target (quiet, it loses to the storm), so the card's rules are checked in `tests/sim/levels.test.js` instead. The whole Node suite takes about 4 s, so every invariant runs on every tick.
  - **Invariants, every tick:** JSON round-trip, `step` never changes its input, same seed and actions give the same run; `mode` is `play` or `card`; level, score and run time never go down; the player in bounds; at most 2 worms, the second only from level 7; no flask before level 6, device before 7, patch before 8, vision before 9, ride before 10; nothing moves in `card`; the storm never past its start; while riding you are on the ridden worm; `vision.paths` only during a vision; for every action `canDo` agrees with `step`. If the suite takes over about 10 s in CI, the round-trip and no-change checks run every 10th tick, and this section says so.
  - every word exists: `scenes/text.js` has the news for each level 2 to 10, the game-over words for each `died.by`, and every other line an event calls for.
  - `input.js` and the storm look helper get Node tests (gale 0 when steady and in a lull, rising during the warning, full in a surge).
- **Browser scenarios:** all 53 keep their ids and Gherkin text; only `tests/steps.js` changes. None moves down to Node, and there are no new ones (the HTML card is covered by GM-49 and GM-57).
  - **`test.tuning` is for rules only:** the glue passes it to `newRun`; a key not in `sim/tuning.js` throws. GM-71 stops setting `patchFade`, its only look key: the patch goes at `patchLast` whatever the fade.
  - **`__gameState()`** is the simulation state, plus the results of the queries the steps read under the queries' names, plus `buttons` (each `id`, `x`, `y`, `r`) and `view` in CSS pixels. No second test view: the steps move to the simulation's names (`mode`/`end` for `alive`, `worms[0]` for `worm`, a worm's own fields for `heard`/`under`/`stuck`).
  - `cardNext` leaves the state: GM-57, GM-58, GM-60 and GM-66 read the HTML card's text on the page.
  - **Speed stays 3** (3 ticks per drawn frame, about today's game time per frame), every step drives the page, `test.level` becomes `newRun`'s `level`, and `CLOCKED` stays `__gameState().t > 0`. Buttons are still pressed by position on the canvas; only the canvas locator changes if Phaser's differs.
  - **GM-76 checks the routes to rounding** (0.5 units instead of 15), since they are exact when nothing new happens.
  - A Node-built start state (`tests/start-state.mjs`) only if the build measures a scenario over the 60 s budget in CI.

### 12.8 Checks and docs
- The checks already handle a game with `sim/` (DI-17, DI-19 with its wall-clock and timer ban, the Node test run in `tools/check.sh`, CI, `tools/affected.py`, `bump.py`), as Long Tour's port showed.
- **Docs that list Spice Run under KAPLAY** change with the build: `../README.md` (the Phaser games), ADR 0001 (an update line), and `../../tests/README.md` (`CLOCKED`).
- **For the build to check:** CI time of the 53 scenarios on Phaser (a WebGL frame costs far more than a KAPLAY frame in the test browser); 12.7 says what to do if one passes 60 s.

### 12.9 Build plan and release ([ticket](https://github.com/factor5/nova-archive/issues/215))
Three pull requests, each on its own branch with its own version bump, each started with `/implement`. The split follows the Node test files (12.7).
1. **Core simulation** (built): `sim/` for start, noise, worms, rocks, diving, storm, spice and patches, water, device, near misses, end and world, with `sim/tuning.js`, `input.js` and their Node tests (`tests/sim/`); DI-19 already covered every game's `sim/`.
2. **The rest of the rules** (built): two worms, visions, riding, levels and card, with their Node tests and the spice seeker over 20 seeds.
3. **The Phaser build:** `scenes/`, the `game.js` glue, the storm look helper, `"renderer": "phaser"` in `game.json`, the HTML vision card and the moved scenario steps. It removes the KAPLAY code from the package.

**In between,** the KAPLAY game stays untouched: the simulation files are served but unused until the third PR, and the rule values sit in both tuning files (section 6). **Release** as Long Tour: the Phaser build merges as the released game, with no side-by-side switch, no `beta` and no checklist first. The author plays it after the merge, and anything wrong comes back as playtest notes (`/playtest-notes`).

Turned down: one simulation PR, a simulation PR per level group, re-wiring KAPLAY onto the simulation, `beta` during the port, and a baseline play of the KAPLAY build before the switch.

### 12.10 Changes to sections 1 to 11 when the build lands
- **1:** the files table gains `sim/`, `scenes/`, `input.js`, the storm look helper and the two tuning files; "Logic and drawing" is no longer one `game.js`.
- **3:** the vision card is HTML, not drawn in the canvas.
- **6:** the rule values and `D` are in `sim/tuning.js`; look, input and sound values stay in `tuning.js`.
- **8:** the test notes (the steps' state names, GM-71, GM-76, the Node tests) change.
- **12:** becomes the current-state architecture, as Long Tour's section 10.
