// Steps for games/doomsday-book/tests/doomsday-book.feature (The Weight of the Living), in the game-doomsday-book project only.
// Shared helpers and steps (playing, turning the phone, the game buttons, the best score) come from tests/steps/games.js.
// The panel is HTML over the Phaser map: its buttons carry their action as data attributes (data-act="tend" data-villager="7";
// view-only buttons carry data-ui), so steps click those. window.__gameState() returns the simulation state with the view's
// phase ('dawn', 'day', 'dusk', 'reckoning') and ui (busy, sel, points: each place's screen point in page pixels; card: the
// title card scene's Phaser status, for failure messages).
// A later start is built by replaying the real simulation with tests/start-state.mjs and passed as __gameTest.game.state.
// Tuning values are read from the game's own sim/tuning.js, never written here.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect } from '@playwright/test';
import { Given } from '../../../tests/fixtures.js';
import { T } from '../../../tests/steps/common.js';
import { GAME, state, phase, startPlaying, waitGame } from '../../../tests/steps/games.js';
import TUNING from '../sim/tuning.js';

const TITLE = 'The Weight of the Living';
const START_STATE = fileURLToPath(new URL('./start-state.mjs', import.meta.url));
/** Everything in the simulation is counted in half-hours. */
const half = h => Math.round(h * 2);

function startState(seed, days, ...changes) {
  return JSON.parse(execFileSync('node', [START_STATE, String(seed), String(days), ...changes], { encoding: 'utf8' }));
}

/** Wait until the view is in a condition (JS over s = __gameState()) and no animation is playing, and return the state.
 *  The game runs on the test's page clock (CLOCKED in tests/steps/games.js): this advances game time between checks, up to
 *  `timeout` ms of game time, so walks and title cards take the same frames on every machine. On failure the message holds
 *  the view's state. */
async function view(env, cond, { timeout = T } = {}) {
  if (await waitGame(env, `(s=>!!s&&!s.ui.busy&&!!(${cond}))(window.__gameState())`, null, timeout)) return state(env);
  const s = (await state(env)) || {}, ui = s.ui || {};
  throw new Error(`the game did not reach ${cond} within ${timeout} ms of game time: ` + JSON.stringify({
    phase: s.phase, simPhase: s.simPhase, day: s.day, at: s.at, hours: s.hours, busy: ui.busy, sel: ui.sel, bubble: ui.bubble,
    card: ui.card, consoleErrors: env.consoleErrors }));
}

const act = (env, sel) => env.page.click('#gLayer ' + sel);
const sickVillager = s => s.people.find(v => v.state === 'sick');

/** Taps a place on the Phaser map at its screen point from the test hook, and waits for the panel to show it. */
async function tapPlace(env, pid) {
  const pt = (await view(env, `s.ui.points&&s.ui.points[${JSON.stringify(pid)}]`)).ui.points[pid];   // set once the map has drawn
  await env.page.mouse.click(pt.x, pt.y);
  await view(env, `s.ui.sel===${JSON.stringify(pid)}`);
}

/** The work orders' fold in the list (README 5.1), as the view state and as the heading's aria-expanded. */
async function ordersOpen(env, open) {
  expect((await state(env)).ui.ordersOpen).toBe(open);
  await expect(env.page.locator('#gLayer [data-ui=ordersFold]')).toHaveAttribute('aria-expanded', String(open));
  await expect(env.page.locator('#gLayer .scroll [data-ui=pick]')).toHaveCount(open ? 2 : 0);
}

/** The places that have a row in the list: every household that has not fled, and the Sick-house while it has patients. */
const rowPlaces = s => [...Object.keys(s.households).filter(h => !s.households[h].fled),
  ...(s.people.some(v => v.inSick && v.state !== 'fled' && !(v.state === 'dead' && v.buried)) ? ['sick'] : [])];

/** A place's row is highlighted, in the view state and on screen, and scrolled into view. */
async function rowChosen(env, place) {
  expect((await state(env)).ui.sel).toBe(place);
  await expect(env.page.locator('#gLayer .hr.sel')).toHaveCount(1);
  await expect(env.page.locator(`#gLayer .hr.sel[data-row="${place}"]`)).toBeInViewport();
}

const boxes = env => env.page.evaluate(() => ['.dbm', '.dbp'].map(s => {
  const r = document.querySelector('#gLayer ' + s).getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height };
}));

// ---------------------------------------------------------------- starting a run
Given(/^I am playing "The Weight of the Living"( very fast)? with seed (\d+) from the Doomsday Book book page(?:, starting on (?:day (\d+)|(the last day))( after medicine ran out)?)?$/,
  async ({ env }, fast, seed, day, last, med) => {
    const opts = {};
    if (last) day = TUNING.days; // the run's length is tuning: never written in the scenario
    if (day) opts.state = startState(seed, day - 1, ...(med ? ['medicine=0'] : []));
    // very fast: on the test clock each drawn frame is 16 ms of page time; at speed 32 a title card takes about 4 frames
    // instead of 15 at speed 8, and a title-card frame is the costliest to draw in the CPU-only test browser
    await startPlaying(env, TITLE, fast ? 32 : 1, seed, opts);
    env.start = await view(env, "s.phase==='dawn'", { timeout: T * 3 });
  });

Given(/^motion is allowed$/, async ({ env }) => { await env.page.emulateMedia({ reducedMotion: 'no-preference' }); });

// ---------------------------------------------------------------- dawn
Given(/^the dawn report names the sick villager$/, async ({ env }) => {
  const v = sickVillager(env.start);
  await expect(env.page.locator(`#gLayer .rgh + .rep[data-place="${v.home}"]`)).toContainText('fell sick');
});

Given(/^I give a work order to carry food from a willing household$/, async ({ env }) => {
  await act(env, '[data-ui=pick][data-kind=carry]');
  await act(env, '.dbmodal [data-ui=pickTarget][data-target=east]');
  const s = await state(env);
  for (const h of Object.keys(s.households)) {
    if (s.households[h].willingness <= s.coop
        && await env.page.locator(`#gLayer .dbmodal [data-act=order][data-from=${h}]:not(.off)`).count()) { env.orderFrom = h; break; }
  }
  expect(env.orderFrom, 'a willing household that can carry food').toBeTruthy();
  await act(env, `.dbmodal [data-act=order][data-from=${env.orderFrom}]`);
  await view(env, 's.orders.length===1&&!s.ui.picker');
});

Given(/^the order is listed in the dawn panel$/, async ({ env }) => {
  await expect(env.page.locator('#gLayer .ord')).toHaveCount(1);
  const o = (await state(env)).orders[0];
  expect(o.from === env.orderFrom && o.kind === 'carry', JSON.stringify(o)).toBe(true);
});

async function startDay(env) {
  await act(env, '[data-act=startDay]');
  env.day = await view(env, "s.phase==='day'");
}
Given(/^I start the day$/, async ({ env }) => { await startDay(env); });

// ---------------------------------------------------------------- the day
Given(/^I walk to the sick villager's home( and examine it)?$/, async ({ env }, ex) => {
  const v = sickVillager(await state(env));
  env.sick = v;
  await tapPlace(env, v.home);
  await act(env, `[data-act=walk][data-to="${v.home}"]`);
  env.walked = await view(env, `s.at===${JSON.stringify(v.home)}`);
  if (ex) {
    await act(env, `[data-act=examine][data-household="${v.home}"]`);
    await view(env, `s.hours<${env.walked.hours}`);
  }
});

Given(/^the hours left went down by the walk and the examination$/, async ({ env }) => {
  const s = await state(env), before = env.day;
  const walk = before.hours - env.walked.hours;
  expect(walk).toBeGreaterThan(0);
  expect(s.hours, JSON.stringify({ before: before.hours, walk })).toBe(before.hours - walk - half(TUNING.cost.examine));
});

Given(/^I tap the sick villager's icon$/, async ({ env }) => {
  env.sick = env.sick || sickVillager(await state(env));
  const open = (await state(env)).ui.bubble === env.sick.id;
  await act(env, `[data-ui=person][data-person="${env.sick.id}"]`);
  await view(env, `s.ui.bubble===${open ? 'null' : env.sick.id}`);
});

Given(/^I tend the sick villager$/, async ({ env }) => {
  await act(env, `[data-act=tend][data-villager="${env.sick.id}"]`);
  await view(env, `s.people[${env.sick.id}].tended`);
});

Given(/^the hours and the medicine went down by Tend's cost$/, async ({ env }) => {
  const s = await state(env);
  expect(s.hours).toBe(env.walked.hours - half(TUNING.cost.tend));
  expect(s.medicine).toBe(env.walked.medicine - 1);
});

Given(/^the sick villager is marked tended today$/, async ({ env }) => {
  await expect(env.page.locator(`#gLayer [data-villager-row="${env.sick.id}"]`)).toContainText('tended today');
});

Given(/^I end the day$/, async ({ env }) => {
  await act(env, '[data-act=endDay]');
  await view(env, "s.phase==='dusk'", { timeout: T * 3 });
});

// ---------------------------------------------------------------- dusk and the next dawn
Given(/^the dusk screen lists the evening's events$/, async ({ env }) => {
  const s = await state(env);
  expect(s.ui.dusk.lines.length, JSON.stringify(s.ui.dusk)).toBeGreaterThan(0);
  await expect(env.page.locator('#gLayer .dl').first()).toBeVisible();
  await expect(env.page.locator('#gLayer [data-ui=sleep]')).toBeVisible();
});

Given(/^the dusk screen shows at once, with no title card$/, async ({ env }) => {
  const s = await state(env);
  expect(s.phase === 'dusk' && !s.ui.busy, JSON.stringify({ phase: s.phase, busy: s.ui.busy })).toBe(true);
});

Given(/^I sleep until dawn$/, async ({ env }) => {
  await act(env, '[data-ui=sleep]');
  await view(env, "s.phase==='dawn'||s.phase==='reckoning'", { timeout: T * 3 });
});

Given(/^day 2 dawns with a full day of hours at the Sick-house$/, async ({ env }) => {
  const s = await state(env);
  expect({ day: s.day, phase: s.phase, at: s.at, hours: s.hours }).toEqual({ day: 2, phase: 'dawn', at: 'sick', hours: half(TUNING.hours) });
  await expect(env.page.locator('#gLayer [data-act=startDay]')).toBeVisible();
});

// ---------------------------------------------------------------- the end of the run
Given(/^the reckoning shows$/, async ({ env }) => {
  const s = await view(env, "s.phase==='reckoning'");
  expect(s.end.reason, JSON.stringify(s.end)).toBe('net');
  await expect(env.page.locator('#gLayer [data-ui=continue]')).toBeVisible();
  await phase(env, 'play');
});

Given(/^I continue past the reckoning$/, async ({ env }) => {
  env.living = (await state(env)).ui.living;
  await act(env, '[data-ui=continue]');
  await phase(env, 'over');
});

Given(/^the run ends with the heading "([^"]+)" and the living as the score$/, async ({ env }, h) => {
  await expect(env.page.locator('#gPanel h2')).toHaveText(h);
  await expect(env.page.locator(`${GAME} .gscore`)).toContainText('Living');
  env.final = Number(await env.page.locator('#gFinal').innerText());
  expect(env.final).toBe(env.living);
  expect(env.final).toBeGreaterThanOrEqual(1);
  await expect(env.page.locator('#gPanel .gdetail')).toContainText('households whole');
});

// ---------------------------------------------------------------- dilemma cards
Given(/^the dawn panel shows the card "([^"]+)" in place of the list, and the day cannot start yet$/, async ({ env }, t) => {
  await expect(env.page.locator('#gLayer .dilemma h2')).toHaveText(t);
  await expect(env.page.locator('#gLayer .hr')).toHaveCount(0);
  expect((await state(env)).cards).toEqual(['chest']);
  // a button the rules refuse is marked aria-disabled but stays tappable, so the tap shows the reason
  await env.page.click('#gLayer [data-act=startDay]', { force: true });
  await view(env, 's.ui.msg.length>0');
  expect((await state(env)).phase).toBe('dawn');
});

Given(/^I choose "([^"]+)" on the card$/, async ({ env }, label) => {
  await env.page.click(`#gLayer .dilemma button:has-text("${label}")`);
  await view(env, 's.cards.length===0');
});

Given(/^the medicine is the chest's doses and the day can start$/, async ({ env }) => {
  expect((await state(env)).medicine).toBe(TUNING.chest);
  await expect(env.page.locator('#gLayer .dilemma')).toHaveCount(0);
  await startDay(env);
});

// ---------------------------------------------------------------- the panel's one list (README 5.1, improvement idea 24)
Given(/^the list appears with the work orders open$/, async ({ env }) => {
  await ordersOpen(env, true);
  await expect(env.page.locator('#gLayer .hr').first()).toBeVisible();
});

Given(/^the list shows the work orders open, Last night and a row for each household, with no action icons$/, async ({ env }) => {
  const s = await state(env);
  await ordersOpen(env, true);
  await expect(env.page.locator('#gLayer .dbtabs')).toHaveCount(0);
  await expect(env.page.locator('#gLayer .rgh + .rep')).toBeVisible();
  const rows = env.page.locator('#gLayer .hr');
  await expect(rows).toHaveCount(rowPlaces(s).length);
  expect((await rows.evaluateAll(els => els.map(e => e.dataset.row))).sort()).toEqual(rowPlaces(s).sort());
  await expect(env.page.locator('#gLayer .scroll .aib')).toHaveCount(0);
});

// each household row carries Examine; the walk icon shows on every row but the one where the historian is
Given(/^the work orders are folded and each household row carries its action icons$/, async ({ env }) => {
  const s = await state(env);
  await ordersOpen(env, false);
  const homes = rowPlaces(s).filter(p => p !== 'sick');
  for (const h of homes) await expect(env.page.locator(`#gLayer .hr[data-row="${h}"] .aib[data-act=examine]`)).toHaveCount(1);
  await expect(env.page.locator('#gLayer .hr .aib[data-act=walk]')).toHaveCount(homes.filter(h => h !== s.at).length);
});

Given(/^I tap the sick villager's line under Last night$/, async ({ env }) => {
  env.sick = sickVillager(await state(env));
  await act(env, `.rep[data-place="${env.sick.home}"]`);
  await view(env, `s.ui.sel===${JSON.stringify(env.sick.home)}`);
});

Given(/^the sick villager's household row is highlighted and in view$/, async ({ env }) => { await rowChosen(env, env.sick.home); });

const bubble = env => env.page.locator(`#gLayer .hr[data-row="${env.sick.home}"] .bub[data-villager-row="${env.sick.id}"]`);

Given(/^the sick villager's bubble shows their state, with no action icons$/, async ({ env }) => {
  await expect(bubble(env)).toContainText('sick');
  await expect(env.page.locator('#gLayer .bub')).toHaveCount(1);
  await expect(env.page.locator('#gLayer .bub .aib')).toHaveCount(0);
});

Given(/^the sick villager's bubble offers Tend$/, async ({ env }) => {
  await expect(bubble(env).locator(`.aib[data-act=tend][data-villager="${env.sick.id}"]`)).toBeVisible();
});

Given(/^no bubble shows$/, async ({ env }) => { await expect(env.page.locator('#gLayer .bub')).toHaveCount(0); });

// ---------------------------------------------------------------- the map
const PLACES = { Farm: 'farm' };

Given(/^I tap the (Farm) on the map$/, async ({ env }, place) => { await tapPlace(env, PLACES[place]); });

Given(/^the (Farm)'s row is highlighted and in view, with an icon to walk there$/, async ({ env }, place) => {
  await rowChosen(env, PLACES[place]);
  await expect(env.page.locator(`#gLayer .hr.sel [data-act=walk][data-to=${PLACES[place]}]`)).toBeVisible();
});

// ---------------------------------------------------------------- layout, turning the phone, pause
Given(/^the panel is below the map$/, async ({ env }) => {
  const [m, p] = await boxes(env);
  expect(p.y >= m.y + m.h - 1 && p.w > 200 && m.h > 150, JSON.stringify({ m, p })).toBe(true);
});

Given(/^the panel is beside the map$/, async ({ env }) => {
  await expect.poll(async () => { const [m, p] = await boxes(env); return p.x >= m.x + m.w - 1; }, { timeout: T }).toBe(true);
  const [m, p] = await boxes(env);
  expect(m.h > 150 && p.h > 150, JSON.stringify({ m, p })).toBe(true);
});

Given(/^the run is where it was$/, async ({ env }) => {
  const s = await state(env), w = env.walked;
  expect({ day: s.day, hours: s.hours, at: s.at, phase: s.phase }).toEqual({ day: w.day, hours: w.hours, at: w.at, phase: 'day' });
  await expect(env.page.locator('#gLayer [data-act=endDay]')).toBeVisible();
});

Given(/^the game's panel is hidden$/, async ({ env }) => {
  await phase(env, 'paused');
  await expect(env.page.locator('#gLayer')).toBeHidden();
});

Given(/^the game's panel shows again$/, async ({ env }) => {
  await phase(env, 'play');
  await expect(env.page.locator('#gLayer .dbp')).toBeVisible();
});

Given(/^I hold the phone upright$/, async ({ env }) => { await env.page.setViewportSize({ width: 360, height: 740 }); });

Given(/^the top bar shows the whole title and no score$/, async ({ env }) => {
  await expect(env.page.locator(`${GAME} .gscore`)).toBeHidden({ timeout: T });
  await view(env, "(t => t.scrollWidth <= t.clientWidth)(document.querySelector('#gameRoot .gtitle'))");
});

Given(/^the header strip is tall enough for the living and the best$/, async ({ env }) => {
  // the third line is drawn on the canvas by scenes/map.js when the strip's box is at least 56 px tall (issue #90)
  await view(env, "document.querySelector('#gameRoot .dbh').getBoundingClientRect().height >= 56");
});

Given(/^the top bar shows the score$/, async ({ env }) => { await expect(env.page.locator(`${GAME} .gscore`)).toBeVisible({ timeout: T }); });
