/* The enemies' looks (README 4.11): a run meets one of four design families, picked from the run's seed through the looks
   generator (scenes/enemies.js), never from the rules' streams. How the enemies look and their sizes are not tested. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {SEEDS} from './helpers.js';
import {FAMILIES, familyFor} from '../../scenes/enemies.js';
import {shipFor} from '../../scenes/ships.js';

const MANY = Array.from({length: 500}, (_, i) => i * 104729 - 2 ** 30);   // negative and positive seeds

test('there are four families, each named once', () => {
  assert.equal(FAMILIES.length, 4);
  assert.equal(new Set(FAMILIES).size, 4);
});

test('a seed always meets the same family', () => {
  for (const seed of SEEDS) assert.equal(familyFor(seed), familyFor(seed), `seed ${seed}`);
});

test('a seed only ever meets one of the four, and each of them for some seed', () => {
  const seen = new Set();
  for (const seed of [...SEEDS, ...MANY]) {
    const family = familyFor(seed);
    assert.ok(FAMILIES.includes(family), `seed ${seed} gave ${family}`);
    seen.add(family);
  }
  assert.equal(seen.size, FAMILIES.length, 'a family that no seed meets');
});

test('the family is its own pick, not tied to the ship Random flies', () => {
  // with its own salt, every family meets more than one ship (the same roll would pair each ship with one family)
  const ships = new Map();
  for (const seed of MANY) {
    const f = familyFor(seed);
    if (!ships.has(f)) ships.set(f, new Set());
    ships.get(f).add(shipFor(seed));
  }
  for (const [f, s] of ships) assert.ok(s.size > 1, `${f} only ever meets one ship`);
});
