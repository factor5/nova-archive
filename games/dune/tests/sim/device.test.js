/* The noise device (levels-spec.md 2.9): from level 7 it lies on a rock; walk over it to carry it, plant it off rock; while it beats
   the worms go for it instead of your noise, circle it, and the first to finish its laps swallows it; then they roam until they hear you again. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, calmRun, run, ticks, until, play, change, wormsAside, wormAt, noRocks, playerAt, loud, ticksFor, dist, STILL} from './helpers.js';

const carrying = s => change(s, c => { c.device = null; c.carriedDevice = true; });
/* The device planted at (x, y) on open sand, the worm far off roaming. */
function planted(seed, x, y, tuning = {}) {
  let s = carrying(noRocks(calmRun(seed, {level: 7, tuning})));
  s = play(playerAt(s, x, y), {type: 'plant'}).state;
  return wormAt(s, 20, s.h - 20, {state: 'roam', diveT: 1e9});
}

test('no device before level 7; from level 7 it lies on a rock', () => {
  for (const seed of SEEDS) {
    assert.equal(run(seed, {level: 6}).device, null);
    const s = run(seed, {level: 7});
    assert.ok(s.device && S.rockAt(s, s.device.x, s.device.y), `seed ${seed}`);
  }
});

test('walking over the device picks it up; plant only while you carry it and stand off rock', () => {
  const s = wormsAside(calmRun(SEEDS[0], {level: 7})), d = s.device;
  const r = ticks(playerAt(s, d.x, d.y), 1);
  assert.equal(r.state.device, null);
  assert.equal(r.state.carriedDevice, true);
  assert.deepEqual(r.events, [{type: 'deviceTaken', x: d.x, y: d.y}]);
  assert.equal(S.canDo(r.state, {type: 'plant'}), false, 'on the rock it lay on');
  assert.equal(S.canDo(s, {type: 'plant'}), false, 'not carried');
  const sand = carrying(noRocks(s));
  assert.equal(S.canDo(sand, {type: 'plant'}), true);
  const p = sand.player, n = play(sand, {type: 'plant'});
  assert.deepEqual(n.events, [{type: 'planted', x: p.x, y: p.y}]);
  assert.equal(n.state.carriedDevice, false);
  assert.deepEqual([n.state.beacon.x, n.state.beacon.y], [p.x, p.y]);
});

test('while it beats, the worm goes for it and not for your noise', () => {
  const s = planted(SEEDS[0], 180, 300);
  let n = loud(playerAt(s, 300, 600));
  const r = ticks(n, 1);
  const w = r.state.worms[0];
  assert.equal(w.state, 'hunt');
  assert.deepEqual([w.tx, w.ty], [180, 300]);
  assert.equal(r.events.filter(e => e.type === 'wormHunts').length, 0, 'it did not hear you');
  const beats = ticks(r.state, ticksFor(T.deviceEvery * 3)).events.filter(e => e.type === 'deviceBeat');
  assert.ok(beats.length >= 2 && beats.every(e => e.x === 180 && e.y === 300));
});

const LAP = 2 * Math.PI, [FEW, MANY] = T.deviceLaps, FULL = FEW * LAP - 0.1;   // FULL: the fewest laps, but for the last tick's step
/* Follow a planted device until it is gone; how far round it each worm went above the sand (radians, whichever way), whether one was
   seen diving or under once it had started a lap above the sand, and how it ended. */
function follow(s, {move = STILL, guard = 60} = {}) {
  const round = [0, 0], events = [];
  let hid = false;
  for (let i = 0; i < ticksFor(guard) && s.beacon && !s.end; i++) {
    const was = s, r = ticks(s, 1, move);
    s = r.state; events.push(...r.events);
    was.worms.forEach((w, j) => {
      const n = s.worms[j], g = was.beacon.circle;
      if (!w.laps || !n || w.dive !== 'up') return;
      if (n.dive !== 'up') hid = true;
      round[j] += w.laps.turn * Math.atan2(Math.sin(at(n, g) - at(w, g)), Math.cos(at(n, g) - at(w, g)));
    });
  }
  return {state: s, events, round, hid, by: (events.find(e => e.type === 'deviceEnded') || {}).by, eater: (events.find(e => e.type === 'deviceSwallowed') || {}).worm};
}
const at = (p, g) => Math.atan2(p.y - g.y, p.x - g.x);
/* A second worm beside the first, a copy of it set down elsewhere. */
const secondAt = (s, x, y, fields = {}) => change(s, c => { c.worms[1] = {...c.worms[0], x, y, second: true, slow: c.tuning.worm2Slow, ...fields}; });

test('a worm circles it for its number of laps and only then swallows it; then it roams until it hears you again', () => {
  const laps = new Set();
  for (const seed of SEEDS) {
    // right beside it as you plant, or far off
    for (const [x, y] of [[180, 300 + T.wormR], [20, 600]]) {
      const r = follow(playerAt(wormAt(planted(seed, 180, 300), x, y, {diveT: 1e9}), 340, 620));
      assert.equal(r.by, 'swallowed', `seed ${seed}`);
      const n = r.round[0] / LAP;   // the last way in may add a part of a lap
      assert.ok(r.round[0] > FULL && n < MANY + 1, `seed ${seed}: ${n} laps`);
      laps.add(Math.floor(n + 0.1));
      assert.deepEqual(r.events.filter(e => e.type === 'deviceEnded'), [{type: 'deviceEnded', by: 'swallowed', x: 180, y: 300}]);
      assert.deepEqual([r.state.worms[0].state, r.state.worms[0].laps], ['roam', null]);
      const again = ticks(loud(r.state), 1);
      assert.equal(again.state.worms[0].state, 'hunt');
      assert.equal(again.events.filter(e => e.type === 'wormHunts').length, 1);
    }
  }
  assert.ok(FEW === MANY || laps.size > 1, 'picked at random for each');
});

test('the first worm to finish its laps eats it, and the other leaves in the middle of a lap', () => {
  let mid = 0;
  for (const seed of SEEDS) {
    const s = secondAt(wormAt(planted(seed, 180, 300), 180, 360, {diveT: 1e9}), 180, 230);
    const first = until(playerAt(s, 340, 620), x => !x.beacon || x.worms.some(w => w.laps && w.laps.left <= 0)).state;
    const done = first.worms.findIndex(w => w.laps.left <= 0), r = follow(first);
    assert.equal(r.eater, done, `seed ${seed}`);
    if (first.worms[1 - done].laps.left > 0) mid++;
    for (const w of r.state.worms) assert.deepEqual([w.state, w.laps], ['roam', null]);
  }
  assert.ok(mid > 0);
});

test('a worm that comes under the sand surfaces first, and none dives while it circles', () => {
  for (const seed of SEEDS) {
    const s = secondAt(wormAt(planted(seed, 180, 300), 180, 420, {dive: 'under', diveT: 1e9}), 180, 340, {dive: 'up', diveT: 0.2});
    const r = follow(playerAt(s, 20, 620));
    assert.equal(r.by, 'swallowed', `seed ${seed}`);
    assert.equal(r.hid, false, `seed ${seed}`);
    assert.ok(r.round[r.eater] > FULL, 'its laps were above the sand');
  }
});

test('it never runs out: it beats on for as long as no worm comes', () => {
  const s = planted(SEEDS[0], 180, 300, {wormRoam: 0, wormHunt: 0, wormHuntLoud: 0, wormAccel: 0, worm2At: 1e9});
  const r = ticks(playerAt(s, 340, 620), ticksFor(60));
  assert.ok(r.state.beacon && r.events.at(-1).type === 'deviceBeat');
  assert.equal(r.events.filter(e => e.type === 'deviceBeat').length, r.state.beacon.thumps);
});

test('wherever it is planted, against an edge, in a corner or right beside a rock, a worm does its laps and eats it', () => {
  for (const difficulty of ['easy', 'normal', 'hard']) SEEDS.forEach((seed, i) => {
    const s0 = carrying(calmRun(seed, {level: 7, difficulty})), m = T.playerR, {w, h} = s0, o = s0.rocks[i % s0.rocks.length];
    const beside = [0, 1, 2, 3].map(k => { const a = i + k * LAP / 4, d = o.r + 1 + 5 * k; return [o.x + Math.cos(a) * d, o.y + Math.sin(a) * d]; });
    const places = [[m, m], [w - m, h - m], [m, h - m], [m, h / 2], [w / 2, h - m], ...beside];
    for (const [x, y] of places) {
      if (S.rockAt(s0, x, y)) continue;
      const p = play(playerAt(s0, x, y), {type: 'plant'}).state;
      // you hide on a rock, well off or not, where no worm can take you
      const r = follow(change(p, c => { const far = c.rocks.reduce((a, b) => dist(a, {x, y}) > dist(b, {x, y}) ? a : b); c.player.x = far.x; c.player.y = far.y; }));
      assert.equal(r.by, 'swallowed', `${difficulty}, seed ${seed}, at ${x | 0}, ${y | 0}`);
      assert.ok(r.round[r.eater] > FULL, `${difficulty}, seed ${seed}, at ${x | 0}, ${y | 0}: its laps`);
    }
  });
});

test('caught by the puddle in the middle of its laps, a worm stays stuck, then does them and eats the device', () => {
  let s = until(playerAt(wormAt(planted(SEEDS[0], 180, 300), 180, 360, {diveT: 1e9}), 340, 620), x => x.worms[0].laps && x.worms[0].laps.left < LAP).state;
  s = ticks(change(s, c => { c.puddle = {x: c.worms[0].x, y: c.worms[0].y, t: 1e9}; c.tuning.worm2At = 1e9; }), 1).state;
  assert.ok(s.worms[0].stuck > 0);
  assert.equal(s.worms[0].laps, null);
  const held = ticks(s, ticksFor(T.wormStuck / 2)).state;
  assert.deepEqual([held.worms[0].x, held.worms[0].y, !!held.beacon], [s.worms[0].x, s.worms[0].y, true]);
  const r = follow(held);
  assert.equal(r.by, 'swallowed');
  assert.ok(r.round[0] > FULL);
});

test('turning the phone in the middle of a lap, the worm still finishes and eats it', () => {
  for (const seed of SEEDS) {
    const s = until(playerAt(wormAt(planted(seed, 60, 400), 60, 460, {diveT: 1e9}), 340, 620), x => x.worms[0].laps && x.worms[0].laps.left < 1.5 * LAP).state;
    const n = S.step(s, {type: 'resize', w: s.h, h: s.w}).state, r = follow(playerAt(n, n.w - 20, n.h - 20));
    assert.equal(r.by, 'swallowed', `seed ${seed}`);
  }
});

test('turning the phone never leaves the device inside a rock, where no worm could eat it', () => {
  for (const seed of SEEDS) for (const flat of [false, true]) {
    let s0 = carrying(calmRun(seed, {level: 7}));
    if (flat) s0 = carrying(S.newRun(seed, {w: s0.h, h: s0.w}, {level: 7, tuning: {stormSpeed: 0}}));
    for (const o of s0.rocks) for (let k = 0; k < 4; k++) {
      const x = o.x + Math.cos(k * LAP / 4) * (o.r + 4), y = o.y + Math.sin(k * LAP / 4) * (o.r + 4);
      const s = play(playerAt(s0, x, y), {type: 'plant'}, {type: 'resize', w: s0.h, h: s0.w}).state, name = `seed ${seed}, ${flat}, side ${k}`;
      assert.ok(!S.rockAt(s, s.beacon.x, s.beacon.y), name);
      assert.equal(follow(playerAt(s, s.rocks[0].x, s.rocks[0].y)).by, 'swallowed', name);
    }
  }
});

test('climbing onto the worm that is about to eat it lets the device beat on, until that worm is back or another eats it', () => {
  let s = play(playerAt(carrying(noRocks(calmRun(SEEDS[0], {level: 10, tuning: {worm2At: 1e9}}))), 180, 300), {type: 'plant'}).state;
  s = until(playerAt(wormAt(s, 180, 360, {diveT: 1e9}), 340, 620), x => x.beacon.eater === 0).state;
  s = play(change(s, c => { c.player.x = c.worms[0].x + c.tuning.mountRange / 2; c.player.y = c.worms[0].y; c.noise = 0; }), {type: 'mount'}).state;
  assert.deepEqual([s.beacon.eater, s.worms[0].laps], [null, null]);
  s = ticks(s, 30).state;
  assert.ok(s.beacon);
  const r = follow(playerAt(play(s, {type: 'dismount'}).state, 340, 620));
  assert.equal(r.by, 'swallowed');
  assert.ok(r.round[0] > FULL, 'its laps start afresh');
});

test('the storm takes a beating device', () => {
  const s = change(planted(SEEDS[0], 180, 300), c => { c.storm = 300 + 1; c.player.y = c.h - T.playerR; });
  const r = ticks(s, 1);
  assert.equal(r.state.beacon, null);
  assert.deepEqual(r.events.find(e => e.type === 'deviceEnded'), {type: 'deviceEnded', by: 'storm', x: 180, y: 300});
});
