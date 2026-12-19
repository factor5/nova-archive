/* Long Tour: presentation tuning (README 6 and 10.2). The rule values are in sim/tuning.js. First guesses, changed after the
   author's playtests; not covered by automated tests on purpose. */

/* The joystick (CSS pixels: full speed at joyR, nothing within joyDead), and how long the looks last (seconds). */
export const C = {
  joyR: 90, joyDead: 8, joyCurve: 1.2,
  swingShow: 0.18,                   // the blade's ring after a swing
  bannerSeconds: 2.5,                // "TOUR n" or the stasis warning at the start of a tour
  shakeSeconds: 0.25, shakePx: 10,   // the screen shake on an armour hit: how long it fades, and how far at most (CSS pixels)
  parallax: {far: 1, mid: 3, near: 6},   // skies (README 4.9): how far each depth shifts against the player at most (world units)
  travelStream: 0.35,                // travel: how far towards the new star the stars start (a fraction of their distance to it)
  travelFadeOut: 0.3,                // travel: the part of it over which the last tour's system fades out
  nearStar: 1.4,                     // stars bigger than this (world units) are the near depth, the rest the far one
  thruster: {base: 4, burn: 8},      // travel: the braking thruster's length past the ship, and how much more at full speed
  /* A tour's system (scenes/look.js system()): sizes in world units, places in fractions of the play area, chances 0 to 1. */
  sky: {
    starR: {redDwarf: 12, orange: 20, yellow: 24, white: 28, blueGiant: 44},
    starOut: [0.01, 0.05],           // how far past the edge the star's centre sits
    cornerChance: 0.5,               // how often the star sits near a corner rather than along an edge
    planetsMax: 3, planetR: [3, 9], centreClear: 0.28, ringChance: 0.3, moonChance: 0.35,
    noNebulaChance: 0.35, nebulaeMax: 2, nebulaR: [110, 200],
    // build 2
    collapsar: {inset: 0.08, r: [5, 16]},   // its place in from the corner; its disc's radius at the start and end of a tour
    wreck: {count: [5, 9], size: [1.5, 3.5], drift: [0.6, 2], spin: 0.4},   // wreckage from stage 1: pieces, size, u/s, rad/s at most
    debris: {specks: 24, wide: 2.3, high: 0.8, speck: 0.6},  // a scorched planet's debris ring: specks, its size in planet radii
    war: {slot: 0.5, chance: 0.08, perYears: 300, max: 0.6,   // per slot: chance x (1 + years/perYears), at most max
      flash: 0.25, flashR: 4, tracer: 0.45, tracerLen: 40, tracerSeg: 7},  // a flash: seconds, radius; a tracer: seconds, travel, length
    edge: {chance: 0.25, depth: [0.06, 0.125], R: [2, 3.5]},  // the planet edge: how often, how deep, its circle's radius
  },
};

/* Sound levels (gain 0..1, before the engine's limiter). First guesses, to be balanced in the author's playtest. */
export const S = {
  shot: 0.06, hit: 0.10, kill: 0.14, hurt: 0.30, swing: 0.12, jump: 0.22, pick: 0.12, kia: 0.40, enemyShot: 0.07,
  strikeWarn: 0.08, strikeLand: 0.26,   // a strike volley: the warning tone, the thud as it goes live
  hum: 0.03,   // the ship's hum on the start screen and the jump card
};
