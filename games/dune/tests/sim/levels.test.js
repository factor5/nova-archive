/* Levels and the vision card (levels-spec.md 2.1 to 2.3): reaching the level's target clears it and the card shows; nothing moves in
   the card and the run's time stands still; goOn only once it has shown for cardSkipAfter; it ends by itself; the next level brings
   the storm back to its start and the worm back at an edge, and you keep your place and your score. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, calmRun, run, ticks, until, play, change, wormsAside, spiceUnderfoot, ticksFor, close} from './helpers.js';

const nearlyDone = (s, left = 1) => change(s, c => { c.levelSpice = S.target(c) - left; });
const cleared = (seed = SEEDS[0], opts = {}) => ticks(spiceUnderfoot(nearlyDone(wormsAside(calmRun(seed, opts)))), 1);
const LOUD_EAST = {x: 1, y: 0, amount: 1};

test('a spice short of the target nothing happens; the last one clears the level and the card shows', () => {
  const s = ticks(spiceUnderfoot(nearlyDone(wormsAside(calmRun()), 2)), 1).state;
  assert.equal(s.mode, 'play');
  const r = cleared();
  assert.equal(r.state.mode, 'card');
  assert.equal(r.state.level, 1, 'still the cleared level while the card shows');
  assert.equal(r.state.levelSpice, S.target(r.state));
  assert.deepEqual(r.events.map(e => e.type), ['spicePicked', 'levelCleared']);
  assert.deepEqual(r.events[1], {type: 'levelCleared', level: 1});
  assert.equal(r.state.card.t, 0);
});

test('the card lasts cardSeconds, and cardPerNews longer when the next level brings something new', () => {
  assert.ok(S.bringsNews(2) && S.bringsNews(10) && !S.bringsNews(11));
  assert.ok(close(cleared(SEEDS[0], {level: 1}).state.card.last, T.cardSeconds + T.cardPerNews));
  assert.ok(close(cleared(SEEDS[0], {level: 10}).state.card.last, T.cardSeconds));
});

test('nothing moves in the card, and the run\'s time stands still', () => {
  const c = cleared(SEEDS[2], {level: 8}).state, n = ticksFor(T.cardSkipAfter) + 5;
  const r = ticks(c, n, LOUD_EAST);
  assert.deepEqual(r.events, []);
  const keep = x => JSON.stringify({p: x.player, w: x.worms, st: x.storm, t: x.t, l: x.levelT, n: x.noise, sp: x.spice, wave: x.wave});
  assert.equal(keep(r.state), keep(c));
  assert.ok(close(r.state.card.t, n * S.TICK));
  for (const type of ['pour', 'plant', 'mount', 'dismount']) assert.equal(S.canDo(change(r.state, x => { x.carried = true; x.carriedDevice = true; }), {type}), false, type);
});

test('goOn only once the card has shown for cardSkipAfter; then the next level starts', () => {
  const c = cleared().state;
  assert.equal(S.canDo(c, {type: 'goOn'}), false);
  assert.throws(() => S.step(c, {type: 'goOn'}), /not allowed/);
  assert.equal(S.canDo(run(), {type: 'goOn'}), false, 'no card, no goOn');
  const ready = until(c, x => S.canDo(x, {type: 'goOn'})).state;
  assert.ok(close(ready.card.t, T.cardSkipAfter, 2 * S.TICK));
  const r = play(ready, {type: 'goOn'});
  assert.equal(r.state.mode, 'play');
  assert.equal(r.state.level, 2);
  assert.deepEqual(r.events, [{type: 'levelStarted', level: 2, by: 'tap'}]);
});

test('the card ends by itself after its time', () => {
  const c = cleared().state;
  const r = until(c, x => x.mode === 'play');
  assert.equal(r.state.level, 2);
  assert.deepEqual(r.events, [{type: 'levelStarted', level: 2, by: 'time'}]);
  assert.ok(Math.abs(r.state.tick - c.tick - c.card.last / S.TICK) <= 2);
});

test('the next level: the storm back at its start, one worm at an edge, nothing unused carried over; you keep your place and score', () => {
  for (const seed of SEEDS.slice(0, 6)) {
    const before = change(cleared(seed, {level: 7}).state, c => { c.carried = true; c.carriedDevice = true; c.storm = 100; });
    const s = until(before, x => x.mode === 'play').state;
    assert.equal(s.level, 8);
    assert.equal(s.storm, s.tuning.stormStart);
    assert.equal(s.wave, 0);
    assert.equal(s.levelSpice, 0); assert.equal(s.levelT, 0); assert.equal(s.noise, 0);
    assert.equal(s.score, before.score);
    assert.deepEqual(s.player, before.player);
    assert.equal(s.worms.length, 1);
    const w = s.worms[0];
    assert.ok(w.x === 0 || w.x === s.w || w.y === s.h, `seed ${seed}: the worm at an edge`);
    assert.equal(s.carried, false); assert.equal(s.carriedDevice, false);
    assert.equal(s.puddle, null); assert.equal(s.beacon, null);
    assert.equal(s.spice.length, T.spiceCount);
    assert.equal(s.card, null);
  }
});

test('clearing a level ends a ride and a vision', () => {
  const s = change(spiceUnderfoot(nearlyDone(wormsAside(calmRun(SEEDS[0], {level: 10})))), c => {
    c.vision = {t: 0, paths: [null]}; c.ride = {worm: 0, t: 1e9, warned: true}; c.worms[0].stuck = 0;
    Object.assign(c.worms[0], {x: c.player.x, y: c.player.y});
  });
  const r = ticks(s, 1).state;
  assert.equal(r.mode, 'card');
  assert.equal(r.vision, null);
  assert.equal(r.ride, null);
});

test('a patch piece can clear the level too', () => {
  const s = change(nearlyDone(wormsAside(calmRun(SEEDS[0], {level: 8}))), c => {
    c.patchT = null; c.patch = {pieces: [{x: c.player.x, y: c.player.y}], t: 1e9};
  });
  const r = ticks(s, 1);
  assert.equal(r.state.mode, 'card');
  assert.deepEqual(r.events.map(e => e.type), ['patchPicked', 'levelCleared']);
});
