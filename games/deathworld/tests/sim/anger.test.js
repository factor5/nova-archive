/* Anger and adaptation (README 4.6, 4.7). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, field, creature, vine, until, change} from './helpers.js';

const killed = (_, ev) => ev.some(e => e.type === 'killed');

test('killing a passer-by is needless and raises anger; killing an attacker costs far less', () => {
  const run = attacker => {
    const s = field(1, 'kill', c => { c.anger = 0.5; c.creatures = [creature('predator', 0, attacker, 60)]; }), r = until(s, killed);
    return {needless: r.events.find(e => e.type === 'killed').needless, rise: r.state.anger - 0.5};
  };
  const pale = run(false), red = run(true);
  assert.equal(pale.needless, true);
  assert.equal(red.needless, false);
  assert.ok(pale.rise > red.rise && red.rise >= 0);
});

test('a passer-by the city provoked is still a needless kill until it reaches the wall', () => {
  const s = field(1, 'kill', c => { c.creatures = [creature('predator', 0, false, 60)]; });
  const r = until(s, x => x.creatures[0].attacker);
  assert.ok(r.events.some(e => e.type === 'provoked'));
  assert.equal(until(r.state, killed).events.find(e => e.type === 'killed').needless, true);
  const atWall = change(r.state, c => { Object.assign(c.creatures[0], {hp: 1e3}); });
  const there = until(atWall, x => x.creatures[0].mode === 'attack').state;
  assert.equal(until(change(there, c => { c.creatures[0].hp = 0.1; }), killed).events.find(e => e.type === 'killed').needless, false);
});

test('burning a vine that has not touched the wall is needless, one that touches it is self-defence', () => {
  const needless = (order, put) => until(field(1, order, c => { c.vines = [put]; }), killed).events.find(e => e.type === 'killed').needless;
  assert.equal(needless('burn', vine(0, false, 0.65)), true);
  assert.equal(needless('burn', vine(0, true, 0.65)), true, 'a red one too');
  assert.equal(needless('burn', vine(0, true, 1, {touched: true, innocent: false})), false);
});

test('a wave without needless killing lowers anger; scaring creatures off never raises it', () => {
  const s = field(1, 'siren', c => { c.creatures = [creature('swarm', 0, true, 40), creature('swarm', 1, false, 70)]; }, {late: false});
  const r = until(s, x => x.phase === 'between');
  assert.equal(r.events.filter(e => e.type === 'scared').length, 2);
  assert.equal(r.state.history[0].needless, 0);
  assert.ok(r.state.anger < s.anger);
});

test('lower anger means fewer attackers in the next wave', () => {
  const share = anger => {   // the wave after an empty one, at this anger
    const r = until(field(3, 'guard', c => { c.anger = anger; c.creatures = [creature('swarm', 0, false, 200, {mode: 'leave'})]; }, {late: false}), x => x.phase === 'between').state;
    return r.coming.filter(c => c.attacker).length / r.coming.length;
  };
  assert.ok(share(0.2) < share(0.9));
});

test('each weapon causes its own adaptation, which fades when unused', () => {
  for (const [use, trait] of [['guns', 'armoured'], ['fire', 'fireproof'], ['sirens', 'deaf']]) {
    const end = (from, used) => until(field(1, 'guard', c => { c.adapt[trait] = from; c.used[use] = used; c.creatures = [creature('swarm', 0, false, 200, {mode: 'leave'})]; }, {late: false}),
      x => x.phase === 'between').state;
    const grown = end(0, T.adapt[trait].unused * 3);
    assert.ok(grown.adapt[trait] > 0, trait);
    assert.equal(grown.report.adapted[trait], 'grows');
    for (const t of S.TRAITS) if (t !== trait) assert.equal(grown.adapt[t], 0, `${use} does not cause ${t}`);
    const faded = end(0.5, 0);
    assert.ok(faded.adapt[trait] < 0.5);
    assert.equal(faded.report.adapted[trait], 'fades');
  }
});

test('a trait weakens only the order it answers', () => {
  for (const o of S.ORDERS) for (const [t, kind] of [['armoured', 'predator'], ['deaf', 'swarm'], ['fireproof', 'vines']]) {
    const weak = {armoured: ['kill', 'guard'], fireproof: ['burn'], deaf: ['siren']}[t].includes(o);
    const plain = S.works(o, kind, []), with_ = S.works(o, kind, [t]);
    assert.ok(weak ? with_ < plain : with_ === plain, `${t} against ${o}`);
  }
});

test('used sirens bring deaf creatures into the next wave', () => {
  const s = until(field(1, 'guard', c => { c.adapt.deaf = 0.6; c.used.sirens = T.adapt.deaf.unused * 2; c.creatures = [creature('swarm', 0, false, 200, {mode: 'leave'})]; }, {late: false}), x => x.phase === 'between').state;
  assert.ok(s.coming.some(c => c.traits.includes('deaf')));
});

test('a calm predator turned by its prey at the wall is no needless kill', () => {
  const s = field(1, 'burn', c => { c.creatures = [creature('swarm', 0, true, 5, {mode: 'attack', innocent: false}), creature('predator', 0, false, T.hover)]; });
  const red = until(s, x => x.creatures.some(c => c.kind === 'predator' && c.attacker)).state;
  assert.equal(red.creatures.find(c => c.kind === 'predator').innocent, false);
});

test('a trait that has reached its most still has its line in the report', () => {
  const r = until(field(1, 'guard', c => { c.adapt.armoured = T.adapt.max; c.used.guns = 1e3; c.creatures = [creature('swarm', 0, false, 200, {mode: 'leave'})]; }, {late: false}), x => x.phase === 'between').state;
  assert.equal(r.report.adapted.armoured, 'stays');
});
