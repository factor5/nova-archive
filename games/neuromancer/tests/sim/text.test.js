/* Every word exists: scenes/text.js has words for every key the simulation names (flavour lines, ICE types, ways to end), and
   every game-over heading has its tip in game.json. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {S} from './helpers.js';
import * as W from '../../scenes/text.js';

const {tips: TIPS, help: HELP} = JSON.parse(readFileSync(new URL('../../game.json', import.meta.url), 'utf8'));

test('a flavour line for every line the grid card can name', () => {
  assert.equal(W.LINES.length, S.LINES);
  for (const l of W.LINES) assert.ok(typeof l === 'string' && l.length);
});

test('a line for every ICE type a grid card can name', () => {
  assert.deepEqual(Object.keys(W.NEWS), Object.keys(S.NEWS));
});

test('a game-over heading for every way a run ends, each with its tip', () => {
  assert.deepEqual(Object.keys(W.ENDED), S.ENDS);
  for (const by of S.ENDS) assert.ok(TIPS[W.ENDED[by]], by);
});

test('How to play names the price of a lock in time as the rules have it', () => {
  assert.ok(HELP.some(h => h.includes(`${S.tuning.breakerPrice} seconds`)));
});
