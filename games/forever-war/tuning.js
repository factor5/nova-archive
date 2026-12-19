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
};

/* Sound levels (gain 0..1, before the engine's limiter). First guesses, to be balanced in the author's playtest. */
export const S = {
  shot: 0.06, hit: 0.10, kill: 0.14, hurt: 0.30, swing: 0.12, jump: 0.22, pick: 0.12, kia: 0.40, enemyShot: 0.07,
  strikeWarn: 0.08, strikeLand: 0.26,   // a strike volley: the warning tone, the thud as it goes live
  hum: 0.03,   // the ship's hum on the start screen and the jump card
};
