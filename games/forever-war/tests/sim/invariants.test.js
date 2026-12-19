/* Invariants (README 10.7), played by a scripted player over many seeds and checked after every tick (the JSON round-trip and
   the no-change check every DEEP-th tick, to keep the suite near 10 s): the state round-trips through JSON; step never changes
   the state it is given; the same seed and actions give the same run; armour stays between
   0 and its maximum; years and tour never go down; the player stays on the field; enemy ids are unique; no locked kind is on
   the field; the field is empty while the card, the choice or travel shows; the mode is valid. Every run must end before the cap. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, AREA} from './helpers.js';
import {stream} from '../../sim/rng.js';

const CAP_TOURS = 30;
const WANDER = Math.round(0.5 / S.TICK);   // a new direction and amount every half second
const DEEP = 10;                           // the costly checks run every this many ticks

/* A seeded wander: its own stream picks a direction and an amount every half second, and a random card at each choice. */
function playRun(seed, check) {
  let s = S.newRun(seed, AREA);
  const me = stream({rng: (seed ^ 0x9e3779b9) >>> 0});
  const log = [];
  let move = {x: 0, y: 0, amount: 0};
  while (!s.end && s.tour <= CAP_TOURS) {
    let a;
    if (s.mode === 'pick') a = {type: 'pick', card: me.int(0, 1)};
    else {
      if (s.tick % WANDER === 0) { const ang = me.float() * Math.PI * 2; move = {x: Math.cos(ang), y: Math.sin(ang), amount: me.float()}; }
      a = {type: 'tick', move};
    }
    const prev = s;
    s = check(prev, a);
    log.push(a);
  }
  return {log, last: s};
}

function checked(prev, a) {
  const deep = a.type !== 'tick' || prev.tick % DEEP === 0;
  const before = deep && JSON.stringify(prev);
  const {state: s} = S.step(prev, a);
  if (deep) {
    assert.equal(JSON.stringify(prev), before, 'step changed the state it was given');
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s, 'JSON round-trip');
  }
  assert.ok(S.MODES.includes(s.mode), 'a valid mode');
  assert.ok(s.player.armour >= 0 && s.player.armour <= T.armourMax, 'armour in range');
  assert.ok(s.years >= prev.years && s.tour >= prev.tour, 'years and tour never go down');
  const p = s.player;
  assert.ok(p.x >= T.playerR && p.x <= s.w - T.playerR && p.y >= T.playerR && p.y <= s.h - T.playerR, 'the player on the field');
  const ids = s.enemies.map(e => e.id);
  assert.equal(new Set(ids).size, ids.length, 'unique enemy ids');
  const open = ['basic', ...S.unlocked(s.years)];
  for (const e of s.enemies) assert.ok(open.includes(e.kind) || (e.kind === 'piece' && open.includes('splitter')), `locked ${e.kind}`);
  if (s.mode !== 'fight') assert.equal(s.enemies.length + s.shots.length + s.enemyShots.length + s.strikes.length, 0, 'an empty field off the fight');
  return s;
}

test('invariants hold after every tick, and every run ends', () => {
  for (const seed of SEEDS) {
    const {last} = playRun(seed, checked);
    assert.ok(last.end, `seed ${seed} still alive after ${CAP_TOURS} tours`);
  }
});

test('the same seed and actions give the same run', () => {
  for (const seed of SEEDS.slice(0, 5)) {
    const {log, last} = playRun(seed, (s, a) => S.step(s, a).state);
    let s = S.newRun(seed, AREA);
    for (const a of log) s = S.step(s, a).state;
    assert.deepEqual(s, last);
  }
});
