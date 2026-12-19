/* Tours and jumps (README 4.3): a tour lasts tourSeconds, then the jump card shows for cardSeconds, then the upgrade choice
   waits for a pick, which starts the next tour. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, run, play, ticks, until, nearTourEnd, noSpawns, noStrikes, toPick, ticksFor, STILL} from './helpers.js';

test('a tour ends after tourSeconds with a jump that adds jumpMin to jumpMax years', () => {
  const {state, events} = until(noStrikes(noSpawns(run())), s => s.mode !== 'fight');
  assert.equal(state.mode, 'card');
  assert.equal(state.tourTick, ticksFor(T.tourSeconds));
  const j = events.find(e => e.type === 'jumped');
  assert.ok(j.years >= T.jumpMin && j.years <= T.jumpMax && Number.isInteger(j.years));
  assert.equal(j.total, state.years);
  assert.equal(state.years, j.years);
  assert.deepEqual(state.jump, {years: j.years, line: j.line, traits: j.traits});
  assert.ok(Number.isInteger(j.line) && j.line >= 0 && j.line < S.LINES);
});

test('the jump clears the field', () => {
  let s = until(run(), x => x.enemies.length > 0).state;
  s = nearTourEnd(s);
  const {state} = ticks(s, 1);
  assert.equal(state.mode, 'card');
  assert.deepEqual([state.enemies, state.shots, state.enemyShots], [[], [], []]);
});

test('the jump card shows for cardSeconds, then the upgrade choice waits for a pick', () => {
  let s = until(nearTourEnd(noSpawns(run())), x => x.mode === 'card').state;
  assert.equal(S.canDo(s, {type: 'pick', card: 0}), false);
  assert.throws(() => S.step(s, {type: 'pick', card: 0}));
  s = ticks(s, ticksFor(T.cardSeconds) - 1).state;
  assert.equal(s.mode, 'card');
  s = ticks(s, 1).state;
  assert.equal(s.mode, 'pick');
  const waited = ticks(s, ticksFor(10)).state;
  assert.equal(waited.mode, 'pick', 'the choice waits as long as it takes');
  assert.ok(waited.t > s.t, 'play time runs on');
});

test('nothing moves while the card or the choice shows', () => {
  let s = until(nearTourEnd(noSpawns(run())), x => x.mode === 'card').state;
  const {state, events} = ticks(s, ticksFor(T.cardSeconds) + 60, {x: 1, y: 0, amount: 1});
  assert.deepEqual(state.player, s.player);
  assert.equal(state.enemies.length, 0);
  assert.deepEqual(events, []);
});

test('a pick starts the next tour with a fresh timer and a grace before spawns', () => {
  const s = toPick(run());
  const {state, events} = play(s, {type: 'pick', card: 1});
  assert.equal(state.tour, s.tour + 1);
  assert.equal(state.mode, 'fight');
  assert.equal(state.tourT, 0);
  assert.deepEqual(events.map(e => e.type), ['picked', 'tourStarted']);
  assert.deepEqual(events[1], {type: 'tourStarted', tour: state.tour, stasis: state.stasis});
  const grace = ticks(state, ticksFor(T.graceSeconds) - 1).state;
  assert.equal(grace.enemies.length, 0, 'no spawns in the grace');
  const after = until(grace, x => x.enemies.length > 0, STILL, ticksFor(T.graceSeconds) + 2).state;
  assert.equal(after.enemies.length, 1, 'the first spawn comes right after the grace');
});

test('a run starts in tour 1, years 0, in the middle of the field, with full armour', () => {
  const s = run();
  assert.deepEqual([s.tour, s.years, s.mode, s.player.armour], [1, 0, 'fight', T.armour]);
  assert.deepEqual([s.player.x, s.player.y], [s.w / 2, s.h / 2]);
});
