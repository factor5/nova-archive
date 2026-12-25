// Steps for games/deathworld/tests/deathworld.feature (Deadly Zone), in the game-deathworld project only. Shared helpers and steps
// (playing, turning the phone, the game buttons, the sound log) come from tests/steps/games.js. The controls are HTML over the
// Phaser field: buttons carry data-order, data-light, data-repair, data-start and data-next. window.__gameState() returns the
// simulation's state with sel (the chosen gate) and points (page points: each gate's, and a place in the jungle).
import { expect } from '@playwright/test';
import { Given } from '../../../tests/fixtures.js';
import { state, phase, startPlaying, waitGame } from '../../../tests/steps/games.js';
import * as S from '../sim/index.js';

const TITLE = 'Deadly Zone';
const gates = ['top', 'right', 'bottom', 'left'];   // in the simulation's order
const button = (env, sel) => env.page.locator(`#gLayer ${sel}`);
const GAME_TIME = 60_000;   // page-clock ms a step may let pass (times the test speed)

/** Taps the field at one of the state's points, once the scene has drawn and set them. */
async function tapField(env, at) {
  expect(await waitGame(env, () => !!window.__gameState().points), 'the field has drawn').toBe(true);
  const p = at((await state(env)).points);
  await env.page.mouse.click(p.x, p.y);
}
const chosen = (env, i) => waitGame(env, i => window.__gameState().sel === i, i);

Given(/^I order every gate to "([^"]+)"$/, async ({ env }, order) => {
  for (let i = 0; i < 4; i++) {
    await tapField(env, p => p.gates[i]);
    expect(await chosen(env, i), `gate ${i} chosen`).toBe(true);
    await button(env, `[data-order=${order.toLowerCase()}]`).click();
  }
});

Given(/^every gate has the order "([^"]+)"$/, async ({ env }, order) => {
  expect((await state(env)).gates.map(g => g.order)).toEqual(Array(4).fill(order.toLowerCase()));
  await expect(button(env, `[data-order=${order.toLowerCase()}]`)).toHaveAttribute('aria-pressed', 'true');
});

Given(/^I start waves until the run ends$/, async ({ env, $testInfo }) => {
  $testInfo.slow();
  for (let n = 0; n < S.WAVES; n++) {
    await button(env, '[data-start]').click();
    expect(await waitGame(env, () => { const s = window.__gameState(); return !!s.end || s.phase === 'between'; }, null, GAME_TIME), 'the wave ends').toBe(true);
    if ((await state(env)).end) return;
  }
  throw new Error('the run did not end: ' + JSON.stringify((await state(env)).history));
});

Given(/^the final report shows every wave's anger and the needless kills$/, async ({ env }) => {
  const { history } = await state(env), report = button(env, '.dzfinal');
  await expect(report).toContainText('Final report');
  const needless = history.map(h => h.needless).join(', '), anger = history.map(h => Math.round(h.anger * 100) + '%').join(', ');
  const label = await report.locator('svg').getAttribute('aria-label');
  expect(label).toContain(anger);
  expect(label).toContain(needless);
});

Given(/^I continue from the final report$/, async ({ env }) => { await button(env, '[data-next]').click(); });

Given(/^the game over screen says "([^"]+)" with (\d+) people$/, async ({ env }, reason, n) => {
  await phase(env, 'over');
  await expect(env.page.locator('#gPanel h2')).toHaveText(reason);
  await expect(env.page.locator('#gFinal')).toHaveText(String(n));
});

Given(/^a new run waits for its first wave$/, async ({ env }) => {
  await phase(env, 'play');
  expect(await waitGame(env, () => { const s = window.__gameState(); return s.t > 0 && !!s.points; }), 'the new run draws').toBe(true);
  expect(await state(env)).toMatchObject({ phase: 'between', wave: 0, people: S.tuning.people, history: [], end: null });
  await expect(button(env, '[data-start]')).toBeVisible();
});

Given(/^I am playing the last wave of "Deadly Zone" with (\d+) people left$/, async ({ env }, n) => {
  // a fresh run by the real simulation, moved to its last wave with nothing left to come
  await startPlaying(env, TITLE, 3, 7, { state: { ...S.newRun(7), wave: S.WAVES - 1, people: +n, coming: [] } });
});

Given(/^I am playing a wave of "Deadly Zone" with a predator inside a broken top gate$/, async ({ env }) => {
  const s = S.step(S.newRun(7), { type: 'start' }).state;
  Object.assign(s.gates[0], { wall: 0, broken: true });
  s.creatures = [{ id: 900, kind: 'predator', side: 0, gate: 0, attacker: true, innocent: false, traits: [], lane: 0, x: 0, y: -20, hp: 1e6, fear: 0, mode: 'inside', wait: 0, age: 0 }];
  await startPlaying(env, TITLE, 3, 7, { state: s });
});

Given(/^people come out to fight and the People count falls$/, async ({ env }) => {
  expect(await waitGame(env, () => window.__gameState().defenders.length > 0, null, GAME_TIME), 'people come out').toBe(true);
  expect(await waitGame(env, all => window.__gameState().people < all, S.tuning.people, GAME_TIME), 'someone falls').toBe(true);
  await expect(button(env, '.dzpeople b')).toHaveText(String((await state(env)).people));
});

Given(/^the controls say that Guard does nothing at a broken wall$/, async ({ env }) => {
  await expect(button(env, '.dzgate span')).toHaveText('wall broken: Guard does nothing here');
  await expect(button(env, '[data-order=guard]')).toHaveClass(/dead/);
});

Given(/^the book page's best for Deadly Zone is (\d+)$/, async ({ env }, n) => { await expect(env.page.locator('#bookBest')).toHaveText(`Best: ${n}`); });

Given(/^I tap the (top|right|bottom|left) gate on the field$/, async ({ env }, g) => { await tapField(env, p => p.gates[gates.indexOf(g)]); });

Given(/^the controls show "([^"]+)"$/, async ({ env }, name) => {
  expect(await chosen(env, gates.indexOf(name.split(' ')[0].toLowerCase()))).toBe(true);
  await expect(button(env, '.dzgate b')).toHaveText(name);
});

Given(/^I switch its light off$/, async ({ env }) => { await button(env, '[data-light]').click(); });

Given(/^only the right gate is dark$/, async ({ env }) => {
  expect((await state(env)).gates.map(g => g.lit)).toEqual([true, false, true, true]);
  await expect(button(env, '[data-light]')).toHaveAttribute('aria-pressed', 'false');
});

Given(/^I tap the jungle on the field$/, async ({ env }) => { await tapField(env, p => p.jungle); });

Given(/^the drone flies there$/, async ({ env }) => {
  expect(await waitGame(env, () => !!window.__gameState().drones[0].to), 'the drone is sent').toBe(true);
  expect(await waitGame(env, near => { const d = window.__gameState().drones[0]; return !!d.to && Math.hypot(d.x - d.to.x, d.y - d.to.y) < near; }, S.tuning.drone.loop + 2, GAME_TIME), 'the drone arrives').toBe(true);
  const [d] = (await state(env)).drones;
  expect(d.x < 0 && d.y < 0, 'up and to the left, where the tap was').toBe(true);
});

Given(/^the controls and the report are on the screen$/, async ({ env }) => {
  const buttons = button(env, '.dzpanel button, .dzcard button');
  await expect(buttons).toHaveCount(S.ORDERS.length + 3);
  for (const b of await buttons.all()) {
    await expect(b).toBeInViewport({ ratio: 0.99 });
    // nothing covers its middle
    expect(await b.evaluate(e => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && e.contains(t); }), await b.innerText()).toBe(true);
  }
});
