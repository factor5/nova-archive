// A wave in several groups (README section 22). The numbers here are the tests' own, so that a change of the game's tuning never
// breaks them. Run: node --test games/deathworld/tests/sim/*.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP} from '../../sim/map.js';
import {groups, startRun} from '../../sim/run.js';
import {CREATURES} from '../../tuning.js';

const TUNE = {...CREATURES, moves: 1, more: 2, warns: 3};
const herd = (from, at, group) => ({species: 'grazers', from, at, count: 4, group});
const first = herd('north', 0), later = [herd('east', 8, 1), herd('west', 6, 1)];

test('a wave is split into its groups, in the order in which they come', () => {
  assert.deepEqual(groups([first]), [[first]]);
  assert.deepEqual(groups([later[0], first, later[1]]), [[first], later]);
});

test('a later group is announced shortly before its first creature comes, and brings more moves', () => {
  const r = startRun(MAP, [[first, ...later], [first]], TUNE), at = () => r.world.t;
  r.start();
  assert.deepEqual([r.group, r.soon, r.moves], [0, false, 1]);
  while (!r.soon) { r.step(); assert.ok(at() < 5); }
  assert.ok(Math.abs(at() - 3) < 0.1, String(at()));
  assert.equal(r.moves, 1);
  while (!r.group) { assert.ok(r.soon); r.step(); assert.ok(at() < 8); }
  assert.ok(Math.abs(at() - 6) < 0.1, String(at()));
  assert.deepEqual([r.soon, r.moves], [false, 3]);
  while (r.phase === 'wave') { r.step(); assert.ok(at() < 600); }
  assert.deepEqual([r.report.creatures.length, r.moves], [3, 3]);
  r.next();
  assert.deepEqual([r.group, r.soon], [0, false]);
  r.start();
  assert.equal(r.moves, 1);
});
