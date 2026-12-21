/* The frame's tech-gap gauge (README 4.13, frame.js): YOU counts upgrades, FOE years, and once either bar is full both drop by
   the same amount, so the gap still shows. The test passes its own segments and years per segment: the game's are tuning. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {gaugeCounts} from '../../frame.js';

const f = {segments: 8, foeYears: 100};

test('YOU is the upgrades taken and FOE the whole steps of years, while both fit', () => {
  assert.deepEqual(gaugeCounts(0, 0, f), {you: 0, foe: 0});
  assert.deepEqual(gaugeCounts(3, 99, f), {you: 3, foe: 0});
  assert.deepEqual(gaugeCounts(3, 450, f), {you: 3, foe: 4});
  assert.deepEqual(gaugeCounts(8, 800, f), {you: 8, foe: 8});
});

test('once either bar passes its segments, both drop by the same amount and the gap stays', () => {
  assert.deepEqual(gaugeCounts(10, 450, f), {you: 8, foe: 2});
  assert.deepEqual(gaugeCounts(5, 1200, f), {you: 1, foe: 8});
  assert.deepEqual(gaugeCounts(4, 1500, f), {you: 0, foe: 8});   // a gap wider than a bar: YOU is empty, FOE full
});
