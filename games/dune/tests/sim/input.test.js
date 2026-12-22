/* The shaped input (README 12.5), logic only: the joystick's dead zone and curve, the base following the thumb, the keys (walking,
   Shift to run), the action keys and the buttons' hit test. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {shapeJoystick, shapeKeys, follow, directionOf, actionOf, hitButton, WALK, PAD} from '../../input.js';
import {C} from '../../tuning.js';
import {T, close} from './helpers.js';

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
  const diag = shapeKeys(new Set(['right', 'down']));
  assert.ok(close(diag.x, Math.SQRT1_2) && close(diag.y, Math.SQRT1_2));
  assert.deepEqual(shapeKeys(new Set(['left', 'right'])), {x: 0, y: 0, amount: 0});
  assert.deepEqual(shapeKeys(new Set(['run'])), {x: 0, y: 0, amount: 0}, 'Shift alone does not move you');
});

test('keys walk silently, and run at full speed with Shift', () => {
  assert.deepEqual(shapeKeys(new Set(['left'])), {x: -1, y: 0, amount: WALK});
  assert.ok(WALK > 0 && WALK < T.quietBelow, 'walking on the keys is inside the silent ring');
  assert.deepEqual(shapeKeys(new Set(['left', 'run'])), {x: -1, y: 0, amount: 1});
});

test('Space pours, E plants, R rides, either case', () => {
  assert.equal(actionOf(' '), 'water');
  assert.equal(actionOf('E'), 'device');
  assert.equal(actionOf('r'), 'ride');
  assert.equal(actionOf('q'), undefined);
  assert.equal(actionOf('Enter'), undefined);
});

test('a touch on a button, or just outside its circle, presses it; elsewhere none', () => {
  const r = C.btnR, buttons = [{id: 'water', x: 300, y: 600, r}, {id: 'device', x: 300 - 2 * r - 14, y: 600, r}];
  assert.equal(hitButton(buttons, 300, 600).id, 'water');
  assert.equal(hitButton(buttons, 300 + r + PAD / 2, 600).id, 'water');
  assert.equal(hitButton(buttons, 300 - 2 * r - 14, 600 - r / 2).id, 'device');
  assert.equal(hitButton(buttons, 300 + r + PAD * 2, 600), null);
  assert.equal(hitButton(buttons, 100, 100), null);
  assert.equal(hitButton([], 300, 600), null);
});
