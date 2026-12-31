/* Shared helpers for Icebreaker's simulation tests (README 10.7). States are made by the real simulation, then given small named
   changes; never hand-written. Tests read the rule numbers from sim/tuning.js and never state one. */
import * as S from '../../sim/index.js';
import {E, S as SOUTH, W} from '../../sim/grid.js';

export {S};
export const T = S.tuning;
export const LEVELS = ['easy', 'normal', 'hard'];
export const SEEDS = Array.from({length: 20}, (_, i) => 1000 + i * 7919);
export const TICK = {type: 'tick'};

/* Apply actions in order, returning the last state and all events. */
export function play(s, ...actions) {
  const events = [];
  for (const a of actions) { const r = S.step(s, a); s = r.state; events.push(...r.events); }
  return {state: s, events};
}

/* Tick until pred(state) holds; fails if the run ends first or it never does. */
export function until(s, pred, guard = 1e6) {
  const events = [];
  for (let i = 0; !pred(s); i++) {
    if (s.end || i >= guard) throw new Error(`until: not reached, ${s.end ? 'the run ended' : 'gave up'}`);
    const r = S.step(s, TICK); s = r.state; events.push(...r.events);
  }
  return {state: s, events};
}
export const toEnd = s => until(s, x => x.end);

export const ticksFor = secs => Math.round(secs / S.TICK);

/* A copy of a state with a named change applied by fn(copy). */
export const change = (s, fn) => { const c = structuredClone(s); fn(c); return c; };
export const withClock = (s, ticks) => change(s, c => { c.clock = ticks; });
export const withBreakers = (s, n) => change(s, c => { c.breakers = n; });

export const types = events => events.map(e => e.type);
export const only = (events, type) => events.filter(e => e.type === type);

/* The turns that finish a grid with no lock in the way: the path tiles to their solution, from the entry on, until the line goes live
   (another route may finish it before the last path tile). */
export function solution(s) {
  const turns = [];
  for (const cell of s.grid.path) while (s.mode === 'play' && s.grid.cells[cell].m !== s.grid.cells[cell].sol) {
    const turn = {type: 'turn', cell};
    turns.push(turn);
    s = S.step(s, turn).state;
  }
  return turns;
}
/* The path tiles that are locked the wrong way round, and the grid without those locks. */
export const blockers = s => s.grid.path.filter(i => s.grid.cells[i].lock && s.grid.cells[i].m !== s.grid.cells[i].sol);
export const unblocked = s => change(s, c => { for (const i of blockers(s)) c.grid.cells[i].lock = false; });
/* Finish the grid at once (in no game time, so black ICE is still arming if the grid has just started), the locks in the way gone. */
export const solve = s => { const open = unblocked(s); return play(open, ...solution(open)); };
export const toCard = s => until(solve(s).state, x => x.mode === 'card');
export const nextGrid = s => until(toCard(s).state, x => x.mode === 'play').state;
export function toGrid(s, number) { while (s.grid.number < number) s = nextGrid(s); return s; }

/* A run on the first grid with this ICE, or with a shard. */
export const FIRST = Object.fromEntries(Object.entries(S.NEWS).map(([k, from]) => [k, T[from]]));
export const gridWith = (ice, seed = SEEDS[0]) => toGrid(S.newRun(seed), FIRST[ice]);

export const findCell = (s, pred) => s.grid.cells.findIndex(pred);
export const lockedCell = s => findCell(s, c => c.lock);
export const freeCell = s => findCell(s, c => !c.lock && !c.black);

/* Put black ICE above or below the entry tile, which one turn then points at it with the line live; returns that tile too. */
export function besideBlack(s) {
  const {n, r0} = s.grid, entry = r0 * n, below = r0 < n - 1;
  const state = change(s, c => {
    Object.assign(c.grid.cells[below ? entry + n : entry - n], {m: 0, black: true, lock: false, path: false});
    Object.assign(c.grid.cells[entry], {m: below ? E | SOUTH : SOUTH | W, lock: false});   // a turn makes it south + west, or west + north
  });
  return {state, entry};
}
