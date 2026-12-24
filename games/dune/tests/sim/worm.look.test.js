/* The worm's look in the sand (README 10.6 and 10.8), logic only: now and then a hump of its back rises and goes again, only while it
   moves freely above the sand, never with reduced motion. No tuned numbers, sizes, colours or timings. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {wormLook, trackWorm} from '../../scenes/worm.js';
import {looks} from '../../scenes/look.js';
import {C as LOOK} from '../../tuning.js';
import {calmRun, change} from './helpers.js';

const STEP = 1 / 30;

/* Follow a worm crawling across the field for long enough for a few arches (more: what is different about it); returns how many
   times an arch began and how many of them ended. */
function follow({still = false, more = {}, from = 0} = {}) {
  const base = change(calmRun(), c => { Object.assign(c.worms[0], {x: 40, y: 100, dir: 0, dive: 'up', stuck: 0}); });
  const k = wormLook('w', base, base.worms[0]), rnd = looks(5), long = LOOK.archEvery[1] * 4;
  let began = 0, ended = 0, was = null;
  for (let t = 0; t <= long; t += STEP) {
    const s = change(base, c => { c.t += t; c.worms[0].x += (t * 20) % 280; if (t >= from) Object.assign(c.worms[0], more); });
    trackWorm(k, s, s.worms[0], LOOK, [], rnd, still);
    if (k.arch !== null && was === null) began++;
    if (k.arch === null && was !== null) ended++;
    if (t >= from && (still || from || more.stuck)) assert.equal(k.arch, null);
    was = k.arch;
  }
  return {began, ended};
}

test('now and then a hump of its back rises, and goes again before the next', () => {
  const {began, ended} = follow();
  assert.ok(began > 1 && ended >= began - 1, `${began} began, ${ended} ended`);
});

test('no hump rises with reduced motion, while it is stuck in the water, or once it dives', () => {
  assert.equal(follow({still: true}).began, 0);
  assert.equal(follow({more: {stuck: 1}}).began, 0);
  // it dives just as the first hump has begun at the latest: whatever showed is gone, and none begins under the sand
  follow({more: {dive: 'under'}, from: LOOK.archEvery[1]});
});
