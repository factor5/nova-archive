/* Spice Run: the storm's look, worked out from its wave phase (README 12.2): how wild the front looks and the wind sounds (gale,
   0 calm to 1 surging) and how far its stripes have moved. Outside the simulation, as neither changes a rule; read by the storm's
   drawing (scenes/world.js) and by sounds.js. As in the KAPLAY game: the gale gathers with the warning, is full in a surge and
   settles over galeSettle seconds (tuning.js) after it; from level 8 only (steady storms have none). The stripes run faster in a surge.

   galeWant(state) is pure; stormLook() follows a run frame by frame on the run's own time (state.t), so pause, the vision's slow
   motion and the card (no time passes) need no handling here, and a new level starts calm. */
import {wavePhase} from './sim/index.js';
import {C as LOOK} from './tuning.js';

/* Where the gale is heading now: 0 when steady and in a lull, rising through the warning, 1 in a surge. */
export function galeWant(s) {
  const ph = wavePhase(s), C = s.tuning;
  if (ph === 'surge') return 1;
  if (ph !== 'warn') return 0;
  const warnFrom = C.stormCycle - C.stormSurgeLast - C.stormWarn;
  return Math.min(1, Math.max(0, (s.wave - warnFrom) / C.stormWarn));
}

/* The gale after dt seconds, from where it was: it rises at once to what it wants, and falls over galeSettle. */
export const galeStep = (gale, want, dt) => want > gale ? want : Math.max(want, gale - dt / LOOK.galeSettle);

export function stormLook() {
  let t = null, level = null, gale = 0, stripes = 0;
  return {
    /* Follow the run to state s (once a frame); returns {gale, stripes}. */
    update(s) {
      if (s.level !== level || t === null || s.t < t) { level = s.level; t = s.t; gale = 0; }
      const dt = s.t - t;
      t = s.t;
      gale = galeStep(gale, galeWant(s), dt);
      stripes += LOOK.stripeSpeed * (wavePhase(s) === 'surge' ? LOOK.surgeStripes : 1) * dt;
      return {gale, stripes};
    },
    get gale() { return gale; },
    get stripes() { return stripes; },
  };
}
