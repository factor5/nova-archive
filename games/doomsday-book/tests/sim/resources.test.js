/* Resources and cooperation (README 4.7, 9.1): a refusal is known at once; half rations without Joan; hunger moves by rule. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, PLENTY, dayOf, change, endDay, play} from './helpers.js';

test('a refusal is known at once, when the order is given, and that household\'s willingness is then known', () => {
  const s = change(dayOf(SEEDS[0]), c => { c.coop = c.households.east.willingness - 1; });
  const {state, events} = play(s, {type: 'order', kind: 'carry', target: 'west', from: 'east'});
  assert.equal(events[0].type, 'refused');
  assert.equal(state.orders.length, 0);
  assert.equal(state.households.east.known, true);
  const ok = change(s, c => { c.coop = c.households.east.willingness; });
  const given = play(ok, {type: 'order', kind: 'carry', target: 'west', from: 'east'});
  assert.equal(given.events[0].type, 'ordered');
  assert.equal(given.state.orders.length, 1);
});

test('an accepted order stands even if cooperation falls later that day', () => {
  let s = change(dayOf(SEEDS[1]), c => { c.coop = T.coop.max; c.at = 'west'; });
  s = play(s, {type: 'order', kind: 'carry', target: 'west', from: 'east'}).state;
  s = change(s, c => { c.coop = 0; });
  const {events} = S.step(s, {type: 'endDay'});
  assert.ok(events.some(e => e.type === 'helperCarried' && e.from === 'east'));
});

test('while Joan cannot bake, every household gets half rations', () => {
  const s = change(dayOf(SEEDS[2]), c => {
    const joan = c.people.find(v => v.named === 'joan');
    joan.state = 'sick'; c.granary = PLENTY;
  });
  const {events} = S.step(s, {type: 'endDay'});
  const fed = events.filter(e => e.type === 'fed');
  assert.ok(fed.length);
  for (const e of fed) assert.equal(e.rations, Math.floor(e.want * T.withoutJoan));
  const full = change(s, c => { c.people.find(v => v.named === 'joan').state = 'healthy'; });
  for (const e of S.step(full, {type: 'endDay'}).events.filter(e => e.type === 'fed')) assert.equal(e.rations, e.want);
});

test('short rations drop a household one hunger level; full rations raise it one', () => {
  const s = change(dayOf(SEEDS[3]), c => { c.granary = 0; for (const p of c.people) if (p.named === 'walter') p.state = 'sick'; });
  const a = S.step(s, {type: 'endDay'}).state;
  for (const h of S.HOUSEHOLDS) assert.equal(a.households[h].hunger, 1);
  const b = S.step(change(a, c => { c.phase = 'day'; c.granary = PLENTY; }), {type: 'endDay'}).state;
  for (const h of S.HOUSEHOLDS) if (S.members(b, h).some(S.alive)) assert.equal(b.households[h].hunger, 0);
});

test('Deliver food moves one day of the household\'s rations and wins trust from a Hungry household', () => {
  const s = change(dayOf(SEEDS[4]), c => { c.at = 'east'; c.households.east.hunger = 1; c.coop = T.coop.start; });
  const n = S.members(s, 'east').filter(S.alive).length;
  const {state} = play(s, {type: 'deliver', household: 'east'});
  assert.equal(state.granary, s.granary - n);
  assert.equal(state.coop, s.coop + T.coop.deliverHungry);
  const fed = change(s, c => { c.households.east.hunger = 0; });
  assert.equal(play(fed, {type: 'deliver', household: 'east'}).state.coop, s.coop);
});

test('a quarantine costs cooperation once, when it starts, and lifting it is free from anywhere', () => {
  const s = change(dayOf(SEEDS[5]), c => { c.at = 'brook'; c.coop = T.coop.start; });
  const q = play(s, {type: 'quarantine', household: 'brook'}).state;
  assert.equal(q.coop, s.coop + T.coop.quarantine);
  const away = play(q, {type: 'walk', to: 'farm'}).state;
  const lifted = play(away, {type: 'lift', household: 'brook'}).state;
  assert.equal(lifted.households.brook.quarantined, false);
  assert.equal(lifted.hours, away.hours);
  assert.equal(lifted.coop, q.coop);
});

test('Starving adults cannot be helpers, and neither can named villagers or children', () => {
  const s = change(dayOf(SEEDS[6]), c => { c.coop = T.coop.max; c.households.east.hunger = 2; });
  assert.equal(S.why(s, {type: 'order', kind: 'carry', target: 'west', from: 'east'}), 'hands');
  assert.equal(S.why(s, {type: 'order', kind: 'carry', target: 'west', from: 'church'}), 'hands');
  assert.equal(S.ableHands(s), s.people.filter(v => S.able(s, v)).length);
  assert.ok(s.people.filter(v => S.able(s, v)).every(v => v.adult && !v.named));
});
