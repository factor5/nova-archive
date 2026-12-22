/* The world (README 12.4): plain data that step never changes, the same run for the same seed and actions, you kept in bounds, and
   turning the phone exactly as the KAPLAY game: positions scale across and down separately, rock sizes do not, the storm only when
   above 0. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, AREA, run, calmRun, ticks, play, change, wormsAside, ticksFor, close} from './helpers.js';

const wander = i => ({x: Math.cos(i / 40), y: Math.sin(i / 55), amount: (i % 90) / 90});
function walk(s, n) {
  const out = [s];
  for (let i = 0; i < n && !s.end; i++) { s = S.step(s, {type: 'tick', move: wander(i)}).state; out.push(s); }
  return out;
}

test('step never changes its input, and every state survives JSON unchanged', () => {
  for (const seed of SEEDS.slice(0, 4)) {
    let s = run(seed, {level: 8});
    for (let i = 0; i < 600 && !s.end; i++) {
      const before = JSON.stringify(s);
      assert.deepEqual(JSON.parse(before), s);
      const next = S.step(s, {type: 'tick', move: wander(i)}).state;
      assert.equal(JSON.stringify(s), before);
      s = next;
    }
  }
});

test('the same seed and actions give the same run', () => {
  for (const seed of SEEDS.slice(0, 4)) assert.deepEqual(walk(run(seed, {level: 8}), 900).at(-1), walk(run(seed, {level: 8}), 900).at(-1));
});

test('you stay in bounds whichever way you push', () => {
  for (const [x, y] of [[-1, 0], [1, 0], [0, 1], [Math.SQRT1_2, Math.SQRT1_2]]) {
    const s = ticks(wormsAside(calmRun()), ticksFor(6), {x, y, amount: 1}).state;
    const p = s.player;
    assert.ok(p.x >= T.playerR && p.x <= s.w - T.playerR && p.y >= T.playerR && p.y <= s.h - T.playerR);
  }
});

test('a move or an action the simulation does not know throws', () => {
  const s = run();
  for (const a of [null, {type: 'jump'}, {type: 'tick'}, {type: 'tick', move: {x: 0, y: 0}}, {type: 'resize', w: 0, h: 10}]) {
    assert.equal(S.canDo(s, a), false);
    assert.throws(() => S.step(s, a), /not allowed/);
  }
});

test('turning the phone scales positions across and down, not rock sizes, and keeps everyone in bounds', () => {
  const s = change(run(SEEDS[1], {level: 8}), c => {
    c.storm = 40; c.puddle = {x: c.player.x, y: c.player.y, t: 1}; c.beacon = {x: c.player.x, y: c.player.y, t: 1, beat: 0};
  });
  const w = AREA.h, h = AREA.w, sx = w / s.w, sy = h / s.h;
  const r = play(s, {type: 'resize', w, h});
  assert.deepEqual(r.events, []);
  const n = r.state;
  assert.equal(n.w, w); assert.equal(n.h, h);
  assert.ok(close(n.storm, s.storm * sy));
  s.rocks.forEach((o, i) => {
    assert.ok(close(n.rocks[i].x, o.x * sx) && close(n.rocks[i].y, o.y * sy));
    assert.equal(n.rocks[i].r, o.r);
  });
  assert.ok(close(n.device.x, s.device.x * sx) && close(n.device.y, s.device.y * sy));
  assert.ok(close(n.worms[0].tx, s.worms[0].tx * sx) && close(n.worms[0].ty, s.worms[0].ty * sy));
  for (const p of [n.player, ...n.spice, n.flask, n.puddle, n.beacon, ...n.worms])
    assert.ok(p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h);
  const p = n.player;
  assert.ok(p.x >= T.playerR && p.x <= w - T.playerR && p.y >= T.playerR && p.y <= h - T.playerR);
  assert.equal(n.spice.length, s.spice.length, 'nothing is placed again');
});

test('the storm above the top is not scaled', () => {
  const s = run();
  assert.ok(s.storm <= 0);
  assert.equal(play(s, {type: 'resize', w: AREA.h, h: AREA.w}).state.storm, s.storm);
});
