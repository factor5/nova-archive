// Steps for games/forever-war/tests/forever-war.feature (Long Tour), in the game-forever-war project only.
// Shared helpers and steps (playing, moving, turning the phone, the sound log) come from tests/steps/games.js.
import { expect } from '@playwright/test';
import { Given } from '../../../tests/fixtures.js';
import { T } from '../../../tests/steps/common.js';
import { state, phase, startPlaying, frames, waitGame } from '../../../tests/steps/games.js';

/** Page time a whole run at speed 3 may take: longer than one condition usually needs. The game runs on the page clock the
 *  test owns (CLOCKED in tests/steps/games.js), so the waits below advance game time as they check. */
const RUN = 120_000;

/** Wait until the game reaches `mode` (and `tour`, if given), and fail if the player died first. */
async function waitMode(env, mode, tour) {
  const ok = await waitGame(env, ([mode, tour]) => {
    const s = window.__gameState();
    return s && ((s.mode === mode && (!tour || s.tour === tour)) || !s.alive);
  }, [mode, tour], RUN);
  const s = await state(env);
  expect(ok, `${mode} ${tour ?? ''} not reached: ${JSON.stringify(s)}`).toBe(true);
  expect(s.alive, `died before ${mode} ${tour ?? ''}: ${JSON.stringify(s)}`).toBe(true);
  return s;
}

/** Pick armour when it is offered (a test run should get through), otherwise the first card. */
async function pickSafely(env) {
  const s = await state(env);
  await env.page.keyboard.press(s.offer.includes('armour') ? String(s.offer.indexOf('armour') + 1) : '1');
}

Given(/^I am playing "Long Tour" very fast with seed (\d+) from the The Forever War book page$/, async ({ env }, seed) => {
  await startPlaying(env, 'Long Tour', 6, seed);
});

Given(/^I drag to the left on the play area and hold$/, async ({ env }) => {
  env.x0 = (await state(env)).x;
  const b = await env.page.locator('#gCanvas').boundingBox();
  const cx = b.x + b.width * 0.6, cy = b.y + b.height * 0.6;
  const m = env.page.mouse;
  await m.move(cx, cy); await m.down(); await m.move(cx - 80, cy, { steps: 6 });
  await frames(env, 30);
});

/** Standing still in the middle: the rifle holds off the first tour's enemies. */
Given(/^I survive the first tour$/, async ({ env }) => {
  env.years0 = (await state(env)).years;
  await waitMode(env, 'pick', 1);
});

Given(/^the jump card adds between 20 and 300 years to the score$/, async ({ env }) => {
  const s = await state(env);
  const added = s.years - env.years0;
  expect(added >= 20 && added <= 300, JSON.stringify(s)).toBe(true);
  await expect(env.page.locator('#gScore')).toHaveText(String(s.years));
});

Given(/^I pick upgrade 1$/, async ({ env }) => {
  env.offer = (await state(env)).offer;
  await env.page.keyboard.press('1');
  await waitMode(env, 'fight', 2);
});

/** The cards are drawn in the canvas; the game state gives their rectangles in canvas pixels. */
Given(/^I tap the second upgrade card$/, async ({ env }) => {
  expect(await waitGame(env, () => window.__gameState().cards.length === 2), 'two upgrade cards').toBe(true);
  const s = await state(env);
  env.offer = s.offer; env.up0 = s.upgrades;
  const b = await env.page.locator('#gCanvas').boundingBox();
  const sx = b.width / await env.page.evaluate(() => document.getElementById('gCanvas').width / Math.min(devicePixelRatio, 2));
  const c = s.cards[1];
  await env.page.mouse.click(b.x + (c.x + c.w / 2) * sx, b.y + (c.y + c.h / 2) * sx);
});

Given(/^that upgrade is applied$/, async ({ env }) => {
  const s = await waitMode(env, 'fight', 2);
  const n = env.offer[1];
  expect(s.upgrades[n], `${n}: ${JSON.stringify(env.up0)} -> ${JSON.stringify(s.upgrades)}`).toBe(env.up0[n] + 1);
});

Given(/^tour (\d+) is under way$/, async ({ env }, n) => {
  const s = await state(env);
  expect(s.tour === n && s.mode === 'fight' && s.alive, JSON.stringify(s)).toBe(true);
});

/** Stand still and take the first upgrade at every jump: the enemy outgrows a player who does not move within a few tours. */
Given(/^I hold my ground until the run ends$/, async ({ env, $testInfo }) => {
  $testInfo.slow(); // the whole run, a few tours at speed 3, takes longer than the usual scenario timeout
  for (;;) {
    const ended = await waitGame(env, () => { const s = window.__gameState(); return !s || !s.alive || s.mode === 'pick'; }, null, RUN);
    const s = await state(env);
    expect(ended, `no jump or end of run: ${JSON.stringify(s)}`).toBe(true);
    if (!s || !s.alive) break;
    await env.page.keyboard.press('1');
    expect(await waitGame(env, () => { const s = window.__gameState(); return !s || !s.alive || s.mode !== 'pick'; }), 'the pick taken').toBe(true);
  }
  await phase(env, 'over');
  env.final = Number(await env.page.locator('#gFinal').innerText());
});

Given(/^the game over heading reads "Killed in action" with a tip$/, async ({ env }) => {
  await expect(env.page.locator('#gPanel h2')).toContainText('Killed in action');
  await expect(env.page.locator('#gPanel .gtip')).toBeVisible();
});

Given(/^I survive until tour (\d+)$/, async ({ env }, n) => {
  for (let t = 1; t < n; t++) {
    await waitMode(env, 'pick', t);
    await pickSafely(env);
  }
  await waitMode(env, 'fight', n);
});

Given(/^tour (\d+) is a stasis field and the weapon is the blade$/, async ({ env }, n) => {
  const s = await state(env);
  expect(s.tour === n && s.stasis && s.weapon === 'blade', JSON.stringify(s)).toBe(true);
});

Given(/^the tour goes on with the player on the screen$/, async ({ env }) => {
  await phase(env, 'play');
  const s = await state(env);
  const c = await env.page.locator('#gCanvas').boundingBox();
  expect(s.alive, JSON.stringify(s)).toBe(true);
  // world units: the shorter side is 360, so the world is 360 high and wider than tall
  const info = JSON.stringify({ s, c });
  expect(s.x >= 0 && s.x <= 360 * c.width / c.height + 1 && s.y >= 0 && s.y <= 361, info).toBe(true);
});
