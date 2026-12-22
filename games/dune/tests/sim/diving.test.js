/* Diving (levels-spec.md 2.7): none in levels 1 and 2; in level 3 the worm dives only while it roams, from level 4 also while it
   hunts. Under the sand it cannot take you. It rises with a warning ring first, never closer to you than surfaceAway, never on rock. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, calmRun, ticks, wormAt, noRocks, loud, playerAt, dist, ticksFor} from './helpers.js';

/* The worm due to dive now, far below you, with a far place to head for. */
const dueWorm = (level, state) => {
  const s = calmRun(SEEDS[0], {level}), p = s.player;
  return wormAt(noRocks(s), p.x, s.h - 5, {state, tx: 20, ty: s.h - 5, diveT: 0});
};

test('no dives in levels 1 and 2', () => {
  for (const level of [1, 2]) for (const seed of SEEDS.slice(0, 5)) {
    const r = ticks(calmRun(seed, {level}), ticksFor(40));
    assert.ok(r.state.worms.every(w => w.dive === 'up'));
    assert.equal(r.events.filter(e => e.type === 'wormDived').length, 0, `level ${level}`);
  }
  assert.equal(ticks(dueWorm(2, 'roam'), 1).state.worms[0].dive, 'up');
});

test('in level 3 the worm dives while it roams, but not while it hunts', () => {
  const roam = ticks(dueWorm(3, 'roam'), 1);
  assert.equal(roam.state.worms[0].dive, 'sink');
  assert.equal(roam.events.filter(e => e.type === 'wormDived').length, 1);
  const hunt = ticks(loud(dueWorm(3, 'hunt')), 1);
  assert.equal(hunt.state.worms[0].dive, 'up');
});

test('from level 4 it dives while it hunts too', () => {
  for (const level of [4, 10]) {
    const r = ticks(loud(dueWorm(level, 'hunt')), 1);
    assert.equal(r.state.worms[0].dive, 'sink', `level ${level}`);
    assert.deepEqual(r.events.find(e => e.type === 'wormDived').worm, 0);
  }
});

test('once it starts to sink it cannot take you, nor while under the sand', () => {
  for (const dive of ['sink', 'under']) {
    const s = calmRun(SEEDS[0], {level: 4}), p = s.player;
    const r = ticks(wormAt(noRocks(s), p.x, p.y, {dive, diveT: 1e9}), 1);
    assert.equal(r.state.end, null, dive);
  }
});

test('it rises with a warning first, never closer than surfaceAway, never on rock, and holds still while it rises', () => {
  for (const seed of SEEDS) {
    let s = calmRun(seed, {level: 4});
    s = playerAt(s, s.rocks[0].x, s.rocks[0].y);   // safe on a rock, silent, while the worm roams and dives round you
    const seen = [];
    for (let i = 0; i < ticksFor(60); i++) {
      const r = S.step(s, {type: 'tick', move: {x: 0, y: 0, amount: 0}});
      const before = s.worms[0];
      s = r.state;
      for (const e of r.events) {
        if (e.type === 'wormRising') {
          assert.ok(dist(e, s.player) >= T.surfaceAway, `seed ${seed}: never close to you`);
          assert.ok(!S.rockAt(s, e.x, e.y), 'never on rock');
          assert.equal(before.dive, 'under');
        }
        if (e.type === 'wormSurfaced') assert.equal(seen.at(-1), 'wormRising', `seed ${seed}: a warning comes first`);
        if (['wormDived', 'wormRising', 'wormSurfaced'].includes(e.type)) seen.push(e.type);
      }
      const w = s.worms[0];
      if (before.dive === 'rise' && w.dive === 'rise') assert.deepEqual([w.x, w.y], [before.x, before.y], 'still under the ring');
    }
    assert.ok(seen.includes('wormSurfaced'), `seed ${seed}: it came up at least once`);
  }
});

test('if you step into its ring, it stays under a while longer', () => {
  let s = calmRun(SEEDS[0], {level: 4});
  const p = s.player;
  s = wormAt(noRocks(s), p.x, p.y + T.wormR, {dive: 'rise', diveT: S.TICK / 2, state: 'roam'});
  const r = ticks(s, 1);
  assert.equal(r.state.worms[0].dive, 'under');
  assert.equal(r.events.filter(e => e.type === 'wormSurfaced').length, 0);
  assert.equal(r.state.end, null);
});
