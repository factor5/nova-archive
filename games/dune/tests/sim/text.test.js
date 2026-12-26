/* Every word exists (README 12.7): the card's news for each level 2 to 10 and none for the others, a vision line after every level,
   the game-over words for each way to die, a status line under the noise meter for every state and a label for every button. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../../scenes/text.js';
import {status} from '../../scenes/hudlook.js';
import {buttonsFor} from '../../game.js';
import {S, T, calmRun, change} from './helpers.js';

test('the card names something new for every level that brings it, and nothing for the others', () => {
  for (let n = 1; n <= 14; n++) {
    assert.equal(!!W.newsFor(n), S.bringsNews(n), `level ${n}`);
  }
  assert.equal(new Set(Object.values(W.NEWS)).size, Object.keys(W.NEWS).length, 'each level its own news');
});

test('a vision line after every level, coming round again', () => {
  for (let n = 1; n <= 12; n++) assert.ok(W.lineAfter(n));
  assert.equal(W.lineAfter(1), W.lineAfter(1 + W.LINES.length));
});

test('game-over words for each way to die, and its detail line', () => {
  for (const by of S.DEATHS) assert.ok(W.DIED[by], by);
  assert.match(W.detail(3, 75.4, 1), /^Reached level 3 · 1:15 · 1 near miss$/);
  assert.match(W.detail(1, 9, 0), /^Reached level 1 · 0:09 · 0 near misses$/);
});

test('a line under the noise meter for every state, and a label for every button', () => {
  const s = calmRun();
  assert.equal(status(s), W.STATUS.quiet);
  assert.equal(status(change(s, x => { x.noise = 1; })), W.STATUS.loud);
  assert.equal(status(change(s, x => { x.worms[0].state = 'hunt'; })), W.STATUS.searching);
  assert.equal(status(change(s, x => { x.worms[0].dive = 'under'; })), W.STATUS.under);
  assert.equal(status(change(s, x => { x.worms[0].stuck = 1; })), W.STATUS.stuck);
  assert.equal(status(change(s, x => { x.beacon = {x: 1, y: 1, beat: 0, thumps: 0}; })), W.STATUS.device);
  assert.equal(status(change(s, x => { x.ride = {worm: 0, t: T.rideLast, warned: false}; })), W.STATUS.riding);
  assert.equal(status(change(s, x => { x.ride = {worm: 0, t: 0, warned: true}; })), W.STATUS.rideEnding);
  for (const id of ['water', 'device', 'ride', 'dismount']) assert.ok(W.BUTTONS[id], id);
});

test('the buttons: each item while carried, the water in the corner, only Dismount while riding', () => {
  const s = calmRun(), r = 28;
  assert.deepEqual(buttonsFor(s, 400, 700, r), []);
  const carrying = change(s, x => { x.carried = true; x.carriedDevice = true; });
  const both = buttonsFor(carrying, 400, 700, r, 'right');
  assert.deepEqual(both.map(b => b.id), ['water', 'device']);
  assert.ok(both[0].x > both[1].x && both.every(b => b.y === both[0].y && b.r === r));
  assert.ok(both.every(b => b.x > 200), 'right: in the right half');
  // the Buttons setting: on the left (the default) the row is mirrored, the water still in the corner
  const left = buttonsFor(carrying, 400, 700, r);
  assert.deepEqual(left.map(b => b.id), ['water', 'device']);
  assert.ok(left[0].x < left[1].x && left.every(b => b.x < 200), 'left: in the left half');
  left.forEach((b, i) => assert.equal(b.x, 400 - both[i].x));
  const riding = buttonsFor(change(s, x => { x.carried = true; x.ride = {worm: 0, t: 1, warned: false}; }), 400, 700, r);
  assert.deepEqual(riding.map(b => b.id), ['dismount']);
});
