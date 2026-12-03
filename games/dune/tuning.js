/* Spice Run tuning: all in world units and seconds (joystick values in screen pixels). Changed after playtests;
   current values and their history are in README.md (Tuning, Playtest log). Not covered by automated tests on purpose. */
export const C={
  side:360, playerR:9, maxSpeed:140, quietBelow:0.35,
  noiseUp:2.5, noiseDown:0.6, hearAt:0.3,
  wormR:13, wormRoam:35, wormHunt:58, wormHuntLoud:47, wormTurn:2.2, wormLen:16,
  wormStartAway:140,   // the worm surfaces on the left, right or bottom edge, at least this far from you when possible
  wormAccel:40, wormBrake:80,   // the worm speeds up gradually when it hears you (units/s per second), slows down faster
  stormSpeed:9, stormPush:28, stormStart:-20,
  spiceCount:4, spiceR:6, pickup:15, respawn:0.6,
  maxDiff:1.8,
  // levels (levels-spec.md): spice to collect in each level (the last one repeats); each level starts levelStep harder
  // and rises levelRamp over its first levelRampSeconds, never above maxDiff
  targets:[8,12,16,20], levelStep:0.15, levelRamp:0.2, levelRampSeconds:60,
  cardSeconds:8, cardPerNews:3, cardSkipAfter:0.6,   // the vision card stays 8 s (4 s before playtest Levels 1), +3 s if it names something new; a tap goes on after 0.6 s
  nightFade:1.5, nightFaint:0.55,   // night falls over 1.5 s at the start of a level; at night the worm's body and ridge are drawn 55% fainter
  rockMin:22, rockMax:38,   // rocks (every level since the diving task; level 3 on before): radius of each patch
  rockLook:70,              // how far ahead the worm sees a rock in its way and steers round it
  // diving (levels-spec.md 2.7; level 3: only while it roams, level 4 on: also while it hunts). First guesses
  diveEvery:[7,12],   // seconds above the sand between dives (picked at random in this range)
  diveFor:[3,5],      // seconds under the sand
  diveSink:0.5,       // seconds for the body to sink out of sight (harmless from the moment it starts to sink)
  surfaceWarn:1.2,    // the ring on the sand warns this long before it comes up; it holds still meanwhile
  surfaceAway:70,     // it never starts to come up closer to you than this (it stays under a little longer instead)
  surfaceNear:90,     // in level 3, if it hears you while under, it comes up once it is this close to where it heard you
  waveEvery:1.6, waveShow:0.5,
  // harder levels (levels-spec.md 2.8): from level 5 the hunting worm is faster; a factor, so Easy and Hard take the same step. First guess
  wormFaster:1.15,    // hunt speed (with its loud part) and how fast it speeds up after hearing you
  hearSharper:0.8,    // from level 6 it hears you at this share of hearAt (playtest Levels 7: sharper hearing)
  // water (levels-spec.md 2.9; level 6 on): one flask per level on the sand; its button pours a puddle; a worm that reaches it is stuck. First guesses
  flaskR:7,           // drawn size of the flask (it is picked up within pickup, like spice)
  puddleR:24,         // radius of the puddle; the worm is caught once its head is within puddleR + wormR/2 of the middle
  puddleLast:12,      // seconds before an unused puddle dries up
  wormStuck:3,        // seconds the worm stays stuck at the puddle, surfaced and harmless; then it roams on and the puddle is gone   // under the sand it is invisible but for a small wave above its head, every 1.6 s for 0.5 s (playtest Levels 5)
  // two worms (levels-spec.md 2.10; level 7 on): the second surfaces this many seconds into the level, a little slower. First guesses
  worm2At:15,         // seconds into the level before the second worm surfaces (at an edge far from you and from the first)
  worm2Slow:0.9,      // the second worm's roam and hunt speeds and its speed-up, as a share of the first's
  // the noise device (levels-spec.md 2.9; level 7 on): one per level on a rock; planted, both worms go for it instead of your noise. First guesses
  deviceR:7,          // drawn size (picked up within pickup; a worm swallows it once its head is within wormR + deviceR)
  deviceBeat:8,       // seconds it beats once planted
  deviceEvery:0.5,    // seconds between its thumps
  // buttons on screen for the water and the device (levels-spec.md 2.11), radius in screen pixels
  btnR:28,
  // storm waves (levels-spec.md 2.10; level 8 on): instead of a steady crawl the storm runs a cycle of a lull, then a surge. Factors on
  // stormSpeed, so every difficulty takes the same step; over a cycle the average pace stays about the same (16 s x 0.5 + 4 s x 3 = 20 s). First guesses
  stormCycle:20,      // seconds from the start of one lull to the start of the next
  stormSurgeLast:4,   // seconds of each surge, at the end of the cycle
  stormSurge:3,       // storm speed during a surge, as a share of its usual speed
  stormLull:0.5,      // storm speed during a lull (warning included)
  stormWarn:2,        // seconds before a surge that the wind rises and the front churns and darkens
  // rich spice patches (levels-spec.md 2.10; level 8 on): once per level a cluster of spice appears far from you, ahead of the first
  // worm, and fades if not taken. Each piece is one spice. First guesses
  patchAt:[10,40],    // seconds into the level when it appears (picked at random in this range), if the level is still going
  patchMin:3, patchMax:5,   // pieces in a patch
  patchSpread:36,     // every piece lies within this of the patch's middle
  patchLast:15,       // seconds before pieces not taken are gone
  patchFade:3,        // they fade out over the last 3 s
  patchFront:120,     // never within this of the storm's front, so a patch does not appear only to be swallowed at once
  patchWorm:60,       // never within this of a worm's head
  richR:8,            // drawn size of a piece (spice is spiceR 6); picked up within pickup, like spice
  // near misses (README.md 10.4): a hunting worm whose head passes within nearMiss times the catch distance (wormR + playerR), off rock,
  // and then moves nearPast away from its closest point; it must go back beyond nearRearm times that range before another counts. First guesses
  nearMiss:1.5, nearPast:3, nearRearm:2,
  nearSpray:0.5,      // seconds the spray of sand at the worm's head lasts
  // visions (levels-spec.md 2.12; level 9 on): every visionEvery spice in a level, time slows and each worm's route ahead is shown. First guesses
  visionEvery:5,      // a vision at every 5th spice picked up in a level (patch pieces count)
  visionAhead:3,      // seconds of each worm's route the vision shows (game time, as if it heard nothing new)
  visionLast:3,       // seconds a vision lasts, in real time
  visionSlow:0.5,     // the speed of time at the vision's deepest
  visionEase:0.6,     // seconds the slow motion takes to ease in, and to ease back out
  visionDot:9,        // units between the dots of a route
  // longer hunts (levels-spec.md 2.6; level 9 on): a hunting worm that reaches where it heard you keeps searching there. First guesses
  searchLonger:4,     // seconds it searches before it roams
  searchR:36,         // it circles about this far round the place (its turning sets how close it can really keep)
  // riding the worm (levels-spec.md 2.13; level 10 on): a worm stuck in the water, or a surfaced worm while you are silent, can be mounted,
  // then steered for a while. First guesses
  mountRange:45,      // its head within this of you to climb on (stuck: it is caught within puddleR + wormR/2 of the puddle's middle; it takes you within wormR + playerR 22)
  rideLast:10,        // seconds a ride lasts at most (author, task 10 Q&A)
  rideWarn:2,         // its warning (a flicker and a growl) over the ride's last 2 s
  rideSpeed:190,      // the ridden worm's speed with the joystick at full (you walk at most maxSpeed 140)
  rideIdle:0.4,       // with the joystick let go it keeps going at this share of rideSpeed: a worm never stops
  rideAccel:160,      // how fast it speeds up or slows down (units/s per second)
  rideTurn:3.2,       // how fast it turns toward the joystick (radians/s)
  rideSweep:22,       // its wide head sweeps up spice within this (on foot: pickup 15)
  // joystick, in screen pixels: full speed at joyR; nothing within joyDead; joyCurve > 1 gives more room for slow, quiet walking
  joyR:110, joyDead:8, joyCurve:1.6
};

/* Difficulty (Settings): Normal is C as it is; Easy and Hard replace these values. First guesses, to be balanced in the author's playtest. */
export const D={
  // Easy, playtest 1 (2026-11-29, "even on Easy I barely reach 10 spice"): a wider silent range, a worm that hears less, roams and hunts
  // slower and turns wider (easier to sidestep), and a gentler storm
  // Levels: Easy rises 1 to 1.2 in level 1 and 1.2 to 1.4 in level 2, close to the approved Easy (1 to 1.4 over its first minute)
  easy:{quietBelow:0.45, hearAt:0.4, wormRoam:28, wormHunt:42, wormHuntLoud:30, wormAccel:25, wormTurn:1.8,
        stormSpeed:6, stormPush:32, maxDiff:1.4, levelStep:0.2},
  hard:{wormHunt:66, wormHuntLoud:56, wormAccel:50, stormSpeed:11, maxDiff:2.1, levelStep:0.2, levelRamp:0.25}
};
/* Joystick size (Settings): full speed at this many screen pixels of drag. */
export const JOY={small:85, normal:110, large:140};

/* Sound levels (gain 0..1, before the engine's limiter) and ranges in world units. First guesses, to be balanced in the author's playtest. */
export const S={
  wormHearRange:260,            // the worm's rumble starts this far away and grows as it gets closer
  wormBase:0.015, wormGain:0.32, wormGrowl:0.16,
  stormHearRange:190,           // the wind grows as the storm's edge gets this close
  windBase:0.02, windGain:0.30, grit:0.12,
  stepLen:16,                   // world units between footsteps
  stepQuiet:0.03, stepLoud:0.22,
  underGain:0.55, underGrowl:0.3,   // under the sand the rumble plays at 55% and the growl at 30%
  diveGain:0.12, riseGain:0.2,      // the hiss as it dives; the swell and burst as it comes up
  riseVibrate:200,                  // a short pulse when it starts to come up within this distance of you
  waterGain:0.14,                   // picking up the flask, pouring it, and the worm thrashing in the puddle
  worm2Deep:0.72,                   // the second worm's rumble and growl sit this much lower (pitch and filter), so the two are told apart by ear
  beatGain:0.2, deviceGain:0.14,    // the planted device's thump (louder the closer you are to it); picking it up, planting it, it running out
  gustGain:0.22, surgeGain:0.26,    // storm waves: the wind gathering before a surge, and the roar as it breaks (louder the closer the front)
  galeWind:0.18,                    // the steady wind swells by up to this much while a surge gathers and runs
  surgeVibrate:200,                 // a short pulse when a surge starts to gather within this distance of the front
  patchGain:0.1, richGain:0.13,     // rich patches: the shimmer as one appears (panned toward it), the chime for each piece picked up
  nearGain:0.24,                    // a near miss: the hiss of sand and the growl sweeping past
  visionGain:0.12, visionPitch:196, // a vision: the shimmering drone (it bends down with the slow motion) and its pitch in Hz
  visionDip:0.55,                   // the worms' and the wind's sounds dip by this share at the vision's deepest
  visionChime:0.08,                 // the soft swell as a vision begins
  rideGain:0.24,                    // climbing onto a worm, its warning before it dives, getting off (level 10 on)
  introWind:0.07, introThrum:0.09
};
