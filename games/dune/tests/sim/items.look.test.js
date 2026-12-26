/* How the flask, the water and the device look as they come and go (README 10.14), logic only: the device's ring on its rock; what lies
   there glints and is picked up with a puff and a sparkle; pouring falls as drops; the damp patch stays under a stuck worm and goes as
   it breaks free; every thump sends out a ring and the stake sinks deeper; run out, it leaves a dent that goes; the phone turned; a new
   level; reduced motion. Events reach the scenes a frame after the state they came with, and are lost if you pause in between, so runs are followed all three ways. No tuned
   numbers, colours or timings. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {itemLook} from '../../scenes/items.js';
import {looks} from '../../scenes/look.js';
import {C as LOOK} from '../../tuning.js';
import {S, T, SEEDS, calmRun, change, wormsAside, noRocks, playerAt, ticks, ticksFor, play} from './helpers.js';

const fresh = () => itemLook(looks(5), LOOK);
const LATE = [false, true];             // the events with their state, or a frame after it (as in the game)
const WAYS = [...LATE, 'lost'];         // or never, as when you pause in between: how a thing ends must still show

/* Follow a run from s, doing the action first (if any), tick by tick with the player still, until stop(state, look) or for some seconds. */
function follow(k, s, {action, seconds = 3, still = false, late = false, stop = () => false, each = () => {}} = {}) {
  let waiting = [], out;
  const show = r => {
    out = k.update(r.state, late === 'lost' ? [] : late ? waiting : r.events, still);
    waiting = r.events;
    each(out, r.state, r.events);
  };
  show({state: s, events: []});
  if (action) { const r = play(s, {type: action}); s = r.state; show(r); }
  for (let i = 0; i < ticksFor(seconds) && !s.end && !stop(s, out); i++) { const r = ticks(s, 1); s = r.state; show(r); }
  return {k: out, s};
}
/* On open sand with the worms held aside, carrying the water or the device. */
const open = (level, fields = {}, tuning = {}) => change(noRocks(wormsAside(calmRun(SEEDS[0], {level, tuning}))), c => Object.assign(c, {flask: null, device: null}, fields));
const withWater = tuning => open(6, {carried: true}, tuning);
const withDevice = tuning => open(7, {carriedDevice: true}, tuning);
/* The first worm set down in the puddle, free to be caught, and you far off, so it does not take you once it is free. */
const wormIn = s => change(s, c => { Object.assign(c.worms[0], {x: c.puddle.x, y: c.puddle.y, stuck: 0, dive: 'up', diveT: 1e9}); Object.assign(c.player, {x: T.playerR, y: c.h - T.playerR}); });
const kinds = (l, k) => l.bits.filter(b => b.kind === k).length;

test('while the device lies on its rock a soft ring spreads from it, again and again; picked up, the ring goes', () => {
  const s = wormsAside(calmRun(SEEDS[0], {level: 7})), k = fresh(), seen = [];
  const a = follow(k, s, {seconds: LOOK.rockRing * 2.5, each: l => seen.push(l.device.ring)});
  assert.ok(seen.every(r => r >= 0 && r <= 1));
  assert.ok(seen.filter((r, i) => i && r < seen[i - 1]).length >= 2, 'it starts again');
  assert.deepEqual([a.k.device.x, a.k.device.y], [s.device.x, s.device.y]);
  const r = ticks(playerAt(a.s, s.device.x, s.device.y), 1);
  assert.equal(k.update(r.state, r.events, false).device, null);
});

test('the flask and the device each glint now and then', () => {
  const s = change(wormsAside(calmRun(SEEDS[0], {level: 7})), c => { c.flask = {x: 60, y: 300}; }), at = {flask: 0, device: 0};
  const {k} = follow(fresh(), s, {seconds: LOOK.itemGlintEvery[1] * 2, each: l => { for (const n of ['flask', 'device']) if (l[n].glintAt !== null) at[n]++; }});
  assert.ok(at.flask > 0 && at.device > 0 && k.glints >= 2);
});

test('picked up, each leaves a small puff and a sparkle where it lay; the storm taking one leaves neither', () => {
  for (const [level, name] of [[6, 'flask'], [7, 'device']]) {
    const s = wormsAside(calmRun(SEEDS[0], {level})), p = s[name], k = fresh();
    k.update(s, [], false);
    const r = ticks(playerAt(s, p.x, p.y), 1), out = k.update(r.state, r.events, false);
    assert.ok(kinds(out, 'puff') > 0 && kinds(out, 'sparkle') > 0, name);
    const l = fresh();
    l.update(s, [], false);
    assert.equal(l.update(change(s, c => { c[name] = null; c.storm = p.y + 1; }), [], false).bits.length, 0, name);
  }
});

test('the pickup that comes with the vision card throws nothing up (the clock has stopped)', () => {
  const s = change(wormsAside(calmRun(SEEDS[0], {level: 6, tuning: {targets: [1]}})), c => { c.player = {...c.player, x: c.flask.x, y: c.flask.y}; c.spice[0] = {...c.flask}; }), k = fresh();
  k.update(s, [], false);
  const r = ticks(s, 1);
  assert.equal(r.state.mode, 'card');
  assert.ok(r.events.some(e => e.type === 'flaskTaken'));
  assert.equal(k.update(r.state, r.events, false).bits.length, 0);
});

test('poured, the water falls as drops once and spreads; a puddle already there just lies there', () => {
  for (const late of LATE) {
    let most = 0;
    const {k, s} = follow(fresh(), withWater(), {action: 'pour', seconds: LOOK.pourLast * 3, late, each: l => { most = Math.max(most, kinds(l, 'drop')); }});
    assert.ok(most > 0);
    assert.deepEqual([k.pours, kinds(k, 'drop'), k.puddle.phase], [1, 0, 'water']);
    const l = fresh().update(s, [], false);
    assert.deepEqual([l.pours, l.bits.length, l.puddle.phase], [0, 0, 'water']);
  }
});

test('the puddle dries, rippling now and then, and its damp patch fades out at the end', () => {
  const dry = [];
  let ripples = 0, fading = false;
  const {k, s} = follow(fresh(), withWater(), {action: 'pour', seconds: T.puddleLast + LOOK.dampOut + 1, each: (l, st) => {
    if (st.puddle) dry.push(l.puddle.dry);
    if (l.puddle && l.puddle.ripple) ripples++;
    if (!st.puddle && l.puddle && l.puddle.phase === 'fading') fading = true;
  }});
  assert.ok(dry.every((d, i) => d >= 0 && d <= 1 && (!i || d >= dry[i - 1])) && dry[dry.length - 1] > dry[0]);
  assert.ok(ripples > 0 && fading);
  assert.deepEqual([s.puddle, k.puddle], [null, null]);
});

test('a worm falls in: the damp patch stays under it while it is stuck, and fades once it breaks free', () => {
  for (const late of WAYS) {
    const k = fresh(), at = play(withWater(), {type: 'pour'}).state.puddle;
    let s = wormIn(follow(k, withWater(), {action: 'pour', seconds: 1}).s), stuck = 0, after = false;
    const end = follow(k, s, {seconds: T.wormStuck + LOOK.dampOut + 1, late, each: (l, st) => {
      if (st.worms[0].stuck > 0) { stuck++; assert.ok(l.puddle, 'still there'); assert.equal(l.puddle.phase, 'worm'); assert.deepEqual([l.puddle.x, l.puddle.y], [at.x, at.y]); }
      else if (stuck && l.puddle) after = l.puddle.phase === 'fading';
    }});
    assert.ok(stuck > 1 && after);
    assert.equal(end.k.puddle, null);
  }
});

test('water poured under a worm, gone before it was ever drawn, still falls as drops and leaves its damp patch', () => {
  for (const late of LATE) {
    const k = fresh(), s = withWater();
    k.update(s, [], false);
    const a = play(s, {type: 'pour'}), b = ticks(wormIn(a.state), 1), events = [...a.events, ...b.events];
    assert.equal(b.state.puddle, null);
    if (late) k.update(b.state, [], false);
    const out = k.update(late ? ticks(b.state, 1).state : b.state, events, false);
    assert.deepEqual([out.puddle.phase, out.pours], ['worm', 1]);
    assert.ok(kinds(out, 'drop') > 0);
  }
});

test('planted, every thump sends out one ring with sand thrown up, the cap hammers, and the stake only ever sinks', () => {
  for (const late of LATE) {
    let beats = 0;
    const lifts = new Set(), deep = [];
    const {k} = follow(fresh(), withDevice(), {action: 'plant', seconds: T.deviceBeat / 2, late, each: (l, s, events) => {
      beats += events.filter(e => e.type === 'deviceBeat').length;
      if (s.beacon) { lifts.add(l.stake.lift); deep.push(l.stake.deep); }
    }});
    assert.ok(beats > 2 && beats - k.thumps <= (late ? 1 : 0), `${k.thumps} rings, ${beats} thumps`);
    assert.ok(k.waves.length > 0 && kinds(k, 'puff') > 0 && lifts.size > 2);
    assert.ok(deep.every((d, i) => !i || d >= deep[i - 1]) && deep[deep.length - 1] > deep[0]);
  }
});

test('its last thumps are weaker', () => {
  const power = [];
  follow(fresh(), withDevice(), {action: 'plant', seconds: T.deviceBeat + 1, each: l => { for (const w of l.waves) if (!power.includes(w)) power.push(w); }});
  assert.ok(power.length > 2 && power[power.length - 1].power < power[0].power);
});

test('run out, it sinks out of sight without ever blinking, leaves a dent, and that goes too', () => {
  for (const late of WAYS) {
    let dent = false;
    const {k} = follow(fresh(), withDevice(), {action: 'plant', seconds: T.deviceBeat + LOOK.sinkLast + LOOK.dentStay + LOOK.dentFade + 1, late, each: (l, s) => {
      if (s.beacon) return;
      if (l.gone && !l.stake) dent = true;
      if (!dent && s.device === null && s.t > 1 && !l.stake) assert.fail('neither the stake nor the dent shows');
    }});
    assert.ok(dent);
    assert.deepEqual([k.stake, k.gone], [null, null]);
  }
});

test('swallowed or taken by the storm it leaves no dent', () => {
  for (const late of WAYS) for (const by of ['swallowed', 'storm']) {
    const k = fresh(), {s} = follow(k, withDevice(), {action: 'plant', seconds: 1, late});
    const near = change(s, c => {
      if (by === 'storm') { c.storm = c.beacon.y + 1; c.player.y = c.h - T.playerR; }
      else { Object.assign(c.worms[0], {x: c.beacon.x, y: c.beacon.y, stuck: 0, dive: 'up', diveT: 1e9}); c.player.y = c.h - T.playerR; }
    }), r = ticks(near, 1);
    assert.equal(r.events.find(e => e.type === 'deviceEnded').by, by);
    k.update(r.state, late ? [] : r.events, false);
    const out = k.update(ticks(r.state, 1).state, late === true ? r.events : [], false);
    assert.deepEqual([out.stake, out.gone], [null, null], by);
  }
});

test('turning the phone moves the damp patch, the rings and the dent with the sand; a new level clears them all', () => {
  const turn = s => S.step(s, {type: 'resize', w: s.h, h: s.w}).state;
  const near = (p, x, y) => assert.ok(Math.abs(p.x - x) < 1e-6 && Math.abs(p.y - y) < 1e-6, `${p.x}, ${p.y}`);
  const k = fresh(), {s} = follow(k, withWater(), {action: 'pour', seconds: 1}), p = {...s.puddle}, stuck = ticks(wormIn(s), 1);
  k.update(stuck.state, stuck.events, false);
  const a = k.update(turn(stuck.state), [], false);
  assert.equal(a.puddle.phase, 'worm');
  near(a.puddle, p.x * s.h / s.w, p.y * s.w / s.h);

  const l = fresh(), ended = follow(l, withDevice(), {action: 'plant', seconds: T.deviceBeat + 1, stop: (x, look) => look.gone && look.waves.length > 0}), g = {...ended.k.gone};
  const b = l.update(turn(ended.s), [], false);
  near(b.gone, g.x * s.h / s.w, g.y * s.w / s.h);
  near(b.waves[0], g.x * s.h / s.w, g.y * s.w / s.h);
  // turned between a thump and the frame its event comes: its ring still spreads from the device
  const m = fresh(), beat = follow(m, withDevice(), {action: 'plant', seconds: 1, late: true, stop: (x, look) => look.thumps > 0}).s, now = turn(beat);
  const ring = m.update(now, [{type: 'deviceBeat', x: beat.beacon.x, y: beat.beacon.y}], false).waves.at(-1);
  near(ring, now.beacon.x, now.beacon.y);
  const next = l.update({...ended.s, level: 8}, [], false);
  assert.deepEqual([next.gone, next.stake, next.puddle, next.waves.length, next.bits.length], [null, null, null, 0, 0]);
});

test('with reduced motion nothing flies, glints, ripples or hammers: the ring on the rock stands still, the puddle is whole at once, the stake sinks in steps, and each thump still has its ring', () => {
  const quiet = l => assert.deepEqual([l.bits.length, l.glints, l.pours, l.puddle ? l.puddle.ripple : null], [0, 0, 0, null]);
  const lying = wormsAside(calmRun(SEEDS[0], {level: 7})), rings = new Set();
  follow(fresh(), lying, {seconds: LOOK.itemGlintEvery[1] * 2, still: true, each: l => { quiet(l); rings.add(l.device.ring); }});
  assert.equal(rings.size, 1);
  follow(fresh(), withWater(), {action: 'pour', seconds: T.puddleLast + 1, still: true, each: (l, s) => { quiet(l); if (s.puddle) assert.equal(l.puddle.spread, 1); }});
  let beats = 0, deep = null;
  const {k} = follow(fresh(), withDevice(), {action: 'plant', seconds: T.deviceBeat + 0.5, still: true, each: (l, s, events) => {
    const beat = events.some(e => e.type === 'deviceBeat');
    quiet(l);
    if (beat) beats++;
    if (!s.beacon) { if (l.gone) assert.equal(l.stake, null, 'out of sight at once'); return; }
    assert.equal(l.stake.lift, 0);
    if (deep !== null && !beat) assert.equal(l.stake.deep, deep, 'only a thump drives it in');
    deep = l.stake.deep;
  }});
  assert.ok(beats > 2 && k.thumps === beats && k.gone);
});
