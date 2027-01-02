// The giant, the turn, and the way back from the dark ending (README section 34), with numbers of its own. Run: node --test games/deathworld/tests/sim/*.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP} from '../../sim/map.js';
import {startRun} from '../../sim/run.js';

const TUNE = {
  people: 30, moves: 2, more: 1, warns: 5, regrows: 0.5, keep: 1.2, flee: 4,
  grazers: {walk: 20, run: 36, smell: 200, sight: 70, calms: 3, look: 60, eats: 6, patience: 40, pushes: 0.001, takes: 0.5},
  hunter: {walk: 24, run: 46, sight: 120, calms: 2, reach: 9, eats: 3, patience: 120, hits: 0.02, takes: 6},
  guardian: {walk: 22, run: 50, warns: 3, rages: 8, reach: 12, hits: 0.05, takes: 5},
  burrower: {walk: 14, run: 28, shakes: 48, before: 44, gnaws: 14, hits: 0.01, backs: 4},
  light: {reach: 120}, siren: {reach: 130, blasts: 3, panics: 4, backsOff: 4}, barricade: {closes: 1, lasts: 12, back: 2, near: 16},
  trap: {back: 2, cries: 150, near: 20, sniffs: 5}, turret: {aims: 1}, electric: {charges: 10}, anger: {lasts: 10, harms: 3, reach: 80},
  giant: {walk: 24, run: 40, goes: 50, before: 80, wide: 40, fears: 90, frightens: 1, pushes: 1, every: 0.5, bows: 2}, calm: {late: 0, speed: 150, waits: 1},
};
const herd = (from, at = 0) => ({species: 'grazers', from, at, count: 5}), hunter = (from, at = 0) => ({species: 'hunter', from, at}), worm = (at = 0) => ({species: 'burrower', from: 'soil', at}), giant = (at = 0) => ({species: 'giant', from: 'north', at});
function begin(wave, {place = {}, gates = {}, guardian, tune = {}} = {}) {
  const r = startRun({...MAP, meadow: []}, [wave, [herd('west')]], {...TUNE, ...tune}, {feelings: 0, guardian});
  for (const [id, node] of Object.entries(place)) assert.ok(r.place(id, node), id);
  r.start();
  for (const g of Object.values(r.world.gates)) Object.assign(g, gates);
  return r;
}
function until(r, done, most = 200) { for (let n = 0; n < most * 60; n++) { if (done(r)) return true; if (r.phase !== 'wave') return false; r.step(); } return false; }
const big = r => r.world.giant, logged = (r, what) => r.world.log.some(l => l.what === what), stands = r => until(r, () => big(r)?.state === 'standing');

test('nothing stops the giant: neither light, siren, barricade, trap, turret nor an electric gate', () => {
  const r = begin([giant()], {place: {light1: 'a', siren: 'f', trap: 'h', barricade: 'bridge2'}, gates: {turret: true, electric: true}});
  assert.ok(until(r, () => big(r)?.y > 130));
  assert.ok(r.close());
  assert.ok(stands(r));
  assert.deepEqual(r.world.log.filter(l => l.what === 'crushed').map(l => l.tool), ['barricade', 'trap']);
  assert.equal(r.world.gates.northGate.strength, 0);
  assert.equal(r.world.kills, 0);
  assert.equal(r.tools.find(t => t.id === 'trap').at, null);
});
test('a siren makes it angry, and then it walks faster', () => {
  const pace = blast => {
    const r = begin([giant()], {place: {siren: 'f'}});
    assert.ok(until(r, () => big(r)?.x > 150 && big(r).y > 170));
    if (blast) assert.ok(r.blast('siren'));
    const from = big(r).far;
    for (let i = 0; i < 60; i++) r.step();
    return big(r).far - from;
  };
  assert.ok(pace(true) > pace(false) * 1.2);
});
test('herds, Hunters and the Guardian run from it, and the Guardian is well again in the next wave', () => {
  const r = begin([herd('north'), giant(4), hunter('north', 9)], {place: {light1: 'b'}, guardian: 0}), ran = new Set();
  until(r, () => { for (const c of r.world.creatures) if (big(r)?.scares(c) && c.state === 'fleeing') ran.add(c.species); return big(r)?.state === 'standing'; });
  assert.deepEqual([...ran].sort(), ['grazers', 'hunter']);
  assert.equal(r.world.guardian.state, 'fleeing');
  assert.ok(r.lay());
  until(r, () => false);
  r.next();
  assert.deepEqual([r.world.guardian.state, r.world.guardian.hurt], ['home', false]);
});
test('a Guardian that the trap holds is free once the giant has walked over the trap', () => {
  const r = begin([giant(25), herd('west', 60)], {place: {light1: 'e', trap: 'h'}, guardian: 0});
  assert.ok(until(r, () => r.world.guardian.state === 'held'));
  assert.equal(big(r), null);
  assert.ok(until(r, () => logged(r, 'crushed')));
  assert.equal(r.world.guardian.state, 'fleeing');
});
test('the turn is offered once any gate breaks, only in a wave with the giant, and not before', () => {
  const r = begin([hunter('north'), giant(150)]);
  assert.equal(r.lay(), false);
  assert.ok(until(r, () => Object.values(r.world.gates).some(g => !g.strength)));
  assert.notEqual(r.turn, null);
  assert.equal(big(r), null);
  const s = begin([hunter('north'), herd('west', 100)]);
  assert.ok(until(s, () => Object.values(s.world.gates).some(g => !g.strength)));
  assert.equal(s.turn, null);
  assert.equal(s.lay(), false);
});
test('once the weapons are down nobody is lost, no tool works, and every animal leaves, the giant last', () => {
  const r = begin([giant(), herd('east', 8), hunter('west', 10), hunter('east', 16), worm(8), herd('north', 90)], {place: {light1: 'c', siren: 'l', siren2: 'g'}, gates: {turret: true, electric: true}, guardian: 0});
  assert.ok(stands(r));
  const {people} = r, kills = r.world.kills;
  assert.ok(r.lay());
  assert.equal(r.lay(), false);
  assert.deepEqual([r.blast('siren'), r.toggle('light1'), r.place('light2', 'b'), r.close(), r.moves], [false, false, false, false, 0]);
  assert.equal(until(r, () => false), false);
  assert.equal(r.phase, 'report');
  assert.deepEqual([r.people, r.world.kills, r.report.seen], [people, kills, 'turn']);
  assert.ok(logged(r, 'bows'));
  assert.equal(r.report.creatures.length, 5 + (r.report.creatures.some(c => c.species === 'guardian') ? 1 : 0), 'the herd that never came is not in the report');
  for (const c of r.report.creatures) if (c.species !== 'guardian') assert.ok(c.end, c.species);
});
test('the calm wave reaches the animals near the town first, and those it has reached are calm', () => {
  const r = begin([giant(), hunter('north', 8), hunter('west', 9)], {place: {siren: 'f'}});
  assert.ok(stands(r));
  r.world.creatures.forEach(c => { c.angry = Infinity; });
  const far = c => Math.hypot(c.x - MAP.town.x, c.y - MAP.town.y), order = r.world.creatures.toSorted((a, b) => far(a) - far(b)).map(c => c.id), got = [];
  r.lay();
  until(r, () => { for (const c of r.world.creatures) if (c.quiet && !got.includes(c.id)) { got.push(c.id); assert.equal(r.world.anger.shows(c), 'calm'); } return false; });
  assert.deepEqual(got, order);
});
test('put down before the giant has come, it comes at once, bows without breaking anything and goes', () => {
  const r = begin([hunter('west'), giant(300)], {place: {trap: 'h', light1: 'a'}});
  assert.ok(until(r, () => r.turn !== null));
  const before = JSON.stringify(Object.values(r.world.gates).map(g => g.strength));
  r.lay();
  assert.ok(until(r, () => big(r)?.state === 'bowing', 60));
  assert.equal(JSON.stringify(Object.values(r.world.gates).map(g => g.strength)), before);
  until(r, () => false);
  assert.equal(r.phase, 'report');
  assert.ok(!logged(r, 'crushed'));
});
test('an angry giant is calm at the turn, and the button cannot be pressed at once', () => {
  const r = begin([giant()], {place: {siren: 'l'}, tune: {calm: {...TUNE.calm, late: 1}}});
  assert.ok(stands(r));
  r.blast('siren');
  assert.equal(r.world.anger.shows(big(r)), 'angry');
  assert.equal(r.lay(), r.world.t - r.turn >= 1);
  assert.ok(until(r, () => r.lay() || r.down !== null));
  r.step();
  assert.equal(r.world.anger.shows(big(r)), 'calm');
});
test('who waits too long is left with a few people, and goes back to the very same moment', () => {
  const r = begin([herd('north'), hunter('west', 1), hunter('east', 4), worm(2), giant(10)], {place: {light1: 'c', light2: 'd', siren: 'l', siren2: 'j', trap: 'b', barricade: 'bridge3'}, guardian: 0});
  const now = () => JSON.stringify([r.world.t, r.people, r.moves, r.group, r.world.creatures.map(c => [c.id, c.x, c.y, c.state, c.patience, c.angry, c.count]), r.world.burrowers.all.map(c => [c.s, c.state]), big(r)?.far, r.world.gates, [r.world.guardian.x, r.world.guardian.state, r.world.guardian.hurt], r.tools.map(t => [t.at, t.on, t.used, t.held, t.blasts]), r.world.log.length, r.world.records.length]);
  let n = 0;
  assert.ok(until(r, () => { n++; if (n === 200) r.toggle('light1'); if (n === 420) r.close(); if (n === 500) r.place('light2', 'g'); if (n === 620 || n === 900) r.blast('siren'); return r.turn !== null; }));
  const then = now();
  for (let twice = 0; twice < 2; twice++) {
    assert.equal(until(r, () => false), false);
    assert.equal(r.phase, 'fled');
    assert.ok(r.people <= TUNE.flee);
    assert.equal(r.lay(), false);
    assert.ok(r.back());
    assert.equal(now(), then);
  }
  assert.ok(r.lay());
  until(r, () => false);
  assert.equal(r.phase, 'report');
});
test('a town of very few still has somebody there to put the weapons down', () => {
  const r = begin([hunter('north'), giant(200)], {tune: {people: 3}});
  assert.ok(until(r, () => r.turn !== null));
  assert.deepEqual([r.phase, r.people], ['wave', 1]);
  assert.ok(r.lay());
  until(r, () => false);
  assert.deepEqual([r.phase, r.people], ['report', 1]);
});
