/* Actions and time (README 4.5, 9.1): no action starts without the hours to finish it; spent hours stay spent; a disallowed
   action makes step throw, and canDo agrees with step. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, dayOf, change, half, clearCards, allActions} from './helpers.js';

test('an action cannot start without the hours to finish it', () => {
  const s = dayOf(SEEDS[0]);
  const sick = s.people.find(v => v.state === 'sick');
  const there = change(s, c => { c.at = sick.home; c.hours = half(T.cost.tend) - 1; });
  const tend = {type: 'tend', villager: sick.id};
  assert.equal(S.why(there, tend), 'hours');
  assert.throws(() => S.step(there, tend));
  const enough = change(there, c => { c.hours = half(T.cost.tend); });
  assert.equal(S.why(enough, tend), null);
  assert.equal(S.step(enough, tend).state.hours, 0);
});

test('spent hours stay spent: walking back costs the walk again', () => {
  const s = dayOf(SEEDS[1]);
  const out = S.step(s, {type: 'walk', to: 'farm'}).state;
  const back = S.step(out, {type: 'walk', to: 'sick'}).state;
  const walk = S.walkCost('sick', 'farm');
  assert.equal(out.hours, s.hours - walk);
  assert.equal(back.hours, s.hours - 2 * walk);
  assert.equal(back.at, 'sick');
});

test('an action is done where its target is', () => {
  const s = dayOf(SEEDS[2]);
  const away = S.HOUSEHOLDS.find(h => h !== s.at);
  assert.equal(S.why(s, {type: 'examine', household: away}), 'notHere');
  const there = S.step(s, {type: 'walk', to: away}).state;
  assert.equal(S.why(there, {type: 'examine', household: away}), null);
});

test('hours left at dusk are lost: every dawn starts with a full day at the Sick-house', () => {
  let s = dayOf(SEEDS[3]);
  s = S.step(s, {type: 'walk', to: 'farm'}).state;
  s = S.step(s, {type: 'endDay'}).state;
  assert.equal(s.hours, half(T.hours));
  assert.equal(s.at, 'sick');
});

test('a disallowed action makes step throw, and canDo agrees with step', () => {
  for (const seed of SEEDS.slice(0, 10)) {
    let s = dayOf(seed);
    for (const a of allActions(s)) {
      const ok = S.canDo(s, a);
      if (ok) assert.doesNotThrow(() => S.step(s, a), JSON.stringify(a));
      else assert.throws(() => S.step(s, a), JSON.stringify(a));
    }
  }
});

test('nothing but cards and planning happens at dawn', () => {
  const s = clearCards(S.newRun(SEEDS[4]));
  assert.equal(S.why(s, {type: 'walk', to: 'well'}), 'phase');
  assert.equal(S.why(s, {type: 'endDay'}), 'phase');
  assert.equal(S.why(s, {type: 'startDay'}), null);
});
