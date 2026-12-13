/* The two dilemmas (README 4.9, 9.1): each card at most once per run, and only when its condition is met. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, PLENTY, dayOf, change, play} from './helpers.js';

const toDawn = (s, fn) => S.step(change(s, fn), {type: 'endDay'}).state;

test('The last bread comes the first dawn the granary cannot feed every household, and only once', () => {
  const s = dayOf(SEEDS[0]);
  const plenty = toDawn(s, c => { c.granary = PLENTY; });
  assert.deepEqual(plenty.cards, []);
  const short = toDawn(s, c => { c.granary = 0; for (const v of c.people) if (v.named === 'walter') v.state = 'sick'; });
  assert.deepEqual(short.cards, ['bread']);
  assert.equal(S.why(short, {type: 'startDay'}), 'card');
  const answered = play(short, {type: 'answer', card: 'bread', choice: 'sick'}).state;
  assert.equal(answered.sharing, 'sick');
  assert.equal(S.why(answered, {type: 'startDay'}), null);
  const again = toDawn(S.step(answered, {type: 'startDay'}).state, c => { c.granary = 0; });
  assert.deepEqual(again.cards, []);
});

test('The steward\'s chest comes the first dawn after medicine reaches 0, and only once', () => {
  const s = dayOf(SEEDS[1]);
  assert.deepEqual(toDawn(s, c => { c.granary = PLENTY; }).cards, []);
  const out = toDawn(s, c => { c.granary = PLENTY; c.medicine = 0; });
  assert.deepEqual(out.cards, ['chest']);
  const left = play(out, {type: 'answer', card: 'chest', choice: 'leave'}).state;
  assert.equal(left.medicine, 0);
  const again = toDawn(S.step(left, {type: 'startDay'}).state, c => { c.granary = PLENTY; });
  assert.deepEqual(again.cards, []);
});

test('Ask Hugh: he gives the chest only at or above the Manor\'s willingness; if he refuses the other two remain', () => {
  const s = toDawn(dayOf(SEEDS[2]), c => { c.granary = PLENTY; c.medicine = 0; });
  const yes = play(change(s, c => { c.coop = c.households.manor.willingness; }), {type: 'answer', card: 'chest', choice: 'ask'});
  assert.equal(yes.state.medicine, T.chest);
  assert.deepEqual(yes.state.cards, []);
  const no = play(change(s, c => { c.coop = c.households.manor.willingness - 1; }), {type: 'answer', card: 'chest', choice: 'ask'});
  assert.equal(no.events[0].type, 'chestRefused');
  assert.deepEqual(no.state.cards, ['chest']);
  assert.equal(no.state.households.manor.known, true);
  assert.equal(S.why(no.state, {type: 'answer', card: 'chest', choice: 'ask'}), 'choice');
  const taken = play(no.state, {type: 'answer', card: 'chest', choice: 'take'}).state;
  assert.equal(taken.medicine, T.chest);
  assert.equal(taken.coop, Math.max(0, no.state.coop + T.coop.takeChest));
});

test('the sharing rule decides who goes short', () => {
  const base = change(dayOf(SEEDS[3]), c => {
    for (const v of c.people) v.state = 'healthy';
    c.people.find(v => v.home === 'east').state = 'sick';
    for (const v of c.people) if (v.named === 'walter') v.griefDay = c.day;
    c.granary = S.members(c, 'east').length;   // just enough for one household
  });
  const fedOf = (sharing, h) => S.step(change(base, c => { c.sharing = sharing; }), {type: 'endDay'}).events
    .find(e => e.type === 'fed' && e.household === h);
  assert.equal(fedOf('sick', 'east').rations, fedOf('sick', 'east').want);
  assert.ok(fedOf('equal', 'east').rations < fedOf('equal', 'east').want);
  assert.ok(fedOf('workers', 'east').rations < fedOf('workers', 'east').want);
});
