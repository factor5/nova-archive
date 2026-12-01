# Spice Run (*Dune*)

The pilot book game. This folder is its self-contained package. General rules and the process are in [`../README.md`](../README.md); the engine contract is in [`../engine/README.md`](../engine/README.md).

## 1. Overview
| | |
|---|---|
| Book | *Dune*, Frank Herbert (`dune--frank-herbert`; Hugo 1966, Nebula 1965) |
| Game | Spice Run, top-down survival, a score run in levels (section 4, [`levels-spec.md`](levels-spec.md)) |
| Slug | `dune` |
| Status | released (passed the success test, 2026-11-28) |
| Identity and text | `game.json` |
| Logic and drawing | `game.js` |
| Tuning | `tuning.js` (`C` for the game, `D` for difficulty, `JOY` for joystick sizes, `S` for sound levels) |
| Settings | Difficulty, joystick size, silent ring (section 11) |
| Sound and vibration | `sounds.js` (section 9) |
| Frame | `frame.css` |
| Tests | `tests/dune.feature`, `tests/steps_dune.py` (section 8) |

## 2. Plot moments (approved by the author, 2026-11-28)
Drafted from the Wikipedia plot section of *Dune* (novel) in our own words; no names, generic terms for places and peoples ("the desert planet", "the desert people").

**Source quality:** the plot section is complete (about 8,500 characters) but focused on politics. Sandworms guarding spice, the escape into a sandstorm and spice visions are covered. "Walking without rhythm" is supported only indirectly (a song reference in the article's Cultural influence section); the author confirmed it fits the book. Thumpers, stillsuits and spice blows are not on the page.

| # | Moment | Use in the game |
|---|---|---|
| 1 | After a betrayal, the heir of a noble house and his mother flee into the open desert; a sandstorm hides them from their pursuers. | Intro line: why the storm is behind you |
| 2 | In the deep desert spice is concentrated enough to bring visions; it is the most valuable substance there is. | What you collect; later maybe "vision" lines at score milestones |
| 3 | Giant sandworms make harvesting spice deadly. | The worm; game-over "Taken by the worm" |
| 4 | Desert people walk without rhythm so the worm does not sense them. | The noise rule; the worm tip |
| 5 | The desert people take the fugitives in; in the end they ride giant sandworms into battle. | Not yet. The core loop has stuck, so riding the worm is now a candidate (section 10, idea 4) |

## 3. Text in the game
In `game.json` (`intro`, `help`, `tips`; the score is labelled "Spice" via `scoreLabel`).

- **Intro** (start screen, from moments 1 and 3): "Betrayed and hunted, you have fled into the deep desert. The storm that hid you is still at your back, and something vast moves under the sand."
- **How to play** (start screen): drag anywhere to move (keyboard: arrows or WASD, Shift to run); the further you drag, the faster and louder you are; noise draws the worm; the storm moves in from the top and spice pushes it back; "The worm cannot go onto rock: on rock you are safe from it." (approved by the author, 2026-11-30); "Collect the spice target to clear a level; each level brings something new."
- **Vision card** (between levels, drawn in the canvas, in `game.js`): "LEVEL N CLEARED", "Spice: n" (the run's total), one vision line, the name of what comes next ("Night falls" before level 2, "The worm dives" before level 3, "Night, and the worm dives while it hunts" before level 4, "The worm is faster now" before level 5, "A flask of water; the worm listens closer" before level 6; approved by the author, 2026-11-30; "Two worms now" before level 7, a draft for the author's approval; before that "Rocks ahead" and "Night and rocks"), and "Tap to continue". Vision lines (approved by the author, 2026-11-29), one after each level, then round again from level 5:
  1. (moment 2) "The spice is thick here. For a moment you see the desert ahead as if you had already crossed it."
  2. (moment 1) "Dawn. Somewhere behind the storm, the ones who betrayed you are still searching."
  3. (moment 5) "In a vision you glimpse riders on the backs of the great worms."
  4. (moment 4) "The desert people walk without rhythm. The sand carries no sound of them."
- **HUD** (top right of the play area): "Level 2 · 5/12" (the level, its spice so far and its target).
- **Under the noise meter:** "noise"; "NOISE: LOUD, the worm hears you" while it hears you; "Worm searching where it heard you" while it is still hunting after you went quiet; "The worm is under the sand" while it is under and neither hears you nor searches.
- **Game over:** "Reached level N" under the score.
- **Tips** (game-over screen, one per way of losing):
  - *Taken by the worm* (moment 4): "Tip: the desert people walk without rhythm. Slow, soft steps do not carry through the sand, so stay inside the inner ring when the worm is near."
  - *Lost in the storm*: "Tip: every spice you gather pushes the storm back. Creeping keeps you safe from the worm, but not from the storm."

The plan was one tip line; there is one per way of losing because each needs different advice.

## 4. Design sheet
- **Goal:** collect as much spice as possible before being caught, clearing level after level.
- **Core tension (greed vs noise):** moving fast makes noise, and noise draws the sandworm. Moving slowly is quiet, but the storm closes in, so you cannot just creep.
- **World:** the shorter side of the play area is always 360 units, so the game feels the same on any screen. Turning the phone scales every position with the screen.
- **Controls (touch):** a floating joystick. Put a thumb down anywhere and drag; how far you drag sets speed, and speed is noise. Full speed at 110 px of drag (about 18 mm on the reference phone), nothing within 8 px, and a curved response (speed = drag^1.6), so the silent walking range is about 60 px (about 10 mm). An inner ring on the joystick marks the silent range. Once the thumb passes the edge, the base follows it, so changing direction is immediate.
- **Controls (keyboard):** arrow keys or WASD walk silently; hold Shift to run.
- **Noise:** rises quickly with speed and fades slowly; silent below 35% of full speed. Above the hearing level the meter turns dark and reads "NOISE: LOUD, the worm hears you".
- **Worm:** surfaces at a random point on the left, right or bottom edge each run (never the top, where the storm is), at least 140 units from you where possible, heading inward. Roams at 35 units/s. When it hears you it heads for the place it last heard you, hunting at 58, up to 105 at full noise (you run at 140). It speeds up gradually (40 units/s per second) and turns at a limited rate, so a sidestep can save you. When it reaches the last place it heard you and hears nothing, it goes back to roaming. While it hunts, that place can be marked on the sand (a ring with a cross, and a dotted line from the worm's head to it; the Hunting mark setting, section 11, on Easy by default): while you are loud the mark sits on you, once you go quiet it stays behind, so you can see whether you have slipped away from it.
- **Storm:** a band that moves in from the top and speeds up with difficulty. Each spice pushes it back 28 units.
- **Spice:** 4 on the sand at a time, a new one shortly after each pickup, never right next to you, never inside the storm.
- **Levels:** a level ends when you collect its spice target: 8, 12, 16, then 20 for each level after. A vision card makes the break (the run's clock is stopped: nothing moves); it stays 8 s (+3 s when it names something new), and a tap or key goes on after 0.6 s. The next level starts with the storm back at its start, the worm resurfacing at an edge away from you, new spice and no noise; you stay where you are. Pause, the background and Back to book work during the card as at any other time. Rocks lie on the sand in every level; new things per level (night in level 2, diving in level 3, night and diving while it hunts from level 4, a faster hunting worm from level 5, water and sharper hearing from level 6, a second worm from level 7) are described below ([`levels-spec.md`](levels-spec.md)).
- **Night** (level 2, and from level 4 on): the sand darkens to a deep blue-grey over 1.5 s at the start of the level (at once with reduced motion), never mid-level; level 3 is day again. The player, the spice and the noise meter keep their colours; the dune lines, the HUD text and the joystick turn pale, and the noise meter's background brightens. The worm's body and sand ridge are drawn 55% fainter, but its rings turn pale and stay as clear as by day, and its sound is unchanged, so danger never depends on sight alone.
- **Rocks** (every level since the diving task, 2026-11-30: the author wants them as a refuge that makes the game easier; before that level 3 and from level 4 on): one to three patches of rock (radius 22 to 38) placed at the start of the level, never in the storm, under you, where the worm surfaces or under spice, with room for the worm to pass between them and the edges; new spice never grows on rock. The worm cannot go onto rock: it steers round any rock in its way (it sees one 70 units ahead) and slides along the edge if its turn is too wide. Standing on rock is safe from the worm: while it hunts you there it circles close by, and if you go quiet it gives up once it is as close as the rock lets it get. The storm still comes, so you cannot wait there. Drawn as grey stone with a dark edge, a lighter facet and cracks; at night darker stone with a pale edge, so they stay clearly unlike the sand.
- **Diving** (level 3 while it roams; from level 4 also while it hunts; [`levels-spec.md`](levels-spec.md) 2.7): every 7 to 12 s above the sand the worm dives. It sinks out of sight over 0.5 s, harmless from the moment it starts to sink, and stays under 3 to 5 s. A roaming worm heads somewhere new as it goes under. In level 3 it waits to dive until it stops hunting; if it hears you while under, it comes up once it is within 90 units of where it heard you. Under the sand it moves, hears and steers round rocks as above, but cannot take you; nothing of it shows (since playtest Levels 5) except a small wave that rises above its head every 1.6 s for 0.5 s, a short arc curving the way it is heading, and the hunting mark loses its dotted line; you hear its rumble at 55% and its growl at 30%. It never comes up within 70 units of you or on rock: first a ring on the sand closes in on the place for 1.2 s while it holds still, and if you step into the ring it stays under 0.8 s longer.
- **Two worms** (level 7 on; [`levels-spec.md`](levels-spec.md) 2.10): 15 s into the level a second worm surfaces at an edge as far as it can from you and from the first worm. It roams, hunts, dives, steers round rocks and falls into the puddle like the first, each hearing you on its own, but moves at 0.9× the first worm's speeds and speed-up, and its rumble and growl are deeper (0.72× the pitch), so the two are told apart by ear. It goes when the level ends. The line under the noise meter says stuck or searching if either worm is, and "under the sand" only while both are.
- **Lose:** the worm reaches you ("Taken by the worm"), or the storm covers you ("Lost in the storm").
- **Score:** spice collected over the whole run (all levels). Best score kept locally, per run and per difficulty; no best per level.
- **Difficulty** (worm speed and turning, storm speed): each level starts a step harder (+0.15) and rises a little within the level (+0.2 over its first 60 s), up to 1.8×. Level 1 runs 1 to 1.2×, level 2 1.15 to 1.35×, level 3 1.3 to 1.5×. (Before levels it rose with time over the whole run, 1 to 1.8× over 2 minutes.) From level 5 difficulty keeps rising in a new way each level (`levels-spec.md` 2.8): in level 5 the hunting worm is 1.15× faster, and speeds up 1.15× faster after hearing you, on top of the above; roaming is unchanged. Easy and Hard take the same step. From level 6 it also hears you at 0.8× the hearing level (the mark on the noise meter moves with it).
- **Feedback:** level and spice target at the top right; noise meter with a hearing-level mark and a line on what the worm is doing; rings around the worm's head (one slow ring while roaming, three faster, thicker rings while hunting); the mark where it last heard you, while it hunts (if the Hunting mark setting shows it); a ridge of sand trailing the worm; a striped storm band with a ragged front.
- **Art:** shapes on a sand palette. Danger is shown by shape and motion, not only colour (rings, stripes, the LOUD label). No screen shake with reduced motion.

## 5. Decorative frame
`frame.css`, loaded only when the game opens. CSS and inline SVG only.
- Palette: dark rust, spice orange, gold and sand.
- Top bar: a banner with a gold rule and a dune-wave edge; the title in serif capitals between spice diamonds.
- Play area: a diamond-chain border (gold diamonds with spice centres on dark rust), a gold inner rule, and an eight-point star in each corner.
- Panels: parchment with a gold and rust double rule, three spice diamonds above the title, rust buttons.

## 6. Tuning
All values are in `tuning.js` (world units and seconds; joystick values in screen pixels).

| Area | Values |
|---|---|
| Player | `maxSpeed` 140, `quietBelow` 0.35 |
| Noise | `noiseUp` 2.5, `noiseDown` 0.6, `hearAt` 0.3 |
| Worm | `wormRoam` 35, `wormHunt` 58, `wormHuntLoud` 47, `wormAccel` 40, `wormBrake` 80, `wormTurn` 2.2, `wormStartAway` 140 |
| Storm | `stormSpeed` 9, `stormPush` 28 |
| Spice | `spiceCount` 4, `pickup` 15, `respawn` 0.6 |
| Difficulty | `maxDiff` 1.8; `rampSeconds` 120 retired with levels |
| Levels | `targets` 8, 12, 16, 20 (the last repeats), `levelStep` 0.15, `levelRamp` 0.2, `levelRampSeconds` 60: first guesses, aim: an average Normal run reaches level 3 to 4 in 2 to 5 minutes |
| Vision card | `cardSeconds` 8 (was 4, as Icebreaker's grid card, until playtest Levels 1), `cardPerNews` 3, `cardSkipAfter` 0.6 |
| Night | `nightFade` 1.5 (seconds for night to fall), `nightFaint` 0.55 (how much fainter the worm's body and ridge are at night) |
| Rocks | `rockMin` 22, `rockMax` 38 (radius of each patch), `rockLook` 70 (how far ahead the worm sees a rock in its way): first guesses |
| Diving | `diveEvery` 7 to 12 s, `diveFor` 3 to 5 s, `diveSink` 0.5, `surfaceWarn` 1.2, `surfaceAway` 70, `surfaceNear` 90, `waveEvery` 1.6, `waveShow` 0.5 (the wave above it while under, playtest Levels 5); sound `underGain` 0.55, `underGrowl` 0.3, `diveGain` 0.12, `riseGain` 0.2, `riseVibrate` 200: first guesses |
| Harder levels | `wormFaster` 1.15 (from level 5: hunt speed, its loud part and its speed-up; a factor, so every difficulty takes the same step): first guess |
| Water | `hearSharper` 0.8 (level 6 on), `flaskR` 7, `pourTap` 0.3, `puddleR` 24, `puddleLast` 12, `wormStuck` 3; sound `waterGain` 0.14: first guesses |
| Two worms | `worm2At` 15 (seconds into level 7 and on before the second worm surfaces), `worm2Slow` 0.9 (its speeds and speed-up as a share of the first's); sound `worm2Deep` 0.72 (its rumble and growl that much lower): first guesses |
| Joystick | `joyR` 110 (Settings: Small 85, Normal 110, Large 140), `joyDead` 8, `joyCurve` 1.6 |
| Difficulty (`D`) | Normal is the values above. Easy: `quietBelow` 0.45, `hearAt` 0.4, `wormRoam` 28, `wormHunt` 42, `wormHuntLoud` 30, `wormAccel` 25, `wormTurn` 1.8, `stormSpeed` 6, `stormPush` 32, `maxDiff` 1.4 (playtest 1), `levelStep` 0.2, so level 1 runs 1 to 1.2× and level 2 1.2 to 1.4×, close to the approved Easy (1 to 1.4× over its first minute). Hard: `wormHunt` 66, `wormHuntLoud` 56, `wormAccel` 50, `stormSpeed` 11, `maxDiff` 2.1, `levelStep` 0.2, `levelRamp` 0.25. Hard is still a first guess |

## 7. Playtest log
| Round | Feedback | Change | PR |
|---|---|---|---|
| 1 | "The touch control is too unresponsive; it's almost impossible to move slow." | Joystick radius 60 → 110 px, dead zone, curved response (silent range about 3.5 → 10 mm); base follows the thumb; inner ring | #12 |
| 2 | "The worm starts moving too fast when it detects me." | Hunt speed 70–130 → 58–105; gradual speed-up instead of a jump | #13 |
| — | "It feels OK now." Stop rule passed. | Intro line and tips; decorative frame; turning the phone mid-run fixed | #14 |
| — | "I need some sound." | Sound effects and vibration (section 9), mute and vibration switches | #16 |
| — | "The worm always appears from the same place at the bottom." | It surfaces at a random point on the left, right or bottom edge, away from you | #17 |
| Easy 1 | "Even on Easy I barely survive to 10 spice." (2026-11-29) | Easy only, Normal unchanged. A rough simulation (silent walking straight to the nearest spice, no worm) showed the storm alone is survivable on every difficulty, so the worm is what ends Easy runs. Easy now: silent up to 45% of full speed (was 35%), the worm hears from 0.4 (was 0.3), roams at 28 (35), hunts at 42 to 72 (50 to 88), speeds up and turns more slowly (easier to sidestep); the storm moves at 6 (7), each spice pushes it back 32 (28), difficulty rises more slowly to 1.4×. Then: "It's much better now" (2026-11-29) | #29 |
| Levels 1 | (spec agreed 2026-11-29, `levels-spec.md` task 1) | Levels with spice targets, the vision card, the level in the HUD, "Reached level N" on the game-over screen; difficulty per level instead of over the whole run | #30 |
| Levels 2 | "Playing feels OK." "Increase the card time by 4 s." "It's not clear whether the worm will stop chasing me when I stop making noise; sometimes it stops, sometimes not." (2026-11-30) | The vision card stays 8 s (was 4), +3 s when it names something new. While the worm hunts, the place it last heard you is marked on the sand with a dotted line from its head, its rings pulse faster and thicker, and the line under the noise meter says "Worm searching where it heard you" after you go quiet. Night in level 2 and from level 4 on (`levels-spec.md` task 2) | #31 |
| Levels 3 | "It works nicely." The mark and the dotted line should be a setting: on by default on Easy, off on Normal unless turned on (2026-11-30) | New setting Hunting mark: Auto (on for Easy, off for Normal and Hard), On, Off. The faster rings and the line under the noise meter stay on for everyone | #32 |
| Levels 4 | (`levels-spec.md` task 3) | Rocks in level 3 and from level 4 on: the worm cannot go onto them, so standing on rock is safe from it | #33 |
| Levels 5 | "The idea for the rocks was not raising the difficulty but the opposite; I prefer to have them from level 1." (2026-11-30, spec Q&A for diving) | Rocks in every level. The worm dives: in level 3 while it roams, from level 4 also while it hunts (`levels-spec.md` task 4) | #34 |
| Levels 6 | "The worm's visibility while it dives should be minimal: just a little wave appearing above the worm on some interval, curving toward its direction; the rest of the time completely invisible, except the sound, which should remain as is." (2026-11-30) | Under the sand nothing of the worm shows (no ridge, bow wave or rings) except a small arc above its head every 1.6 s for 0.5 s, curving the way it heads; the hunting mark keeps its ring and cross but not the dotted line from the worm. Sound unchanged | #35 |
| Levels 7 | "The idea is to increase the difficulty by using different approaches, so write them as ideas in the doc; keep rising and decide for each next level." Same step for Easy, Normal and Hard; card name "The worm is faster now" (2026-11-30, spec Q&A for task 5) | From level 5 the hunting worm is 1.15× faster and speeds up 1.15× faster; ideas for the steps after level 5 in `levels-spec.md` 2.8 (`levels-spec.md` task 5) | #37 |
| Levels 8 | Water: a flask on the sand, one per level, no carry-over; poured as a puddle trap where the worm stays surfaced and stuck, which later could lead to riding it; harder step: sharper hearing; card name "A flask of water; the worm listens closer" (2026-11-30, spec Q&A for task 6) | From level 6 a flask of water per level: tap (Space) to pour a puddle; a surfaced worm that reaches it is stuck for 3 s, harmless; the worm hears you at 0.8× the hearing level (`levels-spec.md` task 6) | #38 |
| Levels 9 | Level 7: both worms hunt by noise; the second surfaces about 15 s in, far from you and the first, a little slower, its rumble deeper; the device draws both; two buttons on screen; no extra harder step; two PRs, the second worm first (2026-11-30, spec Q&A for task 7) | From level 7 a second worm surfaces 15 s into the level, at 0.9× the speed, with a deeper rumble and growl; card name draft "Two worms now" (`levels-spec.md` task 7 part 1). The noise device follows in part 2 | #39 |
| — | "Before task 7 part 2 I need a way to start the game on a particular level, like a test mode, so I can play and validate easily." A Settings row, shown only with a testing switch, and no best score for such runs (2026-11-30) | Playtest tools: a switch on the About page shows a Start at level setting (1 to 7); a run started above level 1 saves no best score and says so (section 11) | #40 |

## 8. Game-specific tests
In `tests/dune.feature` (the shared shell is covered by `tests/features/13-games.feature` at the repo root):
- GM-09: the keyboard moves the player.
- GM-10: dragging moves the player, and a long drag makes noise.
- GM-11: a full run (fixed seed, 3× speed) collects spice, ends, and keeps the best score.
- GM-16: changing direction after a long drag is immediate (the base follows the thumb).
- GM-18: turning the phone mid-run keeps the game going.
- GM-22: a full run plays its key sounds (start, footsteps, spice, the ending, new best) and vibrates (spice, the ending, new best). Only that each moment fires; how it sounds is for the playtest.
- GM-45: choosing Hard is kept, the run plays on Hard, and its best score is kept separately ("Best: Hard n" on the book page).
- GM-46: a difficulty chosen while paused starts with the next run.
- GM-47: joystick size and the silent ring reach the game.
- GM-49: reaching a level's spice target shows the vision card with the run's clock stopped; a tap on it starts level 2 with the storm back at its start (through the test hook the level tests set one spice per level and a worm that stays still, so no target is assumed and the worm cannot end the run by chance).
- GM-50: the game-over screen names the level reached.
- GM-51: level 2 is played at night, level 3 by day (same test-hook settings as GM-49). How night looks and reads is for the playtest.
- GM-53: from level 1 rocks lie on the sand, away from the spice and from where the worm surfaced; walking onto a rock while the worm hunts you, it never goes onto a rock, comes round to yours, and you stay alive; the worm never dives in level 1 (through the test hook the worm always hears you and would dive soon and often where diving is on, and the storm stands still, so the checks are the rock rules, not tuning).
- GM-54: in level 3 a roaming worm dives and comes up behind the warning ring, away from you and never on rock.
- GM-55: in level 3 a hunting worm does not dive.
- GM-56: from level 4 a hunting worm dives, passes under you, and does not take you while under (GM-54 to GM-56 through the test hook: the run starts at that level, the worm dives soon and often, the storm stands still).
- GM-57: starting at level 4 the worm is the usual one, the card names "The worm is faster now", and level 5 has the faster worm (one spice per level, a still worm: the check is the level switch, not the speed).
- GM-58: starting at level 5 there is no water and the usual hearing, the card names "A flask of water; the worm listens closer", and level 6 has a flask (not on rock) and the sharper hearing.
- GM-59: in level 6 you pick up the flask, a tap pours a puddle where you stand, and a hunting worm that reaches it is stuck above the sand without taking you (the worm always hears you and never dives, the storm stands still).
- GM-60: starting at level 6 there is one worm, the card names "Two worms now", level 7 starts with one worm, and a second comes, away from you and from the first (through the test hook it comes after 3 s and the worms stay still).
- GM-61: in level 7 both worms hunt you by your noise and neither goes onto rock while you stand on one (the worms always hear you and never dive, the second comes at once, the storm stands still).
- GM-62: with the playtest tools on, Settings offers Start at level; a run started at level 4 is in level 4, and its game-over screen says the best score is not saved, and none is kept.
- GM-63: with the playtest tools on, the settings panel (seven rows) still fits a phone in portrait and landscape.
- GM-52: the Hunting mark setting reaches the game: off on Normal and on on Easy with Auto (the default), and on on Normal when set to On.
- GM-48: the settings panel (Spice Run has the most rows) fits a phone in portrait and landscape without scrolling.
- GM-14 (manual): the playtest checklist on the phone.

## 9. Sound and vibration
Sound effects only, no music. Everything is made in code (`sounds.js`, on the engine's audio service); no sound files. Levels and ranges are `S` in `tuning.js`: first guesses, to be balanced in the playtest. Phone speakers play little below about 150 Hz, so the low sounds carry their weight in the harmonics above that.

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
| Spice | A short bright chime | Tiny tick |
| Water | Picking up the flask: a short slosh and a clink. Pouring: a falling splash. The worm stuck in the puddle: a wavering growl and a long splash | Tiny tick; a tick; a stutter of short pulses |
| Level cleared | The worm and the storm fall quiet under the vision card; a rising chime | Double tick |
| Taken by the worm | Roar and crunch, then silence | Long buzz |
| Lost in the storm | The wind howls up, then fades | Building pattern |

The engine adds the sounds every game shares (button clicks, pause and resume, Start and Play again, the new-best cue during a run and the flourish on the game-over screen) and the settings: a sound button in the top bar (or **M**), and "Vibration: on/off" on the start and pause screens. See `../engine/README.md`.


## 10. Improvement ideas (not committed)
Collected 2026-11-29, after the game passed the success test, so the core-loop-only rule (main spec 9.3) no longer holds it back. The main spec limits still apply: runs of 2 to 5 minutes, sound effects only, new text drawn from a plot moment and approved by the author (section 2). Each idea would be its own PR with a playtest round, and get its row in the playtest log.

### 10.1 Ideas
| # | Idea | From | What it adds | Notes |
|---|---|---|---|---|
| 1 | **Spice visions.** At spice milestones a short vision: a dotted line shows where the worm will head next for a few seconds, with one line of story text. | Claude (moment 2) | A reward for scoring; gives the run stages | Already planned in section 2. Cheap. |
| 2 | **Spice that pays for risk.** Spice grows in value the longer it lies on the sand, or rare rich patches (3 to 5 together) appear far away or near the worm's path. | Claude | Makes greed vs noise a decision on every pickup, not just on how fast to walk | Spice blows are not on the plot page: the author decides whether they fit the book, as with walking without rhythm. |
| 3 | **Something new after 2 minutes.** (planned: two worms in level 7, storm waves in level 8, `levels-spec.md` tasks 7 and 8) A second worm after about 25 spice, or the storm comes in waves instead of a steady crawl. | Claude | Difficulty stops rising at 2 minutes (`rampSeconds`), so long runs flatten out | Overlaps with levels (10.1 #10). |
| 4 | **Ride the worm.** When the worm surfaces next to you while you are silent, a quick tap mounts it. You steer it for a few seconds, sweeping up spice, then it dives and you are on foot again. | Claude (moment 5) | The big twist; turns the hunter into a reward | Largest build and hardest to tune. Best after 1 to 3 have been played. |
| 5 | **Polish.** A sand ripple just before the worm surfaces; near-miss feedback (sound and vibration when it barely misses); a stats line on the game-over screen (time survived, peak noise, near misses). | Claude | Fairer surprises, more tension, a reason to replay | Small, can ship together. |
| 6 | **Water harms the worm.** (built, `levels-spec.md` task 6: a flask poured as a puddle trap; the author decided it fits, 2026-11-30) Water drops or a water flask on the sand. Using it (or dropping it in the worm's path) slows or stops the worm for a while. | Author | A defensive tool, and a second choice beside spice: carry water or grab spice | Check the plot page first: if water as poison to the worm is not there, the author decides whether it fits, as with idea 2. Generic wording, no book terms. Needs a limit (one at a time, rare) so it does not remove the danger. |
| 7 | **The worm dives.** (built, `levels-spec.md` task 4) From time to time it goes under the sand for a while and can change direction while hidden, then surfaces somewhere new. | Author | Uncertainty: you cannot just watch it and keep away | Must stay fair: show a faint moving ripple or let the rumble (section 9, panned toward it) carry where it is, and telegraph the surfacing (idea 5's ripple). The worm should not surface right on top of you without warning. |
| 8 | **Day and night.** The light cycles; at night the worm is harder to see. | Author | A change of rhythm inside a run; at night you play by sound and by the noise meter | Danger must not depend on sight alone (section 4, Art): at night the worm's rings, its ridge of sand and its sound still show it, only fainter. Darken the sand palette, not the whole screen, so the player and spice stay readable. Pairs with idea 7. |
| 9 | **Rhythm-based noise.** Noise depends on keeping an irregular step, as in the book, not just on speed. | Claude | Closer to moment 4 | **Not recommended:** it makes the touch control harder to judge, and that control took two playtest rounds to get right. Kept here so it is not proposed again. |
| 10 | **Levels.** Each level ends after a set time or a set amount of spice, then the next starts harder or with something new. | Author | Goals within a run, a sense of progress, a natural place for new features | See 10.2 for how it could fit the 2 to 5 minute run. |
| 11 | **Rocks.** (built, `levels-spec.md` task 3, in every level since task 4; the author confirmed it fits the book, 2026-11-30) One to three patches of rock on the sand. The worm cannot go onto rock, so standing on it is safe from the worm. | Author (2026-11-29) | A refuge to run for, and a reason to take risks near it; the worm has to go around rocks, so they shape its path | In the book the worm cannot reach people on rock; check it against the plot page, and if it is not there the author decides whether it fits (as with ideas 2 and 6). Keep it a refuge, not a fortress: no spice on rock, and the storm still comes, so you cannot wait there; the worm circles close by while it hunts you. Rocks never sit in the storm or where the worm surfaces, and are drawn as hard shapes with a dark edge, clearly different from sand. Pairs with diving (#7): a diving worm cannot surface under rock. |
| 12 | **A noise device.** (planned for level 7, `levels-spec.md` task 7) Once per level you find a device (for example among the rocks). Planted on the sand, it beats out a rhythm for a while, which draws the worm more strongly than your steps, so you can run (and make noise) freely. When the worm reaches it, it swallows the device, and from then on your own noise counts again. | Author (2026-11-30) | A tool you choose when to use: buy a safe sprint to far spice, or pull the worm off you when it is close. The opposite of walking without rhythm (moment 4): rhythm is what calls the worm | **Decided (author, 2026-11-30):** it fits the book (generic wording, no book term). Comes after rocks (task 3) and is found among them, one per level; an unused device does not carry over, so each level you find a new one. Planted with a quick tap without dragging (Space on a keyboard). It beats for 8 s (tuning). While it beats the worm heads for it and ignores your noise (from the idea as described), though touching the worm still ends the run. Still open, for the spec Q&A when its turn comes: what happens if the 8 s run out before the worm arrives (it goes back to hunting by your noise, first guess). Must stay readable: the device drawn with its own pulsing rings and a shrinking timer, a carried device shown in the HUD, the hunting mark moving to the device, its own rhythmic thump sound (and the worm's growl as it swallows it). Tests: picking it up, planting it, the worm heading for it while you are loud, the device gone once the worm reaches it; no tuning values. |

### 10.2 How the ideas could fit together
The level plan below is agreed and turned into a spec and tasks in [`levels-spec.md`](levels-spec.md) (2026-11-29).

Levels (#10) can be the frame for the others, as stages within one run rather than separate games from a menu, so a run still lasts 2 to 5 minutes and the score stays "spice collected":

| Level | Goal (spice or time) | New |
|---|---|---|
| 1 | 8 spice | Rocks (#11) (**done**; first planned for level 3, moved to level 1 in task 4) |
| 2 | 12 spice | Night falls (#8) (**done**) |
| 3 | 16 spice | The worm dives while it roams (#7) (**done**) |
| 4 | 20 spice | Night, and the worm dives also while it hunts (**done**) |
| 5 | 20 spice | The hunting worm is faster (**done**, `levels-spec.md` task 5); from here difficulty rises in a new way each level (`levels-spec.md` 2.8) |
| 6 | 20 spice | A flask of water to pour as a trap (#6), and the worm hears you sooner (**done**, `levels-spec.md` task 6) |
| 7 | 20 spice | Two worms (#3) (**done**, `levels-spec.md` task 7 part 1), and the noise device (#12) (planned, task 7 part 2) |
| 8 and on | 20 spice each | Storm waves (#3) (planned, task 8) |

Levels 5 to 8 were planned by the author on 2026-11-30 (`levels-spec.md` 1.2). The first three questions below were answered on 2026-11-29 (`levels-spec.md` section 1); the fourth, starting from a level you have reached, was not taken up.

Between levels a short vision (#1) makes the break and gives the story line. The worm ride (#4) could be the reward for clearing a level, or a late-run event. Open questions for the author: does a level end on spice or time; does the storm reset between levels; is the best score per run or per level; can you start from a level you have reached (that would be the first menu)?

### 10.3 Order
Done: levels (#10), night (#8), rocks (#11), diving (#7), a faster worm in level 5, water (#6) in level 6; the vision card between levels covers most of spice visions (#1).

Planned (author, 2026-11-30, `levels-spec.md` tasks 5 to 8):
1. Level 5: a faster worm (**done**; each later level also picks a harder step from the ideas in `levels-spec.md` 2.8).
2. Level 6: water (#6) and sharper hearing (**done**).
3. Level 7: two worms (#3) and the noise device (#12).
4. Level 8: storm waves (#3).

After that, in this order unless the author picks otherwise:
5. Rich patches (#2): needs the author's book-fit decision.
6. Polish (#5): near-miss feedback and a stats line on the game-over screen (the surfacing warning is done with the ring).
7. Visions at milestones showing where the worm heads next (#1).
8. Ride the worm (#4): the largest build, last.

Not recommended: rhythm-based noise (#9).

## 11. Settings
Added 2026-11-29 with the Settings panel for all games (main spec 4.8). Normal is the approved tuning; Easy and Hard are first guesses for the next playtest.

| Setting | Choices | Default | What it changes |
|---|---|---|---|
| Difficulty | Easy, Normal, Hard | Normal | How fast the worm hunts and speeds up, how fast the storm moves, and how hard the game gets over time (`D` in `tuning.js`) |
| Joystick size | Small, Normal, Large | Normal | How far you drag for full speed: 85, 110 or 140 px. A larger joystick gives more room for slow, silent walking |
| Silent ring | On, Off | On | Shows or hides the inner ring on the joystick that marks the silent range |
| Hunting mark | Auto, On, Off | Auto | Shows or hides the mark where the hunting worm last heard you, and the dotted line from its head to it. Auto: on for Easy, off for Normal and Hard (added 2026-11-30, playtest Levels 3) |
| Start at level | 1 to 7 | 1 | Playtest setting, shown only with **Playtest tools in games** on (About page): the run starts at that level, so a later level can be tested without playing up to it. A run started above level 1 saves no best score (added 2026-11-30, before task 7 part 2) |

Difficulty and options apply from the next run; best scores are kept per difficulty.

