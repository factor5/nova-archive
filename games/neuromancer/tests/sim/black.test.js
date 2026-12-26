/* Black ICE: arming, then deadly (README 4.4, 4.5). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, SEEDS, TICK, play, until, gridWith, besideBlack, types} from './helpers.js';

const armed = s => until(s, x => x.arming === 0);

test('a grid with black ICE starts with it arming, and it says once when it is armed', () => {
  const s = gridWith('black');
  assert.ok(s.grid.cells.some(c => c.black));
  assert.ok(s.arming > 0);
  const {state, events} = armed(s);
  assert.deepEqual(types(events), ['armed']);
  assert.ok(!types(play(state, TICK, TICK).events).includes('armed'));
});

test('a grid without black ICE never arms', () => {
  const s = S.newRun(SEEDS[0]);
  assert.equal(s.arming, 0);
  assert.ok(!types(play(s, TICK, TICK).events).includes('armed'));
});

test('a live line turned into armed black ICE ends the run at once', () => {
  for (const seed of SEEDS.slice(0, 5)) {
    // the grid is changed once the black ICE is armed, so that only the turn below touches it
    const {state: s, entry} = besideBlack(armed(gridWith('black', seed)).state);
    const {state, events} = play(s, {type: 'turn', cell: entry});
    assert.deepEqual(state.end, {by: 'black'});
    assert.deepEqual(events, [{type: 'turned', cell: entry}, {type: 'ended', by: 'black', cores: s.cores}]);
  }
});

test('while it arms, touching black ICE is harmless; if the line still touches when it is armed, the run ends', () => {
  const {state: s, entry} = besideBlack(gridWith('black'));
  const touching = play(s, {type: 'turn', cell: entry}).state;
  assert.equal(touching.end, null);
  const {state, events} = until(touching, x => x.end);
  assert.equal(state.tick - s.tick, s.arming);
  assert.deepEqual(state.end, {by: 'black'});
  assert.deepEqual(types(events), ['armed', 'ended']);
});

test('a line turned away before the black ICE is armed is safe', () => {
  const {state: s, entry} = besideBlack(gridWith('black'));
  const away = play(s, {type: 'turn', cell: entry}, {type: 'turn', cell: entry}, {type: 'turn', cell: entry}).state;
  assert.equal(armed(away).state.end, null);
});
