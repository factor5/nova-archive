/* Skies (README 4.9): every tour has its own system, made by the looks generator (scenes/look.js) from the run's seed and the
   tour number, never from the rules' streams. How a system looks (sizes, counts, colours, how often the distant war flashes)
   is not tested. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {SEEDS, T} from './helpers.js';
import {system, stage, war, TRAVEL_LINES} from '../../scenes/look.js';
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

test('the sky ages at the enemy traits\' years: calm, then wreckage with the shielded, then scorched with the splitter', () => {
  const {shielded, splitter} = T.unlock;
  assert.equal(stage(0), 0);
  assert.equal(stage(shielded - 1), 0);
  assert.equal(stage(shielded), 1);
  assert.equal(stage(splitter - 1), 1);
  assert.equal(stage(splitter), 2);
  assert.equal(stage(splitter * 10), 2);
});

test('the distant war is the same for the same seed, tour and moment', () => {
  for (const seed of SEEDS) for (const tour of TOURS) for (const slot of [0, 1, 17, 90])
    assert.deepEqual(war(seed, tour, slot), war(seed, tour, slot), `${seed} ${tour} ${slot}`);
  const slots = new Set(Array.from({length: 40}, (_, i) => JSON.stringify(war(SEEDS[0], 1, i))));
  assert.equal(slots.size, 40, 'two moments share a distant fight');
});
