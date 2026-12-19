/* Losing (README 4.6): the run ends when the last armour point goes. The end names what killed you and whether it was in a
   stasis field; after it every action is refused. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, run, ticks, change, noSpawns, holdFire, inStasis, withEnemy} from './helpers.js';

const lastPoint = s => change(s, c => { c.player.armour = 1; });

test('the last armour point lost ends the run, naming the killer', () => {
  const p = run().player;
  for (const kind of ['basic', 'fast', 'shielded', 'splitter']) {
    const s = holdFire(withEnemy(lastPoint(noSpawns(change(run(), c => { c.years = T.jumpMax; }))), kind, p.x + T.playerR, p.y));
    const r = ticks(s, 1);
    assert.deepEqual(r.state.end, {by: kind, stasis: false});
    const died = r.events.find(e => e.type === 'died');
    assert.deepEqual(died, {type: 'died', by: kind, stasis: false, total: s.years});
    assert.deepEqual(r.events.slice(-2).map(e => e.type), ['hurt', 'died'], 'nothing happens after the death');
  }
});

test('a death in a stasis field says so', () => {
  const p = run().player;
  const s = withEnemy(lastPoint(inStasis(noSpawns(run()))), 'basic', p.x + T.playerR, p.y);
  const r = ticks(change(s, c => { c.swingT = 1e9; }), 1);
  assert.deepEqual(r.state.end, {by: 'basic', stasis: true});
  assert.equal(r.events.find(e => e.type === 'died').stasis, true);
});

test('after the end every action is refused', () => {
  const p = run().player;
  const dead = ticks(holdFire(withEnemy(lastPoint(noSpawns(run())), 'basic', p.x + T.playerR, p.y)), 1).state;
  assert.ok(dead.end);
  for (const a of [{type: 'tick', move: {x: 0, y: 0, amount: 0}}, {type: 'pick', card: 0}, {type: 'resize', w: 400, h: 400}]) {
    assert.equal(S.canDo(dead, a), false, a.type);
    assert.throws(() => S.step(dead, a), a.type);
  }
});
