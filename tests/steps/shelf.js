// Steps for 02-reading-status.feature and 03-ratings-and-notes.feature (beyond the shared ones in common.js).
import { expect } from '@playwright/test';
import { Given, PHONE } from '../fixtures.js';
import { bid, books, btn, card, dialog, expectSaved, goBook, quoted, saved, seed, tapOn } from './common.js';

const row = env => env.page.locator('#nowReading');
const nowCard = env => env.page.locator('#nowReading .ncard');
const DAY = 24 * 60 * 60 * 1000;
const meta = (d, id) => d.meta?.[id] ?? {};

/** Today, or the date of a timestamp, as YYYY-MM-DD in the browser's time zone. */
const ymd = (env, ts = null) => env.page.evaluate(t => {
  const d = t === null ? new Date() : new Date(t);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}, ts);

async function saveNoteInDialog(env, text) {
  await env.page.fill('#noteTxt', text);
  await btn(dialog(env), 'Save').click();
  await expect(dialog(env)).toHaveCount(0);
}

async function openNote(env, title) {
  await (await card(env, title)).getByRole('button', { name: /✎/ }).first().click();
  await expect(dialog(env)).toBeVisible();
}

async function setFinished(env, value) {
  await env.page.fill('#pageFin', value);
  await env.page.locator('#pageFin').blur();
}

// ---------------------------------------------------------------- mark read
Given(/^"([^"]+)" shows a "✓ Read" button and a check mark next to its title$/, async ({ env }, title) => {
  const c = await card(env, title);
  await expect(btn(c, '✓ Read')).toBeVisible();
  await expect(c).toHaveClass(/is-read/);
});

Given(/^"([^"]+)" shows a "Mark read" button again$/, async ({ env }, title) => {
  await expect(btn(await card(env, title), 'Mark read')).toBeVisible();
});

Given(/^"([^"]+)" shows a "✓ Read" button$/, async ({ env }, title) => {
  await expect(btn(await card(env, title), '✓ Read')).toBeVisible();
});

Given(/^the saved data lists "([^"]+)" as read$/, async ({ env }, id) => {
  await expectSaved(env, d => d.read?.includes(id), `${id} is read`);
});

Given(/^I mark (\d+) books as read$/, async ({ env }, n) => {
  await seed(env, { read: books().slice(0, Number(n)).map(b => b.id) });
});

Given(/^the progress bar is about (\d+) percent full$/, async ({ env }, p) => {
  const width = () => env.page.evaluate(() => parseFloat(document.getElementById('hudBar').style.width));
  await expect.poll(async () => Math.abs(await width() - Number(p))).toBeLessThanOrEqual(1);
});

// ---------------------------------------------------------------- start / stop
Given(/^"([^"]+)" shows "✓ Finish" and "Stop" buttons and no "Mark read" button$/, async ({ env }, title) => {
  const c = await card(env, title);
  await expect(btn(c, '✓ Finish')).toBeVisible();
  await expect(btn(c, 'Stop')).toBeVisible();
  await expect(btn(c, 'Mark read')).toHaveCount(0);
});

Given(/^a "Now reading" row appears above the tabs with one card "([^"]+)"$/, async ({ env }, title) => {
  await expect(row(env)).toBeVisible();
  await expect(nowCard(env)).toHaveCount(1);
  await expect(env.page.locator('#nowReading .nt')).toHaveText(title);
});

Given(/^that card shows the author "([^"]+)" and "Day 1"$/, async ({ env }, author) => {
  await expect(env.page.locator('#nowReading .na')).toContainText(author);
  await expect(env.page.locator('#nowReading .nd')).toHaveText('Day 1');
});

Given(/^the saved data has "([^"]+)" under reading$/, async ({ env }, id) => {
  await expectSaved(env, d => id in (d.reading ?? {}), `${id} is being read`);
});

Given(/^"([^"]+)" shows "Mark read" and "▶ Start" buttons again$/, async ({ env }, title) => {
  const c = await card(env, title);
  await expect(btn(c, 'Mark read')).toBeVisible();
  await expect(btn(c, '▶ Start')).toBeVisible();
});

Given(/^the "Now reading" row is gone$/, async ({ env }) => { await expect(row(env)).toBeHidden(); });

Given(/^"([^"]+)" is not marked read$/, async ({ env }, title) => {
  expect((await saved(env)).read ?? []).not.toContain(bid(title));
});

Given(/^"([^"]+)" is marked read$/, async ({ env }, title) => {
  await expectSaved(env, d => d.read?.includes(bid(title)), `${title} is read`);
});

Given(/^"([^"]+)" shows no "([^"]+)" button$/, async ({ env }, title, label) => {
  await expect((await card(env, title)).getByRole('button', { name: label, exact: true })).toHaveCount(0);
});

// ---------------------------------------------------------------- finishing
Given(/^a dialog titled "([^"]+)" opens with five stars, a notes box and a "Save" button$|^a dialog titled "([^"]+)" opens with five stars and a notes box$/,
  async ({ env }, a, b) => {
    const d = dialog(env);
    await expect(d.locator('h3')).toContainText(a ?? b);
    await expect(d.locator('.st')).toHaveCount(5);
    await expect(d.locator('#noteTxt')).toBeVisible();
    if (a) await expect(btn(d, 'Save')).toBeVisible();
  });

Given(/^the saved data has a finish date of today for "([^"]+)"$/, async ({ env }, id) => {
  await expectSaved(env, d => meta(d, id).f, `${id} has a finish date`);
  expect(await ymd(env, meta(await saved(env), id).f)).toBe(await ymd(env));
});

Given(/^I tap the "([^"]+)" card in the "Now reading" row$/, async ({ env }, title) => {
  await nowCard(env).filter({ hasText: title }).click();
});

Given(/^I tap "([^"]+)" in the preview$/, async ({ env }, label) => { await btn(dialog(env), label).click(); });

Given(/^the preview closes and the rating dialog opens$/, async ({ env }) => {
  await expect(dialog(env).locator('#noteTxt')).toBeVisible();
  await expect(dialog(env).locator('.st')).toHaveCount(5);
});

// ---------------------------------------------------------------- Now reading row
Given(/^the "Now reading" row header reads "([^"]+)"$/, async ({ env }, text) => { await expect(row(env)).toContainText(text); });

Given(/^the cards in the row are (.+)$/, async ({ env }, titles) => {
  await expect(env.page.locator('#nowReading .nt')).toHaveText(quoted(titles));
});

Given(/^I started reading ("[^"]+"(?:, "[^"]+")* and "[^"]+")(?: in that order)?$/, async ({ env }, titles) => {
  const base = Date.now() - 10000;
  await seed(env, { reading: Object.fromEntries(quoted(titles).map((t, i) => [t, base + i * 1000])) });
});

Given(/^I started reading "([^"]+)" (\d+) days ago$/, async ({ env }, title, days) => {
  await seed(env, { reading: { [title]: Date.now() - Number(days) * DAY - 5000 } });
});

Given(/^the card in the row shows only the title, the author, "Day 1" and a "›"$/, async ({ env }) => {
  const parts = (await nowCard(env).innerText()).split(/\n|·/).map(x => x.trim()).filter(Boolean);
  expect(parts.map(x => x.toLowerCase())).toEqual(['hyperion', 'dan simmons', 'day 1', '›']);
});

Given(/^it has no buttons$/, async ({ env }) => { await expect(env.page.locator('#nowReading .ncard button')).toHaveCount(0); });

Given(/^the card is no taller than 90 pixels on a phone$/, async ({ env }) => {
  await env.page.setViewportSize(PHONE);
  expect((await nowCard(env).boundingBox()).height).toBeLessThanOrEqual(90);
});

Given(/^its card in the row shows "([^"]+)"$/, async ({ env }, text) => {
  await expect(env.page.locator('#nowReading .ncard .nd')).toHaveText(text);
});

Given(/^I saved the note "([^"]+)" for it$/, async ({ env }, note) => {
  const title = await env.page.locator('#nowReading .nt').first().innerText();
  await seed(env, { meta: { [title]: { n: note } } });
});

Given(/^the card shows a "✎" before the "›"$/, async ({ env }) => {
  await expect(env.page.locator('#nowReading .ncard .chev')).toHaveText(/✎\s*›/);
});

Given(/^I opened its preview$|^I opened the preview of a book being read$/, async ({ env }) => {
  if (!await nowCard(env).count()) await tapOn(env, '▶ Start', 'Hyperion');
  await nowCard(env).first().click();
  await expect(dialog(env)).toBeVisible();
});

Given(/^I tap "✎ Add note", write "([^"]+)", and save$/, async ({ env }, note) => {
  await btn(dialog(env), '✎ Add note').click();
  await saveNoteInDialog(env, note);
});

Given(/^I am back in the app and the "Now reading" card shows a "✎"$/, async ({ env }) => {
  await expect(dialog(env)).toHaveCount(0);
  await expect(env.page.locator('#nowReading .ncard .chev')).toHaveText(/✎\s*›/);
});

Given(/^a dialog shows the full card for "([^"]+)"$/, async ({ env }, title) => {
  await expect(dialog(env).locator('h3, .bhead h2').first()).toContainText(title);
});

Given(/^the preview has (.+)$/, async ({ env }, labels) => {
  const d = dialog(env);
  for (const label of quoted(labels)) {
    await expect(d.getByRole('button', { name: label, exact: true }).or(d.getByRole('link', { name: label, exact: true })).first()).toBeVisible();
  }
});

Given(/^the preview now shows "Mark read" and "▶ Start"$/, async ({ env }) => {
  await expect(btn(dialog(env), 'Mark read')).toBeVisible();
  await expect(btn(dialog(env), '▶ Start')).toBeVisible();
});

Given(/^the preview closes$/, async ({ env }) => { await expect(dialog(env)).toHaveCount(0); });

Given(/^the preview opens$/, async ({ env }) => { await expect(dialog(env)).toBeVisible(); });

Given(/^the book page for that book is shown$/, async ({ env }) => { await expect(env.page.locator('.bhead h2')).toHaveText('Hyperion'); });

Given(/^I focus the "([^"]+)" card in the row and press Enter$/, async ({ env }, title) => {
  await nowCard(env).filter({ hasText: title }).focus();
  await env.page.keyboard.press('Enter');
});

Given(/^part of the second card is visible beside the first on a phone$/, async ({ env }) => {
  await env.page.setViewportSize(PHONE);
  const b = await nowCard(env).nth(1).boundingBox();
  expect(b.x < PHONE.width && PHONE.width < b.x + b.width, JSON.stringify(b)).toBe(true);
});

Given(/^the page itself does not scroll sideways$/, async ({ env }) => {
  expect(await env.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

// ---------------------------------------------------------------- ratings
Given(/^the card for "([^"]+)" shows no stars$/, async ({ env }, title) => {
  await expect((await card(env, title)).locator('.rate')).toHaveCount(0);
});

Given(/^the card for "([^"]+)" shows five empty stars and an "✎ Add note" button$/, async ({ env }, title) => {
  const c = await card(env, title);
  await expect(c.locator('.st')).toHaveCount(5);
  await expect(c.locator('.st.on')).toHaveCount(0);
  await expect(btn(c, '✎ Add note')).toBeVisible();
});

Given(/^I tap star (\d) on "([^"]+)"$/, async ({ env }, n, title) => {
  await (await card(env, title)).locator('.st').nth(Number(n) - 1).click();
});

Given(/^(\d) stars are filled on "([^"]+)"$/, async ({ env }, n, title) => {
  await expect((await card(env, title)).locator('.st.on')).toHaveCount(Number(n));
});

Given(/^no stars are filled on "([^"]+)"$/, async ({ env }, title) => {
  await expect((await card(env, title)).locator('.st.on')).toHaveCount(0);
});

Given(/^the saved data has rating (\d) for "([^"]+)"$/, async ({ env }, n, id) => {
  await expectSaved(env, d => meta(d, id).r === Number(n), `${id} rated ${n}`);
});

Given(/^the saved data has no rating for "([^"]+)"$/, async ({ env }, id) => {
  await expectSaved(env, d => !('r' in meta(d, id)), `${id} has no rating`);
});

Given(/^I rated "([^"]+)" (\d) stars?$/, async ({ env }, title, n) => {
  await seed(env, { read: [title], meta: { [title]: { r: Number(n) } } });
});

Given(/^I rated ("[^"]+" \d stars?(?: and "[^"]+" \d stars?)+)$/, async ({ env }, spec) => {
  const pairs = [...spec.matchAll(/"([^"]+)" (\d) star/g)].map(m => [m[1], Number(m[2])]);
  await seed(env, { read: pairs.map(p => p[0]), meta: Object.fromEntries(pairs.map(([t, r]) => [t, { r }])) });
});

Given(/^I rated "([^"]+)" (\d) stars and saved the note "([^"]+)" for it$/, async ({ env }, title, n, note) => {
  await seed(env, { read: [title], meta: { [title]: { r: Number(n), n: note } } });
});

Given(/^each star is a button labelled "1 star", "2 stars", "3 stars", "4 stars" and "5 stars"$/, async ({ env }) => {
  const got = await (await card(env, 'Dune')).locator('.st').evaluateAll(e => e.map(x => [x.tagName, x.getAttribute('aria-label')]));
  expect(got).toEqual(['1 star', '2 stars', '3 stars', '4 stars', '5 stars'].map(l => ['BUTTON', l]));
});

Given(/^a filled star has aria-pressed "true" and an empty one "false"$/, async ({ env }) => {
  const got = await (await card(env, 'Dune')).locator('.st').evaluateAll(e => e.map(x => x.getAttribute('aria-pressed')));
  expect(got).toEqual(['true', 'true', 'false', 'false', 'false']);
});

Given(/^the card shows no stars$/, async ({ env }) => { await expect((await card(env, env.lastTitle)).locator('.rate')).toHaveCount(0); });

Given(/^(\d) stars are filled and the button reads "([^"]+)"$/, async ({ env }, n, label) => {
  const c = await card(env, 'Dune');
  await expect(c.locator('.st.on')).toHaveCount(Number(n));
  await expect(btn(c, label)).toBeVisible();
});

// ---------------------------------------------------------------- notes
Given(/^I type "([^"]*)" and tap "Save"$|^I replace it with "([^"]*)" and tap "Save"$/, async ({ env }, a, b) => {
  await saveNoteInDialog(env, a ?? b);
});

Given(/^I clear the box and tap "Save"$/, async ({ env }) => { await saveNoteInDialog(env, ''); });

Given(/^the button on the card now reads "([^"]+)"$/, async ({ env }, label) => {
  await expect(btn(await card(env, env.lastTitle), label)).toBeVisible();
});

Given(/^the button on the card reads "(✎ Add note)" again$/, async ({ env }, label) => {
  await expect(btn(await card(env, 'Dune'), label)).toBeVisible();
});

Given(/^the saved data has the note "([^"]+)" for "([^"]+)"$/, async ({ env }, note, id) => {
  await expectSaved(env, d => meta(d, id).n === note, `${id} has the note`);
});

Given(/^the saved data has no note for "([^"]+)"$/, async ({ env }, id) => {
  await expectSaved(env, d => !('n' in meta(d, id)), `${id} has no note`);
});

Given(/^the saved note is "([^"]*)"$/, async ({ env }, note) => {
  await expectSaved(env, d => meta(d, 'dune--frank-herbert').n === note, `the note is "${note}"`);
});

Given(/^I saved the note "([^"]+)" for "([^"]+)"$/, async ({ env }, note, title) => {
  await seed(env, { read: [title], meta: { [title]: { n: note } } });
});

Given(/^I open the note dialog for "([^"]+)"$|^I opened the note dialog for "([^"]+)"$/, async ({ env }, a, b) => { await openNote(env, a ?? b); });

Given(/^I opened the note dialog for "([^"]+)" and typed "([^"]+)"$/, async ({ env }, title, text) => {
  await openNote(env, title);
  await env.page.fill('#noteTxt', text);
});

Given(/^the notes box contains "([^"]+)"$|^the notes box contains exactly "(.+)"$/, async ({ env }, a, b) => {
  await expect(env.page.locator('#noteTxt')).toHaveValue(a ?? b);
});

Given(/^I type 2100 characters$/, async ({ env }) => {
  await env.page.locator('#noteTxt').focus();
  await env.page.keyboard.insertText('x'.repeat(2100));
});

Given(/^the notes box holds 2000 characters$/, async ({ env }) => {
  expect((await env.page.inputValue('#noteTxt')).length).toBe(2000);
});

Given(/^I click outside the dialog$/, async ({ env }) => {
  await env.page.locator('#ovRoot .ov').click({ position: { x: 3, y: 3 } });
});

Given(/^I tap star (\d) in the dialog$/, async ({ env }, n) => { await dialog(env).locator('.st').nth(Number(n) - 1).click(); });

Given(/^5 stars are filled in the dialog and on the card behind it$/, async ({ env }) => {
  await expect(dialog(env).locator('.st.on')).toHaveCount(5);
  await expect((await card(env, 'Dune')).locator('.st.on')).toHaveCount(5);
});

Given(/^the card for "([^"]+)" shows "✎ Add note" and no stars$/, async ({ env }, title) => {
  const c = await card(env, title);
  await expect(btn(c, '✎ Add note')).toBeVisible();
  await expect(c.locator('.rate')).toHaveCount(0);
});

Given(/^I save the note "(.+)" for "([^"]+)"$/, async ({ env }, note, title) => {
  env.alerts = [];
  env.page.on('dialog', d => { env.alerts.push(d.message()); d.dismiss(); });
  await btn(await card(env, title), '✎ Add note').click();
  await saveNoteInDialog(env, note);
});

Given(/^no script ran and no bold text appeared$/, async ({ env }) => {
  expect(env.alerts).toEqual([]);
  await expect(env.page.locator('#ovRoot b, #results b')).toHaveCount(0);
});

// ---------------------------------------------------------------- ordering by rating, finish dates
Given(/^I tap "✓ Finish" on "([^"]+)" and then "Save"$/, async ({ env }, title) => {
  await tapOn(env, '✓ Finish', title);
  await btn(dialog(env), 'Save').click();
  await expect(dialog(env)).toHaveCount(0);
});

Given(/^the "Finished on" date shows today$/, async ({ env }) => {
  await expect(env.page.locator('#pageFin')).toHaveValue(await ymd(env));
});

Given(/^I set "Finished on" to the 1st of last month$/, async ({ env }) => {
  env.fin = await env.page.evaluate(() => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-01';
  });
  await setFinished(env, env.fin);
});

Given(/^the saved data has that date for "([^"]+)"$/, async ({ env }, id) => {
  await expectSaved(env, d => meta(d, id).f, `${id} has a finish date`);
  expect(await ymd(env, meta(await saved(env), id).f)).toBe(env.fin);
});

Given(/^the date cannot be set in the future$/, async ({ env }) => {
  await expect(env.page.locator('#pageFin')).toHaveAttribute('max', await ymd(env));
});

Given(/^I finished "([^"]+)" today$/, async ({ env }, title) => {
  await seed(env, { read: [title], meta: { [title]: { f: Date.now() } } });
  await goBook(env, title);
});

Given(/^I clear the "Finished on" date on its book page$/, async ({ env }) => { await setFinished(env, ''); });

Given(/^the saved data has no finish date for "([^"]+)"$/, async ({ env }, id) => {
  await expectSaved(env, d => !('f' in meta(d, id)), `${id} has no finish date`);
});
