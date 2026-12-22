/* The HUD's wiring (README 4.16, scenes/hud.js hudModel): what it shows from the simulation's state. Looks only; no sizes or
   timings are checked (games/README.md 9.1). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, run, until, change, toPick, inStasis, withUpgrade} from './helpers.js';
import {hudModel} from '../../scenes/hud.js';

const kinds = s => hudModel(s).icons.map(i => i.kind);

test('an upgrade icon appears once its upgrade is taken, with its count, and armour has none', () => {
  let s = toPick(run());
  assert.deepEqual(kinds(s), []);
  const u = s.offer[0];
  s = S.step(s, {type: 'pick', card: 0}).state;
  assert.deepEqual(kinds(s), u === 'armour' ? [] : [u]);
  s = withUpgrade(withUpgrade(s, 'speed', 2), 'armour', 3);
  const speed = hudModel(s).icons.find(i => i.kind === 'speed');
  assert.equal(speed.count, 2);
  assert.ok(!kinds(s).includes('armour'));
});

test('every upgrade but armour has an icon, in a fixed order with move speed last', () => {
  let s = run();
  for (const u of S.UPGRADES) s = withUpgrade(s, u, 1);
  const k = kinds(s);
  assert.deepEqual([...k].sort(), S.UPGRADES.filter(u => u !== 'armour').sort());
  assert.equal(k.at(-1), 'speed');
});

test('while a stasis tour is fought the shot icons are grey and move speed stays lit', () => {
  let s = run();
  for (const u of S.UPGRADES) s = withUpgrade(s, u, 1);
  assert.ok(hudModel(s).icons.every(i => !i.dead));
  const dead = Object.fromEntries(hudModel(inStasis(s)).icons.map(i => [i.kind, i.dead]));
  assert.deepEqual(dead, {fire: true, damage: true, pierce: true, spread: true, speed: false});
  const card = change(inStasis(s), c => { c.mode = 'card'; });
  assert.ok(hudModel(card).icons.every(i => !i.dead));   // the gun is dead only while the stasis tour is fought
});

test('the heartbeat is on at 1 armour and off above it', () => {
  const s = run(), at = n => hudModel(change(s, c => { c.player.armour = n; })).heart;
  assert.equal(at(1), true);
  for (let n = 2; n <= T.armourMax; n++) assert.equal(at(n), false);
});

test('the timer bar shows in a tour, empties over it, and is hidden on the jump card and while travelling', () => {
  let s = run();
  assert.equal(hudModel(s).bar.left, 1);
  s = toPick(s);
  assert.equal(hudModel(s).bar, null);
  s = S.step(s, {type: 'pick', card: 0}).state;
  assert.equal(s.mode, 'travel');
  assert.equal(hudModel(s).bar, null);
  s = until(s, x => x.mode === 'fight').state;
  assert.ok(hudModel(s).bar);
  s = until(s, x => x.tourT >= T.tourSeconds / 2).state;
  const left = hudModel(s).bar.left;
  assert.ok(left > 0 && left < 1);
});

test('the timer bar is the tour\'s colour, and the late colour for the last seconds', () => {
  const s = run(), tone = c => hudModel(c).bar.tone;
  assert.equal(tone(s), 'rifle');
  assert.equal(tone(inStasis(s)), 'stasis');
  assert.equal(tone(change(s, c => { c.tourT = T.tourSeconds - 0.01; })), 'late');
});
