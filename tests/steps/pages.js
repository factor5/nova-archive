// Steps for 05-book-page.feature and 07-open-library.feature (beyond the shared ones in common.js).
import { expect } from '@playwright/test';
import { Given } from '../fixtures.js';
import { T, bid, books, card, goBook, goTab, li, openHash, quoted, reload, saved, seed, waitReady } from './common.js';
import { addList } from './lists.js';

const AJ = 'Ancillary Justice';
const bpage = env => env.page.locator('.bpage');
const rows = env => env.page.locator('table.aw tbody tr');
const info = env => env.page.locator('#bookInfo');
const searches = env => env.ol.calls.filter(u => u.includes('/search.json'));
const exact = s => new RegExp('^' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');

/** Open the app first if the scenario has not (the 07 background only makes a fresh profile). */
async function ensureApp(env) {
  if (['about:blank', ''].includes(env.page.url())) await openHash(env, '#library');
}

/** Go to a book page the way a link does (a hash change, no new page load). */
async function visit(env, title = AJ) {
  await env.page.evaluate(id => { location.hash = '#book/' + id; }, bid(title));
  await bpage(env).waitFor({ timeout: T });
}

/** Wait until the enrichment for the open page has been fetched and the panel is filled. */
async function enriched(env) { await expect(info(env).locator('.oinfo')).toBeVisible({ timeout: T }); }

/** Wait until Open Library's answer for a book (hit or miss) is in the cache. */
async function cachedAnswer(env, title = AJ) {
  await expect.poll(() => env.page.evaluate(id => id in JSON.parse(localStorage.getItem('nova-ol-v1') || '{}'), bid(title)),
    { message: `Open Library answer for "${title}" cached`, timeout: T }).toBe(true);
}

async function back(env) {
  await env.page.getByText('← Back').click();
  await env.page.locator('#q').waitFor({ timeout: T });
}

// ================================================================ 05 book page
// ---------------------------------------------------------------- opening
Given(/^I tap the title "([^"]+)" on its card$/, async ({ env }, title) => {
  await (await card(env, title)).locator('h3 a:not(.gico)').click();
  await bpage(env).waitFor({ timeout: T });
});

Given(/^I tap the title in the book preview dialog$/, async ({ env }) => {
  await seed(env, { reading: { [AJ]: Date.now() } });
  await env.page.locator('#nowReading .ncard').click();
  await env.page.locator('#ovRoot .modal').locator('a.bl, h3 a:not(.gico)').first().click();
  await bpage(env).waitFor({ timeout: T });
});

Given(/^I tap the title in a reading list$/, async ({ env }) => {
  await addList(env, 'L', [AJ]);
  await goTab(env, 'lists');
  await env.page.locator('#app .litem').first().click();
  await li(env, AJ).locator('a.bl').click();
  await bpage(env).waitFor({ timeout: T });
});

Given(/^I open the address "([^"]+)" directly$|^I open the address "([^"]+)"$/, async ({ env }, a, b) => { await openHash(env, a ?? b); });

Given(/^the address ends with "([^"]+)"$/, async ({ env }, hash) => {
  await expect(env.page).toHaveURL(new RegExp(hash.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
});

Given(/^the page heading reads "([^"]+)"$/, async ({ env }, title) => { await expect(env.page.locator('.bhead h2')).toHaveText(title); });

Given(/^I opened the book page for "([^"]+)" from the Library$/, async ({ env }, title) => {
  env.prevQuery = title.split(' ')[0].toLowerCase();
  await env.page.fill('#q', env.prevQuery);
  await env.page.locator('#results .card h3 a:not(.gico)', { hasText: exact(title) }).first().click();
  await bpage(env).waitFor({ timeout: T });
});

Given(/^the Library tab is shown with my previous filters$/, async ({ env }) => {
  await expect(env.page.locator('#q')).toHaveValue(env.prevQuery);
  await expect(env.page.locator('#results .card').first()).toBeVisible();
});

Given(/^I am on the book page for "([^"]+)"$/, async ({ env }, title) => { await goBook(env, title); });

Given(/^I opened the book page for "([^"]+)" and then the "About" tab$/, async ({ env }, title) => {
  await goBook(env, title);
  await goTab(env, 'about');
});

Given(/^I press the browser Back button$/, async ({ env }) => {
  await env.page.goBack();
  await bpage(env).waitFor({ timeout: T });
});

// ---------------------------------------------------------------- awards and related books
Given(/^the awards table has (\d+) rows$/, async ({ env }, n) => { await expect(rows(env)).toHaveCount(n); });

Given(/^the rows are ordered newest year first$/, async ({ env }) => {
  const years = (await rows(env).allInnerTexts()).map(r => Number(r.match(/(19|20)\d\d/)[0]));
  expect(years).toEqual([...years].sort((a, b) => b - a));
});

Given(/^a winning row shows "★ Winner" on one line$/, async ({ env }) => {
  const cell = rows(env).filter({ hasText: '★ Winner' }).first().locator('td', { hasText: 'Winner' }).first();
  const oneLine = await cell.evaluate(e => getComputedStyle(e).whiteSpace === 'nowrap'
    || e.getBoundingClientRect().height < 2 * parseFloat(getComputedStyle(e).lineHeight || '20'));
  expect(oneLine, '"★ Winner" wraps').toBe(true);
});

Given(/^the Hugo 2014 row is a winner$/, async ({ env }) => {
  await expect(rows(env).filter({ hasText: '2014' }).filter({ hasText: 'Hugo' }).first()).toContainText('Winner');
});

Given(/^"More by ([^"]+)" lists (.+)$/, async ({ env }, author, titles) => {
  await expect(bpage(env).locator('h3', { hasText: 'More by ' + author })).toBeVisible();
  await expect(bpage(env).locator('.blist a.bl')).toHaveText(quoted(titles));
});

Given(/^"([^"]+)" is marked "✓" once I have read it$/, async ({ env }, title) => {
  await seed(env, { read: [title] });
  await expect(env.page.locator('.blist li', { hasText: title }).locator('.mk.ok')).toHaveText('✓');
});

Given(/^(\d+) groups are shown, for (.+)$/, async ({ env }, n, heads) => {
  const want = heads.split(/, | and /);
  expect(want).toHaveLength(n);
  await expect.poll(async () => (await bpage(env).locator('.sy h4').allTextContents()).sort()).toEqual([...want].sort());
});

Given(/^the ([A-Za-z ]+ \d{4}) group lists (.+)$/, async ({ env }, head, titles) => {
  const group = bpage(env).locator('.sy', { has: env.page.locator('h4', { hasText: exact(head) }) }).first();
  await expect(group.locator('a.bl')).toHaveText(quoted(titles));
});

Given(/^"([^"]+)" itself is not listed in its own groups$/, async ({ env }, title) => {
  await expect(bpage(env).locator('.sygrid a.bl').first()).toBeVisible();
  expect(await bpage(env).locator('.sygrid a.bl').allInnerTexts()).not.toContain(title);
});

Given(/^I open a book page whose award-year has more than 12 other books$/, async ({ env }) => {
  const groups = new Map();
  for (const b of books()) for (const e of b.entries) {
    const k = e.award + ' ' + e.year;
    groups.set(k, [...(groups.get(k) || []), b.id]);
  }
  const ids = [...groups.values()].find(v => v.length > 13);
  await openHash(env, '#book/' + ids[0]);
});

Given(/^that group shows 12 books$/, async ({ env }) => {
  await expect(bpage(env).locator('.sy').first()).toBeVisible();
  const sizes = await bpage(env).locator('.sy').evaluateAll(gs => gs.map(g => g.querySelectorAll('li').length));
  expect(Math.max(...sizes), `group sizes ${sizes}`).toBe(12);
});

// ---------------------------------------------------------------- shelf controls
Given(/^the page shows "✓ Read", five stars and a "Finished on" date$/, async ({ env }) => {
  await expect(bpage(env).getByRole('button', { name: '✓ Read', exact: true }).first()).toBeVisible();
  await expect(bpage(env).locator('.st')).toHaveCount(5);
  await expect(env.page.locator('#pageFin')).toBeVisible();
});

Given(/^I tap star (\d)$/, async ({ env }, n) => { await bpage(env).locator('.st').nth(Number(n) - 1).click(); });

Given(/^(\d) stars are filled$/, async ({ env }, n) => { await expect(bpage(env).locator('.st.on')).toHaveCount(Number(n)); });

Given(/^I tap "▶ Start" on a different unread book's page$/, async ({ env }) => {
  env.otherBook = 'Hyperion';
  await goBook(env, env.otherBook);
  await bpage(env).getByRole('button', { name: '▶ Start', exact: true }).click();
});

Given(/^the "Now reading" row shows that book$/, async ({ env }) => {
  await expect(env.page.locator('#nowReading .nt')).toHaveText(env.otherBook);
});

// ---------------------------------------------------------------- lists and author
Given(/^"([^"]+)" is on the lists "([^"]+)" and "([^"]+)"$/, async ({ env }, title, a, b) => {
  await addList(env, a, [title]);
  await addList(env, b, [title]);
});

Given(/^chips "([^"]+)" and "([^"]+)" are shown$/, async ({ env }, a, b) => {
  await expect(bpage(env).locator('.bl2 .chip:not(#bookInfo *)')).toHaveText([a, b]);
});

Given(/^I tap the chip "([^"]+)"$/, async ({ env }, name) => {
  await bpage(env).locator('.bl2 .chip:not(#bookInfo *)', { hasText: name }).first().click();
});

Given(/^the "My Lists" tab opens on the list "([^"]+)"$/, async ({ env }, name) => {
  await expect(env.page.locator('#listName')).toHaveValue(name);
});

Given(/^I tap the author "([^"]+)"$/, async ({ env }, author) => { await bpage(env).locator('.author', { hasText: author }).click(); });

Given(/^the Library shows (\d+) books by the author "([^"]+)"$/, async ({ env }, n, author) => {
  await expect(env.page.locator('#authorRow .chip')).toContainText(author);
  await expect(env.page.locator('#results .card')).toHaveCount(n);
});

Given(/^a way back to the Library is offered$/, async ({ env }) => {
  await expect(env.page.getByRole('link', { name: 'Back to Library' })).toBeVisible();
});

// ---------------------------------------------------------------- layout and scrolling
Given(/^nothing overflows horizontally$/, async ({ env }) => {
  expect(await env.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});

Given(/^every panel has inner padding$/, async ({ env }) => {
  const thin = await bpage(env).locator('.panel').evaluateAll(ps => ps.filter(p => parseFloat(getComputedStyle(p).paddingLeft) < 8).length);
  expect(thin, 'panels with less than 8 px padding').toBe(0);
});

Given(/^I scrolled far down the Library$/, async ({ env }) => {
  await env.page.evaluate(() => window.scrollTo(0, 2500));
  await expect.poll(() => env.page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
});

Given(/^I open a book page$/, async ({ env }) => {
  await env.page.locator('#results .card h3 a:not(.gico)').nth(8).click();
  await bpage(env).waitFor({ timeout: T });
});

// ================================================================ 07 Open Library
Given(/^Open Library is mocked$/, async () => {}); // always, by tests/fixtures.js

Given(/^Open Library knows "[^"]+"(?: by "[^"]+")?$/, async ({ env }) => { env.ol.mode = 'ok'; });
Given(/^Open Library returns no results$/, async ({ env }) => { env.ol.mode = 'empty'; });
Given(/^Open Library never responds$/, async ({ env }) => { env.ol.mode = 'hang'; });
// Held until the next step lets them through: the panel must not wait for them, however long they take.
Given(/^Open Library responds after 3 seconds$/, async ({ env }) => { env.ol.mode = 'slow'; });

Given(/^a cover image, a description and subject chips appear$/, async ({ env }) => {
  await expect(info(env).locator('img')).toBeVisible({ timeout: T });
  await expect(info(env).locator('.otext')).not.toBeEmpty();
  await expect(info(env).locator('.chip').first()).toBeVisible();
});

Given(/^a "Open Library" attribution link is shown$/, async ({ env }) => {
  await expect(info(env).locator('a', { hasText: 'Open Library' }).first()).toBeVisible();
});

Given(/^the awards table is shown immediately$/, async ({ env }) => {
  await expect(env.page.locator('table.aw')).toBeVisible();
  await expect.poll(() => env.ol.pending.length, { message: 'the Open Library request is held' }).toBeGreaterThan(0);
  await expect(info(env).locator('.oinfo')).toHaveCount(0); // at most the "Looking up" line
});

Given(/^the enrichment panel is added when the response arrives$/, async ({ env }) => {
  await env.releaseOpenLibrary();
  await expect(info(env)).toBeVisible({ timeout: T });
  await expect(info(env).locator('.oinfo')).toBeVisible();
});

Given(/^no enrichment panel is shown and no error is displayed$/, async ({ env }) => {
  await cachedAnswer(env); // the miss has been handled
  await expect(info(env)).toBeHidden();
  await expect(bpage(env)).not.toContainText('rror');
  expect(env.consoleErrors).toEqual([]);
});

Given(/^the page renders normally with no error message$/, async ({ env }) => {
  await expect.poll(() => searches(env).length, { message: 'Open Library was asked' }).toBeGreaterThan(0);
  await expect(env.page.locator('table.aw')).toBeVisible();
  await expect(info(env)).toBeHidden();
  await expect(bpage(env)).not.toContainText('rror');
  expect(env.consoleErrors).toEqual([]);
});

// The app gives up on a request after 8 s: the page clock runs those seconds instead of the test waiting them out.
Given(/^I open the book page and wait 9 seconds$/, async ({ env }) => {
  env.olFailed = 0;
  env.page.on('requestfailed', r => { if (r.url().startsWith('https://openlibrary.org/')) env.olFailed++; });
  await env.page.clock.install();
  await goBook(env, AJ);
  await expect.poll(() => searches(env).length, { message: 'Open Library was asked' }).toBeGreaterThan(0);
  await env.page.clock.runFor(9000);
  await expect.poll(() => env.olFailed, { message: 'the hanging request was given up' }).toBeGreaterThan(0);
});

Given(/^the page is still usable$/, async ({ env }) => {
  await expect(env.page.locator('table.aw')).toBeVisible();
  await expect(bpage(env).getByRole('button', { name: 'Mark read', exact: true }).first()).toBeEnabled();
});

Given(/^I open its book page, go back and open it again$/, async ({ env }) => {
  await ensureApp(env);
  await visit(env); await enriched(env);
  await back(env);
  await visit(env); await enriched(env);
});

Given(/^I open the book page twice$/, async ({ env }) => {
  await ensureApp(env);
  await visit(env); await cachedAnswer(env);
  await back(env);
  await visit(env);
});

Given(/^Open Library was asked only once$/, async ({ env }) => { expect(searches(env)).toHaveLength(1); });

Given(/^the cache entry is kept under "([^"]+)"$/, async ({ env }, key) => {
  const cache = JSON.parse(await env.page.evaluate(k => localStorage.getItem(k), key));
  expect(Object.keys(cache)).toContain(bid(AJ));
});

Given(/^the cache entry expires after 1 day, hits after 30 days$/, async ({ env }) => {
  const r = await env.page.evaluate(async () => {
    const { cached } = await import('/js/enrich.js');
    const day = 864e5, now = Date.now();
    const at = (age, hit) => {
      localStorage.setItem('nova-ol-v1', JSON.stringify({ x: { t: now - age, d: hit ? { key: '/works/1' } : null } }));
      const c = cached('x');
      return c === undefined ? 'expired' : c === null ? 'miss' : 'hit';
    };
    return [at(day - 6e4, false), at(day + 6e4, false), at(30 * day - 6e4, true), at(30 * day + 6e4, true)];
  });
  expect(r).toEqual(['miss', 'expired', 'hit', 'expired']);
});

Given(/^the description contains markdown links, a "\[1\]: http:\/\/x" footnote line and "----------" rules$/, async ({ env }) => {
  env.ol.desc = 'A [great book](http://a.b) about ships.\n\n[1]: http://x\n----------\nJunk after the rule.';
});

Given(/^the description is "(.+)"$/, async ({ env }, desc) => {
  env.ol.desc = desc;
  env.dialogs = [];
  env.page.on('dialog', d => { env.dialogs.push(d.message()); d.dismiss().catch(() => {}); });
});

Given(/^I open the book page$/, async ({ env }) => { await goBook(env, AJ); await enriched(env); });

Given(/^the description shows plain text with no footnote or rule lines$/, async ({ env }) => {
  await expect(info(env).locator('.otext p')).toHaveText('A great book about ships.');
});

Given(/^the text is shown literally and no script runs$/, async ({ env }) => {
  await expect(info(env).locator('.otext p')).toContainText('<img src=x onerror=alert(1)');
  await expect(info(env).locator('.otext img')).toHaveCount(0);
  expect(env.dialogs).toEqual([]);
});

Given(/^I open the "About" tab and switch off Open Library lookups$/, async ({ env }) => {
  await openHash(env, '#about');
  await env.page.locator('#olToggle').uncheck();
});

Given(/^no request to openlibrary\.org is made$/, async ({ env }) => {
  await expect(info(env)).toHaveCount(1); // the page that would have asked is rendered
  expect(env.ol.calls).toEqual([]);
});

Given(/^no enrichment panel is shown$/, async ({ env }) => { await expect(info(env)).toBeHidden(); });

Given(/^the flag "nova-ol-off" is saved$/, async ({ env }) => {
  expect(await env.page.evaluate(() => localStorage.getItem('nova-ol-off'))).toBeTruthy();
});

Given(/^lookups are switched off$/, async ({ env }) => {
  await ensureApp(env);
  await env.page.evaluate(() => localStorage.setItem('nova-ol-off', '1'));
  await reload(env);
});

Given(/^I switch them on and open a book page$/, async ({ env }) => {
  await openHash(env, '#about');
  await env.page.locator('#olToggle').check();
  await expect.poll(() => env.page.evaluate(() => localStorage.getItem('nova-ol-off'))).toBeNull();
  env.ol.calls.length = 0;
  await visit(env);
});

Given(/^Open Library is asked again$/, async ({ env }) => {
  await expect.poll(() => searches(env).length, { message: 'Open Library was asked' }).toBeGreaterThan(0);
});

Given(/^Open Library is asked for the title "([^"]+)" and the author "([^"]+)"$/, async ({ env }, title, author) => {
  await expect.poll(() => searches(env).find(u => u.includes('title=')) ?? '', { message: 'a title search' })
    .toContain('title=' + encodeURIComponent(title));
  expect(searches(env).find(u => u.includes('title='))).toContain('author=' + encodeURIComponent(author));
});

Given(/^I open any book page$/, async ({ env }) => {
  await ensureApp(env);
  await seed(env, { read: ['Dune'], meta: { Dune: { r: 5, n: 'SECRETNOTE' } } });
  await addList(env, 'SECRETLIST', ['Dune']);
  env.ol.calls.length = 0;
  await goBook(env, 'Dune');
  await cachedAnswer(env, 'Dune'); // Open Library has answered
});

Given(/^the request contains no user id, notes, ratings or list names$/, async ({ env }) => {
  expect(env.ol.calls.length).toBeGreaterThan(0);
  for (const u of env.ol.calls) {
    const query = u.toLowerCase().split('?')[1] ?? '';
    for (const secret of ['secretnote', 'secretlist', 'rating', 'uid', 'u1']) expect(query, u).not.toContain(secret);
    const params = [...u.matchAll(/[?&]([a-z]+)=/g)].map(m => m[1]);
    for (const p of params) expect(['title', 'author', 'limit', 'fields'], u).toContain(p);
  }
});
