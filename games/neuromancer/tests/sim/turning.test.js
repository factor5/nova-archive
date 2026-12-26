/* Turning tiles and finishing the line (README 4.2, 4.3). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, SEEDS, play, solve, solution, until, gridWith, lockedCell, freeCell, findCell, types, TICK} from './helpers.js';

const N = 1, E = 2, SO = 4, W = 8;
const CLOCKWISE = {[N]: E, [E]: SO, [SO]: W, [W]: N};

test('a turn moves every line of the tile to the next side clockwise, and four turns bring it back', () => {
  const s = S.newRun(SEEDS[0]), cell = freeCell(s), before = s.grid.cells[cell].m;
  const {state, events} = play(s, {type: 'turn', cell});
  const want = [N, E, SO, W].filter(b => before & b).reduce((m, b) => m | CLOCKWISE[b], 0);
  assert.equal(state.grid.cells[cell].m, want);
  assert.deepEqual(events[0], {type: 'turned', cell});
  assert.deepEqual(play(s, ...Array(4).fill({type: 'turn', cell})).state.grid.cells[cell].m, before);
});

test('locked tiles, black ICE and cells off the grid cannot be turned', () => {
  const locked = gridWith('lock'), black = gridWith('black');
  assert.ok(!S.canDo(locked, {type: 'turn', cell: lockedCell(locked)}));
  assert.ok(!S.canDo(black, {type: 'turn', cell: findCell(black, c => c.black)}));
  for (const cell of [-1, locked.grid.cells.length, 0.5, undefined, 'length']) assert.ok(!S.canDo(locked, {type: 'turn', cell}), `${cell}`);
});

test('the line goes live with the turn that joins the entry to the core, and not before', () => {
  for (const seed of SEEDS) {
    const s = S.newRun(seed), turns = solution(s);
    const almost = play(s, ...turns.slice(0, -1));
    assert.ok(!types(almost.events).includes('wentLive'), `seed ${seed}: too early`);
    const {state, events} = play(almost.state, turns.at(-1));
    assert.deepEqual(types(events), ['turned', 'wentLive']);
    assert.equal(state.mode, 'live');
    for (const cell of [s.grid.path[0], s.grid.path.at(-1)]) assert.ok(state.live.includes(cell), `seed ${seed}: the line misses tile ${cell}`);
  }
});

test('while the finished line shows, nothing can be turned and the clock stands still; then the core is cracked', () => {
  const s = solve(S.newRun(SEEDS[0])).state;
  assert.ok(!S.canDo(s, {type: 'turn', cell: freeCell(s)}));
  assert.equal(play(s, TICK).state.clock, s.clock);
  const {state, events} = until(s, x => x.mode === 'card');
  assert.deepEqual(types(events), ['cracked']);
  assert.equal(state.cores, 1);
});
