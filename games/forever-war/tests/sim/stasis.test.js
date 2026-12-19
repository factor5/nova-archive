/* Stasis tours (README 4.5): from tour stasisFrom, a tour may be a stasis field; guns are dead and the blade swings by itself.
   Stasis tours come from their own stream: the same for a seed whatever happens in play. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, run, ticks, until, change, nearTourEnd, noSpawns, holdFire, inStasis, withEnemy, withUpgrade, SEEDS, ticksFor} from './helpers.js';

/* Stasis by tour for a seed, played with the given card and move. */
function stasisTours(seed, card, move, tours = 12) {
  let s = run(seed);
  const out = [s.stasis];
  for (let i = 1; i < tours; i++) {
    s = change(s, c => { c.player.hurtT = 1e9; c.player.armour = T.armourMax; });
    s = until(nearTourEnd(s), x => x.mode === 'pick', move).state;
    s = S.step(s, {type: 'pick', card}).state;
    s = until(s, x => x.mode === 'fight').state;   // travel to the next tour
    out.push(s.stasis);
  }
  return out;
}

test('no stasis before stasisFrom, and the same stasis tours for a seed whatever happens in play', () => {
  let any = false;
  for (const seed of SEEDS) {
    const a = stasisTours(seed, 0, {x: 0, y: 0, amount: 0});
    const b = stasisTours(seed, 1, {x: 1, y: 0.3, amount: 1});
    assert.deepEqual(a, b, `seed ${seed}`);
    assert.ok(a.slice(0, T.stasisFrom - 1).every(x => !x), 'no stasis before stasisFrom');
    any ||= a.some(Boolean);
  }
  assert.ok(any, 'some seed has a stasis tour');
});

test('in a stasis field the rifle never fires', () => {
  const s = withEnemy(inStasis(noSpawns(run())), 'basic', T.side / 2 + T.range / 2, run().player.y);
  const {events} = ticks(s, ticksFor(T.fireEvery * 3));
  assert.ok(!events.some(e => e.type === 'fired'));
});

test('the blade swings when an enemy is within reach, and hits everything within reach', () => {
  const base = inStasis(noSpawns(run())), p = base.player, rr = S.reach(base);
  let s = withEnemy(base, 'basic', p.x + rr + T.basic.r + 5, p.y);
  assert.ok(!ticks(s, ticksFor(T.swingEvery * 2)).events.some(e => e.type === 'swung'), 'out of reach: no swing');
  s = withEnemy(s, 'basic', p.x + rr / 2, p.y);
  s = withEnemy(s, 'basic', p.x - rr / 2, p.y);
  const r = ticks(s, 1);
  assert.equal(r.events.filter(e => e.type === 'swung').length, 1);
  assert.equal(r.events.filter(e => e.type === 'killed').length, 2, 'both enemies within reach');
  assert.equal(r.state.enemies.length, 1, 'the one out of reach is left');
  assert.equal(r.state.swungAt, r.state.t);
});

test('the spread upgrade lengthens the blade', () => {
  const s = inStasis(run());
  assert.ok(S.reach(withUpgrade(s, 'spread')) > S.reach(s));
});

test('ranged enemies hold their fire in a stasis field', () => {
  const base = noSpawns(run()), p = base.player;
  const s = withEnemy(inStasis(base), 'ranged', p.x, p.y - T.ranged.keep - 40);
  const {events} = ticks(s, ticksFor(T.ranged.every * 2));
  assert.ok(!events.some(e => e.type === 'enemyFired'));
  const fires = ticks(holdFire(withEnemy(base, 'ranged', p.x, p.y - T.ranged.keep - 40)), ticksFor(T.ranged.every * 2)).events;
  assert.ok(fires.some(e => e.type === 'enemyFired'), 'outside stasis it fires');
});
