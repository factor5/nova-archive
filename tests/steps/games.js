// Shared game steps: the shell every game shares (13-games.feature), and the helpers each game's own steps import.
// Game-specific steps live with each game, in games/<slug>/tests/steps.js.
//
// The shell scenarios play no real game: they play the test games in tests/fixtures/games/ (one beta, one released),
// served with a catalog that lists only them (step 'the only games are the shell's test games'). The scenarios
// name them by status ("the beta test game"); their titles and books are in their game.json files only.
//
// The game reads window.__gameTest = {seed, speed, game} when it first loads: a fixed seed makes runs repeatable,
// speed > 1 runs the game faster so a whole run fits in a test, game holds test-only options for the game itself.
// window.__gameState() then returns the game state, and window.__gameAudio() the sound log (names of sounds played and
// 'vibrate:<name>'), the audio state and the settings. navigator.vibrate is replaced by a stub, so the vibration switch
// shows in every browser and nothing really vibrates.
import { readFileSync, readdirSync } from 'node:fs';
import { expect } from '@playwright/test';
import { Given } from '../fixtures.js';
import { T, goTab, goBook, openHash, card, books } from './common.js';

export const SEED = 7;
export const GAME = '#gameRoot';
export const BOOK_OF = { 'Spice Run': 'Dune', 'Long Tour': 'The Forever War', 'Icebreaker': 'Neuromancer', 'The Weight of the Living': 'Doomsday Book', 'Wildward': 'Deathworld' };

/** Set the test hook for this page and every later load. game: test-only options passed to the game as `test`. */
export async function hook(env, speed = 1, seed = SEED, game = {}) {
  const js = `window.__gameTest={seed:${seed},speed:${speed},game:${JSON.stringify(game)}};navigator.vibrate=function(){return true};`;
  await env.ctx.addInitScript(js);
  await env.page.evaluate(js);
}

export const state = env => env.page.evaluate(() => window.__gameState && window.__gameState());
/** The player's x in a game's state. */
export const playerX = s => s.player.x;
/** The test-hook speed of "fast": 3, or a game's own where a Phaser frame's cost needs fewer frames per run. */
export const FAST = { 'Long Tour': 30 };
// Test-only options each game gets under the test hook (passed as `test`, games/engine/README.md): Long Tour's hit-stop on a kill
// is off, so the scenarios keep their timings (games/forever-war/README.md 4.14).
export const GAME_OPTS = { 'Long Tour': { hitStop: false } };
export const audio = env => env.page.evaluate(() => window.__gameAudio && window.__gameAudio());

// ---------------------------------------------------------------- the test's own game clock
// A game in CLOCKED runs on Playwright's page clock, which the test owns: game time moves only when a step advances it
// (tick), so "press keys, advance the game, read the state" comes out the same on every machine, however loaded. Without
// it a step that steers the player races the running game (plans/playwright-test-migration/map.md, "Spice Run's steps race
// the game"). The clock is installed before the book page loads, runs on its own while the app loads, and stops at a fixed
// page time before Play, so the game always starts at the same page time (which fake frames a
// game capped at 60 fps updates on can depend on the page time it starts at). From then on only tick moves it.
// Each clocked game with the condition for "the run is under way" after Start: on the clock, the first read must see the
// same frame every run. Spice Run, Long Tour and Wildward (Phaser): the simulation's run time has counted its first tick. The Weight of
// the Living (Phaser): its state exists; its steps then wait for the view they need (games/doomsday-book/tests/steps.js,
// view). Icebreaker (Phaser): the simulation has counted its first tick.
const CLOCKED = new Map([
  ['Spice Run', () => window.__gameState().t > 0],
  ['Long Tour', () => window.__gameState().t > 0],
  ['Icebreaker', () => window.__gameState().tick > 0],
  ['The Weight of the Living', () => !!window.__gameState()],
  ['Wildward', () => window.__gameState().t > 0],
]);
const CLOCK_START = Date.UTC(2026, 0, 1), PLAY_AT = CLOCK_START + 60_000;
export const FRAME = 16; // ms: one fake animation frame
export const STEP = 2 * FRAME; // ms: holds at least one sure update of a game (Phaser, limited to 60 fps, updates on every 16 ms frame)

/** Advance page time by `ms`: timers, animation frames and the game run that long, then stop again. */
export const tick = (env, ms) => env.page.clock.runFor(ms);

/** Wait until fn(arg) is true in the page (fn may also be a JS expression as a string). On the test clock this advances
 *  game time in steps of `step` ms between checks, up to `budget` ms of page time; otherwise it waits up to `budget` ms of
 *  real time. Returns false if it ran out. */
export async function waitGame(env, fn, arg = null, budget = T, step = 3 * STEP) {
  if (!env.clock) {
    try { await env.page.waitForFunction(fn, arg, { timeout: budget }); return true; }
    catch (e) { if (e.name === 'TimeoutError') return false; throw e; }
  }
  for (let t = 0; ; t += step) {
    if (await env.page.evaluate(fn, arg)) return true;
    if (t >= budget) return false;
    await tick(env, step);
  }
}

export async function phase(env, p, budget = T) {
  await waitGame(env, p => document.getElementById('gameRoot')?.getAttribute('data-phase') === p, p, budget);
  await expect(env.page.locator(GAME)).toHaveAttribute('data-phase', p, { timeout: T });
}

/** Let the page draw `n` frames: long enough for a running game to move or play a sound, with no fixed wait. */
export const frames = (env, n = 20) => (env.clock ? tick(env, n * FRAME) : env.page.evaluate(n => new Promise(done => {
  const next = () => (--n <= 0 ? done() : requestAnimationFrame(next));
  requestAnimationFrame(next);
}), n));

/** The generated catalog (games/catalog.js) as a list of game manifests. */
export function catalog() {
  const src = readFileSync(new URL('../../games/catalog.js', import.meta.url), 'utf8');
  return JSON.parse(src.slice(src.indexOf('['), src.lastIndexOf(']') + 1));
}

// ---------------------------------------------------------------- the shell's test games (tests/fixtures/games/README.md)
const TEST_DIR = new URL('../fixtures/games/', import.meta.url);
/** The test games' manifests, by status: TEST_GAMES.beta, TEST_GAMES.released. */
export const TEST_GAMES = Object.fromEntries(readdirSync(TEST_DIR, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => {
  const g = JSON.parse(readFileSync(new URL(`${d.name}/game.json`, TEST_DIR), 'utf8'));
  return [g.status, g];
}));
for (const g of Object.values(TEST_GAMES)) { BOOK_OF[g.title] = books().find(b => b.id === g.bookId).title; CLOCKED.set(g.title, () => window.__gameState().t > 0); }
const TYPES = { js: 'application/javascript', css: 'text/css', json: 'application/json' };
/** "the beta test game" -> its manifest. */
const testGame = status => TEST_GAMES[status];

/** Turn the beta switch on, if the About page offers it (only while some game is in beta). */
export async function betaOn(env) {
  await goTab(env, 'about');
  if (await env.page.locator('#gamesToggle').count()) await env.page.check('#gamesToggle');
}

export async function startPlaying(env, game, speed = 1, seed = SEED, opts = {}) {
  await openStart(env, game, speed, seed, opts);
  await env.page.click('#gPanel button:text-is("Start")');
  await phase(env, 'play');
  // the run under way, as the first read on a real clock would see it
  if (env.clock) expect(await waitGame(env, CLOCKED.get(game), null, T, FRAME), `${game}: the run under way after Start`).toBe(true);
}
/** Open a game from its book page, as far as its start screen. */
export async function openStart(env, game, speed = 1, seed = SEED, opts = {}) {
  if (CLOCKED.has(game)) { await env.page.clock.install({ time: CLOCK_START }); env.clock = true; }
  await hook(env, speed, seed, { ...GAME_OPTS[game], ...opts });
  await betaOn(env);
  await goBook(env, BOOK_OF[game]);
  if (env.clock) await env.page.clock.pauseAt(PLAY_AT);
  await env.page.click('#playBtn');
  await phase(env, 'start');
}

// ---------------------------------------------------------------- catalog and beta switch
/** Serve a catalog that lists only the test games, and their files at games/<slug>/, then load the app again. */
Given(/^the only games are the shell's test games$/, async ({ env }) => {
  const games = Object.values(TEST_GAMES);
  const body = '/* the shell\'s test games */\nexport default ' + JSON.stringify(games) + ';\n';
  await env.ctx.route(/\/games\/catalog\.js(\?.*)?$/, r => r.fulfill({ status: 200, contentType: TYPES.js, body }));
  const slugs = games.map(g => g.slug).join('|');
  await env.ctx.route(new RegExp(`/games/(${slugs})/([\\w.-]+)(\\?.*)?$`), r => {
    const [, slug, file] = new URL(r.request().url()).pathname.match(/\/games\/([^/]+)\/([^/]+)$/);
    let text;
    try { text = readFileSync(new URL(`${slug}/${file}`, TEST_DIR), 'utf8'); } catch { return r.fulfill({ status: 404, body: '' }); }
    return r.fulfill({ status: 200, contentType: TYPES[file.split('.').pop()] || 'text/plain', body: text });
  });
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

Given(/^the game shows its start screen with "Start" and "Leave the game"$/, async ({ env }) => {
  await phase(env, 'start');
  for (const label of ['Start', 'Leave the game']) await expect(env.page.locator('#gPanel button', { hasText: label })).toBeVisible();
});

Given(/^I tap the game button "([^"]+)"$/, async ({ env }, b) => {
  const sel = { 'Pause': `${GAME} [data-g=pause]`, 'Sound': `${GAME} [data-g=sound]`, '← Back': `${GAME} .gbar [data-g=back]` }[b];
  await env.page.click(sel ?? `#gPanel button:text-is("${b}"), #gPanel button:has(b:text-is("${b}"))`);   // a menu's item has its name in <b>, before a note
  if (env.clock) await tick(env, STEP); // let the game see the tap
});

/** Done and Escape return to the screen that opened Settings, with focus on its Settings button (GM-115). */
Given(/^the game button "([^"]+)" has focus$/, async ({ env }, b) => {
  await expect(env.page.locator(`#gPanel button:text-is("${b}")`)).toBeFocused();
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

/** From wherever the player is: the arrow goes one step back each time, and the one on the start screen closes the game. */
Given(/^I go back out of the game$/, async ({ env }) => {
  const game = env.page.locator(GAME), at = () => game.evaluate(el => [el.dataset.phase, el.dataset.panel ?? ''].join());
  for (let was = await at(); was !== 'start,'; was = await at()) {
    await game.locator('.gbar [data-g=back]').click();
    await expect.poll(at).not.toBe(was);
  }
  await game.locator('.gbar [data-g=back]').click();
  await expect(game).toHaveCount(0);
});
/** The answer comes with the page's popstate event, which the steps after it wait for by what they expect. */
Given(/^I press the phone's back button$/, async ({ env }) => { await env.page.goBack(); });
Given(/^the game asks before it goes to the start screen, "([^"]+)"$/, async ({ env }, text) => {
  await expect(env.page.locator(GAME)).toHaveAttribute('data-panel', 'ask');
  await expect(env.page.locator('#gPanel p')).toHaveText(text);
});

// ---------------------------------------------------------------- Games tab
const tabCard = (env, st) => env.page.locator(`#gameList .gamecard[data-game="${testGame(st).slug}"]`);
Given(/^the Games tab lists only the (beta|released) test game$/, async ({ env }, st) => {
  await expect(env.page.locator('#gameList .gamecard')).toHaveCount(1);
  await expect(tabCard(env, st)).toContainText(testGame(st).title);
});

Given(/^the Games tab lists the (beta|released) test game, then the (beta|released) one$/, async ({ env }, a, b) => {
  await expect(env.page.locator('#gameList .gamecard h3')).toHaveText([a, b].map(st => testGame(st).title));
});

Given(/^only the beta test game's card is marked "beta"$/, async ({ env }) => {
  await expect(env.page.locator('#gameList .gbeta')).toHaveCount(1);
  await expect(tabCard(env, 'beta').locator('.gbeta')).toHaveText('beta');
});

Given(/^I tap Play on the card of the (beta|released) test game$/, async ({ env }, st) => {
  await tabCard(env, st).locator('[data-play]').click();
  await expect(env.page.locator(GAME)).toBeVisible();
});

Given(/^the files of the (beta|released) test game cannot be loaded$/, async ({ env }, st) => {
  await env.ctx.route(new RegExp(`/games/${testGame(st).slug}/`), r => r.abort());
});

Given(/^I tap Play on the card of the (beta|released) test game, which cannot load$/, async ({ env }, st) => {
  await tabCard(env, st).locator('[data-play]').click();
});

Given(/^I tap the book link on the card of the (beta|released) test game$/, async ({ env }, st) => {
  await tabCard(env, st).getByRole('link', { name: BOOK_OF[testGame(st).title] }).click();
});

Given(/^Play on the card of the (beta|released) test game has focus$/, async ({ env }, st) => {
  await expect(tabCard(env, st).locator('[data-play]')).toBeFocused();
});

Given(/^the (beta|released) test game has the best score (\d+)$/, async ({ env }, st, n) => {
  await env.page.evaluate(([slug, v]) => localStorage.setItem('nova-games-best', JSON.stringify({ [slug]: v })), [testGame(st).slug, Number(n)]);
});

Given(/^only the card of the (beta|released) test game shows a best score, "([^"]+)"$/, async ({ env }, st, text) => {
  await expect(env.page.locator('#gameList .gbest')).toHaveText([text]);
  await expect(tabCard(env, st).locator('.gbest')).toHaveText(text);
});

Given(/^I go back in the browser to the Games tab$/, async ({ env }) => {
  await env.page.goBack();
  await env.page.locator('#gameList').waitFor({ timeout: T });
});

Given(/^I am playing "([^"]+)"( fast)? from (?:its|the (.+)) book page$/, async ({ env }, game, fast, book) => {
  if (book) expect(book, `the book of ${game}`).toBe(BOOK_OF[game]);
  await startPlaying(env, game, fast ? FAST[game] || 3 : 1);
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

// ---------------------------------------------------------------- the panels' look and the run's record (games/engine/README.md, GM-152)
Given(/^the game's look is on (?:the "([a-z]+)" panel|no panel)$/, async ({ env }, kind) => {
  await expect(env.page.locator(`${GAME} .tlook`)).toHaveCount(kind ? 1 : 0);
  if (kind) await expect(env.page.locator(`${GAME} .tlook`)).toHaveAttribute('data-kind', kind);
});
Given(/^the run's record "([^"]+)" shows (\d+) of (\d+) marks filled, between the best score and the detail line$/, async ({ env }, label, n, all) => {
  const row = env.page.locator('#gPanel .gbest + .gsteps:has(+ .gdetail)');
  await expect(row).toHaveAttribute('aria-label', label);
  await expect(row.locator('.gstep')).toHaveCount(Number(all));
  await expect(row.locator('.gstep[data-on]')).toHaveCount(Number(n));
});

// ---------------------------------------------------------------- the frame's strip and marks (games/engine/README.md, GM-122, GM-123)
Given(/^the frame's strip shows (under the top bar|right of the play area)$/, async ({ env }, where) => {
  const strip = env.page.locator(`${GAME} .gstrip`);
  await expect(strip).toBeVisible();
  await expect.poll(async () => {
    const [s, bar, c] = await Promise.all([strip, env.page.locator(`${GAME} .gbar`), env.page.locator('#gCanvas')].map(l => l.boundingBox()));
    return where === 'under the top bar'
      ? s.y >= bar.y + bar.height - 1 && s.y + s.height <= c.y + 1
      : s.x >= c.x + c.width - 1 && s.y >= bar.y + bar.height - 1;
  }, { timeout: T }).toBe(true);
});

Given(/^the game screen shows no frame strip$/, async ({ env }) => {
  await expect(env.page.locator(`${GAME} .gstrip`)).toBeHidden();
});

Given(/^the game screen is (not )?marked "([a-z-]+)"$/, async ({ env }, not, name) => {
  const root = env.page.locator(GAME);
  if (not) await expect(root).not.toHaveAttribute('data-' + name);
  else await expect(root).toHaveAttribute('data-' + name);
});

// ---------------------------------------------------------------- moving and turning (any game: they need only x in the game state)
Given(/^I hold the right arrow key for a moment$/, async ({ env }) => {
  env.x0 = playerX(await state(env));
  await env.page.keyboard.down('ArrowRight');
  await frames(env, 36);
  await env.page.keyboard.up('ArrowRight');
});

Given(/^the player has moved (right|left)$/, async ({ env }, d) => {
  const x = playerX(await state(env));
  expect(d === 'right' ? x > env.x0 + 10 : x < env.x0 - 10, `from ${env.x0} to ${x}`).toBe(true);
});

Given(/^I turn the phone to landscape$/, async ({ env }) => {
  await env.page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(async () => {
    if (env.clock) await tick(env, STEP);
    const c = await env.page.locator('#gCanvas').boundingBox(); return c && c.width > c.height;
  }, { timeout: T }).toBe(true);
  await frames(env);
});

Given(/^I turn the phone upright$/, async ({ env }) => {
  await env.page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => {
    if (env.clock) await tick(env, STEP);
    const c = await env.page.locator('#gCanvas').boundingBox(); return c && c.height > c.width;
  }, { timeout: T }).toBe(true);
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
  expect(await waitGame(env, () => window.__gameAudio().state !== 'running'), 'the game audio stopped').toBe(true);
});

/** Comma-separated names; "a|b" means either a or b. */
Given(/^the sound log includes "([^"]+)"$/, async ({ env }, names) => {
  const log = new Set((await audio(env)).log);
  for (const want of names.split(',').map(n => n.trim()))
    expect(want.split('|').some(alt => log.has(alt)), `${want} in ${JSON.stringify([...log].sort())}`).toBe(true);
});

/** Comma-separated names, none of them played so far. */
Given(/^the sound log leaves out "([^"]+)"$/, async ({ env }, names) => {
  const { log } = await audio(env);
  for (const name of names.split(',').map(n => n.trim())) expect(log).not.toContain(name);
});

Given(/^I press the key "([^"]+)"$/, async ({ env }, key) => { await env.page.keyboard.press(key); });

Given(/^the game audio is (stopped|running)$/, async ({ env }, v) => {
  const want = v === 'running';
  expect(await waitGame(env, want => (window.__gameAudio().state === 'running') === want, want), `the game audio ${v}`).toBe(true);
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
// One row per setting (GM-21, GM-44 and the games' own settings scenarios). Text and custom rows alike carry the label of their
// current choice in data-choice (the engine sets it), and their controls are named by the choices' labels (GM-117, GM-118).
export const setting = name => `#gPanel .gset[aria-label="${name}"]`;

Given(/^the setting "([^"]+)" is "([^"]+)"$/, async ({ env }, name, v) => {
  await expect(env.page.locator(`${GAME}[data-panel=settings]`)).toHaveCount(1);
  await expect(env.page.locator(setting(name))).toHaveAttribute('data-choice', v);
});

Given(/^I set "([^"]+)" to "([^"]+)"$/, async ({ env }, name, v) => {
  const row = env.page.locator(setting(name));
  await row.getByRole('button', { name: v, exact: true }).click();
  await expect(row).toHaveAttribute('data-choice', v);
});

Given(/^I tap "([^"]+)" in the setting "([^"]+)"$/, async ({ env }, b, name) => {
  await env.page.locator(setting(name)).getByRole('button', { name: b, exact: true }).click();
});

/** A custom row is drawn by the game (.gcustom); a text row is the engine's buttons with aria-pressed. */
Given(/^the setting "([^"]+)" is a (custom|text) row$/, async ({ env }, name, kind) => {
  const row = env.page.locator(setting(name));
  await expect(row).toHaveCount(1);
  if (kind === 'custom') await expect(row).toHaveClass(/\bgcustom\b/);
  else { await expect(row).not.toHaveClass(/\bgcustom\b/); await expect(row.locator('.gseg button[aria-pressed]').first()).toBeVisible(); }
});

/** A custom row may ask for its label above it ("labelAbove" in game.json); every other row has it beside its choices. */
Given(/^the setting "([^"]+)" has its label (above|beside) its choices$/, async ({ env }, name, where) => {
  const row = env.page.locator(setting(name));
  const label = await row.locator('.gsetl').boundingBox(), choices = await row.locator('.gseg, .gcrow').first().boundingBox();
  expect(where === 'above' ? label.y + label.height <= choices.y : label.x + label.width <= choices.x, JSON.stringify({ label, choices })).toBe(true);
});

/** The settings the current run started with, as the test game reports them in state() (GM-117, GM-118). */
Given(/^the run started with the settings '([^']*)'$/, async ({ env }, json) => {
  await phase(env, 'play');
  const s = await state(env);
  expect(s && s.settings, JSON.stringify(s)).toMatchObject(JSON.parse(json));
});

Given(/^the settings offer only "([^"]+)"$/, async ({ env }, names) => {
  const got = await env.page.locator('#gPanel .gset').evaluateAll(els => els.map(e => e.getAttribute('aria-label')));
  expect(got).toEqual(names.split(',').map(n => n.trim()));
});

Given(/^the start screen says "([^"]+)"$/, async ({ env }, t) => {
  await phase(env, 'start');
  await expect(env.page.locator('#gPanel p', { hasText: t })).toBeVisible();
});

Given(/^the start screen does not say "([^"]+)"$/, async ({ env }, t) => {
  await phase(env, 'start');
  await expect(env.page.locator('#gPanel')).not.toContainText(t);
});

/** The How to play panel is open and holds this text (GM-143). */
Given(/^How to play says "([^"]+)"$/, async ({ env }, t) => {
  await expect(env.page.locator(`${GAME}[data-panel=howto]`)).toHaveCount(1);
  await expect(env.page.locator('#gPanel p', { hasText: t })).toHaveCount(1);
});

Given(/^there is no game button "([^"]+)"$/, async ({ env }, b) => {
  await expect(env.page.locator('#gPanel').getByRole('button', { name: b, exact: true })).toHaveCount(0);
});

Given(/^the pause screen says the new settings start with the next run$/, async ({ env }) => {
  await phase(env, 'paused');
  await expect(env.page.locator('#gPanel .gnote')).toContainText('next run');
});

Given(/^the game runs on "(easy|normal|hard)"$/, async ({ env }, d) => {
  await phase(env, 'play');
  const s = await state(env);
  // under way: no end yet on the simulation's state (Spice Run, README 12.7)
  expect(s.difficulty === d && !s.end, JSON.stringify(s)).toBe(true);
});

/** Each difficulty keeps its own best score (GM-45). */
Given(/^the game panel shows the best score on "([^"]+)"$/, async ({ env }, d) => {
  expect(env.final, 'the run should have scored').toBeGreaterThanOrEqual(1);
  await expect(env.page.locator('.bpage')).toBeVisible();
  await expect(env.page.locator('#bookBest')).toHaveText(`Best: ${d} ${env.final}`);
});

/** The whole button is on the screen and inside the panel before any scrolling, whatever the system's font (GM-144). */
Given(/^the game button "([^"]+)" shows without scrolling$/, async ({ env }, b) => {
  const button = env.page.locator('#gPanel').getByRole('button', { name: b, exact: true });
  expect(await env.page.locator('#gPanel').evaluate(e => e.scrollTop)).toBe(0);
  await expect(button).toBeInViewport({ ratio: 1 });
});

Given(/^the game panel fits without scrolling$/, async ({ env }) => {
  const d = await env.page.evaluate(() => { const e = document.getElementById('gPanel'); return [e.scrollHeight - e.clientHeight, e.scrollWidth - e.clientWidth]; });
  expect(d[0] <= 1 && d[1] <= 1, JSON.stringify({ d, viewport: env.page.viewportSize() })).toBe(true);
});

// a Settings panel on a phone on its side looks as upright (../../games/README.md 4.6): the panes stacked, shared first, Done below them
Given(/^the Settings panes are stacked with Done below them$/, async ({ env }) => {
  const r = await env.page.evaluate(() => {
    const box = (q) => { const e = document.querySelector('#gPanel ' + q); return e && e.getBoundingClientRect(); };
    const sh = box('.gpane.gshared'), gm = box('.gpane.ggame'), sets = box('.gsets'), acts = box('.gacts');
    return { stacked: !gm || gm.top >= sh.bottom - 1, doneBelow: acts.top >= sets.bottom - 1 };
  });
  expect(r, JSON.stringify(r)).toEqual({ stacked: true, doneBelow: true });
});

// a panel too tall for the screen stays on it and scrolls, so every row and Done can be reached
Given(/^the game panel stays on the screen and scrolls to Done$/, async ({ env }) => {
  const vp = env.page.viewportSize();
  const p = await env.page.locator('#gPanel').boundingBox();
  expect(p.y >= 0 && p.y + p.height <= vp.height + 1, JSON.stringify({ p, vp })).toBe(true);
  const done = env.page.locator('#gPanel .gacts .gbtn', { hasText: 'Done' });
  await done.scrollIntoViewIfNeeded();
  await expect(done).toBeInViewport();
});

// a start, pause or game-over panel on a phone on its side keeps its buttons in a column, as upright (../../games/README.md 4.6)
Given(/^the game panel's buttons are in a column$/, async ({ env }) => {
  const tops = await env.page.evaluate(() => [...document.querySelectorAll('#gPanel .gacts .gbtn')]
    .filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect().top));
  expect(tops.length > 1 && tops.every((t, i) => i === 0 || t > tops[i - 1]), JSON.stringify(tops)).toBe(true);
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

// ---------------------------------------------------------------- the shell's test games by status ("the beta test game")
const TG = '(?:the )?(beta|released) test game';
Given(new RegExp(`^I open the book page of the ${TG}$`), async ({ env }, st) => { await goBook(env, BOOK_OF[testGame(st).title]); });

Given(new RegExp(`^I open the play address of the ${TG}$`), async ({ env }, st) => { await openHash(env, '#play/' + testGame(st).bookId); });

Given(new RegExp(`^the book page shows the ${TG} with a Play button$`), async ({ env }, st) => {
  await expect(env.page.locator('#bookGame')).toContainText(testGame(st).title);
  await expect(env.page.locator('#playBtn')).toBeVisible();
});

Given(new RegExp(`^the address is the (play|book) address of the ${TG}$`), async ({ env }, kind, st) => {
  await expect(env.page).toHaveURL(new RegExp(`#${kind}/${testGame(st).bookId}$`));
});

Given(new RegExp(`^the page heading is the book of the ${TG}$`), async ({ env }, st) => {
  await expect(env.page.locator('.bhead h2')).toHaveText(BOOK_OF[testGame(st).title]);
});

Given(new RegExp(`^the game screen shows the ${TG} with a play area$`), async ({ env }, st) => {
  await expect(env.page.locator(`${GAME} .gtitle`)).toHaveText(testGame(st).title);
  const box = await env.page.locator('#gCanvas').boundingBox();
  expect(box && box.width > 100 && box.height > 100, JSON.stringify(box)).toBe(true);
});

Given(new RegExp(`^I am playing the ${TG} from its book page$`), async ({ env }, st) => { await startPlaying(env, testGame(st).title); });

/** A test game's saved settings on the device: js/games.js keeps every game's under one key, by slug (GM-116). */
const SETS = 'nova-games-settings';
const savedSettings = (env, slug) => env.page.evaluate(([k, s]) => JSON.parse(localStorage.getItem(k) || '{}')[s], [SETS, slug]);
Given(new RegExp(`^the ${TG} has the saved settings '([^']*)'$`), async ({ env }, st, json) => {
  await env.page.evaluate(([k, slug, v]) => {
    const all = JSON.parse(localStorage.getItem(k) || '{}'); all[slug] = JSON.parse(v); localStorage.setItem(k, JSON.stringify(all));
  }, [SETS, testGame(st).slug, json]);
});
/** "are": exactly these; "include": these among others (GM-117 checks only the custom row's own setting). */
Given(new RegExp(`^the saved settings of the ${TG} (are|include) '([^']*)'$`), async ({ env }, st, how, json) => {
  if (how === 'are') await expect.poll(() => savedSettings(env, testGame(st).slug)).toEqual(JSON.parse(json));
  else await expect.poll(() => savedSettings(env, testGame(st).slug)).toMatchObject(JSON.parse(json));
});

Given(new RegExp(`^the card for the book of the ${TG} shows (no|a) game icon$`), async ({ env }, st, no) => {
  const c = await card(env, BOOK_OF[testGame(st).title]);
  await expect(c).toBeVisible();
  await expect(c.locator('.gico')).toHaveCount(no === 'no' ? 0 : 1);
});

Given(new RegExp(`^I tap the game icon on the card for the book of the ${TG}$`), async ({ env }, st) => {
  await (await card(env, BOOK_OF[testGame(st).title])).locator('.gico').click();
});

/** Selects all the text of each visible button, as a long press does, and looks at what the page would copy. */
Given(/^no button on the game screen lets me select its text$/, async ({ env }) => {
  const buttons = await env.page.locator(`${GAME} button:visible`).evaluateAll(all => all.map(b => {
    const s = getSelection();
    s.selectAllChildren(b);
    const text = s.toString().trim();
    s.removeAllRanges();
    return [b.textContent.trim(), text];
  }));
  expect(buttons.length).toBeGreaterThan(1);
  expect(buttons.filter(([, text]) => text)).toEqual([]);
});
