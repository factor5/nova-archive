/* Spice Run: the HUD's look state (README 10.13), worked out each frame from the run's state on its own clock (state.t), so it stops
   with the run (on the vision card, paused, after the end). Never a rule; hud.js draws it, with the pictures of hudart.js.
   Phaser is never imported. With reduced motion (still) nothing pulses, ripples or shimmers, and words change at once. */
import * as S from '../sim/index.js';
import * as W from './text.js';
import {ROAM_RINGS} from './worm.js';

const clamp = v => Math.max(0, Math.min(1, v));
const BARS = 25;            // the noise meter's sound-wave bars
const NOISE_WORD_TO = 2;    // the word "noise" names the meter up to this level; after that the line is empty (the author's Q&A)
const isItem = id => id === 'water' || id === 'device';

/* Whether your noise reaches a worm now: not while the device draws them, nor one stuck in the water; riding, you are silent. */
const heard = s => s.noise > S.hearAt(s) && !s.ride && !s.beacon && s.worms.some(w => !w.stuck);

/* What the line under the noise meter says (with two worms: stuck or searching if either is, under the sand only while both are). */
export function status(s) {
  const C = s.tuning;
  if (s.ride) return s.ride.t <= C.rideWarn ? W.STATUS.rideEnding : W.STATUS.riding;
  if (s.worms.some(w => w.stuck > 0)) return W.STATUS.stuck;
  if (s.beacon) return W.STATUS.device;
  if (heard(s)) return W.STATUS.loud;
  if (s.worms.some(w => w.state === 'hunt')) return W.STATUS.searching;
  if (s.worms.every(w => w.dive !== 'up')) return W.STATUS.under;
  return s.level <= NOISE_WORD_TO ? W.STATUS.quiet : '';
}

/* How far each bar of the meter stands (0 at rest to 1) at a noise level, phase of the way through the ripple. */
function barsAt(noise, phase, still) {
  return Array.from({length: BARS}, (_, i) => {
    const on = clamp(noise * BARS - i);
    const wave = still ? 0.55 + 0.45 * Math.abs(Math.sin(i * 1.7)) : 0.35 + 0.65 * Math.abs(Math.sin(i * 0.75 - phase) * Math.cos(i * 0.31 + phase * 0.45));
    return on * wave * (0.45 + 0.55 * noise);
  });
}

/* A run's look state. L: the look tuning; best: the score whose passing the gold shimmer marks (0: none).
   look: bars (barsAt); hot, how far the meter glows (0 to 1); words, the line under it, fade of the way in over the old ones; oneLeft,
   whether one spice is left to gather, and pulse, the count's size as that begins (1 as usual); shimmer, how far the gold shimmer has
   crossed the count (0 to 1, or null); ripple, {x, y, p} where the thumb landed (p: 0 to 1), or null; buttons, per button showing its id,
   off (dimmed), label (whether its word shows) and glow (0 none to 1). shimmers and ripples count this run's (for the tests). */
export function hudLook(L, {still = false, best = 0} = {}) {
  const look = {bars: [], hot: 0, words: '', old: '', fade: 1, oneLeft: false, pulse: 1, shimmer: null, shimmers: 0, ripple: null, ripples: 0, buttons: []};
  const named = new Set(), known = new Set();   // buttons on their first showing, with their word; buttons that have had it
  let t = null, phase = 0, wordsAt = 0, oneAt = 0, shimmerAt = null, land = null, held = false;

  function words(s) {
    const now = status(s);
    if (now !== look.words) {
      const atOnce = t === null || still || now === W.STATUS.loud;
      look.old = atOnce ? '' : look.words;
      wordsAt = atOnce ? -Infinity : s.t;
      look.words = now;
    }
    look.fade = clamp((s.t - wordsAt) / L.wordsFade);
  }

  function count(s) {
    const one = S.target(s) - s.levelSpice === 1;
    if (one && !look.oneLeft) oneAt = s.t;
    look.oneLeft = one;
    look.pulse = one && !still ? 1 + 0.2 * Math.sin(clamp((s.t - oneAt) / L.leftPulse) * Math.PI) : 1;
    if (!still && shimmerAt === null && best > 0 && s.score > best) { shimmerAt = s.t; look.shimmers++; }
    const p = shimmerAt === null ? 1 : (s.t - shimmerAt) / L.shimmerLast;
    look.shimmer = p < 1 ? p : null;
  }

  function buttons(s, ids) {
    for (const id of named) if (!ids.includes(id)) { named.delete(id); known.add(id); }
    for (const id of ids) if (!known.has(id)) named.add(id);
    const rock = S.onRock(s), beat = still ? 0.5 : 0.5 + 0.5 * Math.cos(s.t * ROAM_RINGS * Math.PI * 2);   // brightest as a ring leaves the worm
    look.buttons = ids.map(id => {
      const off = rock && isItem(id);
      return {id, off, label: named.has(id), glow: off ? 0 : id === 'ride' ? L.rideGlow[0] + (L.rideGlow[1] - L.rideGlow[0]) * beat : L.btnGlow};
    });
  }

  function thumb(s, stick) {
    if (stick && !held && !still) { land = {x: stick.ox, y: stick.oy, t: s.t}; look.ripples++; }
    held = !!stick;
    const p = land ? (s.t - land.t) / L.joyRipple : 1;
    look.ripple = p < 1 ? {x: land.x, y: land.y, p} : null;
  }

  return {
    look,
    /* Follow the run to state s: ids, the buttons showing; stick, the joystick held ({ox, oy}) or null. Returns the look. */
    update(s, ids, stick = null) {
      const dt = t === null ? 0 : Math.max(0, s.t - t);
      const loud = heard(s);
      look.hot = clamp(look.hot + (t === null ? (loud ? 1 : 0) : loud ? dt / L.meterHot[0] : -dt / L.meterHot[1]));
      phase += dt * (3 + 8 * s.noise);
      look.bars = barsAt(s.noise, phase, still);
      words(s); count(s); buttons(s, ids); thumb(s, stick);
      t = s.t;
      return look;
    },
  };
}
