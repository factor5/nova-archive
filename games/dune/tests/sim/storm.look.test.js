/* The storm look helper (README 12.2 and 12.7), logic only: the gale is 0 when steady and in a lull, rises through the warning, is
   full in a surge and settles after it; a new level starts calm; the dust drifts faster in a surge; pushed back, the drawn front slides
   back to the real one and never reaches less far; lightning strikes in the band, more often in a surge, never with reduced motion or
   while the storm is out of sight. No tuned numbers. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {galeWant, galeStep, flashGlow, stormLook} from '../../storm.js';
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

test('following a run: calm at the start of every level, gale after a surge settles into the lull, the dust faster in a surge', () => {
  const look = stormLook();
  // tick on, following the run on every tick as the glue does on every frame
  const follow = (s, pred) => { for (let i = 0; i < 20000 && !pred(s); i++) { s = ticks(s, 1).state; look.update(s); } return s; };
  let s = calmRun(undefined, {level: 8});
  assert.equal(look.update(s).gale, 0);
  // a lull: the dust drifts at its own pace
  const lull0 = look.dust, t0 = s.t;
  s = follow(s, x => x.t - t0 >= 0.5);
  const lullRate = (look.dust - lull0) / (s.t - t0);
  // into the surge
  s = follow(s, x => phaseOf(x) === 'surge');
  const surge0 = look.dust, t1 = s.t;
  s = follow(s, x => x.t - t1 >= 0.5);
  assert.equal(phaseOf(s), 'surge');
  assert.equal(look.gale, 1);
  assert.ok((look.dust - surge0) / (s.t - t1) > lullRate);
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

// what stormLook reads of a run, at time t with the storm's front at y: level 7 has a steady storm
const at = (base, t, storm, more = {}) => ({...base, t, storm, ...more});
const steady7 = () => calmRun(undefined, {level: 7});

test('pushed back, the drawn front slides back to the real one, and never shows the storm less far in than it is', () => {
  const look = stormLook(), s = steady7();
  assert.equal(look.update(at(s, 1, 200)).front, 200);
  const first = look.update(at(s, 1.01, 170));
  assert.equal(first.gusts, 1);
  assert.ok(first.front > 170 && first.front <= 200, String(first.front));
  let last = first.front;
  for (let t = 1.02; t < 1 + LOOK.gustLast; t += 0.02) {
    const {front: f, lift} = look.update(at(s, t, 170));
    assert.ok(f <= last && f >= 170);
    assert.ok(lift > 0 && lift <= 1, String(lift));   // its dust recoils while it slides
    last = f;
  }
  const end = look.update(at(s, 1.1 + LOOK.gustLast, 171));
  assert.equal(end.front, 171);
  assert.equal(end.lift, 0);
  assert.equal(end.gusts, 1);
});

test('a new level and a turned phone move the front at once, with no gust', () => {
  const look = stormLook(), s = steady7();
  look.update(at(s, 1, 200));
  assert.deepEqual([look.update(at(s, 1.1, 100, {h: s.h / 2})).front, look.update(at(s, 1.2, 100, {h: s.h / 2})).gusts], [100, 0]);
  const next = look.update(at(s, 1.3, -20, {level: 8}));
  assert.deepEqual([next.front, next.gusts], [-20, 0]);
});

/* The flashes over a while with the front at y. */
function strikes(s, {y = 300, still = false, seconds = 120} = {}) {
  let n = 7;
  const look = stormLook({rnd: () => (n = (n * 16807) % 2147483647) / 2147483647, still}), out = [];
  for (let t = 0; t < seconds; t += 1 / 30) {
    const {flash} = look.update(at(s, t, y));
    if (flash && !out.includes(flash)) out.push(flash);
  }
  return out;
}

test('lightning strikes in the band, more often in a surge, and one flash is over before the next', () => {
  const surge = until(calmRun(undefined, {level: 8}), x => phaseOf(x) === 'surge').state, lull = strikes(steady7()), wild = strikes(surge);
  assert.ok(lull.length > 0 && wild.length > lull.length, `${lull.length} ${wild.length}`);
  for (const f of [...lull, ...wild]) assert.ok(f.y > 0 && f.y < 300 && f.x > 0 && f.x < surge.w, JSON.stringify(f));
  for (let i = 1; i < wild.length; i++) assert.ok(wild[i].t0 - wild[i - 1].t0 > LOOK.flashLast);
  assert.ok(flashGlow(0) === 1 && flashGlow(LOOK.flashLast) < flashGlow(0));
});

test('no lightning with reduced motion, or while the storm is out of sight', () => {
  const surge = until(calmRun(undefined, {level: 8}), x => phaseOf(x) === 'surge').state;
  assert.equal(strikes(surge, {still: true}).length, 0);
  assert.equal(strikes(surge, {y: -20}).length, 0);
});
