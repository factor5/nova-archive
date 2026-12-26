// Steps for games/dune/tests/dune.feature (Spice Run), in the game-dune project only.
// Shared helpers and steps (playing, moving, turning the phone, the settings, the best score, the sound log) come from
// tests/steps/games.js. window.__gameState() returns the simulation's state under its own names (README 12.7: player, worms,
// storm, spice, mode and card, end...), the queries the steps read under the queries' names (onRock, hearAt, target, wavePhase,
// timeScale...), the buttons drawn in the canvas and the view, both in CSS pixels, and the run's input and drawing options.
// Through window.__gameTest.game (opts below) a scenario sets the start level and changes tuning values for the test
// (a still storm, a worm that always hears you...), so the checks are the game's rules, never its tuned numbers
// (games/README.md 9.1). No fixed waits.
//
// Spice Run runs on the page clock the test owns (tests/steps/games.js, CLOCKED): game time moves only when a step
// advances it, so a step presses keys, advances the game a set time, then reads the state, and the run comes out the same
// on every machine. Every wait below is in page time; real time only grows with the machine's load.
import { expect } from '@playwright/test';
import { Given } from '../../../tests/fixtures.js';
import { T } from '../../../tests/steps/common.js';
import { C as LOOK } from '../tuning.js';
import { state, audio, phase, frames, startPlaying, tick, waitGame, STEP, setting } from '../../../tests/steps/games.js';

const RUN = 60_000; // ms of page time: a whole run at test speed
/** Fails with the given details when cond is false. */
const ok = (cond, ...info) => expect(cond, JSON.stringify(info)).toBe(true);
const play = (env, opts, speed = 3) => startPlaying(env, 'Spice Run', speed, undefined, opts);
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
/** p lies on rock o (within pad more than its radius). */
const on = (p, o, pad = 0) => dist(p, o) < o.r + pad;
const same = (p, q) => !!p && Math.abs(p.x - q.x) < 1 && Math.abs(p.y - q.y) < 1;
// the simulation's names (README 12.4): a run is over once it has an end; between levels its mode is 'card'
const alive = s => !s.end;
const onCard = s => s.mode === 'card';
const hunting = w => w.state === 'hunt';
const under = w => w.dive !== 'up';
const stuck = w => w.stuck > 0;
/** Where a worm last heard you, while it hunts. */
const heardAt = w => (hunting(w) ? { x: w.tx, y: w.ty } : null);
const nearest = (p, list) => list.reduce((a, b) => (dist(b, p) < dist(a, p) ? b : a));
// the worm and the player touch at this distance (wormR + playerR in tuning.js); not a tuning check, only "it was on top of you"
const TOUCH = 22;

/** Walk with the arrow keys toward target(state) until done(state) or the run ends: set the keys, advance the game a
 *  little (one update when close, so the player stops near the target and does not circle it), read the state again.
 *  near: how close is there. */
async function walk(env, done, target, near = 4) {
  const kb = env.page.keyboard, held = new Set();
  const hold = async keys => {
    for (const k of [...held]) if (!keys.has(k)) { await kb.up(k); held.delete(k); }
    for (const k of keys) if (!held.has(k)) { await kb.down(k); held.add(k); }
  };
  for (let t = 0; t < RUN;) {
    const s = await state(env);
    if (!alive(s) || done(s)) break;
    const p = target(s), dx = p.x - s.player.x, dy = p.y - s.player.y, keys = new Set();
    if (Math.abs(dx) > near) keys.add(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
    if (Math.abs(dy) > near) keys.add(dy > 0 ? 'ArrowDown' : 'ArrowUp');
    await hold(keys);
    const ms = Math.hypot(dx, dy) < 40 ? STEP : 3 * STEP;
    await tick(env, ms); t += ms;
  }
  await hold(new Set());
}
const walkClose = (env, done, target) => walk(env, done, target, 3);
/** Walk silently to the nearest spice until done(state). */
const walkToSpice = (env, done) => walk(env, done, s => nearest(s.player, s.spice));

/** Advance the game until cond holds or the run ends, failing after `budget` ms of page time: cond is JS over
 *  s = __gameState() and a = arg (JSON), checked in the page. */
async function until(env, cond, arg = null, budget = T, step = undefined) {
  const met = await waitGame(env, `((s, a) => !!s.end || (${cond}))(window.__gameState(), ${JSON.stringify(arg)})`, null, budget, step);
  if (!met) {
    const e = new Error(`not met in ${budget} ms of game page time: ${cond} ${JSON.stringify(arg)}\n${JSON.stringify(await state(env))}`);
    e.name = 'TimeoutError';
    throw e;
  }
}

const QUICK = 3; // how many times faster than the scenario's own test speed a quick stretch runs
/** Run fn with the game QUICK times faster, for a stretch where the player only stands and waits. The simulation moves in fixed
 *  ticks, so the same run plays out, in a third of the drawn frames: those are what costs time on CI, which draws WebGL in
 *  software. Not for steering, which reads the state between frames. The engine reads the hook's speed on every update. */
async function quick(env, fn) {
  const times = f => env.page.evaluate(f => { window.__gameTest.speed *= f; }, f);
  await times(QUICK);
  try { return await fn(); } finally { await times(1 / QUICK); }
}
/** until() on a quick stretch, checking as often in game time as until() does. */
const untilQuick = (env, cond, budget) => quick(env, () => until(env, cond, null, budget, STEP));

/** About 6 s of play at 3x speed, standing still, sampled every 3 frames' worth of it (one frame of a quick stretch). */
async function sample(env, n = 120) {
  env.samples = [];
  await quick(env, async () => {
    for (let i = 0; i < n; i++) { env.samples.push(await state(env)); await frames(env, 3 / QUICK); }
  });
}

/** Tap a button drawn in the canvas: state() gives it in CSS pixels of the view, mapped here to the page. */
async function tapButton(env, which) {
  const s = await state(env), b = s.buttons.find(x => x.id === which);
  ok(!!b, which, s.buttons);
  const c = await env.page.locator('#gCanvas').boundingBox(), f = c.width / s.view.w;
  await env.page.mouse.click(c.x + b.x * f, c.y + b.y * f);
  await frames(env, 6);
}

async function dragFromMiddle(env, dx, at = 0.5) {
  const b = await env.page.locator('#gCanvas').boundingBox();
  const cx = b.x + b.width * at, cy = b.y + b.height * 0.6, m = env.page.mouse;
  await m.move(cx, cy); await m.down(); await m.move(cx + dx, cy, { steps: 6 });
  return [cx + dx, cy];
}

// ---------------------------------------------------------------- moving and noise
Given(/^I drag far to the left on the play area and hold$/, async ({ env }) => {
  env.x0 = (await state(env)).player.x;
  await dragFromMiddle(env, -120, 0.6);
  await frames(env, 30);
});

Given(/^the noise meter is above the worm's hearing level$/, async ({ env }) => {
  const n = (await state(env)).noise;
  await env.page.mouse.up();
  ok(n > 0.3, n);
});

Given(/^I drag far to the right, then move my thumb back a little to the left and hold$/, async ({ env }) => {
  // start at 20% of the width, push 260 px right (past the 110 px edge, so the base follows),
  // then come back 200 px: a clear left drag if the base followed (a fixed base would still be 60 px to the left of the thumb)
  const [x, y] = await dragFromMiddle(env, 140, 0.2);
  await env.page.mouse.move(x + 120, y, { steps: 6 });
  await frames(env, 12);
  env.x0 = (await state(env)).player.x;
  await env.page.mouse.move(x + 120 - 200, y, { steps: 4 });
  // A fixed base would keep the drag to the right, so the player would never come back left and the next step fails
  await waitGame(env, `window.__gameState().player.x < ${env.x0 - 10}`, null, 3000);
});

Given(/^the player has moved left since the turn$/, async ({ env }) => {
  const x = (await state(env)).player.x;
  await env.page.mouse.up();
  ok(x < env.x0 - 10, env.x0, x);
});

// ---------------------------------------------------------------- the player's look (README 10.5): only that it follows how you
// move (the facing, footprints on foot and none while riding; README 10.10: crouched while it walks silently, the hook lines while
// it rides), never its sizes or timings
/** The turn from angle a to b, -PI to PI. */
const angleTo = (a, b) => ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
const FACING = { right: 0, left: Math.PI, up: -Math.PI / 2 }, KEY = { right: 'ArrowRight', left: 'ArrowLeft', up: 'ArrowUp' };

Given(/^I (walk|run) (right|left|up) with the arrow keys(, then stand still)?$/, async ({ env }, how, d, stand) => {
  const { page } = env, run = how === 'run';
  env.steps0 = (await state(env)).look.steps;
  if (run) await page.keyboard.down('Shift');
  await page.keyboard.down(KEY[d]);
  await frames(env, run ? 15 : 30);
  env.moving = (await state(env)).look;   // as it moved, the key still held
  await page.keyboard.up(KEY[d]);
  if (run) await page.keyboard.up('Shift');
  if (stand) await frames(env, 30);
});

Given(/^the player (?:still )?faces (right|left|up)( and has left footprints)?$/, async ({ env }, d, prints) => {
  const s = await state(env);
  ok(alive(s), s.end);
  ok(Math.abs(angleTo(s.look.facing, FACING[d])) < 0.3, d, s.look);
  if (prints) ok(s.look.steps > env.steps0, env.steps0, s.look);
});

Given(/^it was (crouched|upright) as it moved$/, async ({ env }, pose) => {
  ok(env.moving.crouched === (pose === 'crouched'), pose, env.moving);
});

Given(/^it stands upright, holding no lines$/, async ({ env }) => {
  const s = await state(env);
  ok(alive(s) && s.look.crouched === false && s.look.lines === null, s.look);
});

// ---------------------------------------------------------------- a run
Given(/^I wait for the run to end$/, async ({ env, $testInfo }) => {
  $testInfo.slow(); // the rest of the run at test speed
  // walk to the nearest spice once (so the score is above 0), then stand still until the storm or the worm ends the run
  await walkToSpice(env, s => s.score >= 1);
  await phase(env, 'over', RUN);
  env.final = Number(await env.page.locator('#gFinal').innerText());
});

Given(/^the game is still running with the player on the screen$/, async ({ env }) => {
  await phase(env, 'play');
  const s = await state(env), c = await env.page.locator('#gCanvas').boundingBox(), P = s.player;
  ok(alive(s) && P.y > s.storm, s);
  // world units: the shorter side is 360, so the world is 360 high and wider than tall
  ok(P.x >= 0 && P.x <= 360 * c.width / c.height + 1 && P.y >= 0 && P.y <= 361, s, c);
});

Given(/^the game over screen says "([^"]+)", the time played and the near misses$/, async ({ env }, t) => {
  // README.md 10.4: "Reached level N · m:ss · n near misses", the time and count as the game kept them
  const el = env.page.locator('#gPanel .gdetail');
  const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  await expect(el).toHaveText(new RegExp(`^${esc} · \\d+:\\d\\d · \\d+ near miss(es)?$`), { timeout: T });
  const s = await state(env), secs = Math.floor(s.t), n = s.nearMisses;
  const want = `${t} · ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} · ${n} near ${n === 1 ? 'miss' : 'misses'}`;
  expect(await el.innerText()).toBe(want);
});

Given(/^the game over screen says "([^"]+)"$/, async ({ env }, t) => {
  await expect(env.page.locator('#gPanel .gdetail')).toHaveText(t, { timeout: T });
});

Given(/^the game over screen is headed "([^"]+)"$/, async ({ env }, t) => {
  await expect(env.page.locator('#gPanel h2')).toHaveText(t, { timeout: T });
});

// ---------------------------------------------------------------- the panels' look (README 10.12): panels.js marks a painted panel with
// .dpn-on; its sheet, seal, glint and button tiles are elements of their own. Never the colours, sizes or timings.
const PANEL = '#gPanel.dpn-on';
/** The panel is painted: its sheet is on the page behind it, and it is no empty picture. */
async function painted(env) {
  await waitGame(env, () => !!document.querySelector('#gPanel.dpn-on'), null, 20_000);
  await expect(env.page.locator(PANEL)).toHaveCount(1);
  await expect(env.page.locator('.dpn-sheet')).toHaveCount(1);
  const solid = await env.page.evaluate(() => {
    const c = document.querySelector('.dpn-sheet');
    return c.getContext('2d').getImageData(c.width >> 1, c.height >> 2, 1, 1).data[3];
  });
  expect(solid, 'the sheet is painted').toBe(255);
}
Given(/^the panel is painted, (with|without) the seal$/, async ({ env }, seal) => {
  await painted(env);
  await expect(env.page.locator('.dpn-seal')).toHaveCount(seal === 'with' ? 1 : 0);
});
Given(/^the panel is painted with the (storm|worm)'s marks$/, async ({ env }, end) => {
  await painted(env);
  await expect(env.page.locator(PANEL)).toHaveAttribute('data-end', end);
});
Given(/^the choice "([^"]+)" of "([^"]+)" looks chosen, and "([^"]+)" does not$/, async ({ env }, on, name, off) => {
  const tile = l => env.page.locator(`#gPanel [aria-label="${name}"] button:has-text("${l}") .dpn-tile[data-state=chosen]`);
  await expect(tile(on)).toBeVisible();
  await expect(tile(off)).toBeHidden();
});
Given(/^(\d+) of the 10 diamonds (?:is|are) filled$/, async ({ env }, n) => {
  const row = env.page.locator('#gPanel .gsteps');
  await expect(row).toHaveAttribute('aria-label', `Levels cleared in this run: ${n}`);
  await expect(row.locator('.gstep')).toHaveCount(10);
  await expect(row.locator('.gstep[data-on]')).toHaveCount(Number(n));
});
Given(/^the best score is marked as new, with (a|no) glint$/, async ({ env }, glint) => {
  await expect(env.page.locator('#gPanel .gbest[data-new]')).toHaveText('New best score!');
  await expect(env.page.locator('#gPanel .dpn-glint')).toHaveCount(glint === 'a' ? 1 : 0);
});
Given(/^I am playing "Spice Run" fast with one spice per level, a still worm and a storm that is soon here$/, async ({ env }) => {
  await play(env, { tuning: { ...ONE_SPICE(), stormStart: 100, stormSpeed: 20, stormPush: 0 } });
});
Given(/^I am playing "Spice Run" fast from level (\d+) with a worm that comes straight for me$/, async ({ env }, n) => {
  await play(env, { level: Number(n), tuning: { hearAt: -1, stormSpeed: 0 } });
});
Given(/^I stand still until the run ends$/, async ({ env }) => { await quick(env, () => phase(env, 'over', RUN)); });

// ---------------------------------------------------------------- settings that reach the game
Given(/^the game has the silent ring (on|off)$/, async ({ env }, v) => {
  await phase(env, 'play');
  const s = await state(env);
  ok(s.options.ring === (v === 'on'), s.options);
  env.joy0 ??= s.options.joyR;
});

Given(/^the game shows the hunting mark "(on|off)"$/, async ({ env }, v) => {
  await phase(env, 'play');
  const s = await state(env);
  ok(s.options.mark === (v === 'on'), s.options);
});

Given(/^the game has its buttons on the "(left|right)"$/, async ({ env }, v) => {
  await phase(env, 'play');
  const s = await state(env);
  ok(s.options.side === v, s.options);
});

Given(/^the joystick is larger than before$/, async ({ env }) => {
  const r = (await state(env)).options.joyR;
  ok(r > env.joy0, r, env.joy0);
});

// Start at level (a playtest setting): the run starts at the chosen level
// the row is a stepper (startrow.js): tap Next level until it shows the level
Given(/^I step "Start at level" to "(\d+)"$/, async ({ env }, v) => {
  const row = env.page.locator(setting('Start at level'));
  const from = Number(await row.getAttribute('data-choice'));
  for (let k = from; k < Number(v); k++) {
    await row.getByRole('button', { name: 'Next level', exact: true }).click();
    await expect(row).toHaveAttribute('data-choice', String(k + 1));
  }
  await expect(row).toHaveAttribute('data-choice', String(v));
});

Given(/^the run is under way in level (\d+)$/, async ({ env }, n) => {
  await phase(env, 'play');
  const s = await state(env);
  ok(alive(s) && !onCard(s) && s.level === Number(n) && s.levelSpice === 0, s);
});

// ---------------------------------------------------------------- levels (levels-spec.md)
// These tests check the level wiring, so through the test hook they set one spice per level (no level target, a tuning
// value, is assumed) and a worm that stays where it surfaces (so it cannot end the run by chance while the test waits).
const ONE_SPICE = () => ({ wormRoam: 0, wormHunt: 0, wormHuntLoud: 0, targets: [1] });

Given(/^I am playing "Spice Run" fast with one spice per level( and a long vision card)? from the Dune book page$/, async ({ env }, long) => {
  const tuning = ONE_SPICE();
  // a long card for tapping: at 3x speed its 8 s last under 3 s, which a loaded test machine can miss before the tap lands
  if (long) tuning.cardSeconds = 60;
  await play(env, { tuning });
});

// Harder levels (levels-spec.md 2.8): the level-5 switch, not how much faster the worm is (a tuning value).
// Two worms (levels-spec.md 2.10): "a second worm that comes soon" brings it in 3 s into the level instead of waiting the
// tuned time (at 3x speed about 1 s), so the test checks that it comes and where, not when.
Given(/^I am playing "Spice Run" fast from level (\d+) with one spice per level( and a second worm that comes soon)?$/, async ({ env }, n, two) => {
  const tuning = ONE_SPICE();
  if (two) tuning.worm2At = 3;
  await play(env, { level: Number(n), tuning });
});

Given(/^level (\d+) keeps one worm$/, async ({ env }, n) => {
  // longer than the second worm takes to come in level 7 here (3 s of game time)
  const t0 = (await state(env)).t;
  await until(env, 's.t > a', t0 + 6);
  const s = await state(env);
  ok(alive(s) && !onCard(s) && s.level === Number(n) && !s.hasTwo, s);
  expect(s.worms.length, JSON.stringify(s.worms)).toBe(1);
});

Given(/^level 7 starts with one worm$/, async ({ env }) => {
  const s = env.afterCard;
  ok(alive(s) && !onCard(s) && s.level === 7 && s.hasTwo, s);
  expect(s.worms.length, JSON.stringify(s.worms)).toBe(1);
});

Given(/^I wait for the second worm$/, async ({ env }) => { await until(env, 's.worms.length > 1', null, 20_000); });

Given(/^a second worm surfaced away from me and from the first worm$/, async ({ env }) => {
  const s = await state(env);
  ok(alive(s) && s.worms.length === 2 && s.worms[1].second && !s.worms[0].second, s);
  const w1 = s.worms[0], w2 = { x: s.worms[1].sx, y: s.worms[1].sy };
  // not a tuning check: only that it did not come up on top of you or of the first worm
  ok(dist(w2, s.player) > 3 * TOUCH && dist(w2, w1) > 3 * TOUCH, w2, s.player, w1);
  for (const o of s.rocks) ok(!on(w2, o), w2, o);
});

Given(/^level (\d+) has no water and the usual hearing$/, async ({ env }, n) => {
  const s = await state(env);
  ok(alive(s) && !onCard(s) && s.level === Number(n), s);
  ok(s.flask === null && !s.carried && !s.sharper, s);
});

Given(/^level (\d+) has a flask of water on the sand and the sharper hearing$/, async ({ env }, n) => {
  const s = await state(env);
  ok(alive(s) && !onCard(s) && s.level === Number(n), s);
  ok(s.flask !== null && s.sharper, s);
  for (const o of s.rocks) ok(!on(s.flask, o), s.flask, o);
});

Given(/^level (\d+) has the (usual|faster) worm$/, async ({ env }, n, which) => {
  const s = await state(env);
  ok(alive(s) && !onCard(s) && s.level === Number(n), s);
  ok(s.faster === (which === 'faster'), s);
});

Given(/^level (\d+) is played (at night|by day)$/, async ({ env }, n, when) => {
  const s = await state(env);
  ok(alive(s) && !onCard(s) && s.level === Number(n), s);
  ok(s.night === (when === 'at night'), s);
});

// the light and the sand (README 10.7): only that each level shows its own sand, night turns it dark and day does not, details
// lie on it and the ripples drift (never with reduced motion), never the colours, timings or how many details.
// __gameState().look.light is what the world drew in the last frame.
Given(/^the sand shows level (\d+)'s colour with details, (by day|and night falls on it)$/, async ({ env }, n, when) => {
  const level = Number(n), s = await state(env), l = s.look.light;
  ok(alive(s) && !onCard(s) && s.level === level && l.level === level && l.details > 0, l);
  if (env.sands) ok(!env.sands.includes(l.sand), env.sands, l);   // a colour of its own, unlike the levels before it
  env.sands = [...(env.sands || []), l.sand];
  // after a night level the day comes back with the same fade, so wait for it either way
  await until(env, 's.look.light.dark === a', when === 'by day' ? 0 : 1);
});

Given(/^the sand's ripples drift with the wind$/, async ({ env }) => {
  const l = (await state(env)).look.light;
  ok(l.wind.y > 0, l);   // from the storm at the top, down the field
  await until(env, 's.look.light.drift > a', l.drift);
});

// Light on things (README 10.7, build 2): the world paints each rock of the level in the light (look.light.rocks), lays the
// moonlight (crests, rims, glints) over it only as night falls (look.light.moon) and shortens every shadow at night
// (look.light.shadow, against the day's); never the colours, lengths or how many glints.
Given(/^each rock is painted in the light, with no moonlight by day$/, async ({ env }) => {
  const s = await state(env), l = s.look.light;
  ok(alive(s) && s.rocks.length > 0 && l.rocks === s.rocks.length && l.dark === 0 && l.moon === 0 && l.glints > 0, s.rocks, l);
  env.dayShadow = l.shadow;
});

Given(/^moonlight falls on the sand and on the rocks' rims, with glints, and the shadows are shorter than by day$/, async ({ env }) => {
  await until(env, 's.look.light.dark === a', 1);
  const s = await state(env), l = s.look.light;
  ok(alive(s) && l.level === s.level && l.rocks === s.rocks.length && l.moon > 0 && l.glints > 0 && l.shadow < env.dayShadow, l, env.dayShadow);
});

// the shell reads it as a run starts; the test browser prefers reduced motion unless told otherwise
Given(/^the device prefers reduced motion$/, async ({ env }) => { await env.page.emulateMedia({ reducedMotion: 'reduce' }); });
Given(/^motion is allowed$/, async ({ env }) => { await env.page.emulateMedia({ reducedMotion: 'no-preference' }); });

Given(/^the sand is dark from the start of level (\d+)$/, async ({ env }, n) => {
  // read at the start: with reduced motion no dusk fade, so the very first frames of play are already dark
  const s = await state(env), l = s.look.light;
  ok(alive(s) && s.level === Number(n) && l.level === Number(n) && l.dark === 1, s.t, l);
});

Given(/^the sand's ripples never drift$/, async ({ env }) => {
  const t0 = (await state(env)).t;
  await until(env, 's.t > a', t0 + 2);
  const l = (await state(env)).look.light;
  ok(l.drift === 0 && l.wind.strength > 0, l);
});

// The storm and blown sand (README 10.7, build 3): __gameState().look.storm is what the world drew in the last frame (how far the
// dust has moved, where the front is drawn, and how many gusts, flashes, grains, dust devils and buried things). Only that they
// come, never how many, how fast or what they look like. The storm starts in view, so nothing waits for it to move in.
Given(/^I am playing "Spice Run" fast by day with the storm in view(?: and still worms|, still worms and (two spices per level))$/, async ({ env }, two) => {
  await play(env, { tuning: stillStorm({ stormStart: 150, ...(two ? { targets: [2], stormSpeed: 6 } : { stormSpeed: 4 }) }) });
  // every frame drawn, for what lasts only a moment: the fewest grains drawn in each level
  await env.page.evaluate(() => {
    const seen = window.__sandRec = {}, read = () => {
      const k = window.__gameState && window.__gameState()?.look;
      if (k) { const n = k.light.level; seen[n] = Math.min(seen[n] ?? Infinity, k.storm.grains); }
      requestAnimationFrame(read);
    };
    read();
  });
});

Given(/^the storm's dust moves and sand blows on the wind$/, async ({ env }) => {
  const k = (await state(env)).look.storm;
  await until(env, 's.look.storm.dust > a && s.look.storm.grains > 0', k.dust);
  const s = await state(env);
  ok(alive(s) && s.look.storm.front === s.storm, s.storm, s.look.storm);
});

Given(/^the storm takes spice, which goes under the sand$/, async ({ env }) => {
  await untilQuick(env, 's.look.storm.buried > 0', 30_000);
  const s = await state(env);
  ok(alive(s) && s.score === 0, s.score);
});

Given(/^lightning strikes in the storm, with thunder$/, async ({ env }) => {
  await untilQuick(env, 's.look.storm.flashes > 0', 30_000);
  ok(alive(await state(env)), 'the run ended before a flash');
  await frames(env, 2);
  const log = (await audio(env)).log;
  ok(log.includes('thunder'), log);
});

// The frame (README 10.11): __gameState().frame is what it shows (the level painted, how dark and dusty, the stars' turns in this
// run), and shine() reads its top strip as it is on the page, so a picture that never changes fails too. Only that it follows the
// night and the storm and that the stars turn, never the colours, amounts or timings.
const shine = env => env.page.evaluate(() => {
  const c = document.querySelector('.drk-top'), d = c.getContext('2d').getImageData(0, 0, c.width, Math.round(c.height / 3)).data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2];
  return sum / (d.length / 4);
});
const moving = env => env.page.evaluate(() => [...document.querySelectorAll('.drk')].flatMap(e => e.getAnimations().map(() => e.className)));

Given(/^the frame is painted for level (\d+), (by day|and night falls on it)$/, async ({ env }, n, when) => {
  await until(env, 's.frame.level === a[0] && s.frame.dark === a[1]', [Number(n), when === 'by day' ? 0 : 1]);
  await frames(env, 2);
  const v = await shine(env);
  ok(alive(await state(env)) && v > 0, v);
  if (when === 'by day') env.dayShine = v;
  else if (env.dayShine) ok(v < env.dayShine, 'the frame shown is no darker at night', v, env.dayShine);
});

Given(/^the frame gathers dust as the storm comes closer$/, async ({ env }) => {
  const a = (await state(env)).frame.dust, before = await shine(env);
  await untilQuick(env, `s.frame.dust > ${a}`, 30_000);
  await frames(env, 2);
  const now = await shine(env);
  ok(alive(await state(env)) && now < before, 'the frame shown is no dustier', now, before);
});

Given(/^the bank of sand under the top bar drifts$/, async ({ env }) => {
  const on = await moving(env);
  ok(on.some(c => c.includes('drk-sand')), on);
});

Given(/^the frame's corner stars have turned once$/, async ({ env }) => {
  await until(env, 's.frame.turns > 0');
  const s = await state(env);
  ok(s.frame.turns === 1, s.frame);
});

Given(/^the frame is painted for the turned phone, still on the vision card$/, async ({ env }) => {
  // the play area is wide now, and the frame's top strip was painted for that width, not stretched to it
  await until(env, 's.view.w > s.view.h && s.frame.fits');
  const s = await state(env), wide = await env.page.evaluate(() => { const c = document.querySelector('.drk-top'); return c.width / c.clientWidth >= 1; });
  ok(onCard(s) && s.frame.level === s.level && wide, s.mode, s.frame);
});

Given(/^nothing on the frame moves$/, async ({ env }) => {
  await frames(env, 3);
  const s = await state(env), on = await moving(env);
  ok(onCard(s) && s.frame.turns === 0 && on.length === 0, s.frame, on);
});

Given(/^I collect a spice$/, async ({ env }) => {
  // the storm further in than its start first, or there is nothing to push back
  await until(env, 's.storm > s.tuning.stormStart + 4');
  const n = (await state(env)).score;
  await walkToSpice(env, s => s.score > n);
});

Given(/^the storm's front slides back with a gust$/, async ({ env }) => {
  await until(env, 's.look.storm.gusts > 0');
  await until(env, 's.look.storm.front === s.storm');   // and then it is drawn where the rules have it again
  const s = await state(env);
  ok(alive(s) && s.score === 1, s.score);
});

Given(/^level 2 starts with no blown sand on the field$/, async ({ env }) => {
  await until(env, 's.look.light.level === 2');
  const seen = await env.page.evaluate(() => window.__sandRec);
  ok(seen[2] === 0, seen);
});

Given(/^I watch the storm longer than lightning and a dust devil take to come$/, async ({ env }) => {
  const s = await state(env);
  env.dust0 = s.look.storm.dust;
  await until(env, 's.t > a', s.t + Math.max(LOOK.flashLull[1], LOOK.devilEvery[1]) + 1, 30_000);
});

Given(/^the storm's dust has moved, with no lightning, no thunder and no dust devil$/, async ({ env }) => {
  const s = await state(env), k = s.look.storm, log = (await audio(env)).log;
  ok(alive(s) && k.dust > env.dust0 && k.flashes === 0 && k.devils === 0 && !log.includes('thunder'), k, log);
});

// the card is HTML in the game's layer (README 12.6): what it names comes from the page
Given(/^the vision card names "([^"]+)"$/, async ({ env }, t) => {
  const s = await state(env);
  ok(onCard(s), s);
  await expect(env.page.locator('#gLayer .dsc .dsc-next')).toHaveText(t);
});

Given(/^I wait for the storm to move in$/, async ({ env }) => {
  // far enough in that "back at its start" is a clear jump, well short of the player
  await until(env, 's.storm > s.tuning.stormStart + 80', null, 20_000);
  const s = await state(env);
  ok(alive(s), s);
});

Given(/^I collect spice until the level is cleared$/, async ({ env }) => {
  await walkToSpice(env, onCard);
  const s = await state(env);
  ok(onCard(s), s);
});

Given(/^the vision card shows and the run's clock is stopped$/, async ({ env }) => {
  const a = await state(env);
  await frames(env, 18);
  const b = await state(env);
  ok(onCard(a) && onCard(b) && alive(b), b);
  ok(b.level === 1 && b.levelSpice === b.target, b);
  ok(a.t === b.t && a.storm === b.storm && JSON.stringify(a.worms) === JSON.stringify(b.worms), a, b);
  env.cardStorm = b.storm;
});

Given(/^I tap the vision card until it goes$/, async ({ env }) => {
  // the card is HTML over the play area: a tap anywhere on it goes on, once it has shown long enough
  const b = await env.page.locator('#gCanvas').boundingBox();
  let s = await state(env);
  for (let i = 0; i < 100 && onCard(s); i++) {
    env.lastCard = s.card;
    await env.page.mouse.click(b.x + b.width / 2, b.y + b.height * 0.8);
    await tick(env, STEP); // one update for the tap to land: the level after the card is read as soon as it starts
    s = await state(env);
  }
  env.afterCard = s;
});

Given(/^level 2 is under way with the storm back at its start$/, async ({ env }) => {
  const s = env.afterCard;
  ok(!onCard(s) && alive(s) && s.level === 2 && s.levelSpice === 0, s);
  const start = s.tuning.stormStart;
  ok(s.storm < start + 20 && start + 20 < env.cardStorm, s.storm, start, env.cardStorm);
  await phase(env, 'play');
});

// the card went while it still had time to run (a long card here), so the tap ended it, not its time
Given(/^the vision card was ended by the tap$/, async ({ env }) => {
  const c = env.lastCard;
  ok(!!c && c.t < c.last && env.afterCard.level === 2, c, env.afterCard.level);
});

// ---------------------------------------------------------------- rocks and diving (levels-spec.md 2.5 and 2.7)
// Through the test hook the run starts at the given level and the storm stands still. A worm that always hears you hunts
// you the whole time and is slow enough that walking to a rock is not a race; one that never hears you only roams.
// "Dives quickly" makes it dive soon and often (and "stays under" keeps it under), so a test sees dives without waiting;
// the checks are the rock and diving rules, not tuning.
Given(/^I am playing "Spice Run" fast from level (\d+) with (still worms that always hear me|a (?:slow )?worm that (?:always|never) hears me)( and dives quickly)?( and stays under(?: a while)?)?( and never dives)?( and a second worm that comes soon)?(?: and a device that beats (long|briefly))?( and a wide near-miss range)?$/,
  async ({ env }, n, who, dives, stay, nodive, two, beat, wide) => {
    const still = who.startsWith('still'), slow = who.includes('slow');
    const ear = still || who.includes('always') ? 'always' : 'never';
    if (still) nodive = true;
    const tuning = { stormSpeed: 0, ...(ear === 'always' ? { hearAt: -1, wormHunt: 25, wormHuntLoud: 0 } : { hearAt: 2 }) };
    if (nodive) tuning.diveEvery = [1000, 1000];
    // the warning ring lasts 3 s here, so the test's checks (coarse on a loaded machine) always see it before the worm comes up
    // ("a while": long enough under that the body has slid in and the hump shows, then it comes up again)
    if (dives) Object.assign(tuning, { diveEvery: [0.3, 0.3], diveFor: stay ? (stay.endsWith('while') ? [4, 4] : [100, 100]) : [1, 1], surfaceWarn: 3 });
    // level 7 runs at the difficulty cap with the faster worm (about 2x level 1), so a slower hunt keeps the walk to the rock
    // from being a race, as it is in level 1 (not a tuning check)
    if (two) Object.assign(tuning, { worm2At: 0.5, wormHunt: 12 });
    if (still) Object.assign(tuning, { wormRoam: 0, wormHunt: 0 });
    // slower still where a test checks something between picking up the flask and pouring it, so the worm cannot win that
    // race (and the puddle lasts until it gets there)
    if (slow) Object.assign(tuning, { wormHunt: 10, puddleLast: 120 });
    // the device (levels-spec.md 2.9): beating long enough for slow test worms to reach it, or briefly so a test sees it run out
    if (beat) tuning.deviceBeat = beat === 'long' ? 200 : 4;
    // the device may lie on a rock toward the worms, so slower still: the walk there and back to a rock is not a race
    if (beat === 'long') tuning.wormHunt = 4;
    // near misses (README.md 10.4): a range wide enough that the test sees the worm inside it, not a check of its size
    if (wide) tuning.nearMiss = 5;
    env.level = Number(n);
    await play(env, { level: env.level, tuning });
    if (two) await until(env, 's.worms.length > 1', null, 10_000);
  });

Given(/^rocks lie on the sand, away from the spice and from where the worm surfaced$/, async ({ env }) => {
  const s = await state(env);
  ok(s.level === env.level && s.rocks.length >= 1 && s.rocks.length <= 3, s);
  const start = { x: s.worms[0].sx, y: s.worms[0].sy };
  for (const o of s.rocks) {
    ok(!on(start, o), start, o);
    ok(!on(s.player, o), s.player, o);
    for (const p of s.spice) ok(!on(p, o), p, o);
  }
});

Given(/^I walk onto (?:the nearest|a nearby) rock and stay there(?: while the worm (?:hunts me|roams))?$/, async ({ env }) => {
  let s = await state(env);
  // the rock you reach with the most room before the nearer worm (the nearest one may lie toward a worm that already hunts you)
  const room = o => Math.min(...s.worms.map(w => dist(w, o))) - dist(s.player, o);
  const rock = s.rocks.reduce((a, b) => (room(b) > room(a) ? b : a));
  env.samples = [];
  await walkClose(env, x => { env.samples.push(x); return x.onRock; }, () => rock);
  s = await state(env);
  ok(s.onRock, `not on the rock: alive ${alive(s)}, at (${s.player.x | 0}, ${s.player.y | 0}), rock at (${rock.x | 0}, ${rock.y | 0}) r ${rock.r | 0}, worm at (${s.worms[0].x | 0}, ${s.worms[0].y | 0})`);
  const before = env.samples;
  await sample(env); // the worm gets there and goes round
  env.samples = before.concat(env.samples);
  env.rock = rock;
});

Given(/^the worm never went onto a rock and came round to the rock I am on$/, async ({ env }) => {
  for (const s of env.samples) for (const o of s.rocks) ok(!on(s.worms[0], o), s.worms[0], o);
  ok(env.samples.every(s => hunting(s.worms[0])), 'the worm stopped hunting', env.samples.find(s => !hunting(s.worms[0])));
  // not a tuning check: only that it got close enough to have had to go round the rock
  const near = Math.min(...env.samples.map(s => dist(s.worms[0], env.rock) - env.rock.r));
  ok(near < 40, near);
});

Given(/^I am still alive on the rock$/, async ({ env }) => {
  const s = await state(env);
  ok(alive(s) && s.onRock && s.level === env.level, s);
});

Given(/^I stand still for a while$/, async ({ env }) => { await sample(env); });

Given(/^the worm never dived$/, async ({ env }) => {
  ok(env.samples.length > 0 && !env.samples.some(s => under(s.worms[0])), 'the worm dived');
});

Given(/^the worm dived while it roamed and came up behind a warning ring, away from me and never on a rock$/, async ({ env }) => {
  const ss = env.samples;
  ok(ss.some(s => under(s.worms[0]) && s.worms[0].state === 'roam'), 'the worm never dived');
  let ups = 0;
  for (let i = 1; i < ss.length; i++) {
    const a = ss[i - 1].worms[0], b = ss[i];
    if (!(under(a) && !under(b.worms[0]))) continue;
    ups++;
    ok(a.dive === 'rise', 'it came up without the ring', a);
    const r = { x: a.rx, y: a.ry };
    for (const o of b.rocks) ok(!on(r, o), r, o);
    ok(dist(r, b.player) > TOUCH, r, b.player);
  }
  ok(ups >= 1, 'the worm never came up');
  ok(alive(ss[ss.length - 1]), ss[ss.length - 1]);
});

Given(/^the worm dived while it hunted me, passed under me, and I am still alive$/, async ({ env }) => {
  const down = env.samples.filter(s => under(s.worms[0]) && hunting(s.worms[0]));
  ok(down.length > 0, 'the worm never dived while it hunted');
  const near = Math.min(...down.map(s => dist(s.worms[0], s.player)));
  ok(near < TOUCH, near);
  ok(env.samples.every(alive), 'taken while the worm was under the sand');
});

Given(/^both worms hunted me and never went onto a rock$/, async ({ env }) => {
  const ss = env.samples.filter(s => s.worms.length === 2);
  ok(ss.length > 0, 'the second worm never came');
  for (const s of ss) for (const w of s.worms) for (const o of s.rocks) ok(!on(w, o), w, o);
  const last = ss[ss.length - 1];
  ok(last.worms.every(hunting), last.worms);
});

// ---------------------------------------------------------------- water (levels-spec.md 2.9)
// The worm always hears you, never dives and the storm stands still, so the checks are the water rules.
Given(/^I walk to the flask$/, async ({ env }) => { await walk(env, s => s.carried || !s.flask, s => s.flask); });

Given(/^I carry the water$/, async ({ env }) => {
  const s = await state(env);
  ok(alive(s) && s.carried && s.flask === null, s);
});

Given(/^I still carry the water$/, async ({ env }) => {
  const s = await state(env);
  ok(alive(s) && s.carried && s.puddle === null, s);
});

Given(/^I tap the "(water|device|ride|dismount)" button$/, async ({ env }, which) => { await tapButton(env, which); });

Given(/^I tap the play area$/, async ({ env }) => {
  const b = await env.page.locator('#gCanvas').boundingBox();
  await env.page.mouse.click(b.x + b.width * 0.5, b.y + b.height * 0.7);
  await frames(env, 6);
});

Given(/^a puddle lies where I stand and I no longer carry the water$/, async ({ env }) => {
  const s = await state(env);
  ok(alive(s) && !s.carried && !s.onRock, s);
  // on a loaded machine the hunting worm may already have reached the puddle (and used it up) by the time this runs
  if (stuck(s.worms[0])) return;
  ok(!!s.puddle, s);
  ok(dist(s.puddle, s.player) < 2, s.puddle, s.player);
});

Given(/^I stand still until the worm reaches the puddle$/, async ({ env }) => { await untilQuick(env, 's.worms[0].stuck > 0', 30_000); });

Given(/^the worm is stuck at the puddle, above the sand, and I am still alive$/, async ({ env }) => {
  const s = await state(env);
  ok(alive(s) && stuck(s.worms[0]) && !under(s.worms[0]) && s.puddle === null, s);
});

// ---------------------------------------------------------------- the worm's look (README 10.6): only what shows and when (the body
// follows the head, the hump only while it is under, a hole as it dives, a crater as it comes up, coiled in the water), never sizes or
// timings. __gameState().look.worms is what the world drew in the last frame.
Given(/^the stuck worm is drawn coiled$/, async ({ env }) => {
  await until(env, 's.look.worms[0].coiled');
  const s = await state(env);
  ok(alive(s) && stuck(s.worms[0]) && s.look.worms[0].body > 1, s.look.worms[0]);
});

Given(/^the worm's body followed its head while it was above the sand$/, async ({ env }) => {
  const up = env.samples.filter(s => !under(s.worms[0]) && !s.look.worms[0].hole);
  ok(up.length > 0, 'the worm was never above the sand');
  for (const s of up) {
    const w = s.worms[0], k = s.look.worms[0];
    ok(k.body > 1 && !!k.head && dist(k.head, w) < 1 && !k.hump, w, k);
  }
  // the body is drawn behind the head along where it went, so its segments did not all stay on the head
  ok(up.some(s => s.look.worms[0].body > 1 && dist(s.worms[0], { x: s.worms[0].sx, y: s.worms[0].sy }) > 30), 'the worm never moved');
});

Given(/^while the worm was under the sand no body showed once it had slid in, and a hump showed only then$/, async ({ env }) => {
  const ss = env.samples;
  for (const s of ss) {
    const w = s.worms[0], k = s.look.worms[0];
    // the hump shows only under the sand; the body only while it still slides into its hole
    if (k.hump) ok(w.dive === 'under', w.dive, k);
    if (w.dive === 'under' && !k.hole) ok(k.body === 0, w.dive, k);
  }
  ok(ss.some(s => s.look.worms[0].hump), 'no hump showed');
});

Given(/^the worm dived into a hole and came up out of a crater$/, async ({ env }) => {
  const ss = env.samples;
  ok(ss.some(s => under(s.worms[0]) && s.worms[0].dive !== 'rise' && s.look.worms[0].hole), 'no hole as it dived');
  let ups = 0;
  for (let i = 1; i < ss.length; i++) {
    if (!(under(ss[i - 1].worms[0]) && !under(ss[i].worms[0]))) continue;
    ups++;
    ok(ss[i].look.worms[0].crater, 'it came up without a crater', ss[i].look.worms[0]);
  }
  ok(ups >= 1, 'the worm never came up');
});

// ---------------------------------------------------------------- the noise device (levels-spec.md 2.9)
// The worms always hear you and never dive, the storm stands still, and the device beats long (so slow test worms reach
// it) or briefly (so the test sees it run out): the checks are the device rules, not tuning.
Given(/^I pick up the device among the rocks$/, async ({ env }) => {
  const s = await state(env);
  env.deviceRock = s.device && s.rocks.find(o => on(s.device, o));
  ok(!!env.deviceRock, s);
  await walkClose(env, x => x.carriedDevice || !x.device, x => x.device);
});

Given(/^I carry the device and the device button shows$/, async ({ env }) => {
  const s = await state(env);
  ok(alive(s) && s.carriedDevice && s.device === null, s);
  expect(s.buttons.map(b => b.id)).toEqual(['device']);
});

/** Step off the rock the device lay on, straight out from its middle on the side away from the nearer worm. (You pick the
 *  device up from up to `pickup` away, so you may still stand beside that rock, not on it.) */
async function offRock(env) {
  let s = await state(env);
  const rock = env.deviceRock;
  const near = nearest(s.player, s.worms);
  const ax = rock.x - near.x, ay = rock.y - near.y, n = Math.hypot(ax, ay) || 1;
  const out = { x: rock.x + ax / n * (rock.r + 20), y: rock.y + ay / n * (rock.r + 20) };
  out.x = Math.min(Math.max(out.x, 15), s.w - 15); out.y = Math.min(Math.max(out.y, 15), s.h - 15);   // the world in units
  await walkClose(env, x => !x.onRock && !x.rocks.some(o => on(x.player, o, 12)), () => out);
  s = await state(env);
  ok(alive(s) && !s.onRock, s);
  env.at = { x: s.player.x, y: s.player.y };
}

Given(/^I step off the rock and tap the "device" button$/, async ({ env }) => { await offRock(env); await tapButton(env, 'device'); });

Given(/^I step off the rock and press "E"$/, async ({ env }) => {
  await offRock(env);
  await env.page.keyboard.press('e');
  await frames(env, 6);
});

Given(/^the device beats where I stood and I no longer carry it$/, async ({ env }) => {
  const s = await state(env);
  ok(alive(s) && !s.carriedDevice && !!s.beacon, s);
  ok(dist(s.beacon, env.at) < 3, s.beacon, env.at);
  env.beacon = s.beacon;
});

Given(/^both worms go for the device$/, async ({ env }) => {
  await until(env, "s.beacon && s.worms.every(w => w.state === 'hunt')", null, 5000);
  for (const w of (await state(env)).worms) ok(same(heardAt(w), env.beacon), w, env.beacon);
});

Given(/^while the device beat both worms went for it and not for me$/, async ({ env }) => {
  const ss = env.samples.filter(s => s.beacon && s.worms.length === 2);
  ok(ss.length > 0, 'no samples while the device beat');
  for (const s of ss) for (const w of s.worms) {
    if (stuck(w)) continue;
    ok(hunting(w) && same(heardAt(w), s.beacon), w, s.beacon, s.player);
  }
});

Given(/^I wait for a worm to reach the device$/, async ({ env, $testInfo }) => {
  $testInfo.slow(); // slow test worms walk a long way
  await until(env, '!s.beacon', null, 40_000);
});

Given(/^the device is gone, swallowed by a worm, and I am still alive$/, async ({ env }) => {
  const s = await state(env);
  ok(alive(s) && s.beacon === null && !s.carriedDevice, s);
  // swallowed, not run out (it beats far longer than this test) or lost to the storm (which stands still); the worm that
  // swallowed it roams on at once, so where the worms are by the time this runs says nothing
  const log = (await audio(env)).log;
  ok(log.includes('device-swallowed') && !log.includes('device-ends'), log);
});

Given(/^I wait for the device to run out$/, async ({ env }) => {
  await until(env, '!s.beacon', null, 20_000);
  await frames(env, 12); // the worms turn back to your noise
});

Given(/^both worms hunt me by my noise again$/, async ({ env }) => {
  const s = await state(env);
  ok(alive(s) && s.beacon === null, s);
  ok((await audio(env)).log.includes('device-ends'), 'no sound for the device running out');
  for (const w of s.worms) ok(hunting(w) && same(heardAt(w), s.player), w, s.player);
});

// ---------------------------------------------------------------- storm waves (levels-spec.md 2.10, level 8 on)
// The tests check the order of the phases, that a surge is faster than a lull and that spice still pushes the storm back
// in a surge; never the tuned lengths or speeds. A short cycle and a slow storm keep two cycles short and the storm far
// from the player; the worm stands still and never hears you.
const stillStorm = more => ({ wormRoam: 0, wormHunt: 0, wormHuntLoud: 0, hearAt: 2, diveEvery: [1000, 1000], ...more });

/** Records the state on every frame in the page, so a step can read the whole stretch afterwards. */
const recordWaves = env => env.page.evaluate(() => {
  window.__waveRec = [];
  const tick = () => {
    const s = window.__gameState && window.__gameState();
    if (s) window.__waveRec.push({ t: s.t, storm: s.storm, score: s.score, phase: s.wavePhase, alive: !s.end });
    if (window.__waveRec.length < 100000) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});

Given(/^level 7 has a steady storm$/, async ({ env }) => {
  const s = await state(env);
  ok(alive(s) && !onCard(s) && s.level === 7 && !s.hasWaves && s.wavePhase === 'steady', s);
});

Given(/^level 8 starts with the storm in a lull$/, async ({ env }) => {
  const s = env.afterCard;
  ok(alive(s) && !onCard(s) && s.level === 8 && s.hasWaves && s.wavePhase === 'lull', s);
});

Given(/^I am playing "Spice Run" fast from level 8 with a (short storm cycle|long storm surge) and a still worm$/, async ({ env }, kind) => {
  const tuning = kind.startsWith('short')
    ? stillStorm({ stormSpeed: 3, stormCycle: 6, stormSurgeLast: 2, stormWarn: 1 })
    // nearly all surge, and a storm slow enough that walking to a spice during it is not a race
    : stillStorm({ stormSpeed: 2, stormCycle: 200, stormSurgeLast: 197, stormWarn: 1 });
  await play(env, { level: 8, tuning });
  await recordWaves(env);
});

Given(/^I watch the storm for two cycles$/, async ({ env }) => {
  const t0 = (await state(env)).t;
  await until(env, 's.t > a', t0 + 13, 30_000);
  env.rec = await env.page.evaluate(() => window.__waveRec);
  ok(env.rec[env.rec.length - 1].alive, env.rec[env.rec.length - 1]);
});

/** The recording as runs of one phase: [[phase, first sample, last sample]]. */
function runsOf(rec) {
  const out = [];
  for (const r of rec) {
    if (out.length && out[out.length - 1][0] === r.phase) out[out.length - 1][2] = r;
    else out.push([r.phase, r, r]);
  }
  return out;
}

Given(/^a warning came before every surge, and every surge was followed by a lull$/, async ({ env }) => {
  const names = runsOf(env.rec).map(r => r[0]);
  ok(names.filter(n => n === 'surge').length >= 2, names);
  names.forEach((n, i) => {
    if (n === 'surge' && i > 0) ok(names[i - 1] === 'warn', names);
    if (n === 'surge' && i + 1 < names.length) ok(names[i + 1] === 'lull', names);
    if (n === 'warn' && i + 1 < names.length) ok(names[i + 1] === 'surge', names);
  });
});

Given(/^the storm moved faster in each surge than in the lulls$/, async ({ env }) => {
  const rate = ([, a, b]) => (b.t > a.t ? (b.storm - a.storm) / (b.t - a.t) : null);
  const runs = runsOf(env.rec).filter(r => r[2].t - r[1].t > 0.3);
  const lulls = runs.filter(r => r[0] === 'lull').map(rate), surges = runs.filter(r => r[0] === 'surge').map(rate);
  ok(lulls.length > 0 && surges.length > 0, runs.map(r => r[0]));
  ok(Math.min(...surges) > Math.max(...lulls), surges, lulls);
});

Given(/^the wind gathered and the surge broke, by sound$/, async ({ env }) => {
  const log = (await audio(env)).log;
  for (const n of ['storm-gathers', 'storm-surges']) ok(log.includes(n), n, log);
});

Given(/^I wait for the storm to surge$/, async ({ env }) => {
  // and well in from its start, so the push back is not hidden by the storm's start, which it never goes above
  await until(env, "s.wavePhase === 'surge' && s.storm > s.tuning.stormStart + 30", null, 20_000);
  const s = await state(env);
  ok(alive(s), s);
});

Given(/^I collect a spice while the storm surges$/, async ({ env }) => {
  const n = (await state(env)).score;
  await walkToSpice(env, s => s.score > n);
  env.rec = await env.page.evaluate(() => window.__waveRec);
  const s = await state(env);
  ok(s.score > n, s);
});

Given(/^the storm was pushed back when I picked it up, during the surge$/, async ({ env }) => {
  const rec = env.rec, i = rec.findIndex((r, k) => k > 0 && r.score > rec[k - 1].score);
  ok(i > 0, 'no pick-up in the recording');
  const a = rec[i - 1], b = rec[i];
  ok(a.phase === 'surge' && b.storm < a.storm, a, b);
});

// ---------------------------------------------------------------- rich spice patches (levels-spec.md 2.10, level 8 on)
// Through the test hook the patch comes at once (instead of the tuned 10 to 40 s) and the worms stand still and never
// hear you, so the checks are the patch rules (which levels, its pieces, where they lie, what a piece counts for, that it
// goes), never the tuned sizes or times.
const PATCH_SOON = { patchAt: [0.5, 0.5] };

Given(/^I am playing "Spice Run" fast from level 7 with one spice per level and a rich patch that comes at once$/, async ({ env }) => {
  await play(env, { level: 7, tuning: stillStorm({ targets: [1], ...PATCH_SOON }) });
});

Given(/^I am playing "Spice Run" fast from level 8 with a rich patch that comes at once and (no other spice|fades soon)$/, async ({ env }, kind) => {
  // a still storm; with no other spice, the only spice to pick up is the patch's, and it lasts while you walk to it
  // (the patch's fade is a look value: the pieces go at patchLast whatever the fade, README 12.7)
  const more = kind === 'no other spice' ? { spiceCount: 0, patchLast: 300 } : { patchLast: 2 };
  await play(env, { level: 8, tuning: stillStorm({ stormSpeed: 0, ...PATCH_SOON, ...more }) });
});

Given(/^no rich patch appears in level 7$/, async ({ env }) => {
  const t0 = (await state(env)).t;
  // well past the time the patch would come in level 8
  await until(env, 's.patch || s.t > a', t0 + 3, 20_000);
  const s = await state(env);
  ok(alive(s) && s.level === 7 && s.patch === null, s);
});

async function waitPatch(env) {
  await until(env, 's.patch', null, 20_000);
  const s = env.patchState = await state(env);
  ok(alive(s) && !!s.patch, s);
  return s;
}

Given(/^the rich patch appears$/, async ({ env }) => { await waitPatch(env); });

Given(/^a rich patch appears in level 8 with 3 to 5 pieces, none on rock or in the storm$/, async ({ env }) => {
  const s = await waitPatch(env), pieces = s.patch.pieces;
  ok(s.level === 8 && pieces.length >= 3 && pieces.length <= 5, s);
  for (const q of pieces) {
    ok(q.y > s.storm, q, s.storm);
    for (const o of s.rocks) ok(!on(q, o), q, o);
  }
});

Given(/^the rich patch announced itself by sound$/, async ({ env }) => {
  const log = (await audio(env)).log;
  ok(log.includes('spice-patch'), log);
});

Given(/^I pick up every piece of the rich patch$/, async ({ env }) => {
  await walkClose(env, s => s.patch === null, s => nearest(s.player, s.patch.pieces));
  env.afterPatch = await state(env);
});

Given(/^each piece counted toward the level target and the score, and the patch is gone$/, async ({ env }) => {
  const n = env.patchState.patch.pieces.length, s = env.afterPatch;
  ok(alive(s) && s.patch === null, s);
  ok(s.levelSpice === n && s.score === n, n, s.levelSpice, s.score);
});

Given(/^each piece played the rich spice chime$/, async ({ env }) => {
  const n = env.patchState.patch.pieces.length, log = (await audio(env)).log;
  expect(log.filter(x => x === 'rich-spice').length, JSON.stringify(log)).toBe(n);
});

Given(/^it is gone once it fades, and no other rich patch comes in this level$/, async ({ env }) => {
  await until(env, '!s.patch', null, 20_000);
  let s = await state(env);
  ok(alive(s) && s.score === 0, s);
  await until(env, 's.patch || s.t > a', s.t + 3, 20_000);
  s = await state(env);
  ok(alive(s) && s.level === 8 && s.patch === null, s);
});

// ---------------------------------------------------------------- the HUD (README 10.13)
// Only what shows and when, never sizes, colours or timings: __gameState().hud is what the HUD drew in the last frame: hot (0 to 1, how
// far the meter glows), bars (how far each stands), mark (where the hearing mark is, across), the words it shows, its buttons ({id, glow,
// word}), and counts of what came this run (ripples, shimmers).
const SPICES = { one: 1, two: 2, three: 3, four: 4 };
Given(/^I am playing "Spice Run" fast from level (\d+) with (one|two|three|four) spices? per level and still worms that hear me$/, async ({ env }, n, count) => {
  await play(env, { level: Number(n), tuning: stillStorm({ stormSpeed: 0, hearAt: 0.3, targets: [SPICES[count]] }) });
});

Given(/^my best score in Spice Run is (\d+)$/, async ({ env }, n) => {
  await env.page.evaluate(n => localStorage.setItem('nova-games-best', JSON.stringify({ dune: n })), Number(n));
});

Given(/^the HUD shows the level and its spice$/, async ({ env }) => {
  const s = await state(env);
  expect([s.hud.level, s.hud.count]).toEqual([String(s.level), `${s.levelSpice}/${s.target}`]);
  env.mark0 ??= s.hud.mark;   // where the hearing mark was at first
});

Given(/^the hearing mark on the noise meter has moved down$/, async ({ env }) => {
  const { mark } = (await state(env)).hud;
  ok(mark < env.mark0, env.mark0, mark);
});

Given(/^the noise meter glows hot and its bars (ripple|stand still)$/, async ({ env }, how) => {
  await until(env, 's.noise === 1 && s.hud.hot > 0');   // as loud as can be, so only a ripple can move a bar
  const seen = new Set();
  for (let i = 0; i < 10; i++) {
    const s = await state(env);
    ok(alive(s) && s.noise === 1 && s.hud.hot > 0, s.noise, s.hud);
    seen.add(s.hud.bars.join());
    await frames(env, 1);
  }
  ok((seen.size > 1) === (how === 'ripple'), seen.size);
});

Given(/^one ripple went out where my thumb landed$/, async ({ env }) => { expect((await state(env)).hud.ripples).toBe(1); });

Given(/^I let go and wait until I am silent$/, async ({ env }) => {
  await env.page.mouse.up();
  await until(env, 's.noise === 0');
});

Given(/^the noise meter has cooled$/, async ({ env }) => {
  await until(env, 's.hud.hot === 0');
  ok(alive(await state(env)), 'the run ended');
});

Given(/^I gather (\d+) spices?$/, async ({ env }, n) => {
  const want = (await state(env)).score + Number(n);
  await walkToSpice(env, s => s.score >= want);
  await frames(env, 2);
  const s = await state(env);
  ok(alive(s) && !onCard(s) && s.score === want, s.score, want);
});

Given(/^the gold shimmer has crossed the count (\d+) times?$/, async ({ env }, n) => { expect((await state(env)).hud.shimmers).toBe(Number(n)); });

Given(/^no ripple or gold shimmer has shown$/, async ({ env }) => {
  const { hud } = await state(env);
  expect([hud.ripples, hud.shimmers]).toEqual([0, 0]);
});

Given(/^the "(\w+)" button shows (its word|only its picture)$/, async ({ env }, id, what) => {
  await frames(env, 1);
  const b = (await state(env)).hud.buttons.find(b => b.id === id);
  ok(!!b && (b.word !== '') === (what === 'its word'), b);
});

Given(/^it shows its word and pulses$/, async ({ env }) => {
  const seen = new Set();
  for (let i = 0; i < 10; i++) {
    const b = (await state(env)).hud.buttons.find(b => b.id === 'ride');
    ok(!!b && b.word !== '', b);
    seen.add(b.glow);
    await frames(env, 1);
  }
  ok(seen.size > 1, [...seen]);
});

// ---------------------------------------------------------------- how spice looks as it comes and goes (README 10.9)
// Only what shows and when, never sizes, colours, timings or how many grains: __gameState().look.spice is what the world drew in the
// last frame (pieces, flying, blowing, stain) with counts of what came this run (puffed, flown, blows, glints), and counter.oneLeft
// whether the HUD's counter shows that one is left to gather.
Given(/^I am playing "Spice Run" fast from level 1 with two spices per level and still worms$/, async ({ env }) => {
  await play(env, { tuning: stillStorm({ stormSpeed: 0, targets: [2] }) });
});

Given(/^the spice of the level lies there with no puff$/, async ({ env }) => {
  const s = await state(env), k = s.look.spice;
  ok(alive(s) && s.spice.length > 0 && k.pieces === s.spice.length && k.puffed === 0 && !s.counter.oneLeft, k, s.spice);
});

Given(/^I walk to a spice and pick it up$/, async ({ env }) => {
  const n = (await state(env)).score;
  await walkToSpice(env, s => s.score > n);
  const s = await state(env);
  ok(alive(s) && s.score > n, s);
});

Given(/^the counter shows that one is left to gather$/, async ({ env }) => {
  await until(env, 's.counter.oneLeft');
  const s = await state(env);
  ok(alive(s) && s.target - s.levelSpice === 1, s);
});

Given(/^a new piece appears with a puff$/, async ({ env }) => {
  await until(env, 's.look.spice.puffed > 0');
  ok(alive(await state(env)), 'the run ended before a new piece came');
});

Given(/^the counter is as usual again in level 2, with nothing in the air$/, async ({ env }) => {
  await until(env, 's.look.light.level === 2');
  const s = await state(env), k = s.look.spice;
  ok(alive(s) && s.level === 2 && !s.counter.oneLeft && k.flying === 0, s.counter, k);
});

Given(/^its grains fly to the counter$/, async ({ env }) => { await until(env, 's.look.spice.flown > 0'); });

Given(/^a spice blow shows, over a stain on the sand$/, async ({ env }) => {
  await until(env, 's.look.spice.blowing && s.look.spice.stain');
  const s = await state(env);
  ok(alive(s) && s.look.spice.blows === 1, s.look.spice);
});

Given(/^the blow and the stain are gone once the patch is$/, async ({ env }) => {
  await until(env, '!s.patch', null, 20_000);
  await until(env, '!s.look.spice.blowing && !s.look.spice.stain');
  const s = await state(env);
  ok(alive(s) && s.look.spice.pieces === s.spice.length, s.look.spice, s.spice);
});

Given(/^only its stain shows on the sand$/, async ({ env }) => {
  await until(env, 's.look.spice.stain');
  const s = await state(env), k = s.look.spice;
  ok(alive(s) && !!s.patch && !k.blowing && k.blows === 0, k);
});

Given(/^I wait longer than a glint takes to come$/, async ({ env }) => {
  await until(env, 's.t > a', (await state(env)).t + LOOK.spiceGlintEvery[1] + 1, 20_000);
});

Given(/^spice has had no glint, puff, flying grain or blow$/, async ({ env }) => {
  const s = await state(env), k = s.look.spice;
  ok(alive(s) && s.score > 0 && k.pieces > 0 && k.glints === 0 && k.puffed === 0 && k.flown === 0 && k.blows === 0, k);
});

// ---------------------------------------------------------------- how the flask, the water and the device look (README 10.14)
// Only what shows and when, never sizes, colours or timings: __gameState().look.items is what the world drew in the last frame (the ring
// on the device's rock, the puddle's phase, the stake, the dent, the rings and bits in the sand) with counts of what came this run.
Given(/^the water is drawn falling as drops into its puddle$/, async ({ env }) => {
  await until(env, "s.look.items.pours > 0 && s.look.items.flying === 0");
  const s = await state(env), k = s.look.items;
  ok(alive(s) && k.pours === 1 && k.puddle === 'water', k);
});

Given(/^the damp patch is drawn under it$/, async ({ env }) => {
  await until(env, "s.look.items.puddle === 'worm'");
  const s = await state(env);
  ok(alive(s) && stuck(s.worms[0]) && s.puddle === null, s.look.items);
});

/** The device's ring on its rock over some frames: how many different sizes it had. */
async function rockRings(env) {
  const seen = new Set();
  for (let i = 0; i < 5; i++) {
    const s = await state(env);
    ok(alive(s) && !!s.device && s.look.items.ring !== null, s.look.items);
    seen.add(s.look.items.ring);
    await frames(env, 1);
  }
  return seen.size;
}
Given(/^a soft ring spreads from the device on its rock$/, async ({ env }) => { ok(await rockRings(env) > 1, 'the ring stood still'); });
Given(/^the ring round the device on its rock stands still$/, async ({ env }) => { ok(await rockRings(env) === 1, 'the ring moved'); });

/** The planted device over its next thumps, frame by frame: what the world drew. */
async function thumps(env) {
  const seen = [], first = (await state(env)).look.items.thumps;
  await waitGame(env, '!!window.__gameState().look.items.stake');
  for (let i = 0; i < 200; i++) {
    const s = await state(env);
    if (!s.beacon || !alive(s) || s.look.items.thumps > first + 2) break;
    seen.push(s.look.items);
    await frames(env, 1);
  }
  ok(seen.length > 1 && seen[seen.length - 1].thumps > seen[0].thumps && seen.some(k => k.waves > 0), seen);
  ok(seen[seen.length - 1].stake.deep > seen[0].stake.deep, 'it sank no deeper', seen);
  return seen;
}
Given(/^each thump sends out a ring in the sand, with the device hammering and sinking deeper$/, async ({ env }) => {
  const seen = await thumps(env);
  ok(new Set(seen.map(k => k.stake.lift)).size > 1 && seen.some(k => k.flying > 0), seen);
});
Given(/^each thump sends out a ring in the sand, with the device standing still and nothing thrown up$/, async ({ env }) => {
  const seen = await thumps(env);
  ok(seen.every(k => k.stake.lift === 0 && k.flying === 0 && k.glints === 0), seen);
});

Given(/^the device has left a dent in the sand$/, async ({ env }) => {
  await until(env, 's.look.items.dent');
  ok(alive(await state(env)), 'the run ended first');
});

// ---------------------------------------------------------------- near misses (README.md 10.4)
// The worm always hears you and hunts slowly, and the range is wide (setup, not a tuning check).
Given(/^I stand still until the hunting worm is close, then run away from it$/, async ({ env }) => {
  await until(env, "s.worms[0].state === 'hunt' && Math.hypot(s.worms[0].x - s.player.x, s.worms[0].y - s.player.y) < s.nearRange * 0.8", null, 20_000);
  const s = await state(env);
  ok(s.nearMisses === 0 && alive(s), s);
  const dx = s.player.x - s.worms[0].x, dy = s.player.y - s.worms[0].y;
  const keys = ['Shift', dx > 0 ? 'ArrowRight' : 'ArrowLeft', ...(Math.abs(dy) > Math.abs(dx) / 2 ? [dy > 0 ? 'ArrowDown' : 'ArrowUp'] : [])];
  for (const k of keys) await env.page.keyboard.down(k);
  try { await until(env, 's.nearMisses > 0', null, 10_000); }
  finally { for (const k of keys.reverse()) await env.page.keyboard.up(k); }
});

Given(/^one near miss was counted and I am still alive$/, async ({ env }) => {
  const s = await state(env);
  ok(alive(s) && s.nearMisses === 1, s);
});

Given(/^the worm came within the near-miss range of me on the rock, and no near miss was counted there$/, async ({ env }) => {
  const onRock = env.samples.filter(s => s.onRock);
  ok(onRock.length > 0, 'never on the rock');
  ok(onRock.some(s => dist(s.player, s.worms[0]) < s.nearRange), 'the worm never came within range');
  ok(new Set(onRock.map(s => s.nearMisses)).size === 1, onRock.map(s => s.nearMisses));
});

// ---------------------------------------------------------------- visions (levels-spec.md 2.12, level 9 on)
// Through the test hook a vision comes at every spice (instead of the tuned fifth), the worms never hear you and never
// dive, and the storm stands still, so the checks are the vision's wiring (which levels, a route per worm that the worms
// then really take, slower game time while it shows), never its tuned length, depth or reach.
const recordVisions = env => env.page.evaluate(() => {
  window.__visionRec = [];
  const tick = () => {
    const s = window.__gameState && window.__gameState();
    if (s) window.__visionRec.push({ real: performance.now(), t: s.t, level: s.level, alive: !s.end, card: s.mode === 'card',
      vision: s.vision, scale: s.timeScale, worms: s.worms.map(w => ({ x: w.x, y: w.y })) });
    if (window.__visionRec.length < 100000) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});

Given(/^I am playing "Spice Run" fast from level 8 with a vision at every spice and still worms$/, async ({ env }) => {
  await play(env, { level: 8, tuning: stillStorm({ stormSpeed: 0, targets: [2], visionEvery: 1 }) });
  await recordVisions(env);
});

// The routes: the player stands still and picks up the one spice at once (from anywhere, none comes back), with both worms
// already there, so a vision starts in the first moment and nothing can end the run by chance while the worms roam. Set
// here, so the check on where a route starts knows how far a worm can have moved since the vision began (the recorder may
// first see the vision a frame or more after it started, several game steps on a slow machine).
const VISION_ROAM = 10, VISION_LAST = 4; // slow enough that neither worm can reach you (it surfaces 140 away) before the vision ends

Given(/^I am playing "Spice Run" fast from level 9 with two worms that roam but never hear me, and a spice I pick up at once$/, async ({ env }) => {
  const tuning = { wormRoam: VISION_ROAM, hearAt: 2, diveEvery: [1000, 1000], stormSpeed: 0, targets: [5], visionEvery: 1,
    worm2At: 0, spiceCount: 1, pickup: 10000, respawn: 10000, visionLast: VISION_LAST };
  await play(env, { level: 9, tuning });
  await recordVisions(env);
});

Given(/^I am playing "Spice Run" fast from level 9 with a long vision at every spice and still worms$/, async ({ env }) => {
  // a long, deep vision, so its middle stands well apart from the time after it on a loaded test machine
  const tuning = stillStorm({ stormSpeed: 0, targets: [5], visionEvery: 1, visionLast: 9, visionSlow: 0.3, visionEase: 1 });
  await play(env, { level: 9, tuning });
  await recordVisions(env);
});

async function watchVision(env, after = false) {
  await until(env, 's.vision', null, 20_000);
  await until(env, '!s.vision', null, 30_000);
  if (after) { // a while at full speed after it
    const t1 = (await state(env)).t;
    await until(env, 's.t > a', t1 + 2, 20_000);
  }
  const rec = await env.page.evaluate(() => window.__visionRec), level = (await state(env)).level;
  const i = rec.findIndex(r => r.vision && r.level === level);
  ok(i >= 0, 'no vision in the recording');
  env.vis = rec.slice(i);
  ok(env.vis.every(r => r.alive), env.vis.map(r => [r.t, !!r.vision, r.alive]));
}

Given(/^I watch the vision that comes at once$/, async ({ env }) => { await watchVision(env); });

Given(/^no vision came in level 8$/, async ({ env }) => {
  const rec = (await env.page.evaluate(() => window.__visionRec)).filter(r => r.level === 8);
  ok(rec.length > 0 && rec.every(r => r.alive), rec.slice(-1));
  ok(!rec.some(r => r.vision), rec.filter(r => r.vision).slice(0, 1));
});

Given(/^I collect a spice and watch the vision( and a while after it)?$/, async ({ env }, after) => {
  const n = (await state(env)).score;
  await walkToSpice(env, s => s.score > n);
  await watchVision(env, !!after);
});

Given(/^the vision showed a route for each worm, starting at its head$/, async ({ env }) => {
  const first = env.vis[0], paths = first.vision.paths;
  ok(paths.length === first.worms.length && paths.length === 2, paths.length, first.worms);
  // at most this far since the vision began: its time so far (real time, so game time is no more), at the top speed a
  // roaming worm reaches (difficulty at most 2x), with a little room
  const since = first.vision.t, room = 3 + VISION_ROAM * 2 * since;
  paths.forEach((p, k) => {
    const w = first.worms[k];
    ok(p.length > 2, p);
    const d = dist(p[0], w);
    ok(d < room, p[0], w, d, room);
  });
});

Given(/^each worm kept to the route its vision showed while the vision lasted$/, async ({ env }) => {
  const paths = env.vis[0].vision.paths, during = env.vis.filter(r => r.vision);
  ok(during.length > 5, during.length);
  for (const r of during) paths.forEach((p, k) => {
    // the routes are exact when nothing new happens (README 12.3): to rounding, not a tuned reach
    const w = r.worms[k], d = Math.min(...p.map(q => dist(q, w)));
    ok(d < 0.5, w, d, r.t);
  });
  // and the worms really moved along it
  const a = during[0].worms[0], b = during[during.length - 1].worms[0];
  ok(Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > 5, a, b);
});

Given(/^game time ran slower in the middle of the vision than after it$/, async ({ env }) => {
  const rate = rs => (rs[rs.length - 1].t - rs[0].t) / (rs[rs.length - 1].real - rs[0].real);
  const deep = env.vis.filter(r => r.vision && r.scale < 0.35), after = env.vis.filter(r => !r.vision);
  ok(deep.length > 5 && after.length > 5, deep.length, after.length);
  ok(rate(deep) < 0.6 * rate(after), rate(deep), rate(after));
});

// ---------------------------------------------------------------- longer hunts (levels-spec.md 2.6, level 9 on)
// The worm never dives and hunts at a steady pace (no loud part), no second worm, no patch or vision, the storm stands
// still, the search is short, and rocks are small (a worm searching beside a large rock circles the rock, wide enough to
// come nearer you than the place); the checks are what the worm does once it reaches where it heard you (roam at once,
// or keep hunting there and then roam), never how long it searches or how close it circles.
const recordHunt = env => env.page.evaluate(() => {
  window.__huntRec = [];
  const tick = () => {
    const s = window.__gameState && window.__gameState();
    if (s) { const w = s.worms[0]; window.__huntRec.push({ t: s.t, alive: !s.end, x: s.player.x, y: s.player.y, noise: s.noise, hearAt: s.hearAt,
      state: w.state, wx: w.x, wy: w.y, heard: w.state === 'hunt' ? { x: w.tx, y: w.ty } : null, search: w.search }); }
    if (window.__huntRec.length < 100000) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});

Given(/^I am playing "Spice Run" fast from level (8|9) with a worm that never dives and no other worm$/, async ({ env }, n) => {
  const tuning = stillStorm({ stormSpeed: 0, hearAt: 0.3, wormHunt: 30, wormRoam: 10, worm2At: 10000, patchAt: [10000, 10000],
    visionEvery: 10000, searchLonger: 2, rockMin: 10, rockMax: 10 });
  await play(env, { level: Number(n), tuning });
  await recordHunt(env);
});

/** The arrow key with the most room to the edge, among those that do not head toward the first worm. */
function quietWay(s) {
  const P = s.player, w = s.worms[0];
  const ways = { ArrowRight: [s.w - P.x, 1, 0], ArrowLeft: [P.x, -1, 0], ArrowDown: [s.h - P.y, 0, 1], ArrowUp: [P.y, 0, -1] };
  let keys = Object.keys(ways).filter(k => (w.x - P.x) * ways[k][1] + (w.y - P.y) * ways[k][2] <= 0);
  if (!keys.length) keys = Object.keys(ways);
  return keys.reduce((a, b) => (ways[b][0] > ways[a][0] ? b : a));
}

Given(/^I make a noise until the worm hunts me, then walk quietly away from where it heard me$/, async ({ env }) => {
  const kb = env.page.keyboard;
  let s = await state(env);
  // away from the worm, along the longer way across
  let key = s.worms[0].x < s.player.x ? 'ArrowRight' : 'ArrowLeft';
  await kb.down('Shift'); await kb.down(key);
  await until(env, "s.worms[0].state === 'hunt'", null, 10_000);
  await kb.up('Shift'); // walking on without Shift is silent
  await until(env, 's.noise <= s.hearAt', null, 10_000);
  s = await state(env);
  const heard = heardAt(s.worms[0]);
  // then on, quietly, the way with the most room that does not lead toward the worm: on a loaded machine the loud run can
  // carry you well across before the test lets go of Shift (CI on #48), so the first way may have no room left
  await kb.up(key);
  key = quietWay(s);
  await kb.down(key);
  await until(env, 'Math.hypot(s.player.x - a.x, s.player.y - a.y) > 110', heard, 10_000);
  await kb.up(key);
  // then stand still until the worm has given up the hunt
  await until(env, "s.worms[0].state === 'roam'", null, 30_000);
  env.hunt = await env.page.evaluate(() => window.__huntRec);
  ok(env.hunt[env.hunt.length - 1].alive, env.hunt[env.hunt.length - 1]);
});

/** The samples from when the heard place stopped moving (you went quiet) to the end, with that place. */
function afterQuiet(rec) {
  let i = -1;
  rec.forEach((r, k) => { if (r.noise > r.hearAt) i = k; });
  const rest = rec.slice(i + 1), heard = rest.find(r => r.heard)?.heard;
  ok(i >= 0 && !!heard, 'no quiet stretch with a heard place in the recording');
  return [rest, heard];
}
const wormTo = (r, p) => Math.hypot(r.wx - p.x, r.wy - p.y);

Given(/^the worm went back to roaming as soon as it reached where it heard me$/, async ({ env }) => {
  const [rec, heard] = afterQuiet(env.hunt);
  const hunting = rec.filter(r => r.state === 'hunt');
  ok(hunting.length > 0 && rec.every(r => r.search === 0), rec.filter(r => r.search).map(r => r.search).slice(0, 1));
  // it stopped hunting at its closest to the place (beside a rock, as close as the rock lets it get), within a frame's move
  const last = wormTo(hunting[hunting.length - 1], heard);
  ok(last <= Math.min(...hunting.map(r => wormTo(r, heard))) + 4, last, heard);
  ok(rec[rec.length - 1].state === 'roam', rec[rec.length - 1]);
});

Given(/^the worm kept hunting round where it heard me after it got there, then roamed$/, async ({ env }) => {
  const [rec, heard] = afterQuiet(env.hunt);
  const i = rec.findIndex(r => r.search > 0);
  ok(i >= 0, 'the worm never searched');
  const searching = rec.slice(i).filter(r => r.search > 0);
  ok(searching.length > 5, searching.length);
  // the search started on arrival: at its closest to the place so far, within a frame's move
  ok(wormTo(rec[i], heard) <= Math.min(...rec.slice(0, i + 1).map(r => wormTo(r, heard))) + 4, wormTo(rec[i], heard), heard);
  for (const r of searching) {
    ok(r.state === 'hunt' && JSON.stringify(r.heard) === JSON.stringify(heard), r, heard);
    // round the place, not after you
    ok(wormTo(r, heard) < wormTo(r, r), r, heard);
  }
  const end = rec[rec.length - 1];
  ok(end.state === 'roam' && end.search === 0, end);
});

// ---------------------------------------------------------------- riding the worm (levels-spec.md 2.13, level 10 on)
// The worm always hears you, hunts slowly, never dives on its own and stays stuck at the puddle long (so the test can climb
// on before it frees itself); the storm stands still, and no patch or vision comes. A second worm, where wanted, comes at
// once. Rides last long (so the steering is not a race) or briefly (so the test sees one end); "the storm close" starts
// the storm lower, so steering up reaches it. The checks are the riding rules, never how fast or how long a ride is.
Given(/^I am playing "Spice Run" fast from level (9|10) with a slow worm that always hears me and stays stuck(, a second worm)?(?:,? and (long|short) rides)?(?:,? long rides)?( and the storm close)?$/,
  async ({ env }, n, two, rides, storm) => {
    const tuning = { stormSpeed: 0, hearAt: -1, wormHunt: 10, wormHuntLoud: 0, puddleLast: 120, diveEvery: [1000, 1000],
      wormStuck: 120, worm2At: two ? 0.5 : 10000, patchAt: [10000, 10000], visionEvery: 10000, rideLast: rides === 'short' ? 3 : 120 };
    // up into the storm needs no fine steering, so the ride keeps the game's own speed, and the worm comes sooner (still too slow to
    // win the race to the flask): fewer frames to draw, as a slow CI machine took over a minute for them
    if (storm) Object.assign(tuning, { stormStart: 80, wormHunt: 20 });
    // a short ride is not steered either: the worm comes sooner here too, for the same reason
    else if (rides === 'short') tuning.wormHunt = 20;
    // a long ride is steered with short key taps toward a spice: slower and turning tighter, so the worm cannot circle it
    else Object.assign(tuning, { rideSpeed: 60, rideTurn: 8 });
    // the second worm comes far slower, so it cannot reach you before the first is stuck in the water
    if (two) tuning.worm2Slow = 0.3;
    await play(env, { level: Number(n), tuning });
    if (two) await until(env, 's.worms.length > 1', null, 10_000);
  });

Given(/^level (\d+) has (no )?riding$/, async ({ env }, n, no) => {
  const s = await state(env);
  ok(alive(s) && !onCard(s) && s.level === Number(n), s);
  ok(s.hasRide === !no && s.ride === null, s);
});

Given(/^(no|a) Ride button shows$/, async ({ env }, no) => {
  const s = await state(env), ids = s.buttons.map(b => b.id), glows = s.hud.buttons.some(b => b.id === 'ride' && b.glow > 0);
  ok([ids.includes('ride'), s.canRide, glows].every(on => on === (no === 'a')), ids, s.canRide, s.hud.buttons);
});

Given(/^I stand still until a worm reaches the puddle$/, async ({ env }) => {
  await untilQuick(env, 's.worms.some(w => w.stuck > 0)', 30_000);
  const s = await state(env);
  ok(alive(s), s);
});

/** The worm you ride carries you on its head, and only the dismount button shows. */
function ridingOnHead(s) {
  ok(alive(s) && !!s.ride, s);
  const w = s.worms[s.ride.worm];
  ok(dist(w, s.player) < 15, w, s.player);
  return w;
}

Given(/^I ride the worm that was stuck, on its head$/, async ({ env }) => {
  const s = await state(env), w = ridingOnHead(s);
  ok(!stuck(w) && !under(w), w);
  expect(s.buttons.map(b => b.id)).toEqual(['dismount']);
  env.rode = s.ride.worm;
  env.steps0 = s.look.steps;
});

Given(/^I steer the worm down$/, async ({ env }) => {
  env.dir0 = (await state(env)).worms[env.rode].dir;
  env.steered = [];   // each frame's way and what the figure holds
  await env.page.keyboard.down('ArrowDown');
  for (let i = 0; i < 30; i++) {
    await frames(env, 1);
    const s = await state(env);
    env.steered.push({ dir: s.worms[env.rode].dir, lines: s.look.lines });
  }
  await env.page.keyboard.up('ArrowDown');
});

Given(/^I held the hook lines and pulled in the one on the side the worm turned to$/, async ({ env }) => {
  const ss = env.steered;
  ok(ss.every(s => s.lines), 'no lines in some frame', ss);
  // y grows down the screen, so a growing angle is a turn to its right
  const turned = ss.reduce((sum, s, i) => sum + angleTo(i ? ss[i - 1].dir : env.dir0, s.dir), 0), pulls = ss.map(s => s.lines.pulled).filter(Boolean);
  ok(pulls.length > 0 && pulls[pulls.length - 1] === (turned > 0 ? 'right' : 'left'), turned, pulls);
});

Given(/^I face the worm's way and have left no footprints since I climbed on$/, async ({ env }) => {
  const s = await state(env), w = s.worms[env.rode];
  ok(!!s.ride && Math.abs(angleTo(env.dir0, w.dir)) > 0.5, env.dir0, w.dir);   // the worm turned, so the figure has a new way to face
  ok(s.look.steps === env.steps0, env.steps0, s.look);
  // the figure turns smoothly, so it may lag a turning worm a little (not a check of how fast it turns)
  ok(Math.abs(angleTo(s.look.facing, w.dir)) < 0.6, s.look, w.dir);
});

Given(/^I steer the worm to the nearest spice$/, async ({ env }) => {
  env.score0 = (await state(env)).score;
  await walkClose(env, s => s.score > env.score0 || !s.ride, s => nearest(s.player, s.spice));
});

Given(/^the spice counted while I still ride$/, async ({ env }) => {
  const s = await state(env);
  ok(alive(s) && !!s.ride && s.score > env.score0 && s.levelSpice > 0, s);
});

Given(/^I am on foot and the worm I rode is going under the sand$/, async ({ env }) => {
  const s = await state(env);
  ok(alive(s) && s.ride === null && s.noise === 0, s);
  const w = s.worms[env.rode];
  // (it may hunt again at once: the test worm hears even silence)
  ok(w.dive === 'sink' || w.dive === 'under', w);
  const ids = s.buttons.map(b => b.id);
  ok(!ids.includes('ride') && !ids.includes('dismount'), ids);
});

Given(/^I press R and wait for the ride to end$/, async ({ env }) => {
  await env.page.evaluate(() => {
    window.__rideRec = [];
    const tick = () => {
      const s = window.__gameState && window.__gameState();
      if (s) window.__rideRec.push({ alive: !s.end, ride: s.ride, worms: s.worms.map(w => ({ state: w.state })) });
      if (window.__rideRec.length < 100000) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await env.page.keyboard.press('r');
  await until(env, '!!s.ride', null, 10_000);
  await untilQuick(env, '!s.ride', 20_000);
  env.rec = await env.page.evaluate(() => window.__rideRec);
  // the worm ridden, from the recording: a short ride can be over before a separate read of the state
  const first = env.rec.find(r => r.ride);
  ok(!!first, 'no ride in the recording', env.rec.slice(-1));
  env.rode = first.ride.worm;
});

Given(/^the other worm did not hunt me while I rode, and I am still alive$/, async ({ env }) => {
  const riding = env.rec.filter(r => r.ride);
  ok(riding.length > 5, riding.length);
  for (const r of riding) {
    const others = r.worms.filter((w, i) => i !== r.ride.worm);
    ok(r.alive && others.length > 0 && others.every(w => w.state === 'roam'), r);
  }
});

Given(/^I steer the worm up into the storm$/, async ({ env }) => {
  await env.page.keyboard.down('ArrowUp');
  await phase(env, 'over', 20_000);
  await env.page.keyboard.up('ArrowUp');
});

// Riding a surfaced worm while silent (levels-spec.md 2.13, part 2). The worm stays where it surfaced, never hears you or
// dives, no second worm, patch or vision, the storm stands still; you move slowly (a test value, so short key taps stop
// you near a set distance even when a loaded machine holds a key longer: CI on #52 overshot by 10 units at maxSpeed 40),
// but running is as loud as ever. The check is that being silent is what offers the ride, not the climb-on range.
Given(/^I am playing "Spice Run" fast from level 10 with a still worm that never hears me$/, async ({ env }) => {
  const tuning = { stormSpeed: 0, hearAt: 2, wormRoam: 0, wormHunt: 0, diveEvery: [1000, 1000], worm2At: 10000,
    patchAt: [10000, 10000], visionEvery: 10000, maxSpeed: 15 };
  await play(env, { level: 10, tuning });
});

const headGap = s => dist(s.worms[0], s.player);

Given(/^I run up to the worm and stop close to it$/, async ({ env }) => {
  const kb = env.page.keyboard;
  await kb.down('Shift');
  // stop within the climb-on range of any sensible tuning, with room to overshoot before the catch distance (wormR + playerR, 22)
  await walkClose(env, s => headGap(s) < 38, s => s.worms[0]);
  await kb.up('Shift');
  const s = await state(env);
  ok(alive(s) && headGap(s) > 22 && headGap(s) < 38 && s.noise > 0, headGap(s), s.noise);
});

Given(/^no Ride button shows while my noise dies away$/, async ({ env }) => {
  const s = await state(env);
  ok(s.noise > 0 && !s.canRide && !s.buttons.some(b => b.id === 'ride'), s);
});

Given(/^I stand still until I am silent$/, async ({ env }) => {
  await until(env, 's.noise === 0', null, 10_000);
  const s = await state(env);
  ok(alive(s), s);
});

Given(/^I press R$/, async ({ env }) => { await env.page.keyboard.press('r'); });

Given(/^I ride the worm, on its head$/, async ({ env }) => {
  await until(env, '!!s.ride', null, 10_000);
  ridingOnHead(await state(env));
});
