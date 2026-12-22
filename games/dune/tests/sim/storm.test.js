/* The storm (README 4, levels-spec.md 2.10): it closes in from the top, steadily up to level 7; from level 8 in waves, a lull, a
   warning and a short, faster surge. Every spice pushes it back, never past its start; reaching you ends the run. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, run, ticks, change, wormsAside, spiceUnderfoot, close, ticksFor} from './helpers.js';

/* You at the bottom, out of the storm's reach for a while, the worms aside. */
const low = s => wormsAside(change(s, c => { c.player.y = c.h - T.playerR; }));

test('up to level 7 the storm moves steadily and has no waves', () => {
  for (const level of [1, 7]) {
    let s = low(run(SEEDS[0], {level, tuning: {levelRamp: 0}}));
    assert.equal(S.wavePhase(s), 'steady');
    const steps = [];
    for (let i = 0; i < 30; i++) { const n = ticks(s, 1).state; steps.push(n.storm - s.storm); s = n; }
    assert.ok(steps.every(d => d > 0 && close(d, steps[0], 1e-9)), `level ${level}`);
    assert.equal(S.waveLeft(s), 0);
  }
});

test('from level 8 a lull, then the warning, then a faster surge, round and round', () => {
  let s = low(run(SEEDS[0], {level: 8, tuning: {levelRamp: 0}}));
  const phases = [S.wavePhase(s)], events = [], speed = {};
  for (let i = 0; i < ticksFor(T.stormCycle * 2); i++) {
    const r = ticks(s, 1);
    if (r.state.end) break;
    const ph = S.wavePhase(r.state);
    if (ph !== phases.at(-1)) phases.push(ph);
    speed[ph] = r.state.storm - s.storm;
    events.push(...r.events.filter(e => e.type === 'stormGathers' || e.type === 'stormSurges').map(e => e.type));
    if (r.events.length) assert.ok(r.events.every(e => e.type !== 'stormGathers' || ph === 'warn'));
    s = r.state;
  }
  assert.deepEqual(phases, ['lull', 'warn', 'surge', 'lull', 'warn', 'surge']);
  assert.deepEqual(events, ['stormGathers', 'stormSurges', 'stormGathers', 'stormSurges']);
  assert.ok(speed.surge > speed.lull && close(speed.warn, speed.lull, 1e-9), 'the warning still crawls; the surge is faster');
});

test('a spice pushes the storm back, never past its start', () => {
  const s = wormsAside(change(run(), c => { c.storm = c.player.y - T.playerR - T.stormPush * 2; }));
  const r = ticks(spiceUnderfoot(s), 1);
  assert.ok(r.state.storm < s.storm);
  const near = ticks(spiceUnderfoot(wormsAside(run())), 1).state;
  assert.equal(near.storm, T.stormStart);
});

test('the storm takes the spice, flask, device and puddle it reaches', () => {
  const s = wormsAside(change(run(SEEDS[0], {level: 7}), c => {
    c.storm = 60; const y = 50;
    c.spice[0] = {x: 50, y}; c.flask = {x: 80, y};
    c.puddle = {x: 110, y, t: 99}; c.device = {x: 140, y};
  }));
  const n = ticks(s, 1).state;
  assert.equal(n.flask, null); assert.equal(n.device, null); assert.equal(n.puddle, null);
  assert.equal(n.spice.length, T.spiceCount - 1, 'the spice it took comes back later');
  assert.equal(ticks(n, ticksFor(T.respawn) + 1).state.spice.length, T.spiceCount);
});

test('the storm reaching you ends the run, by the storm', () => {
  const s = wormsAside(change(run(), c => { c.storm = c.player.y - T.playerR - 1e-6; }));
  const r = ticks(s, 1);
  assert.deepEqual(r.state.end, {by: 'storm'});
  assert.deepEqual(r.events.at(-1), {type: 'died', by: 'storm'});
});
