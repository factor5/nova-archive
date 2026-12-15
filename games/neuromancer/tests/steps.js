// Steps for games/neuromancer/tests/neuromancer.feature (Icebreaker), in the game-neuromancer project only.
// Shared helpers and steps (playing, turning the phone, the sound log) come from tests/steps/games.js.
// Tiles are drawn in the canvas; the game state gives the grid layout in canvas pixels, so taps go to a cell's centre.
// The logic scenarios load the game's own grid module (games/neuromancer/grid.js) in the page.
import { expect } from '@playwright/test';
import { Given } from '../../../tests/fixtures.js';
import { state, phase, startPlaying, frames, waitGame } from '../../../tests/steps/games.js';

/** Page time several grids, or a whole run, at test speed may take: longer than one condition usually needs. The game runs
 *  on the page clock the test owns (CLOCKED in tests/steps/games.js), so the waits below advance game time as they check. */
const RUN = 60_000;

/** A tile's connections are 4 bits; a quarter turn clockwise rotates them by one. */
const rot1 = m => ((m << 1) | (m >> 3)) & 15;

function tapsTo(m, sol) {
  for (let q = 0; q < 4; q++, m = rot1(m)) if (m === sol) return q;
  throw new Error(`tile cannot reach its solution: ${m} -> ${sol}`);
}

/** The centre of cell i in page pixels. */
async function cellXY(env, s, i) {
  const b = await env.page.locator('#gCanvas').boundingBox();
  const sx = b.width / await env.page.evaluate(() => document.getElementById('gCanvas').width / Math.min(devicePixelRatio, 2));
  const L = s.layout, n = s.n;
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
    return s && ((s.g === g && s.mode === 'play') || !s.alive);
  }, g, RUN);
  const s = await state(env);
  expect(ok, `grid ${g} not reached: ${JSON.stringify(s)}`).toBe(true);
  expect(s.alive, `died before grid ${g}: ${JSON.stringify(s)}`).toBe(true);
  return s;
}

/** Turn every unlocked path tile to its solution, starting at the entry. */
async function solve(env) {
  const s = await state(env);
  for (const i of s.path) {
    const c = s.cells[i];
    if (!c.lock) await tap(env, s, i, tapsTo(c.m, c.sol));
  }
}

Given(/^I am playing "Icebreaker" (fast|very fast) with seed (\d+) from the Neuromancer book page$/, async ({ env }, speed, seed) => {
  await startPlaying(env, 'Icebreaker', speed === 'fast' ? 3 : 6, seed);
});

Given(/^I solve the grid$/, async ({ env }) => { await solve(env); });

Given(/^the core is cracked, the score is 1 and the clock has more time$/, async ({ env }) => {
  expect(await waitGame(env, () => window.__gameState().cores === 1), 'the core cracked').toBe(true);
  await expect(env.page.locator('#gScore')).toHaveText('1');
});

Given(/^grid (\d+) is under way$/, async ({ env }, g) => {
  const s = await waitGrid(env, g);
  expect(s.added, `the cracked grid should have added time: ${JSON.stringify(s)}`).toBeGreaterThan(0);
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

Given(/^the card was ended by the tap$/, async ({ env }) => { expect((await state(env)).cardEnd).toBe('tap'); });

Given(/^I solve grids until grid (\d+)$/, async ({ env, $testInfo }, g) => {
  $testInfo.slow(); // several grids at test speed
  for (let n = 1; n < g; n++) { await waitGrid(env, n); await solve(env); }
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
  env.i = s.cells.findIndex(c => !c.lock && !c.black);
  env.before = s.cells[env.i].m;
  await tap(env, s, env.i);
});

Given(/^that tile has turned a quarter turn clockwise$/, async ({ env }) => {
  expect((await state(env)).cells[env.i].m).toBe(rot1(env.before));
});

Given(/^I tap a locked tile$/, async ({ env }) => {
  const s = await state(env);
  env.i = s.cells.findIndex(c => c.lock);
  expect(env.i, 'a locked tile on this grid').toBeGreaterThanOrEqual(0);
  env.before = s.cells[env.i].m; env.breakers = s.breakers;
  await tap(env, s, env.i);
});

Given(/^that tile has not turned and is still locked$/, async ({ env }) => {
  const c = (await state(env)).cells[env.i];
  expect(c.m === env.before && c.lock, JSON.stringify(c)).toBe(true);
});

Given(/^I press and hold that tile$/, async ({ env }) => {
  const [x, y] = await cellXY(env, await state(env), env.i);
  const m = env.page.mouse;
  await m.move(x, y); await m.down();
  expect(await waitGame(env, i => !window.__gameState().cells[i].lock, env.i), 'the tile unlocked').toBe(true);
  await m.up();
});

Given(/^it is no longer locked and one icebreaker is spent$/, async ({ env }) => {
  const s = await state(env);
  expect(s.cells[env.i].lock).toBe(false);
  expect(s.breakers).toBe(env.breakers - 1);
});

Given(/^black ICE has gone live$/, async ({ env }) => {
  expect(await waitGame(env, () => window.__gameState().armed), 'black ICE live').toBe(true);
  expect((await state(env)).cells.some(c => c.black)).toBe(true);
});

/** Plan in the page with the game's own grid logic: solve from the entry, and at the first path tile that can point into
 *  black ICE while it is live, turn it that way. */
Given(/^I turn tiles so that the live line touches the black ICE$/, async ({ env }) => {
  const s = await state(env);
  const taps = await env.page.evaluate(async s => {
    const G = await import(new URL('games/neuromancer/grid.js', location.href));
    const g = { n: s.n, r0: s.r0, r1: s.r1, path: s.path, cells: s.cells.map(c => ({ ...c })) }, taps = [];
    for (const i of g.path) {
      const c = g.cells[i];
      if (c.lock) continue;
      let m = c.m;
      for (let q = 1; q < 4; q++) {
        m = G.rot1(m); const old = c.m; c.m = m; const hit = G.touches(g, G.live(g)); c.m = old;
        if (hit) { taps.push([i, q]); return taps; }
      }
      let q = 0; while (c.m !== c.sol) { c.m = G.rot1(c.m); q++; }
      if (q) taps.push([i, q]);
    }
    return null;
  }, s);
  expect(taps, 'no way to touch black ICE on this grid: choose another seed').toBeTruthy();
  for (const [i, q] of taps) await tap(env, s, i, q);
});

Given(/^I generate (\d+) grids of each size with locked and black ICE$/, async ({ env }, count) => {
  env.report = await env.page.evaluate(async count => {
    const G = await import(new URL('games/neuromancer/grid.js', location.href));
    const r = { unsolved: 0, wrongLock: 0, blackOnPath: 0, badStart: 0, grids: 0 };
    for (const n of [4, 5, 6]) for (let s = 1; s <= count; s++) {
      const g = G.makeGrid(G.gridSeed(s, n * 100), { n, locked: 4, black: 3 }); r.grids++;
      const lv0 = G.live(g); if (G.solved(g, lv0) || G.touches(g, lv0)) r.badStart++;
      for (const i of g.path) { const c = g.cells[i]; if (c.black) r.blackOnPath++; if (c.lock && c.m !== c.sol) r.wrongLock++; c.m = c.sol; }
      const lv = G.live(g); if (!G.solved(g, lv) || G.touches(g, lv)) r.unsolved++;
    }
    return r;
  }, count);
  expect(env.report.grids, JSON.stringify(env.report)).toBe(3 * count);
});

const report = (key, env) => expect(env.report[key], JSON.stringify(env.report)).toBe(0);
Given(/^each grid is solved by turning its path tiles to the solution$/, async ({ env }) => { report('unsolved', env); });
Given(/^no locked tile on a solution path is turned the wrong way$/, async ({ env }) => { report('wrongLock', env); });
Given(/^no black ICE sits on a solution path$/, async ({ env }) => { report('blackOnPath', env); });
Given(/^no grid starts solved or with a live line touching black ICE$/, async ({ env }) => { report('badStart', env); });

Given(/^I let creeping ICE lock every tile it can on (\d+) generated grids$/, async ({ env }, count) => {
  env.report = await env.page.evaluate(async count => {
    const G = await import(new URL('games/neuromancer/grid.js', location.href));
    let bad = 0, picks = 0;
    for (let s = 1; s <= count; s++) {
      const g = G.makeGrid(G.gridSeed(s, 7), { n: 6, locked: 4, black: 3 }), R = G.rng(s);
      for (;;) {
        const i = G.creepPick(g, R); if (i < 0) break;
        const c = g.cells[i]; picks++;
        if (c.path || c.black || c.lock) { bad++; break; }
        c.lock = true;
      }
    }
    return { bad, picks };
  }, count);
});

Given(/^it never picks a tile on the solution path, black ICE or a tile already locked$/, async ({ env }) => {
  report('bad', env);
  expect(env.report.picks, JSON.stringify(env.report)).toBeGreaterThan(0);
});

Given(/^the run goes on with the whole grid on the screen$/, async ({ env }) => {
  await phase(env, 'play');
  const s = await state(env);
  const [w, h] = await env.page.evaluate(() => {
    const c = document.getElementById('gCanvas'), d = Math.min(devicePixelRatio, 2);
    return [c.width / d, c.height / d];
  });
  const L = s.layout, n = s.n;
  expect(s.alive && L.x0 >= 0 && L.y0 >= 0 && L.x0 + n * L.cs <= w + 1 && L.y0 + n * L.cs <= h + 1, JSON.stringify({ L, w, h })).toBe(true);
});
