/* The shaped input (README 10.5), logic only: the joystick's dead zone and curve, the base following the thumb, and the keys. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {shapeJoystick, shapeKeys, follow, directionOf} from '../../input.js';
import {C} from '../../tuning.js';

const close = (a, b) => Math.abs(a - b) < 1e-9;

test('nothing within the dead zone; full speed at the joystick radius and beyond', () => {
  assert.deepEqual(shapeJoystick(C.joyDead / 2, 0, C), {x: 0, y: 0, amount: 0});
  const full = shapeJoystick(0, -C.joyR, C);
  assert.ok(close(full.amount, 1) && close(full.y, -1) && close(full.x, 0));
  assert.ok(close(shapeJoystick(C.joyR * 3, 0, C).amount, 1));
});

test('the amount grows with the drag, and the direction is a unit vector', () => {
  let last = 0;
  for (let d = C.joyDead; d <= C.joyR; d += 4) {
    const m = shapeJoystick(d * 0.6, d * 0.8, C);
    assert.ok(m.amount >= last && m.amount <= 1);
    assert.ok(close(Math.hypot(m.x, m.y), 1));
    last = m.amount;
  }
});

test('the base follows the thumb past the radius, and stays put within it', () => {
  const near = follow({x: 100, y: 100}, {x: 100 + C.joyR / 2, y: 100}, C.joyR);
  assert.deepEqual([near.ox, near.oy, near.dx, near.dy], [100, 100, C.joyR / 2, 0]);
  const far = follow({x: 100, y: 100}, {x: 100 + C.joyR * 2, y: 100}, C.joyR);
  assert.ok(close(far.ox, 100 + C.joyR) && close(far.dx, C.joyR) && close(far.dy, 0));
});

test('keys: arrows and WASD, either case; diagonals are unit vectors; opposite keys cancel', () => {
  assert.equal(directionOf('ArrowLeft'), 'left');
  assert.equal(directionOf('W'), 'up');
  assert.equal(directionOf('d'), 'right');
  assert.equal(directionOf('x'), undefined);
  assert.deepEqual(shapeKeys(new Set()), {x: 0, y: 0, amount: 0});
  assert.deepEqual(shapeKeys(new Set(['left'])), {x: -1, y: 0, amount: 1});
  const diag = shapeKeys(new Set(['right', 'down']));
  assert.ok(close(diag.x, Math.SQRT1_2) && close(diag.y, Math.SQRT1_2) && diag.amount === 1);
  assert.deepEqual(shapeKeys(new Set(['left', 'right'])), {x: 0, y: 0, amount: 0});
});
