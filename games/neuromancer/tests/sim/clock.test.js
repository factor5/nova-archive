/* The poison: the run's one clock (README 4.4). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, TICK, play, solve, until, toEnd, withClock, ticksFor, only, types} from './helpers.js';

test('the clock runs one tick at a time in play and ends the run at zero', () => {
  const s = S.newRun(SEEDS[0]);
  assert.equal(play(s, TICK).state.clock, s.clock - 1);
  const {state, events} = toEnd(s);
  assert.equal(state.tick, s.clock);
  assert.equal(state.clock, 0);
  assert.deepEqual(state.end, {by: 'time'});
  assert.deepEqual(events.at(-1), {type: 'ended', by: 'time', cores: 0});
});

test('after the end every action is refused', () => {
  const s = toEnd(S.newRun(SEEDS[0])).state;
  for (const type of S.ACTION_TYPES) {
    assert.ok(!S.canDo(s, {type, cell: 0}), type);
    assert.throws(() => S.step(s, {type, cell: 0}), type);
  }
});

test('the heart beats once for each of the last seconds', () => {
  const {events} = toEnd(S.newRun(SEEDS[0]));
  assert.deepEqual(only(events, 'heartbeat').map(e => e.left), Array.from({length: T.beatFrom}, (_, i) => T.beatFrom - i));
});

test('the heart stops for the grid card and beats again when the clock comes back to its last seconds', () => {
  const s = withClock(S.newRun(SEEDS[0]), ticksFor(1.5));   // a second and a half left
  const beating = play(s, TICK);
  assert.deepEqual(types(beating.events), ['heartbeat']);
  const next = until(solve(beating.state).state, x => x.grid.number === 2);
  assert.equal(only(next.events, 'heartbeat').length, 0);
  assert.ok(only(toEnd(next.state).events, 'heartbeat')[0].left > beating.events[0].left);
});
