/* End of a run (README 4.10, 9.1): the net opens after the last day's dusk; the run ends early only when the village is empty;
   the score counts Sick and Critical, never the fled. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, dayOf, change, endDay} from './helpers.js';

test('the net opens after the last day\'s dusk, not before', () => {
  let s = dayOf(SEEDS[0]);
  s = change(s, c => { for (const v of c.people) v.state = 'healthy'; });
  for (let d = 1; d < T.days; d++) { s = endDay(s).state; assert.equal(s.end, null, `day ${d}`); }
  assert.equal(s.day, T.days);
  const {state, events} = endDay(s);
  assert.equal(state.end.reason, 'net');
  assert.equal(events.at(-1).type, 'end');
  assert.throws(() => S.step(state, {type: 'endDay'}));
});

test('the run ends early only when every villager is dead or fled', () => {
  const s = change(dayOf(SEEDS[1]), c => {
    c.people.forEach((v, i) => { v.state = i % 2 ? 'fled' : 'dead'; v.diedDay = 1; });
    c.people[0].state = 'critical';
  });
  const {state} = endDay(s);
  assert.equal(state.end.reason, 'empty');
  assert.equal(state.end.score, 0);
  const low = change(dayOf(SEEDS[1]), c => { c.coop = 0; for (const v of c.people) v.state = 'healthy'; });
  assert.equal(endDay(low).state.end, null, 'low cooperation never ends a run');
});

test('the score is the living, Sick and Critical included, never the fled or dead', () => {
  let s = change(dayOf(SEEDS[2]), c => {
    for (const v of c.people) v.state = 'healthy';
    c.day = T.days;
    const [a, b, d, f] = c.people.filter(v => !v.named);
    a.state = 'sick'; b.state = 'critical'; b.tended = true; d.state = 'dead'; f.state = 'fled';
    c.coop = T.coop.max;
  });
  const {state} = endDay(s);
  const expect = s.people.length - 2;
  assert.equal(state.end.score, expect);
  assert.equal(S.score(state), expect);
});
