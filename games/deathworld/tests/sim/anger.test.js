// The red waves and the anger they leave (README section 33), with numbers of its own. Run: node --test games/deathworld/tests/sim/*.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP} from '../../sim/map.js';
import {startRun} from '../../sim/run.js';

const TUNE = {
  people: 200, moves: 2, more: 1, warns: 5, regrows: 0.5, keep: 1.2,
  grazers: {walk: 20, run: 36, smell: 200, sight: 70, calms: 3, look: 60, eats: 6, patience: 40, pushes: 0.001, takes: 0.5},
  hunter: {walk: 24, run: 46, sight: 120, calms: 2, reach: 9, eats: 3, patience: 120, hits: 0.004, takes: 6},
  guardian: {walk: 22, run: 50, warns: 3, rages: 8, reach: 12, hits: 0.05, takes: 5},
  burrower: {walk: 14, run: 28, shakes: 48, before: 44, gnaws: 14, hits: 0.01, backs: 4},
  light: {reach: 120}, siren: {reach: 130, blasts: 3, panics: 4, backsOff: 4}, barricade: {closes: 1, lasts: 12, back: 2, near: 16},
  trap: {back: 2, cries: 150, near: 20, sniffs: 5}, turret: {aims: 1}, electric: {charges: 10}, anger: {lasts: 20, harms: 4, reach: 80},
};
const herd = (from, at = 0) => ({species: 'grazers', from, at, count: 5}), hunter = (from, at = 0) => ({species: 'hunter', from, at}), worm = {species: 'burrower', from: 'soil', at: 0};
const bare = {...MAP, meadow: []};
function begin(wave, {feelings = 0, place = {}, gates = {}, guardian} = {}) {
  const r = startRun(bare, [wave, wave], TUNE, {feelings, guardian});
  for (const [id, node] of Object.entries(place)) assert.ok(r.place(id, node), id);
  r.start();
  Object.assign(r.world.gates.northGate, gates); Object.assign(r.world.gates.westGate, gates);
  return r;
}
function until(r, done, most = 120) { for (let n = 0; n < most * 60; n++) { if (done(r)) return true; if (r.phase !== 'wave') return false; r.step(); } return false; }
const c0 = r => r.world.creatures[0], shows = r => r.world.anger.shows(c0(r));
const attacks = r => c0(r)?.state === 'attacking' && !c0(r).legs.length;
/* What a second at the gate takes from it now. */
function harm(r) { const all = () => Object.values(r.world.gates).reduce((sum, g) => sum + g.strength, 0), before = all(); for (let i = 0; i < 60; i++) r.step(); return before - all(); }
const sounding = {siren: 'l', siren2: 'j'}, sound = r => [r.blast('siren'), r.blast('siren2')];

test('a blast makes what it reaches angry for a while, and nothing else', () => {
  const r = begin([hunter('north'), hunter('north', 15)], {place: sounding});
  assert.ok(until(r, attacks));
  sound(r);
  assert.equal(shows(r), 'angry');
  assert.equal(r.world.anger.shows(r.world.creatures[1]), 'calm');
  const from = r.world.t;
  assert.ok(until(r, () => c0(r).angry <= r.world.t));
  assert.ok(Math.abs(r.world.t - from - TUNE.anger.lasts) < 0.1);
  assert.notEqual(shows(r), 'angry');
});
test('an angry Hunter does more harm at the gate to which it comes back', () => {
  const r = begin([hunter('north')], {place: sounding});
  assert.ok(until(r, attacks));
  const usual = harm(r);
  sound(r);
  assert.ok(until(r, () => !attacks(r)) && until(r, attacks) && shows(r) === 'angry', 'it is back in time');
  assert.ok(Math.abs(harm(r) / usual - TUNE.anger.harms) < 0.05);
});
test('an angry herd pushes against the gate though nothing follows it, and leaves when its anger is over', () => {
  /* The herd rests at a light before the gate, and the siren behind it drives it there. Gives how many seconds it pushes once its fright is over. */
  const pushed = feelings => {
    const r = begin([herd('north')], {feelings, place: {light1: 'e', light2: 'h', siren: 'i'}}), c = () => c0(r);
    const rests = node => until(r, () => c()?.goal?.kind === 'light' && !c().legs.length && Math.hypot(c().x - MAP.nodes[node].x, c().y - MAP.nodes[node].y) < 1);
    assert.ok(rests('e'));
    r.toggle('light1');
    assert.ok(rests('h'));
    assert.ok(r.place('light1', 'l') && r.toggle('light1') && r.toggle('light2'));
    assert.ok(rests('l'), 'at the light before the gate');
    r.blast('siren');
    let n = 0;
    until(r, () => { if (c() && !c().startled && c().record.hurt.northGate && Object.values(r.world.gates).some(g => r.world.t - g.hit < 1 / 60 + 1e-6)) n++; return false; });
    assert.equal(r.report.creatures[0].end, 'out');
    return n / 60;
  };
  assert.ok(pushed(Infinity) < 0.1);
  assert.ok(pushed(0) > 1);
});
test('a turret and an electric gate send red waves too; a light, the barricade and the trap send none', () => {
  for (const gates of [{turret: true}, {electric: true}]) {
    const r = begin([hunter('north'), hunter('north', 1)], {gates});
    assert.ok(until(r, () => r.world.redWaves.length));
    assert.ok(r.world.creatures.some(c => r.world.anger.shows(c) === 'angry'), JSON.stringify(gates));
  }
  const r = begin([herd('north'), hunter('north', 20)], {place: {light1: 'a', trap: 'b', barricade: 'bridge1'}});
  until(r, () => { if (r.world.t > 10) r.close(); return false; });
  assert.ok(r.world.log.some(l => l.what === 'closed') && r.world.log.some(l => l.what === 'trapped'));
  assert.equal(r.world.redWaves.length, 0);
});
test('a Burrower that hears the siren is angry when it comes back to the gate', () => {
  const r = begin([worm], {place: {siren: 'l'}}), w = () => r.world.burrowers.all[0];
  assert.ok(until(r, () => w()?.state === 'gnawing'));
  const usual = harm(r);
  r.blast('siren');
  assert.equal(r.world.anger.shows(w()), 'angry');
  assert.ok(until(r, () => w().state === 'gnawing'));
  assert.ok(Math.abs(harm(r) / usual - TUNE.anger.harms) < 0.05);
});
test('before the first wave with feelings nothing grows angry, and red still means alarmed', () => {
  const r = begin([hunter('north')], {place: sounding, feelings: 1});
  assert.ok(until(r, attacks));
  assert.ok(until(r, () => shows(r) === 'alarmed'));
  sound(r);
  assert.equal(shows(r), 'alarmed');
  assert.equal(r.world.redWaves.length, 0);
});
test('with feelings, a Hunter that attacks is calm, and a herd that runs from a Hunter is afraid', () => {
  const r = begin([hunter('north')]);
  assert.ok(until(r, attacks));
  assert.equal(shows(r), 'calm');
  const s = begin([herd('north'), hunter('north', 4)]);
  assert.ok(until(s, () => c0(s)?.state === 'fleeing'));
  assert.equal(shows(s), 'afraid');
});
test('every wave still ends, and red waves of one wave are gone in the next', () => {
  const r = begin([herd('north'), herd('west', 2), hunter('east', 3), hunter('west', 9), worm], {place: {light1: 'a', siren: 'l', siren2: 'j'}, gates: {electric: true}, guardian: 0});
  assert.equal(until(r, () => { if (Math.round(r.world.t * 60) % 400 === 0) sound(r); return false; }, 400), false);
  assert.equal(r.phase, 'report');
  assert.ok(r.world.redWaves.length);
  r.next(); r.start();
  assert.equal(r.world.redWaves.length, 0);
});
