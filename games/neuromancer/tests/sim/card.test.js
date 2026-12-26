/* A cracked core and the grid card (README 3, 4.4, 4.5). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, FIRST, play, solve, until, toCard, change, withClock, only} from './helpers.js';

const cracked = s => { const r = until(solve(s).state, x => x.mode === 'card'); return {state: r.state, event: only(r.events, 'cracked')[0]}; };

test('cracking adds time to the clock and tells how much', () => {
  const s = withClock(S.newRun(SEEDS[0]), 600), {state, event} = cracked(s);
  assert.ok(event.added > 0);
  assert.equal(state.clock, s.clock + event.added);
  assert.equal(state.card.added, event.added);
});

test('the clock never holds more than its maximum, and the card tells what was really added', () => {
  const s = change(S.newRun(SEEDS[0]), c => { c.clock = Math.round(T.clockMax / S.TICK) - 1; });
  const {state, event} = cracked(s);
  assert.equal(S.seconds(state.clock), T.clockMax);
  assert.equal(event.added, 1);
});

test('every so many cores give an icebreaker, never past the most that can be held', () => {
  const at = (cores, breakers) => cracked(change(S.newRun(SEEDS[0]), c => { c.cores = cores; c.breakers = breakers; }));
  const due = at(T.breakerEvery - 1, 0), full = at(T.breakerEvery - 1, T.breakersMax), notDue = at(T.breakerEvery, 0);
  assert.deepEqual([due.state.breakers, due.event.gained], [1, 1]);
  assert.deepEqual([full.state.breakers, full.event.gained], [T.breakersMax, 0]);
  assert.deepEqual([notDue.state.breakers, notDue.event.gained], [0, 0]);
});

test('the card before the first grid with an ICE type names it, and no other card does', () => {
  let s = S.newRun(SEEDS[0]);
  const last = Math.max(...Object.values(FIRST));
  for (let g = 1; g <= last; g++) {
    const {state, event} = cracked(s), want = S.ICE.filter(k => FIRST[k] === g + 1);
    assert.deepEqual(event.news, want, `the card after grid ${g}`);
    assert.deepEqual(state.card.news, want);
    s = until(state, x => x.mode === 'play').state;
  }
});

test('the card stops the clock and goes on by itself', () => {
  const s = toCard(S.newRun(SEEDS[0])).state;
  const {state, events} = until(s, x => x.mode === 'play');
  assert.equal(state.clock, s.clock);
  assert.equal(state.tick - s.tick, s.card.ticks);
  assert.deepEqual(events, [{type: 'gridStarted', number: 2}]);
  assert.equal(state.card.endedBy, 'time');
});

test('goOn is refused while the card has just appeared, then starts the next grid sooner', () => {
  const s = toCard(S.newRun(SEEDS[0])).state, go = {type: 'goOn'};
  assert.ok(!S.canDo(s, go));
  assert.throws(() => S.step(s, go));
  const ready = until(s, x => S.canDo(x, go)).state;
  assert.equal(ready.mode, 'card');
  const {state, events} = play(ready, go);
  assert.deepEqual(events, [{type: 'gridStarted', number: 2}]);
  assert.equal(state.mode, 'play');
  assert.equal(state.card.endedBy, 'tap');
});

test('goOn only works on the card', () => {
  const s = S.newRun(SEEDS[0]);
  assert.ok(!S.canDo(s, {type: 'goOn'}));
  assert.ok(!S.canDo(solve(s).state, {type: 'goOn'}));
});

test('flavour lines vary and stay in range', () => {
  const lines = SEEDS.map(seed => cracked(S.newRun(seed)).event.line);
  assert.ok(lines.every(l => Number.isInteger(l) && l >= 0 && l < S.LINES));
  assert.ok(new Set(lines).size > 1);
});
