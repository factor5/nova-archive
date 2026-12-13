/* Invariants over many fixed seeds (README 9.1), played by a simple scripted player and checked after every step: villagers
   always add up to the whole village; the dead stay dead; step never changes the state it was given; the state round-trips
   through JSON unchanged; the same seed and actions give the same run. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, SEEDS, allActions} from './helpers.js';
import {stream} from '../../sim/rng.js';

/* A scripted player: from all allowed actions, a seeded pick, with End day once the hours are nearly gone. */
function playRun(seed) {
  let s = S.newRun(seed);
  const pick = stream({rng: seed ^ 0x9e3779b9});
  const log = [], states = [s];
  for (let guard = 0; guard < 5000 && !s.end; guard++) {
    const can = allActions(s).filter(a => S.canDo(s, a) && a.type !== 'endDay');
    const a = s.phase === 'day' && (s.hours < 2 || pick.float() < 0.08) ? {type: 'endDay'} : can.length ? pick.pick(can) : {type: 'endDay'};
    const before = JSON.stringify(s);
    const {state} = S.step(s, a);
    assert.equal(JSON.stringify(s), before, 'step changed the state it was given');
    log.push(a); s = state; states.push(s);
  }
  assert.ok(s.end, `seed ${seed} never ended`);
  return {log, states};
}

test('invariants hold after every step', () => {
  for (const seed of SEEDS) {
    const {states} = playRun(seed);
    const total = states[0].people.length;
    for (let i = 0; i < states.length; i++) {
      const s = states[i];
      assert.equal(s.people.length, total);
      const gone = s.people.filter(v => v.state === 'dead' || v.state === 'fled').length;
      assert.equal(S.living(s) + gone, total, 'the living, the dead and the fled add up to the whole village');
      assert.deepEqual(JSON.parse(JSON.stringify(s)), s, 'JSON round-trip');
      if (i) for (const v of states[i - 1].people) if (v.state === 'dead') assert.equal(s.people[v.id].state, 'dead', 'the dead stay dead');
      assert.ok(s.coop >= 0 && s.coop <= S.tuning.coop.max);
      assert.ok(s.granary >= 0 && s.medicine >= 0 && s.hours >= 0);
    }
  }
});

test('the same seed and actions give the same run', () => {
  for (const seed of SEEDS.slice(0, 10)) {
    const {log, states} = playRun(seed);
    let s = S.newRun(seed);
    for (const a of log) s = S.step(s, a).state;
    assert.deepEqual(s, states.at(-1));
  }
});
