/* The worm's look in the sand (README 10.6 and 10.8), logic only: now and then a hump of its back rises and goes again, only while it
   moves freely above the sand, never with reduced motion. No tuned numbers, sizes, colours or timings. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {wormLook, trackWorm} from '../../scenes/worm.js';
import {looks} from '../../scenes/look.js';
import {C as LOOK} from '../../tuning.js';
import {calmRun, change} from './helpers.js';

const STEP = 1 / 30, LONG = LOOK.archEvery[1] * 4;

/* Follow a worm crawling across the field for a while; at(t): what is different about it t seconds in. Returns, for each arch of its
   back, when it began and when it was gone. */
function arches({still = false, at = () => ({})} = {}) {
  const base = change(calmRun(), c => { Object.assign(c.worms[0], {x: 40, y: 100, dir: 0, dive: 'up', stuck: 0}); });
  const k = wormLook('w', base, base.worms[0]), rnd = looks(5), out = [];
  let was = null;
  for (let t = 0; t <= LONG; t += STEP) {
    const s = change(base, c => { c.t += t; c.worms[0].x += (t * 20) % 280; Object.assign(c.worms[0], at(t)); });
    trackWorm(k, s, s.worms[0], LOOK, [], rnd, still);
    if (k.arch !== null && was === null) out.push({began: t, ended: null});
    if (k.arch === null && was !== null) out[out.length - 1].ended = t;
    was = k.arch;
  }
  return out;
}

test('now and then a hump of its back rises, and is gone again before the next', () => {
  const all = arches();
  assert.ok(all.length > 1);
  for (const a of all.slice(0, -1)) assert.ok(a.ended > a.began);
});

test('no hump rises with reduced motion, while it is stuck in the water or while it is under the sand', () => {
  for (const off of [{still: true}, {at: () => ({stuck: 1})}, {at: () => ({dive: 'under'})}]) assert.equal(arches(off).length, 0);
});

test('a worm that dives more often than its back arches still arches now and then, only above the sand', () => {
  const cycle = LOOK.archEvery[0] * 0.7, up = t => t % cycle < cycle * 0.7;   // never up for as long as the wait between two arches
  const all = arches({at: t => ({dive: up(t) ? 'up' : 'under'})});
  assert.ok(all.length > 0, 'its back never arched');
  for (const a of all) assert.ok(up(a.began), `one began under the sand at ${a.began}`);
});

test('a hump rolls on to its end as the worm dives, never cut off', () => {
  const [{began}] = arches(), [cut] = arches({at: t => ({dive: t > began + STEP * 2 ? 'sink' : 'up'})});
  assert.ok(cut.ended > began + STEP * 4);
});
