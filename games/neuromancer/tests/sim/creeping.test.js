/* Creeping ICE (README 4.5). Which tiles it may pick is in grid.test.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, SEEDS, change, gridWith, until, solve, only, types} from './helpers.js';

/* Plenty of time, so that the poison does not end the run first. */
const untimed = s => change(s, c => { c.clock = 1e6; });
const crept = (s, n) => { const from = s.grid.cells.filter(c => c.lock).length; return until(s, x => x.grid.cells.filter(c => c.lock).length === from + n); };

test('it locks one tile at a time, says which, and keeps going at the same pace', () => {
  const s = untimed(gridWith('creep')), first = crept(s, 1), second = crept(first.state, 1);
  for (const [before, r] of [[s, first], [first.state, second]]) {
    const [e, ...more] = only(r.events, 'crept');
    assert.equal(more.length, 0);
    assert.ok(!before.grid.cells[e.cell].lock && r.state.grid.cells[e.cell].lock);
    assert.ok(!S.canDo(r.state, {type: 'turn', cell: e.cell}));
  }
  assert.equal(second.state.tick - first.state.tick, first.state.tick - s.tick);
});

test('a grid stays solvable after it has locked everything it can', () => {
  for (const seed of SEEDS.slice(0, 5)) {
    const s = untimed(gridWith('creep', seed));
    const free = s.grid.cells.filter(c => !c.path && !c.lock && !c.black).length;
    const full = crept(s, free).state;
    // with nothing left to lock it stays quiet
    const later = until(full, x => x.tick === full.tick + 2 * s.creeping);
    assert.equal(only(later.events, 'crept').length, 0);
    // armed black ICE could end the run on the way to the solution, which is not the point here
    assert.equal(solve(change(later.state, c => { c.arming = 1; })).state.mode, 'live', `seed ${seed}`);
  }
});

test('grids before it unlocks have none', () => {
  const {events} = until(S.newRun(SEEDS[0]), x => x.end);
  assert.ok(!types(events).includes('crept'));
});
