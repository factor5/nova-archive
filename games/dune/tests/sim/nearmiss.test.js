/* Near misses (README 10.4): a surfaced, hunting worm whose head comes within nearRange of you while you are off rock, and then moves
   nearPast away from its closest point without taking you, counts once; it must go back beyond nearRearm times the range first. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, STILL, calmRun, play, change, wormAt} from './helpers.js';

/* The worm held still (no speed) at a spot on open sand, hunting a far place; you are moved round it. nearPast is set to fit inside the
   range whatever the playtests make of it, so the test is about the rule, not the numbers. */
const caught = T.wormR + T.playerR, range = caught * T.nearMiss;
const still = {wormRoam: 0, wormHunt: 0, wormHuntLoud: 0, wormAccel: 0, nearPast: (range - caught) / 4};
function setup(state = 'hunt') {
  const s = calmRun(1, {tuning: still});
  const o = s.rocks[0];
  return wormAt(s, o.x + o.r + T.wormR * 4, o.y, {state, tx: 20, ty: 20, diveT: 1e9, speed: 0});
}
/* Tick once with you at distance d from the worm, on the side away from the rock (or on the rock's edge). */
function at(s, d, {rock = false} = {}) {
  const w = s.worms[0], o = s.rocks[0];
  const x = rock ? o.x + o.r - 1 : w.x + d;
  const n = change(s, c => { c.player.x = x; c.player.y = w.y; if (rock) { c.worms[0].x = x - d; } });
  return play(n, {type: 'tick', move: STILL});
}
/* Distances for one pass: armed far away, closest, then nearPast beyond the closest, still inside the range. */
function pass(s) {
  const near = S.nearRange(s), past = s.tuning.nearPast;
  const best = caught + (near - caught - past) / 4;
  return [near * T.nearRearm * 1.1, best + (near - best) / 2, best, best + past + (near - best - past) / 2];
}
function walk(s, ds, opts) {
  const events = [];
  for (const d of ds) { const r = at(s, d, opts); s = r.state; events.push(...r.events); }
  return {state: s, misses: events.filter(e => e.type === 'nearMiss')};
}

test('a hunting worm that passes close and moves on is a near miss, once per pass', () => {
  const s = setup(), ds = pass(s);
  const r = walk(s, ds);
  assert.equal(r.state.end, null);
  assert.equal(r.state.nearMisses, 1);
  assert.equal(r.misses.length, 1);
  assert.equal(r.misses[0].worm, 0);
  const again = walk(r.state, ds.slice(1));
  assert.equal(again.state.nearMisses, 1, 'not again until it has gone back beyond the rearm range');
  const rearmed = walk(again.state, ds);
  assert.equal(rearmed.state.nearMisses, 2);
});

test('none from a worm that is not hunting', () => {
  const s = setup('roam');
  assert.equal(walk(s, pass(s)).state.nearMisses, 0);
});

test('none while you stand on rock', () => {
  const s = setup();
  const r = walk(s, pass(s), {rock: true});
  assert.equal(r.state.end, null);
  assert.equal(r.state.nearMisses, 0);
});

test('none from a worm under the sand', () => {
  const s = change(setup(), c => { c.worms[0].dive = 'under'; });
  assert.equal(walk(s, pass(s)).state.nearMisses, 0);
});
