// Shared app steps and helpers (the README step glossary). Steps are plain language; Gherkin keywords never matter.
import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { Given } from '../fixtures.js';

export const T = 6000; // ms
export const FILTERS = { 'Show': '#result', 'Status': '#read', 'Source': '#source', 'Decade': '#decade', 'Group by': '#group', 'Sort': '#sort' };
const TABS = { 'Library': 'library', 'My Lists': 'lists', 'Games': 'games', 'About': 'about' };
const BOOK = { // ids of the books used in scenarios
  'Dune': 'dune--frank-herbert', 'Hyperion': 'hyperion--dan-simmons', 'Neuromancer': 'neuromancer--william-gibson',
  'Ancillary Justice': 'ancillary-justice--ann-leckie',
};
let DATA = null, IDS = null;

/** The books of data.json, read once. */
export function books() {
  return DATA ||= JSON.parse(readFileSync(new URL('../../data.json', import.meta.url), 'utf8'));
}

/** Book id for a title: the few named ones, else the unique book with that title in data.json. */
export function bid(title) {
  if (BOOK[title]) return BOOK[title];
  if (!IDS) {
    IDS = {};
    for (const b of books()) (IDS[b.title] ||= []).push(b.id);
  }
  const ids = IDS[title];
  return ids && ids.length === 1 ? ids[0] : title;
}

/** The saved user data (local copy), as it is right now. */
export async function saved(env) {
  const raw = await env.page.evaluate(() => localStorage.getItem('nova-archive-v1'));
  return raw ? JSON.parse(raw) : {};
}

/** Wait until the saved data passes `check` (persistence is debounced, 700 ms). */
export async function expectSaved(env, check, message) {
  await expect.poll(async () => check(await saved(env)), { message, timeout: T }).toBeTruthy();
}

export async function waitReady(env) {
  await env.page.locator('#results .card, .lside, .bpage, .about, #gameList, .empty').first().waitFor({ timeout: T });
}

const TAB_READY = { library: '#q', lists: '.lside', about: '.about', games: '#gameList' };

/** Click a tab and wait until that page has actually rendered (not the one we left). */
export async function goTab(env, key) {
  await env.page.click(`nav.tabs a[data-tab="${key}"]`);
  await env.page.locator(TAB_READY[key]).first().waitFor({ timeout: T });
  if (key === 'library') await env.page.locator('#results .card').first().waitFor({ timeout: T });
}

export async function openHash(env, hash) {
  await env.page.goto(hash.startsWith('#') ? '/' + hash : hash);
  await env.page.waitForLoadState('load');
  await waitReady(env);
}

export async function reload(env) {
  await env.page.reload();
  await waitReady(env);
}

const exactTitle = t => new RegExp('^' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');

/** Locator for the card of a book, searching for it if it is not on the current page. */
export async function card(env, title) {
  const page = env.page;
  const loc = page.locator('#results .card', { has: page.locator('h3 a:not(.gico)', { hasText: exactTitle(title) }) });
  if (await loc.count() === 0 && await page.locator('#q').count()) {
    await page.fill('#q', title); env.searched = true;
    await loc.first().waitFor({ state: 'visible', timeout: 3000 }).catch(() => {});
  }
  env.lastCard = loc.first(); env.lastTitle = title;
  return loc.first();
}

/** The item of a book on an open reading list. */
export const li = (env, title) => env.page.locator('#app .item', { has: env.page.locator('.t a', { hasText: exactTitle(title) }) }).first();

/** The element holding a book's buttons: a list item if the lists page shows it, else its card. */
export async function scope(env, title) {
  return await env.page.locator('#app .item').count() ? li(env, title) : card(env, title);
}

export const btn = (root, label) => root.getByRole('button', { name: label, exact: true }).first();
export const dialog = env => env.page.locator('#ovRoot .modal');
export const quoted = s => [...s.matchAll(/"([^"]+)"/g)].map(m => m[1]);
const cardTitles = env => env.page.locator('#results .card h3 a:not(.gico)');

/** Tap a button of a book (on its card, or its list item); clears a search that card() typed to find it. */
export async function tapOn(env, label, title) {
  env.searched = false;
  await btn(await scope(env, title), label).click();
  if (env.searched && await env.page.locator('#q').count()) await env.page.fill('#q', '');
}

/** Write state straight into the saved data (fast and deterministic), then reload. Titles or ids as keys. */
export async function seed(env, { read = [], reading = {}, meta = {} } = {}) {
  const ids = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [bid(k), v]));
  await env.page.evaluate(([read, reading, meta]) => {
    const cur = JSON.parse(localStorage.getItem('nova-archive-v1') || '{}');
    cur.v ??= 2; cur.updatedAt = Date.now();
    cur.read = [...new Set([...(cur.read || []), ...read])].sort();
    cur.reading = { ...cur.reading, ...reading };
    cur.meta ||= {};
    for (const [k, v] of Object.entries(meta)) cur.meta[k] = { ...cur.meta[k], ...v };
    cur.lists ??= []; cur.custom ??= [];
    localStorage.setItem('nova-archive-v1', JSON.stringify(cur));
  }, [read.map(bid), ids(reading), ids(meta)]);
  await reload(env);
}

export async function choose(env, value, filter) { await env.page.selectOption(FILTERS[filter], { label: value }); }

export async function award(env, name) { await env.page.click(`#awardPills .pill:has-text("${name}")`); }

export async function filterIs(env, filter, value) {
  const got = await env.page.$eval(FILTERS[filter], e => e.selectedOptions[0].textContent.trim());
  expect(got, `${filter} filter`).toBe(value);
}

/** Tap "Show more" until every card or group is rendered. The app renders each page synchronously on the click,
 *  so the taps run inside the page: one round trip instead of one per page (the Award grouping has ~50 pages). */
export async function expandAll(env) {
  const left = await env.page.evaluate(() => {
    for (let i = 0; i < 200; i++) {
      const more = document.querySelector('[data-act="more"]');
      if (!more) return 0;
      more.click();
    }
    return document.querySelectorAll('[data-act="more"]').length;
  });
  expect(left, 'a "Show more" button left after 200 taps').toBe(0);
}

const sideways = env => env.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

export async function makeList(env, name) {
  if (!await env.page.locator('#newListName').count()) await goTab(env, 'lists');
  await env.page.fill('#newListName', name);
  await env.page.click('[data-act="newlist"]');
  await expect(env.page.locator('.litem', { hasText: name }).first()).toBeVisible();
}

/** Sign in to the fake Firebase (tests/support/mocks) as user u1 and wait for the first sync. */
export async function makeSignedIn(env) {
  await env.page.evaluate(() => localStorage.setItem('fake-auth', JSON.stringify({ uid: 'u1', email: 'me@example.com' })));
  await reload(env);
  await expect(env.page.locator('#syncTxt')).toHaveText('Cloud synced', { timeout: T });
}

/** The fake cloud (tests/support/mocks/firebase-firestore.js): every document by path. */
export const fakeCloud = async env => JSON.parse(await env.page.evaluate(() => localStorage.getItem('fake-fs')) || '{}');

/** Wait until the fake cloud document of `uid` passes `check` (cloud writes are debounced, 700 ms). */
export async function expectCloud(env, check, message, uid = 'u1') {
  await expect.poll(async () => check((await fakeCloud(env))[`users/${uid}`] || {}), { message, timeout: T }).toBeTruthy();
}

/** Tap the sign-in button and wait for the first sync. */
export async function signInUi(env) {
  await env.page.click('#authBtn');
  await expect(env.page.locator('#syncTxt')).toHaveText('Cloud synced', { timeout: T });
}

export async function goBook(env, title) { await openHash(env, '#book/' + bid(title)); }

// ---------------------------------------------------------------- setup
Given(/^a fresh browser profile$/, async ({ env }) => { await env.newPage(); });

Given(/^the app is open on the Library tab$|^the app is open$/, async ({ env }) => { await openHash(env, '#library'); });

Given(/^I reload the page$|^I reload$/, async ({ env }) => { await reload(env); });

Given(/^I am on the "([^"]+)" tab$|^I open the "([^"]+)" tab$|^I tap the "([^"]+)" tab$/, async ({ env }, a, b, c) => {
  await goTab(env, TABS[a ?? b ?? c]);
});

Given(/^the "([^"]+)" tab is marked current$/, async ({ env }, tab) => {
  await expect(env.page.locator(`nav.tabs a[data-tab="${TABS[tab]}"]`)).toHaveClass(/\bon\b/);
});

Given(/^I press Escape$/, async ({ env }) => { await env.page.keyboard.press('Escape'); });

Given(/^I open the book page for "([^"]+)"$/, async ({ env }, title) => { await goBook(env, title); });

Given(/^I open the address "([^"]+)" directly$|^I open the address "([^"]+)"$/, async ({ env }, a, b) => { await openHash(env, a ?? b); });

Given(/^the address ends with "([^"]+)"$/, async ({ env }, hash) => {
  await expect(env.page).toHaveURL(new RegExp(hash.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
});

Given(/^the page heading reads "([^"]+)"$/, async ({ env }, title) => { await expect(env.page.locator('.bhead h2')).toHaveText(title); });

Given(/^the browser console shows no errors or unhandled rejections$/, async ({ env }) => { expect(env.consoleErrors).toEqual([]); });

// ---------------------------------------------------------------- library
Given(/^the result count reads "([^"]+)"$/, async ({ env }, text) => {
  await expect(env.page.locator('#count')).toContainText(text);
});

Given(/^the header counter reads "Read (\d+) \/ (\d+)"$/, async ({ env }, read, total) => {
  await expect(env.page.locator('#hudRead')).toHaveText(String(read));
  await expect(env.page.locator('#hudTotal')).toHaveText(String(total));
});

Given(/^the cards are (.+?)( in some order)?$/, async ({ env }, titles, anyOrder) => {
  const want = quoted(titles);
  if (anyOrder) await expect.poll(async () => (await cardTitles(env).allTextContents()).sort()).toEqual([...want].sort());
  else await expect(cardTitles(env)).toHaveText(want);
});

Given(/^I choose "([^"]+)" in the "([^"]+)" filter$/, async ({ env }, value, filter) => { await choose(env, value, filter); });

Given(/^I group by "([^"]+)"$/, async ({ env }, value) => { await choose(env, value, 'Group by'); await expandAll(env); });

Given(/^a "([^"]+)" message is shown$/, async ({ env }, text) => { await expect(env.page.getByText(text).first()).toBeVisible(); });

Given(/^the page is scrolled to the top$/, async ({ env }) => {
  await expect.poll(() => env.page.evaluate(() => window.scrollY)).toBeLessThan(5);
});

Given(/^nothing overflows the screen horizontally$/, async ({ env }) => { expect(await sideways(env)).toBeLessThanOrEqual(0); });

/** Tap a button (or, failing that, a text) by its label, in the open dialog if there is one. */
Given(/^I tap "([^"]+)"$/, async ({ env }, label) => {
  const root = await dialog(env).count() ? dialog(env) : env.page;
  let target = root.getByRole('button', { name: label, exact: true });
  if (!await target.count()) target = root.getByRole('button', { name: label });
  if (!await target.count()) target = root.getByText(label, { exact: true });
  await target.first().click();
});

Given(/^the toast "([^"]+)" is shown$/, async ({ env }, text) => { await expect(env.page.locator('#toastRoot .toast')).toHaveText(text); });

// ---------------------------------------------------------------- reading status
Given(/^I tap "((?![↑↓✕]")[^"]+)" on "([^"]+)"$|^I tapped "([^"]+)" on "([^"]+)"$/, async ({ env }, a, b, c, d) => {
  await tapOn(env, a ?? c, b ?? d);
});

Given(/^I started reading "([^"]+)"$/, async ({ env }, title) => { await tapOn(env, '▶ Start', title); });

Given(/^the "Now reading" row shows "([^"]+)"$/, async ({ env }, title) => {
  await expect(env.page.locator('#nowReading .nt')).toHaveText(title);
});

Given(/^the dialog closes$/, async ({ env }) => { await expect(dialog(env)).toHaveCount(0); });
