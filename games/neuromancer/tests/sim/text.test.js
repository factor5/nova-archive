/* Every word exists: scenes/text.js has words for every key the simulation names (flavour lines, ICE types, ways to end), and
   every game-over heading has its tip in game.json. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {S} from './helpers.js';
import * as W from '../../scenes/text.js';
import {THINGS} from '../../whatiswhat.js';

const {tips: TIPS, help, helpMore} = JSON.parse(readFileSync(new URL('../../game.json', import.meta.url), 'utf8')), HELP = [...help, ...helpMore];

const at = thing => THINGS.findIndex(([id]) => id === thing);

test('a flavour line for every line the grid card can name', () => {
  assert.equal(W.LINES.length, S.LINES);
  for (const l of W.LINES) assert.ok(typeof l === 'string' && l.length);
});

test('a line for every ICE type a grid card can name', () => {
  assert.deepEqual(Object.keys(W.NEWS), Object.keys(S.NEWS));
});

test('words for every special rule, on the grid card and in How to play', () => {
  assert.deepEqual(Object.keys(W.SPECIAL), [...new Set(Object.values(S.SPECIALS))]);
  for (const words of Object.values(W.SPECIAL)) for (const part of ['news', 'name', 'help']) assert.ok(words[part], part);
});

test('a game-over heading for every way a run ends, each with its tip', () => {
  assert.deepEqual(Object.keys(W.ENDED), S.ENDS);
  for (const by of S.ENDS) assert.ok(TIPS[W.ENDED[by]], by);
});

test('How to play names the price of a lock, and of a set tile, in time as the rules have it', () => {
  assert.ok(W.SPECIAL.brittle.help.includes(`${S.tuning.breakerPrice} seconds`));
  assert.ok(HELP[at('lock')].includes(`${S.tuning.breakerPrice} seconds`));
});

test('How to play has words for every thing it names, in the same order', () => {
  assert.equal(HELP.length, THINGS.length);
  for (const [thing, word] of Object.entries({line: 'line', core: 'core', clock: 'clock', lock: 'locked', shard: 'shard', black: 'black ICE', frost: 'Frost'})) assert.ok(HELP[at(thing)].includes(word), thing);
});

test('How to play says how icebreakers are won and how many there can be, as the rules have it', () => {
  const {breakersStart, breakersMax, clockMax, breakerPrice} = S.tuning, words = HELP[at('breakers')];
  for (const part of [`While you hold ${breakersMax}`, `start with ${breakersStart}`, `hold ${breakersMax}`, 'shards', `${clockMax} seconds`, `every ${breakerPrice} seconds`]) assert.ok(words.includes(part), part);
});
