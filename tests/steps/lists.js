// Steps for 04-reading-lists.feature (beyond the shared ones in common.js).
import { expect } from '@playwright/test';
import { Given } from '../fixtures.js';
import { award, bid, books, btn, card, dialog, expectSaved, goTab, li, makeList, quoted, reload, saved, seed, tapOn } from './common.js';

const TITLES = '"[^"]+"(?: \\(read\\))?(?:, "[^"]+"(?: \\(read\\))?)*(?: and "[^"]+"(?: \\(read\\))?)?';
const listTab = env => env.page.locator('nav.tabs a[data-tab="lists"]');
const side = (env, name) => env.page.locator('#app .litem', { hasText: name }).first();
const itemTitles = env => env.page.locator('#app .item .t a');
const lists = async env => (await saved(env)).lists ?? [];
const listButton = (c) => c.getByRole('button', { name: /^＋ List/ }).first();

/** Titles of a step argument such as `"Dune" (read) and "Hyperion"`, with whether each is marked "(read)". */
const parseTitles = s => [...s.matchAll(/"([^"]+)"( \(read\))?/g)].map(m => ({ title: m[1], read: !!m[2] }));

/** Create a list straight in the saved data, then reload. */
export async function addList(env, name, titles) {
  await env.page.evaluate(([name, ids]) => {
    const cur = JSON.parse(localStorage.getItem('nova-archive-v1') || '{}');
    cur.lists ||= [];
    cur.lists.push({ id: 'seed' + (cur.lists.length + 1), name, books: ids });
    Object.assign(cur, { v: 2, updatedAt: Date.now() });
    localStorage.setItem('nova-archive-v1', JSON.stringify(cur));
  }, [name, titles.map(bid)]);
  await reload(env);
}

/** Open a list from the side list of the My Lists tab. */
export async function openList(env, name) {
  await goTab(env, 'lists');
  await side(env, name).click();
  await expect(env.page.locator('#listName')).toHaveValue(name);
}

/** Open the first list, unless a list is already open. */
async function ensureListOpen(env) {
  if (await env.page.locator('#listName').count()) return;
  await goTab(env, 'lists');
  await env.page.locator('#app .litem').first().click();
  await expect(env.page.locator('#listName')).toBeVisible();
}

/** Add a book to a list with the card's "＋ List" dialog. */
async function addToList(env, title, name) {
  await goTab(env, 'library');
  await listButton(await card(env, title)).click();
  await dialog(env).locator('[data-act]', { hasText: name }).first().click();
  await btn(dialog(env), 'Done').click();
  await expect(dialog(env)).toHaveCount(0);
}

async function typeNewList(env, name) {
  if (!await env.page.locator('#newListName').count()) await goTab(env, 'lists');
  await env.page.fill('#newListName', name);
}

// ---------------------------------------------------------------- creating
Given(/^the tab label reads "My Lists" without a count$/, async ({ env }) => {
  await expect(listTab(env)).toHaveText(/^\s*My Lists\s*$/);
});

Given(/^the tab label reads "My Lists \((\d+)\)"$/, async ({ env }, n) => {
  await expect(listTab(env)).toHaveText(new RegExp(`^\\s*My Lists \\(${n}\\)\\s*$`));
});

Given(/^I type "([^"]+)" in the new list box and tap "Create"$/, async ({ env }, name) => {
  if (name.trim()) return makeList(env, name);
  await typeNewList(env, name);
  await env.page.click('[data-act="newlist"]');
});

Given(/^I type "([^"]+)" in the new list box and press Enter$/, async ({ env }, name) => {
  await typeNewList(env, name);
  await env.page.press('#newListName', 'Enter');
});

Given(/^I tap "Create" with the new list box empty$/, async ({ env }) => {
  await typeNewList(env, '');
  await env.page.click('[data-act="newlist"]');
});

Given(/^I create a list named with 80 characters$/, async ({ env }) => {
  await goTab(env, 'lists');
  await env.page.locator('#newListName').focus();
  await env.page.keyboard.insertText('a'.repeat(80)); // typed, so the box's own limit applies as it does for a person
  await env.page.click('[data-act="newlist"]');
  await expect(env.page.locator('#app .litem')).toHaveCount(1);
});

Given(/^I create a list named "([^"]+)"$/, async ({ env }, name) => { await makeList(env, name); });

Given(/^I have a list "([^"]+)"$/, async ({ env }, name) => {
  await makeList(env, name);
  await goTab(env, 'library');
});

Given(/^I have a list "([^"]+)" holding "([^"]+)"$/, async ({ env }, name, title) => {
  await makeList(env, name);
  await addToList(env, title, name);
  await openList(env, name);
});

Given(/^I have lists "([^"]+)" and "([^"]+)"$/, async ({ env }, a, b) => {
  await addList(env, a, []);
  await addList(env, b, []);
});

Given(/^I have lists "([^"]+)" holding "([^"]+)" and "([^"]+)" holding "([^"]+)"$/, async ({ env }, a, x, b, y) => {
  await addList(env, a, [x]);
  await addList(env, b, [y]);
});

/** Given: creates the list (and marks the "(read)" books read). Then: the saved list holds exactly these books, in order. */
Given(new RegExp(`^the list "([^"]+)" holds (${TITLES})$`), async ({ env }, name, spec) => {
  const want = parseTitles(spec);
  if ((await lists(env)).some(l => l.name === name)) {
    const ids = want.map(w => bid(w.title));
    await expectSaved(env, d => JSON.stringify(d.lists.find(l => l.name === name)?.books) === JSON.stringify(ids), `list ${name} holds ${ids}`);
    return;
  }
  const read = want.filter(w => w.read).map(w => w.title);
  if (read.length) await seed(env, { read });
  await addList(env, name, want.map(w => w.title));
});

Given(/^"([^"]+)" is on the list "([^"]+)"$/, async ({ env }, title, name) => { await addList(env, name, [title]); });

Given(/^the list "([^"]+)" exists$/, async ({ env }, name) => {
  await expectSaved(env, d => d.lists?.some(l => l.name === name), `list ${name} exists`);
});

Given(/^no list is created$/, async ({ env }) => {
  await expect(env.page.locator('#app .litem')).toHaveCount(0);
  expect(await lists(env)).toEqual([]);
});

Given(/^the new list box has focus$/, async ({ env }) => { await expect(env.page.locator('#newListName')).toBeFocused(); });

Given(/^the saved name has 60 characters$/, async ({ env }) => {
  await expectSaved(env, d => d.lists?.[0]?.name.length === 60, 'a list name of 60 characters');
});

Given(/^the name is shown literally as "([^"]+)"$/, async ({ env }, name) => {
  await expect(env.page.locator('#app .litem span', { hasText: name })).toBeVisible();
  await expect(env.page.locator('#app .litem i')).toHaveCount(0);
});

Given(/^the list "([^"]+)" appears in the side list showing "([^"]+)"$/, async ({ env }, name, count) => {
  await expect(side(env, name)).toBeVisible();
  await expect(side(env, name).locator('small')).toHaveText(count);
});

Given(/^the list is open and says "([^"]+)"$/, async ({ env }, text) => {
  await expect(env.page.locator('#listName')).toBeVisible();
  await expect(env.page.locator('#app .lmain')).toContainText(text);
});

// ---------------------------------------------------------------- adding books
Given(/^a dialog "([^"]+)" shows "([^"]+)" unchecked$/, async ({ env }, title, name) => {
  await expect(dialog(env).locator('h3')).toContainText(title);
  const row = dialog(env).locator('.mrow', { hasText: name }).first();
  await expect(row).toBeVisible();
  await expect(row).not.toHaveClass(/\bon\b/);
});

Given(/^I tap "([^"]+)" in the dialog$/, async ({ env }, name) => {
  await dialog(env).locator('[data-act]', { hasText: name }).first().click();
});

Given(/^"([^"]+)" is checked$/, async ({ env }, name) => {
  await expect(dialog(env).locator('.mrow', { hasText: name }).first()).toHaveClass(/\bon\b/);
});

Given(/^the card for "([^"]+)" shows "([^"]+)"$/, async ({ env }, title, label) => {
  await expect(btn(await card(env, title), label)).toBeVisible();
});

Given(/^the card for "([^"]+)" shows "＋ List" without a count$/, async ({ env }, title) => {
  await expect(listButton(await card(env, title))).toHaveText('＋ List');
});

Given(/^I tap "＋ List \(1\)" on "([^"]+)" and uncheck "([^"]+)"$/, async ({ env }, title, name) => {
  await btn(await card(env, title), '＋ List (1)').click();
  const row = dialog(env).locator('.mrow', { hasText: name }).first();
  await row.click();
  await expect(row).not.toHaveClass(/\bon\b/);
  await btn(dialog(env), 'Done').click();
  await expect(dialog(env)).toHaveCount(0);
});

Given(/^I type "([^"]+)" in the dialog box and tap "Create & add"$/, async ({ env }, name) => {
  await dialog(env).locator('#ovNew').fill(name);
  await btn(dialog(env), 'Create & add').click();
});

Given(/^I add "([^"]+)" to both$/, async ({ env }, title) => {
  for (const name of ['A', 'B']) await addToList(env, title, name);
});

Given(/^both lists hold "([^"]+)"$/, async ({ env }, title) => {
  await expectSaved(env, d => d.lists.length === 2 && d.lists.every(l => l.books.includes(bid(title))), `both lists hold ${title}`);
});

Given(/^I selected the "([^"]+)" award filter$/, async ({ env }, name) => { await award(env, name); });

Given(/^I use "Add all results to a list" and tap "([^"]+)"$/, async ({ env }, name) => {
  await env.page.click('[data-act="addall"]');
  await dialog(env).locator('[data-act]', { hasText: name }).first().click();
});

Given(/^the list holds (\d+) books$/, async ({ env }, n) => {
  await expectSaved(env, d => d.lists[0].books.length === n, `the list holds ${n} books`);
});

// ---------------------------------------------------------------- viewing
Given(/^I open the "([^"]+)" list$/, async ({ env }, name) => { await openList(env, name); });

Given(/^I open the list$/, async ({ env }) => { await ensureListOpen(env); });

Given(/^the side list shows "(.+?) (\d+\/\d+)"$/, async ({ env }, name, count) => {
  await expect(side(env, name).locator('small')).toHaveText(count);
});

Given(/^the side list shows "([^" ]+)"$/, async ({ env }, name) => {
  await expect(env.page.locator('#app .litem span').first()).toHaveText(name);
});

Given(/^the header reads "([^"]+)" with a progress bar one third full$/, async ({ env }, text) => {
  const lmain = env.page.locator('#app .lmain');
  await expect(lmain).toContainText(text);
  const width = await lmain.locator('.bar i').evaluate(i => parseFloat(i.style.width));
  expect(width).toBeCloseTo(100 / 3, 1);
});

Given(/^the items are numbered 1, 2, 3 in the order (.+)$/, async ({ env }, titles) => {
  await expect(env.page.locator('#app .item .n')).toHaveText(['1', '2', '3']);
  await expect(itemTitles(env)).toHaveText(quoted(titles));
});

Given(/^"([^"]+)" is struck through and shows "✓ Read"$/, async ({ env }, title) => {
  await expect(btn(li(env, title), '✓ Read')).toBeVisible();
  await expect(li(env, title).locator('.t')).toHaveCSS('text-decoration-line', 'line-through');
});

Given(/^"([^"]+)" shows "Mark read", "▶ Start", "↑", "↓" and "✕" buttons$/, async ({ env }, title) => {
  const it = li(env, title);
  for (const label of ['Mark read', '▶ Start']) await expect(btn(it, label)).toBeVisible();
  for (const label of ['Move up', 'Move down', 'Remove from list']) await expect(it.getByLabel(label)).toBeVisible();
});

Given(/^I marked "([^"]+)" as read$/, async ({ env }, title) => { await tapOn(env, 'Mark read', title); });

Given(/^I open the list and tap "([^"]+)" on "([^"]+)"$/, async ({ env }, label, title) => {
  await ensureListOpen(env);
  await btn(li(env, title), label).click();
});

Given(/^"([^"]+)" shows "✓ Finish" and "Stop"$/, async ({ env }, title) => {
  await expect(btn(li(env, title), '✓ Finish')).toBeVisible();
  await expect(btn(li(env, title), 'Stop')).toBeVisible();
});

Given(/^the rating dialog opens$/, async ({ env }) => { await expect(dialog(env).locator('#noteTxt')).toBeVisible(); });

Given(/^I tap the title "([^"]+)" in the list$/, async ({ env }, title) => {
  await ensureListOpen(env);
  await li(env, title).locator('a.bl').click();
});

Given(/^the book page for "([^"]+)" is shown$/, async ({ env }, title) => {
  await expect(env.page.locator('.bpage')).toBeVisible();
  await expect(env.page.locator('.bpage h2').first()).toContainText(title);
});

Given(/^I tap "([^"]+)" in the side list$/, async ({ env }, name) => { await openList(env, name); });

Given(/^the list "([^"]+)" is open and shows "([^"]+)"$/, async ({ env }, name, title) => {
  await expect(env.page.locator('#listName')).toHaveValue(name);
  await expect(itemTitles(env)).toHaveText([title]);
});

// ---------------------------------------------------------------- ordering
Given(/^I tap "(↑|↓)" on "([^"]+)"$/, async ({ env }, arrow, title) => {
  await ensureListOpen(env);
  await li(env, title).getByLabel(arrow === '↑' ? 'Move up' : 'Move down').click();
});

Given(/^the order (?:is|is still|shown is) ("[^"]+".*?)(?: again)?$/, async ({ env }, titles) => {
  await expect(itemTitles(env)).toHaveText(quoted(titles));
});

Given(/^I moved "([^"]+)" above "([^"]+)" in "([^"]+)"$/, async ({ env }, a, b, name) => {
  await addList(env, name, [b, a]);
  await openList(env, name);
  await li(env, b).getByLabel('Move down').click();
  await expect(itemTitles(env)).toHaveText([a, b]);
});

Given(/^I reload the page and open "([^"]+)"$/, async ({ env }, name) => {
  await reload(env);
  await openList(env, name);
});

Given(/^I choose "([^"]+)" in the list's sort menu$/, async ({ env }, label) => {
  await ensureListOpen(env);
  await env.page.selectOption('#lsort', { label });
});

Given(/^I choose "My order"$/, async ({ env }) => { await env.page.selectOption('#lsort', { label: 'My order' }); });

Given(/^the "↑" and "↓" buttons are hidden$/, async ({ env }) => {
  await expect(itemTitles(env).first()).toBeVisible();
  await expect(env.page.locator('#app [data-act="up"], #app [data-act="down"]')).toHaveCount(0);
});

Given(/^the "↑" and "↓" buttons are back$/, async ({ env }) => {
  const n = await itemTitles(env).count();
  await expect(env.page.locator('#app [data-act="up"]')).toHaveCount(n);
  await expect(env.page.locator('#app [data-act="down"]')).toHaveCount(n);
});

Given(/^"([^"]+)" is last$/, async ({ env }, title) => { await expect(itemTitles(env).last()).toHaveText(title); });

// ---------------------------------------------------------------- managing
Given(/^I tap "✕" on "([^"]+)"$/, async ({ env }, title) => {
  await ensureListOpen(env);
  await li(env, title).getByLabel('Remove from list').click();
});

Given(/^the list holds only "([^"]+)"$/, async ({ env }, title) => {
  await expectSaved(env, d => JSON.stringify(d.lists[0].books) === JSON.stringify([bid(title)]), `the list holds only ${title}`);
});

Given(/^"([^"]+)" is still in the library$/, async ({ env }, title) => {
  await goTab(env, 'library');
  await expect(await card(env, title)).toBeVisible();
});

Given(/^I change its name to "([^"]+)" and leave the field$/, async ({ env }, name) => {
  await ensureListOpen(env);
  await env.page.fill('#listName', name);
  await env.page.locator('#listName').blur();
});

Given(/^I clear its name and leave the field$/, async ({ env }) => {
  await ensureListOpen(env);
  await env.page.fill('#listName', '');
  await env.page.locator('#listName').blur();
});

Given(/^the name goes back to "([^"]+)"$/, async ({ env }, name) => { await expect(env.page.locator('#listName')).toHaveValue(name); });

Given(/^the saved data has the list name "([^"]+)"$/, async ({ env }, name) => {
  await expectSaved(env, d => d.lists?.some(l => l.name === name), `a list named ${name}`);
});

Given(/^the button reads "([^"]+)"(?: again)?$/, async ({ env }, text) => {
  await expect(env.page.locator('[data-act="dellist"]')).toHaveText(text);
});

Given(/^the list still exists$/, async ({ env }) => { expect(await lists(env)).toHaveLength(1); });

Given(/^I tap it again$/, async ({ env }) => { await env.page.click('[data-act="dellist"]'); });

Given(/^the list is gone$/, async ({ env }) => {
  await expectSaved(env, d => d.lists?.length === 0, 'no lists left');
});

/** Takes over the page's clock first, so that "N seconds pass" moves time on without waiting for it. */
Given(/^I opened the "([^"]+)" list and tapped "Delete list" once$/, async ({ env }, name) => {
  await openList(env, name);
  await env.page.clock.install();
  await env.page.click('[data-act="dellist"]');
  await expect(env.page.locator('[data-act="dellist"]')).toHaveText('Click again to confirm');
});

Given(/^(\d+) seconds pass$/, async ({ env }, s) => { await env.page.clock.runFor(s * 1000); });

Given(/^the clipboard cannot be written$/, async ({ env }) => {
  await env.page.evaluate(() => Object.defineProperty(navigator.clipboard, 'writeText',
    { value: () => Promise.reject(new Error('blocked')), configurable: true }));
});

Given(/^the clipboard holds these lines:$/, async ({ env }, docString) => {
  const got = await env.page.evaluate(() => navigator.clipboard.readText());
  expect(got.trim()).toBe(docString.trim());
});

Given(/^a dialog "Copy list" shows the same text in a selectable box$/, async ({ env }) => {
  await expect(dialog(env).locator('h3')).toHaveText('Copy list');
  await expect(dialog(env).locator('textarea')).toHaveValue('Classics\n1. Dune — Frank Herbert [read]\n2. Hyperion — Dan Simmons');
});

Given(/^the list still holds "([^"]+)"$/, async ({ env }, title) => {
  await ensureListOpen(env);
  await expect(itemTitles(env)).toHaveText([title]);
});

Given(/^a list with a long name and several books with long titles$/, async ({ env }) => {
  const longest = [...books()].sort((a, b) => b.title.length - a.title.length).slice(0, 5).map(b => b.id);
  const name = 'A list with a very long name that keeps on going and going beyond any screen width';
  await addList(env, name, longest);
  await openList(env, name);
});

Given(/^each item's buttons wrap below its text$/, async ({ env }) => {
  await expect(env.page.locator('#app .item')).toHaveCount(5);
  const bad = await env.page.evaluate(() => [...document.querySelectorAll('#app .item')].filter(it => {
    const t = it.querySelector('.t').getBoundingClientRect(), b = it.querySelector('.ib').getBoundingClientRect();
    return !(b.top >= t.bottom - 1 || b.right <= t.left + 1) || b.right > document.documentElement.clientWidth;
  }).length);
  expect(bad).toBe(0);
});

Given(/^the saved data has a list that holds an unknown book id$/, async ({ env }) => {
  await env.page.evaluate(dune => localStorage.setItem('nova-archive-v1', JSON.stringify({
    v: 2, read: [], reading: {}, meta: {}, custom: [], updatedAt: 1,
    lists: [{ id: 'x1', name: 'Classics', books: ['gone--nobody', dune] }],
  })), bid('Dune'));
  env.consoleErrors.length = 0;
  await reload(env);
});

Given(/^the unknown entry is not shown and the page does not fail$/, async ({ env }) => {
  await expect(itemTitles(env)).toHaveText(['Dune']);
  expect(env.consoleErrors).toEqual([]);
});
