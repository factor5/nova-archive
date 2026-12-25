/* The frame's painting (README 10.11), logic only: a picture painted in parts, each strip on its own, is the same as the whole; wear
   only grows, level by level, and stays past the last stop; the middle of the field stays clear of the frame. No tuned numbers,
   colours or amounts. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {painter, ledgeAt, stuff, wearAt} from '../../scenes/ledge.js';
import {C as LOOK} from '../../tuning.js';

const m = stuff(3), at = ledgeAt(m, 0.5, 120, 160);
const paint = more => { const p = painter({at, m, res: 1, ...more}); while (p.step()); return p.out; };

test('a strip painted on its own joins the rest of the frame without a seam', () => {
  const all = paint({W: 120, H: 160}), strip = paint({W: 40, H: 30, x0: 10, y0: 130});
  for (const k in all) {
    for (let y = 0; y < 30; y++) {
      const from = ((y + 130) * 120 + 10) * 4;
      assert.deepEqual(strip[k].slice(y * 160, y * 160 + 160), all[k].slice(from, from + 160), `${k}, row ${y}`);
    }
  }
});

test('the frame is solid round the field and leaves its middle clear, by day and at night', () => {
  const {day, night} = paint({W: 120, H: 160}), alpha = (pic, x, y) => pic[(y * 120 + x) * 4 + 3];
  for (const pic of [day, night]) {
    for (let x = 0; x < 120; x++) assert.equal(alpha(pic, x, 0), 255);
    assert.equal(alpha(pic, 60, 80), 0);
  }
});

test('wear grows level by level, never back, and stays past the last stop', () => {
  const wear = Array.from({length: 14}, (_, i) => wearAt(i + 1, LOOK.frameWear));
  for (let i = 1; i < wear.length; i++) assert.ok(wear[i] >= wear[i - 1]);
  assert.ok(wear[9] > wear[0]);
  assert.equal(wear[13], wear[9]);
});
