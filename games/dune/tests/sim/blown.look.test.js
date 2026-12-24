/* What the storm's wind carries (README 10.7, build 3), logic only: grains fly down the field, more of them in a surge, and up it when
   the storm is pushed back; a new level sweeps them away; dust devils only by day, always moving down the field, never with reduced
   motion; what the storm takes goes under, what you pick up does not. No tuned numbers, colours or timings. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {blownLook} from '../../scenes/grains.js';
import {lightAt} from '../../scenes/light.js';
import {looks} from '../../scenes/look.js';
import {C as LOOK} from '../../tuning.js';
import {calmRun, change} from './helpers.js';

const STEP = 1 / 30;
const storm = (front, more = {}) => ({front, gale: 0, gusts: 0, ...more});

/* Follow a still run for some seconds with the storm's look; returns the look and calls each(look) every frame. */
function follow(k, s, st, {seconds = 3, night = false, still = false, each = () => {}} = {}) {
  const li = lightAt(s.level, 0, st.gale, LOOK, st.front);
  let out;
  for (let t = 0; t <= seconds; t += STEP) { out = k.update({...s, storm: st.front, t: s.t + t}, st, li, night, still); each(out); }
  return out;
}
const fresh = () => blownLook(looks(5), LOOK);

test('grains fly down the field on the wind, more of them in a surge, and never past the most allowed', () => {
  const s = calmRun(), calm = follow(fresh(), s, storm(150)).grains, wild = follow(fresh(), s, storm(150, {gale: 1})).grains;
  assert.ok(calm.length > 0 && wild.length > calm.length && wild.length <= LOOK.grainMax);
  for (const g of [...calm, ...wild]) assert.ok(g.vy > 0);
});

test('pushed back, the storm blows grains up the field once', () => {
  const s = calmRun(), k = fresh();
  follow(k, s, storm(150), {seconds: 1});
  const li = lightAt(1, 0, 0, LOOK, 150), up = () => k.update({...s, storm: 150, t: s.t + 1.1}, storm(150, {gusts: 1}), li, false, false).grains.filter(g => g.vy < 0).length;
  const n = up();
  assert.ok(n > 0);
  assert.equal(up(), n);
});

test('a new level sweeps the grains and the dust devils away', () => {
  const s = calmRun(), k = fresh(), st = storm(150, {gale: 1});
  assert.ok(follow(k, s, st, {seconds: 15}).grains.length > 0);
  const next = k.update({...s, level: 2, t: s.t + 15.1}, st, lightAt(2, 0, 1, LOOK, 150), true, false);
  assert.deepEqual([next.grains.length, next.devils.length, next.sunk.length], [0, 0, 0]);
});

test('dust devils come by day and always move down the field; none at night or with reduced motion', () => {
  const s = calmRun(), was = new Map();
  let seen = 0;
  follow(fresh(), s, storm(50), {seconds: 40, each: ({devils}) => {
    for (const d of devils) { seen++; assert.ok(!was.has(d) || d.y > was.get(d)); was.set(d, d.y); }
    assert.ok(devils.length <= LOOK.devilMax);
  }});
  assert.ok(seen > 0);
  for (const off of [{night: true}, {still: true}]) follow(fresh(), s, storm(50), {seconds: 40, ...off, each: ({devils}) => assert.equal(devils.length, 0)});
});

test('what the storm takes goes under where it lay; what you pick up ahead of it does not', () => {
  const s = change(calmRun(), c => { c.spice = [{x: 100, y: 140}, {x: 200, y: 400}]; c.flask = {x: 50, y: 145}; c.device = null; c.beacon = null; c.patch = null; });
  const k = fresh(), li = lightAt(1, 0, 0, LOOK, 150);
  k.update({...s, storm: 130}, storm(130), li, false, false);
  const after = k.update({...s, storm: 150, t: s.t + STEP, spice: [], flask: null}, storm(150), li, false, false);
  assert.deepEqual(after.sunk.map(p => [p.kind, p.x, p.y]), [['spice', 100, 140], ['flask', 50, 145]]);
  assert.equal(after.buried, 2);
  // gone under: nothing left of it, and it is not counted again
  const later = k.update({...s, storm: 150, t: s.t + 1 + LOOK.buryLast, spice: [], flask: null}, storm(150), li, false, false);
  assert.deepEqual([later.sunk.length, later.buried], [0, 2]);
});
