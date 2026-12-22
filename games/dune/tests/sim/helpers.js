/* Shared helpers for Spice Run's simulation tests (README 12.7). States are always made by the real simulation, then given small
   named changes; never hand-written. Tests read numbers from sim/tuning.js (or the run's merged `tuning`) and never state one. */
import * as S from '../../sim/index.js';

export {S};
export const T = S.tuning;
export const SEEDS = Array.from({length: 20}, (_, i) => 1000 + i * 7919);
export const AREA = {w: T.side, h: T.side * 16 / 9};   // a portrait phone, in world units
export const STILL = {x: 0, y: 0, amount: 0};
export const ticksFor = seconds => Math.ceil(seconds / S.TICK - 1e-9);
export const close = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* A fresh run: options as newRun's ({difficulty, level, tuning}). */
export const run = (seed = SEEDS[0], opts = {}) => S.newRun(seed, AREA, opts);
/* A run where the storm stands still at its start, for tests that are not about the storm. */
export const calmRun = (seed = SEEDS[0], {tuning = {}, ...opts} = {}) => run(seed, {...opts, tuning: {stormSpeed: 0, ...tuning}});

/* Apply actions in order, returning the last state and all events. */
export function play(s, ...actions) {
  const events = [];
  for (const a of actions) { const r = S.step(s, a); s = r.state; events.push(...r.events); }
  return {state: s, events};
}

/* n ticks with the same move (stopping early if the run ends). */
export function ticks(s, n, move = STILL) {
  const events = [];
  for (let i = 0; i < n && !s.end; i++) { const r = S.step(s, {type: 'tick', move}); s = r.state; events.push(...r.events); }
  return {state: s, events};
}

/* Tick until pred(state) holds (or the run ends, or the guard runs out). */
export function until(s, pred, move = STILL, guard = 20000) {
  const events = [];
  for (let i = 0; i < guard && !s.end && !pred(s); i++) { const r = S.step(s, {type: 'tick', move}); s = r.state; events.push(...r.events); }
  return {state: s, events};
}

/* A copy of a state with a named change applied by fn(copy). */
export function change(s, fn) { const c = JSON.parse(JSON.stringify(s)); fn(c); return c; }

/* Named changes. */
export const playerAt = (s, x, y) => change(s, c => { c.player.x = x; c.player.y = y; });
/* The worms held aside: stuck at a puddle for good, so they neither move, hear, dive nor take you. */
export const wormsAside = s => change(s, c => { for (const w of c.worms) w.stuck = 1e9; });
/* Worm i at (x, y) with some of its fields set (state, tx, ty, dive, diveT ...). */
export const wormAt = (s, x, y, fields = {}, i = 0) => change(s, c => { Object.assign(c.worms[i], {x, y}, fields); });
/* No rocks on the sand. */
export const noRocks = s => change(s, c => { c.rocks = []; });
/* Your noise at its loudest. */
export const loud = s => change(s, c => { c.noise = 1; });
/* A spice lying where you stand. */
export const spiceUnderfoot = s => change(s, c => { c.spice[0] = {x: c.player.x, y: c.player.y}; });

/* A point on sand, off every rock by pad, in the middle band of the play area, for the run's own rocks. */
export function sandSpot(s, pad = 0) {
  for (let y = s.h * 0.5; y < s.h - 20; y += 7)
    for (let x = 20; x < s.w - 20; x += 7) if (!S.rockAt(s, x, y, pad)) return {x, y};
  throw new Error('no sand');
}
