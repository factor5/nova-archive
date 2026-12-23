/* Losing (README 4): the worm takes you, or the storm reaches you. The end names which, and ends a vision and a ride; after it every
   action is refused. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, STILL, calmRun, run, ticks, change, wormAt, noRocks} from './helpers.js';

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
  for (const a of [{type: 'tick', move: STILL}, {type: 'resize', w: 400, h: 400}, ...['pour', 'plant', 'mount', 'dismount', 'goOn'].map(type => ({type}))]) {
    assert.equal(S.canDo(dead, a), false, a.type);
    assert.throws(() => S.step(dead, a), /not allowed/, a.type);
  }
});

test('the end clears a vision and a ride', () => {
  const s = change(run(1, {level: 10}), c => {
    c.storm = c.player.y - T.playerR; c.worms[0].stuck = 1e9;
    c.vision = {t: 0, paths: [[]]}; c.ride = {worm: 0, t: 1e9, warned: true};
  });
  const r = ticks(s, 1).state;
  assert.deepEqual(r.end, {by: 'storm'});
  assert.equal(r.vision, null);
  assert.equal(r.ride, null);
});
