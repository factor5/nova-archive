/* Noise (README 4): moving faster than the silent ring raises it, slow walking and standing still let it die down; a worm hears
   noise above hearAt, and from level 6 it hears you sooner. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, calmRun, ticks, wormsAside, loud, ticksFor} from './helpers.js';

const right = amount => ({x: 1, y: 0, amount});

test('walking inside the silent ring makes no noise; running makes it rise to its loudest', () => {
  const s = wormsAside(calmRun());
  assert.equal(ticks(s, ticksFor(3), right(T.quietBelow * 0.9)).state.noise, 0);
  let last = 0, r = s;
  for (let i = 0; i < 10; i++) {
    r = ticks(r, 2, right(1)).state;
    assert.ok(r.noise > last && r.noise <= 1);
    last = r.noise;
  }
  assert.equal(ticks(r, ticksFor(2), right(1)).state.noise, 1);
});

test('more speed above the ring is more noise', () => {
  const s = wormsAside(calmRun()), n = ticksFor(3);
  const a = ticks(s, n, right((T.quietBelow + 1) / 2)).state.noise, b = ticks(s, n, right(1)).state.noise;
  assert.ok(a > 0 && b > a);
});

test('standing still lets the noise die down to silence', () => {
  let s = loud(wormsAside(calmRun())), last = s.noise;
  for (let i = 0; i < 5; i++) { s = ticks(s, 5).state; assert.ok(s.noise < last); last = s.noise; }
  assert.equal(ticks(s, ticksFor(1 / T.noiseDown)).state.noise, 0);
});

test('from level 6 the worm hears you sooner', () => {
  for (const level of [1, 5]) assert.equal(S.hearAt(calmRun(1, {level})), T.hearAt);
  for (const level of [6, 10]) assert.equal(S.hearAt(calmRun(1, {level})), T.hearAt * T.hearSharper);
  const easy = calmRun(1, {difficulty: 'easy', level: 6});
  assert.equal(S.hearAt(easy), S.D.easy.hearAt * T.hearSharper, 'the difficulty sets what is sharpened');
});
