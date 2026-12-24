/* Spice Run: the storm's look, worked out from its wave phase and its front (README 12.2 and 10.7). Outside the simulation, as none of
   it changes a rule; read by the storm's drawing (scenes/band.js), the grains (scenes/grains.js), the light (scenes/light.js), the HUD's
   text (scenes/hud.js) and sounds.js:
   - gale: how wild the front looks and the wind sounds, 0 calm to 1 surging. It gathers with the warning, is full in a surge and
     settles over galeSettle seconds (tuning.js) after it; from level 8 only (steady storms have none).
   - dust: how far the band's layers of dust have moved, in seconds of a calm storm's drift; they run faster as the gale grows.
   - front: where the front is drawn. It is the rules' front (state.storm), except for a moment after spice pushes the storm back:
     then it slides back to it (the gust, 95), so the drawn storm never reaches less far than the real one. gusts counts them;
     lift is how far the front's dust recoils in it, 0 to 1 and back to 0.
   - flash: the lightning in the band now (92), or null: {x, y, t0, glow (how bright it is, 0 to 1), delay (seconds until its thunder)}; flashes counts them. Rare in a
     lull and in a steady storm, more often in a surge, never a fast strobe, none with reduced motion.

   galeWant(state) is pure; stormLook() follows a run frame by frame on the run's own time (state.t), so pause, the vision's slow
   motion and the card (no time passes) need no handling here, and a new level starts calm. */
import {wavePhase} from './sim/index.js';
import {C as LOOK} from './tuning.js';

const smooth = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);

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

/* How bright a flash is, age seconds after it struck: a pulse, then a weaker one. */
export const flashGlow = age => age < 0 ? 0 : Math.min(1, Math.exp(-age * 18) + (age > 0.12 ? 0.7 * Math.exp(-(age - 0.12) * 14) : 0));

/* rnd: seeded randomness for the lightning; still: reduced motion. */
export function stormLook({rnd = () => 0.5, still = false} = {}) {
  let t = null, level = null, h = 0, gale = 0, dust = 0, was = 0, front = 0, gust = null, gusts = 0, flash = null, flashes = 0, wait = 0, u = 0.5;
  /* The lightning: wait runs from 0 to 1 over a time picked between flashLull's (or, in a surge, flashSurge's) two ends. */
  function lightning(s, dt) {
    if (flash && (s.t - flash.t0 > LOOK.flashLast || s.mode !== 'play')) flash = null;
    if (still || s.mode !== 'play' || s.end || front < LOOK.flashFrom) return;
    const [lo, hi] = wavePhase(s) === 'surge' ? LOOK.flashSurge : LOOK.flashLull;
    wait += dt / (lo + (hi - lo) * u);
    if (wait < 1) return;
    wait = 0; u = rnd(); flashes++;
    flash = {x: s.w * (0.08 + 0.84 * rnd()), y: front * (0.25 + 0.5 * rnd()), t0: s.t, glow: 1, delay: LOOK.thunderDelay[0] + (LOOK.thunderDelay[1] - LOOK.thunderDelay[0]) * rnd()};
  }
  return {
    /* Follow the run to state s (once a frame); returns {gale, dust, front, gusts, lift, flash, flashes}. */
    update(s) {
      const fresh = t === null || s.t < t || s.level !== level;
      if (fresh) { level = s.level; t = s.t; gale = 0; gust = null; flash = null; wait = 0; u = rnd(); }
      const dt = s.t - t;
      t = s.t;
      gale = galeStep(gale, galeWant(s), dt);
      dust += (1 + LOOK.dustGale * gale) * dt;
      // the front: pushed back, it slides there with a gust; turning the phone moves it at once
      if (fresh || h !== s.h) { h = s.h; gust = null; }
      else if (s.storm < was - 1e-6) { gust = {from: front, t0: t}; gusts++; }
      was = s.storm;
      if (gust && t - gust.t0 >= LOOK.gustLast) gust = null;
      front = gust ? Math.max(s.storm, gust.from + (s.storm - gust.from) * smooth((t - gust.t0) / LOOK.gustLast)) : s.storm;
      const lift = gust ? Math.sin((t - gust.t0) / LOOK.gustLast * Math.PI) : 0;
      lightning(s, dt);
      if (flash) flash.glow = flashGlow(t - flash.t0);
      return {gale, dust, front, gusts, lift, flash, flashes};
    },
    get gale() { return gale; },
    get dust() { return dust; },
  };
}
