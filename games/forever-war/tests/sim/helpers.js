/* Shared helpers for Long Tour's simulation tests (README 10.7). States are always made by the real simulation, then given small
   named changes; never hand-written. Tests read numbers from sim/tuning.js and never state one. */
import * as S from '../../sim/index.js';

export {S};
export const T = S.tuning;
export const SEEDS = Array.from({length: 20}, (_, i) => 1000 + i * 7919);
export const AREA = {w: T.side, h: T.side * 16 / 9};   // a portrait phone, in world units
export const STILL = {x: 0, y: 0, amount: 0};
export const ticksFor = seconds => Math.ceil(seconds / S.TICK - 1e-9);

/* A fresh run. */
export const run = (seed = SEEDS[0]) => S.newRun(seed, AREA);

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
export const nearTourEnd = s => change(s, c => { c.tourTick = ticksFor(T.tourSeconds) - 1; c.tourT = c.tourTick * S.TICK; });
export const noSpawns = s => change(s, c => { c.spawnT = 1e9; });
export const noStrikes = s => change(s, c => { c.strikeT = 1e9; });
export const holdFire = s => change(s, c => { c.fireT = 1e9; });
export const withYears = (s, years) => change(s, c => { c.years = years; });
export const inStasis = s => change(s, c => { c.stasis = true; });
export const withUpgrade = (s, u, n = 1) => change(s, c => { c.upgrades[u] = n; });

/* Put an enemy made by the simulation at (x, y): a spawn is forced, then that enemy is moved and held still. */
export function withEnemy(s, kind, x, y, {still = true} = {}) {
  const c = change(s, c => {
    c.years = Math.max(c.years, kind === 'basic' || kind === 'piece' ? 0 : T.unlock[kind === 'piece' ? 'splitter' : kind]);
    c.spawnT = 0; c.fireT = 1e9; c.swingT = 1e9;   // no weapon in the forced tick
  });
  let r = S.step(c, {type: 'tick', move: STILL}).state, e = r.enemies.at(-1);
  return change(r, c => {
    const n = c.enemies.find(o => o.id === e.id);
    Object.assign(n, {kind, x, y, r: T[kind].r, hp: T[kind].hp, maxHp: T[kind].hp, fireT: kind === 'ranged' ? T.ranged.every : 0});
    n.speed = still ? 0 : T[kind].speed * (1 + s.years / T.speedYears);
    c.years = s.years; c.spawnT = s.spawnT; c.fireT = s.fireT; c.swingT = s.swingT;
  });
}

/* Reach the upgrade choice from a fresh run's first tour. */
export function toPick(s) {
  s = nearTourEnd(noSpawns(s));
  return until(s, x => x.mode === 'pick').state;
}
