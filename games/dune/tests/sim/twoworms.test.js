/* Two worms (levels-spec.md 2.10): from level 7 a second worm surfaces worm2At seconds into the level, at an edge far from you and from
   the first, a little slower; both hunt by your noise. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, calmRun, ticks, until, wormsAside, loud, ticksFor, close} from './helpers.js';

const second = s => until(wormsAside(s), x => x.worms.length === 2, undefined, ticksFor(T.worm2At) + 2);

test('up to level 6 there is only the one worm', () => {
  const s = ticks(wormsAside(calmRun(SEEDS[0], {level: 6})), ticksFor(T.worm2At) + 2).state;
  assert.equal(s.end, null);
  assert.equal(s.worms.length, 1);
});

test('from level 7 the second worm surfaces at worm2At, at an edge far from you and from the first', () => {
  for (const seed of SEEDS) {
    const r = second(calmRun(seed, {level: 7})), s = r.state, w = s.worms[1], at = {x: w.sx, y: w.sy};
    assert.equal(s.worms.length, 2, `seed ${seed}`);
    assert.ok(close(s.levelT, T.worm2At, 2 * S.TICK), `seed ${seed}: at worm2At`);
    assert.deepEqual(r.events.filter(e => e.type === 'wormSurfaced'), [{type: 'wormSurfaced', worm: 1, ...at}]);
    assert.ok(at.x === 0 || at.x === s.w || at.y === s.h, `seed ${seed}: on the left, right or bottom edge`);
    const far = Math.max(T.wormStartAway, Math.min(s.w, s.h) * 0.6);
    assert.ok(Math.hypot(at.x - s.player.x, at.y - s.player.y) >= far, `seed ${seed}: far from you`);
    assert.ok(Math.hypot(at.x - s.worms[0].x, at.y - s.worms[0].y) >= far, `seed ${seed}: far from the first`);
    assert.equal(w.second, true);
    assert.equal(w.slow, T.worm2Slow, 'a little slower');
    assert.equal(s.worms[0].slow, 1);
  }
});

test('both worms hunt you by your noise', () => {
  let s = second(calmRun(SEEDS[1], {level: 7})).state;
  s = JSON.parse(JSON.stringify(s));
  for (const w of s.worms) { w.stuck = 0; w.diveT = 1e9; }
  const r = ticks(loud(s), 1);
  assert.deepEqual(r.events.filter(e => e.type === 'wormHunts').map(e => e.worm), [0, 1]);
  assert.deepEqual(r.state.worms.map(w => w.state), ['hunt', 'hunt']);
});
