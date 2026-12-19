/* Upgrades (README 4.4): two different ones offered after each jump, one picked; armour is not offered at its maximum. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, run, play, ticks, until, change, noSpawns, holdFire, withEnemy, withUpgrade, toPick, SEEDS, ticksFor} from './helpers.js';

test('two different upgrades are offered', () => {
  for (const seed of SEEDS) {
    const s = toPick(run(seed));
    assert.equal(s.offer.length, 2);
    assert.notEqual(s.offer[0], s.offer[1]);
    for (const u of s.offer) assert.ok(S.UPGRADES.includes(u));
  }
});

test('armour is not offered at its maximum', () => {
  for (const seed of SEEDS) {
    const s = toPick(change(run(seed), c => { c.player.armour = T.armourMax; }));
    assert.ok(!s.offer.includes('armour'));
  }
});

test('a pick applies the card picked', () => {
  for (const seed of SEEDS.slice(0, 5)) for (const card of [0, 1]) {
    const s = toPick(run(seed));
    const {state, events} = play(s, {type: 'pick', card});
    const u = s.offer[card];
    assert.equal(state.upgrades[u], s.upgrades[u] + 1);
    assert.deepEqual(events[0], {type: 'picked', upgrade: u});
  }
});

test('armour gives one armour point, never above the maximum', () => {
  const s = toPick(change(run(), c => { c.player.armour = T.armourMax - 1; }));
  const forced = change(s, c => { c.offer = ['armour', c.offer[1]]; });
  assert.equal(play(forced, {type: 'pick', card: 0}).state.player.armour, T.armourMax);
});

test('move speed: the player covers more ground', () => {
  const right = {x: 1, y: 0, amount: 1}, s = noSpawns(run());
  const plain = ticks(s, 10, right).state.player.x - s.player.x;
  const fast = ticks(withUpgrade(s, 'speed'), 10, right).state.player.x - s.player.x;
  assert.ok(fast > plain);
});

test('half the stick, slower than the full stick', () => {
  const s = noSpawns(run());
  const half = ticks(s, 10, {x: 1, y: 0, amount: 0.5}).state.player.x - s.player.x;
  const full = ticks(s, 10, {x: 1, y: 0, amount: 1}).state.player.x - s.player.x;
  assert.ok(half > 0 && half < full);
});

test('fire rate: shots come more often', () => {
  const volleys = s => {
    s = withEnemy(noSpawns(s), 'shielded', s.player.x + T.range / 2, s.player.y);
    s = change(s, c => { c.enemies[0].hp = 1e9; });
    return ticks(s, ticksFor(T.fireEvery * 10)).events.filter(e => e.type === 'fired').length;
  };
  assert.ok(volleys(withUpgrade(run(), 'fire')) > volleys(run()));
});

test('spread: one more shot per volley', () => {
  const s = withEnemy(noSpawns(run()), 'basic', run().player.x + T.range / 2, run().player.y);
  for (const n of [0, 1, 2]) {
    const r = ticks(withUpgrade(s, 'spread', n), 1);
    assert.equal(r.state.shots.length, 1 + n * T.up.spread);
    assert.equal(r.events.find(e => e.type === 'fired').shots, r.state.shots.length);
  }
});

test('piercing: a shot passes through one more enemy', () => {
  const p = run().player;
  let s = noSpawns(run());
  const gap = 3 * T.basic.r;   // in a row, apart, all within range
  for (const i of [1, 2, 3]) s = withEnemy(s, 'basic', p.x + Math.min(i * gap, T.range * i / 4), p.y);
  const once = st => {   // one volley, followed until its shot is gone
    const r = ticks(st, 1);
    return until(holdFire(r.state), x => x.shots.length === 0).events.filter(e => e.type === 'killed').length;
  };
  assert.equal(once(s), 1);
  assert.equal(once(withUpgrade(s, 'pierce')), 1 + T.up.pierce);
});
