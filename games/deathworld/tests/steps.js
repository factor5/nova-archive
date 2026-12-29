// Steps for games/deathworld/tests/deathworld.feature (Deadly Zone), in the game-deathworld project only. Shared helpers and steps
// (playing, turning the phone, the game buttons) come from tests/steps/games.js. window.__gameState() returns
// {t, shown, creatures}: shown is the map's place on the page, {x, y, width, height, turned}; creatures lists {id, species, count,
// mood, state, goal, x, y}, x and y in the map's units (sim/map.js). The key is HTML (.dzkey) with a canvas for
// each picture.
import { expect } from '@playwright/test';
import { Given } from '../../../tests/fixtures.js';
import { startPlaying, state, tick, waitGame } from '../../../tests/steps/games.js';
import { MAP } from '../sim/map.js';

const key = env => env.page.locator('#gLayer .dzkey');

Given(/^the whole map is on the screen beside or above its key$/, async ({ env }) => {
  expect(await waitGame(env, () => !!window.__gameState().shown), 'the map is drawn').toBe(true);
  const { shown: m } = await state(env), stage = await env.page.locator('#gCanvas').boundingBox(), k = await key(env).boundingBox();
  const info = JSON.stringify({ m, stage, k });
  expect(m.x >= stage.x - 1 && m.y >= stage.y - 1 && m.x + m.width <= stage.x + stage.width + 1 && m.y + m.height <= stage.y + stage.height + 1, info).toBe(true);
  expect(m.y + m.height <= k.y + 1 || m.x + m.width <= k.x + 1, info).toBe(true);
  for (const li of await key(env).locator('li').all()) await expect(li).toBeInViewport({ ratio: 0.99 });
});

/** The pictures are cut out of the painted map: one of a single colour means that nothing was painted there. */
Given(/^the key has a picture for "([^"]+)"$/, async ({ env }, names) => {
  await expect(key(env).locator('li')).toHaveText(names.split(', '));
  const colours = await key(env).locator('canvas').evaluateAll(all => all.map(cv =>
    new Set(new Uint32Array(cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data.buffer)).size));
  for (const n of colours) expect(n, JSON.stringify(colours)).toBeGreaterThan(20);
});

Given(/^the map (stands upright|lies on its side)$/, async ({ env }, how) => {
  const turned = how === 'lies on its side';
  expect(await waitGame(env, turned => window.__gameState().shown?.turned === turned, turned), how).toBe(true);
  const { shown: m } = await state(env);
  expect(m.width > m.height, JSON.stringify(m)).toBe(turned);
});

/** Faster than usual: every drawn frame costs real time in the test browser, and the creatures need a while to meet. */
Given(/^I am watching the creatures of "([^"]+)"$/, async ({ env }, game) => { await startPlaying(env, game, 6); });

/** A small picture of the page round a point of the map. */
async function pictureAt(env, { x, y }) {
  const { shown: m } = await state(env), k = Math.min(m.width, m.height) / MAP.width;
  const [px, py] = m.turned ? [m.x + y * k, m.y + m.height - x * k] : [m.x + x * k, m.y + y * k];
  return env.page.screenshot({ clip: { x: px - 6, y: py - 6, width: 12, height: 12 } });
}
/** A creature well inside the map is drawn at its place: the picture there changes once it has walked on. */
async function shows(env, species) {
  const inside = ({ species, w, h }) => window.__gameState().creatures.find(c => c.species === species && c.x > 25 && c.y > 25 && c.x < w - 25 && c.y < h - 25);
  const arg = { species, w: MAP.width, h: MAP.height };
  expect(await waitGame(env, inside, arg), `${species} on the map`).toBe(true);
  const c = await env.page.evaluate(inside, arg), there = await pictureAt(env, c);
  expect(await waitGame(env, c => window.__gameState().creatures.every(o => Math.hypot(o.x - c.x, o.y - c.y) > 30), c), 'it walks on').toBe(true);
  expect((await pictureAt(env, c)).equals(there), `${species} drawn at ${c.x}, ${c.y}`).toBe(false);
}
Given(/^a herd of Grazers walks over the map$/, async ({ env }) => { await shows(env, 'grazers'); });
Given(/^a creature shows where the game says it is$/, async ({ env }) => {
  await tick(env, 100);   // a frame of the turned map
  await shows(env, (await state(env)).creatures[0].species);
});

Given(/^a Hunter comes in and a herd runs from it, alarmed$/, async ({ env }) => {
  const runs = () => { const all = window.__gameState().creatures; return all.some(c => c.species === 'hunter') && all.some(c => c.species === 'grazers' && c.state === 'fleeing' && c.mood === 'alarmed'); };
  expect(await waitGame(env, runs), JSON.stringify(await state(env))).toBe(true);
});
