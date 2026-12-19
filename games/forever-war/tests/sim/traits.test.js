/* The tech gap (README 4.4): enemy traits unlock in order as the years add up, and the enemy comes faster and more often. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, run, ticks, until, withYears, nearTourEnd, noSpawns, change, SEEDS, ticksFor} from './helpers.js';

const kindsSpawned = (s, n) => {
  const seen = new Set();
  for (let i = 0; i < n; i++) {
    s = change(s, c => { c.spawnT = 0; c.fireT = 1e9; c.player.hurtT = 1e9; });
    s = ticks(s, 1).state;
    for (const e of s.enemies) seen.add(e.kind);
  }
  return seen;
};

test('traits unlock in order at their years', () => {
  assert.deepEqual(S.unlocked(0), []);
  for (const [i, tr] of S.TRAITS.entries()) {
    assert.deepEqual(S.unlocked(T.unlock[tr]), S.TRAITS.slice(0, i + 1));
    assert.deepEqual(S.unlocked(T.unlock[tr] - 1), S.TRAITS.slice(0, i));
  }
});

test('only basic enemies before the first unlock; every unlocked kind shows up after', () => {
  const first = Math.min(...Object.values(T.unlock));
  assert.deepEqual([...kindsSpawned(withYears(run(), first - 1), 200)], ['basic']);
  const all = kindsSpawned(withYears(run(), Math.max(...Object.values(T.unlock))), 400);
  for (const k of ['basic', ...S.TRAITS]) assert.ok(all.has(k), k);
  assert.ok(!all.has('piece'), 'pieces come only from a splitter');
});

test('a locked trait never spawns', () => {
  for (const tr of S.TRAITS) {
    const seen = kindsSpawned(withYears(run(), T.unlock[tr] - 1), 200);
    for (const k of seen) assert.ok(k === 'basic' || S.unlocked(T.unlock[tr] - 1).includes(k), `${k} before ${tr} unlocked`);
  }
});

test('the jump card names the traits that jump unlocked', () => {
  for (const seed of SEEDS) {
    let s = run(seed);
    for (let tour = 0; tour < 6; tour++) {
      const before = s.years;
      const r = until(nearTourEnd(noSpawns(s)), x => x.mode === 'card');
      const j = r.events.find(e => e.type === 'jumped');
      assert.deepEqual(j.traits, S.TRAITS.filter(tr => before < T.unlock[tr] && j.total >= T.unlock[tr]));
      s = S.step(ticks(r.state, ticksFor(T.cardSeconds)).state, {type: 'pick', card: 0}).state;
      s = until(s, x => x.mode === 'fight').state;   // travel to the next tour
    }
  }
});

test('enemies come faster and more often as the years add up', () => {
  const spawnGap = years => {
    let s = change(withYears(run(), years), c => { c.spawnT = 0; c.player.hurtT = 1e9; });
    s = ticks(s, 1).state;
    return s.spawnT;
  };
  const speedOf = years => {
    const s = ticks(change(withYears(run(), years), c => { c.spawnT = 0; }), 1).state;
    const e = s.enemies[0];
    return e.speed / T[e.kind].speed;
  };
  assert.ok(spawnGap(1000) < spawnGap(0));
  assert.ok(spawnGap(1e7) >= T.spawnMin, 'never below the floor');
  assert.ok(speedOf(1000) > speedOf(0));
});
