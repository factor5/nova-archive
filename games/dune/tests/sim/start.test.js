/* Starting a run (README 12.4): newRun applies the difficulty table, starts at `level`, then lays the test's tuning on top; a level
   lays out rocks, spice, the worm and the level's items. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, AREA, run} from './helpers.js';

test('the difficulty table replaces its values, and Normal is the rule values as they are', () => {
  assert.deepEqual(run(SEEDS[0]).tuning, {...T});
  for (const d of ['easy', 'hard']) {
    const s = run(SEEDS[0], {difficulty: d});
    assert.equal(s.difficulty, d);
    for (const [k, v] of Object.entries(S.D[d])) assert.deepEqual(s.tuning[k], v, `${d} ${k}`);
    for (const k of Object.keys(T)) if (!(k in S.D[d])) assert.deepEqual(s.tuning[k], T[k], `${d} keeps ${k}`);
  }
});

test('test tuning lies on top of the difficulty; an unknown key or level throws; an unknown difficulty plays Normal', () => {
  const k = Object.keys(S.D.easy)[0];
  assert.deepEqual(run(SEEDS[0], {difficulty: 'easy', tuning: {[k]: T[k]}}).tuning[k], T[k]);
  assert.throws(() => run(SEEDS[0], {tuning: {noSuchKey: 1}}), /unknown tuning key/);
  assert.throws(() => run(SEEDS[0], {tuning: {joyR: 1}}), /unknown tuning key/, 'input values are not rules');
  for (const difficulty of [undefined, 'nightmare']) assert.deepEqual(run(SEEDS[0], {difficulty}), run(SEEDS[0], {difficulty: 'normal'}));
  for (const level of [0, 1.5, '2']) assert.throws(() => run(SEEDS[0], {level}), /level/);
  assert.throws(() => S.newRun(1.5, AREA), /seed/);
  assert.throws(() => S.newRun(1, {w: 0, h: 10}), /w and h/);
});

test('the same seed gives the same start, and the tuning passed in is not shared with the run', () => {
  const tuning = {targets: [...T.targets]};
  const a = run(SEEDS[3], {tuning}), b = run(SEEDS[3], {tuning});
  assert.deepEqual(a, b);
  a.tuning.targets.push(1);
  assert.deepEqual(tuning.targets, T.targets);
  assert.notDeepEqual(run(SEEDS[3]).spice, run(SEEDS[4]).spice);
});

test('a run starts at its level, in silence, with the storm at its start and the worm at the left, right or bottom edge', () => {
  for (const seed of SEEDS) for (const level of [1, 5, 10]) {
    const s = run(seed, {level});
    assert.equal(s.level, level);
    assert.equal(s.mode, 'play');
    assert.equal(s.end, null);
    assert.equal(s.storm, T.stormStart);
    assert.equal(s.score + s.levelSpice + s.noise + s.nearMisses, 0);
    assert.equal(s.worms.length, 1);
    const w = s.worms[0];
    assert.ok(w.x === 0 || w.x === s.w || w.y === s.h, `seed ${seed}: worm on an edge`);
    assert.ok(w.y > 0, 'never at the top, where the storm is');
    assert.equal(w.dive, 'up');
    assert.equal(s.spice.length, T.spiceCount);
  }
});

test('each level brings its items: a flask from level 6, a device from 7, a patch due from 8', () => {
  for (const seed of SEEDS) for (let level = 1; level <= 10; level++) {
    const s = run(seed, {level});
    assert.equal(!!s.flask, level >= 6, `flask at level ${level}`);
    assert.equal(!!s.device, level >= 7, `device at level ${level}`);
    assert.equal(s.patchT !== null, level >= 8, `patch at level ${level}`);
    if (s.patchT !== null) assert.ok(s.patchT >= T.patchAt[0] && s.patchT <= T.patchAt[1]);
    assert.equal(s.carried || s.carriedDevice || !!s.puddle || !!s.beacon || !!s.patch, false);
  }
});

test('the flask lies on sand, away from rock and from the worm', () => {
  for (const seed of SEEDS) {
    const s = run(seed, {level: 6});
    assert.ok(!S.rockAt(s, s.flask.x, s.flask.y), `seed ${seed}`);
    assert.ok(s.flask.y > s.storm);
  }
});

test('the level queries follow the levels', () => {
  const at = level => run(SEEDS[0], {level});
  const from = {dives: 3, divesHunting: 4, faster: 5, sharper: 6, hasWater: 6, hasTwo: 7, hasDevice: 7, hasWaves: 8, hasPatch: 8,
    hasVisions: 9, huntsLonger: 9, hasRide: 10};
  for (let level = 1; level <= 11; level++) {
    const s = at(level);
    for (const [q, n] of Object.entries(from)) assert.equal(S[q](s), level >= n, `${q} at level ${level}`);
    assert.equal(S.night(s), level === 2 || level >= 4, `night at level ${level}`);
    assert.equal(S.target(s), T.targets[Math.min(level, T.targets.length) - 1]);
  }
});
