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

test('Guard leaves alone what is not attacking the wall', () => {
  const s = field(1, 'guard', c => { c.creatures = [creature('predator', 0, false, 60)]; });
  assert.ok(!until(s, () => false, 3).events.some(e => e.type === 'fired'));
  const hit = field(1, 'guard', c => { c.creatures = [creature('predator', 0, true, 15)]; });
  assert.ok(until(hit, () => false, 5).events.some(e => e.type === 'fired'));
});

test('Guard clears a vine once it has touched the wall', () => {
  const s = field(1, 'guard', c => { c.vines = [vine(0, true, 0.95)]; });
  assert.ok(until(s, (_, ev) => ev.some(e => e.type === 'killed'), T.patience.longest * 0.9).events.some(e => e.type === 'killed' && !e.needless));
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

test('a broken wall lets creatures in and people die; its orders still work', () => {
  const s = field(1, 'burn', c => { Object.assign(c.gates[0], {wall: 0.1}); c.creatures = [creature('predator', 0, true, 15)]; });
  const r = until(s, x => x.people < T.people);
  assert.ok(r.events.some(e => e.type === 'broke'));
  assert.equal(r.state.creatures[0].mode, 'inside');
  const guns = until(change(r.state, c => { c.gates[0].order = 'guard'; }), (_, ev) => ev.some(e => e.type === 'killed'));
  assert.ok(guns.events.some(e => e.type === 'killed'));
});

test('one gate is repaired between waves', () => {
  let s = until(field(1, 'guard', c => { for (const i of [0, 1]) Object.assign(c.gates[i], {wall: 0, broken: true}); }, {late: false}), x => x.phase === 'between').state;
  s = play(s, {type: 'repair', gate: 0}).state;
  assert.equal(s.gates[0].broken, false);
  assert.equal(S.canDo(s, {type: 'repair', gate: 1}), false);
});
