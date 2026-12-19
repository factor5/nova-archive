/* Skies (README 4.9): every tour has its own system, made by the looks generator (scenes/look.js) from the run's seed and the
   tour number, never from the rules' streams. How a system looks (sizes, counts, colours) is not tested. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {SEEDS} from './helpers.js';
import {system, TRAVEL_LINES} from '../../scenes/look.js';
import * as W from '../../scenes/text.js';

const TOURS = Array.from({length: 12}, (_, i) => i + 1);

test('the same seed and tour always give the same system', () => {
  for (const seed of SEEDS) for (const tour of TOURS) assert.deepEqual(system(seed, tour), system(seed, tour), `${seed} ${tour}`);
});

test('the system changes from tour to tour and from seed to seed', () => {
  for (const seed of SEEDS) {
    const all = new Set(TOURS.map(t => JSON.stringify(system(seed, t))));
    assert.equal(all.size, TOURS.length, `seed ${seed}: two tours share a system`);
  }
  const firsts = new Set(SEEDS.map(seed => JSON.stringify(system(seed, 1))));
  assert.equal(firsts.size, SEEDS.length, 'two seeds share tour 1');
});

test('a travel line for every line a system can name', () => {
  assert.equal(W.TRAVEL.length, TRAVEL_LINES);
  for (const l of W.TRAVEL) assert.ok(typeof l === 'string' && l.length);
  for (const seed of SEEDS) for (const tour of TOURS) assert.ok(W.TRAVEL[system(seed, tour).line], `${seed} ${tour}`);
});
