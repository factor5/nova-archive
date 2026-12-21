/* Long Tour: the hit-stop clock (README 4.14, idea 60), used by the glue: on a kill the whole game, the rules' clock too,
   freezes for a moment; none within K.gap of the last one, so spread fire and the blade do not stutter. kill(t) at play time t
   starts one; take(dt) gives the part of dt the game may use; stopped() while frozen. Off (on false) with reduced motion and
   under the test hook. Looks only: it changes how much time reaches the rules, never what happens in them. K: C.death.hitStop. */
export function hitStop(K, on = true) {
  let left = 0, last = -Infinity;
  return {
    kill(t) { if (!on || t - last < K.gap - 1e-9) return; last = t; left = K.seconds; },
    take(dt) { const held = Math.min(left, dt); left -= held; return dt - held; },
    stopped: () => left > 1e-12,
  };
}
