/* Hit-stop on a kill (README 4.14, idea 60): the whole game freezes for a moment, none within the gap after the last one, so
   spread fire and the blade do not stutter. The wiring is tested here, not its numbers: they come from ../../tuning.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {C} from '../../tuning.js';
import {hitStop} from '../../scenes/deaths.js';

const K = C.death.hitStop;
/* Feed dt to the controller in small steps; the game time it lets through. */
const run = (h, dt, step = 1 / 240) => { let used = 0; for (let t = 0; t < dt - 1e-9; t += step) used += h.take(Math.min(step, dt - t)); return used; };

test('a kill holds back exactly the hit-stop\'s time, then the game runs on', () => {
  const h = hitStop(K);
  h.kill(10);
  assert.equal(h.stopped(), true);
  const used = run(h, 1);
  assert.ok(Math.abs(used - (1 - K.seconds)) < 1e-9, `let through ${used}`);
  assert.equal(h.stopped(), false);
});

test('a kill within the gap after the last hit-stop starts none', () => {
  const h = hitStop(K);
  h.kill(10); run(h, 1);
  h.kill(10 + K.gap / 2);
  assert.equal(h.stopped(), false);
  assert.ok(Math.abs(run(h, 0.5) - 0.5) < 1e-9);
});

test('a kill once the gap has passed starts another', () => {
  const h = hitStop(K);
  h.kill(10); run(h, 1);
  h.kill(10 + K.gap);
  assert.equal(h.stopped(), true);
});

test('switched off (reduced motion, or the test hook), a kill never stops the game', () => {
  const h = hitStop(K, false);
  h.kill(10);
  assert.equal(h.stopped(), false);
  assert.ok(Math.abs(run(h, 0.5) - 0.5) < 1e-9);
});
