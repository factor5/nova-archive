/* The player's ship (README 4.10): Random picks one of the ten ships for each run from the run's seed, through the looks
   generator (scenes/ships.js), never from the rules' streams. How the ships look and their sizes are not tested. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SEEDS} from './helpers.js';
import {SHIPS, shipFor} from '../../scenes/ships.js';

const MANY = Array.from({length: 500}, (_, i) => i * 104729 - 2 ** 30);   // negative and positive seeds

test('there are ten ships, each named once', () => {
  assert.equal(SHIPS.length, 10);
  assert.equal(new Set(SHIPS).size, 10);
});

test('Random gives the same ship for the same seed', () => {
  for (const seed of SEEDS) assert.equal(shipFor(seed), shipFor(seed), `seed ${seed}`);
});

test('Random only ever gives one of the ten, and each of them for some seed', () => {
  const seen = new Set();
  for (const seed of [...SEEDS, ...MANY]) {
    const ship = shipFor(seed);
    assert.ok(SHIPS.includes(ship), `seed ${seed} gave ${ship}`);
    seen.add(ship);
  }
  assert.equal(seen.size, SHIPS.length, 'a ship that Random never picks');
});

test('the Ship setting offers Random, the default, then each of the ten by its key', () => {
  const game = JSON.parse(readFileSync(new URL('../../game.json', import.meta.url), 'utf8'));
  const row = game.settings.find(d => d.id === 'ship');
  assert.equal(row.default, 'random');
  assert.deepEqual(row.options.map(o => o[0]), ['random', ...SHIPS]);   // a key that differs would fall back to Random unseen
  for (const [key, name] of row.options) assert.equal(key, name.toLowerCase(), 'the banner shows the key in capitals: it must be the name');
});
