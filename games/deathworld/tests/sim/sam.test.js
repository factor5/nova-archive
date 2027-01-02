// What Sam sees in a wave (README section 33), with numbers of its own. Run: node --test games/deathworld/tests/sim/*.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP} from '../../sim/map.js';
import {startRun} from '../../sim/run.js';
import {SEEN, seen} from '../../sim/sam.js';
import {SAYS} from '../../scenes/diary.js';

const TUNE = {
  people: 20, moves: 2, more: 1, warns: 5, regrows: 0.5, keep: 1.2,
  grazers: {walk: 20, run: 36, smell: 200, sight: 70, calms: 3, look: 60, eats: 6, patience: 40, pushes: 0.02, takes: 0.5},
  hunter: {walk: 24, run: 46, sight: 120, calms: 2, reach: 9, eats: 3, patience: 50, hits: 0.1, takes: 6},
  guardian: {walk: 22, run: 50, warns: 3, rages: 8, reach: 12, hits: 0.05, takes: 5},
  light: {reach: 120}, siren: {reach: 130, blasts: 3, panics: 4, backsOff: 4}, barricade: {closes: 1, lasts: 12, back: 2, near: 16},
  trap: {back: 2, cries: 150, near: 20, sniffs: 5}, turret: {aims: 1}, electric: {charges: 10},
};
const herd = from => ({species: 'grazers', from, at: 0, count: 5}), hunter = from => ({species: 'hunter', from, at: 0});
/* Plays one wave to its end: what Sam saw in it. place: {tool: junction}; each(run): at every step. */
function sees(wave, {place = {}, each = () => {}, guardian = Infinity, map = {...MAP, meadow: []}} = {}) {
  const r = startRun(map, [wave, wave], TUNE, {guardian});
  for (const [id, node] of Object.entries(place)) assert.ok(r.place(id, node), id);
  r.start();
  for (let n = 0; r.phase === 'wave'; n++) { assert.ok(n < 60 * 600, 'it never ended'); each(r); r.step(); }
  assert.equal(r.phase, 'report');
  return r.report.seen;
}
const once = fn => { let done = false; return r => { if (!done) done = fn(r); }; };

test('nothing of it happened: the animals only passed', () => assert.equal(sees([herd('north')]), 'passed'));
test('a herd that stood at a light', () => assert.equal(sees([herd('north')], {place: {light1: 'a'}}), 'rested'));
test('a light that no herd came to does not count', () => assert.equal(sees([hunter('north')], {place: {light1: 'a'}}), 'passed'));
test('the siren counts also when a herd stood at a light', () => assert.equal(sees([herd('north')], {place: {light1: 'a', siren: 'b'}, each: once(r => r.world.t > 8 && r.blast('siren'))}), 'siren'));
test('a siren that no animal hears does not count', () => assert.equal(sees([herd('north')], {place: {siren: 'j'}, each: once(r => r.world.t > 1 && r.blast('siren'))}), 'passed'));
test('a herd that Hunters ate at the light did not rest', () => {
  const r = sees([{...herd('north'), count: 1}, {...hunter('north'), at: 3}], {place: {light1: 'a'}});
  assert.equal(r, 'passed');
});
test('a turret that hits the Guardian shot no animal: it was enraged', () => {
  let hit = false;
  const each = r => { r.world.gates.northGate.turret = r.world.gates.westGate.turret = true; hit ||= r.world.log.some(l => l.what === 'hit'); };
  assert.equal(sees([{...herd('north'), at: 40}], {place: {light1: MAP.lair.node}, guardian: 0, each}), 'raged');
  assert.ok(hit, 'the turret hit it');
});
test('a Grazer in the trap counts, a Hunter does not', () => {
  assert.equal(sees([herd('north')], {place: {trap: 'a'}}), 'cries');
  assert.equal(sees([hunter('north')], {place: {trap: 'a'}}), 'passed');
});
test('the enraged Guardian counts before a resting herd, and only in the wave in which it raged', () => {
  const r = startRun({...MAP, meadow: []}, [[herd('north')], [herd('north')]], TUNE, {guardian: 0});
  r.place('light1', MAP.lair.node);
  const play = () => { r.start(); for (let n = 0; r.phase === 'wave'; n++) { assert.ok(n < 60 * 600); r.step(); } return r.report.seen; };
  assert.equal(play(), 'raged');
  r.next();
  r.toggle('light1');
  assert.equal(play(), 'passed');
});
test('what weighs most comes first, and Sam has words for each', () => {
  const all = {shot: true, siren: true, cries: true, raged: true, rested: true};
  assert.equal(seen(all), 'shot');
  assert.equal(seen({...all, shot: false}), 'siren');
  assert.equal(seen({}), 'passed');
  assert.deepEqual(Object.keys(SAYS), SEEN);
});
