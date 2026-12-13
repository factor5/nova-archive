/* How the village falls apart (README 4.8, 9.1): an unburied body costs cooperation per dusk; the least willing household flees
   at low cooperation. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, dayOf, change} from './helpers.js';

/* A day state with every villager healthy and Edwin unable to bury (so bodies stay). */
function quiet(seed, fn) {
  return change(dayOf(seed), c => {
    for (const v of c.people) v.state = 'healthy';
    c.people.find(v => v.named === 'edwin').griefDay = c.day;
    fn(c);
  });
}
const coopEvents = (events, reason) => events.filter(e => e.type === 'coop' && e.reason === reason);

test('a body left past a dusk costs cooperation each dusk, once however many bodies', () => {
  const s = quiet(SEEDS[0], c => {
    for (const v of c.people.filter(v => v.home === 'east').slice(0, 2)) Object.assign(v, {state: 'dead', diedDay: c.day - 1});
  });
  const {events} = S.step(s, {type: 'endDay'});
  assert.equal(coopEvents(events, 'neglect').length, 1);
  assert.equal(coopEvents(events, 'neglect')[0].delta, T.coop.neglect);
});

test('a body that died this dusk costs nothing yet, and a buried one never', () => {
  const s = quiet(SEEDS[1], c => {
    Object.assign(c.people.find(v => v.home === 'east'), {state: 'dead', diedDay: c.day});
    Object.assign(c.people.find(v => v.home === 'west'), {state: 'dead', diedDay: c.day - 1, buried: true});
  });
  assert.equal(coopEvents(S.step(s, {type: 'endDay'}).events, 'neglect').length, 0);
});

test('Edwin buries the oldest bodies first, as many as he can a dusk', () => {
  const s = change(quiet(SEEDS[2], c => {
    const east = c.people.filter(v => v.home === 'east');
    east.forEach((v, i) => Object.assign(v, {state: 'dead', diedDay: c.day - east.length + i}));
  }), c => { c.people.find(v => v.named === 'edwin').griefDay = 0; });
  const {events} = S.step(s, {type: 'endDay'});
  const buried = events.filter(e => e.type === 'edwinBuried').map(e => e.villager);
  const east = s.people.filter(v => v.home === 'east').map(v => v.id);
  assert.deepEqual(buried, east.slice(0, T.burials));
});

test('at low cooperation the least willing household with no named villager and no quarantine flees', () => {
  const s = quiet(SEEDS[3], c => {
    c.coop = T.fleeAt;
    c.households.east.willingness = T.willingness[1];
    c.households.west.willingness = T.willingness[1];
    c.households.brook.willingness = T.willingness[0];
    c.households.east.quarantined = true;
    c.people.find(v => v.named === 'osric').griefDay = 0;
  });
  const {state, events} = S.step(s, {type: 'endDay'});
  const fled = events.filter(e => e.type === 'fled');
  assert.equal(fled.length, 1, 'one household a dusk');
  assert.equal(fled[0].household, 'west');
  for (const v of S.members(state, 'west')) assert.equal(v.state, 'fled');
  assert.equal(state.households.west.fled, true);
});

test('a household whose named villager has died can flee', () => {
  const s = quiet(SEEDS[5], c => {
    c.coop = T.fleeAt;
    for (const h of S.HOUSEHOLDS) c.households[h].willingness = T.willingness[1];
    Object.assign(c.people.find(v => v.named === 'walter'), {state: 'dead', diedDay: c.day - 1, buried: true});
    c.people.find(v => v.named === 'osric').griefDay = 0;
  });
  const fled = S.step(s, {type: 'endDay'}).events.filter(e => e.type === 'fled');
  assert.deepEqual(fled.map(e => e.household), ['farm'], 'the Farm, first in order among the least willing');
});

test('nobody flees while cooperation is above the line', () => {
  const s = quiet(SEEDS[4], c => { c.coop = T.fleeAt + 2; c.people.find(v => v.named === 'osric').griefDay = 0; });
  assert.equal(S.step(s, {type: 'endDay'}).events.filter(e => e.type === 'fled').length, 0);
});

test('grief: a named villager does not work the day after a death at home or in close kin', () => {
  const s = change(dayOf(SEEDS[5]), c => {
    for (const v of c.people) v.state = 'healthy';
    const wife = c.people.filter(v => v.home === 'grave' && v.adult)[1];
    Object.assign(wife, {state: 'critical'});
  });
  const after = S.step(s, {type: 'endDay'}).state;
  assert.equal(S.roleWorks(after, 'edwin'), false, 'his household');
  assert.equal(S.roleWorks(after, 'joan'), false, 'her sister');
  assert.equal(S.roleWorks(after, 'walter'), true);
});
