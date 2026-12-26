/* Shared helpers for Icebreaker's simulation tests (README 10.7). States are made by the real simulation, then given small named
   changes; never hand-written. Tests read numbers from sim/tuning.js and never state one. */
import * as S from '../../sim/index.js';
import {rot1} from '../../sim/grid.js';

export {S};
export const T = S.tuning;
export const SEEDS = Array.from({length: 20}, (_, i) => 1000 + i * 7919);
export const TICK = {type: 'tick'};

/* Apply actions in order, returning the last state and all events. */
export function play(s, ...actions) {
  const events = [];
  for (const a of actions) { const r = S.step(s, a); s = r.state; events.push(...r.events); }
  return {state: s, events};
}

/* Tick until pred(state) holds; fails if the run ends first or it never does. */
export function until(s, pred, guard = 20000) {
  const events = [];
  for (let i = 0; !pred(s); i++) {
    if (s.end || i >= guard) throw new Error(`until: not reached, ${s.end ? 'the run ended' : 'gave up'}`);
    const r = S.step(s, TICK); s = r.state; events.push(...r.events);
  }
  return {state: s, events};
}
export const toEnd = s => until(s, x => x.end);

/* A copy of a state with a named change applied by fn(copy). */
export const change = (s, fn) => { const c = structuredClone(s); fn(c); return c; };
export const withClock = (s, ticks) => change(s, c => { c.clock = ticks; });
export const withBreakers = (s, n) => change(s, c => { c.breakers = n; });

export const types = events => events.map(e => e.type);
export const only = (events, type) => events.filter(e => e.type === type);

/* The turns that finish the grid: every path tile to its solution, from the entry on. */
export function solution(s) {
  return s.grid.path.flatMap(cell => {
    const c = s.grid.cells[cell], turns = [];
    for (let m = c.m; m !== c.sol; m = rot1(m)) turns.push({type: 'turn', cell});
    return turns;
  });
}
/* Finish the grid at once (in no game time, so black ICE is still arming if the grid has just started). */
export const solve = s => play(s, ...solution(s));
export const toCard = s => until(solve(s).state, x => x.mode === 'card');
export const nextGrid = s => until(toCard(s).state, x => x.mode === 'play').state;
export function toGrid(s, number) { while (s.grid.number < number) s = nextGrid(s); return s; }

/* A run on the first grid with this ICE. */
export const FIRST = {lock: T.lockFrom, black: T.blackFrom, creep: T.creepFrom};
export const gridWith = (ice, seed = SEEDS[0]) => toGrid(S.newRun(seed), FIRST[ice]);

export const findCell = (s, pred) => s.grid.cells.findIndex(pred);
export const lockedCell = s => findCell(s, c => c.lock);
export const freeCell = s => findCell(s, c => !c.lock && !c.black);

/* Put black ICE above or below the entry tile, which one turn then points at it with the line live; returns that tile too. */
export function besideBlack(s) {
  const {n, r0} = s.grid, entry = r0 * n, below = r0 < n - 1;
  const state = change(s, c => {
    Object.assign(c.grid.cells[below ? entry + n : entry - n], {m: 0, black: true, lock: false, path: false});
    Object.assign(c.grid.cells[entry], {m: below ? 6 : 12, lock: false});   // the turn makes it west + south, or west + north
  });
  return {state, entry};
}
