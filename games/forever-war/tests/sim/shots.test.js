/* The shots' looks (README 4.12): the upgrades that colour the shots are named by the simulation's keys, so a renamed key
   cannot quietly drop out of the colour ramp. How the shots look and their sizes are not tested. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {UPGRADES} from '../../sim/index.js';
import {SHOT_UPGRADES} from '../../scenes/shots.js';

test('the shot upgrades are fire rate, damage, pierce and spread, each one of the simulation\'s upgrades', () => {
  for (const k of SHOT_UPGRADES) assert.ok(UPGRADES.includes(k), `${k} is not an upgrade`);
  assert.deepEqual([...SHOT_UPGRADES].sort(), ['damage', 'fire', 'pierce', 'spread']);
});
