/* Frost (README 12.6): it grows from a locked tile onto one beside it, and locks it unless it is shaken off. Where it may grow is in
   grid.test.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, SEEDS, FIRST, change, gridWith, toGrid, until, play, only, types, solution, unblocked} from './helpers.js';
import {DIRS} from '../../sim/grid.js';

/* Plenty of time, so that the poison does not end the run first, and no black ICE for the turns to run into. */
const calm = s => change(s, c => { c.clock = 1e6; c.grid.cells.forEach(x => { x.black = false; x.m ||= 5; }); });
const frosting = s => until(s, x => x.frost);
const start = calm(gridWith('frost'));
const beside = ({n}, a, b) => DIRS.some(([, dr, dc]) => Math.floor(a / n) + dr === Math.floor(b / n) && a % n + dc === b % n);

test('it starts on a tile beside a locked one, says so, grows, and locks the tile', () => {
  const {state, events} = frosting(start), {cell, from} = state.frost;
  assert.deepEqual(only(events, 'frosting'), [{type: 'frosting', cell, from}]);
  assert.ok(state.grid.cells[from].lock && !state.grid.cells[cell].lock && beside(state.grid, cell, from));
  const r = until(state, x => !x.frost);
  assert.deepEqual(only(r.events, 'crept'), [{type: 'crept', cell}]);
  assert.equal(r.state.tick - state.tick, state.frost.of);
  assert.ok(r.state.grid.cells[cell].lock && !S.canDo(r.state, {type: 'turn', cell}));
});

test('turning the tile shakes it off, and turning another does not', () => {
  const {state} = frosting(start), {cell} = state.frost, other = state.grid.cells.findIndex((c, i) => !c.lock && i !== cell);
  const shaken = play(state, {type: 'turn', cell});
  assert.deepEqual([shaken.state.frost, only(shaken.events, 'shaken')], [null, [{type: 'shaken', cell}]]);
  assert.ok(!shaken.state.grid.cells[cell].lock);
  assert.deepEqual(play(state, {type: 'turn', cell: other}).state.frost, state.frost);
});

test('breaking the lock it comes from stops it, and breaking another does not', () => {
  const two = change(start, c => { c.breakers = 1; }), {state} = frosting(two), {cell, from} = state.frost;
  const broken = lock => until(play(change(state, c => { c.frost.of = 1e6; c.grid.cells[lock].lock = true; }), {type: 'press', cell: lock}).state, x => !x.held);
  const r = broken(from);
  assert.deepEqual([r.state.frost, only(r.events, 'shaken')], [null, [{type: 'shaken', cell}]]);
  assert.equal(broken(state.grid.cells.findIndex((c, i) => i !== from && i !== cell)).state.frost.cell, cell);
});

test('left alone it takes one tile after another until none is left, then stays quiet', () => {
  const full = until(start, x => x.grid.cells.every(c => c.lock)).state;
  assert.deepEqual(types(until(full, x => x.tick === full.tick + 2 * full.thaw + 2).events), []);
});

test('with no locked tile on the grid there is none', () => {
  const s = change(start, c => { c.arming = 0; c.grid.cells.forEach(x => { x.lock = false; }); });
  assert.deepEqual(types(until(s, x => x.tick === s.tick + 3 * s.thaw).events), []);
});

test('a finished line stops it, and the next grid starts without it', () => {
  const open = unblocked(start), turns = solution(open), last = turns.at(-1), late = play(open, ...turns.slice(0, -1)).state;
  const one = {cell: late.grid.cells.findIndex((c, i) => i !== last.cell && !c.lock), from: last.cell, ticks: 0, of: 1e6};
  const done = play(change(late, c => { c.frost = one; }), last);
  assert.deepEqual([done.state.mode, done.state.frost], ['live', null]);
  const s = frosting(start).state, next = until(change(s, c => { c.mode = 'live'; c.modeTicks = 0; }), x => x.mode === 'play').state;
  assert.equal(next.frost, null);
});

test('deep in a run it grows faster, and never in no time', () => {
  const at = number => frosting(calm(change(start, c => { c.grid.number = number; }))).state.frost.of;
  const {frostFasterAfter} = S.tuning, times = [frostFasterAfter, frostFasterAfter + 20, frostFasterAfter + 500].map(at);
  assert.ok(times[0] > times[1] && times[1] >= times[2] && times[2] > 0, String(times));
});

test('grids before it unlocks have none', () => {
  for (const seed of SEEDS.slice(0, 3)) {
    const s = change(toGrid(S.newRun(seed), FIRST.frost - 1), c => { c.clock = 2000; });
    assert.ok(!types(until(s, x => x.end || x.tick === s.tick + 1900).events).includes('frosting'));
  }
});
