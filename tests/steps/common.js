// Shared app steps and helpers (the README step glossary). Steps are plain language; Gherkin keywords never matter.
// Ported from tests/steps/common.py one feature file at a time: a step lives here once a ported feature uses it.
import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { Given } from '../fixtures.js';

export const T = 6000; // ms
const BOOK = { // ids of the books used in scenarios
  'Dune': 'dune--frank-herbert', 'Hyperion': 'hyperion--dan-simmons', 'Neuromancer': 'neuromancer--william-gibson',
  'Ancillary Justice': 'ancillary-justice--ann-leckie',
};
let IDS = null;

/** Book id for a title: the few named ones, else the unique book with that title in data.json. */
export function bid(title) {
  if (BOOK[title]) return BOOK[title];
  if (!IDS) {
    IDS = {};
    for (const b of JSON.parse(readFileSync(new URL('../../data.json', import.meta.url), 'utf8'))) (IDS[b.title] ||= []).push(b.id);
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
  await env.page.locator('#results .card, .lside, .bpage, .about, .empty').first().waitFor({ timeout: T });
}

const TAB_READY = { library: '#q', lists: '.lside', about: '.about' };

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

export const btn = (root, label) => root.getByRole('button', { name: label, exact: true }).first();
export const dialog = env => env.page.locator('#ovRoot .modal');

export async function makeList(env, name) {
  if (!await env.page.locator('#newListName').count()) await goTab(env, 'lists');
  await env.page.fill('#newListName', name);
  await env.page.click('[data-act="newlist"]');
  await expect(env.page.locator('.litem', { hasText: name }).first()).toBeVisible();
}

export async function goBook(env, title) { await openHash(env, '#book/' + bid(title)); }

// ---------------------------------------------------------------- setup
Given(/^a fresh browser profile$/, async ({ env }) => { await env.newPage(); });

Given(/^the app is open on the Library tab$|^the app is open$/, async ({ env }) => { await openHash(env, '#library'); });

Given(/^I reload the page$|^I reload$/, async ({ env }) => { await reload(env); });
