/* The noise device (levels-spec.md 2.9): from level 7 it lies on a rock; walk over it to carry it, plant it off rock; while it beats
   the worms go for it instead of your noise; swallowed or run out, the worms roam until they hear you again. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, calmRun, run, ticks, until, play, change, wormsAside, wormAt, noRocks, playerAt, loud, ticksFor} from './helpers.js';

const carrying = s => change(s, c => { c.device = null; c.carriedDevice = true; });
/* The device planted at (x, y) on open sand, the worm far off roaming. */
function planted(seed, x, y, tuning = {}) {
  let s = carrying(noRocks(calmRun(seed, {level: 7, tuning})));
  s = play(playerAt(s, x, y), {type: 'plant'}).state;
  return wormAt(s, 20, s.h - 20, {state: 'roam', diveT: 1e9});
}

test('no device before level 7; from level 7 it lies on a rock', () => {
  for (const seed of SEEDS) {
    assert.equal(run(seed, {level: 6}).device, null);
    const s = run(seed, {level: 7});
    assert.ok(s.device && S.rockAt(s, s.device.x, s.device.y), `seed ${seed}`);
  }
});

test('walking over the device picks it up; plant only while you carry it and stand off rock', () => {
  const s = wormsAside(calmRun(SEEDS[0], {level: 7})), d = s.device;
  const r = ticks(playerAt(s, d.x, d.y), 1);
  assert.equal(r.state.device, null);
  assert.equal(r.state.carriedDevice, true);
  assert.deepEqual(r.events, [{type: 'deviceTaken', x: d.x, y: d.y}]);
  assert.equal(S.canDo(r.state, {type: 'plant'}), false, 'on the rock it lay on');
  assert.equal(S.canDo(s, {type: 'plant'}), false, 'not carried');
  const sand = carrying(noRocks(s));
  assert.equal(S.canDo(sand, {type: 'plant'}), true);
  const p = sand.player, n = play(sand, {type: 'plant'});
  assert.deepEqual(n.events, [{type: 'planted', x: p.x, y: p.y}]);
  assert.equal(n.state.carriedDevice, false);
  assert.deepEqual([n.state.beacon.x, n.state.beacon.y], [p.x, p.y]);
});

test('while it beats, the worm goes for it and not for your noise', () => {
  const s = planted(SEEDS[0], 180, 300);
  let n = loud(playerAt(s, 300, 600));
  const r = ticks(n, 1);
  const w = r.state.worms[0];
  assert.equal(w.state, 'hunt');
  assert.deepEqual([w.tx, w.ty], [180, 300]);
  assert.equal(r.events.filter(e => e.type === 'wormHunts').length, 0, 'it did not hear you');
  const beats = ticks(r.state, ticksFor(T.deviceEvery * 3)).events.filter(e => e.type === 'deviceBeat');
  assert.ok(beats.length >= 2 && beats.every(e => e.x === 180 && e.y === 300));
});

test('a surfaced worm that reaches it swallows it, and the worms roam until they hear you again', () => {
  const s = wormAt(planted(SEEDS[0], 180, 300), 180, 300 + T.wormR);
  const r = ticks(playerAt(s, 300, 600), 1);
  assert.equal(r.state.beacon, null);
  const types = r.events.map(e => e.type);
  assert.deepEqual(types.filter(t => t.startsWith('device')), ['deviceSwallowed', 'deviceEnded']);
  assert.deepEqual(r.events.find(e => e.type === 'deviceEnded'), {type: 'deviceEnded', by: 'swallowed', x: 180, y: 300});
  assert.equal(r.state.worms[0].state, 'roam');
  const again = ticks(loud(r.state), 1);
  assert.equal(again.state.worms[0].state, 'hunt');
  assert.equal(again.events.filter(e => e.type === 'wormHunts').length, 1);
});

test('it runs out after deviceBeat, and the worms roam again', () => {
  const s = planted(SEEDS[0], 180, 300, {wormRoam: 0, wormHunt: 0, wormHuntLoud: 0, wormAccel: 0});   // a worm too slow to reach it
  const r = until(s, x => !x.beacon);
  assert.ok(Math.abs(r.state.t - s.t - T.deviceBeat) <= 2 * S.TICK);
  const end = r.events.filter(e => e.type === 'deviceEnded');
  assert.deepEqual(end, [{type: 'deviceEnded', by: 'time', x: 180, y: 300}]);
  assert.equal(r.state.worms[0].state, 'roam');
});

test('the storm takes a beating device', () => {
  const s = change(planted(SEEDS[0], 180, 300), c => { c.storm = 300 + 1; c.player.y = c.h - T.playerR; });
  const r = ticks(s, 1);
  assert.equal(r.state.beacon, null);
  assert.deepEqual(r.events.find(e => e.type === 'deviceEnded'), {type: 'deviceEnded', by: 'storm', x: 180, y: 300});
});
