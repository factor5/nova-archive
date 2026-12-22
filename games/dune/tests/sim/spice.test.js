/* Spice and rich patches (README 4, levels-spec.md 2.10): each spice counts and comes back somewhere else; from level 8 one patch a
   level appears when due, far from you, off rock and away from the storm and the worms; each piece counts and is not replaced, and
   untaken pieces are gone at patchLast. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, calmRun, ticks, until, change, wormsAside, spiceUnderfoot, playerAt, dist, ticksFor} from './helpers.js';

test('walking over a spice picks it up: it counts, and comes back elsewhere after respawn', () => {
  const s = spiceUnderfoot(wormsAside(calmRun()));
  const taken = {x: s.spice[0].x, y: s.spice[0].y};
  const r = ticks(s, 1);
  assert.equal(r.state.score, 1);
  assert.equal(r.state.levelSpice, 1);
  assert.deepEqual(r.events.filter(e => e.type === 'spicePicked'), [{type: 'spicePicked', ...taken}]);
  assert.equal(r.state.spice.length, T.spiceCount - 1);
  const back = until(r.state, x => x.spice.length === T.spiceCount).state;
  assert.ok(back.t - r.state.t <= T.respawn + 2 * S.TICK);
  assert.ok(!back.spice.some(p => dist(p, taken) === 0));
});

test('spice never comes back on rock', () => {
  for (const seed of SEEDS) {
    let s = wormsAside(calmRun(seed));
    for (let i = 0; i < 30; i++) {
      s = ticks(spiceUnderfoot(s), ticksFor(T.respawn) + 1).state;
      for (const p of s.spice) assert.ok(!S.rockAt(s, p.x, p.y), `seed ${seed}`);
    }
  }
});

/* Level 8 with its patch due now, the storm still and the worms aside. */
const due = seed => change(wormsAside(calmRun(seed, {level: 8})), c => { c.patchT = 0; });

test('no patch before level 8', () => {
  for (const level of [1, 7]) assert.equal(calmRun(SEEDS[0], {level}).patchT, null);
});

test('a patch appears when due: patchMin to patchMax pieces, far from you, off rock, clear of the storm and the worms', () => {
  for (const seed of SEEDS) {
    const r = until(due(seed), x => !!x.patch, undefined, ticksFor(5));
    const s = r.state, pc = s.patch && s.patch.pieces;
    assert.ok(pc, `seed ${seed}: it appeared`);
    assert.equal(s.patchT, null);
    assert.equal(r.events.filter(e => e.type === 'patchAppeared').length, 1);
    assert.ok(pc.length >= T.patchMin && pc.length <= T.patchMax);
    for (const q of pc) {
      assert.ok(!S.rockAt(s, q.x, q.y), 'never on rock');
      assert.ok(q.y > s.storm + T.patchFront, 'clear of the storm');
      assert.ok(dist(q, s.player) > Math.min(s.w, s.h) / 2 - T.patchSpread, 'far from you');
      for (const w of s.worms) assert.ok(dist(q, w) >= T.patchWorm, 'not near a worm');
    }
  }
});

test('each piece counts like a spice and is not replaced', () => {
  const s = until(due(SEEDS[0]), x => !!x.patch).state, q = s.patch.pieces[0];
  const r = ticks(playerAt(s, q.x, q.y), 1);
  assert.equal(r.state.score, s.score + 1);
  assert.equal(r.state.levelSpice, s.levelSpice + 1);
  assert.deepEqual(r.events.filter(e => e.type === 'patchPicked'), [{type: 'patchPicked', x: q.x, y: q.y}]);
  assert.equal((r.state.patch ? r.state.patch.pieces.length : 0), s.patch.pieces.length - 1);
  assert.equal(r.state.spice.length, s.spice.length, 'the patch brings no spice back');
});

test('untaken pieces are gone at patchLast, and no second patch comes in the level', () => {
  const s = until(due(SEEDS[0]), x => !!x.patch).state;
  const gone = until(s, x => !x.patch);
  assert.ok(Math.abs(gone.state.levelT - s.levelT - T.patchLast) <= 2 * S.TICK);
  const later = ticks(gone.state, ticksFor(T.patchAt[1] + T.patchLast));
  assert.equal(later.events.filter(e => e.type === 'patchAppeared').length, 0);
  assert.equal(later.state.patch, null);
});

test('with no room below the storm the patch waits and is tried again', () => {
  const s = change(due(SEEDS[0]), c => { c.player.y = c.h - T.playerR; c.storm = c.player.y - T.playerR - 1; });
  const r = ticks(s, 1);
  assert.equal(r.state.end, null);
  assert.equal(r.state.patch, null);
  assert.ok(r.state.patchT > r.state.levelT, 'due again later');
});
