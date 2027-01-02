/* Wildward: the turn (README section 34). The town puts its weapons down, and a calm wave runs out from it. Each animal that it reaches
   stops, is no longer angry or afraid, and after a moment walks to the nearest way out; what it has not reached yet harms nothing any
   more. No Phaser and no page (DI-19); every number comes in as tune.calm (../tuning.js, CREATURES). */

/* world: see creatures.js; it gets `peace`, {x, y, t}: where the calm wave started and when, or null; leave(creature): sends it to a way out. */
export function makePeace(world, tune, {leave, tick}) {
  const own = tune.calm, reached = c => Math.hypot(c.x - world.peace.x, c.y - world.peace.y) < (world.t - world.peace.t) * own.speed;
  return {
    /* Whether the calm wave has come to it. */
    reached,
    /* For each step of a creature on a path after the turn: true while it stands still. Until the calm wave comes to it, it walks on. */
    holds(c) {
      if (!c.quiet) {
        if (!reached(c)) return false;
        Object.assign(c, {quiet: true, pause: own.waits, angry: 0, upset: 0, startled: 0, mood: 'calm', patience: 0, tired: true, prey: null, trail: null, lure: null, hears: false, busy: 0, beaten: false, wary: false, barred: false, sign: null, seen: [], fear: []});
        leave(c);
      }
      c.pause = Math.max(0, c.pause - tick);
      return c.pause > 0;
    },
  };
}
