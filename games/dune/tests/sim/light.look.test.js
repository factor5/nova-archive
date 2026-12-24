/* The light source and the sand's details (README 10.7), logic only: each level picks its own sand colour (the last one's past
   level 10); night falls at a level's start and day returns, at once with reduced motion; the wind blows down the field and grows
   with the gale; the ripples drift, but not with reduced motion; shadows are shorter, softer and fainter at night; the same seed
   gives the same details, glints and rock outlines, never on rock; the storm darkens the sand near its front and a surge tints all of it. No tuned numbers, colours or timings. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {sandPalette, lightAt, lightOn, lightLook} from '../../scenes/light.js';
import {sandDetails, sandGlints} from '../../scenes/sand.js';
import {rockOutline} from '../../scenes/rocks.js';
import {C as LOOK} from '../../tuning.js';

const run = (level, t) => ({level, t});

test('each level picks its own sand colour, and past the last level it keeps the last one', () => {
  const bases = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(l => sandPalette(l).base);
  assert.equal(new Set(bases).size, bases.length, 'two levels share a sand colour');
  assert.deepEqual(sandPalette(14), sandPalette(10));
  assert.deepEqual(lightAt(3, 0, 0, LOOK).pal, sandPalette(3));
});

test('night falls over the start of a night level, and day returns at the next day level', () => {
  const l = lightLook(LOOK);
  assert.equal(l.update(run(1, 0), false, 0, false).dark, 0);
  // a night level: not dark at its first frame, dark once the fade is over, and the fade passes through dusk on the way
  const first = l.update(run(2, 0), true, 0, false);
  assert.equal(first.dark, 0);
  const mid = l.update(run(2, LOOK.nightFade * 0.4), true, 0, false);
  assert.ok(mid.p > 0 && mid.p < 1 && mid.tint !== first.tint, 'no dusk on the way to night');
  assert.equal(l.update(run(2, LOOK.nightFade * 2), true, 0, false).dark, 1);
  // the next day level fades back to day
  l.update(run(3, 10), false, 0, false);
  assert.equal(l.update(run(3, 10 + LOOK.nightFade * 2), false, 0, false).dark, 0);
});

test('with reduced motion night is there at once, with no dusk fade', () => {
  const l = lightLook(LOOK);
  l.update(run(1, 0), false, 0, true);
  assert.equal(l.update(run(2, 0.01), true, 0, true).dark, 1);
});

test('a new run (its clock back at the start) starts by day', () => {
  const l = lightLook(LOOK);
  assert.equal(l.update(run(2, 5), true, 0, true).dark, 1);
  assert.equal(l.update(run(2, 0), true, 0, false).dark, 0);
});

test('one wind blows down the field, stronger with the storm\'s gale', () => {
  const calm = lightAt(1, 0, 0, LOOK).wind, gale = lightAt(1, 0, 1, LOOK).wind;
  assert.ok(calm.y > 0 && Math.abs(Math.hypot(calm.x, calm.y) - 1) < 1e-9, 'not a unit vector down the field');
  assert.ok(gale.strength > calm.strength);
});

test('the ripples drift with the wind, faster in a gale, and never with reduced motion', () => {
  const a = lightLook(LOOK), b = lightLook(LOOK), still = lightLook(LOOK);
  for (const l of [a, b, still]) l.update(run(1, 0), false, 0, l === still);
  const calm = a.update(run(1, 2), false, 0, false).drift, gale = b.update(run(1, 2), false, 1, false).drift;
  assert.ok(calm > 0 && gale > calm);
  assert.equal(still.update(run(1, 2), false, 1, true).drift, 0);
});

test('the same seed gives the same details, another seed others, and none lies on rock', () => {
  const rocks = [{x: 100, y: 200, r: 30}, {x: 250, y: 400, r: 38}];
  const one = sandDetails(42, 3, rocks, 360, 640, LOOK);
  assert.ok(one.length > 0);
  assert.deepEqual(sandDetails(42, 3, rocks, 360, 640, LOOK), one);
  assert.notDeepEqual(sandDetails(43, 3, rocks, 360, 640, LOOK), one);
  assert.notDeepEqual(sandDetails(42, 4, rocks, 360, 640, LOOK), one);
  for (const d of one) for (const o of rocks) assert.ok(Math.hypot(d.x - o.x, d.y - o.y) > o.r, JSON.stringify({d, o}));
  for (const d of one) assert.ok(['bones', 'machine', 'plant'].includes(d.kind) && d.x > 0 && d.x < 360 && d.y > 0 && d.y < 640);
});

test('shadows follow the light: as by day at the start of a fade, shorter, softer and fainter once night has fallen', () => {
  const day = lightAt(2, 0, 0, LOOK).shadow, night = lightAt(2, 1, 0, LOOK).shadow;
  assert.deepEqual(day, {len: 1, soft: 1, alpha: 1});
  assert.ok(night.len < day.len && night.soft > day.soft && night.alpha < day.alpha, JSON.stringify(night));
});

test('the same seed gives the same glints, another seed or level others, and none lies on rock', () => {
  const rocks = [{x: 100, y: 200, r: 30}, {x: 250, y: 400, r: 38}];
  const one = sandGlints(42, 3, rocks, 360, 640, LOOK);
  assert.ok(one.length > 0);
  assert.deepEqual(sandGlints(42, 3, rocks, 360, 640, LOOK), one);
  assert.notDeepEqual(sandGlints(43, 3, rocks, 360, 640, LOOK), one);
  assert.notDeepEqual(sandGlints(42, 4, rocks, 360, 640, LOOK), one);
  for (const p of one) for (const o of rocks) assert.ok(Math.hypot(p.x - o.x, p.y - o.y) > o.r, JSON.stringify({p, o}));
  for (const p of one) assert.ok(p.x > 0 && p.x < 360 && p.y > 0 && p.y < 640);
});

test('the same rock of the same run always gets the same outline, inside its edge', () => {
  const one = rockOutline(42, 3, 0, 30);
  assert.deepEqual(rockOutline(42, 3, 0, 30), one);
  assert.notDeepEqual(rockOutline(42, 3, 1, 30), one);
  assert.notDeepEqual(rockOutline(43, 3, 0, 30), one);
  for (const p of one) assert.ok(Math.hypot(p.x, p.y) < 30, JSON.stringify(p));
});

test('the storm darkens the sand ahead of its front, more the closer the place, and not at all while it is out of sight', () => {
  const li = lightAt(1, 0, 0, LOOK, 300), sum = c => (c >> 16) + ((c >> 8) & 255) + (c & 255), ground = y => sum(lightOn(li, y).sand.ground);
  assert.ok(ground(300) < ground(300 + LOOK.shadeReach / 2) && ground(300 + LOOK.shadeReach / 2) < sum(li.sand.ground));
  assert.equal(lightOn(li, 301 + LOOK.shadeReach), li);
  const off = lightAt(1, 0, 0, LOOK, -20);
  assert.equal(lightOn(off, 0), off);
});

test('a surge tints the sand and what lies on it, by day and at night', () => {
  for (const p of [0, 1]) {
    const calm = lightAt(8, p, 0, LOOK), surge = lightAt(8, p, 1, LOOK);
    assert.ok(surge.tint !== calm.tint && surge.sand.ground !== calm.sand.ground && surge.cast !== calm.cast);
    assert.equal(surge.dark, calm.dark);
  }
});
