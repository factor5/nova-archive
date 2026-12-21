// Steps for games/forever-war/tests/forever-war.feature (Long Tour), in the game-forever-war project only.
// Shared helpers and steps (playing, moving, turning the phone, the sound log) come from tests/steps/games.js.
// window.__gameState() is the simulation's state (games/forever-war/sim/index.js) with the run's ship, enemy family and seed added: mode ('fight', 'card', 'pick', 'travel'), tour, years,
// stasis, offer, upgrades, player {x, y, armour}, w and h (world units) and, after death, end {by, stasis}. The jump card and
// the upgrade choice are HTML in the engine's layer: the upgrades are buttons with data-upgrade (README 10.6).
// "fast" and "very fast" both run at test speed 30: each Phaser frame is costly in the test browser, so fewer frames per run.
import { expect } from '@playwright/test';
import { Given } from '../../../tests/fixtures.js';
import { state, phase, startPlaying, frames, waitGame, setting, FAST, FRAME } from '../../../tests/steps/games.js';
import T from '../sim/tuning.js';
import { shipFor } from '../scenes/ships.js';
import { FAMILIES, familyFor } from '../scenes/enemies.js';
import { gaugeCounts } from '../frame.js';

/** Page time a whole run may take: longer than one condition usually needs. The game runs on the page clock the test owns
 *  (CLOCKED in tests/steps/games.js), so the waits below advance game time as they check. */
const RUN = 120_000;
const UPGRADE = '#gLayer [data-upgrade]';
/** How near a strike's centre may come before the test player steps away (world units): its radius, the player's, and room. */
const ROOM = T.strike.r + T.playerR + 12;

/** Keys for a unit direction (x, y): an axis's key is pressed when that axis is more than AXIS of the way (about 22°). */
const AXIS = 0.38;
const KEYS = (x, y) => [x < -AXIS && 'ArrowLeft', x > AXIS && 'ArrowRight', y < -AXIS && 'ArrowUp', y > AXIS && 'ArrowDown'].filter(Boolean);
/** Within this distance of a wall (world units) the test player steps towards the middle instead of into the edge. */
const WALL = 60;
const reachedMode = (s, mode, tour) => !!s.end || (s.mode === mode && (!tour || s.tour === tour));
const strikesNear = s => (s.mode === 'fight' ? s.strikes.filter(k => Math.hypot(k.x - s.player.x, k.y - s.player.y) < ROOM) : []);

/** Play on while dodging strikes (README 4.8) until the game reaches `mode` (and `tour`, if given) or the run ends. With no
 *  strike near the player, game time runs until one shows; with one near, the player steps away from it one frame at a time.
 *  Strikes now hit a player who stands still, so a scenario that must get through tours steers out of them; the rifle still
 *  holds off the enemies. Returns whether the condition held before the budget ran out. */
async function dodgeUntil(env, mode, tour) {
  const page = env.page;
  for (const end = Date.now() + RUN; Date.now() < end;) {
    // the page-side check repeats reachedMode and strikesNear: a function sent to the page cannot use Node's
    const ok = await waitGame(env, ([mode, tour, room]) => {
      const s = window.__gameState();
      return !!s.end || (s.mode === mode && (!tour || s.tour === tour))
        || (s.mode === 'fight' && s.strikes.some(k => Math.hypot(k.x - s.player.x, k.y - s.player.y) < room));
    }, [mode, tour, ROOM], RUN, FRAME);   // every frame: at test speed one frame is about half a second of game time
    const s = await state(env);
    if (!ok || reachedMode(s, mode, tour)) return ok;
    const p = s.player;
    let x = 0, y = 0;
    for (const k of strikesNear(s)) {
      const d = Math.hypot(p.x - k.x, p.y - k.y);
      if (d < 1) { x += 1; continue; }
      x += (p.x - k.x) / d; y += (p.y - k.y) / d;
    }
    // near a wall, step towards the middle on that axis instead of into the edge
    if (p.x < WALL || p.x > s.w - WALL) x = p.x < s.w / 2 ? 1 : -1;
    if (p.y < WALL || p.y > s.h - WALL) y = p.y < s.h / 2 ? 1 : -1;
    const n = Math.hypot(x, y) || 1, keys = KEYS(x / n, y / n);
    for (const k of keys) await page.keyboard.down(k);
    await frames(env, 1);
    for (const k of keys) await page.keyboard.up(k);
  }
  return false;
}

/** Play on, dodging strikes, until the game reaches `mode` (and `tour`, if given), and fail if the player died first. */
async function waitMode(env, mode, tour) {
  const ok = await dodgeUntil(env, mode, tour);
  const s = await state(env);
  expect(ok, `${mode} ${tour ?? ''} not reached: ${JSON.stringify(brief(s))}`).toBe(true);
  expect(s.end, `died before ${mode} ${tour ?? ''}: ${JSON.stringify(brief(s))}`).toBeNull();
  return s;
}

/** The parts of the state worth a failure message (the field's enemies and shots would bury it). */
const brief = s => s && { mode: s.mode, tour: s.tour, t: s.t, tourT: s.tourT, years: s.years, stasis: s.stasis, end: s.end,
  player: s.player, offer: s.offer, upgrades: s.upgrades, w: s.w, h: s.h, enemies: s.enemies.length };

/** Pick armour when it is offered (a test run should get through), otherwise the first card. */
async function pickSafely(env) {
  const s = await state(env);
  await env.page.keyboard.press(s.offer.includes('armour') ? String(s.offer.indexOf('armour') + 1) : '1');
}

Given(/^I am playing "Long Tour" very fast with seed (\d+) from the The Forever War book page$/, async ({ env }, seed) => {
  await startPlaying(env, 'Long Tour', FAST['Long Tour'], seed);
});

Given(/^I drag to the left on the play area and hold$/, async ({ env }) => {
  env.x0 = (await state(env)).player.x;
  const b = await env.page.locator('#gCanvas').boundingBox();
  const cx = b.x + b.width * 0.6, cy = b.y + b.height * 0.6;
  const m = env.page.mouse;
  await m.move(cx, cy); await m.down(); await m.move(cx - 80, cy, { steps: 6 });
  await frames(env, 30);
});

/** Dodging strikes (waitMode): the rifle holds off the first tour's enemies. */
Given(/^I survive the first tour$/, async ({ env }) => {
  env.years0 = (await state(env)).years;
  await waitMode(env, 'pick', 1);
});

Given(/^the jump card adds between 20 and 300 years to the score$/, async ({ env }) => {
  const s = await state(env);
  const added = s.years - env.years0;
  expect(added >= 20 && added <= 300, JSON.stringify(brief(s))).toBe(true);
  await expect(env.page.locator('#gScore')).toHaveText(String(s.years));
});

Given(/^I pick upgrade 1$/, async ({ env }) => {
  env.offer = (await state(env)).offer;
  await env.page.keyboard.press('1');
  await waitMode(env, 'fight', 2);
});

/** The upgrade choice is HTML: tap the second card's button. */
Given(/^I tap the second upgrade card$/, async ({ env }) => {
  await expect(env.page.locator(UPGRADE)).toHaveCount(2);
  const s = await state(env);
  env.offer = s.offer; env.up0 = s.upgrades;
  await expect(env.page.locator(UPGRADE).nth(1)).toHaveAttribute('data-upgrade', s.offer[1]);
  await env.page.locator(UPGRADE).nth(1).click();
});

Given(/^that upgrade is applied$/, async ({ env }) => {
  const s = await waitMode(env, 'fight', 2);
  const n = env.offer[1];
  expect(s.upgrades[n], `${n}: ${JSON.stringify(env.up0)} -> ${JSON.stringify(s.upgrades)}`).toBe(env.up0[n] + 1);
});

Given(/^tour (\d+) is under way$/, async ({ env }, n) => {
  const s = await state(env);
  expect(s.tour === n && s.mode === 'fight' && !s.end, JSON.stringify(brief(s))).toBe(true);
  await expect(env.page.locator(UPGRADE)).toHaveCount(0);
});

/** Stand still and take the first upgrade at every jump: the enemy outgrows a player who does not move within a few tours. */
Given(/^I hold my ground until the run ends$/, async ({ env, $testInfo }) => {
  $testInfo.slow(); // the whole run, a few tours, takes longer than the usual scenario timeout
  for (;;) {
    const ended = await waitGame(env, () => { const s = window.__gameState(); return !!s.end || s.mode === 'pick'; }, null, RUN);
    const s = await state(env);
    expect(ended, `no jump or end of run: ${JSON.stringify(brief(s))}`).toBe(true);
    if (s.end) break;
    await env.page.keyboard.press('1');
    expect(await waitGame(env, () => { const s = window.__gameState(); return !!s.end || s.mode !== 'pick'; }), 'the pick taken').toBe(true);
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

/** The simulation never says "blade": in a stasis tour the blade swings (swungAt) and the rifle fires no shot (README 4.5). */
Given(/^tour (\d+) is a stasis field and the weapon is the blade$/, async ({ env }, n) => {
  let s = await state(env);
  expect(s.tour === n && s.stasis && s.mode === 'fight', JSON.stringify(brief(s))).toBe(true);
  const swung = await waitGame(env, n => { const s = window.__gameState(); return !!s.end || s.tour !== n || s.swungAt != null; }, n, RUN);
  s = await state(env);
  expect(swung && s.tour === n && s.swungAt != null, `no blade swing in tour ${n}: ${JSON.stringify(brief(s))}`).toBe(true);
  expect(s.shots, 'no rifle shots in a stasis field').toEqual([]);
});

Given(/^the tour goes on with the player on the screen$/, async ({ env }) => {
  await phase(env, 'play');
  const s = await state(env);
  const c = await env.page.locator('#gCanvas').boundingBox();
  const info = JSON.stringify({ s: brief(s), c });
  expect(s.end, info).toBeNull();
  // world units: the shorter side is 360, so the world is 360 high and wider than tall, and the player is inside it
  expect(s.h, info).toBeCloseTo(360, 3);
  expect(Math.abs(s.w - 360 * c.width / c.height) < 2, info).toBe(true);
  expect(s.player.x >= 0 && s.player.x <= s.w && s.player.y >= 0 && s.player.y <= s.h, info).toBe(true);
});

// ---------------------------------------------------------------- the player's ship (README 4.10)
// The run's ship and seed are in window.__gameState() as ship and seed. Random's pick is worked out here with the game's own
// shipFor, so the check does not depend on which ship a seed happens to give.
Given(/^the run flies the ship Random picks for its seed$/, async ({ env }) => {
  const s = await state(env);
  expect(s.ship, `seed ${s.seed}`).toBe(shipFor(s.seed));
});

Given(/^the run flies the ship "([^"]+)"$/, async ({ env }, name) => {
  await phase(env, 'play');
  await expect.poll(async () => (await state(env)).ship).toBe(name.toLowerCase());   // the key is the name in lower case
});

/** GM-119: the Ship stepper (README 4.10). "Next ship" steps through every choice once and back to the first; each choice shows
 *  in the row (data-choice) and its picture canvas is not blank. The wiring to scenes/ships.js, not how a ship looks. */
Given(/^stepping through every "([^"]+)" choice shows each one with a picture$/, async ({ env }, name) => {
  const row = env.page.locator(setting(name));
  const count = await row.locator('.lts-dots button').count();
  expect(count, 'a dot per choice').toBeGreaterThan(1);
  const first = await row.getAttribute('data-choice');
  const seen = new Set();
  for (let i = 0; i < count; i++) {
    const label = await row.getAttribute('data-choice');
    seen.add(label);
    await expect(row.locator('.lts-name')).toHaveText(label);
    const inked = await row.locator('canvas').evaluate(c => {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      for (let k = 3; k < d.length; k += 4) if (d[k]) return true;
      return false;
    });
    expect(inked, `the picture of ${label} is not blank`).toBe(true);
    await row.getByRole('button', { name: 'Next ship', exact: true }).click();
  }
  expect(seen.size, 'every choice was shown once').toBe(count);
  await expect(row).toHaveAttribute('data-choice', first);
});

// ---------------------------------------------------------------- the enemies' looks (README 4.11)
// The run's enemy family is in window.__gameState() as family. Its pick is worked out here with the game's own familyFor, so
// the check does not depend on which family a seed happens to give. How the enemies look is not tested.
Given(/^the run meets the enemy family its seed picks$/, async ({ env }) => {
  const s = await state(env);
  expect(FAMILIES, `seed ${s.seed}`).toContain(s.family);
  expect(s.family, `seed ${s.seed}`).toBe(familyFor(s.seed));
});

// ---------------------------------------------------------------- the frame that reacts to play (README 4.13)
// frame.js fills the engine's strip: lamps (.ltf-lamp, data-lamp on, off or socket), the counter's digits (.ltf-cell) and the
// gauge's segments (.ltf-bar.you i.on, .ltf-bar.foe i.on). The wiring to the state, not how any of it looks.
const lit = env => env.page.locator('#gStrip .ltf-lamp[data-lamp=on]').count();

Given(/^the armour lamps show the player's armour(, one fewer than before)?$/, async ({ env }, fewer) => {
  const s = await state(env);
  await expect(env.page.locator('#gStrip .ltf-lamp')).toHaveCount(T.armourMax);
  expect(await lit(env), JSON.stringify(brief(s))).toBe(s.player.armour);
  if (fewer) expect(s.player.armour, JSON.stringify(brief(s))).toBe(env.lit0 - 1);
  env.lit0 = s.player.armour;
});

/** Normal speed: the red edge lasts a moment of play time, which one frame at test speed 30 would step over. A player standing
 *  still may get through a tour untouched, so the test player walks into the nearest strike (README 4.8) until it is hit. */
Given(/^I walk into a strike until an armour hit$/, async ({ env }) => {
  const hitShown = () => document.getElementById('gameRoot').hasAttribute('data-hit');
  for (const end = Date.now() + RUN; Date.now() < end;) {
    const ok = await waitGame(env, () => document.getElementById('gameRoot').hasAttribute('data-hit')
      || (window.__gameState().strikes || []).length > 0, null, RUN, FRAME);
    if (await env.page.evaluate(hitShown)) return;
    const s = await state(env);
    expect(ok && !s.end, `no strike and no hit: ${JSON.stringify(brief(s))}`).toBe(true);
    const p = s.player, k = s.strikes.reduce((a, b) => (Math.hypot(b.x - p.x, b.y - p.y) < Math.hypot(a.x - p.x, a.y - p.y) ? b : a));
    const d = Math.hypot(k.x - p.x, k.y - p.y), keys = d > 4 ? KEYS((k.x - p.x) / d, (k.y - p.y) / d) : [];
    for (const key of keys) await env.page.keyboard.down(key);
    await frames(env, 2);
    for (const key of keys) await env.page.keyboard.up(key);
  }
  throw new Error(`no armour hit: ${JSON.stringify(brief(await state(env)))}`);
});

/** The digits roll a flap at a time (page time), so wait for them to settle on the score. */
Given(/^the years counter in the frame rolls to the score$/, async ({ env }) => {
  const years = (await state(env)).years;
  const want = String(years).padStart(5, '0');
  const ok = await waitGame(env, want => [...document.querySelectorAll('#gStrip .ltf-cell')].map(c => c.textContent).join('') === want, want);
  const got = await env.page.locator('#gStrip .ltf-cell').allTextContents();
  expect(ok, `counter ${got.join('')}, years ${years}`).toBe(true);
});

Given(/^the tech-gap gauge shows the upgrades taken and the years$/, async ({ env }) => {
  const s = await state(env);
  const want = gaugeCounts(Object.values(s.upgrades).reduce((a, b) => a + b, 0), s.years);
  await expect(env.page.locator('#gStrip .ltf-bar.you i.on')).toHaveCount(want.you);
  await expect(env.page.locator('#gStrip .ltf-bar.foe i.on')).toHaveCount(want.foe);
});
