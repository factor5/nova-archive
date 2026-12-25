/* The fight in the city behind a broken wall (README 4.10). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, field, creature, vine, until, change} from './helpers.js';

const gap = c => Object.assign(c.gates[0], {wall: 0, broken: true, order: 'guard'});
const within = (kind, o) => field(1, 'guard', c => { gap(c); c.creatures = [creature(kind, 0, true, -10, {mode: 'inside', innocent: false, ...o})]; });

test('people come out to fight what gets in, kill it in self-defence and go in again', () => {
  const s = field(1, 'guard', c => { Object.assign(c.gates[0], {wall: 0.1}); c.creatures = [creature('swarm', 0, true, 12)]; });
  const out = until(s, x => x.defenders.length > 0);
  assert.ok(out.events.some(e => e.type === 'broke'));
  assert.equal(out.state.creatures[0].mode, 'inside');
  const r = until(out.state, x => !x.creatures.length && !x.defenders.length);
  assert.equal(r.events.find(e => e.type === 'killed').needless, false);
  assert.equal(r.state.defenders.length, 0);
});

test('each defender who dies is one of the people, and the next comes out until nobody is left', () => {
  const s = change(within('predator', {hp: 1e6}), c => { c.people = T.defender.most + 3; });
  const r = until(s, () => false);
  assert.equal(r.events.filter(e => e.type === 'lost').length, T.defender.most + 3);
  assert.deepEqual(r.state.end, {won: false, people: 0});
});

test('nothing leaves the city by itself; a siren drives it out', () => {
  const calm = change(within('predator', {hp: 1e6}), c => { c.people = 1e6; });
  assert.equal(until(calm, () => false, T.patience.longest * 1.5).state.creatures[0].mode, 'inside');
  const siren = until(change(calm, c => { c.gates[0].order = 'siren'; }), x => x.creatures[0].mode === 'leave').state;
  assert.equal(siren.creatures[0].mode, 'leave');
});

test('people cut a vine back out of the city', () => {
  const s = field(1, 'guard', c => { gap(c); c.people = 1e6; c.vines = [vine(0, true, 1, {touched: true, innocent: false})]; });
  const r = until(s, (_, ev) => ev.some(e => e.type === 'cutBack'));
  assert.ok(r.events.some(e => e.type === 'cutBack'));
});

test('a calm vine at a broken gate still loses interest', () => {
  const s = field(1, 'guard', c => { gap(c); c.vines = [vine(0, false, T.vines.calmReach)]; });
  assert.ok(until(s, x => x.vines[0].wither, T.patience.passer * 2).state.vines[0].wither);
});

test('people never leave the city', () => {
  let s = field(1, 'kill', c => { gap(c); c.gates[0].order = 'kill'; c.people = 1e6; c.vines = [vine(0, true, 1, {touched: true, innocent: false})]; c.creatures = [creature('predator', 0, true, 30)]; });
  for (let i = 0; i < 30 / S.TICK; i++) { s = S.step(s, {type: 'tick'}).state; for (const d of s.defenders) assert.ok(Math.max(Math.abs(d.x), Math.abs(d.y)) <= S.WALL); }
});
