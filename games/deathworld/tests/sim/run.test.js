/* A run from start to end, the drone, and the invariants (README 4.1, 4.5, 4.8). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, field, creature, vine, until, change, play, all, wave} from './helpers.js';
import {stream} from '../../sim/rng.js';

test('a wave ends without everything being killed', () => {
  const s = field(1, 'guard', c => { c.creatures = [creature('swarm', 0, false, 80), creature('predator', 1, false, 90)]; c.vines = [vine(2, false, 0.5)]; }, {late: false});
  const r = until(s, x => x.phase === 'between');
  assert.equal(r.state.phase, 'between');
  assert.ok(!r.events.some(e => e.type === 'killed'));
});

test('the run is won after the last wave, and lost when nobody is left', () => {
  const last = until(change(field(1, 'guard', c => { c.wave = S.WAVES - 1; c.people = 7; }, {late: false}), () => {}), () => false);
  assert.deepEqual(last.state.end, {won: true, people: 7});
  assert.equal(S.canDo(last.state, {type: 'tick'}), false);
  const fall = until(field(1, 'guard', c => { c.people = 1; Object.assign(c.gates[0], {wall: 0, broken: true}); c.creatures = [creature('predator', 0, true, 12)]; }), () => false);
  assert.deepEqual(fall.state.end, {won: false, people: 0});
  assert.equal(fall.state.history.length, 1, 'the final report has the wave it fell in');
});

test('the icons before a wave name the creatures and sides that come, and nothing else', () => {
  for (const seed of SEEDS) {
    const s = S.newRun(seed), f = S.forecast(s);
    for (let side = 0; side < 4; side++) for (const k of S.KINDS) assert.equal(f[side].includes(k), s.coming.some(c => c.side === side && c.kind === k));
  }
});

test('the seed decides the sides, and what the player does never changes them', () => {
  const sides = o => { let s = S.newRun(5); const got = []; while (!s.end && s.wave < 3) { got.push(s.sides[s.wave]); s = wave(s, o).state; } return got[1]; };
  assert.deepEqual(sides('kill'), sides('guard'));
  assert.ok(new Set(SEEDS.map(x => JSON.stringify(S.newRun(x).sides))).size > 1);
});

test('the drone goes where it is sent, comes back, and changes nothing but what is seen', () => {
  const go = send => {
    let s = play(all(S.newRun(9), 'kill'), {type: 'start'}).state;
    for (let i = 0; i < 20 / S.TICK; i++) { if (send && i % 60 === 0) s = play(s, {type: 'drone', x: -100 + i / 5, y: 90}).state; s = play(s, {type: 'tick'}).state; }
    return {...s, drones: null};
  };
  assert.deepEqual(go(true), go(false));
  const off = x => Math.hypot(x.drones[0].x - 150, x.drones[0].y - 20);
  const sent = until(play(S.newRun(9), {type: 'drone', x: 150, y: 20}).state, x => off(x) < T.drone.loop + 1, 10).state;
  assert.ok(off(sent) < T.drone.loop + 1);
  const later = until(sent, () => false, 1).state;
  assert.ok(off(later) < T.drone.loop + 2 && (later.drones[0].x !== sent.drones[0].x || later.drones[0].y !== sent.drones[0].y), 'it circles there');
  assert.equal(until(sent, x => !x.drones[0].to, T.drone.hold * 2).state.drones[0].to, null);
});

test('moods show near a lit gate and under the drone, nowhere else', () => {
  const c = {x: 0, y: -(S.WALL + 30)};
  const s = change(S.newRun(1), n => { n.drones.forEach(d => { d.x = 0; d.y = 300; }); });
  assert.equal(S.seen(s, c), true);
  const dark = change(s, n => { n.gates.forEach((g, i) => { g.lit = i === 2; }); });
  assert.equal(S.seen(dark, c), false);
  assert.equal(S.seen(change(dark, n => { n.drones[0].y = c.y; }), c), true);
});

/* A seeded player presses anything allowed; checked all the way. */
test('invariants hold for a player who presses everything, and every run ends', () => {
  for (const seed of SEEDS) {
    let s = S.newRun(seed), n = 0;
    const r = stream({rng: seed ^ 0x9e3779b9});
    const log = [];
    while (!s.end && n < 40000) {
      n++;
      const a = s.phase === 'between' && r.float() < 0.2 ? {type: 'start'} : r.float() < 0.03
        ? [{type: 'order', gate: r.int(0, 3), order: S.ORDERS[r.int(0, 3)]}, {type: 'light', gate: r.int(0, 3), on: r.float() < 0.6}, {type: 'repair', gate: r.int(0, 3)}, {type: 'drone', x: r.int(-300, 300), y: r.int(-300, 300)}][r.int(0, 3)]
        : {type: 'tick'};
      if (!S.canDo(s, a)) continue;
      const deep = n % 40 === 0, before = deep && JSON.stringify(s), prev = s;
      const out = S.step(s, a); s = out.state; log.push(a);
      if (deep) { assert.equal(JSON.stringify(prev), before, 'step changed its input'); assert.deepEqual(JSON.parse(JSON.stringify(s)), s); }
      for (const e of out.events) assert.ok(S.EVENT_TYPES.includes(e.type), e.type);
      assert.ok(s.defenders.filter(d => d.hp > 0).length <= Math.min(T.defender.most, s.people), 'only the living fight');
      assert.ok(s.people >= 0 && s.people <= prev.people && s.power >= 0 && s.power <= T.power.full && s.anger >= 0 && s.anger <= 1);
      assert.ok(s.gates.some(g => g.lit), 'a light is always on');
      assert.ok(s.gates.every(g => g.wall >= 0 && g.wall <= T.wall && g.broken === (g.wall === 0)));
    }
    assert.ok(s.end, `seed ${seed} ends`);
    let again = S.newRun(seed);
    for (const a of log) again = S.step(again, a).state;
    assert.deepEqual(again, s, 'the same seed and actions give the same run');
  }
});
