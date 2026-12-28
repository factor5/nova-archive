/* The themes the player can choose from (README 11.4): those the setting offers are those that exist, and each is whole. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {THEMES} from '../../scenes/themes.js';
import {starter} from '../theme-starter/index.js';

const {settings} = JSON.parse(readFileSync(new URL('../../game.json', import.meta.url), 'utf8'));

test('the Theme setting offers exactly the themes that exist', () => {
  assert.deepEqual(settings.find(s => s.id === 'theme').options.map(([id]) => id), Object.keys(THEMES));
});

test('every theme, and the starter new ones are copied from, has what the shared base and the Theme row ask of it', () => {
  for (const [id, t] of Object.entries({...THEMES, starter})) {
    assert.ok(t.strip.length && t.parts.length, id);
    for (const part of ['up', 'turn', 'down']) assert.ok(t.turn[part] > 0, `${id}: ${part}`);
    assert.deepEqual([typeof t.sheets, typeof t.scene], ['function', 'function'], id);
  }
});
