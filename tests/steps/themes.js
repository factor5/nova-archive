// Steps for 08-themes.feature.
import { expect } from '@playwright/test';
import { Given, PHONE } from '../fixtures.js';
import { T, btn, card, dialog, expectSaved, goBook, goTab, makeList, openHash, reload } from './common.js';

const THEME_IDS = { Nova: 'dark', Paper: 'paper', Terminal: 'terminal', Dune: 'dune', Auto: 'auto' };
const html = env => env.page.locator('html');

/** Pick a theme by its label in the picker, then close the picker (it stays open after a choice). */
async function chooseTheme(env, label) {
  await env.page.click('#themeBtn');
  await expect(dialog(env)).toBeVisible();
  await dialog(env).locator('[data-act]', { hasText: label }).first().click();
  await expect(dialog(env).locator('.mrow.on')).toHaveAttribute('data-v', THEME_IDS[label]);
  await env.page.keyboard.press('Escape');
  await expect(dialog(env)).toHaveCount(0);
}

const fakeCloud = async env => JSON.parse(await env.page.evaluate(() => localStorage.getItem('fake-fs')) || '{}');

async function signInUi(env) {
  await env.page.click('#authBtn');
  await expect(env.page.locator('#syncTxt')).toHaveText('Cloud synced', { timeout: T });
}

async function makeSignedIn(env) {
  await env.page.evaluate(() => localStorage.setItem('fake-auth', JSON.stringify({ uid: 'u1', email: 'me@example.com' })));
  await reload(env);
  await expect(env.page.locator('#syncTxt')).toHaveText('Cloud synced', { timeout: T });
}

// ---------------------------------------------------------------- default and picking
Given(/^the theme setting is "Auto"$/, async ({ env }) => {
  expect(await env.page.evaluate(() => localStorage.getItem('nova-theme'))).toBeNull();
});

Given(/^the page follows the device's colour scheme$/, async ({ env }) => {
  await expect(html(env)).toHaveAttribute('data-theme', /^(dark|paper)$/);
});

Given(/^the device prefers (dark|light)$/, async ({ env }, scheme) => {
  await env.page.emulateMedia({ colorScheme: scheme });
  await reload(env);
});

Given(/^html\[data-theme\] is "([^"]+)"$/, async ({ env }, id) => { await expect(html(env)).toHaveAttribute('data-theme', id); });

Given(/^I choose "([^"]+)" in the theme picker$|^I chose "([^"]+)"$/, async ({ env }, a, b) => { await chooseTheme(env, a ?? b); });

Given(/^the browser theme colour is "(#[0-9a-f]{6})"$/, async ({ env }, colour) => {
  await expect(env.page.locator('meta[name="theme-color"]')).toHaveAttribute('content', new RegExp('^' + colour + '$', 'i'));
});

Given(/^the saved data has theme "([^"]+)"$/, async ({ env }, id) => {
  await expectSaved(env, d => d.theme === id, `saved theme is ${id}`);
});

Given(/^I open the theme picker$/, async ({ env }) => {
  await env.page.click('#themeBtn');
  await expect(dialog(env)).toBeVisible();
});

Given(/^I see "Auto", "Nova", "Paper", "Terminal" and "Dune", each with a swatch$/, async ({ env }) => {
  const rows = dialog(env).locator('.mrow');
  await expect(rows).toHaveCount(5);
  const texts = await rows.allInnerTexts();
  for (const name of ['Nova', 'Paper', 'Terminal', 'Dune', 'Auto']) expect(texts.some(t => t.includes(name)), `${name} in ${texts}`).toBe(true);
  await expect(rows.locator('i.sw')).toHaveCount(5);
});

Given(/^the current one is marked$/, async ({ env }) => {
  await expect(dialog(env).locator('.mrow.on')).toHaveCount(1);
  await expect(dialog(env).locator('.mrow.on')).toContainText('Auto');
});

// ---------------------------------------------------------------- reload without a flash
Given(/^html\[data-theme\] is "([^"]+)" before the first paint$/, async ({ env }, id) => {
  await env.ctx.addInitScript(() => {
    window.__themes = [];
    const rec = () => window.__themes.push(document.documentElement.dataset.theme || '');
    new MutationObserver(rec).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-theme'] });
  });
  await expectSaved(env, d => d.theme === id, 'the earlier choice is saved');
  await reload(env);
  expect(await env.page.evaluate(() => window.__themes[0]), 'the first theme set').toBe(id);
});

// ---------------------------------------------------------------- two devices
Given(/^I am signed in and chose "([^"]+)" on device A$/, async ({ env }, label) => {
  await makeSignedIn(env);
  await chooseTheme(env, label);
  await expect.poll(async () => (await fakeCloud(env))['users/u1']?.theme, { timeout: T }).toBe(THEME_IDS[label]);
  env.cloudA = await env.page.evaluate(() => localStorage.getItem('fake-fs'));
});

Given(/^I sign in on device B$/, async ({ env }) => {
  await env.newPage({ firebase: true });
  await openHash(env, '/');
  await env.page.evaluate(v => localStorage.setItem('fake-fs', v), env.cloudA);
  await reload(env);
  await signInUi(env);
});

Given(/^device B uses "([^"]+)"$/, async ({ env }, id) => { await expect(html(env)).toHaveAttribute('data-theme', id); });

// ---------------------------------------------------------------- contrast and overflow on every view
/** Runs in the page: text whose contrast with its (composited) background is under 4.5:1, in the open dialog or the page. */
function lowContrast() {
  const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(x => parseFloat(x)); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const bgOf = el => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; } }
    let base = { r: 0, g: 0, b: 0 };
    if (!layers.length || layers[layers.length - 1].a < 1) { const b = parse(getComputedStyle(document.body).backgroundColor); base = b && b.a ? b : { r: 0, g: 0, b: 0 }; }
    for (let i = layers.length - 1; i >= 0; i--) { const l = layers[i]; base = { r: l.r * l.a + base.r * (1 - l.a), g: l.g * l.a + base.g * (1 - l.a), b: l.b * l.a + base.b * (1 - l.a) }; }
    return base;
  };
  const bad = [];
  const root = document.querySelector('.modal') || document.body;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement; if (!el || seen.has(el)) continue; seen.add(el);
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    if (el.closest('[disabled]')) continue;
    if (cs.webkitTextFillColor === 'rgba(0, 0, 0, 0)' || cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text') continue; // gradient text
    if (el.classList.contains('st')) continue; // star glyphs are graphics, not text
    const fg = parse(cs.color); if (!fg) continue; const bg = bgOf(el);
    const a = fg.a; const f2 = { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a) };
    const L1 = lum(f2), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    if (ratio < 4.5) bad.push(ratio.toFixed(2) + ' ' + el.tagName.toLowerCase() + '.' + el.className + ' "' + n.textContent.trim().slice(0, 30) + '"');
  }
  return bad;
}

async function audit(env, where) {
  for (const s of await env.page.evaluate(lowContrast)) env.contrast.push(`${where}: ${s}`);
  env.overflow.push([where, await env.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)]);
}

Given(/^the theme "([^"]+)" is active$/, async ({ env }, id) => {
  const label = Object.keys(THEME_IDS).find(k => THEME_IDS[k] === id);
  await env.page.setViewportSize(PHONE);
  await chooseTheme(env, label);
  env.contrast = []; env.overflow = [];
});

Given(/^on the Library, My Lists, About and Book pages$/, async ({ env }) => {
  await goTab(env, 'library'); await audit(env, 'library');
  await btn(await card(env, 'Dune'), 'Mark read').click();
  await expect(btn(await card(env, 'Dune'), '✓ Read')).toBeVisible();
  await audit(env, 'library (read card)');
  await makeList(env, 'Classics'); await goTab(env, 'library');
  await btn(await card(env, 'Dune'), /＋ List/).click();
  await dialog(env).locator('[data-act]', { hasText: 'Classics' }).first().click();
  await dialog(env).getByRole('button', { name: 'Done' }).click();
  await goTab(env, 'lists'); await audit(env, 'lists');
  await goTab(env, 'about'); await audit(env, 'about');
  await goBook(env, 'Ancillary Justice'); await audit(env, 'book page');
});

Given(/^in the book and rating dialogs$/, async ({ env }) => {
  await openHash(env, '#library');
  await btn(await card(env, 'Dune'), '✎ Add note').click(); await expect(dialog(env)).toBeVisible(); await audit(env, 'note dialog');
  await env.page.keyboard.press('Escape'); await expect(dialog(env)).toHaveCount(0);
  await btn(await card(env, 'Hyperion'), '▶ Start').click();
  await env.page.locator('#nowReading .ncard').click(); await expect(dialog(env)).toBeVisible(); await audit(env, 'book preview');
  await env.page.keyboard.press('Escape');
});

Given(/^all text has at least 4\.5:1 contrast with its background$/, async ({ env }) => {
  expect(env.contrast.slice(0, 60), 'low-contrast text').toEqual([]);
});

Given(/^nothing overflows a 390 px screen$/, async ({ env }) => {
  expect(env.overflow.filter(([, px]) => px > 0), 'views wider than the screen').toEqual([]);
});

// ---------------------------------------------------------------- state survives a switch
const libraryState = env => env.page.evaluate(() => ({
  count: document.querySelector('#count').textContent, cards: document.querySelectorAll('#results .card').length,
  sort: document.querySelector('#sort').value, pills: document.querySelectorAll('#awardPills .pill.on').length }));

Given(/^I filtered the Library and opened page 2$/, async ({ env }) => {
  const page = env.page;
  await page.selectOption('#sort', { label: 'Title A–Z' });
  await page.click('#awardPills .pill:has-text("Hugo")');
  await expect(page.locator('#awardPills .pill.on')).toHaveCount(1);
  const before = await page.locator('#results .card').count();
  await page.click('[data-act="more"]');
  await expect.poll(() => page.locator('#results .card').count()).toBeGreaterThan(before);
  env.before = await libraryState(env);
});

Given(/^I switch theme$/, async ({ env }) => { await chooseTheme(env, 'Paper'); });

Given(/^the filters and page are unchanged$/, async ({ env }) => {
  expect(await libraryState(env)).toEqual(env.before);
});

