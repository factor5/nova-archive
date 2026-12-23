/* Riding the worm (levels-spec.md 2.13, level 10 on): a worm stuck at a puddle, or a surfaced worm while you are silent, its head within
   mountRange, can be mounted. The joystick steers it, you ride silent on its head and it sweeps up spice within rideSweep; the other
   worm cannot hear or take you, the storm still can. The ride ends on dismount or by itself after rideLast, warned rideWarn before. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, calmRun, run, ticks, until, play, change, wormsAside, wormAt, noRocks, loud, ticksFor, close, dist} from './helpers.js';

const MOUNT = {type: 'mount'};
/* The worm's head beside you, surfaced and free, not about to dive. */
const beside = (s, fields = {}) => { const p = s.player; return wormAt(noRocks(s), p.x + T.mountRange / 2, p.y, {stuck: 0, diveT: 1e9, ...fields}); };
const ready = (seed = SEEDS[0], level = 10) => beside(wormsAside(calmRun(seed, {level})));
const riding = (seed, level) => play(ready(seed, level), MOUNT).state;

test('no rides before level 10', () => {
  const s = ready(SEEDS[0], 9);
  assert.equal(S.canRide(s), false);
  assert.throws(() => S.step(s, MOUNT), /not allowed/);
});

test('a surfaced worm close by can be ridden while you are silent; one stuck at a puddle even when you are not', () => {
  const s = ready();
  assert.equal(S.rideable(s), 0);
  assert.equal(S.canRide(loud(s)), false, 'not while you make noise');
  assert.equal(S.canRide(change(s, c => { c.noise = 0.01; })), false, 'not until your noise has died away');
  assert.equal(S.canRide(loud(beside(s, {stuck: 1}))), true, 'stuck at a puddle');
  assert.equal(S.canRide(beside(s, {dive: 'under'})), false, 'not under the sand');
  assert.equal(S.canRide(wormAt(s, s.player.x + T.mountRange, s.player.y)), false, 'not beyond mountRange');
  assert.equal(S.canRide(run(SEEDS[0], {level: 10})), false, 'not a worm far off');
});

test('mounting puts you on its head, silent; it is free and roaming', () => {
  const r = play(loud(beside(ready(), {stuck: 1, state: 'hunt'})), MOUNT), n = r.state, w = n.worms[0];
  assert.deepEqual(n.ride, {worm: 0, t: T.rideLast, warned: false});
  assert.deepEqual(r.events, [{type: 'mounted', worm: 0, x: w.x, y: w.y}]);
  assert.equal(w.stuck, 0); assert.equal(w.state, 'roam');
  assert.ok(dist(n.player, w) < 1e-9);
  assert.equal(n.noise, 0);
  assert.equal(S.canRide(n), false, 'not while riding');
});

test('the joystick steers it; you ride on its head, silent, and it never stops', () => {
  let s = riding();
  for (const [x, y] of [[1, 0], [0, -1]]) {
    const before = s.worms[0];
    s = ticks(s, ticksFor(1.5), {x, y, amount: 1}).state;
    const w = s.worms[0];
    assert.ok((w.x - before.x) * x + (w.y - before.y) * y > 0, `it goes where you steer (${x}, ${y})`);
    assert.ok(dist(s.player, w) <= T.playerR);
    assert.equal(s.noise, 0);
  }
  const before = s.worms[0];
  s = ticks(s, 10).state;
  assert.ok(dist(s.worms[0], before) > 0, 'with the joystick let go it keeps going');
});

test('no pouring or planting while riding', () => {
  const s = change(riding(SEEDS[0]), c => { c.carried = true; c.carriedDevice = true; });
  for (const type of ['pour', 'plant']) {
    assert.equal(S.canDo(s, {type}), false, type);
    assert.throws(() => S.step(s, {type}), /not allowed/);
  }
});

test('the ride ends by itself: rideWarned rideWarn before the end, then it dives and drops you', () => {
  const s = riding(), r = until(s, x => !x.ride);
  const warned = r.events.findIndex(e => e.type === 'rideWarned');
  assert.ok(warned >= 0);
  assert.deepEqual(r.events.filter(e => e.type === 'rideWarned' || e.type === 'dismounted').map(e => e.type), ['rideWarned', 'dismounted']);
  const off = r.events.find(e => e.type === 'dismounted');
  assert.equal(off.by, 'time'); assert.equal(off.worm, 0);
  assert.ok(Math.abs(r.state.t - s.t - T.rideLast) <= 2 * S.TICK);
  const w = r.state.worms[0];
  assert.equal(w.dive, 'sink'); assert.equal(w.state, 'roam');
  assert.equal(r.state.noise, 0);
});

test('dismounting drops you; the worm dives and heads away from you', () => {
  const s = ticks(riding(SEEDS[2]), 30).state;
  const r = play(s, {type: 'dismount'}), w = r.state.worms[0];
  assert.equal(r.state.ride, null);
  assert.deepEqual(r.events, [{type: 'dismounted', worm: 0, by: 'button', x: s.player.x, y: s.player.y}]);
  assert.equal(w.dive, 'sink'); assert.equal(w.state, 'roam');
  assert.ok(Math.hypot(w.tx - s.player.x, w.ty - s.player.y) > 0);
  assert.equal(S.canDo(r.state, {type: 'dismount'}), false);
  assert.throws(() => S.step(run(), {type: 'dismount'}), /not allowed/);
});

test('the other worm neither hunts nor takes you while you ride', () => {
  // two worms; the second hunting you, then right on you
  let s = until(wormsAside(calmRun(SEEDS[1], {level: 10})), x => x.worms.length === 2).state;
  s = beside(s);
  const p = s.player;
  s = wormAt(s, p.x - 60, p.y, {state: 'hunt', tx: p.x, ty: p.y, diveT: 1e9, stuck: 0}, 1);
  s = play(s, MOUNT).state;
  assert.equal(s.worms[1].state, 'roam', 'it loses you');
  const on = wormAt(s, s.player.x, s.player.y, {}, 1);
  const r = ticks(loud(on), 1);
  assert.equal(r.state.end, null);
  assert.deepEqual(r.events.filter(e => e.type === 'wormHunts'), []);
});

test('the storm still takes you while you ride', () => {
  const s = change(riding(), c => { c.storm = c.player.y - T.playerR; });
  assert.deepEqual(ticks(s, 1).state.end, {by: 'storm'});
});

test('riding, the worm\'s head sweeps up spice within rideSweep', () => {
  assert.ok(T.rideSweep > T.pickup);
  const sweep = s => change(s, c => { c.spice[0] = {x: c.player.x, y: c.player.y + (T.pickup + T.rideSweep) / 2}; });
  const onFoot = ticks(sweep(ready()), 1);
  assert.equal(onFoot.events.filter(e => e.type === 'spicePicked').length, 0);
  const s = riding();
  const r = ticks(sweep(s), 1);
  assert.equal(r.events.filter(e => e.type === 'spicePicked').length, 1);
});
