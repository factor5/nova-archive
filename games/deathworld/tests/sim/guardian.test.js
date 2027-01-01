/* Wildward: the Guardian (README section 31), with numbers of its own, so that tuning never breaks these. */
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
  guardian: {walk: 20, run: 50, warns: 4, rages: 15, reach: 12, hits: 0.1, takes: 4},
};
const HOME = MAP.nodes[MAP.lair.node], dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const herd = (from, at = 0, count = 5) => ({species: 'grazers', from, at, count}), hunter = (from, at = 0) => ({species: 'hunter', from, at});
/* Without the path from b to d a Hunter from the north passes the Guardian's place. */
const ONE_WAY = {...MAP, meadow: [], paths: MAP.paths.filter(p => !(p.from === 'b' && p.to === 'd'))};
const start = (waves, {map = MAP, tune = {}, guardian = 0} = {}) => startRun(map, waves, {...TUNE, ...tune}, {guardian});
function until(r, fn, each = () => {}) { for (let n = 0; !fn(r); n++) { assert.ok(n < 60 * 600, 'it never happened'); r.step(); each(r); } return r; }
const ended = r => r.phase !== 'wave', g = r => r.world.guardian, harmless = {hunter: {...TUNE.hunter, hits: 0}};

test('the Guardian lives on the map from its first wave on, and a wave does not wait for it', () => {
  const r = start([[herd('north')], [herd('north')]], {guardian: 1});
  assert.equal(g(r), null);
  r.start(); until(r, ended); r.next();
  assert.deepEqual([g(r).x, g(r).y], [HOME.x, HOME.y]);
  r.start(); until(r, ended);
  assert.equal(g(r).state, 'home');
  assert.deepEqual(r.report.creatures.map(c => c.species), ['grazers'], 'it did nothing');
});

test('it beats one Hunter and is hurt, the next one drives it aside, and one quiet wave heals it', () => {
  const r = start([[hunter('north'), hunter('north', 12)], [hunter('north')], [herd('west')], [herd('west')]], {map: ONE_WAY, tune: harmless});
  r.start();
  until(r, () => g(r).hurt);
  const [first] = r.world.creatures;
  assert.deepEqual([first.beaten, first.state, first.goal.kind], [true, 'leaving', 'exit']);
  until(r, () => g(r).state === 'aside');
  until(r, ended);
  const [a, b, own] = r.report.creatures;
  assert.deepEqual([a.beaten, a.end, Object.keys(a.hurt).length], [1, 'out', 0]);
  assert.deepEqual([b.drove, b.beaten, Object.keys(b.hurt).length], [1, undefined, 1]);
  assert.deepEqual([own.species, own.beat], ['guardian', 1]);
  assert.ok(dist(g(r), MAP.lair.aside) < 2);
  r.next();
  assert.deepEqual([g(r).hurt, g(r).state], [true, 'home']);
  r.start(); until(r, ended);
  assert.equal(r.report.creatures[0].drove, 1, 'still hurt');
  r.next();
  assert.equal(g(r).hurt, true, 'that was no quiet wave');
  r.start(); until(r, ended); r.next();
  assert.equal(g(r).hurt, false);
});

test('a herd runs from its place, loses nobody and then goes round it', () => {
  const r = start([[herd('north')]], {map: {...MAP, meadow: [{x: 160, y: 240, rx: 30, ry: 20}]}});
  r.start();
  let ran = false, inside = 0;
  until(r, ended, r => { const [c] = r.world.creatures; if (!c) return; ran ||= c.state === 'fleeing'; if (dist(c, HOME) < 12) inside++; });
  assert.deepEqual([ran, inside, r.report.creatures[0].end, r.report.creatures[0].caught, r.people], [true, 0, 'out', 0, 20]);
});

test('light on its place makes it growl first, and only a light that stays on enrages it', () => {
  const lit = seconds => {
    const r = start([[herd('west'), herd('east', 20)]]);
    r.place('light1', 'h');
    r.start();
    const t0 = r.world.t, told = new Set();
    until(r, ended, r => { if (r.world.t - t0 > seconds && r.tools[0].on) r.toggle('light1'); });
    for (const l of r.world.log) told.add(l.what);
    return ['growl', 'enraged'].map(what => told.has(what));
  };
  assert.deepEqual([lit(2), lit(8)], [[true, false], [true, true]]);
});

test('the siren enrages it: it goes for the nearest animal or gate, for a while, and then goes home', () => {
  const r = start([[herd('east', 0, 3), herd('east', 40, 3)]], {map: {...MAP, meadow: []}});
  r.place('siren', 'h');
  r.start();
  until(r, () => r.world.t > 32);   // nobody is near, so the gates are the nearest
  r.blast('siren');
  assert.deepEqual([g(r).state !== 'home' || g(r).anger > 0, g(r).mood], [true, 'enraged']);
  let far = 0;
  const began = r.world.t;
  until(r, () => !g(r).anger, r => { far = Math.max(far, dist(g(r), HOME)); });
  assert.ok(far > MAP.lair.r, String(far));
  assert.ok(Math.abs(r.world.t - began - TUNE.guardian.rages) < 0.1);
  until(r, () => g(r).state === 'home');
});

test('enraged it breaks a gate, which costs people, and the wave ends after that', () => {
  const r = start([[herd('west', 0, 3)]], {map: {...MAP, meadow: []}, tune: {guardian: {...TUNE.guardian, rages: 60, hits: 1}, grazers: {...TUNE.grazers, sight: 0}}});
  r.place('siren', 'h');
  r.start(); r.step(); r.blast('siren');
  until(r, ended);
  const own = r.report.creatures.find(c => c.species === 'guardian');
  assert.ok(own.took >= TUNE.guardian.takes && own.broke.length, JSON.stringify(own));
  assert.equal(r.people, 20 - own.took - r.report.creatures[0].took);
  assert.equal(g(r).anger, 0);
});

test('the trap holds it until the wave is over', () => {
  const r = start([[hunter('north'), hunter('north', 14)], [herd('north')]], {map: ONE_WAY, tune: harmless}), trap = r.tools.find(t => t.kind === 'trap');
  r.place('trap', MAP.lair.node);
  r.start();
  until(r, () => r.world.trap.held);
  r.step();
  assert.deepEqual([trap.held, g(r).state], ['guardian', 'held']);
  until(r, ended);
  assert.equal(r.report.creatures[1].beaten, undefined);
  r.next();
  assert.equal(g(r).state, 'home');
});

test('on its way aside it walks past the trap', () => {
  const r = start([[hunter('north'), hunter('north', 12)]], {map: ONE_WAY, tune: harmless});
  r.start();
  until(r, () => g(r).state === 'aside');
  assert.ok(r.place('trap', MAP.lair.node));
  until(r, () => g(r).lies);
  assert.notEqual(r.world.trap.held, 'guardian');
});

test('a herd that stands in the middle of its place still gets away from there', () => {
  const r = start([[herd('west')]]);
  r.place('light1', MAP.lair.node);
  r.start();
  until(r, ended);
  assert.equal(r.report.creatures[0].end, 'out');
});

test('whatever the player does, every wave with it ends, and the same actions play out the same', () => {
  const wave = [herd('north'), herd('west', 3), hunter('east', 4), hunter('west', 9), hunter('north', 16), herd('east', 30), hunter('north', 33)];
  const play = (light, siren, trap) => {
    const r = start([wave]);
    r.place('light1', light); r.place('siren', siren); r.place('trap', trap); r.place('barricade', 'bridge2');
    r.start();
    let i = 0;
    until(r, ended, r => { if (++i % 900 === 0) r.blast('siren'); if (i === 600) r.close(); });
    return JSON.stringify([r.people, r.report, i]);
  };
  for (const at of [['h', 'e', 'a'], ['e', 'h', 'b'], ['f', 'b', 'e'], ['b', 'd', 'h'], ['i', 'f', 'l']]) assert.equal(play(...at), play(...at));
});
