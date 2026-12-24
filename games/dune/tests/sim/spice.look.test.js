/* How spice looks as it comes and goes (README 10.9), logic only: a piece that appears during play puffs, those lying there as a level
   starts do not; a pickup sends grains to the counter; a rich patch brings its blow and its stain, and both go with it; pieces glint;
   a new level clears what is flying; turning the phone brings nothing new; with reduced motion only the stain is left. No tuned
   numbers, colours or timings. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {spiceLook} from '../../scenes/spice.js';
import {looks} from '../../scenes/look.js';
import {C as LOOK} from '../../tuning.js';
import {S, T, calmRun, change, wormsAside, spiceUnderfoot, ticks, until, ticksFor} from './helpers.js';

const fresh = () => spiceLook(looks(5), LOOK);
/* Follow a run tick by tick with the player still until pred (or for some seconds); each(look, state) every tick. */
function follow(k, s, {seconds = 3, still = false, each = () => {}} = {}) {
  let out = k.update(s, [], still);
  for (let i = 0; i < ticksFor(seconds) && !s.end; i++) {
    const r = ticks(s, 1);
    s = r.state;
    each(out = k.update(s, r.events, still), s);
  }
  return {k: out, s};
}
const calm = (opts = {}) => wormsAside(calmRun(undefined, opts));
/* Level 8 with its patch due now, and nothing but the patch on the sand. */
const patchDue = () => change(calm({level: 8, tuning: {spiceCount: 0}}), c => { c.patchT = 0; });

test('spice lying there as a level starts does not puff; a piece that appears during play does, once', () => {
  const s = calm(), k = fresh(), start = k.update(s, [], false);
  assert.deepEqual([start.pieces.length, start.puffed, start.puffs.length], [T.spiceCount, 0, 0]);
  const taken = ticks(spiceUnderfoot(s), 1);
  k.update(taken.state, taken.events, false);
  const after = follow(k, taken.state, {seconds: T.respawn + 1}).k;
  assert.equal(after.puffed, 1);
  assert.equal(after.pieces.length, T.spiceCount);
});

test('a pickup sends a few grains to the counter, on foot and riding, and they arrive', () => {
  for (const ride of [false, true]) {
    const s = change(spiceUnderfoot(calm({level: 10})), c => {
      if (!ride) return;
      Object.assign(c.worms[0], {stuck: 0, x: c.player.x, y: c.player.y});
      c.ride = {worm: 0, t: T.rideLast, warned: false};
    });
    const k = fresh();
    k.update(s, [], false);
    const r = ticks(s, 1), out = k.update(r.state, r.events, false);
    assert.equal(r.state.score, 1, `riding ${ride}`);
    assert.ok(out.flown > 0 && out.fly.length === out.flown && out.sparks.length > 0, `riding ${ride}`);
    const far = k.update({...r.state, t: r.state.t + 10}, [], false);
    assert.deepEqual([far.fly.length, far.sparks.length, far.flown], [0, 0, out.flown]);
  }
});

test('the pickup that clears the level sends nothing (the card has stopped the clock), and a new level clears what still flies', () => {
  const s = spiceUnderfoot(calm({tuning: {targets: [1]}})), k = fresh();
  k.update(s, [], false);
  const r = ticks(s, 1);
  assert.equal(r.state.mode, 'card');
  assert.equal(k.update(r.state, r.events, false).flown, 0);

  const a = spiceUnderfoot(calm()), l = fresh();
  l.update(a, [], false);
  const b = ticks(a, 1);
  assert.ok(l.update(b.state, b.events, false).fly.length > 0);
  const next = l.update({...b.state, level: 2}, [], false);
  assert.deepEqual([next.fly.length, next.sparks.length, next.puffs.length, next.drift.length], [0, 0, 0, 0]);
});

test('a rich patch brings one blow and its stain; its grains blow off as it fades, and all of it is gone when the patch is', () => {
  const k = fresh(), seen = {blow: false, stain: false, drift: false};
  const out = follow(k, patchDue(), {seconds: T.patchLast + 5, each: (l, s) => {
    seen.blow ||= l.puffs.some(p => p.blow);
    if (s.patch) { seen.stain ||= !!l.stain; assert.ok(l.pieces.filter(p => p.rich).length === s.patch.pieces.length); }
    seen.drift ||= l.drift.length > 0;
  }});
  assert.deepEqual(seen, {blow: true, stain: true, drift: true});
  assert.equal(out.s.patch, null);
  assert.deepEqual([out.k.blows, out.k.stain, out.k.puffs.length, out.k.drift.length, out.k.pieces.length], [1, null, 0, 0, 0]);
  assert.equal(out.k.puffed, 0, 'the blow, not a puff for each piece');
});

test('a piece the storm takes goes under as it looked, half faded too; one you pick up does not', () => {
  const s = change(until(patchDue(), x => !!x.patch).state, c => { c.patch.t = LOOK.patchFade / 2; }), k = fresh(), q = s.patch.pieces[0];
  const {v, op} = k.update(s, [], false).pieces.find(p => p.x === q.x && p.y === q.y);
  assert.ok(op > 0 && op < 1);
  const out = k.update(change(s, c => { c.patch.pieces.shift(); c.storm = q.y + 1; }), [], false);
  assert.deepEqual(out.buried.map(p => [p.x, p.y, p.v, p.op]), [[q.x, q.y, v, op]]);

  const a = spiceUnderfoot(calm()), l = fresh();
  l.update(a, [], false);
  const b = ticks(a, 1);
  assert.equal(l.update(b.state, b.events, false).buried.length, 0);
});

test('each piece glints now and then, not all at one moment', () => {
  const starts = new Set();
  const {k} = follow(fresh(), calm(), {seconds: LOOK.spiceGlintEvery[1] * 2, each: l => { for (const p of l.pieces) if (p.glintAt !== null) starts.add(p.glintAt); }});
  assert.ok(k.glints >= T.spiceCount && starts.size > 1);
});

test('turning the phone moves the look with the sand and brings no puff, blow or new look', () => {
  const s = until(patchDue(), x => !!x.patch).state, k = fresh();
  const was = k.update(change(s, c => { c.spice = [{x: 100, y: 300}]; }), [], false);
  const v = was.pieces.map(p => p.v), before = [was.puffed, was.blows];
  const turned = S.step(change(s, c => { c.spice = [{x: 100, y: 300}]; }), {type: 'resize', w: s.h, h: s.w}).state;
  const now = k.update(turned, [], false);
  assert.deepEqual(now.pieces.map(p => p.v), v);
  assert.deepEqual([now.puffed, now.blows], before);
  assert.deepEqual(now.pieces.filter(p => !p.rich).map(p => [p.x, p.y]), turned.spice.map(p => [p.x, p.y]));
});

test('with reduced motion there are no puffs, grains, sparkle, glints or blow; the stain stays while the patch does', () => {
  let stain = false;
  const none = l => assert.deepEqual([l.puffs.length, l.fly.length, l.sparks.length, l.drift.length, l.glints, l.flown, l.puffed, l.blows], Array(8).fill(0));
  const k = fresh(), out = follow(k, patchDue(), {seconds: T.patchLast + 2, still: true, each: (l, s) => { none(l); if (s.patch) stain ||= !!l.stain; }});
  assert.ok(stain && out.k.stain === null);
  const s = spiceUnderfoot(calm()), l = fresh();
  l.update(s, [], true);
  const r = ticks(s, 1);
  none(l.update(r.state, r.events, true));
  follow(l, r.state, {seconds: LOOK.spiceGlintEvery[1] * 2, still: true, each: none});
});
