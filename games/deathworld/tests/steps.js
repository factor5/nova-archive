// Steps for games/deathworld/tests/deathworld.feature (Deadly Zone), in the game-deathworld project only. Shared helpers and steps
// (playing, turning the phone to landscape, the game buttons) come from tests/steps/games.js. window.__gameState() returns
// {t, shown}: shown is the map's place on the page, {x, y, width, height, turned}. The key is HTML (.dzkey) with a canvas for
// each picture.
import { expect } from '@playwright/test';
import { Given } from '../../../tests/fixtures.js';
import { state, waitGame } from '../../../tests/steps/games.js';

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

Given(/^I turn the phone upright$/, async ({ env }) => { await env.page.setViewportSize({ width: 390, height: 844 }); });
