/* The themes the player can choose from (README 11.4): those the setting offers are those that exist, and each is whole. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {THEMES} from '../../scenes/themes.js';
import {starter} from '../theme-starter/index.js';

const {settings} = JSON.parse(readFileSync(new URL('../../game.json', import.meta.url), 'utf8'));

test('the Board setting offers exactly the themes that exist', () => {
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

/* board.js draws it on every second grid, from a picture of a fixed size: a part that runs past it would be cut off. */
test('every theme has a shard of its own, which fits its picture', async () => {
  const folders = [...Object.keys(THEMES).map(id => `../../scenes/${id}`), '../theme-starter'], EDGE = .3;
  for (const folder of folders) {
    const {shard} = await import(`${folder}/shard.js`), covered = (x, y) => { const o = {a: 0, h: 0}; shard(x, y, o); return o.a > 0; };
    assert.ok(covered(0, 0), `${folder}: nothing in its middle`);
    for (let k = -EDGE; k <= EDGE; k += .01) for (const [x, y] of [[k, EDGE], [k, -EDGE], [EDGE, k], [-EDGE, k]]) assert.ok(!covered(x, y), `${folder}: cut off at ${x}, ${y}`);
  }
});

/* Only that the file is there: whether it still shows the theme as it is, nobody can tell but by looking (README 11.9, 12.7). */
test('every theme has its pictures for How to play', () => {
  for (const id of Object.keys(THEMES)) assert.ok(existsSync(new URL(`../../help/${id}.webp`, import.meta.url)), `no pictures for ${id}: node games/neuromancer/tests/theme-viewer/help.mjs ${id}`);
});

test('every theme has its icon for the Board row', () => {
  for (const id of Object.keys(THEMES)) assert.ok(existsSync(new URL(`../../icons/${id}.webp`, import.meta.url)), `no icon for ${id}: node games/neuromancer/tests/theme-viewer/icons.mjs ${id}`);
});
