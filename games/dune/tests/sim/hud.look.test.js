/* The HUD's look state (scenes/hudlook.js, README 10.13): what shows and when, never sizes, colours or timings. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../../scenes/text.js';
import {hudLook} from '../../scenes/hudlook.js';
import {C as L} from '../../tuning.js';
import {S, calmRun, change, loud} from './helpers.js';

const LONG = 60;   // seconds: longer than any of the HUD's fades
const later = (s, seconds, fn = () => {}) => change(s, c => { c.t += seconds; fn(c); });
const labels = k => k.buttons.filter(b => b.label).map(b => b.id);

test('a button shows its word the first time it appears in a run, as long as it stays, and not again', () => {
  const s = calmRun(), hud = hudLook(L);
  assert.deepEqual(labels(hud.update(s, ['water'])), ['water']);
  assert.deepEqual(labels(hud.update(later(s, LONG), ['water', 'device'])), ['water', 'device']);
  assert.deepEqual(labels(hud.update(later(s, LONG), ['device'])), ['device']);
  assert.deepEqual(labels(hud.update(later(s, LONG), ['water', 'device'])), ['device']);
  assert.deepEqual(labels(hudLook(L).update(s, ['water'])), ['water'], 'a new run shows it again');
});

test('the item buttons glow only off rock, Ride pulses and Dismount is steady', () => {
  const s = calmRun(), rock = change(s, c => { c.rocks = [{x: c.player.x, y: c.player.y, r: 30}]; });
  assert.ok(S.onRock(rock));
  const glows = (state, ids, opts) => Object.fromEntries(hudLook(L, opts).update(state, ids).buttons.map(b => [b.id, b.glow]));
  const off = change(s, c => { c.rocks = []; });
  assert.ok(Object.values(glows(off, ['water', 'device', 'ride'])).every(g => g > 0));
  const on = glows(rock, ['water', 'device', 'ride']);
  assert.ok(!on.water && !on.device && on.ride > 0);
  const over = (id, opts) => new Set(Array.from({length: 20}, (_, i) => glows(later(off, i * 0.037), [id], opts)[id])).size;
  assert.ok(over('ride') > 1);
  assert.equal(over('ride', {still: true}), 1);
  assert.equal(over('dismount'), 1);
});

test('the gold shimmer crosses the count once a run, as you pass your best', () => {
  const s = calmRun(), hud = hudLook(L, {best: 3}), at = (score, t) => hud.update(later(s, t, c => { c.score = score; }), []);
  assert.equal(at(3, 1).shimmer, null);
  assert.notEqual(at(4, 2).shimmer, null);
  assert.equal(at(4, 2 + LONG).shimmer, null);
  assert.equal(at(5, 3 + LONG).shimmer, null);
  assert.equal(hud.look.shimmers, 1);
  for (const opts of [{best: 3, still: true}, {best: 0}]) {
    const none = hudLook(L, opts);
    none.update(later(s, 1, c => { c.score = 4; }), []);
    assert.equal(none.look.shimmers, 0, JSON.stringify(opts));
  }
});

test('the line under the meter fades to new words, but the warning shows at once', () => {
  const s = calmRun(), hud = hudLook(L), step = 0.01;
  hud.update(s, []);
  assert.equal(hud.look.words, W.STATUS.quiet);
  const hunted = later(s, step, c => { c.worms[0].state = 'hunt'; });
  assert.ok(hud.update(hunted, []).fade < 1 && hud.look.old === W.STATUS.quiet);
  assert.equal(hud.look.words, W.STATUS.searching);
  assert.equal(hud.update(later(loud(s), 2 * step), []).fade, 1);
  assert.equal(hud.look.words, W.STATUS.loud);
  assert.equal(hudLook(L).update(change(s, c => { c.level = 3; }), []).words, '', 'no "noise" from level 3');
});

test('the meter glows while the worm hears you, and its bars ripple only with motion', () => {
  const s = calmRun();
  for (const still of [false, true]) {
    const hud = hudLook(L, {still}), run = [0, 0.1, 0.2, 0.3].map(t => hud.update(later(loud(s), t), []).bars.join());
    assert.ok(hud.look.hot > 0);
    assert.equal(new Set(run).size > 1, !still);
    assert.equal(hud.update(later(s, LONG), []).hot, 0);
  }
});

test('the meter stays cool while no worm can hear your noise: the device draws them, or they are stuck in the water', () => {
  const s = loud(calmRun()), hot = fn => hudLook(L).update(change(s, fn), []).hot;
  assert.ok(hot(() => {}) > 0);
  assert.equal(hot(c => { c.beacon = {x: 1, y: 1, beat: 0, thumps: 0}; }), 0);
  assert.equal(hot(c => { c.worms[0].stuck = 1; }), 0);
});

test('a ripple goes out where the thumb lands, once for each time it lands; none with reduced motion', () => {
  const s = calmRun(), stick = {ox: 10, oy: 20, dx: 0, dy: 0};
  for (const still of [false, true]) {
    const hud = hudLook(L, {still});
    hud.update(s, []);
    hud.update(later(s, 0.01), [], stick);
    hud.update(later(s, 0.02), [], {...stick, ox: 90});
    assert.equal(hud.look.ripples, still ? 0 : 1);
    if (!still) assert.equal(hud.look.ripple.x, 10);
    assert.equal(hud.update(later(s, LONG), []).ripple, null);
  }
});
