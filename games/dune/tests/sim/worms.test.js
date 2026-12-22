/* The worm (README 4, levels-spec.md 2.6 and 2.8): it hears your noise and hunts where it heard you; up to level 8 it gives up
   there, from level 9 it searches there a while, then roams; from level 5 the hunting worm is faster. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, calmRun, ticks, until, change, wormAt, noRocks, loud, close, ticksFor, dist} from './helpers.js';

/* A roaming worm far below you on open sand, heading somewhere far from you, and no dives for a while. */
const farWorm = s => { const p = s.player; return wormAt(noRocks(s), p.x, s.h - 5, {state: 'roam', tx: 20, ty: s.h - 5, diveT: 1e9}); };

test('a worm that hears you hunts, heading for where it heard you', () => {
  for (const seed of SEEDS.slice(0, 5)) {
    const s = loud(farWorm(calmRun(seed))), p = s.player;
    const r = ticks(s, 1);
    const w = r.state.worms[0];
    assert.equal(w.state, 'hunt');
    assert.deepEqual([w.tx, w.ty], [p.x, p.y]);
    assert.deepEqual(r.events.filter(e => e.type === 'wormHunts'), [{type: 'wormHunts', worm: 0, x: p.x, y: p.y}]);
    assert.equal(ticks(r.state, 1).events.filter(e => e.type === 'wormHunts').length, 0, 'once, as it starts to hunt');
  }
});

test('a worm does not hear noise at or below hearAt', () => {
  const s = change(farWorm(calmRun()), c => { c.noise = S.hearAt(c) * 0.9; });
  const r = ticks(s, 1);
  assert.equal(r.state.worms[0].state, 'roam');
  assert.equal(r.events.length, 0);
});

/* A hunting worm about to reach where it heard you, which is behind it on open sand; you are silent and far. */
const arriving = level => {
  const s = calmRun(SEEDS[0], {level}), w = s.worms[0];
  return wormAt(noRocks(s), w.x, w.y, {state: 'hunt', tx: w.x, ty: w.y, diveT: 1e9});
};

test('up to level 8 a hunting worm that reaches where it heard you gives up and roams', () => {
  for (const level of [1, 8]) {
    const w = ticks(arriving(level), 1).state.worms[0];
    assert.equal(w.state, 'roam', `level ${level}`);
    assert.equal(w.search, 0);
  }
});

test('from level 9 it searches where it heard you for a while, still hunting, then roams', () => {
  const s = ticks(arriving(9), 1).state, w = s.worms[0];
  assert.equal(w.state, 'hunt');
  assert.ok(close(w.search, T.searchLonger));
  const near = {x: w.tx, y: w.ty};
  const r = until(s, x => x.worms[0].state === 'roam');
  assert.equal(r.state.worms[0].search, 0);
  assert.ok(close(r.state.levelT - s.levelT, T.searchLonger, 2 * S.TICK));
  assert.ok(dist(r.state.worms[0], near) < T.searchR * 2, 'it searched round the place');
});

test('hearing you again while it searches starts the hunt afresh', () => {
  const s = ticks(arriving(9), 1).state;
  const w = ticks(loud(s), 1).state.worms[0];
  assert.equal(w.search, 0);
  assert.equal(w.state, 'hunt');
});

test('from level 5 the hunting worm speeds up faster, by wormFaster', () => {
  const flat = {levelStep: 0, levelRamp: 0};   // the same difficulty at every level, so only the level's rule differs
  const gain = level => {
    const s = loud(farWorm(calmRun(SEEDS[0], {level, tuning: flat})));
    return ticks(s, 1).state.worms[0].speed - s.worms[0].speed;
  };
  assert.equal(S.faster(calmRun(1, {level: 4})), false);
  assert.equal(S.faster(calmRun(1, {level: 5})), true);
  assert.ok(close(gain(5) / gain(4), T.wormFaster, 1e-6));
  assert.ok(close(gain(4), gain(1), 1e-9));
});

test('a roaming worm keeps to the sand below the storm and inside the area', () => {
  for (const seed of SEEDS) {
    let s = calmRun(seed);
    for (let i = 0; i < ticksFor(20) && !s.end; i++) {
      s = S.step(s, {type: 'tick', move: {x: 0, y: 0, amount: 0}}).state;
      const w = s.worms[0];
      assert.ok(w.x >= 0 && w.x <= s.w && w.y >= 0 && w.y <= s.h);
      if (w.state === 'roam') assert.ok(w.ty >= Math.max(s.storm, 0) + 40 - 1e-9, 'it roams toward the sand below the storm');
    }
  }
});
