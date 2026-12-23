/* The storm look helper (README 12.2 and 12.7), logic only: the gale is 0 when steady and in a lull, rises through the warning, is
   full in a surge and settles after it; a new level starts calm; the stripes move faster in a surge. No tuned numbers. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {galeWant, galeStep, stormLook} from '../../storm.js';
import {C as LOOK} from '../../tuning.js';
const GALE_SETTLE = LOOK.galeSettle;
import {S, calmRun as calm, until, ticks, change, wormsAside} from './helpers.js';

// a still storm and the worms held aside, so nothing ends the run while the storm's cycle turns
const calmRun = (seed, opts) => wormsAside(calm(seed, opts));

const phaseOf = s => S.wavePhase(s);

test('no gale in a steady storm (level 7) or in a lull (level 8)', () => {
  const steady = calmRun(undefined, {level: 7});
  assert.equal(phaseOf(steady), 'steady');
  assert.equal(galeWant(steady), 0);
  const lull = calmRun(undefined, {level: 8});
  assert.equal(phaseOf(lull), 'lull');
  assert.equal(galeWant(lull), 0);
});

test('the gale rises through the warning and is full in a surge', () => {
  let s = until(calmRun(undefined, {level: 8}), x => phaseOf(x) === 'warn').state;
  let last = galeWant(s);
  assert.ok(last >= 0 && last < 1);
  for (let i = 0; i < 10000 && phaseOf(s) === 'warn'; i++) {
    s = ticks(s, 1).state;
    if (phaseOf(s) !== 'warn') break;
    assert.ok(galeWant(s) >= last);
    last = galeWant(s);
  }
  assert.ok(last > 0.9);
  assert.equal(phaseOf(s), 'surge');
  assert.equal(galeWant(s), 1);
});

test('the gale rises at once and settles over galeSettle seconds', () => {
  assert.equal(galeStep(0, 1, 0), 1);
  assert.ok(galeStep(1, 0, GALE_SETTLE / 2) > 0 && galeStep(1, 0, GALE_SETTLE / 2) < 1);
  assert.equal(galeStep(1, 0, GALE_SETTLE), 0);
});

test('following a run: calm at the start of every level, gale after a surge settles into the lull, stripes faster in a surge', () => {
  const look = stormLook();
  // tick on, following the run on every tick as the glue does on every frame
  const follow = (s, pred) => { for (let i = 0; i < 20000 && !pred(s); i++) { s = ticks(s, 1).state; look.update(s); } return s; };
  let s = calmRun(undefined, {level: 8});
  assert.equal(look.update(s).gale, 0);
  // a lull: the stripes move at their own pace
  const lull0 = look.stripes, t0 = s.t;
  s = follow(s, x => x.t - t0 >= 0.5);
  const lullRate = (look.stripes - lull0) / (s.t - t0);
  // into the surge
  s = follow(s, x => phaseOf(x) === 'surge');
  const surge0 = look.stripes, t1 = s.t;
  s = follow(s, x => x.t - t1 >= 0.5);
  assert.equal(phaseOf(s), 'surge');
  assert.equal(look.gale, 1);
  assert.ok((look.stripes - surge0) / (s.t - t1) > lullRate);
  // after it the gale settles, not at once
  s = follow(s, x => phaseOf(x) === 'lull');
  assert.ok(look.gale > 0 && look.gale < 1, String(look.gale));
  s = follow(s, x => x.t - t1 > 60 || look.gale === 0);
  assert.equal(phaseOf(s), 'lull');
  // a new level starts calm whatever the gale was
  s = follow(s, x => phaseOf(x) === 'surge');
  const next = change(s, x => { x.level = 9; x.wave = 0; });   // as a level starts: its storm's cycle from the lull
  assert.equal(look.update(next).gale, 0);
});
