/* Press and hold: an icebreaker dissolves a lock (README 4.2, 4.5, 10.4). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, TICK, play, until, gridWith, lockedCell, freeCell, withBreakers, withClock} from './helpers.js';

const s = withBreakers(gridWith('lock'), 1), cell = lockedCell(s);
const press = {type: 'press', cell};
const held = play(s, press).state;
const letGo = x => until(x, y => !y.held);

test('holding a locked tile long enough spends one icebreaker and dissolves the lock', () => {
  const {state, events} = letGo(held);
  assert.deepEqual(events, [{type: 'broke', cell}]);
  assert.equal(state.breakers, s.breakers - 1);
  assert.equal(state.grid.cells[cell].lock, false);
  assert.equal(state.grid.cells[cell].m, s.grid.cells[cell].m);
  assert.ok(S.canDo(state, {type: 'turn', cell}));
});

test('letting go early is refused and spends nothing', () => {
  const {state, events} = play(held, TICK, {type: 'release'});
  assert.deepEqual(events, [{type: 'refused', cell}]);
  assert.equal(state.held, null);
  assert.equal(state.breakers, s.breakers);
  assert.ok(state.grid.cells[cell].lock);
});

test('with no icebreaker left the hold is refused at its end and the tile stays locked', () => {
  const {state, events} = letGo(withBreakers(held, 0));
  assert.deepEqual(events, [{type: 'refused', cell}]);
  assert.equal(state.breakers, 0);
  assert.ok(state.grid.cells[cell].lock);
});

test('a cancelled hold is silent, spends nothing, and the next hold starts from the beginning', () => {
  const nearly = until(held, x => letGo(x).state.tick === x.tick + 1).state;
  const {state, events} = play(nearly, {type: 'cancel'});
  assert.deepEqual(events, []);
  assert.equal(state.breakers, s.breakers);
  assert.ok(play(state, press, TICK).state.held);
});

test('while a tile is held no tile can be turned or pressed', () => {
  assert.ok(!S.canDo(held, {type: 'turn', cell: freeCell(held)}));
  assert.ok(!S.canDo(held, press));
});

test('only a locked tile can be pressed, and only a held one let go', () => {
  assert.ok(!S.canDo(s, {type: 'press', cell: freeCell(s)}));
  assert.ok(!S.canDo(s, {type: 'release'}));
  assert.ok(!S.canDo(s, {type: 'cancel'}));
});

test('the poison running out during a hold ends the run with nothing held', () => {
  const {state} = play(withClock(held, 1), TICK);
  assert.deepEqual(state.end, {by: 'time'});
  assert.equal(state.held, null);
});
