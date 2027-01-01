/* Wildward: the Burrowers (README section 32), with numbers of its own, so that tuning never breaks these. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP} from '../../sim/map.js';
import {startRun} from '../../sim/run.js';

const TUNE = {
  people: 20, moves: 2, more: 1, warns: 5, regrows: 0.5, keep: 1.2,
  grazers: {walk: 20, run: 36, smell: 200, sight: 70, calms: 3, look: 60, eats: 8, patience: 40, pushes: 0.02, takes: 0.5},
  hunter: {walk: 24, run: 46, sight: 120, calms: 2, reach: 9, eats: 3, patience: 50, hits: 0.1, takes: 6},
  light: {reach: 110}, siren: {reach: 130, blasts: 3, panics: 3, backsOff: 4}, barricade: {closes: 1, lasts: 12, back: 2, near: 16},
  trap: {back: 2, cries: 150, near: 20, sniffs: 5}, turret: {aims: 2}, electric: {charges: 10},
  burrower: {walk: 15, run: 30, shakes: 50, before: 12, gnaws: 6, hits: 0.05, backs: 3},
};
const GATE = MAP.nodes.northGate, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const burrower = (at = 0) => ({species: 'burrower', from: 'soil', at});
const start = (wave, tune = {}) => startRun(MAP, [wave, wave], {...TUNE, ...tune});
function until(r, fn) { for (let n = 0; !fn(r); n++) { assert.ok(n < 60 * 600, 'it never happened'); r.step(); } return r; }
const ended = r => r.phase !== 'wave', worm = r => r.world.burrowers.all[0], told = (r, what) => r.world.log.filter(l => l.what === what).length;
const nearby = MAP.nodes.k;   // a junction beside the soft soil, before the gate

test('a Burrower digs at the gate over the soft soil for a while, and leaves; the wave waits for it', () => {
  const r = start([burrower()]);
  r.start();
  until(r, () => worm(r)?.state === 'gnawing');
  assert.ok(dist(worm(r), GATE) < 30);
  until(r, ended);
  const [own] = r.report.creatures;
  assert.ok(Math.abs(own.hurt.northGate - TUNE.burrower.gnaws * TUNE.burrower.hits) < 0.01, JSON.stringify(own));
  assert.deepEqual([own.end, own.took, r.people, Object.keys(own.hurt)], ['out', 0, 20, ['northGate']]);
});

test('a gate that it breaks costs nobody, but a Hunter can walk in then', () => {
  const strong = {burrower: {...TUNE.burrower, hits: 1}};
  const alone = start([burrower()], strong);
  alone.start(); until(alone, ended);
  assert.deepEqual([alone.report.creatures[0].broke, alone.people], [['northGate'], 20]);
  const r = start([burrower(), {species: 'hunter', from: 'east', at: 25}], strong);
  r.start(); until(r, ended);
  assert.ok(r.people < 20);
});

test('the first blast that reaches it drives it back for a while, the second for good', () => {
  const r = start([burrower()]);
  r.place('siren', 'k');
  r.start();
  until(r, () => worm(r) && dist(worm(r), nearby) < 60);
  const {s} = worm(r);
  r.blast('siren');
  until(r, () => worm(r).state === 'digging');
  assert.ok(worm(r).s < s);
  until(r, () => worm(r).s > s);
  r.blast('siren');
  until(r, ended);
  assert.deepEqual([told(r, 'driven'), told(r, 'gives up'), told(r, 'gnaws')], [1, 1, 0]);
  assert.deepEqual(r.report.creatures[0].hurt, {});
});

test('a blast out of its hearing changes nothing', () => {
  const r = start([burrower()]);
  r.place('siren', 'b');
  r.start(); until(r, () => worm(r)); r.blast('siren'); until(r, ended);
  assert.equal(told(r, 'driven'), 0);
});

test('a herd runs from the shaking ground and is calm again when that has passed', () => {
  const r = start([burrower(18), {species: 'grazers', from: 'east', at: 0, count: 5}], {burrower: {...TUNE.burrower, walk: 8}});
  r.place('light1', 'k');
  r.start();
  until(r, () => r.world.creatures[0]?.state === 'fleeing');
  assert.ok(dist(worm(r), r.world.creatures[0]) < TUNE.burrower.shakes * TUNE.keep + 1);
  until(r, () => r.world.creatures[0].mood === 'calm');
  until(r, ended);
  assert.equal(r.report.creatures.find(c => c.species === 'grazers').end, 'out');
});

test('neither the turret nor the electric gate reaches it, and the turret does not aim sooner because of it', () => {
  const r = start([burrower(), {species: 'hunter', from: 'east', at: 9}], {burrower: {...TUNE.burrower, gnaws: 30, hits: 0.001}, hunter: {...TUNE.hunter, hits: 0.001}});
  Object.assign(r.world.gates.northGate, {turret: true});
  r.start();
  until(r, () => worm(r)?.state === 'gnawing');
  until(r, () => r.world.creatures[0]?.state === 'attacking' && !r.world.creatures[0].legs.length);
  const from = r.world.t;
  until(r, () => told(r, 'shot'));
  assert.ok(r.world.t - from >= TUNE.turret.aims - 0.1, 'it aims first');
  assert.equal(r.world.records.find(c => c.species === 'burrower').shot, undefined);
});

test('whatever the player does, every wave with Burrowers ends, and the same actions play out the same', () => {
  const wave = [{species: 'grazers', from: 'north', at: 0, count: 5}, burrower(1), {species: 'hunter', from: 'east', at: 5}, {species: 'grazers', from: 'east', at: 8, count: 4}, burrower(20), {species: 'hunter', from: 'north', at: 22}];
  const play = (light, siren, every) => {
    const r = start(wave);
    r.place('light1', light); r.place('siren', siren); r.place('trap', 'l'); r.place('barricade', 'bridge3');
    r.start();
    for (let i = 1; !ended(r); i++) { assert.ok(i < 60 * 600, 'it never ends'); r.step(); if (i % every === 0) r.blast('siren'); if (i === 500) r.close(); }
    return JSON.stringify([r.people, r.report]);
  };
  for (const at of [['h', 'k', 300], ['l', 'i', 500], ['k', 'l', 700], ['i', 'h', 400]]) assert.equal(play(...at), play(...at));
});

test('a gate that another breaks while it digs there is not its doing, and it digs on', () => {
  const r = start([burrower()]);
  r.start();
  until(r, () => worm(r)?.state === 'gnawing');
  r.world.gates.northGate.strength = 0;
  until(r, ended);
  assert.deepEqual([r.report.creatures[0].broke, told(r, 'broke')], [[], 0]);
});

test('the line of one that is driven back ends where it turns again', () => {
  const r = start([burrower()]);
  r.place('siren', 'k');
  r.start();
  until(r, () => worm(r) && dist(worm(r), nearby) < 60);
  r.blast('siren');
  const end = r.world.burrowers.way(worm(r)).at(-1);
  until(r, () => worm(r).state === 'digging');
  assert.ok(dist(worm(r), end) < 2, JSON.stringify([end, worm(r).x, worm(r).y]));
});
