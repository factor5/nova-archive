/* The world (README 4.7): the shorter side is tuning.side world units; turning the phone scales every position and keeps the
   player on the field. Plus the shape of actions: anything malformed is refused. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, run, ticks, until, noSpawns, toPick, AREA} from './helpers.js';

test('a resize scales every position and keeps the player on the field', () => {
  let s = until(run(), x => x.enemies.length >= 3 && x.shots.length > 0).state;
  const w = s.h, h = s.w;   // turned to landscape
  const r = S.step(s, {type: 'resize', w, h});
  assert.deepEqual(r.events, []);
  assert.deepEqual([r.state.w, r.state.h], [w, h]);
  for (const [i, e] of s.enemies.entries()) {
    assert.ok(Math.abs(r.state.enemies[i].x - e.x * w / s.w) < 1e-9 && Math.abs(r.state.enemies[i].y - e.y * h / s.h) < 1e-9);
  }
  const p = r.state.player;
  assert.ok(p.x >= T.playerR && p.x <= w - T.playerR && p.y >= T.playerR && p.y <= h - T.playerR);
});

test('a player at the far edge stays on the field after turning', () => {
  let s = ticks(noSpawns(run()), 600, {x: 0, y: 1, amount: 1}).state;
  assert.equal(s.player.y, s.h - T.playerR);
  const r = S.step(s, {type: 'resize', w: s.h, h: s.w}).state;
  assert.ok(r.player.y <= r.h - T.playerR);
});

test('the player never leaves the field', () => {
  for (const move of [{x: -1, y: 0, amount: 1}, {x: 1, y: 0, amount: 1}, {x: 0, y: -1, amount: 1}, {x: 0, y: 1, amount: 1}]) {
    const p = ticks(noSpawns(run()), 600, move).state.player;
    assert.ok(p.x >= T.playerR && p.x <= AREA.w - T.playerR && p.y >= T.playerR && p.y <= AREA.h - T.playerR);
  }
});

test('a resize works on the card and the choice too', () => {
  const s = toPick(run());
  assert.equal(S.step(s, {type: 'resize', w: s.h, h: s.w}).state.mode, 'pick');
});

test('malformed actions and runs are refused', () => {
  const s = run();
  for (const a of [null, {}, {type: 'jump'}, {type: 'tick'}, {type: 'tick', move: {x: NaN, y: 0, amount: 1}},
    {type: 'resize', w: 0, h: 100}, {type: 'resize', w: 100}, {type: 'pick', card: 0}]) {
    assert.equal(S.canDo(s, a), false, JSON.stringify(a));
    assert.throws(() => S.step(s, a));
  }
  const p = toPick(s);
  assert.equal(S.canDo(p, {type: 'pick', card: 2}), false);
  assert.throws(() => S.newRun(1.5, AREA));
  assert.throws(() => S.newRun(1, {w: 0, h: 10}));
});
