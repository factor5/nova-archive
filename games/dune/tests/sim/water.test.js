/* Water (levels-spec.md 2.9): from level 6 a flask lies on the sand; walk over it to carry it, pour it off rock; a surfaced worm that
   reaches the puddle is stuck there, harmless, for wormStuck, and the puddle is used up; an unused puddle dries up. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, calmRun, ticks, until, play, change, wormsAside, wormAt, noRocks, playerAt, loud, ticksFor} from './helpers.js';

const carrying = s => change(s, c => { c.flask = null; c.carried = true; });

test('walking over the flask picks it up', () => {
  const s = wormsAside(calmRun(SEEDS[0], {level: 6})), f = s.flask;
  const r = ticks(playerAt(s, f.x, f.y), 1);
  assert.equal(r.state.flask, null);
  assert.equal(r.state.carried, true);
  assert.deepEqual(r.events, [{type: 'flaskTaken', x: f.x, y: f.y}]);
});

test('pour only while you carry the water and stand off rock', () => {
  const s = wormsAside(calmRun(SEEDS[0], {level: 6}));
  assert.equal(S.canDo(s, {type: 'pour'}), false);
  assert.throws(() => S.step(s, {type: 'pour'}), /not allowed/);
  const c = carrying(s);
  assert.equal(S.canDo(c, {type: 'pour'}), true);
  const o = c.rocks[0];
  const onRock = playerAt(c, o.x, o.y);
  assert.equal(S.canDo(onRock, {type: 'pour'}), false);
  assert.throws(() => S.step(onRock, {type: 'pour'}), /not allowed/);
});

test('pouring leaves a puddle where you stand, which dries up after puddleLast', () => {
  const s = carrying(wormsAside(calmRun(SEEDS[0], {level: 6}))), p = s.player;
  const r = play(s, {type: 'pour'});
  assert.equal(r.state.carried, false);
  assert.deepEqual(r.state.puddle, {x: p.x, y: p.y, t: T.puddleLast});
  assert.deepEqual(r.events, [{type: 'poured', x: p.x, y: p.y}]);
  const dry = until(r.state, x => !x.puddle).state;
  assert.ok(Math.abs(dry.t - r.state.t - T.puddleLast) <= 2 * S.TICK);
});

test('a worm that reaches the puddle is stuck there, harmless, then roams on, having lost you', () => {
  for (const seed of SEEDS.slice(0, 5)) {
    let s = carrying(noRocks(calmRun(seed, {level: 6})));
    s = play(s, {type: 'pour'}).state;
    const p = s.player;
    // the worm right on you, at the puddle, hunting you loudly: the puddle catches it before it can take you
    s = loud(wormAt(s, p.x, p.y, {state: 'hunt', tx: p.x, ty: p.y, diveT: 1e9}));
    const r = ticks(s, 1);
    assert.equal(r.state.end, null, `seed ${seed}`);
    assert.ok(r.state.worms[0].stuck > 0);
    assert.equal(r.state.puddle, null, 'the puddle is used up');
    assert.deepEqual(r.events.filter(e => e.type === 'wormStuck'), [{type: 'wormStuck', worm: 0, x: p.x, y: p.y}]);
    // stuck, it neither hears nor moves nor takes you
    let n = r.state;
    for (let i = 0; i < ticksFor(T.wormStuck) - 2; i++) {
      const w0 = n.worms[0];
      n = ticks(loud(n), 1).state;
      assert.equal(n.end, null);
      assert.deepEqual([n.worms[0].x, n.worms[0].y], [w0.x, w0.y]);
    }
    const free = until(n, x => x.worms[0].stuck === 0).state;
    assert.equal(free.worms[0].state, 'roam');
  }
});

test('a worm under the sand is not caught by the puddle', () => {
  let s = play(carrying(noRocks(calmRun(SEEDS[0], {level: 6}))), {type: 'pour'}).state;
  const p = s.player;
  s = wormAt(s, p.x, p.y, {dive: 'under', diveT: 1e9});
  const r = ticks(s, 1);
  assert.equal(r.state.worms[0].stuck, 0);
  assert.ok(r.state.puddle);
});

test('a worm stuck at a puddle does not dive', () => {
  const s = wormAt(wormsAside(calmRun(SEEDS[0], {level: 6})), 50, 500, {diveT: 0});
  assert.equal(ticks(s, 1).state.worms[0].dive, 'up');
});
