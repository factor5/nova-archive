/* The panels' pictures (README 10.12), logic only: a picture laid over another leaves it alone where it is flat and clear; a bite's cut
   takes the panel's corner and leaves the rest; the sheet is solid where the text stands and clear outside. No tuned numbers or
   colours; the one limit is that a rim ends too faint to show as a line. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {painter, sheetAt, cutAt, rimAt, biteBox, BITES, PAST} from '../../scenes/parchment.js';

const paint = (at, w, h, over) => {
  const p = painter({at, W: w, H: h, res: 1, over});
  while (p.step());
  return (x, y) => p.out[(Math.round(y) * w + Math.round(x)) * 4 + 3];
};

test('the sheet is solid under the panel and clear at the edge of its picture', () => {
  const w = 200, h = 160, alpha = paint(sheetAt(w, h), w + 2 * PAST, h + 2 * PAST);
  for (const [x, y] of [[0.5, 0.5], [0.1, 0.5], [0.9, 0.5], [0.5, 0.1], [0.5, 0.9]]) assert.equal(alpha(PAST + x * w, PAST + y * h), 255, `${x}, ${y}`);
  for (let x = 0; x < w + 2 * PAST; x++) assert.equal(alpha(x, 0), 0);
});

test('a bite takes away its middle and nothing at the edge of its picture, and its rim leaves the sheet there as it was', () => {
  for (const b of Object.values(BITES)) {
    const size = biteBox(b), cut = paint(cutAt(b), size, size), rim = paint(rimAt(b), size, size, true);
    assert.equal(cut(size / 2, size / 2), 255);
    for (let i = 0; i < size; i++) {
      for (const [x, y] of [[i, 0], [0, i], [i, size - 1], [size - 1, i]]) {
        assert.equal(cut(x, y), 0);
        assert.ok(rim(x, y) <= 3, `a line would show at ${x}, ${y}: ${rim(x, y)}`);   // of 255: too faint to see
      }
    }
  }
});
