// Steps for games/neuromancer/tests/neuromancer.feature (Icebreaker), in the game-neuromancer project only.
// Shared helpers and steps (playing, turning the phone, the sound log) come from tests/steps/games.js.
// Tiles are drawn in the canvas; the game state is the simulation's (sim/index.js) plus the grid's layout in CSS pixels, so taps
// go to a cell's centre.
// GM-38 plans its taps with the game's own grid module (games/neuromancer/sim/grid.js), loaded in the page.
import { expect } from '@playwright/test';
import { Given } from '../../../tests/fixtures.js';
import { GAME, state, phase, startPlaying, openStart, audio, frames, tick, FRAME, STEP, SEED, waitGame } from '../../../tests/steps/games.js';

/** Page time several grids, or a whole run, at test speed may take: longer than one condition usually needs. The game runs
 *  on the page clock the test owns (CLOCKED in tests/steps/games.js), so the waits below advance game time as they check. */
const RUN = 60_000;

/** A tile's connections are 4 bits; a quarter turn clockwise rotates them by one. */
const rot1 = m => ((m << 1) | (m >> 3)) & 15;

/** How many taps bring tile c to where it belongs, its arrow too if it has one (Neon city). */
function tapsTo(c) {
  for (let q = 0, { m, out } = c; q < 4; q++, m = rot1(m), out = rot1(out)) if (m === c.sol && out === c.outSol) return q;
  throw new Error(`tile cannot reach its solution: ${JSON.stringify(c)}`);
}

/** The centre of cell i in page pixels. */
async function cellXY(env, s, i) {
  const b = await env.page.locator('#gCanvas').boundingBox();
  const sx = b.width / await env.page.evaluate(() => document.getElementById('gCanvas').width / Math.min(devicePixelRatio, 2));
  const L = s.layout, { n } = s.grid;
  return [b.x + (L.x0 + (i % n + 0.5) * L.cs) * sx, b.y + (L.y0 + (Math.floor(i / n) + 0.5) * L.cs) * sx];
}

async function tap(env, s, i, times = 1) {
  const [x, y] = await cellXY(env, s, i);
  for (let k = 0; k < times; k++) await env.page.mouse.click(x, y);
}

/** Wait until grid g is in play, and fail if the run ended first. */
async function waitGrid(env, g) {
  const ok = await waitGame(env, g => {
    const s = window.__gameState();
    return s && ((s.grid.number === g && s.mode === 'play') || s.end);
  }, g, RUN);
  const s = await state(env);
  expect(ok, `grid ${g} not reached: ${JSON.stringify(s)}`).toBe(true);
  expect(s.end, `died before grid ${g}: ${JSON.stringify(s)}`).toBeNull();
  return s;
}

/** Turn every path tile to its solution, starting at the entry; a lock in the way is broken first. */
async function solve(env) {
  const { path } = (await state(env)).grid;
  for (const i of path) {
    const s = await state(env), c = s.grid.cells[i];   // as it is by now: a linked tile turns with its other one
    if (s.mode !== 'play') return;
    const taps = tapsTo(c);
    if (!taps) continue;
    if (c.lock) { env.i = i; await hold(env); }
    await tap(env, s, i, taps);
  }
}

/** The test browser draws without a graphics chip, so a frame of the full picture is dear (about 40 ms here): "very fast" lets
 *  each one count for more, for the scenarios that play long. */
const VERY_FAST = 20;
Given(/^I am playing "Icebreaker" (fast|very fast) with seed (\d+) from the Neuromancer book page$/, async ({ env }, speed, seed) => {
  await startPlaying(env, 'Icebreaker', speed === 'fast' ? 3 : VERY_FAST, seed);
});

/** Where the app keeps every game's settings on the device, by slug (js/games.js). */
const SETS = 'nova-games-settings';
Given(/^my Icebreaker theme is "([^"]+)"$/, async ({ env }, theme) => {
  await env.page.evaluate(([k, theme]) => localStorage.setItem(k, JSON.stringify({ neuromancer: { theme } })), [SETS, theme]);
});
Given(/^my Icebreaker theme is saved as "([^"]+)"$/, async ({ env }, theme) => {
  expect(await env.page.evaluate(k => JSON.parse(localStorage.getItem(k)).neuromancer.theme, SETS)).toBe(theme);
});

/** The run's theme, in the picture and round it (frame.css goes by data-look). */
Given(/^the game wears the theme "([^"]+)"$/, async ({ env }, theme) => {
  expect((await state(env)).look.theme).toBe(theme);
  await expect(env.page.locator(GAME)).toHaveAttribute('data-look', theme);
});

Given(/^I solve the grid$/, async ({ env }) => { await solve(env); });

Given(/^I join the shard to the line and solve the grid$/, async ({ env }) => {
  const s = await state(env);
  expect(s.grid.cells.some(c => c.shard), 'a shard on this grid').toBe(true);
  // the shard's tile and those that lead to it have a place where they belong, though they are not on the path
  for (const [i, c] of s.grid.cells.entries()) if (c.sol && !c.path) await tap(env, s, i, tapsTo(c));
  await solve(env);
  env.breakers = (await state(env)).breakers;
});

Given(/^the grid card tells of the icebreaker I won$/, async ({ env }) => {
  expect(await waitGame(env, () => window.__gameState().mode === 'card'), 'the grid card').toBe(true);
  const s = await state(env);
  expect([s.card.shard, s.breakers]).toEqual([true, env.breakers + 1]);
  await expect(env.page.locator('.ibc-gained')).toHaveText('+1 icebreaker');
});

Given(/^the new icebreaker sounds after the crack$/, async ({ env }) => {
  expect(await waitGame(env, () => { const { log } = window.__gameAudio(); return log.includes('gain') && log.indexOf('crack') < log.indexOf('gain'); }), 'the sound of a new icebreaker').toBe(true);
});

Given(/^the core is cracked, the score is 1 and the clock has more time$/, async ({ env }) => {
  expect(await waitGame(env, () => window.__gameState().cores === 1), 'the core cracked').toBe(true);
  await expect(env.page.locator('#gScore')).toHaveText('1');
});

Given(/^grid (\d+) is under way$/, async ({ env }, g) => {
  const s = await waitGrid(env, g);
  expect(s.card.added, `the cracked grid should have added time: ${JSON.stringify(s)}`).toBeGreaterThan(0);
});

// Reduced motion is on in every scenario; the light and the strike take their time only without it.
Given(/^motion is allowed$/, async ({ env }) => { await env.page.emulateMedia({ reducedMotion: 'no-preference' }); });

// One step of work a frame (README 11.5): the page's clock stands still within a frame, so otherwise all of it is done in one.
Given(/^the start screen of "Icebreaker" while its pictures are still being made$/, async ({ env }) => {
  await openStart(env, 'Icebreaker', 1, SEED, { bakeMs: 0 });
  expect((await state(env)).look.ready).toBe(false);
});

const bar = env => env.page.getByRole('progressbar', { name: 'Loading' });

Given(/^a loading bar shows and grows while the clock stands still$/, async ({ env }) => {
  await expect(bar(env)).toBeVisible();
  const before = await state(env), share = Number(await bar(env).getAttribute('aria-valuenow'));
  expect(await waitGame(env, v => Number(document.querySelector('[role=progressbar]').getAttribute('aria-valuenow')) > v, share), 'the bar grows').toBe(true);
  const s = await state(env);
  expect([s.look.ready, s.tick, s.clock]).toEqual([false, 0, before.clock]);
});

Given(/^the pictures are made$/, async ({ env }) => {
  await env.page.evaluate(() => { window.__gameTest.game.bakeMs = 1; });   // the rest of the work in the next frame
  expect(await waitGame(env, () => window.__gameState().look.ready), 'the pictures are made').toBe(true);
});

Given(/^the loading bar goes and the clock runs$/, async ({ env }) => {
  const { clock } = await state(env);
  expect(await waitGame(env, c => window.__gameState().clock < c, clock), 'the clock runs').toBe(true);
  await expect(bar(env)).toBeHidden();
});

Given(/^the core does not crack before the light has reached it$/, async ({ env }) => {
  let s = await state(env);
  expect(s.look.arrived, 'the light is still on its way').toBe(false);
  for (; !s.look.arrived; s = await state(env)) {
    expect([s.mode, s.modeTicks, s.cores], JSON.stringify(s.look)).toEqual(['live', 0, 0]);
    await tick(env, STEP);
  }
});

Given(/^the grid card shows$/, async ({ env }) => {
  expect(await waitGame(env, () => window.__gameState().mode === 'card'), 'the grid card').toBe(true);
});

/** Tap until the card goes: the first taps may come before the card takes them. */
Given(/^I tap the grid card until it goes$/, async ({ env }) => {
  expect(await waitGame(env, () => window.__gameState().mode === 'card'), 'the grid card').toBe(true);
  const b = await env.page.locator('#gCanvas').boundingBox();
  for (let k = 0; k < 100 && (await state(env)).mode === 'card'; k++) {
    await env.page.mouse.click(b.x + b.width / 2, b.y + b.height * 0.8);
    await frames(env, 6);
  }
});

Given(/^the card was ended by the tap$/, async ({ env }) => { expect((await state(env)).card.endedBy).toBe('tap'); });

Given(/^I solve grids until grid (\d+)$/, async ({ env, $testInfo }, g) => {
  $testInfo.slow(); // several grids at test speed
  for (let n = (await state(env)).grid.number; n < g; n++) { await waitGrid(env, n); await solve(env); }
  await waitGrid(env, g);
});

Given(/^I wait for the clock to run out$/, async ({ env, $testInfo }) => {
  $testInfo.slow(); // the rest of the run at test speed
  await phase(env, 'over', RUN);
  env.final = Number(await env.page.locator('#gFinal').innerText());
});

Given(/^the run ends with the heading "([^"]+)" and a tip$/, async ({ env }, h) => {
  await phase(env, 'over');
  await expect(env.page.locator('#gPanel h2')).toContainText(h);
  await expect(env.page.locator('#gPanel .gtip')).toBeVisible();
});

Given(/^I tap a tile that is not locked$/, async ({ env }) => {
  const s = await state(env);
  env.i = s.grid.cells.findIndex(c => !c.lock && !c.black);
  env.before = s.grid.cells[env.i].m;
  await tap(env, s, env.i);
});

Given(/^that tile has turned a quarter turn clockwise$/, async ({ env }) => {
  expect((await state(env)).grid.cells[env.i].m).toBe(rot1(env.before));
});

Given(/^I tap a locked tile$/, async ({ env }) => {
  const s = await state(env);
  env.i = s.grid.cells.findIndex(c => c.lock);
  expect(env.i, 'a locked tile on this grid').toBeGreaterThanOrEqual(0);
  env.before = s.grid.cells[env.i].m; env.breakers = s.breakers;
  await tap(env, s, env.i);
});

Given(/^that tile has not turned and is still locked$/, async ({ env }) => {
  const c = (await state(env)).grid.cells[env.i];
  expect(c.m === env.before && c.lock, JSON.stringify(c)).toBe(true);
});

Given(/^I press and hold a locked tile$/, async ({ env }) => {
  env.i = (await state(env)).grid.cells.findIndex(c => c.lock);
  expect(env.i, 'a locked tile on this grid').toBeGreaterThanOrEqual(0);
  await hold(env);
});
Given(/^I press and hold (?:that|the set) tile$/, async ({ env }) => { await hold(env); });
async function hold(env) {
  const [x, y] = await cellXY(env, await state(env), env.i);
  const m = env.page.mouse;
  await m.move(x, y); await m.down();
  expect(await waitGame(env, i => { const c = window.__gameState().grid.cells[i]; return !c.lock && c.left !== 0; }, env.i), 'the tile free').toBe(true);
  await m.up();
}

Given(/^it is no longer locked and one icebreaker is spent$/, async ({ env }) => {
  const s = await state(env);
  expect(s.grid.cells[env.i].lock).toBe(false);
  expect(s.breakers).toBe(env.breakers - 1);
});

Given(/^black ICE has gone live$/, async ({ env }) => {
  expect(await waitGame(env, () => window.__gameState().arming === 0), 'black ICE live').toBe(true);
  expect((await state(env)).grid.cells.some(c => c.black)).toBe(true);
});

/** Plan in the page with the game's own grid logic: solve from the entry, and at the first path tile that can point into
 *  black ICE while it is live, turn it that way. */
Given(/^I turn tiles so that the live line touches the black ICE$/, async ({ env }) => {
  const s = await state(env);
  const taps = await env.page.evaluate(async s => {
    const G = await import(new URL('games/neuromancer/sim/grid.js', location.href));
    const g = s.grid, taps = [];
    for (const i of g.path) {
      const c = g.cells[i];
      if (c.lock && G.stands(c)) continue;
      const breaks = c.lock;   // a lock in the way
      const turn = i => { for (const j of G.turnsWith(g, i)) G.turnCell(g.cells[j]); };
      for (let q = 1; q < 4; q++) {
        turn(i); const hit = G.touches(g, G.live(g));
        if (hit) { taps.push([i, q, breaks]); return taps; }
      }
      turn(i);   // once round
      let q = 0; while (!G.stands(c)) { turn(i); q++; }
      if (q) taps.push([i, q, breaks]);
    }
    return null;
  }, s);
  expect(taps, 'no way to touch black ICE on this grid: choose another seed').toBeTruthy();
  for (const [i, q, breaks] of taps) {
    if (breaks) { env.i = i; await hold(env); }
    await tap(env, s, i, q);
  }
});

Given(/^the game over screen waits until the black ICE has struck$/, async ({ env }) => {
  let s = await state(env);
  expect(s.end, JSON.stringify(s)).toEqual({ by: 'black' });
  expect(s.look.struck, 'the tile is still in the air').toBe(false);
  for (; !s.look.struck; s = await state(env)) {
    await expect(env.page.locator('#gPanel')).toBeHidden();
    expect((await audio(env)).log).not.toContain('burn');
    await tick(env, FRAME);
  }
  await expect(env.page.locator('#gPanel')).toBeHidden();   // and the strike itself is seen
});

Given(/^the run goes on with the whole grid and its case on the screen$/, async ({ env }) => {
  await phase(env, 'play');
  const s = await state(env);
  const [w, h] = await env.page.evaluate(() => {
    const c = document.getElementById('gCanvas'), d = Math.min(devicePixelRatio, 2);
    return [c.width / d, c.height / d];
  });
  const L = s.layout, { n } = s.grid;
  const past = L.cs / 2;   // how far the case reaches past the grid, above and below
  expect(!s.end && L.x0 >= 0 && L.y0 - past >= L.hud && L.x0 + n * L.cs <= w + 1 && L.y0 + n * L.cs + past <= h + 1, JSON.stringify({ L, w, h })).toBe(true);
});

/** The themes' icons for the Theme row (README 11.9). */
const ICON = /\/games\/neuromancer\/icons\/([\w-]+)\.webp(\?.*)?$/;
Given(/^the downloads of the theme icons are noted$/, async ({ env }) => {
  env.themeIcons = new Set();
  env.ctx.on('response', r => { const m = ICON.exec(r.url()); if (m && r.ok()) env.themeIcons.add(m[1]); });
});
Given(/^the icon of every theme has been downloaded$/, async ({ env }) => {
  const { settings } = await env.page.evaluate(async () => (await fetch('games/neuromancer/game.json')).json());
  const themes = settings.find(s => s.id === 'theme').options.map(([id]) => id).sort();
  await expect.poll(() => [...env.themeIcons].sort()).toEqual(themes);
});
Given(/^the theme icons cannot be downloaded$/, async ({ env }) => {
  await env.ctx.route(ICON, r => r.abort());
});
Given(/^the Board row shows only the names of the boards$/, async ({ env }) => {
  await expect(env.page.locator('.ibt button').first()).toBeVisible();
  await expect(env.page.locator('.ibt img')).toHaveCount(0);
  for (const b of await env.page.locator('.ibt button').all()) await expect(b).toHaveText(/\w/);
});

/** Linked tiles, Foundry's special rule (README 12.9). */
Given(/^I tap one of two linked tiles$/, async ({ env }) => {
  const s = await state(env), pair = s.grid.cells.flatMap((c, i) => c.link === 1 ? [i] : []);
  expect(pair, 'a linked pair on this grid').toHaveLength(2);
  env.pair = pair.map(i => [i, s.grid.cells[i].m]);
  await tap(env, s, pair[0]);
});
Given(/^both have turned a quarter turn clockwise$/, async ({ env }) => {
  const { cells } = (await state(env)).grid;
  for (const [i, before] of env.pair) expect(cells[i].m, `tile ${i}`).toBe(rot1(before));
});

/** One-way tiles, Neon city's special rule (README 12.11). */
Given(/^this grid has one-way tiles$/, async ({ env }) => {
  expect((await state(env)).grid.cells.some(c => c.out && c.path), 'a one-way tile on the route').toBe(true);
});

/** Dark tiles, Black glass's special rule (README 12.12). */
Given(/^I tap a dark tile$/, async ({ env }) => {
  const s = await state(env);
  env.i = s.grid.cells.findIndex(c => c.dark);
  expect(env.i, 'a dark tile on this grid').toBeGreaterThanOrEqual(0);
  env.before = s.grid.cells[env.i].m;
  await tap(env, s, env.i);
});
Given(/^that tile has turned and is open$/, async ({ env }) => {
  const { m, dark } = (await state(env)).grid.cells[env.i];
  expect([m, dark]).toEqual([rot1(env.before), false]);
});

/** Crossing tiles, Network's special rule (README 12.13). */
Given(/^the route of this grid runs twice through a crossing tile$/, async ({ env }) => {
  const { cells, path } = (await state(env)).grid, crossing = cells.findIndex(c => c.cross);
  expect(crossing, 'a crossing tile on this grid').toBeGreaterThanOrEqual(0);
  expect(path.filter(i => i === crossing)).toHaveLength(2);
});

/** Brittle tiles, Biomech's special rule (README 12.14): one off the route, so the grid can still be solved. */
Given(/^I turn a brittle tile until it sets$/, async ({ env }) => {
  const s = await state(env);
  env.i = s.grid.cells.findIndex(c => c.left !== null && !c.path);
  expect(env.i, 'a brittle tile off the route of this grid').toBeGreaterThanOrEqual(0);
  env.breakers = s.breakers;
  await tap(env, s, env.i, s.grid.cells[env.i].left);
  expect((await state(env)).grid.cells[env.i].left).toBe(0);
});
Given(/^that tile can be turned again and one icebreaker is spent$/, async ({ env }) => {
  await expect.poll(async () => (await state(env)).grid.cells[env.i].left).toBeGreaterThan(0);
  const s = await state(env), { m } = s.grid.cells[env.i];
  expect(s.breakers).toBe(env.breakers - 1);
  await tap(env, s, env.i);
  expect((await state(env)).grid.cells[env.i].m).toBe(rot1(m));
});

/** Two cores, Synapse's special rule (README 12.15): the route's tiles come in order, so its first part ends at the first core. */
Given(/^my line reaches only the first of two cores$/, async ({ env }) => {
  const s = await state(env), { cells, path, n, r1, r2 } = s.grid, first = r1 * n + n - 1;
  expect(r2, 'a second core on this grid').not.toBeNull();
  for (const i of path.slice(0, path.indexOf(first) + 1)) await tap(env, s, i, tapsTo(cells[i]));
  expect((await state(env)).live, 'the line at the first core').toContain(first);
});
Given(/^the grid is not cracked$/, async ({ env }) => {
  const s = await state(env);
  expect([s.mode, s.cores, s.grid.number]).toEqual(['play', s.grid.number - 1, s.grid.number]);
});

/** Best scores, one for each board (README 12.9); Network's has the plain name it had before the boards had their own. */
Given(/^my best score in Icebreaker on Network is (\d+)$/, async ({ env }, n) => {
  await env.page.evaluate(n => localStorage.setItem('nova-games-best', JSON.stringify({ 'neuromancer#2': n })), Number(n));
});
Given(/^the top bar shows the best score (\d+)$/, async ({ env }, n) => { await expect(env.page.locator('#gBest')).toHaveText(String(n)); });
Given(/^the game over screen says "([^"]+)" for the best score$/, async ({ env }, words) => { await expect(env.page.locator('#gPanel .gbest')).toHaveText(words); });
Given(/^the game panel shows "([^"]+)"$/, async ({ env }, words) => { await expect(env.page.locator('#bookBest')).toHaveText(words); });

/** How to play's list of what is what (README 12.7): a row for each thing, and one for the special rule of the board (every board the scenarios use here has one). */
const explained = async page => {
  const rows = page.locator('.gpanel .ibh'), { THINGS } = await import('../whatiswhat.js');
  await expect(rows).toHaveCount(THINGS.length + 1);
  for (const row of await rows.all()) { await expect(row.locator('b')).toHaveText(/\w/); await expect(row.locator('p')).toHaveText(/\w/); }
  return rows;
};
Given(/^each thing in How to play has its name and a picture of the "(\w+)" board$/, async ({ env }, theme) => {
  const rows = await explained(env.page);
  for (const row of await rows.all()) await expect(row.locator('.ibh-pic')).toHaveCSS('background-image', new RegExp(`/help/${theme}\\.webp`));
});
Given(/^How to play also explains "([^"]+)", with a picture$/, async ({ env }, name) => {
  const row = (await explained(env.page)).filter({ has: env.page.locator('b', { hasText: name }) });
  await expect(row.locator('.ibh-pic')).toHaveCSS('background-image', /\.webp/);
});
Given(/^the pictures for How to play cannot be downloaded$/, async ({ env }) => {
  await env.ctx.route(/\/games\/neuromancer\/help\/[\w-]+\.webp(\?.*)?$/, r => r.abort());
});
Given(/^each thing in How to play has its name and no picture$/, async ({ env }) => {
  await explained(env.page);
  await expect(env.page.locator('.ibh-pic')).toHaveCount(0);
});
