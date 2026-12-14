// Steps for 09-persistence-and-sync.feature. Firebase is the fake in tests/support/mocks: the cloud is local storage key
// "fake-fs", the signed-in user "fake-auth", and window.__fakeFs / window.__fakeAuth steer it (writes, failures, pushes).
// The local copy is saved at once on every change; cloud writes wait 700 ms for more changes, so cloud checks poll.
import { expect } from '@playwright/test';
import { Given } from '../fixtures.js';
import {
  T, bid, btn, card, dialog, expectCloud, expectSaved, fakeCloud, makeSignedIn, reload, saved, signInUi, tapOn,
} from './common.js';

const syncTxt = env => env.page.locator('#syncTxt');
const setLs = (env, key, value) => env.page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, value]);
const DUNE = 'dune--frank-herbert', HYPERION = 'hyperion--dan-simmons';

/** Sign in as u1 and mark a book read, then wait until the cloud has it. */
async function signedInWithRead(env, title) {
  await makeSignedIn(env);
  await tapOn(env, 'Mark read', title);
  await expectCloud(env, d => d.read?.includes(bid(title)), `the cloud has ${title}`);
  await expect(syncTxt(env)).toHaveText('Cloud synced', { timeout: T });
}

// ---------------------------------------------------------------- local
Given(/^I am signed out$/, async () => {});

Given(/^I mark "([^"]+)" read and reload$/, async ({ env }, title) => {
  await tapOn(env, 'Mark read', title);
  await expectSaved(env, d => d.read?.includes(bid(title)), `${title} is saved`);
  await reload(env);
});

Given(/^"([^"]+)" is still read$/, async ({ env }, title) => { await expect(btn(await card(env, title), '✓ Read')).toBeVisible(); });

Given(/^"([^"]+)" is read$/, async ({ env }, title) => { await expect(btn(await card(env, title), '✓ Read')).toBeVisible({ timeout: T }); });

Given(/^the status shows "([^"]+)"$/, async ({ env }, text) => { await expect(syncTxt(env)).toHaveText(text, { timeout: T }); });

Given(/^localStorage "nova-archive-v1" contains "([^"]*)"$/, async ({ env }, value) => { await setLs(env, 'nova-archive-v1', value); });

Given(/^the stored data is (\{.*\})$/, async ({ env }, json) => { await setLs(env, 'nova-archive-v1', json); });

Given(/^the stored data marks "([^"]+)" as read$/, async ({ env }, id) => {
  await setLs(env, 'nova-archive-v1', JSON.stringify({ v: 2, read: [id] }));
});

Given(/^I open the app$/, async ({ env }) => { env.consoleErrors.length = 0; await reload(env); });

Given(/^the Library loads with nothing read$/, async ({ env }) => {
  await expect(env.page.locator('#hudRead')).toHaveText('0');
  await expect(env.page.locator('#count')).toContainText('1329 books match');
});

Given(/^"([^"]+)" is read and no lists, ratings or notes exist$/, async ({ env }, title) => {
  await expect(btn(await card(env, title), '✓ Read')).toBeVisible();
  await expect(env.page.locator('#results .st.on')).toHaveCount(0);
  await expect(env.page.locator('#listCount')).toHaveText('');
});

Given(/^the Library count is unchanged and no error appears$/, async ({ env }) => {
  await expect(env.page.locator('#count')).toContainText('1329 books match');
  expect(env.consoleErrors).toEqual([]);
});

// ---------------------------------------------------------------- signing in
Given(/^I tap the sign-in icon button$/, async ({ env }) => { await env.page.click('#authBtn'); });

Given(/^the button becomes a sign-out icon$/, async ({ env }) => {
  await expect(env.page.locator('#authBtn')).toHaveAttribute('aria-label', /sign out/i);
});

Given(/^I marked "([^"]+)" read while signed out$/, async ({ env }, title) => { await tapOn(env, 'Mark read', title); });

Given(/^the cloud has no document for me$/, async ({ env }) => { expect((await fakeCloud(env))['users/u1']).toBeUndefined(); });

Given(/^I sign in$|^I sign in on a fresh device$/, async ({ env }) => { await signInUi(env); });

Given(/^the cloud document holds "([^"]+)" as read$/, async ({ env }, id) => {
  await expectCloud(env, d => d.read?.includes(id), `the cloud has ${id} read`);
});

Given(/^the cloud document marks "([^"]+)" read$/, async ({ env }, title) => {
  await setLs(env, 'fake-fs', JSON.stringify({ 'users/u1': { v: 2, read: [bid(title)], updatedAt: 5000 } }));
});

Given(/^local data updated at (\d+) and cloud data updated at (\d+)$/, async ({ env }, local, cloud) => {
  await setLs(env, 'nova-archive-v1', JSON.stringify({ v: 2, read: [DUNE], updatedAt: local }));
  await setLs(env, 'fake-fs', JSON.stringify({ 'users/u1': { v: 2, read: [HYPERION], updatedAt: cloud } }));
  await reload(env);
});

Given(/^the (local|cloud) data is used on both sides$/, async ({ env }, winner) => {
  const want = winner === 'local' ? DUNE : HYPERION;
  await expectCloud(env, d => JSON.stringify(d.read) === JSON.stringify([want]), `the cloud reads only ${want}`);
  expect((await saved(env)).read).toEqual([want]);
});

Given(/^I am signed in$/, async ({ env }) => { await makeSignedIn(env); });

Given(/^I read, rate, note, start, list, add a custom book and pick a theme$/, async ({ env }) => {
  const page = env.page;
  await tapOn(env, 'Mark read', 'Dune');
  await (await card(env, 'Dune')).locator('.st').nth(3).click();
  await btn(await card(env, 'Dune'), '✎ Add note').click();
  await page.fill('#noteTxt', 'n');
  await btn(dialog(env), 'Save').click();
  await tapOn(env, '▶ Start', 'Hyperion');
  await btn(await card(env, 'Dune'), '＋ List').click();
  await dialog(env).locator('#ovNew').fill('L');
  await btn(dialog(env), 'Create & add').click();
  await page.click('[data-act="addbook"]');
  await page.fill('#abT', 'Convenience Store Woman');
  await page.fill('#abA', 'Sayaka Murata');
  await page.click('[data-act="absave"]');
  await page.click('#themeBtn');
  await dialog(env).locator('[data-act]', { hasText: 'Terminal' }).first().click();
});

Given(/^the cloud document contains read, meta, reading, lists, custom and theme with v 2$/, async ({ env }) => {
  await expectCloud(env, d => d.theme === 'terminal', 'the theme reaches the cloud');
  const d = (await fakeCloud(env))['users/u1'];
  expect(d.v).toBe(2);
  for (const k of ['read', 'meta', 'reading', 'lists', 'custom']) expect(Object.keys(d[k] || {}).length, k).toBeGreaterThan(0);
});

Given(/^I make 5 changes within half a second$/, async ({ env }) => {
  await env.page.evaluate(() => { window.__fakeFs.writes = 0; });
  for (const t of ['Ancillary Justice', 'Rendezvous with Rama']) await btn(await card(env, t), 'Mark read').click();
  for (const t of ['Ancillary Justice', 'Rendezvous with Rama']) await btn(await card(env, t), '✓ Read').click();
  await btn(await card(env, 'Ancillary Justice'), 'Mark read').click();
});

Given(/^exactly one cloud write happens within about a second$/, async ({ env }) => {
  // the write is done once the status is back to "Cloud synced" with the last change in the cloud
  await expectCloud(env, d => d.read?.includes('ancillary-justice--ann-leckie'), 'the last change reaches the cloud');
  await expect(syncTxt(env)).toHaveText('Cloud synced', { timeout: T });
  expect(await env.page.evaluate(() => window.__fakeFs.writes)).toBe(1);
});

Given(/^the cloud document changes on another device$/, async ({ env }) => {
  await env.page.evaluate(id => window.__fakeFs.push('users/u1', { v: 2, read: [id], updatedAt: Date.now() + 100000 }), HYPERION);
});

Given(/^the app shows the new data without a reload$/, async ({ env }) => {
  await expect(btn(await card(env, 'Hyperion'), '✓ Read')).toBeVisible({ timeout: T });
});

Given(/^I am signed in with "([^"]+)" read$|^account A is signed in with "([^"]+)" read$/, async ({ env }, a, b) => {
  await signedInWithRead(env, a ?? b);
});

Given(/^I tap sign out$/, async ({ env }) => { await env.page.click('#authBtn'); });

Given(/^I sign out and sign in as account B whose cloud is empty$/, async ({ env }) => {
  await env.page.click('#authBtn');
  await expect(syncTxt(env)).toHaveText('Sign in to sync');
  // a different person on the same device starts from an empty library
  await env.page.evaluate(() => localStorage.removeItem('nova-archive-v1'));
  await reload(env);
  await env.page.evaluate(() => { window.__fakeAuth.nextUser = { uid: 'u2', email: 'b@example.com' }; });
  await signInUi(env);
});

Given(/^account B's cloud document does not contain "([^"]+)"$/, async ({ env }, title) => {
  const d = (await fakeCloud(env))['users/u2'];
  expect(d?.read ?? []).not.toContain(bid(title));
});

// ---------------------------------------------------------------- failures
Given(/^the next cloud write fails$/, async ({ env }) => { await env.page.evaluate(() => { window.__fakeFs.failNextWrite = 'unavailable'; }); });

Given(/^I mark "([^"]+)" read$/, async ({ env }, title) => { await tapOn(env, 'Mark read', title); });

Given(/^the data is still saved locally$/, async ({ env }) => { expect((await saved(env)).read).toContain(DUNE); });

Given(/^I make another change$/, async ({ env }) => { await tapOn(env, 'Mark read', 'Hyperion'); });

Given(/^the write succeeds and the status shows "([^"]+)"$/, async ({ env }, text) => {
  await expectCloud(env, d => d.read?.includes(HYPERION), 'the change reaches the cloud');
  await expect(syncTxt(env)).toHaveText(text, { timeout: T });
});

Given(/^I am signed in and the network is offline$/, async ({ env }) => {
  await makeSignedIn(env);
  await env.ctx.setOffline(true);
  await env.page.evaluate(() => window.dispatchEvent(new Event('offline')));
});

Given(/^the status shows "Offline – will sync when connected" and the data is local$/, async ({ env }) => {
  await expect(syncTxt(env)).toHaveText('Offline – will sync when connected', { timeout: T });
  expect((await saved(env)).read).toContain(DUNE);
});

Given(/^the network returns$/, async ({ env }) => {
  await env.ctx.setOffline(false);
  await env.page.evaluate(() => window.dispatchEvent(new Event('online')));
});

Given(/^the cloud document has "([^"]+)"$/, async ({ env }, title) => {
  await expectCloud(env, d => d.read?.includes(bid(title)), `the cloud has ${title}`);
});

Given(/^the sign-in popup is closed by the user$/, async ({ env }) => {
  await env.page.evaluate(() => { window.__fakeAuth.failNext = 'auth/popup-closed-by-user'; });
  await env.page.click('#authBtn');
  await expect.poll(() => env.page.evaluate(() => window.__fakeAuth.failNext), { message: 'the sign-in was tried' }).toBeNull();
});

Given(/^the app stays signed out with no error message$/, async ({ env }) => {
  await expect(syncTxt(env)).toHaveText('Sign in to sync');
  await expect(env.page.locator('#toastRoot .toast')).toHaveCount(0);
});

Given(/^the Firebase SDK request is blocked$/, async ({ env }) => {
  await env.ctx.route(/^https:\/\/www\.gstatic\.com\/firebasejs\//, r => r.abort());
});

Given(/^the app works in local-only mode$/, async ({ env }) => {
  await tapOn(env, 'Mark read', 'Dune');
  expect((await saved(env)).read).toContain(DUNE);
  await expect(env.page.locator('#authBtn')).toBeHidden();
});

// ---------------------------------------------------------------- status display
Given(/^the sign-in control is an icon button$/, async ({ env }) => {
  await expect(env.page.locator('#authBtn .lbl')).toBeHidden();
  await expect(env.page.locator('#authBtn svg')).toBeVisible();
  await expect(env.page.locator('#authBtn')).toHaveAttribute('aria-label', /./);
});

Given(/^the sync status is an icon with a tooltip$/, async ({ env }) => {
  await expect(env.page.locator('#sync')).toHaveAttribute('title', /./);
  await expect(env.page.locator('#sync')).toHaveAttribute('aria-label', /./);
  await expect(syncTxt(env)).toBeHidden();
});

Given(/^the nav tabs stay on one line$/, async ({ env }) => {
  const tops = await env.page.$$eval('nav.tabs a', els => els.map(e => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(tops).size, `tab tops ${tops}`).toBe(1);
});
