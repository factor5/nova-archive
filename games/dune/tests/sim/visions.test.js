/* Visions (levels-spec.md 2.12, README 12.3): from level 9 every visionEvery-th spice of a level brings a vision. Its clock moves a full
   tick of real time; everything else slows by timeScale, which dips and comes back over visionLast. The worms' routes, worked out in
   the tick that starts it, are exactly where the worms go when nothing new happens. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, calmRun, ticks, until, play, change, wormsAside, playerAt, spiceUnderfoot, ticksFor, close} from './helpers.js';

/* One spice short of a vision (or `left` short), with that spice underfoot. */
const almost = (s, left = 1) => spiceUnderfoot(change(s, c => { c.levelSpice = T.visionEvery - left; }));
/* A run whose target leaves room for visions, whatever the tuning. */
const roomy = (seed, level) => calmRun(seed, {level, tuning: {targets: [T.visionEvery * 3]}});
const visionOn = (seed = SEEDS[0], {level = 9} = {}) => ticks(almost(wormsAside(roomy(seed, level))), 1);

test('no vision before level 9; from level 9 one at every visionEvery-th spice of a level, and only then', () => {
  for (const level of [1, 8]) assert.equal(visionOn(SEEDS[0], {level}).state.vision, null, `level ${level}`);
  assert.equal(ticks(almost(wormsAside(roomy(SEEDS[0], 9)), 2), 1).state.vision, null, 'not a spice early');
  const r = visionOn();
  assert.ok(r.state.vision);
  assert.equal(r.state.vision.t, 0);
  assert.deepEqual(r.events.map(e => e.type), ['spicePicked', 'visionStarted']);
  assert.equal(r.state.vision.paths.length, r.state.worms.length);
});

test('the vision\'s clock moves a full tick; time slows, reaches visionSlow at its deepest and comes back after visionLast', () => {
  let s = visionOn().state;
  const t0 = s.t;
  assert.equal(S.timeScale(s), 1);
  let lowest = 1, n = 0;
  while (s.vision) {
    s = ticks(s, 1).state; n++;
    if (s.vision) assert.ok(close(s.vision.t, n * S.TICK, 1e-9));
    lowest = Math.min(lowest, S.timeScale(s));
    assert.ok(S.visionDepth(s) >= 0 && S.visionDepth(s) <= 1);
  }
  assert.ok(Math.abs(n - ticksFor(T.visionLast)) <= 1, 'it lasts visionLast of real time');
  assert.ok(close(lowest, T.visionSlow, 1e-6));
  assert.equal(S.timeScale(s), 1);
  assert.equal(S.visionDepth(s), 0);
  assert.ok(s.t - t0 < n * S.TICK - 0.1, 'the run\'s time moved less than real time');
});

test('with nothing new happening the worms go exactly along vision.paths', () => {
  for (const seed of SEEDS.slice(0, 8)) {
    // two worms, roaming free; you stand still and silent on a rock, where they cannot take you
    // still and silent on a rock until the second worm is up
    let s = roomy(seed, 9);
    const o = s.rocks[0];
    s = until(playerAt(s, o.x, o.y), x => x.worms.length === 2).state;
    assert.equal(s.end, null, `seed ${seed}`);
    s = almost(change(playerAt(s, o.x, o.y), c => { c.noise = 0; for (const w of c.worms) { w.state = 'roam'; w.search = 0; } }));
    s = ticks(s, 1).state;
    assert.ok(s.vision, `seed ${seed}`);
    const paths = s.vision.paths;
    for (let k = 1; k < paths[0].length; k++) {
      s = ticks(s, 1).state;
      assert.equal(s.end, null);
      s.worms.forEach((w, i) => {
        const q = paths[i][k];
        assert.ok(close(w.x, q.x) && close(w.y, q.y), `seed ${seed}, worm ${i}, tick ${k}`);
        assert.equal(q.under, w.dive !== 'up');
      });
    }
  }
});

test('a route goes round the beating device, through its laps and on once it is eaten, exactly as the worms do', () => {
  let eaten = 0;
  for (const seed of SEEDS.slice(0, 8)) for (const laps of [0.3, 1.5]) {   // started late or early in a worm's laps
    // laps quick enough that some end within the route, whatever the tuning
    let s = change(roomy(seed, 9), c => { c.tuning.circleSpeed = 2; });
    const o = s.rocks[0], far = {x: s.w / 2, y: s.h - 60};
    s = change(playerAt(s, o.x, o.y), c => { c.rocks = [o]; c.carriedDevice = true; });
    s = play(playerAt(s, far.x, far.y), {type: 'plant'}).state;
    s = until(playerAt(s, o.x, o.y), x => !x.beacon || x.worms.some(w => w.laps && w.dive === 'up' && w.laps.left < laps * 2 * Math.PI)).state;
    if (s.worms.length < 2) s = change(s, c => { c.tuning.worm2At = 1e9; });   // one surfacing later is something new
    s = ticks(almost(s), 1).state;
    assert.ok(s.vision && s.beacon, `seed ${seed}`);
    const paths = s.vision.paths;
    for (let k = 1; k < paths[0].length; k++) {
      s = ticks(s, 1).state;
      s.worms.forEach((w, i) => assert.ok(close(w.x, paths[i][k].x) && close(w.y, paths[i][k].y), `seed ${seed}, worm ${i}, tick ${k}`));
    }
    if (!s.beacon) eaten++;
  }
  assert.ok(eaten > 0);
});

test('a route covers visionAhead seconds of the worms\' time', () => {
  let s = visionOn().state;
  const t0 = s.t, n = s.vision.paths[0].length - 1;
  s = ticks(s, n).state;
  assert.ok(s.t - t0 > T.visionAhead - 1e-6 && s.t - t0 < T.visionAhead + S.TICK);
});

test('a vision during a vision starts afresh, with routes from where the worms are now', () => {
  // the worms free; you on a rock, where they cannot take you
  let s = roomy(SEEDS[0], 9);
  const o = s.rocks[0];
  s = ticks(almost(playerAt(s, o.x, o.y)), 1).state;
  s = ticks(s, ticksFor(T.visionEase)).state;
  const was = s.vision;
  s = ticks(almost(s), 1).state;
  assert.equal(s.vision.t, 0);
  const w = s.worms[0], q = s.vision.paths[0][0];
  assert.ok(close(q.x, w.x) && close(q.y, w.y));
  assert.notDeepEqual(q, was.paths[0][0]);
});

test('the ridden worm gets no route', () => {
  let s = change(wormsAside(roomy(SEEDS[0], 10)), c => {
    Object.assign(c.worms[0], {x: c.player.x + 5, y: c.player.y});
  });
  s = play(s, {type: 'mount'}).state;
  s = ticks(almost(s), 1).state;
  assert.ok(s.vision);
  assert.equal(s.vision.paths[s.ride.worm], null);
});

test('turning the phone scales the routes with the worms', () => {
  const s = visionOn().state, w = s.h, h = s.w;
  const n = play(s, {type: 'resize', w, h}).state;
  const q = s.vision.paths[0][3], m = n.vision.paths[0][3];
  assert.ok(close(m.x, q.x * w / s.w) && close(m.y, q.y * h / s.h));
});
