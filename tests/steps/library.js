// Steps for 01-library-browsing.feature (beyond the shared ones in common.js).
import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { Given, PHONE } from '../fixtures.js';
import { award, books, btn, card, choose, dialog, expandAll, expectSaved, filterIs, goTab, makeList, quoted, reload } from './common.js';

const cards = env => env.page.locator('#results .card');
const headings = async env => (await env.page.locator('#results .group h2').allTextContents()).map(h => h.trim());
const groupCounts = env => env.page.locator('#results .group span').allTextContents();
const exact = s => new RegExp('^' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');
const group = (env, heading) => env.page.locator('#results .group', { has: env.page.locator('h2', { hasText: exact(heading) }) }).first();

// ---------------------------------------------------------------- first load
Given(/^the "([^"]+)" filter is "([^"]+)"$|^the "([^"]+)" filter is still "([^"]+)"$/, async ({ env }, a, b, c, d) => {
  await filterIs(env, a ?? c, b ?? d);
});

Given(/^no award filter is selected$/, async ({ env }) => { await expect(env.page.locator('#awardPills .pill.on')).toHaveCount(0); });

Given(/^no "Now reading" row is shown$/, async ({ env }) => { await expect(env.page.locator('#nowReading')).toBeHidden(); });

Given(/^the first card is "([^"]+)"$/, async ({ env }, title) => {
  await expect(env.page.locator('#results .card h3 a:not(.gico)').nth(0)).toHaveText(title);
});

Given(/^the second card is "([^"]+)"$/, async ({ env }, title) => {
  await expect(env.page.locator('#results .card h3 a:not(.gico)').nth(1)).toHaveText(title);
});

Given(/^(\d+) cards are shown$/, async ({ env }, n) => { await expect(cards(env)).toHaveCount(Number(n)); });

Given(/^a "([^"]+)" button is shown$/, async ({ env }, label) => {
  await expect(env.page.getByRole('button', { name: label, exact: true })).toBeVisible();
});

Given(/^the "Show more" button reads "([^"]+)"$/, async ({ env }, text) => {
  await expect(env.page.locator('[data-act="more"]')).toHaveText(text);
});

Given(/^the card for "([^"]+)" shows the author "([^"]+)"$/, async ({ env }, title, author) => {
  await expect((await card(env, title)).locator('.author')).toHaveText(author);
});

Given(/^it shows the badges (.+)$/, async ({ env }, list) => {
  const got = (await env.lastCard.locator('.badges .b.w').allInnerTexts()).map(x => x.trim());
  for (const want of quoted(list)) expect(got, 'winner badges').toContain(want);
});

Given(/^it shows the non-winning badges (.+) in a dimmer style$/, async ({ env }, list) => {
  const got = (await env.lastCard.locator('.badges .b.dim').allInnerTexts()).map(x => x.trim());
  for (const want of quoted(list)) expect(got, 'dim badges').toContain(want);
});

Given(/^it has "Wikipedia" and "Goodreads" links for the book and "Wikipedia" and "ISFDB" links for the author$/, async ({ env }) => {
  const rows = env.lastCard.locator('.links .lr');
  await expect(rows.nth(0).locator('a')).toHaveText(['Wikipedia ↗', 'Goodreads ↗']);
  await expect(rows.nth(1).locator('a')).toHaveText(['Wikipedia ↗', 'ISFDB ↗']);
});

Given(/^all of those links open in a new tab$/, async ({ env }) => {
  for (const a of await env.lastCard.locator('.links a').all()) {
    await expect(a).toHaveAttribute('target', '_blank');
    await expect(a).toHaveAttribute('rel', /noopener/);
  }
});

Given(/^I look at the "([^"]+)" link of the card for "([^"]+)"$/, async ({ env }, link, title) => {
  const [row, name] = [link.slice(0, link.indexOf(' ')), link.slice(link.indexOf(' ') + 1)];
  env.href = await (await card(env, title)).locator('.lr', { hasText: row }).locator('a', { hasText: name }).first().getAttribute('href');
});

Given(/^its address contains "([^"]+)" and the text "([^"]+)"$/, async ({ env }, site, needle) => {
  expect(env.href).toContain(site);
  expect(decodeURIComponent(env.href.replace(/\+/g, ' '))).toContain(needle);
});

// ---------------------------------------------------------------- search
Given(/^I type "([^"]*)" in the search box$|^I typed "([^"]*)" in the search box$|^I search for "([^"]*)"$/, async ({ env }, a, b, c) => {
  await env.page.fill('#q', a ?? b ?? c);
});

Given(/^every card has the author "([^"]+)"$/, async ({ env }, author) => {
  expect([...new Set(await env.page.locator('#results .card .author').allTextContents())]).toEqual([author]);
});

Given(/^the card for "([^"]+)" is shown$/, async ({ env }, title) => {
  await expect(env.page.locator('#results .card h3 a:not(.gico)', { hasText: title }).first()).toBeVisible();
});

// ---------------------------------------------------------------- filters
Given(/^every badge on the visible cards that matches the filter is a winner badge$/, async ({ env }) => {
  await expect(cards(env).first()).toBeVisible();
  await expect(env.page.locator('#results .card:not(.win)')).toHaveCount(0);
});

Given(/^the result count matches the number of released games$/, async ({ env }) => {
  const src = readFileSync(new URL('../../games/catalog.js', import.meta.url), 'utf8');
  const n = JSON.parse(src.slice(src.indexOf('['), src.lastIndexOf(']') + 1)).filter(g => g.status === 'released').length;
  expect(n).toBeGreaterThan(0);
  await expect(env.page.locator('#count')).toContainText(`${n} book${n === 1 ? '' : 's'} match`);
});

Given(/^every visible card shows a game icon$/, async ({ env }) => {
  await expect(cards(env).first()).toBeVisible();
  for (const c of await cards(env).all()) await expect(c.locator('.gico')).toHaveCount(1);
});

Given(/^I select the "([^"]+)" award filter$|^I select the "([^"]+)" award filter again$|^I have selected the "([^"]+)" award filter$/,
  async ({ env }, a, b, c) => { await award(env, a ?? b ?? c); });

Given(/^both pills are shown as selected$/, async ({ env }) => {
  await expect(env.page.locator('#awardPills .pill[aria-pressed="true"]')).toHaveCount(2);
});

Given(/^only books with a Hugo win between 2010 and 2019 are shown$/, async ({ env }) => {
  await expandAll(env);
  await expect(cards(env).first()).toBeVisible();
  const badges = await cards(env).evaluateAll(els => els.map(c => [...c.querySelectorAll('.b.w')].map(b => b.textContent.trim())));
  for (const b of badges) expect(b.some(x => /^★ Hugo 201\d$/.test(x)), String(b)).toBe(true);
});

Given(/^I tap the author "([^"]+)" on a card$/, async ({ env }, author) => {
  await env.page.fill('#q', author.split(' ').pop());
  await env.page.locator('#results .card .author', { hasText: author }).first().click();
  await env.page.fill('#q', '');
});

Given(/^an "(Author: [^"]+)" chip with a "Clear author" button is shown$/, async ({ env }, text) => {
  await expect(env.page.locator('#authorRow .chip')).toContainText(text);
  await expect(env.page.locator('[data-act="clearauthor"]')).toBeVisible();
});

Given(/^I have typed "dune", selected "Hugo", chosen "Winners only", "1960s", "Title A–Z" and grouped by "Year"$/, async ({ env }) => {
  await env.page.fill('#q', 'dune');
  await award(env, 'Hugo');
  for (const [value, filter] of [['Winners only', 'Show'], ['1960s', 'Decade'], ['Title A–Z', 'Sort'], ['Year', 'Group by']]) await choose(env, value, filter);
});

Given(/^every filter is back to its default$/, async ({ env }) => {
  for (const [f, v] of [['Show', 'Winners & finalists'], ['Status', 'All books'], ['Source', 'All books'], ['Decade', 'All years'], ['Group by', 'No grouping'], ['Sort', 'Most honoured']]) await filterIs(env, f, v);
  await expect(env.page.locator('#q')).toHaveValue('');
  await expect(env.page.locator('#awardPills .pill.on')).toHaveCount(0);
});

// ---------------------------------------------------------------- grouping
Given(/^the first group heading is "([^"]+)"$/, async ({ env }, h) => {
  await expect(env.page.locator('#results .group h2').first()).toHaveText(h);
});

Given(/^the last group heading is "([^"]+)"$/, async ({ env }, h) => {
  await expandAll(env);
  expect((await headings(env)).at(-1)).toBe(h);
});

Given(/^headings are in descending order$/, async ({ env }) => {
  await expandAll(env);
  const years = (await headings(env)).map(Number);
  expect(years).toEqual([...years].sort((a, b) => b - a));
});

Given(/^each heading shows how many books it holds$/, async ({ env }) => {
  const spans = await groupCounts(env);
  expect(spans.length).toBeGreaterThan(0);
  for (const t of spans) expect(t).toMatch(/^\d+ books?$/);
});

Given(/^a book appears once in every year it has a nomination or win$/, async ({ env }) => {
  await expandAll(env);
  const total = (await groupCounts(env)).reduce((n, t) => n + parseInt(t, 10), 0);
  const want = books().reduce((n, b) => n + new Set(b.entries.map(e => e.year)).size, 0);
  expect(total).toBe(want);
});

Given(/^the group headings are, in order, (.+)$/, async ({ env }, list) => {
  await expandAll(env);
  expect(await headings(env)).toEqual(quoted(list));
});

Given(/^in the "([^"]+)" group the first card is "([^"]+)"$/, async ({ env }, heading, title) => {
  env.group = heading;
  await expandAll(env);
  const grid = group(env, heading).locator('xpath=following-sibling::div[contains(@class,"grid")][1]');
  await expect(grid.locator('.card h3 a:not(.gico)').first()).toHaveText(title);
});

Given(/^the group has (\d+) books$/, async ({ env }, n) => {
  await expect(group(env, env.group).locator('span')).toHaveText(`${n} books`);
});

// ---------------------------------------------------------------- sorting
Given(/^the first card has its latest award year equal to (\d+)$/, async ({ env }, year) => {
  const years = await env.page.locator('#results .card:first-child .badges .b').evaluateAll(e => e.map(x => +x.textContent.match(/\d{4}/)[0]));
  expect(Math.max(...years)).toBe(Number(year));
});

Given(/^the first card has the author "([^"]+)"$/, async ({ env }, author) => {
  await expect(env.page.locator('#results .card .author').first()).toHaveText(author);
});

Given(/^the card titles are in ascending locale order$/, async ({ env }) => {
  expect(await env.page.evaluate(() => {
    const t = [...document.querySelectorAll('#results .card h3 a:not(.gico)')].map(a => a.textContent);
    return t.every((x, i) => i === 0 || t[i - 1].localeCompare(x) <= 0);
  })).toBe(true);
});

Given(/^the author "([^"]+)" comes before "([^"]+)"$/, async ({ env }, a, b) => {
  const h = await headings(env);
  expect(h).toContain(a); expect(h).toContain(b);
  expect(h.indexOf(a)).toBeLessThan(h.indexOf(b));
});

// ---------------------------------------------------------------- helpers
Given(/^a dialog "Your next transmission" shows one book card$/, async ({ env }) => {
  await expect(dialog(env)).toContainText('Your next transmission');
  await expect(dialog(env).locator('.card')).toHaveCount(1);
});

Given(/^that book has a Hugo badge$/, async ({ env }) => {
  await expect(dialog(env).locator('.badges .b', { hasText: 'Hugo' }).first()).toBeVisible();
});

Given(/^that book is not marked read$/, async ({ env }) => {
  await expect(dialog(env).getByRole('button', { name: 'Mark read' })).toBeVisible();
});

Given(/^the dialog shows a book card again$/, async ({ env }) => { await expect(dialog(env).locator('.card')).toHaveCount(1); });

Given(/^I close the dialog$/, async ({ env }) => { await btn(dialog(env), 'Close').click(); });

Given(/^the dialog is gone$/, async ({ env }) => { await expect(dialog(env)).toHaveCount(0); });

Given(/^I mark every book that matches the "Locus" filter as read$/, async ({ env }) => {
  const ids = books().filter(b => b.entries.some(e => e.award.startsWith('Locus Award'))).map(b => b.id);
  await env.page.evaluate(read => localStorage.setItem('nova-archive-v1',
    JSON.stringify({ v: 2, read, lists: [], reading: {}, meta: {}, custom: [], updatedAt: 1 })), ids);
  await reload(env);
  await award(env, 'Locus');
});

Given(/^I have a reading list called "([^"]+)"$/, async ({ env }, name) => {
  await makeList(env, name);
  await goTab(env, 'library');
});

Given(/^I tap "([^"]+)" in the list dialog$/, async ({ env }, name) => {
  await dialog(env).locator('[data-act]', { hasText: name }).first().click();
});

Given(/^the list "([^"]+)" holds (\d+) books$/, async ({ env }, name, n) => {
  await expectSaved(env, d => d.lists?.find(l => l.name === name)?.books.length === Number(n), `list ${name} holds ${n} books`);
});

Given(/^the header, tabs and filters are fully visible without sideways scrolling$/, async ({ env }) => {
  for (const sel of ['header, .hud', 'nav.tabs', '#q', '#sort', '#awardPills']) {
    const box = await env.page.locator(sel).first().boundingBox();
    expect(box && box.x >= 0 && box.x + box.width <= PHONE.width + 1, `${sel} ${JSON.stringify(box)}`).toBe(true);
  }
});
