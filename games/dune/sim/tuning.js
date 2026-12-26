/* Spice Run: the rule values (README sections 6 and 12.2), in world units and seconds, with the difficulty table D. Changed after
   the author's playtests and never checked by tests: a test reads what it needs from here and never states one of these numbers.
   Look, input and sound values (night fade, trail, sprays, the vision dots, the joystick, buttons, S) are in the package's tuning.js. */
export default {
  side: 360, playerR: 9, maxSpeed: 140, quietBelow: 0.35,
  noiseUp: 2.5, noiseDown: 0.6, hearAt: 0.3,
  wormR: 13, wormRoam: 35, wormHunt: 58, wormHuntLoud: 47, wormTurn: 2.2,
  wormStartAway: 140,   // the worm surfaces on the left, right or bottom edge, at least this far from you when possible
  wormAccel: 40, wormBrake: 80,   // the worm speeds up gradually when it hears you (units/s per second), slows down faster
  stormSpeed: 9, stormPush: 28, stormStart: -20,
  spiceCount: 4, spiceR: 6, pickup: 15, respawn: 0.6,
  maxDiff: 1.8,
  // levels (levels-spec.md): spice to collect in each level (the last one repeats); each level starts levelStep harder
  // and rises levelRamp over its first levelRampSeconds, never above maxDiff
  targets: [8, 12, 16, 20], levelStep: 0.15, levelRamp: 0.2, levelRampSeconds: 60,
  cardSeconds: 8, cardPerNews: 3, cardSkipAfter: 0.6,   // the vision card: 8 s, +3 s if it names something new; a tap goes on after 0.6 s
  rockMin: 22, rockMax: 38,   // radius of each rock
  rockLook: 70,               // how far ahead the worm sees a rock in its way and steers round it
  // diving (levels-spec.md 2.7; level 3: only while it roams, level 4 on: also while it hunts)
  diveEvery: [7, 12],   // seconds above the sand between dives (picked at random in this range)
  diveFor: [3, 5],      // seconds under the sand
  diveSink: 0.5,        // seconds for the body to sink out of sight (harmless from the moment it starts to sink)
  surfaceWarn: 1.2,     // the ring on the sand warns this long before it comes up; it holds still meanwhile
  surfaceAway: 70,      // it never starts to come up closer to you than this (it stays under a little longer instead)
  surfaceNear: 90,      // in level 3, if it hears you while under, it comes up once it is this close to where it heard you
  // harder levels (levels-spec.md 2.8): factors, so Easy and Hard take the same step
  wormFaster: 1.15,     // from level 5: hunt speed (with its loud part) and how fast it speeds up after hearing you
  hearSharper: 0.8,     // from level 6 it hears you at this share of hearAt
  // water (levels-spec.md 2.9; level 6 on)
  puddleR: 24,          // radius of the puddle; the worm is caught once its head is within puddleR + wormR/2 of the middle
  puddleLast: 12,       // seconds before an unused puddle dries up
  wormStuck: 3,         // seconds the worm stays stuck at the puddle, surfaced and harmless; then it roams on
  // two worms (levels-spec.md 2.10; level 7 on)
  worm2At: 15,          // seconds into the level before the second worm surfaces
  worm2Slow: 0.9,       // the second worm's roam and hunt speeds and its speed-up, as a share of the first's
  // the noise device (levels-spec.md 2.9; level 7 on)
  deviceR: 7,           // a worm that has done its laps swallows it once its head is within wormR + deviceR (picked up within pickup)
  deviceLaps: [2, 3],   // how many times a worm circles it before it eats it (a whole number in this range, picked for each worm)
  deviceCircle: 40,     // about how far round it the worms circle (smaller or larger, and off its middle, where a rock or an edge is in the way)
  deviceCircleMin: 24,  // the smallest it may get there
  circleFrom: 1.5,      // a worm starts its laps once it is within this many times the circle's radius of its middle
  circleSpeed: 1,       // how fast they circle, as a share of their hunting speed
  deviceEvery: 0.5,     // seconds between its thumps
  // storm waves (levels-spec.md 2.10; level 8 on): a lull, then a surge; factors on stormSpeed
  stormCycle: 20,       // seconds from the start of one lull to the start of the next
  stormSurgeLast: 4,    // seconds of each surge, at the end of the cycle
  stormSurge: 3,        // storm speed during a surge, as a share of its usual speed
  stormLull: 0.5,       // storm speed during a lull (warning included)
  stormWarn: 2,         // seconds before a surge that the wind rises
  // rich spice patches (levels-spec.md 2.10; level 8 on)
  patchAt: [10, 40],    // seconds into the level when it appears (picked at random in this range), if the level is still going
  patchMin: 3, patchMax: 5,   // pieces in a patch
  patchSpread: 36,      // every piece lies within this of the patch's middle
  patchLast: 15,        // seconds before pieces not taken are gone
  patchFront: 120,      // never within this of the storm's front
  patchWorm: 60,        // never within this of a worm's head
  richR: 8,             // size of a piece, kept apart from rock and the other pieces; picked up within pickup, like spice
  // near misses (README 10.4): a hunting worm's head within nearMiss times the catch distance (wormR + playerR), off rock, then
  // nearPast away from its closest point; it must go back beyond nearRearm times that range before another counts
  nearMiss: 1.5, nearPast: 3, nearRearm: 2,
  // visions (levels-spec.md 2.12; level 9 on)
  visionEvery: 5,       // a vision at every 5th spice picked up in a level (patch pieces count)
  visionAhead: 3,       // seconds of each worm's route the vision shows
  visionLast: 3,        // seconds a vision lasts, in real time
  visionSlow: 0.5,      // the speed of time at the vision's deepest
  visionEase: 0.6,      // seconds the slow motion takes to ease in, and to ease back out
  // longer hunts (levels-spec.md 2.6; level 9 on)
  searchLonger: 4,      // seconds it searches round where it heard you before it roams
  searchR: 36,          // it circles about this far round the place
  // riding the worm (levels-spec.md 2.13; level 10 on)
  mountRange: 45,       // its head within this of you to climb on
  rideLast: 10,         // seconds a ride lasts at most
  rideWarn: 2,          // its warning over the ride's last 2 s
  rideSpeed: 190,       // the ridden worm's speed with the joystick at full
  rideIdle: 0.4,        // with the joystick let go it keeps going at this share of rideSpeed
  rideAccel: 160,       // how fast it speeds up or slows down (units/s per second)
  rideTurn: 3.2,        // how fast it turns toward the joystick (radians/s)
  rideSweep: 22,        // its wide head sweeps up spice within this (on foot: pickup)
};

/* Difficulty (Settings): Normal is the values above as they are; Easy and Hard replace these. */
export const D = {
  normal: {},
  easy: {quietBelow: 0.45, hearAt: 0.4, wormRoam: 28, wormHunt: 42, wormHuntLoud: 30, wormAccel: 25, wormTurn: 1.8,
    stormSpeed: 6, stormPush: 32, maxDiff: 1.4, levelStep: 0.2},
  hard: {wormHunt: 66, wormHuntLoud: 56, wormAccel: 50, stormSpeed: 11, maxDiff: 2.1, levelStep: 0.2, levelRamp: 0.25},
};
