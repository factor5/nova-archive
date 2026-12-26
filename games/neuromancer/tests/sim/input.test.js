/* Fingers into calls (README 10.4 and 10.5), logic only: which finger holds a tile, and lifting it told apart from the phone taking
   it away, which must cancel the hold and not refuse it. The canvas is a bare event target at (100, 50). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeInput} from '../../input.js';

/* An input on a fake canvas whose cells are 10 px wide in one row; touching a cell in locked holds it. */
function setup(locked = [3]) {
  const canvas = new EventTarget(), calls = [];
  canvas.getBoundingClientRect = () => ({left: 100, top: 50});
  canvas.setPointerCapture = () => {};
  const note = name => (...args) => { calls.push([name, ...args]); };
  const input = makeInput(canvas, x => Math.floor(x / 10), {
    touch: cell => { calls.push(['touch', cell]); return locked.includes(cell); },
    slide: note('slide'), release: note('release'), cancel: note('cancel'),
  });
  const finger = (type, cell, pointerId = 1) =>
    canvas.dispatchEvent(Object.assign(new Event('pointer' + type), {pointerId, clientX: 105 + cell * 10, clientY: 55}));
  return {calls, input, finger};
}

test('a tap that holds nothing is one touch, whatever the finger does next', () => {
  const {calls, finger} = setup();
  finger('down', 1); finger('move', 2); finger('up', 2);
  assert.deepEqual(calls, [['touch', 1]]);
});

test('a holding finger slides, and lifting it releases the tile once', () => {
  const {calls, finger} = setup();
  finger('down', 3); finger('move', 4); finger('up', 4); finger('up', 4);
  assert.deepEqual(calls, [['touch', 3], ['slide', 4], ['release']]);
});

test('a holding finger the phone takes away cancels; it does not release', () => {
  const {calls, finger} = setup();
  finger('down', 3); finger('cancel', 3); finger('up', 3);
  assert.deepEqual(calls, [['touch', 3], ['cancel']]);
});

test('a second finger does not end the first one\'s hold', () => {
  const {calls, finger} = setup();
  finger('down', 3, 1); finger('down', 5, 2); finger('move', 6, 2); finger('up', 6, 2); finger('up', 3, 1);
  assert.deepEqual(calls, [['touch', 3], ['touch', 5], ['release']]);
});

test('destroy() removes every listener', () => {
  const {calls, input, finger} = setup();
  finger('down', 3);
  input.destroy();
  for (const type of ['down', 'move', 'up', 'cancel']) finger(type, 3);
  assert.deepEqual(calls, [['touch', 3]]);
});
