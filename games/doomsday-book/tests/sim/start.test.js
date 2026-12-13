/* What varies between runs (README 4.4, 9.1): one visible Sick and 1 or 2 hidden Incubating, each in a different household; the
   visible Sick villager is never a named villager. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS} from './helpers.js';

test('the starting cases', () => {
  for (const seed of SEEDS) {
    const s = S.newRun(seed);
    const sick = s.people.filter(v => v.state === 'sick'), inc = s.people.filter(v => v.state === 'incubating');
    assert.equal(sick.length, T.start.sick);
    assert.ok(inc.length >= T.start.incubating[0] && inc.length <= T.start.incubating[1], `seed ${seed}`);
    assert.ok(sick.every(v => !v.named));
    const homes = [...sick, ...inc].map(v => v.home);
    assert.equal(new Set(homes).size, homes.length, `seed ${seed}: each in another household`);
    assert.deepEqual(s.news.fell, sick.map(v => v.id), 'the visible Sick villager is on the first dawn report');
    assert.equal(s.people.filter(v => v.state !== 'healthy').length, sick.length + inc.length);
  }
});

test('the seed sets thresholds and willingness within their ranges, and a fresh seed varies them', () => {
  const runs = SEEDS.map(seed => S.newRun(seed));
  for (const s of runs) {
    for (const v of s.people) assert.ok(v.threshold >= T.threshold[0] && v.threshold <= T.threshold[1]);
    for (const h of S.HOUSEHOLDS) {
      const w = s.households[h].willingness;
      assert.ok(w >= T.willingness[0] && w <= T.willingness[1]);
    }
  }
  const starts = new Set(runs.map(s => s.people.filter(v => v.state !== 'healthy').map(v => v.id).join()));
  assert.ok(starts.size > 1);
});

test('the village is fixed: households and the five named villagers are the same every run', () => {
  const a = S.newRun(SEEDS[0]), b = S.newRun(SEEDS[1]);
  assert.deepEqual(a.people.map(v => [v.home, v.adult, v.named]), b.people.map(v => [v.home, v.adult, v.named]));
  assert.deepEqual(a.people.filter(v => v.named).map(v => v.named).sort(), S.NAMED.map(n => n.id).sort());
});
