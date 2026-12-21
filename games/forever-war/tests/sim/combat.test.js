/* Combat (README 4.2, 4.4, 4.6): the rifle aims at the nearest enemy in range and fires by itself; contacts and enemy shots
   cost armour, with a grace after each hit; shielded enemies take two hits; splitters leave pieces. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, run, ticks, until, change, noSpawns, holdFire, withEnemy, withUpgrade, ticksFor} from './helpers.js';

const base = () => noSpawns(run());
const P = () => base().player;

test('the rifle fires at the nearest enemy within range, and not beyond', () => {
  const far = withEnemy(base(), 'basic', P().x, P().y + T.range + T.basic.r + 20);
  assert.ok(!ticks(far, 2).events.some(e => e.type === 'fired'), 'out of range');
  const s = withEnemy(withEnemy(far, 'basic', P().x + T.range / 2, P().y), 'basic', P().x - T.range / 3, P().y);
  const near = s.enemies.at(-1).id;
  const r = ticks(s, 1);
  const f = r.events.find(e => e.type === 'fired');
  assert.equal(f.target, near);
  assert.equal(r.state.shots.length, 1);
  assert.ok(r.state.shots[0].vx < 0, 'towards the nearer one');
});

test('one shot always flies straight at the target, whatever the shot count, volley after volley (README 4.15)', () => {
  for (let spread = 0; spread <= 4; spread++) {
    let s = withEnemy(withUpgrade(base(), 'spread', spread), 'basic', P().x + T.range * 0.6, P().y + T.range * 0.3);
    for (let volley = 0; volley < 3; volley++) {
      const r = until(s, x => x.fireT > 0 && x.shots.length > 0);
      const e = r.state.enemies[0], p = r.state.player, aim = Math.atan2(e.y - p.y, e.x - p.x);
      const straight = r.state.shots.filter(b => Math.abs(Math.atan2(b.vy, b.vx) - aim) < 1e-9);
      assert.equal(r.state.shots.length, 1 + spread * T.up.spread, `${spread} spread upgrades`);
      assert.equal(straight.length, 1, `${spread} spread upgrades, volley ${volley + 1}: one shot at the target`);
      s = change(r.state, c => { c.shots = []; c.fireT = 0; });   // the next volley on the next tick
    }
  }
});

test('one fired event per volley, and a kill once the shot lands', () => {
  const s = withEnemy(withUpgrade(base(), 'spread', 2), 'basic', P().x + T.range / 2, P().y);
  const r = until(s, x => x.enemies.length === 0);
  assert.equal(r.events.filter(e => e.type === 'fired').length, 1);
  assert.equal(r.events.filter(e => e.type === 'killed').length, 1);
});

test('a shielded enemy takes as many hits as its hit points need', () => {
  const s = withEnemy(base(), 'shielded', P().x + T.range / 2, P().y);
  const blows = (st, dmg) => {
    const r = until(st, x => x.enemies.length === 0);
    const want = Math.ceil(T.shielded.hp / dmg);
    assert.deepEqual(r.events.filter(e => e.type === 'hit' || e.type === 'killed').map(e => e.type),
      [...Array(want - 1).fill('hit'), 'killed']);
  };
  blows(s, 1);
  blows(withUpgrade(s, 'damage'), 1 + T.up.damage);
});

test('a killed splitter leaves its pieces, named in the killed event', () => {
  const s = withEnemy(base(), 'splitter', P().x + T.range / 2, P().y);
  const id = s.enemies[0].id;
  const r = until(s, x => !x.enemies.some(e => e.id === id));
  const k = r.events.find(e => e.type === 'killed' && e.enemy === id);
  assert.equal(k.kind, 'splitter');
  assert.equal(k.pieces.length, T.splitter.pieces);
  for (const pid of k.pieces) assert.equal(r.state.enemies.find(e => e.id === pid).kind, 'piece');
});

test('a contact costs one armour, knocks the enemy back and starts the grace', () => {
  const s = holdFire(withEnemy(base(), 'basic', P().x + T.playerR, P().y));
  const r = ticks(s, 1);
  assert.deepEqual(r.events.filter(e => e.type === 'hurt'), [{type: 'hurt', by: 'basic', armour: T.armour - 1}]);
  assert.equal(r.state.player.armour, T.armour - 1);
  assert.equal(r.state.player.hurtT, T.hurtGrace);
  assert.ok(r.state.enemies[0].x - r.state.player.x > s.enemies[0].x - s.player.x, 'knocked back');
});

test('a contact during the grace knocks back but costs no armour', () => {
  const hit = ticks(holdFire(withEnemy(base(), 'basic', P().x + T.playerR, P().y)), 1).state;
  const again = change(hit, c => { c.enemies[0].x = c.player.x + T.playerR; });
  const r = ticks(again, 1);
  assert.ok(!r.events.some(e => e.type === 'hurt'));
  assert.equal(r.state.player.armour, hit.player.armour);
  assert.ok(r.state.enemies[0].x > again.enemies[0].x, 'knocked back');
});

test('the grace runs out after hurtGrace', () => {
  const hit = ticks(holdFire(withEnemy(base(), 'basic', P().x + T.playerR, P().y)), 1).state;
  assert.equal(ticks(change(hit, c => { c.enemies = []; }), ticksFor(T.hurtGrace)).state.player.hurtT, 0);
});

test('a ranged enemy fires, and its shot costs armour', () => {
  const s = holdFire(withEnemy(base(), 'ranged', P().x, P().y - T.ranged.keep - 30));
  const r = until(s, x => x.player.armour < T.armour, {x: 0, y: 0, amount: 0}, ticksFor(T.ranged.every * 4));
  assert.ok(r.events.some(e => e.type === 'enemyFired'));
  assert.deepEqual(r.events.find(e => e.type === 'hurt'), {type: 'hurt', by: 'ranged', armour: T.armour - 1});
});

test('enemies close in on the player', () => {
  const s = holdFire(withEnemy(base(), 'basic', P().x + T.range / 2, P().y, {still: false}));
  const after = ticks(s, 30).state;
  assert.ok(after.enemies[0].x < s.enemies[0].x);
});
