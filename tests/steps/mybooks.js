// Steps for 06-my-books.feature (beyond the shared ones in common.js).
import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { Given } from '../fixtures.js';
import { T, award, books, btn, choose, dialog, expandAll, expectSaved, goTab, makeSignedIn, openHash, saved } from './common.js';

const AUTHOR = 'Sayaka Murata';
const CSW = 'Convenience Store Woman';
const CSW_ID = 'my--convenience-store-woman--murata';
const IMPORT = JSON.parse(readFileSync(new URL('../../import/reading-lists-2026-11.json', import.meta.url), 'utf8'));
const IMPORT_NEW_BOOKS = IMPORT.lists.reduce((n, l) => n + l.items.filter(i => !('id' in i)).length, 0);
const LONG = 'word '.repeat(15).slice(0, 72); // with "one" or "two" after it, a 75-character title
const cardTitles = env => env.page.locator('#results .card h3 a:not(.gico)');
const exact = s => new RegExp('^' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');
const customOf = (d, i = 0) => d.custom?.[i];

async function openAddDialog(env) {
  await env.page.click('[data-act="addbook"]');
  await expect(env.page.locator('#abT')).toBeVisible();
}

async function fillBook(env, title, author, year = '') {
  await env.page.fill('#abT', title);
  await env.page.fill('#abA', author);
  await env.page.fill('#abY', year);
}

/** Add a book with the "＋ Add a book" dialog; it must be accepted. */
async function addBook(env, title, author = AUTHOR, year = '') {
  if (['about:blank', ''].includes(env.page.url())) await openHash(env, '#library');
  await goTab(env, 'library');
  const before = (await saved(env)).custom?.length ?? 0;
  await openAddDialog(env);
  await fillBook(env, title, author, String(year ?? ''));
  await env.page.click('[data-act="absave"]');
  await expect(dialog(env)).toHaveCount(0);
  await expectSaved(env, d => d.custom?.length === before + 1, `"${title}" added`);
}

/** Add a book with the dialog where it may be refused: the dialog stays open with its message. */
async function tryAdd(env, title, author) {
  await openAddDialog(env);
  await fillBook(env, title, author);
  await env.page.click('[data-act="absave"]');
}

/** Show one book's card in the Library by searching for it. */
async function findCard(env, query) {
  await env.page.fill('#q', query);
  const c = env.page.locator('#results .card').first();
  await expect(c).toBeVisible();
  return c;
}

/** The card titles under a group heading (all groups expanded first). */
async function groupTitles(env, heading) {
  await expandAll(env);
  const g = env.page.locator('#results .group', { has: env.page.locator('h2', { hasText: exact(heading) }) }).first();
  return g.locator('xpath=following-sibling::div[contains(@class,"grid")][1]').locator('.card h3 a:not(.gico)').allTextContents();
}

async function searchOpenLibrary(env, query) {
  if (!await env.page.locator('#abQ').count()) {
    await env.page.click('[data-act="addbook"]');
    await expect(env.page.locator('#abQ')).toBeVisible();
  }
  await env.page.fill('#abQ', '');
  await env.page.locator('#abQ').pressSequentially(query);
}

const importMsg = env => env.page.locator('#importMsg');

async function importLists(env) {
  await importMsg(env).evaluate(e => { e.textContent = ''; });
  await env.page.click('#importBtn');
  await expect(importMsg(env)).toContainText('Done:');
}

// ---------------------------------------------------------------- adding
Given(/^a dialog "Add a book" opens with Title, Author and Year fields$/, async ({ env }) => {
  await expect(dialog(env).locator('h3')).toHaveText('Add a book');
  for (const s of ['#abT', '#abA', '#abY']) await expect(env.page.locator(s)).toBeVisible();
});

Given(/^I enter title "([^"]+)", author "([^"]+)", year "([^"]*)" and tap "Add"$/, async ({ env }, title, author, year) => {
  await fillBook(env, title, author, year);
  await env.page.click('[data-act="absave"]');
});

Given(/^I open the add dialog and enter title "([^"]*)", author "([^"]*)", year "([^"]*)"$/, async ({ env }, title, author, year) => {
  await openAddDialog(env);
  await fillBook(env, title, author, year);
});

Given(/^I open the add dialog$/, async ({ env }) => { await openAddDialog(env); });

Given(/^searching for "([^"]+)" finds "([^"]+)"$/, async ({ env }, query, title) => {
  await env.page.fill('#q', query);
  await expect(cardTitles(env)).toHaveText([title]);
});

Given(/^the saved data has a custom book with id "([^"]+)"$/, async ({ env }, id) => {
  await expectSaved(env, d => d.custom?.some(c => c.id === id), `custom book ${id}`);
});

/** Messages of the add dialog, the edit panel, the Open Library search and an empty page ("Book not found"). */
Given(/^the message "([^"]+)" is shown$/, async ({ env }, text) => {
  await expect(env.page.locator('#abMsg, #cbMsg, #abRes, .empty').filter({ hasText: text }).first()).toBeVisible();
});

Given(/^the "Already in your library" message is shown$/, async ({ env }) => {
  await expect(env.page.locator('#abMsg')).toContainText('Already in your library');
});

Given(/^nothing is added$/, async ({ env }) => {
  await expect(dialog(env)).toBeVisible(); // a refused book leaves the dialog open
  expect((await saved(env)).custom ?? []).toEqual([]);
});

Given(/^I try to add "([^"]+)" by "([^"]+)"$/, async ({ env }, title, author) => { await tryAdd(env, title, author); });

Given(/^I add title "([^"]+)" by "([^"]+)"(?: without a year)?$/, async ({ env }, title, author) => { await addBook(env, title, author); });

Given(/^I added "([^"]+)"(?: by "([^"]+)")?(?: \((\d{4})\))?$/, async ({ env }, title, author, year) => {
  await addBook(env, title, author ?? AUTHOR, year);
});

Given(/^I added "([^"]+)"(?: \((\d{4})\))? and "([^"]+)"(?: \((\d{4})\)| without a year)?$/, async ({ env }, a, ya, b, yb) => {
  await addBook(env, a, AUTHOR, ya);
  await addBook(env, b, AUTHOR, yb);
});

Given(/^I added "([^"]+)" while signed in$/, async ({ env }, title) => {
  await makeSignedIn(env);
  await addBook(env, title);
});

Given(/^the book exists and appears under "No year" when grouped by decade$/, async ({ env }) => {
  await expectSaved(env, d => d.custom?.[0]?.title === CSW, `${CSW} saved`);
  await choose(env, 'Decade', 'Group by');
  expect(await groupTitles(env, 'No year')).toContain(CSW);
});

Given(/^I added a book whose title is 75 characters long$/, async ({ env }) => {
  expect((LONG + 'one').length).toBe(75);
  await addBook(env, LONG + 'one');
});

Given(/^I add another book that differs only after the 60th character of the title$/, async ({ env }) => { await addBook(env, LONG + 'two'); });

Given(/^the second id is the first id followed by "([^"]+)"$/, async ({ env }, suffix) => {
  const ids = (await saved(env)).custom.map(c => c.id);
  expect(ids).toHaveLength(2);
  expect(ids[1]).toBe(ids[0] + suffix);
});

Given(/^the card shows the text "([^"]+)" with no markup applied$/, async ({ env }, text) => {
  const c = await findCard(env, text);
  await expect(c.locator('h3 a:not(.gico)')).toHaveText(text);
  await expect(c.locator('b, i')).toHaveCount(0);
});

// ---------------------------------------------------------------- Open Library search
Given(/^Open Library returns (?:results|nothing) for "[^"]+"$/, async ({ env }) => {
  env.ol.mode = 'ok'; // the canned answers depend on the query (tests/fixtures.js)
});

Given(/^Open Library requests fail$/, async ({ env }) => { env.ol.mode = 'fail'; });

Given(/^I type "([^"]+)" in the dialog's search box$|^I search Open Library for "([^"]+)"$/, async ({ env }, a, b) => {
  await searchOpenLibrary(env, a ?? b);
});

Given(/^up to 5 results with title, author and year are listed$/, async ({ env }) => {
  const rows = env.page.locator('#abRes .mrow');
  await expect(rows.first()).toBeVisible();
  expect(await rows.count()).toBeLessThanOrEqual(5);
  await expect(rows.first()).toContainText('Ancillary');
  for (const r of await rows.all()) await expect(r.locator('small')).toHaveText(/\S.* · \d{4}$/);
});

Given(/^I tap the first result$/, async ({ env }) => { await env.page.locator('#abRes .mrow').first().click(); });

Given(/^Title, Author and Year are filled in$/, async ({ env }) => {
  for (const s of ['#abT', '#abA', '#abY']) await expect(env.page.locator(s)).toHaveValue(/\S/);
});

Given(/^the manual form still works$/, async ({ env }) => {
  await fillBook(env, CSW, AUTHOR);
  await env.page.click('[data-act="absave"]');
  await expect(dialog(env)).toHaveCount(0);
  await expectSaved(env, d => customOf(d)?.id === CSW_ID, `${CSW_ID} saved`);
});

Given(/^I switched off Open Library lookups on the About page$/, async ({ env }) => {
  await openHash(env, '#about');
  await env.page.locator('#olToggle').uncheck();
  await expect.poll(() => env.page.evaluate(() => localStorage.getItem('nova-ol-off'))).toBeTruthy();
  await goTab(env, 'library');
});

Given(/^there is no search box and the manual form is shown$/, async ({ env }) => {
  await expect(env.page.locator('#abQ')).toHaveCount(0);
  for (const s of ['#abT', '#abA', '#abY']) await expect(env.page.locator(s)).toBeVisible();
});

// ---------------------------------------------------------------- library behaviour
Given(/^the card shows a "My book" tag and no award entries$/, async ({ env }) => {
  const c = env.page.locator('#results .card').first();
  await expect(c.locator('.b.mine')).toHaveText(/My book/);
  await expect(c.locator('.b.w, .b.dim')).toHaveCount(0);
});

Given(/^only "([^"]+)" is listed$/, async ({ env }, title) => { await expect(cardTitles(env)).toHaveText([title]); });

Given(/^"([^"]+)" is not listed$/, async ({ env }, title) => {
  await env.page.fill('#q', title.split(' ')[0]);
  await expect(env.page.locator('#count')).toContainText('match');
  await expect(cardTitles(env).filter({ hasText: exact(title) })).toHaveCount(0);
  await env.page.fill('#q', '');
});

Given(/^I apply the filter "Award: ([^"]+)"$/, async ({ env }, name) => { await award(env, name); });

Given(/^I apply the filter "Winners only"$/, async ({ env }) => { await choose(env, 'Winners only', 'Show'); });

Given(/^I filter by the (\d{4}s)$/, async ({ env }, decade) => { await choose(env, decade, 'Decade'); });

Given(/^"([^"]+)" is listed and "([^"]+)" is not$/, async ({ env }, a, b) => {
  await expandAll(env);
  await expect(cardTitles(env).filter({ hasText: exact(a) })).toHaveCount(1);
  await expect(cardTitles(env).filter({ hasText: exact(b) })).toHaveCount(0);
});

Given(/^both appear under "My books"$/, async ({ env }) => {
  expect((await groupTitles(env, 'My books')).sort()).toEqual([CSW, 'Undated']);
});

Given(/^"([^"]+)" is under "([^"]+)" and "([^"]+)" under "([^"]+)"$/, async ({ env }, a, ga, b, gb) => {
  expect(await groupTitles(env, ga)).toContain(a);
  expect(await groupTitles(env, gb)).toContain(b);
});

/** On the card of my book: mark read, rate, note and add to a new list "Mine". */
async function useAsAnyBook(env, stars, note) {
  await goTab(env, 'library');
  const c = await findCard(env, 'convenience');
  await btn(c, 'Mark read').click();
  await c.locator('.st').nth(stars - 1).click();
  await btn(c, '✎ Add note').click();
  await env.page.fill('#noteTxt', note);
  await btn(dialog(env), 'Save').click();
  await expect(dialog(env)).toHaveCount(0);
  await c.getByRole('button', { name: /^＋ List/ }).first().click();
  await dialog(env).locator('#ovNew').fill('Mine');
  await btn(dialog(env), 'Create & add').click();
  await expect(dialog(env)).toHaveCount(0);
}

Given(/^I mark it read, rate it 5 stars, add the note "([^"]+)" and add it to a list$/, async ({ env }, note) => {
  await useAsAnyBook(env, 5, note);
});

Given(/^all four are saved under its id$/, async ({ env }) => {
  await expectSaved(env, d => d.read.includes(CSW_ID) && d.meta[CSW_ID]?.r === 5 && d.meta[CSW_ID]?.n === 'Loved it'
    && d.lists.some(l => l.books.includes(CSW_ID)), 'read, rating, note and list saved');
});

// ---------------------------------------------------------------- editing and deleting
Given(/^I open its book page$/, async ({ env }) => { await openHash(env, '#book/' + customOf(await saved(env)).id); });

Given(/^a "Your book details" panel with Title, Author and Year is shown$/, async ({ env }) => {
  await expect(env.page.getByText('Your book details')).toBeVisible();
  for (const s of ['#cbT', '#cbA', '#cbY']) await expect(env.page.locator(s)).toBeVisible();
});

Given(/^I change the year to "(\d+)" and tap "Save"$/, async ({ env }, year) => {
  await env.page.fill('#cbY', String(year));
  await env.page.click('#cbSave');
});

Given(/^the page shows (\d{4})$/, async ({ env }, year) => { await expect(env.page.locator('.bhead')).toContainText(String(year)); });

Given(/^I rename "([^"]+)" to "([^"]+)" with the same author$/, async ({ env }, from, to) => {
  const c = (await saved(env)).custom.find(x => x.title === from);
  await openHash(env, '#book/' + c.id);
  await env.page.fill('#cbT', to);
  await env.page.click('#cbSave');
});

Given(/^I added "Convenience Store Woman", marked it read, rated it, noted it and listed it$/, async ({ env }) => {
  await addBook(env, CSW);
  await useAsAnyBook(env, 4, 'Loved it');
  await expectSaved(env, d => d.meta[CSW_ID]?.n === 'Loved it' && d.lists.some(l => l.books.includes(CSW_ID)), 'all four saved');
  await openHash(env, '#book/' + CSW_ID);
});

Given(/^I tap "Delete book" twice to confirm$/, async ({ env }) => {
  await env.page.click('#cbDel');
  await expect(env.page.locator('#cbDel')).toHaveText('Tap again to delete');
  await env.page.click('#cbDel');
});

Given(/^the Library is shown without "([^"]+)"$/, async ({ env }, title) => {
  await expect(env.page.locator('#q')).toBeVisible();
  await env.page.fill('#q', title.split(' ')[0]);
  await expect(env.page.locator('#count')).toContainText('match');
  await expect(cardTitles(env).filter({ hasText: exact(title) })).toHaveCount(0);
  await env.page.fill('#q', '');
});

Given(/^its read mark, rating, note and list entries are gone from the saved data$/, async ({ env }) => {
  await expectSaved(env, d => !d.custom.length && !d.read.length && !Object.keys(d.meta).length && d.lists.every(l => !l.books.length),
    'nothing left of the deleted book');
});

Given(/^there is no "Your book details" panel$/, async ({ env }) => {
  await expect(env.page.locator('.bpage')).toBeVisible();
  await expect(env.page.getByText('Your book details')).toHaveCount(0);
});

// ---------------------------------------------------------------- persistence
Given(/^"([^"]+)" is still there$/, async ({ env }, title) => {
  await env.page.fill('#q', title.split(' ')[0]);
  await expect(cardTitles(env)).toHaveText([title]);
});

Given(/^the cloud document has it in the "custom" field$/, async ({ env }) => {
  await expect.poll(async () => {
    const fs = JSON.parse(await env.page.evaluate(() => localStorage.getItem('fake-fs')) || '{}');
    return (fs['users/u1']?.custom ?? []).map(c => c.id);
  }, { timeout: T }).toContain(CSW_ID);
});

Given(/^the award totals are the same as before$/, async ({ env }) => {
  const now = await env.page.locator('.about').innerText();
  const ctx = await env.browser.newContext({ baseURL: env.baseURL, viewport: env.page.viewportSize() });
  try {
    await ctx.route(/fonts|firebase|gstatic|googleapis/, r => r.abort());
    const p = await ctx.newPage();
    await p.goto('/#about');
    await p.locator('.about').waitFor();
    expect(now).toBe(await p.locator('.about').innerText());
  } finally {
    await ctx.close();
  }
});

// ---------------------------------------------------------------- one-time import of reading lists
Given(/^I imported the reading lists$/, async ({ env }) => {
  await goTab(env, 'about');
  await importLists(env);
});

Given(/^the import reports the books added and the lists created$/, async ({ env }) => {
  await expect(importMsg(env)).toContainText(`${IMPORT_NEW_BOOKS} books added to My books, ${IMPORT.lists.length} lists created`);
});

Given(/^the import reports 0 books added, 0 lists created and 0 entries added$/, async ({ env }) => {
  await expect(importMsg(env)).toContainText('0 books added to My books, 0 lists created, 0 entries added');
});

Given(/^the saved data has every list from the import file$/, async ({ env }) => {
  const want = Object.fromEntries(IMPORT.lists.map(l => [l.name, l.items.length]));
  await expectSaved(env, d => JSON.stringify(Object.fromEntries(d.lists.map(l => [l.name, l.books.length]))) === JSON.stringify(want),
    'every imported list with all its entries');
});

Given(/^every imported book is in the library$/, async ({ env }) => {
  const d = await saved(env);
  const known = new Set([...d.custom.map(c => c.id), ...books().map(b => b.id)]);
  for (const l of d.lists) for (const id of l.books) expect(known.has(id), id).toBe(true);
  expect(d.custom).toHaveLength(IMPORT_NEW_BOOKS);
});
