/* Losing (README 4): the worm takes you, or the storm reaches you. The end names which; after it every action is refused. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, calmRun, run, ticks, change, wormAt, noRocks} from './helpers.js';

const taken = s => { const p = s.player; return wormAt(noRocks(s), p.x + T.wormR, p.y); };

test('a surfaced worm that reaches you off rock takes you', () => {
  const r = ticks(taken(calmRun()), 1);
  assert.deepEqual(r.state.end, {by: 'worm'});
  assert.ok(S.DEATHS.includes('worm') && S.DEATHS.includes('storm'));
  assert.deepEqual(r.events.at(-1), {type: 'died', by: 'worm'});
});

test('the storm reaching you ends the run', () => {
  const s = change(run(), c => { c.storm = c.player.y - T.playerR; c.worms[0].stuck = 1e9; });
  const r = ticks(s, 1);
  assert.deepEqual(r.state.end, {by: 'storm'});
  assert.deepEqual(r.events.at(-1), {type: 'died', by: 'storm'});
});

test('after the end every action is refused', () => {
  const dead = change(ticks(taken(calmRun(1, {level: 7})), 1).state, c => { c.carried = true; c.carriedDevice = true; });
  assert.ok(dead.end);
  for (const a of [{type: 'tick', move: {x: 0, y: 0, amount: 0}}, {type: 'pour'}, {type: 'plant'}, {type: 'resize', w: 400, h: 400}]) {
    assert.equal(S.canDo(dead, a), false, a.type);
    assert.throws(() => S.step(dead, a), /not allowed/, a.type);
  }
});
