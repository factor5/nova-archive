/* Orders, lights, power and gates (README 4.2 to 4.4, 4.8). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, field, creature, vine, until, change, play} from './helpers.js';

const started = () => play(S.newRun(1), {type: 'start'}).state;

test('an order changed during a wave takes effect after the delay, between waves at once', () => {
  assert.equal(play(S.newRun(1), {type: 'order', gate: 1, order: 'siren'}).state.gates[1].order, 'siren');
  const s = play(started(), {type: 'order', gate: 1, order: 'siren'}).state;
  assert.equal(s.gates[1].order, 'kill');
  const r = until(s, x => x.gates[1].order === 'siren', T.orderDelay * 2);
  assert.equal(r.state.gates[1].order, 'siren');
  assert.ok(r.events.some(e => e.type === 'orderReady' && e.gate === 1));
  assert.ok(r.state.waveT >= T.orderDelay - 2 * S.TICK);
});

test('giving the present order again takes back a pending change', () => {
  const s = play(started(), {type: 'order', gate: 0, order: 'burn'}, {type: 'order', gate: 0, order: 'kill'}).state;
  assert.equal(until(s, () => false, T.orderDelay * 2).state.gates[0].order, 'kill');
});

test('the last light cannot be switched off', () => {
  const s = play(S.newRun(1), ...[0, 1, 2].map(gate => ({type: 'light', gate, on: false}))).state;
  assert.equal(S.canDo(s, {type: 'light', gate: 3, on: false}), false);
  assert.throws(() => S.step(s, {type: 'light', gate: 3, on: false}));
});

test('without power sirens and fire stop and one light stays, which can be moved', () => {
  const s = field(1, 'siren', c => { c.power = 0.01; });
  const out = until(s, x => x.power === 0).state;
  assert.equal(out.gates.filter(g => g.lit).length, 1);
  const moved = play(out, {type: 'light', gate: 2, on: true}).state;
  assert.deepEqual(moved.gates.map(g => g.lit), [false, false, true, false]);
  assert.ok(moved.gates[0].cut, 'the gate the light left gets it back with the power');
  const siren = until(change(moved, c => { c.creatures = [creature('swarm', 0, true, 30)]; }), () => false, 1);
  assert.ok(!siren.events.some(e => e.type === 'siren'));
  const fire = until(change(moved, c => { c.gates[0].order = 'burn'; c.vines = [vine(0, true, 0.9)]; }), () => false, 1);
  assert.ok(!fire.events.some(e => e.type === 'burnt'));
  const guns = until(change(moved, c => { c.gates[0].order = 'kill'; c.creatures = [creature('swarm', 0, true, 30)]; }), () => false, 1);
  assert.ok(guns.events.some(e => e.type === 'fired'), 'guns need no power');
});

test('lights a power cut switched off come back with the power after the wave', () => {
  const s = field(1, 'guard', c => { c.power = 0.01; c.gates[2].lit = false; c.creatures = [creature('swarm', 0, false, 60)]; }, {late: false});
  const r = until(s, x => x.phase === 'between');
  assert.ok(r.events.some(e => e.type === 'powerOut'));
  assert.deepEqual(r.state.gates.map(g => g.lit), [true, true, false, true]);
});

test('sirens and fire use power only while they have something to work on', () => {
  const used = (order, put) => { const s = field(1, order, put); return T.power.full - until(s, () => false, 1).state.power; };
  const idle = used('siren', () => {});
  assert.ok(used('siren', c => { c.creatures = [creature('predator', 0, true, 30)]; }) > idle);
  assert.ok(Math.abs(used('burn', () => {}) - idle) < 1e-9);
});

test('Guard never shoots; the wall holds better and what attacks it gives up sooner', () => {
  const at = order => field(1, order, c => { c.power = 0; c.creatures = [creature('predator', 0, true, T.predator.r, {mode: 'attack', innocent: false})]; });
  const left = s => until(s, x => !x.creatures.some(c => c.mode === 'attack'));
  const guard = left(at('guard')), none = left(at('burn'));   // burn without power: a gate that does nothing
  assert.ok(!guard.events.some(e => e.type === 'fired'));
  assert.ok(guard.state.gates[0].wall > none.state.gates[0].wall);
  assert.ok(until(at('guard'), x => x.creatures[0].mode === 'leave').state.waveT < T.patience.attacker);
});

test('a gate works its guns and fire only on what comes to that gate', () => {
  const beside = c => { c.creatures = [creature('swarm', 1, false, 5, {mode: 'come'})]; c.vines = [vine(1, true, 0.9)]; for (const i of [1, 2, 3]) c.gates[i].order = 'guard'; };
  for (const [order, type] of [['kill', 'fired'], ['burn', 'burnt']]) {
    assert.ok(!until(field(1, order, beside), () => false, 3).events.some(e => e.type === type), order);
    assert.ok(until(field(1, order, c => { c.vines = [vine(0, true, 0.9)]; }), () => false, 3).events.some(e => e.type === type), order);
  }
});

test('guns kill a vine in the end, though it regrows out of their range', () => {
  const r = until(field(1, 'kill', c => { c.vines = [vine(0, true, 0.9)]; }), (_, ev) => ev.some(e => e.type === 'killed'), T.patience.longest * 0.9);
  assert.equal(r.events.find(e => e.type === 'killed').needless, true);
});

test('the effect table decides what each order works on', () => {
  const was = structuredClone(T.effect);
  try {
    T.effect.burn.swarm = 1; T.effect.siren.vines = 1;
    assert.ok(until(field(1, 'burn', c => { c.creatures = [creature('swarm', 0, true, 40)]; }), (_, ev) => ev.some(e => e.type === 'killed'), 20).events.some(e => e.type === 'killed'));
    assert.ok(until(field(1, 'siren', c => { c.vines = [vine(0, true, 0.9)]; }), (_, ev) => ev.some(e => e.type === 'scared'), 20).events.some(e => e.type === 'scared'));
  } finally { Object.assign(T.effect.burn, was.burn); Object.assign(T.effect.siren, was.siren); }
});

test('swarms go to the light, and predators follow the swarms', () => {
  const s = field(1, 'burn', c => {
    c.gates.forEach((g, i) => { g.lit = i === 1; });
    c.creatures = [creature('swarm', 0, true, 100), creature('swarm', 0, true, 110), creature('predator', 0, true, 130)];
  });
  const r = until(s, x => x.creatures.every(c => c.mode === 'attack')).state;
  assert.deepEqual(r.creatures.map(c => c.gate), [1, 1, 1]);
});

test('after a wave every wall is partly mended, broken ones too, and one more is repaired fully', () => {
  let s = until(field(1, 'guard', c => { for (const i of [0, 1]) Object.assign(c.gates[i], {wall: 0, broken: true}); }, {late: false}), x => x.phase === 'between').state;
  for (const i of [0, 1]) { assert.equal(s.gates[i].broken, false); assert.ok(s.gates[i].wall > 0 && s.gates[i].wall < T.wall); }
  s = play(s, {type: 'repair', gate: 0}).state;
  assert.equal(s.gates[0].wall, T.wall);
  assert.equal(S.canDo(s, {type: 'repair', gate: 1}), false);
});
