/* Dusk (README 4.6, 9.1): the evening runs in a fixed order, and the events come out in that order. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, dayOf, change, play} from './helpers.js';

const ORDER = [
  ['helperBuried', 'helperCarried', 'orderFailed'],   // 1. work orders
  ['edwinBuried', 'grain'],                          // 2. roles
  ['fed', 'hunger'],                                 // 3. food
  ['mass', 'fell', 'critical', 'eased', 'recovered', 'died'],   // 4. the plague
  ['coop'],                                          // 5. cooperation
  ['fled'],                                          // 6. fleeing
  ['dawn', 'end'],                                   // 7. the end, or the next dawn
];
const stage = type => ORDER.findIndex(g => g.includes(type));

test('every dusk event belongs to one stage, and the stages come in order', () => {
  for (const seed of SEEDS) {
    let s = change(dayOf(seed), c => { c.coop = T.coop.max; });
    // give work orders so stage 1 has events, then play every day out
    s = play(s, {type: 'order', kind: 'carry', target: 'east', from: 'west'}).state;
    while (!s.end) {
      const {state, events} = S.step(s, {type: 'endDay'});
      const stages = events.map(e => stage(e.type));
      assert.ok(stages.every(x => x >= 0), JSON.stringify(events.map(e => e.type)));
      for (let i = 1; i < stages.length; i++) assert.ok(stages[i] >= stages[i - 1], events.map(e => e.type).join());
      s = state;
      while (s.cards.length) s = S.step(s, {type: 'answer', card: s.cards[0], choice: S.CARDS[s.cards[0]][0]}).state;
      if (!s.end) s = S.step(s, {type: 'startDay'}).state;
    }
  }
});

test('a body buried by a helper today exposes no one tonight', () => {
  const s = change(dayOf(SEEDS[0]), c => {
    for (const v of c.people) v.state = 'healthy';
    Object.assign(c.people.find(v => v.home === 'east'), {state: 'dead', diedDay: c.day - 1});
    c.coop = T.coop.max;
    c.people.find(v => v.named === 'edwin').griefDay = c.day;
  });
  const dead = s.people.find(v => v.state === 'dead');
  const ordered = play(s, {type: 'order', kind: 'bury', target: dead.id, from: 'west'}).state;
  const after = S.step(ordered, {type: 'endDay'}).state;
  for (const v of S.members(after, 'east')) assert.notEqual(v.mark, 'body');
  const left = S.step(s, {type: 'endDay'}).state;
  assert.ok(S.members(left, 'east').some(v => v.mark === 'body'));
});

test('a household flees on the cooperation the dusk ends with', () => {
  const s = change(dayOf(SEEDS[1]), c => {
    for (const v of c.people) v.state = 'healthy';
    c.coop = T.fleeAt + 1;
    c.people.find(v => v.named === 'osric').griefDay = c.day;   // costs cooperation this dusk
  });
  const {events} = S.step(s, {type: 'endDay'});
  assert.ok(events.some(e => e.type === 'coop' && e.reason === 'osricIdle'));
  assert.equal(events.filter(e => e.type === 'fled').length, 1);
});
