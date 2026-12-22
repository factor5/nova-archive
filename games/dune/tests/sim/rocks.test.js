/* Rocks (levels-spec.md 2.5): one to three in every level, never in the storm, where the worm surfaces or under you; the worm never
   goes onto rock, and never takes you while you stand on one. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, run, calmRun, change, dist, ticksFor} from './helpers.js';

const keepOff = T.wormR * 0.7;   // how far outside a rock's edge the worm's head stays (the simulation's keepOff)

test('one to three rocks, below the storm, clear of you and of where the worm surfaced', () => {
  for (const seed of SEEDS) for (const level of [1, 4, 8]) {
    const s = run(seed, {level}), w = s.worms[0];
    assert.ok(s.rocks.length >= 1 && s.rocks.length <= 3, `seed ${seed}`);
    for (const o of s.rocks) {
      assert.ok(o.r >= T.rockMin && o.r <= T.rockMax);
      assert.ok(o.y - o.r > s.storm, 'never in the storm');
      assert.ok(dist(o, s.player) > o.r + T.playerR, 'never under you');
      assert.ok(dist(o, {x: w.sx, y: w.sy}) > o.r + T.wormR, 'never where the worm surfaces');
    }
    for (const p of s.spice) assert.ok(!S.rockAt(s, p.x, p.y), 'no spice on rock');
  }
});

test('standing on rock, a hunting worm circles it and never takes you nor goes onto the rock', () => {
  for (const seed of SEEDS) {
    let s = calmRun(seed, {level: 2});
    const o = s.rocks[0];
    s = change(s, c => { c.player.x = o.x; c.player.y = o.y; });
    for (let i = 0; i < ticksFor(15); i++) {
      s = S.step(change(s, c => { c.noise = 1; }), {type: 'tick', move: {x: 0, y: 0, amount: 0}}).state;
      assert.equal(s.end, null, `seed ${seed}: safe on rock`);
      assert.equal(s.worms[0].state, 'hunt');
      for (const r of s.rocks) assert.ok(dist(s.worms[0], r) >= r.r + keepOff - 1e-6, `seed ${seed}: off the rock`);
    }
  }
});

test('the worm never goes onto rock while it roams, hunts or dives', () => {
  for (const seed of SEEDS) {
    let s = calmRun(seed, {level: 4});
    for (let i = 0; i < ticksFor(30) && !s.end; i++) {
      s = S.step(s, {type: 'tick', move: {x: Math.cos(i / 50), y: Math.sin(i / 70), amount: (i % 120) / 120}}).state;
      for (const w of s.worms) for (const r of s.rocks) assert.ok(dist(w, r) >= r.r + keepOff - 1e-6);
    }
  }
});
