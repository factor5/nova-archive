/* Invariants (README 12.7), played by a seeded spice seeker over 20 seeds, two starting at each level 1 to 10, and checked after every
   tick: the state round-trips through JSON and step never changes the state it is given; canDo agrees with step for every action;
   the mode is valid; level, score and the run's time never go down; you stay in bounds; at most two worms, the second only from
   level 7; nothing a level has not reached yet (flask 6, device 7, patch 8, vision 9, ride 10); nothing moves in the card; the storm
   never past its start; riding, you are on the ridden worm; routes only during a vision. The same seed and actions give the same run.
   A run is capped by ticks and need not end. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, AREA, dist} from './helpers.js';
import {stream} from '../../sim/rng.js';

const CAP = Math.round(90 / S.TICK);            // ticks per run
const RETHINK = Math.round(0.5 / S.TICK);       // the seeker picks a new speed and detour every half second
const ACTIONS = ['pour', 'plant', 'mount', 'dismount', 'goOn'].map(type => ({type}));
const startLevel = i => 1 + Math.floor(i / 2);

/* The seeker: its own stream, outside the simulation. It heads for the nearest spice or patch piece at a random speed, mostly inside
   the silent ring and now and then running or standing still (so it can fall silent and ride), with a random detour; a worm hunting
   it sends it to the nearest rock, and a surfaced worm close by makes it step away quietly; while
   the device beats no worm hears it, so it runs for spice. It takes any action canDo allows with
   some chance and goes on from the card. Even so its runs end before a level's target (a quiet walker loses to the storm, a loud one
   to the worm), so the card's rules are checked in levels.test.js. */
function playRun(seed, level, check) {
  let s = S.newRun(seed, AREA, {level});
  const me = stream({rng: (seed ^ 0x9e3779b9) >>> 0}, 'rng');
  const log = [];
  let amount = 0, detour = 0;
  const go = a => { s = check(s, a); log.push(a); };
  const toward = (g, amt, off = 0) => {
    const ang = Math.atan2(g.y - s.player.y, g.x - s.player.x) + off;
    return {x: Math.cos(ang), y: Math.sin(ang), amount: amt};
  };
  const nearest = list => list.reduce((a, b) => dist(a, s.player) < dist(b, s.player) ? a : b);
  while (!s.end && s.tick < CAP) {
    for (const a of ACTIONS) if (!s.end && S.canDo(s, a) && me.float() < (a.type === 'goOn' ? 0.05 : 0.02)) go(a);
    if (s.end) break;
    const q = s.tuning.quietBelow;
    if (s.tick % RETHINK === 0) {
      const r = me.float();
      amount = r < 0.15 ? 0 : r < 0.85 ? me.range(0.2, 0.95) * q : me.range(q, 1);
      detour = me.range(-1.2, 1.2);
    }
    const up = s.worms.filter(w => w.dive === 'up' && !w.stuck);
    const hunted = !s.beacon && up.some(w => w.state === 'hunt' && dist(w, s.player) < 150);
    const close = up.filter(w => dist(w, s.player) < 110);
    const goals = [...s.spice, ...(s.patch ? s.patch.pieces : [])];
    let move = {x: 0, y: 0, amount: 0};
    if (s.mode !== 'play' || s.ride) move = goals.length && amount > 0 ? toward(nearest(goals), amount, detour) : move;
    else if (hunted && s.rocks.length) move = S.onRock(s) ? move : toward(nearest(s.rocks), Math.max(amount, 0.3));
    else if (close.length && !S.onRock(s)) { const w = nearest(close); move = toward({x: 2 * s.player.x - w.x, y: 2 * s.player.y - w.y}, q * 0.9); }
    else if (goals.length && s.beacon) move = toward(nearest(goals), 1);
    else if (goals.length && amount > 0) move = toward(nearest(goals), amount, detour);
    go({type: 'tick', move});
  }
  return {log, last: s};
}

const still = s => JSON.stringify({p: s.player, w: s.worms, st: s.storm, t: s.t, sp: s.spice, n: s.noise});

function checked(prev, a) {
  const before = JSON.stringify(prev);
  for (const b of ACTIONS) {
    let threw = false;
    try { S.step(prev, b); } catch { threw = true; }
    assert.equal(threw, !S.canDo(prev, b), `canDo agrees with step for ${b.type}`);
  }
  const {state: s} = S.step(prev, a);
  assert.equal(JSON.stringify(prev), before, 'step changed the state it was given');
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s, 'JSON round-trip');
  assert.ok(S.MODES.includes(s.mode), 'a valid mode');
  assert.ok(s.level >= prev.level && s.score >= prev.score && s.t >= prev.t, 'level, score and time never go down');
  const p = s.player, C = s.tuning;
  assert.ok(p.x >= C.playerR && p.x <= s.w - C.playerR && p.y >= C.playerR && p.y <= s.h - C.playerR, 'you in bounds');
  assert.ok(s.worms.length >= 1 && s.worms.length <= 2, 'one or two worms');
  if (s.worms.length === 2) assert.ok(S.hasTwo(s), 'the second worm only from level 7');
  if (!S.hasWater(s)) assert.ok(!s.flask && !s.carried && !s.puddle, 'no water before level 6');
  if (!S.hasDevice(s)) assert.ok(!s.device && !s.carriedDevice && !s.beacon, 'no device before level 7');
  if (!S.hasPatch(s)) assert.ok(!s.patch && s.patchT === null, 'no patch before level 8');
  if (!S.hasVisions(s)) assert.equal(s.vision, null, 'no vision before level 9');
  if (!S.hasRide(s)) assert.equal(s.ride, null, 'no ride before level 10');
  if (prev.mode === 'card' && s.mode === 'card') assert.equal(still(s), still(prev), 'nothing moves in the card');
  assert.equal(s.card !== null, s.mode === 'card', 'a card only in the card mode');
  assert.ok(s.storm >= C.stormStart, 'the storm never past its start');
  if (s.ride) assert.ok(dist(p, s.worms[s.ride.worm]) <= C.playerR, 'riding, you are on the ridden worm');
  if (s.vision) assert.ok(Array.isArray(s.vision.paths) && s.mode === 'play', 'routes only during a vision');
  return s;
}

test('invariants hold after every tick of the spice seeker, from every starting level', () => {
  const seen = new Set();
  SEEDS.forEach((seed, i) => {
    const {log, last} = playRun(seed, startLevel(i), (s, a) => {
      const n = checked(s, a);
      if (n.vision) seen.add('vision');
      if (n.ride) seen.add('ride');
      if (n.worms.length === 2) seen.add('two worms');
      return n;
    });
    assert.ok(log.length > 0 && (last.end || last.tick >= CAP));
  });
  // the seeker reaches the rules it is meant to exercise
  assert.deepEqual([...seen].sort(), ['ride', 'two worms', 'vision']);
});

test('the same seed and actions give the same run', () => {
  for (const i of [0, 9, 15, 19]) {
    const {log, last} = playRun(SEEDS[i], startLevel(i), (s, a) => S.step(s, a).state);
    let s = S.newRun(SEEDS[i], AREA, {level: startLevel(i)});
    for (const a of log) s = S.step(s, a).state;
    assert.deepEqual(s, last);
  }
});
