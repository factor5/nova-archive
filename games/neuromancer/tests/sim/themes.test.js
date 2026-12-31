/* The themes the player can choose from (README 11.4): those the setting offers are those that exist, and each is whole. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {THEMES} from '../../scenes/themes.js';
import {starter} from '../theme-starter/index.js';

const {settings} = JSON.parse(readFileSync(new URL('../../game.json', import.meta.url), 'utf8'));

test('the Theme setting offers exactly the themes that exist', () => {
  assert.deepEqual(settings.find(s => s.id === 'theme').options.map(([id]) => id), Object.keys(THEMES));
});

test('every theme, and the starter new ones are copied from, has what the shared base asks of it', () => {
  for (const [id, t] of Object.entries({...THEMES, starter})) {
    assert.equal(t.shard?.length, 3, `${id}: the shard's colour`);
    assert.ok(t.parts.length, id);
    for (const part of ['up', 'turn', 'down']) assert.ok(t.turn[part] > 0, `${id}: ${part}`);
    assert.deepEqual([typeof t.sheets, typeof t.scene], ['function', 'function'], id);
  }
});

/* Only that the file is there: whether it still shows the theme as it is, nobody can tell but by looking (README 11.9). */
test('every theme has its icon for the Theme row', () => {
  for (const id of Object.keys(THEMES)) assert.ok(existsSync(new URL(`../../icons/${id}.webp`, import.meta.url)), `no icon for ${id}: node games/neuromancer/tests/theme-viewer/icons.mjs ${id}`);
});
