// Steps for games/deathworld/tests/deathworld.feature (Wildward), in the game-deathworld project only. Shared helpers and steps
// (playing, turning the phone, the game buttons) come from tests/steps/games.js. window.__gameState() returns
// {t, ran, shown, look, land, offer, built, forests, phase, wave, people, tools, shut, gates, creatures}: shown is the map's place on the page, {x, y, width, height, turned};
// look counts the looks of the town and the land from 0 (LOOKS in tuning.js), and land is how dark the land is;
// offer: the two ids to choose from, or null; built: {turret, electric}, the gate that has each, or null; forests: how many still stand;
// giant: {state, x, y} or null; turn: whether the weapons can be, or have been, put down in this wave; quiet: whether they have; shut: whether the barricade is closed now; held: the species in the trap, or null; guardian: {state, hurt, warned, x, y}, or null; burrowers: [{state, x, y}]; sam: whether Sam has come to the town; redWaves: how many this wave has had; phase is prepare, wave, report, chapter, fled (the dark ending) or over; tools lists {id, at, on, blasts}; creatures lists {id, species, count, mood, shows, state, goal,
// x, y}, x and y in the map's units (sim/map.js). The panel, the key and the places to tap are HTML (scenes/panel.js). The test
// options `waves` and `people` give a short run with every tool and no cards, `guardian`, `sam` and `feelings` the first wave that has the Guardian, Sam and the red waves, `chapters` a short story, without offers unless
// `offers` has them.
import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { Given } from '../../../tests/fixtures.js';
import { SEED, openStart, phase, startPlaying, state, tick, waitGame } from '../../../tests/steps/games.js';
import { MAP } from '../sim/map.js';
import { leftBehind, lookAt } from '../tuning.js';

const layer = (env, q) => env.page.locator('#gLayer ' + q), key = env => layer(env, '.dzkey');

Given(/^the whole map is on the screen beside or above the panel$/, async ({ env }) => {
  expect(await waitGame(env, () => !!window.__gameState().shown), 'the map is drawn').toBe(true);
  const { shown: m } = await state(env), stage = await env.page.locator('#gCanvas').boundingBox(), k = await layer(env, '.dzpanel').boundingBox();
  const info = JSON.stringify({ m, stage, k });
  expect(m.x >= stage.x - 1 && m.y >= stage.y - 1 && m.x + m.width <= stage.x + stage.width + 1 && m.y + m.height <= stage.y + stage.height + 1, info).toBe(true);
  expect(m.y + m.height <= k.y + 1 || m.x + m.width <= k.x + 1, info).toBe(true);
  for (const b of await layer(env, '.dzpanel button:visible').all()) await expect(b).toBeInViewport({ ratio: 0.99 });
});

/** The pictures are cut out of the painted map: one of a single colour means that nothing was painted there. */
Given(/^the key has a picture for "([^"]+)"$/, async ({ env }, names) => {
  await expect(key(env).locator('li:visible')).toHaveText(names.split(', '));
  for (const li of await key(env).locator('li:visible').all()) await expect(li).toBeInViewport({ ratio: 0.99 });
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

/** Herds and Hunters that are sure to meet, and one more herd to see on the map when the phone has turned. */
const MEETING = [[
  { species: 'grazers', count: 6, from: 'north', at: 0.5 }, { species: 'grazers', count: 5, from: 'west', at: 3 },
  { species: 'hunter', from: 'east', at: 9 }, { species: 'hunter', from: 'west', at: 26 }, { species: 'hunter', from: 'east', at: 42 },
]];
/** Faster than usual: every drawn frame costs real time in the test browser, and the creatures need a while to meet. */
Given(/^I am watching the creatures of "([^"]+)"$/, async ({ env }, game) => {
  await startPlaying(env, game, 6, SEED, { waves: MEETING });
  await layer(env, '.dzgo').click();
});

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

// ---------------------------------------------------------------- the panel, the tools and the end of a run
Given(/^I am playing a "([^"]+)" wave of one herd from the north$/, async ({ env }, game) => {
  await startPlaying(env, game, 4, SEED, { people: 20, waves: [[{ species: 'grazers', count: 5, from: 'north', at: 0.5 }]] });
});
Given(/^I am playing a "([^"]+)" wave of Hunters against a small town$/, async ({ env, $testInfo }, game) => {
  $testInfo.slow();
  await startPlaying(env, game, 8, SEED, { people: 1, waves: [['west', 'west', 'west'].map((from, i) => ({ species: 'hunter', from, at: 0.5 + i }))] });
});
Given(/^the first version, Deadly Zone, has left a best score of (\d+)$/, async ({ env }, n) => {
  await env.page.evaluate(n => localStorage.setItem('nova-games-best', JSON.stringify({ deathworld: n })), n);
});

/** The panel follows the run on the game's next frame. */
const button = (env, name) => layer(env, `button:text-is("${name}")`);
const toolButton = (env, name) => layer(env, '.dztool').filter({ has: env.page.locator(`b:text-is("${name}")`) });
const toolId = name => name.toLowerCase().replace(' ', '');
const spot = (env, node) => layer(env, `[data-node="${node}"]`);
Given(/^I tap "([^"]+)" under the map$/, async ({ env }, name) => { await button(env, name).click(); });
Given(/^I tap the tool "([^"]+)"$/, async ({ env }, name) => { await toolButton(env, name).click(); });
Given(/^I tap the junction "([^"]+)"$/, async ({ env }, node) => { await spot(env, node).click(); });
Given(/^the key is closed$/, async ({ env }) => { await expect(key(env)).toBeHidden(); });
Given(/^I place "([^"]+)" on the junction "([^"]+)"$/, async ({ env }, name, node) => {
  if (await toolButton(env, name).getAttribute('data-chosen') === null) await toolButton(env, name).click();
  await spot(env, node).click();
});
Given(/^the tool "([^"]+)" says "([^"]+)"$/, async ({ env }, name, text) => { await expect(toolButton(env, name).locator('span')).toHaveText(text); });
Given(/^"([^"]+)" stands on the junction "([^"]+)"$/, async ({ env }, name, node) => {
  expect((await state(env)).tools.find(t => t.id === toolId(name)).at).toBe(node);
});
/** A little towards the dead end, where the places overlap. */
Given(/^I tap the map at the junction "([^"]+)"$/, async ({ env }, node) => {
  const { x, y } = await middle(spot(env, node));
  await env.page.mouse.click(x - 6, y - 6);
});
/** Press on `from`, move to the page point `to` in a few steps, let go. */
async function dragTo(env, from, to) {
  const b = await from.boundingBox(), { mouse } = env.page;
  await mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await mouse.down();
  await mouse.move(to.x, to.y, { steps: 5 });
  await mouse.up();
}
const middle = async at => { const b = await at.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
Given(/^I drag "([^"]+)" from its button to the junction "([^"]+)"$/, async ({ env }, name, node) => { await dragTo(env, toolButton(env, name), await middle(spot(env, node))); });
Given(/^I drag the tool on the junction "([^"]+)" to the junction "([^"]+)"$/, async ({ env }, from, node) => { await dragTo(env, spot(env, from), await middle(spot(env, node))); });
Given(/^I drag the tool on the junction "([^"]+)" away from every junction$/, async ({ env }, from) => { await dragTo(env, spot(env, from), await middle(layer(env, '.dzinfo'))); });
Given(/^I pick up the tool on the junction "([^"]+)" and hold it$/, async ({ env }, node) => {
  const { x, y } = await middle(spot(env, node)), { mouse } = env.page;
  await mouse.move(x, y);
  await mouse.down();
  await mouse.move(x + 40, y + 40, { steps: 4 });
});
Given(/^I let the tool go on the junction "([^"]+)"$/, async ({ env }, node) => {
  const { x, y } = await middle(spot(env, node));
  await env.page.mouse.move(x, y, { steps: 4 });
  await env.page.mouse.up();
});
/** The game's own clock runs on; only the simulation of the wave stands still. */
Given(/^the wave (waits|goes on)$/, async ({ env }, how) => {
  await tick(env, 100);   // the panel's change reaches the next frame
  const a = await state(env);
  expect(a.phase).toBe('wave');
  expect(await waitGame(env, t => window.__gameState().t > t + 1, a.t), 'a second is played').toBe(true);
  const { ran } = await state(env);
  if (how === 'waits') expect(ran).toBe(a.ran); else expect(ran).toBeGreaterThan(a.ran);
});
Given(/^I can move no other tool$/, async ({ env }) => { await expect(button(env, 'No moves left')).toBeDisabled(); });
Given(/^the map shows "([^"]+)" at the way in "([^"]+)" and nothing at the others$/, async ({ env }, text, from) => {
  await expect(layer(env, '.dzfrom:visible')).toHaveCount(1);
  await expect(layer(env, `.dzfrom[data-from=${from}]`)).toHaveText(text);
});
Given(/^I hold the speed button$/, async ({ env }) => {
  const { x, y } = await middle(layer(env, '.dzfast'));
  await env.page.mouse.move(x, y);
  await env.page.mouse.down();
});
/** The finger has slipped off the button before it lets go. */
Given(/^I let go of the speed button beside it$/, async ({ env }) => {
  const { x, y } = await middle(layer(env, '.dzinfo'));
  await env.page.mouse.move(x, y);
  await env.page.mouse.up();
});
/** How far a walking herd gets for each second played: the button must reach the simulation, not only the panel. */
Given(/^the wave runs at (\d) times the speed$/, async ({ env }, n) => {
  await expect(layer(env, '.dzfast')).toHaveAttribute('aria-pressed', String(Number(n) === 2));
  const walks = () => { const s = window.__gameState(), [c] = s.creatures; return c && c.y > 5 ? { t: s.t, ran: s.ran } : false; };
  expect(await waitGame(env, walks), JSON.stringify(await state(env))).toBe(true);
  const a = await env.page.evaluate(walks);
  expect(await waitGame(env, t => window.__gameState().t > t + 1, a.t), 'a second is played').toBe(true);
  const b = await state(env);
  expect((b.ran - a.ran) / (b.t - a.t), JSON.stringify([a, b])).toBeCloseTo(Number(n), 1);
});
Given(/^every line of How to play after the first three has a picture$/, async ({ env }) => {
  const lines = await env.page.locator('#gPanel p').evaluateAll(ps => ps.map(p => {
    const cv = p.querySelector('canvas');
    return cv ? new Set(new Uint32Array(cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data.buffer)).size > 5 : null;
  }));
  expect(lines.slice(0, 3)).toEqual([null, null, null]);
  expect(lines.length).toBeGreaterThan(3);
  expect(lines.slice(3).every(Boolean), JSON.stringify(lines)).toBe(true);
});

/** What the page shows of the town, of open ground that no light reaches and of a tool's button, kept from the first wave to the last. */
const looksNow = async env => [await pictureAt(env, MAP.town), await pictureAt(env, { x: 25, y: 535 }), await toolButton(env, 'Light 1').locator('canvas').screenshot()];
const before = new WeakMap();
Given(/^I am playing three "([^"]+)" waves of one herd each$/, async ({ env }, game) => {
  const wave = [{ species: 'grazers', count: 5, from: 'north', at: 0.5 }];
  await startPlaying(env, game, 6, SEED, { people: 20, waves: [wave, wave, wave] });
});
Given(/^the map looks as in wave (\d+)$/, async ({ env }, n) => {
  expect(await waitGame(env, look => window.__gameState().look === look, Number(n) - 1), JSON.stringify(await state(env))).toBe(true);
  if (!before.has(env)) before.set(env, await looksNow(env));
});
Given(/^the wave under way is (\d+)$/, async ({ env }, n) => {
  const s = await state(env);
  expect([s.phase, s.wave]).toEqual(['wave', Number(n)]);
});
Given(/^the town, the land and the button of "Light 1" are drawn in another way than before$/, async ({ env }) => {
  const was = before.get(env);
  // the new picture fades in, and until then the old one, with the same ship as in wave 1, still shows
  await expect.poll(async () => { await tick(env, 100); return (await looksNow(env)).map((p, i) => p.equals(was[i])); }).toEqual([false, false, false]);
});

/** One picture in every corner once the change has faded, and the same mood in all of them. */
Given(/^the frame is (peaceful|wary|furious)$/, async ({ env }, mood) => {
  const game = env.page.locator('.game');
  await expect(game).toHaveAttribute('data-mood', String(['peaceful', 'wary', 'furious'].indexOf(mood)));
  await expect(game.locator('.gc > svg')).toHaveCount(4);
});

const herdAt = ({ x, y }) => window.__gameState().creatures.some(c => c.species === 'grazers' && Math.hypot(c.x - x, c.y - y) < 1);
Given(/^the herd (stands at|leaves) the junction "([^"]+)"$/, async ({ env }, how, node) => {
  const { x, y } = MAP.nodes[node], stands = how === 'stands at';
  expect(await waitGame(env, stands ? herdAt : ({ x, y }) => window.__gameState().creatures.some(c => Math.hypot(c.x - x, c.y - y) > 20), { x, y }), JSON.stringify(await state(env))).toBe(true);
  if (!stands) return;
  await tick(env, 500);
  expect(await env.page.evaluate(herdAt, { x, y }), 'it stays there').toBe(true);
});
Given(/^the herd runs, alarmed$/, async ({ env }) => {
  const [herd] = (await state(env)).creatures;
  expect([herd.state, herd.mood]).toEqual(['fleeing', 'alarmed']);
});

Given(/^the report says "([^"]+)" and lists (\d+) creatures?$/, async ({ env, $testInfo }, text, n) => {
  $testInfo.slow();
  expect(await waitGame(env, () => window.__gameState().phase === 'report', null, 30000), JSON.stringify(await state(env))).toBe(true);
  await expect(layer(env, '.dzreport h3')).toContainText(text);
  await expect(layer(env, '.dzreport li')).toHaveCount(n);
});
Given(/^the game is over with "([^"]+)" and (\d+) people$/, async ({ env }, reason, people) => {
  await phase(env, 'over');
  await expect(env.page.locator('#gPanel h2')).toHaveText(reason);
  await expect(env.page.locator('#gFinal')).toHaveText(String(people));
});
Given(/^the game over screen says "([^"]+)"$/, async ({ env }, text) => { await expect(env.page.locator('#gPanel .gdetail')).toContainText(text); });
Given(/^the best score is new$/, async ({ env }) => { await expect(env.page.locator('#gPanel .gbest')).toHaveText('New best score!'); });

// ---------------------------------------------------------------- the story: cards, chapters and what is saved
const oneHerd = [{ species: 'grazers', count: 5, from: 'north', at: 0.5 }];
const story = second => ({ people: 20, chapters: [{ name: 'Arrival', waves: [oneHerd] }, { name: 'Steel', waves: [second] }] });
const card = env => layer(env, '.dzstory');
Given(/^I am playing a "([^"]+)" story of two short chapters$/, async ({ env }, game) => { await startPlaying(env, game, 6, SEED, story(oneHerd)); });
Given(/^I open the start screen of a "([^"]+)" story of two short chapters$/, async ({ env }, game) => { await openStart(env, game, 6, SEED, story(oneHerd)); });
Given(/^I open the start screen of "([^"]+)"$/, async ({ env }, game) => { await openStart(env, game); });
Given(/^the start screen tells the diary's first page( and no rules)?$/, async ({ env }, only) => {
  await expect(env.page.locator('#gPanel .gintro')).toHaveText([/^We came down at dawn/, /trails/, /happy here/]);
  if (only) await expect(env.page.locator('#gPanel p:not(.gintro)')).toHaveCount(0);
});
Given(/^the start screen tells nothing of the diary$/, async ({ env }) => { await expect(env.page.locator('#gPanel .gintro')).toHaveCount(0); });
/** The names of the game's own buttons, in their order, without the notes under them. */
Given(/^the start screen offers "([^"]+)"$/, async ({ env }, names) => {
  await phase(env, 'start');
  await expect.poll(() => env.page.locator('#gPanel [data-g=item]').evaluateAll(all => all.map(b => (b.querySelector('b') ?? b).textContent).join(', '))).toBe(names);
});
Given(/^I open the start screen of a "([^"]+)" story whose second chapter is lost$/, async ({ env, $testInfo }, game) => {
  $testInfo.slow();
  await openStart(env, game, 8, SEED, story([0.5, 1.5, 2.5].map(at => ({ species: 'hunter', from: 'west', at }))));
});
Given(/^an earlier "Wildward" game has saved chapters that start with ([\d, ]+) people$/, async ({ env }, starts) => {
  const { slug, edition } = JSON.parse(readFileSync(new URL('../game.json', import.meta.url)));
  await env.page.evaluate(([k, starts]) => localStorage.setItem('nova-games-progress', JSON.stringify({ [k]: { starts } })), [`${slug}#${edition}`, starts.split(', ').map(Number)]);
});
Given(/^the card "([^"]+)" lies over the map$/, async ({ env }, title) => { await expect(card(env).locator('h3')).toHaveText(title); });
Given(/^the card says "([^"]+)"$/, async ({ env }, text) => { await expect(card(env)).toContainText(text); });
Given(/^no card lies over the map$/, async ({ env }) => { await expect(card(env)).toBeHidden(); });
Given(/^I tap "([^"]+)" on the card$/, async ({ env }, name) => { await card(env).locator(`button:text-is("${name}")`).click(); });
Given(/^I have only the tools "([^"]+)"$/, async ({ env }, names) => { await expect(layer(env, '.dztool:visible b')).toHaveText(names.split(', ')); });
Given(/^(\d+) (?:people live|person lives) in the town$/, async ({ env }, n) => { await expect(layer(env, '[data-is=people]')).toHaveText(String(n)); });
Given(/^more people live in the town than the (\d+) at the start$/, async ({ env }, n) => { expect((await state(env)).people).toBeGreaterThan(Number(n)); });

// ---------------------------------------------------------------- a wave in two groups
Given(/^I am playing a "([^"]+)" wave whose second group comes from the east$/, async ({ env }, game) => {
  await startPlaying(env, game, 4, SEED, { people: 20, waves: [[{ species: 'grazers', count: 5, from: 'north', at: 0.5 }, { species: 'grazers', count: 3, from: 'east', at: 12, group: 1 }]] });
});
const from = (env, id) => layer(env, `.dzfrom[data-from=${id}]`);
Given(/^the way in "([^"]+)" shows "([^"]+)" and the way in "([^"]+)" shows "([^"]+)"$/, async ({ env }, a, textA, b, textB) => {
  await expect(from(env, a)).toHaveText(textA);
  await expect(from(env, b)).toHaveText(textB);
});
Given(/^I have (\d) moves in this wave$/, async ({ env }, n) => {
  expect(await waitGame(env, n => document.querySelector('#gLayer .dzgo').textContent === `Move a tool (${n} left)`, Number(n)), `${n} moves`).toBe(true);
});
Given(/^only the way in "([^"]+)" shows what is still to come, "([^"]+)"$/, async ({ env }, id, text) => {
  expect(await waitGame(env, () => document.querySelectorAll('#gLayer .dzfrom:not([hidden])').length === 1), 'the first group has come in').toBe(true);
  await expect(from(env, id)).toHaveText(text);
});
Given(/^the way in "([^"]+)" blinks before the second group comes$/, async ({ env }, id) => {
  expect(await waitGame(env, () => !!document.querySelector('#gLayer .dzfrom[data-soon]:not([hidden])')), 'it blinks').toBe(true);
  await expect(from(env, id)).toHaveAttribute('data-soon', '');
  expect((await state(env)).creatures.some(c => c.count === 3), 'the group is not there yet').toBe(false);
});
Given(/^no way in shows anything more$/, async ({ env }) => { await expect(layer(env, '.dzfrom:visible')).toHaveCount(0); });

// ---------------------------------------------------------------- the offers between waves
const OFFERS = { before: [null, ['turret', 'blast'], ['party', 'move']], harmful: ['party', 'turret'], kill: 0, turret: 'northGate', electric: 'westGate', burn: 0, plant: { x: 205, y: 195, rx: 28, ry: 18 }, away: [null, null, 1], extra: [[], [], [{ species: 'hunter', from: 'west', at: 8 }]] };
const withOffers = offers => ({ people: 20, offers, chapters: [{ name: 'Arrival', waves: [oneHerd, oneHerd] }, { name: 'Steel', waves: [oneHerd] }] });
Given(/^I am playing a "([^"]+)" story with offers$/, async ({ env, $testInfo }, game) => {
  $testInfo.slow();
  await startPlaying(env, game, 6, SEED, withOffers(OFFERS));
});
Given(/^I am playing a "([^"]+)" story with a fire to choose$/, async ({ env, $testInfo }, game) => {
  $testInfo.slow();
  await startPlaying(env, game, 6, SEED, withOffers({ ...OFFERS, before: [null, ['burn', 'plant'], null], harmful: [] }));   // no harm: only the fire changes the land
});
Given(/^(\d) forests stand$/, async ({ env }, n) => { expect((await state(env)).forests).toBe(Number(n)); });
Given(/^each of the two offers shows its place on a small map$/, async ({ env }) => {
  await expect(card(env).locator('.dzoffer .dzplace')).toHaveCount(2);
});
/** How much greener than grey the map is inside a forest, off the paths: the mean over a small picture. */
async function green(env, { x, y }) {
  const png = (await pictureAt(env, { x: x + 25, y })).toString('base64');
  return env.page.evaluate(async png => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob()), cv = new OffscreenCanvas(image.width, image.height), c = cv.getContext('2d');
    c.drawImage(image, 0, 0);
    const { data } = c.getImageData(0, 0, cv.width, cv.height);
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) sum += data[i + 1] - (data[i] + data[i + 2]) / 2;
    return sum / (data.length / 4);
  }, png);
}
Given(/^the forest that burned is black and another one still green$/, async ({ env }) => {
  const [burnt, other] = [MAP.forest[OFFERS.burn], MAP.forest[2]];
  await expect.poll(async () => { await tick(env, 100); return (await green(env, other)) - (await green(env, burnt)); }).toBeGreaterThan(15);
});
const offer = (env, name) => card(env).locator('.dzoffer').filter({ has: env.page.locator(`b:text-is("${name}")`) });
Given(/^only the offer "([^"]+)" is marked as harmful$/, async ({ env }, name) => {
  await expect(card(env).locator('.dzoffer')).toHaveCount(2);
  await expect(card(env).locator('.dzharm')).toHaveCount(1);
  await expect(offer(env, name).locator('.dzharm')).toBeVisible();
});
Given(/^nothing is built before I choose$/, async ({ env }) => {
  await expect(button(env, 'Choose one')).toBeDisabled();
  expect((await state(env)).built).toEqual({ turret: null, electric: null });
});
Given(/^I choose "([^"]+)" of the two offers$/, async ({ env }, name) => {
  await offer(env, name).click();
  await expect(offer(env, name)).toHaveAttribute('aria-pressed', 'true');
  await button(env, `Choose ${name.toLowerCase()}`).click();
});
Given(/^a turret stands at one gate$/, async ({ env }) => { expect((await state(env)).built.turret).toBe('northGate'); });
Given(/^the valley is as dark as harm can make it$/, async ({ env }) => {
  const { look, land } = await state(env);
  expect(land).toBe(lookAt(look, 1).land);
  expect(land).toBeGreaterThan(lookAt(look, 0).land);
});

// ---------------------------------------------------------------- the barricade
Given(/^only the places "([^"]+)" are free$/, async ({ env }, nodes) => {
  await expect.poll(() => layer(env, '.dzspot[data-free]').evaluateAll(all => all.map(s => s.dataset.node).join(', '))).toBe(nodes);
});
Given(/^the line under the map says "([^"]+)"$/, async ({ env }, text) => {
  await waitGame(env, text => document.querySelector('#gLayer .dzinfo').textContent === text, text);
  await expect(layer(env, '.dzinfo')).toHaveText(text);
});
Given(/^the herd waits behind the barricade until it opens, and then leaves$/, async ({ env }) => {
  expect(await waitGame(env, () => window.__gameState().creatures[0].state === 'waiting'), 'it waits').toBe(true);
  expect((await state(env)).shut).toBe(true);
  expect(await waitGame(env, () => !window.__gameState().shut), 'the barricade opens').toBe(true);
  expect(await waitGame(env, () => !['waiting', 'eating'].includes(window.__gameState().creatures[0]?.state)), 'it leaves').toBe(true);
});

// ---------------------------------------------------------------- the trap
Given(/^I am playing a "([^"]+)" wave of one herd from the north, a Hunter long after it, and one more wave$/, async ({ env }, game) => {
  const herd = { species: 'grazers', count: 5, from: 'north', at: 0.5 };
  await startPlaying(env, game, 4, SEED, { people: 20, waves: [[herd, { species: 'hunter', from: 'north', at: 48 }], [herd]] });
});
Given(/^the herd has (\d+) Grazers left$/, async ({ env }, n) => { expect((await state(env)).creatures.find(c => c.species === 'grazers').count).toBe(Number(n)); });
Given(/^the Hunter sniffs at the trap$/, async ({ env, $testInfo }) => {
  $testInfo.slow();
  expect(await waitGame(env, () => window.__gameState().creatures.some(c => c.state === 'sniffing'), null, 30000), 'it sniffs').toBe(true);
  expect((await state(env)).held).toBe('grazers');
});
Given(/^the Hunter runs$/, async ({ env }) => {
  expect(await waitGame(env, () => window.__gameState().creatures.some(c => c.species === 'hunter' && c.state === 'fleeing')), 'it runs').toBe(true);
});
Given(/^the report says that the herd lost one Grazer to the trap$/, async ({ env, $testInfo }) => {
  $testInfo.slow();
  expect(await waitGame(env, () => window.__gameState().phase === 'report', null, 30000), JSON.stringify(await state(env))).toBe(true);
  await expect(layer(env, '.dzreport')).toContainText('Lost 1 to the trap and left');
});

// ---------------------------------------------------------------- the Guardian
Given(/^I am playing a "([^"]+)" wave of a herd and a Hunter that passes the Guardian$/, async ({ env }, game) => {
  await startPlaying(env, game, 4, SEED, { people: 20, guardian: 0, waves: [[{ species: 'grazers', count: 5, from: 'west', at: 0.5 }, { species: 'hunter', from: 'north', at: 4 }]] });
});
Given(/^the report also says "([^"]+)"$/, async ({ env }, text) => { await expect(layer(env, '.dzreport')).toContainText(text); });
Given(/^the Guardian is quiet at home$/, async ({ env }) => {
  expect(await waitGame(env, () => { const g = window.__gameState().guardian; return g.state === 'home' && !g.warned; }), JSON.stringify(await state(env))).toBe(true);
});
Given(/^the Guardian leaves its place$/, async ({ env }) => {
  const { x, y } = MAP.nodes[MAP.lair.node];
  expect(await waitGame(env, ([x, y, r]) => { const g = window.__gameState().guardian; return g.state === 'raging' && Math.hypot(g.x - x, g.y - y) > r; }, [x, y, MAP.lair.r]), JSON.stringify(await state(env))).toBe(true);
});

// ---------------------------------------------------------------- the Burrowers
Given(/^I am playing a "([^"]+)" wave of a herd and a Burrower$/, async ({ env }, game) => {
  await startPlaying(env, game, 4, SEED, { people: 20, waves: [[{ species: 'grazers', count: 5, from: 'north', at: 0.5 }, { species: 'burrower', from: 'soil', at: 1 }]] });
});
Given(/^the map shows "([^"]+)" at the edge of the soft soil$/, async ({ env }, text) => { await expect(layer(env, '.dzfrom[data-from=soil]')).toHaveText(text); });
Given(/^the Burrower comes near the siren$/, async ({ env }) => {
  const near = ({ x, y }) => window.__gameState().burrowers.some(c => c.state === 'digging' && Math.hypot(c.x - x, c.y - y) < 70);
  expect(await waitGame(env, near, MAP.nodes.k), JSON.stringify(await state(env))).toBe(true);
});

// ---------------------------------------------------------------- Sam
Given(/^I am playing a "([^"]+)" wave of a herd, with Sam in the town$/, async ({ env }, game) => {
  await startPlaying(env, game, 4, SEED, { people: 20, sam: 0, waves: [[{ species: 'grazers', count: 5, from: 'north', at: 0.5 }]] });
});
/** The key names what the map shows. */
Given(/^Sam stands beside the gate$/, async ({ env }) => {
  expect((await state(env)).sam).toBe(true);
  await button(env, 'Key').click();
  await expect(layer(env, '.dzkey li:visible').filter({ hasText: 'Sam' })).toHaveCount(1);
  await button(env, 'Close the key').click();
});
Given(/^I sound the siren when the herd is on the map$/, async ({ env }) => {
  expect(await waitGame(env, () => window.__gameState().creatures.length > 0)).toBe(true);
  await layer(env, '[data-tool=siren]').click();
});
Given(/^Sam says under the report "([^"]+)"$/, async ({ env }, text) => {
  await expect(layer(env, '.dzsays')).toContainText(text);
  await expect(layer(env, '.dzsays').getByRole('img', { name: 'Sam Strong' })).toBeVisible();
});
Given(/^the diary's page "([^"]+)" is open (with|without) Sam's picture, and Sam is (not in|in) the town$/, async ({ env }, title, how, where) => {
  await expect(card(env).locator('h3')).toHaveText(title);
  await expect(card(env).getByRole('img', { name: 'Sam Strong' })).toHaveCount(how === 'with' ? 1 : 0);
  expect((await state(env)).sam).toBe(where === 'in');
});

// ---------------------------------------------------------------- the red waves
Given(/^I am playing a "([^"]+)" wave of a herd, with red waves$/, async ({ env }, game) => {
  await startPlaying(env, game, 4, SEED, { people: 20, feelings: 0, waves: [[{ species: 'grazers', count: 5, from: 'north', at: 0.5 }]] });
});
Given(/^the key shows "([^"]+)" of the moods$/, async ({ env }, names) => {
  await button(env, 'Key').click();
  await expect(layer(env, '.dzkey li:visible').filter({ hasText: /^(Calm|Alarmed|Afraid|Angry)$/ })).toHaveText(names.split(', '));
  await button(env, 'Close the key').click();
});
Given(/^the herd is angry, after one red wave$/, async ({ env }) => {
  const s = await state(env);
  expect([s.redWaves, s.creatures[0].shows], JSON.stringify(s)).toEqual([1, 'angry']);
});
Given(/^the herd calms down again$/, async ({ env }) => {
  expect(await waitGame(env, () => window.__gameState().creatures[0]?.shows === 'calm'), JSON.stringify(await state(env))).toBe(true);
});

// ---------------------------------------------------------------- the giant and the turn
Given(/^I am playing a "([^"]+)" wave of a herd and the giant, with Sam in the town$/, async ({ env }, game) => {
  await startPlaying(env, game, 6, SEED, { people: 20, sam: 0, feelings: 0, waves: [[{ species: 'grazers', count: 5, from: 'west', at: 0.5 }, { species: 'giant', from: 'north', at: 2 }]] });
});
Given(/^the way in "([^"]+)" announces something very big$/, async ({ env }, from) => {
  await expect(layer(env, `.dzfrom[data-from=${from}]`)).toHaveAttribute('aria-label', 'Something very big');
});
Given(/^the giant stands in the gate$/, async ({ env }) => {
  expect(await waitGame(env, () => window.__gameState().giant?.state === 'standing', null, 60000), JSON.stringify(await state(env))).toBe(true);
  expect((await state(env)).gates.northGate).toBe(0);
});
/** The button can only be pressed a moment after it has appeared. */
Given(/^I put the weapons down$/, async ({ env, $testInfo }) => {
  const go = button(env, 'Put the weapons down');
  expect(await waitGame(env, () => !document.querySelector('.dzgo[data-turn]')?.disabled), 'it can be pressed').toBe(true);
  await go.click();
  const s = await state(env);
  expect(s.quiet).toBe(true);
  $testInfo.left = s.people;
});
Given(/^no tool can be used$/, async ({ env }) => {
  for (const b of await layer(env, '.dztool').all()) { await expect(b).toBeDisabled(); await expect(b.locator('span')).toHaveText('Off'); }
});
Given(/^the report comes without another person lost$/, async ({ env, $testInfo }) => {
  expect(await waitGame(env, () => window.__gameState().phase === 'report', null, 60000), JSON.stringify(await state(env))).toBe(true);
  expect((await state(env)).people).toBe($testInfo.left);
});
Given(/^I note how many people there are when the turn is offered$/, async ({ env, $testInfo }) => {
  const seen = () => { const s = window.__gameState(); if (s.turn) window.__then ??= s.people; return s.phase === 'fled'; };
  expect(await waitGame(env, seen, null, 90000), JSON.stringify(await state(env))).toBe(true);
  $testInfo.noted = await env.page.evaluate(() => window.__then);
  expect((await state(env)).people).toBeLessThan($testInfo.noted);
});
Given(/^as many people are there as I noted$/, async ({ env, $testInfo }) => {
  const s = await state(env);
  expect([s.phase, s.turn, s.people]).toEqual(['wave', true, $testInfo.noted]);
});
Given(/^the valley is (black|not black)$/, async ({ env }, how) => {
  const black = leftBehind(lookAt(0, 1)).land;
  expect(await waitGame(env, ({ black, is }) => (window.__gameState().land === black) === is, { black, is: how === 'black' })).toBe(true);
});
