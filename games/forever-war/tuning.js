/* Long Tour tuning: all in world units and seconds (joystick values in screen pixels). First guesses, changed after playtests;
   current values and their history are in README.md (Tuning, Playtest log). Not covered by automated tests on purpose.
   The rule values in C are also in sim/tuning.js for the Phaser build; until it lands (README 10.9), change both. */
export const C={
  side:360, playerR:9, speed:120,
  armour:3, armourMax:5, hurtGrace:1.0, knock:34,

  // tours and jumps
  tourSeconds:45, graceSeconds:1.5, cardSeconds:2.6,
  jumpMin:20, jumpMax:300,
  stasisFrom:3, stasisChance:0.25,   // from this tour on (1-based), each tour has this chance of being a stasis field

  // rifle: aims at the nearest enemy and fires by itself
  fireEvery:0.42, range:230, shotSpeed:330, shotR:3, spreadAngle:0.2,
  // blade (stasis tours): swings by itself at short range
  swingEvery:0.6, reach:36, swingShow:0.18,

  // enemies: more of them, and new traits, as the years add up
  spawnEvery:1.35, spawnMin:0.32, spawnYears:420,   // spawn interval = spawnEvery / (1 + years/spawnYears), never below spawnMin
  speedYears:2400,                                  // enemy speed x (1 + years/speedYears)
  unlock:{fast:100, shielded:250, ranged:450, splitter:700},   // total years at which each trait first appears
  weight:{basic:4, fast:2, shielded:2, ranged:1.2, splitter:1.5},
  basic:{r:9, speed:36, hp:1},
  fast:{r:7, speed:72, hp:1},
  shielded:{r:10, speed:32, hp:2},
  ranged:{r:9, speed:34, hp:1, keep:140, every:2.6, warn:0.7, shot:120},
  splitter:{r:11, speed:30, hp:1, pieces:2},
  piece:{r:6, speed:52, hp:1},

  // upgrades
  up:{fire:0.8, damage:1, speed:1.15, pierce:1, spread:1},

  // joystick, in screen pixels: full speed at joyR; nothing within joyDead
  joyR:90, joyDead:8, joyCurve:1.2
};

/* Sound levels (gain 0..1, before the engine's limiter). First guesses, to be balanced in the author's playtest. */
export const S={
  shot:0.06, hit:0.10, kill:0.14, hurt:0.30, swing:0.12, jump:0.22, pick:0.12, kia:0.40, enemyShot:0.07,
  hum:0.03   // the ship's hum on the start screen and the jump card
};
