/* The joystick's looks (README 4.18, scenes/joystick.js): when the landing rings start, what a stasis tour and reduced motion
   change, and how it lets go. Wiring only: no sizes, colours or timings are checked (games/README.md 9.1); the times and sizes
   here are the test's own. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {tracker} from '../../scenes/joystick.js';

const K = {full: {from: 0.97, ease: 12}, flicker: {depth: 0.07, rates: [23, 9.7]}, land: {seconds: 1, second: 0.25}, letGo: 0.5};
const R = 100;
const thumb = (dx, touch = 1) => ({touch, ox: 50, oy: 60, dx, dy: 0, amount: Math.min(1, Math.abs(dx) / R)});
const fight = (t, more) => ({fight: true, stasis: false, t, ...more});
const looks = still => tracker(K, R, still);

test('a landing starts the rings once per touch, where the thumb first touched', () => {
  const at = looks(false);
  let j = at(thumb(0), fight(1));
  assert.deepEqual(j.rings.map(r => [r.x, r.y, r.f]), [[50, 60, 0]]);
  j = at({...thumb(R), ox: 90}, fight(1.5));   // the base followed the thumb; the rings stay and go on
  assert.equal(j.rings.length, 2);
  assert.ok(j.rings.every(r => r.x === 50 && r.f > 0));
  assert.deepEqual(at(thumb(R), fight(2.5)).rings, []);   // spent, and the same touch starts no more
  assert.equal(at(thumb(0, 2), fight(2.6)).rings.length, 1);   // a new touch does, even with no frame in between
});

test('a thumb that landed before the tour shows the joystick as the fight starts, its rings long gone', () => {
  const at = looks(false);
  assert.equal(at(thumb(30), {fight: false, stasis: false, t: 1}), null);
  const j = at(thumb(30), fight(4));
  assert.equal(j.m, 30);
  assert.deepEqual(j.rings, []);
});

test('the full speed glow comes up only while the thumb is at the edge', () => {
  const at = looks(false);
  at(thumb(R / 2), fight(1));
  assert.equal(at(thumb(R / 2), fight(1.1)).full, 0);
  const up = at(thumb(R), fight(1.2)).full;
  assert.ok(up > 0);
  assert.ok(at(thumb(R / 2), fight(1.3)).full < up);
});

test('a stasis tour turns the joystick violet and freezes its flicker', () => {
  const at = looks(false), flicks = stasis => [1, 1.03, 1.07].map(t => at(thumb(50), fight(t, {stasis})).flick);
  assert.equal(new Set(flicks(false)).size, 3);
  assert.equal(new Set(flicks(true)).size, 1);
  assert.equal(at(thumb(50), fight(2)).stasis, false);
  assert.equal(at(thumb(50), fight(2.1, {stasis: true})).stasis, true);
});

test('letting go draws the flame back to the centre and fades it out, then nothing', () => {
  const at = looks(false);
  at(thumb(80), fight(1));
  assert.equal(at(null, fight(2)).alpha, 1);   // the first frame without the thumb
  const j = at(null, fight(2.25));
  assert.ok(j.m < 80 && j.alpha < 1);
  assert.equal(at(null, fight(2.6)), null);
  assert.equal(at(null, fight(3)), null);
});

test('the jump card lets go of the joystick the same way, in the colour of the tour that ended', () => {
  const at = looks(false), card = t => ({fight: false, stasis: false, t});
  at(thumb(80), fight(1, {stasis: true}));
  at(thumb(80), card(2));   // the finger may still be down for a frame
  const j = at(null, card(2.25));
  assert.ok(j.m < 80 && j.alpha < 1);
  assert.equal(j.stasis, true);
  assert.equal(at(null, card(2.6)), null);
});

test('a new touch on the jump card does not cut the dying joystick short', () => {
  const at = looks(false), card = t => ({fight: false, stasis: false, t});
  at(thumb(80), fight(1));
  at(null, card(2));
  const j = at(thumb(0, 2), card(2.25));
  assert.ok(j && j.m > 0 && j.alpha < 1);
  assert.deepEqual(j.rings, []);   // nor starts rings of its own: no tour is fought
  assert.equal(at(thumb(0, 2), card(2.6)), null);
});

test('with reduced motion: no landing rings, no flicker, and letting go is a plain fade', () => {
  const at = looks(true);
  const js = [1, 1.03, 1.07].map(t => at(thumb(80), fight(t)));
  assert.ok(js.every(j => j.rings.length === 0));
  assert.equal(new Set(js.map(j => j.flick)).size, 1);
  at(null, fight(2));
  const j = at(null, fight(2.25));
  assert.equal(j.m, 80);
  assert.ok(j.alpha < 1);
});
