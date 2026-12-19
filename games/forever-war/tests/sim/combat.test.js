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

test('one fired event per volley, and a kill once the shot lands', () => {
  const s = withEnemy(withUpgrade(base(), 'spread', 2), 'basic', P().x + T.range / 2, P().y);
  const r = until(s, x => x.enemies.length === 0);
  assert.equal(r.events.filter(e => e.type === 'fired').length, 1);
  assert.equal(r.events.filter(e => e.type === 'killed').length, 1);
});

test('a shielded enemy takes two hits', () => {
  const s = withEnemy(base(), 'shielded', P().x + T.range / 2, P().y);
  const r = until(s, x => x.enemies.length === 0);
  assert.deepEqual(r.events.filter(e => e.type === 'hit' || e.type === 'killed').map(e => e.type), ['hit', 'killed']);
  const strong = until(withUpgrade(s, 'damage'), x => x.enemies.length === 0);
  assert.deepEqual(strong.events.filter(e => e.type === 'hit' || e.type === 'killed').map(e => e.type), ['killed'], 'unless the damage is up');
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
  const s = holdFire(withEnemy(base(), 'basic', P().x + 100, P().y, {still: false}));
  const after = ticks(s, 30).state;
  assert.ok(after.enemies[0].x < s.enemies[0].x);
});
