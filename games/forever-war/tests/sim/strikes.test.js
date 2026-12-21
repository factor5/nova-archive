/* Strikes (README 4.8): volleys of circles that first warn, then go live; a live strike costs the player one armour point (with
   the hurt grace), never harms enemies, and never comes in a stasis tour. Each volley has one strike aimed near the player and
   random ones as the tours go on, up to a cap (README 4.15). Numbers come from sim/tuning.js; how often and how big are not tested. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, run, ticks, until, change, noSpawns, holdFire, inStasis, withYears, withEnemy, toPick, ticksFor, SEEDS} from './helpers.js';

const K = T.strike;
const base = () => holdFire(noSpawns(run()));
const volleyNow = s => change(s, c => { c.strikeT = S.TICK / 2; });
/* The volley shown on the next tick, and the state just after it. */
function volley(s) {
  const r = ticks(volleyNow(s), 1);
  return {state: r.state, shown: r.events.filter(e => e.type === 'volleyShown')};
}
/* Move every strike onto (x, y), or away from the player. */
const strikesAt = (s, x, y) => change(s, c => { for (const k of c.strikes) { k.x = x; k.y = y; } });
const farFrom = (s, p) => strikesAt(s, p.x < s.w / 2 ? s.w - 1 : 1, p.y < s.h / 2 ? s.h - 1 : 1);

test('the first volley of a tour comes after strike.first seconds, not before', () => {
  const s = base();
  const before = ticks(s, ticksFor(K.first) - 1);
  assert.ok(!before.events.some(e => e.type === 'volleyShown'), 'none too early');
  const r = until(before.state, x => x.strikes.length > 0);
  assert.ok(r.events.some(e => e.type === 'volleyShown'));
});

const aimed = v => { const k = v.strikes[0], p = v.player; return Math.hypot(k.x - p.x, k.y - p.y) <= K.scatter + 1e-9; };
const inTour = (s, tour) => change(s, c => { c.tour = tour; });

test('a volley in the first tour has one strike, aimed near the player, however many years have passed', () => {
  for (const seed of SEEDS) {
    for (const years of [0, 1e5]) {
      const {state, shown} = volley(withYears(holdFire(noSpawns(run(seed))), years));
      assert.equal(shown.length, 1);
      assert.equal(state.strikes.length, 1, `seed ${seed}, ${years} years`);
      assert.ok(aimed(state), 'within scatter of the player');
    }
  }
});

test('more strikes join the volley as the tours go on, up to the cap, and the first is still the aimed one (README 4.15)', () => {
  const counts = [];
  for (let tour = 1; tour <= K.perTours * K.maxStrikes + 3; tour++) {   // past the tour where the cap is reached
    const v = volley(inTour(base(), tour)).state;
    assert.ok(aimed(v), `tour ${tour}: one strike aimed near the player`);
    counts.push(v.strikes.length);
  }
  for (let i = 1; i < counts.length; i++) assert.ok(counts[i] >= counts[i - 1], 'never fewer in a later tour');
  assert.ok(counts.some(n => n > 1), 'more strikes come');
  assert.ok(Math.max(...counts) === K.maxStrikes && counts.at(-1) === K.maxStrikes, 'up to the cap, and never more');
});

test('a strike warns first: no harm while warning, even on the player', () => {
  let s = volley(base()).state;
  s = strikesAt(s, s.player.x, s.player.y);
  const r = ticks(s, ticksFor(K.warn) - 2);
  assert.ok(!r.events.some(e => e.type === 'hurt'));
  assert.equal(r.state.player.armour, T.armour);
});

test('a live strike costs one armour point, with no second hit within the hurt grace, then goes', () => {
  let s = change(volley(base()).state, c => { c.player.armour = T.armourMax; });
  s = strikesAt(s, s.player.x, s.player.y);
  const hurtTicks = [];
  let landed = false;
  while (s.strikes.length && !s.end) {
    const r = S.step(s, {type: 'tick', move: {x: 0, y: 0, amount: 0}});
    s = r.state;
    landed ||= r.events.some(e => e.type === 'volleyLanded');
    for (const e of r.events) if (e.type === 'hurt') { assert.equal(e.by, 'strike'); hurtTicks.push(s.tick); }
  }
  assert.ok(landed, 'it goes live');
  assert.ok(hurtTicks.length >= 1);
  assert.ok(!s.end, 'still alive');
  assert.equal(s.player.armour, T.armourMax - hurtTicks.length, 'one armour point a hit');
  for (let i = 1; i < hurtTicks.length; i++) assert.ok(hurtTicks[i] - hurtTicks[i - 1] >= ticksFor(T.hurtGrace) - 1, 'grace between hits');
  assert.equal(s.strikes.length, 0, 'gone after warn + live');
});

test('a live strike does nothing to a player outside it, and nothing to enemies', () => {
  let s = volley(base()).state;
  const p = s.player;
  s = farFrom(s, p);
  const k = s.strikes[0];
  s = withEnemy(s, 'basic', k.x, k.y);
  const r = ticks(s, ticksFor(K.warn + K.live / 2));
  assert.ok(r.events.some(e => e.type === 'volleyLanded'));
  assert.ok(!r.events.some(e => e.type === 'hurt' || e.type === 'hit' || e.type === 'killed'));
  assert.equal(r.state.enemies.length, 1);
});

test('no strikes in a stasis tour', () => {
  const r = ticks(volleyNow(inStasis(base())), ticksFor(K.every * 2));
  assert.ok(!r.events.some(e => e.type === 'volleyShown'));
  assert.equal(r.state.strikes.length, 0);
});

test('strikes go with the tour, and the next tour waits strike.first again', () => {
  let s = volley(base()).state;
  s = toPick(s);
  assert.equal(s.strikes.length, 0);
  s = S.step(s, {type: 'pick', card: 0}).state;
  s = until(s, x => x.mode === 'fight').state;   // travel to the next tour
  if (!s.stasis) assert.ok(!ticks(s, ticksFor(K.first) - 1).events.some(e => e.type === 'volleyShown'));
});

test('dying in a strike ends the run as a strike', () => {
  let s = change(volley(base()).state, c => { c.player.armour = 1; });
  s = strikesAt(s, s.player.x, s.player.y);
  const r = until(s, x => !!x.end);
  assert.deepEqual(r.state.end, {by: 'strike', stasis: false});
  assert.equal(r.events.find(e => e.type === 'died').by, 'strike');
});

test('strikes keep their place on the field when the phone turns', () => {
  const s = volley(base()).state, k = s.strikes[0];
  const r = S.step(s, {type: 'resize', w: s.h, h: s.w}).state;
  assert.ok(Math.abs(r.strikes[0].x - k.x * s.h / s.w) < 1e-9 && Math.abs(r.strikes[0].y - k.y * s.w / s.h) < 1e-9);
});
