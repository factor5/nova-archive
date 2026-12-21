/* Long Tour: the rule values (README section 6), in world units and seconds. First guesses, changed after the author's
   playtests and never checked by tests: a test reads what it needs from here and never states one of these numbers.
   Presentation values (sound levels, the joystick, how long the swing ring shows) are in the package's tuning.js. */
export default {
  side: 360, playerR: 9, speed: 120,
  armour: 3, armourMax: 5, hurtGrace: 1.0, knock: 34,

  // tours and jumps
  tourSeconds: 45, graceSeconds: 1.5, cardSeconds: 2.6,
  travelSeconds: 2.5,                  // after the upgrade choice, before the tour (README 4.9); cannot be skipped
  jumpMin: 20, jumpMax: 300,
  stasisFrom: 3, stasisChance: 0.25,   // from this tour on (1-based), each tour has this chance of being a stasis field
  stasisSpawn: 3,                      // a stasis tour's spawn interval is this many times longer (author's playtests, 2026-12-21; README 4.15)

  // rifle: aims at the nearest enemy and fires by itself
  fireEvery: 0.42, range: 230, shotSpeed: 330, shotR: 3, spreadAngle: 0.2,
  // blade (stasis tours): swings by itself at short range
  swingEvery: 0.6, reach: 36, reachPerSpread: 0.15,

  // enemies: more of them, and new traits, as the years add up
  spawnEvery: 1.35, spawnMin: 0.32, spawnYears: 420,   // spawn interval = spawnEvery / (1 + years/spawnYears), never below spawnMin
  speedYears: 2400,                                    // enemy speed x (1 + years/speedYears)
  unlock: {fast: 100, shielded: 250, ranged: 450, splitter: 700},   // total years at which each trait first appears
  weight: {basic: 4, fast: 2, shielded: 2, ranged: 1.2, splitter: 1.5},
  basic: {r: 9, speed: 36, hp: 1},
  fast: {r: 7, speed: 72, hp: 1},
  shielded: {r: 10, speed: 32, hp: 2},
  ranged: {r: 9, speed: 34, hp: 1, keep: 140, every: 2.6, warn: 0.7, shot: 120, shotR: 4},
  splitter: {r: 11, speed: 30, hp: 1, pieces: 2, scatter: 8},
  piece: {r: 6, speed: 52, hp: 1},

  // strikes (README 4.8, 4.15): volleys of circles that warn, then go live; one aimed near the player, random ones as the tours go on
  strike: {
    r: 34, warn: 1.2, live: 1,            // radius; seconds warning, then seconds live
    first: 4, every: 8, min: 3.5,         // first volley this far into a tour; then every / (1 + years/fasterYears), never below min
    fasterYears: 1200,                    // volleys come twice as often at this many years
    perTours: 3, maxStrikes: 4,           // one more strike a volley every perTours tours, at most maxStrikes (the aimed one counts)
    scatter: 90,                          // the aimed strike's centre lands up to this far from the player
  },

  // upgrades
  up: {fire: 0.8, damage: 1, speed: 1.15, pierce: 1, spread: 1},
};
