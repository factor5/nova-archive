// Shared game steps: the shell every game shares (13-games.feature), and the helpers each game's own steps import.
// Game-specific steps live with each game, in games/<slug>/tests/steps.js.
//
// The shell scenarios need a beta game to drive the beta switch whatever the real catalog holds, so they serve a test
// copy of the game catalog in which Icebreaker (Neuromancer) is beta (step 'Icebreaker is a beta game in a test catalog').
//
// The game reads window.__gameTest = {seed, speed, game} when it first loads: a fixed seed makes runs repeatable,
// speed > 1 runs the game faster so a whole run fits in a test, game holds test-only options for the game itself.
// window.__gameState() then returns the game state, and window.__gameAudio() the sound log (names of sounds played and
// 'vibrate:<name>'), the audio state and the settings. navigator.vibrate is replaced by a stub, so the vibration switch
// shows in every browser and nothing really vibrates.
import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { Given } from '../fixtures.js';
import { T, goTab, goBook, card } from './common.js';

export const SEED = 7;
export const GAME = '#gameRoot';
export const BOOK_OF = { 'Spice Run': 'Dune', 'Long Tour': 'The Forever War', 'Icebreaker': 'Neuromancer', 'The Weight of the Living': 'Doomsday Book' };

/** Set the test hook for this page and every later load. game: test-only options passed to the game as `test`. */
export async function hook(env, speed = 1, seed = SEED, game = {}) {
  const js = `window.__gameTest={seed:${seed},speed:${speed},game:${JSON.stringify(game)}};navigator.vibrate=function(){return true};`;
  await env.ctx.addInitScript(js);
  await env.page.evaluate(js);
}

export const state = env => env.page.evaluate(() => window.__gameState && window.__gameState());
export const audio = env => env.page.evaluate(() => window.__gameAudio && window.__gameAudio());
export async function phase(env, p) { await expect(env.page.locator(GAME)).toHaveAttribute('data-phase', p, { timeout: T }); }

/** Let the page draw `n` frames: long enough for a running game to move or play a sound, with no fixed wait. */
export const frames = (env, n = 20) => env.page.evaluate(n => new Promise(done => {
  const tick = () => (--n <= 0 ? done() : requestAnimationFrame(tick));
  requestAnimationFrame(tick);
}), n);

/** The generated catalog (games/catalog.js) as a list of game manifests. */
export function catalog() {
  const src = readFileSync(new URL('../../games/catalog.js', import.meta.url), 'utf8');
  return JSON.parse(src.slice(src.indexOf('['), src.lastIndexOf(']') + 1));
}

/** Turn the beta switch on, if the About page offers it (only while some game is in beta). */
export async function betaOn(env) {
  await goTab(env, 'about');
  if (await env.page.locator('#gamesToggle').count()) await env.page.check('#gamesToggle');
}

export async function startPlaying(env, game, speed = 1, seed = SEED, opts = {}) {
  await hook(env, speed, seed, opts);
  await betaOn(env);
  await goBook(env, BOOK_OF[game]);
  await env.page.click('#playBtn');
  await phase(env, 'start');
  await env.page.click('#gPanel button:text-is("Start")');
  await phase(env, 'play');
}

// ---------------------------------------------------------------- catalog and beta switch
Given(/^([^ ]+) is a beta game in a test catalog$/, async ({ env }, title) => {
  const games = catalog();
  for (const g of games) if (g.title === title) g.status = 'beta';
  expect(games.some(g => g.status === 'beta'), title).toBe(true);
  const body = '/* test catalog */\nexport default ' + JSON.stringify(games) + ';\n';
  await env.page.route(/\/games\/catalog\.js(\?.*)?$/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body }));
  await env.page.reload();
  await env.page.locator('#results').waitFor({ timeout: T });
});

Given(/^games \(beta\) are switched on$/, async ({ env }) => { await hook(env); await betaOn(env); });

Given(/^the About page offers the beta switch only if a game is in beta$/, async ({ env }) => {
  await goTab(env, 'about');
  await expect(env.page.locator('#gamesToggle')).toHaveCount(catalog().some(g => g.status === 'beta') ? 1 : 0);
});

Given(/^"Show games \(beta\)" is on$/, async ({ env }) => { await expect(env.page.locator('#gamesToggle')).toBeChecked(); });

Given(/^I switch games \(beta\) off$/, async ({ env }) => { await env.page.uncheck('#gamesToggle'); });

// ---------------------------------------------------------------- book page and game screen
Given(/^the book page shows no game$/, async ({ env }) => {
  await expect(env.page.locator('.bpage')).toBeVisible();
  await expect(env.page.locator('#bookGame')).toHaveCount(0);
});

Given(/^the book page shows the game "([^"]+)" with a Play button$/, async ({ env }, title) => {
  await expect(env.page.locator('#bookGame')).toContainText(title);
  await expect(env.page.locator('#playBtn')).toBeVisible();
});

Given(/^I tap Play$/, async ({ env }) => {
  await env.page.click('#playBtn');
  await expect(env.page.locator(GAME)).toBeVisible();
});

Given(/^the game screen shows "([^"]+)" with a play area$/, async ({ env }, title) => {
  await expect(env.page.locator(`${GAME} .gtitle`)).toHaveText(title);
  const box = await env.page.locator('#gCanvas').boundingBox();
  expect(box && box.width > 100 && box.height > 100, JSON.stringify(box)).toBe(true);
});

Given(/^the game shows its start screen with "Start" and "Back to book"$/, async ({ env }) => {
  await phase(env, 'start');
  for (const label of ['Start', 'Back to book']) await expect(env.page.locator('#gPanel button', { hasText: label })).toBeVisible();
});

Given(/^I tap the game button "([^"]+)"$/, async ({ env }, b) => {
  const sel = { 'Pause': `${GAME} [data-g=pause]`, 'Sound': `${GAME} [data-g=sound]`, '← Book': `${GAME} .gbar [data-g=back]` }[b];
  await env.page.click(sel ?? `#gPanel button:text-is("${b}")`);
});

Given(/^the game is running$/, async ({ env }) => { await phase(env, 'play'); });

Given(/^the game is paused$/, async ({ env }) => { await phase(env, 'paused'); });

Given(/^the game does not move while paused$/, async ({ env }) => {
  const a = (await state(env)).t;
  await frames(env);
  expect((await state(env)).t).toBe(a);
});

Given(/^the score is 0$/, async ({ env }) => { await expect(env.page.locator('#gScore')).toHaveText('0'); });

Given(/^the game screen is closed$/, async ({ env }) => { await expect(env.page.locator(GAME)).toHaveCount(0); });

/** Every font KAPLAY has cached (_fonts) holds its glyphs in a texture of the running game's graphics context
 *  (_k.gfx.ggl), not of a game that was closed: a texture of a closed game draws every glyph as a black block (GM-92). */
Given(/^the game's text is drawn from a texture of the running game$/, async ({ env }) => {
  await env.page.evaluate(() => import('/games/engine/vendor/kaplay.mjs').then(m => { window.__kaplayMod = m; }));
  await env.page.waitForFunction(() => {
    const m = window.__kaplayMod, f = Object.values(m._fonts);
    return f.length > 0 && f.every(x => x.font.tex.ctx === m._k.gfx.ggl);
  }, null, { timeout: T });
});

Given(/^I go back in the browser$/, async ({ env }) => {
  await env.page.goBack();
  await env.page.locator('.bpage').waitFor({ timeout: T });
});

Given(/^I am playing "([^"]+)"( fast)? from (?:its|the (.+)) book page$/, async ({ env }, game, fast, book) => {
  if (book) expect(book, `the book of ${game}`).toBe(BOOK_OF[game]);
  await startPlaying(env, game, fast ? 3 : 1);
});

Given(/^the game over screen shows the score and "Play again"$/, async ({ env }) => {
  await expect(env.page.locator('#gFinal')).toBeVisible();
  await expect(env.page.locator('#gPanel button', { hasText: 'Play again' })).toBeVisible();
});

/** env.final: the score a step read from the game over screen (#gFinal). */
Given(/^the game panel shows the best score$/, async ({ env }) => {
  expect(env.final, 'the run should have scored').toBeGreaterThanOrEqual(1);
  await expect(env.page.locator('.bpage')).toBeVisible();
  await expect(env.page.locator('#bookBest')).toHaveText(`Best: ${env.final}`);
});

Given(/^the page becomes hidden$/, async ({ env }) => {
  await env.page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
});

// ---------------------------------------------------------------- layout
Given(/^the framed play area fills the screen below the top bar$/, async ({ env }) => {
  const { width: vw, height: vh } = env.page.viewportSize();
  const bar = await env.page.locator(`${GAME} .gbar`).boundingBox();
  const c = await env.page.locator('#gCanvas').boundingBox();
  const frame = 40; // the decorative frame may take up to this many pixels on each side
  const below = bar.y + bar.height;
  const info = JSON.stringify({ bar, c, vw, vh });
  expect(c.width >= vw - 2 * frame && c.y >= below - 1, info).toBe(true);
  expect(c.y - below <= frame && vh - (c.y + c.height) <= frame && c.x + c.width <= vw, info).toBe(true);
});

Given(/^the game screen has its decorative frame$/, async ({ env }) => {
  expect(await env.page.evaluate(() => !!(document.querySelector('link[data-game-css]') || {}).sheet), 'frame stylesheet loaded').toBe(true);
  await expect(env.page.locator(`${GAME} .gc.tl`)).toBeVisible();
});

Given(/^nothing on the game screen overflows horizontally$/, async ({ env }) => {
  const d = await env.page.evaluate(() => [document.documentElement, document.getElementById('gameRoot')].map(e => e.scrollWidth - e.clientWidth));
  expect(d.every(x => x <= 0), JSON.stringify(d)).toBe(true);
});

// ---------------------------------------------------------------- moving and turning (any game: they need only x in the game state)
Given(/^I hold the right arrow key for a moment$/, async ({ env }) => {
  env.x0 = (await state(env)).x;
  await env.page.keyboard.down('ArrowRight');
  await frames(env, 36);
  await env.page.keyboard.up('ArrowRight');
});

Given(/^the player has moved (right|left)$/, async ({ env }, d) => {
  const x = (await state(env)).x;
  expect(d === 'right' ? x > env.x0 + 10 : x < env.x0 - 10, `from ${env.x0} to ${x}`).toBe(true);
});

Given(/^I turn the phone to landscape$/, async ({ env }) => {
  await env.page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(async () => { const c = await env.page.locator('#gCanvas').boundingBox(); return c && c.width > c.height; }, { timeout: T }).toBe(true);
  await frames(env);
});

Given(/^the play area fills the wider screen$/, async ({ env }) => {
  const c = await env.page.locator('#gCanvas').boundingBox();
  expect(c.width >= 844 - 80 && c.width > c.height, JSON.stringify(c)).toBe(true);
});

// ---------------------------------------------------------------- sound
Given(/^the sound is (on|off)$/, async ({ env }, v) => {
  await expect(env.page.locator(`${GAME} [data-g=sound]`)).toHaveAttribute('aria-pressed', v === 'on' ? 'false' : 'true');
  expect((await audio(env)).sound).toBe(v === 'on');
});

Given(/^the game makes no sound$/, async ({ env }) => {
  const n = (await audio(env)).log.length;
  await env.page.click(`${GAME} [data-g=pause]`); await phase(env, 'paused');
  await env.page.click('#gPanel button:text-is("Resume")'); await phase(env, 'play');
  await frames(env);
  expect((await audio(env)).log.slice(n)).toEqual([]);
  await env.page.waitForFunction(() => window.__gameAudio().state !== 'running', null, { timeout: T });
});

/** Comma-separated names; "a|b" means either a or b. */
Given(/^the sound log includes "([^"]+)"$/, async ({ env }, names) => {
  const log = new Set((await audio(env)).log);
  for (const want of names.split(',').map(n => n.trim()))
    expect(want.split('|').some(alt => log.has(alt)), `${want} in ${JSON.stringify([...log].sort())}`).toBe(true);
});

Given(/^I press the key "([^"]+)"$/, async ({ env }, key) => { await env.page.keyboard.press(key); });

Given(/^the game audio is (stopped|running)$/, async ({ env }, v) => {
  await env.page.waitForFunction(want => (window.__gameAudio().state === 'running') === want, v === 'running', { timeout: T });
});

// ---------------------------------------------------------------- library cards
Given(/^the card for "([^"]+)" shows (no|a) game icon$/, async ({ env }, title, no) => {
  const c = await card(env, title);
  await expect(c).toBeVisible();
  await expect(c.locator('.gico')).toHaveCount(no === 'no' ? 0 : 1);
});

Given(/^I tap the game icon on the card for "([^"]+)"$/, async ({ env }, title) => { await (await card(env, title)).locator('.gico').click(); });

Given(/^the Game panel is in view$/, async ({ env }) => {
  await expect(env.page.locator('.bpage')).toBeVisible();
  await expect(env.page.locator('#bookGame')).toBeInViewport({ timeout: T });
});

// ---------------------------------------------------------------- settings panel
// One row per setting (GM-21, GM-44 and the games' own settings scenarios); choices are buttons with aria-pressed.
const setting = name => `#gPanel .gset[aria-label="${name}"]`;

Given(/^the setting "([^"]+)" is "([^"]+)"$/, async ({ env }, name, v) => {
  await expect(env.page.locator(`${GAME}[data-panel=settings]`)).toHaveCount(1);
  await expect(env.page.locator(`${setting(name)} button[aria-pressed=true]`)).toHaveText(v);
});

Given(/^I set "([^"]+)" to "([^"]+)"$/, async ({ env }, name, v) => {
  await env.page.click(`${setting(name)} button:text-is("${v}")`);
  await expect(env.page.locator(`${setting(name)} button[aria-pressed=true]`)).toHaveText(v);
});

Given(/^the settings offer only "([^"]+)"$/, async ({ env }, names) => {
  const got = await env.page.locator('#gPanel .gset').evaluateAll(els => els.map(e => e.getAttribute('aria-label')));
  expect(got).toEqual(names.split(',').map(n => n.trim()));
});

Given(/^the start screen says "([^"]+)"$/, async ({ env }, t) => {
  await phase(env, 'start');
  await expect(env.page.locator('#gPanel p', { hasText: t })).toBeVisible();
});

Given(/^the pause screen says the new settings start with the next run$/, async ({ env }) => {
  await phase(env, 'paused');
  await expect(env.page.locator('#gPanel .gnote')).toContainText('next run');
});

Given(/^the game runs on "(easy|normal|hard)"$/, async ({ env }, d) => {
  await phase(env, 'play');
  const s = await state(env);
  expect(s.difficulty === d && s.alive, JSON.stringify(s)).toBe(true);
});

/** Each difficulty keeps its own best score (GM-45). */
Given(/^the game panel shows the best score on "([^"]+)"$/, async ({ env }, d) => {
  expect(env.final, 'the run should have scored').toBeGreaterThanOrEqual(1);
  await expect(env.page.locator('.bpage')).toBeVisible();
  await expect(env.page.locator('#bookBest')).toHaveText(`Best: ${d} ${env.final}`);
});

Given(/^the game panel fits without scrolling$/, async ({ env }) => {
  const d = await env.page.evaluate(() => { const e = document.getElementById('gPanel'); return [e.scrollHeight - e.clientHeight, e.scrollWidth - e.clientWidth]; });
  expect(d[0] <= 1 && d[1] <= 1, JSON.stringify({ d, viewport: env.page.viewportSize() })).toBe(true);
});

// ---------------------------------------------------------------- playtest tools (About page): the games' extra settings for testing
Given(/^the playtest tools are switched on$/, async ({ env }) => {
  await goTab(env, 'about');
  await env.page.check('#playtestToggle');
});

Given(/^the game over screen says the best score is not saved$/, async ({ env }) => {
  await expect(env.page.locator('#gFinal')).toBeVisible();
  await expect(env.page.locator('#gPanel .gtest')).toHaveText('Test run: the best score is not saved');
  await expect(env.page.locator('#gPanel', { hasText: 'New best score!' })).toHaveCount(0);
});

Given(/^the game panel shows no best score$/, async ({ env }) => {
  await expect(env.page.locator('.bpage')).toBeVisible();
  await expect(env.page.locator('#bookBest')).toHaveCount(0);
});
