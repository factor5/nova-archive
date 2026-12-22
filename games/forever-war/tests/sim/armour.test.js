/* Armour on the ship (README 4.17, scenes/armour.js): which plate pairs and bare mounts the ship shows, which pair breaks on a
   hit, when a new pair locks on, and when the sparks run. Wiring only: no sizes or timings are checked (games/README.md 9.1);
   the lock-on's length is the test's own. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, run, until, ticks, change, toPick, noSpawns, noStrikes, withEnemy} from './helpers.js';
import {plates, broken, sparking, tracker} from '../../scenes/armour.js';

const withArmour = (s, n) => change(s, c => { c.player.armour = n; });

test('the plate pairs shown are the armour points, with a bare mount for each lost one, up to the most the run has had', () => {
  assert.deepEqual(plates(T.armour, T.armour), Array(T.armour).fill('plate'));
  assert.deepEqual(plates(1, 3), ['plate', 'mount', 'mount']);
  assert.deepEqual(plates(2, T.armourMax), ['plate', 'plate', 'mount', 'mount', 'mount']);
  assert.deepEqual(plates(0, 4), ['mount', 'mount', 'mount', 'mount']);
});

test('a hit breaks the rearmost pair, the hit that ends the run included', () => {
  const touched = n => {   // an enemy on the ship: one tick, one contact hit
    const s = noStrikes(noSpawns(withArmour(run(), n)));
    return ticks(withEnemy(s, 'basic', s.player.x, s.player.y), 1).events.find(e => e.type === 'hurt');
  };
  assert.equal(broken(touched(2)), 1);   // two pairs: the rear one (slot 1) goes, the front one stays
  assert.deepEqual(plates(touched(2).armour, 2), ['plate', 'mount']);
  assert.equal(broken(touched(1)), 0);   // the last pair breaks off as the run ends
});

test('after the +1 armour upgrade the new pair locks on once travel starts, and only then', () => {
  const K = {lockSeconds: 0.5};
  let s = noStrikes(noSpawns(toPick(withArmour(run(), 3))));
  s = change(s, c => { c.offer = ['armour', c.offer.find(u => u !== 'armour') || 'fire']; });
  const track = tracker(K);
  let m = track(s, false);
  assert.equal(m.most, 3);
  assert.equal(m.lock, null);
  s = S.step(s, {type: 'pick', card: 0}).state;
  assert.equal(s.mode, 'travel');
  m = track(s, false);
  assert.equal(m.most, 4);
  assert.equal(m.lock.slot, 3);
  assert.equal(m.lock.at, s.t);
  s = until(s, x => x.t >= m.lock.at + K.lockSeconds).state;
  assert.equal(track(s, false).lock, null);
});

test('with reduced motion the new pair shows at once, with no lock-on', () => {
  let s = noStrikes(noSpawns(toPick(withArmour(run(), 3))));
  s = change(s, c => { c.offer = ['armour', 'fire']; });
  const track = tracker({lockSeconds: 0.5});
  track(s, true);
  s = S.step(s, {type: 'pick', card: 0}).state;
  const m = track(s, true);
  assert.equal(m.most, 4);
  assert.equal(m.lock, null);
});

test('the sparks run at 1 armour while the ship is drawn, and never above 1 nor after the run ends', () => {
  const s = run();
  assert.equal(sparking(withArmour(s, 1)), true);
  for (let n = 2; n <= T.armourMax; n++) assert.equal(sparking(withArmour(s, n)), false);
  assert.equal(sparking(change(withArmour(s, 1), c => { c.mode = 'travel'; })), true);
  assert.equal(sparking(change(withArmour(s, 1), c => { c.mode = 'pick'; })), false);
  assert.equal(sparking(change(withArmour(s, 1), c => { c.end = {by: 'basic', stasis: false}; })), false);
});
