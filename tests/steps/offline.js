// Steps for 10-offline-and-updates.feature: the service worker (sw.js), its caches and the web app manifest.
// Scenarios tagged @sw get a browser context that allows service workers (tests/fixtures.js).
import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { Given } from '../fixtures.js';
import { T, bid, goBook, goTab, openHash, saved, tapOn, waitReady } from './common.js';
import { repoCheck } from './integrity.js';

const SW = readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const CACHE = SW.match(/VERSION = '(nova-v\d+)'/)[1];
const SHELL = [...SW.match(/const SHELL = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);

/** Every cache and the URLs it holds. */
const cachedUrls = env => env.page.evaluate(async () => {
  const out = {};
  for (const k of await caches.keys()) out[k] = (await (await caches.open(k)).keys()).map(r => r.url);
  return out;
});

/** Wait until the worker is active and has cached the shell. */
async function swReady(env) {
  await env.page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await expect.poll(async () => (await cachedUrls(env))[CACHE]?.length ?? 0,
    { message: 'the service worker caches the shell', timeout: T }).toBeGreaterThanOrEqual(SHELL.length);
}

const manifest = env => env.page.evaluate(() => fetch('manifest.webmanifest').then(r => r.json()));

Given(/^the app has been opened once online$/, async ({ env }) => {
  await openHash(env, '#library');
});

Given(/^a service worker for the app scope is active$/, async ({ env }) => {
  expect(await env.page.evaluate(() => navigator.serviceWorker.ready.then(r => !!r.active))).toBe(true);
});

Given(/^the cache "nova-v<VERSION>" contains every file in the SHELL list$/, async ({ env }) => {
  await swReady(env);
  const have = new Set((await cachedUrls(env))[CACHE].map(u => new URL(u).pathname.slice(1)));
  for (const f of SHELL) expect(have.has(f === './' ? '' : f.split('?')[0]), f).toBe(true);
});

Given(/^the VERSION matches the app version shown on the About page$/, async ({ env }) => {
  await goTab(env, 'about');
  await expect(env.page.locator('.about')).toContainText('App version ' + CACHE.replace('nova-v', ''));
});

Given(/^the network goes offline and I reload$/, async ({ env }) => {
  await swReady(env);
  await env.ctx.setOffline(true);
  await env.page.reload();
  await waitReady(env);
});

Given(/^the Library loads with 1329 books$/, async ({ env }) => {
  await expect(env.page.locator('#count')).toContainText('1329 books match', { timeout: T });
});

Given(/^I can mark a book read and the change persists$/, async ({ env }) => {
  await tapOn(env, 'Mark read', 'Ancillary Justice');
  expect((await saved(env)).read).toContain('ancillary-justice--ann-leckie');
});

Given(/^I go offline and open the book page for "([^"]+)"$/, async ({ env }, title) => {
  await swReady(env);
  await env.ctx.setOffline(true);
  await env.page.evaluate(id => { location.hash = '#book/' + id; }, bid(title));
  await env.page.locator('.bpage').waitFor({ timeout: T });
});

Given(/^it renders from local data$/, async ({ env }) => { await expect(env.page.locator('.bhead h2')).toHaveText('Dune'); });

Given(/^offline, "([^"]+)" is requested$/, async ({ env }, url) => {
  await swReady(env);
  await env.ctx.setOffline(true);
  env.fetched = await env.page.evaluate(u => fetch(u).then(r => ({ ok: r.ok }), e => ({ ok: false, err: String(e) })), url);
});

Given(/^the cached "([^"]+)" is returned$/, async ({ env }, _url) => { expect(env.fetched).toEqual({ ok: true }); });

Given(/^a cache "nova-v1" exists$/, async ({ env }) => {
  await swReady(env);
  await env.page.evaluate(() => caches.open('nova-v1').then(c => c.put('/old.txt', new Response('x'))));
});

Given(/^the new service worker activates$/, async ({ env }) => {
  // a different script URL for the same scope is installed and activated like a new release
  await env.page.evaluate(() => navigator.serviceWorker.register('sw.js?release=2'));
});

Given(/^"nova-v1" is deleted$/, async ({ env }) => {
  await expect.poll(() => env.page.evaluate(() => caches.keys()), { timeout: T }).not.toContain('nova-v1');
  expect((await env.page.evaluate(() => caches.keys())).length).toBeGreaterThan(0);
});

Given(/^requests to openlibrary\.org and firestore\.googleapis\.com bypass the cache$/, async ({ env }) => {
  await swReady(env);
  await goBook(env, 'Ancillary Justice');
  // the book page asks Open Library for the description; wait until it has been answered and shown
  await expect.poll(() => env.ol.calls.some(u => u.includes('/works/')), { message: 'Open Library was asked', timeout: T }).toBe(true);
  await expect(env.page.locator('#bookInfo')).not.toBeEmpty();
  const urls = Object.values(await cachedUrls(env)).flat();
  expect(urls.filter(u => u.includes('openlibrary.org') || u.includes('firestore.googleapis.com'))).toEqual([]);
});

Given(/^the manifest has name "([^"]+)", display "([^"]+)", start_url inside scope$/, async ({ env }, name, display) => {
  const m = await manifest(env);
  expect(m.name).toBe(name);
  expect(m.display).toBe(display);
  const scope = new URL(m.scope || './', env.page.url()).href;
  expect(new URL(m.start_url, env.page.url()).href.startsWith(scope), `start_url ${m.start_url} inside ${scope}`).toBe(true);
});

Given(/^icons of 192 and 512 px and a maskable icon exist and load$/, async ({ env }) => {
  const m = await manifest(env);
  const sizes = m.icons.map(i => i.sizes);
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
  expect(m.icons.some(i => (i.purpose || '').includes('maskable'))).toBe(true);
  for (const i of m.icons) {
    const ok = await env.page.evaluate(u => fetch(u).then(r => r.ok && r.headers.get('content-type').startsWith('image/')), i.src);
    expect(ok, i.src).toBe(true);
  }
});

Given(/^the service worker VERSION, the "\?v=" in index\.html, the app-version meta and the SHELL list all agree$/, async () => {
  repoCheck('DI-10');
  repoCheck('DI-11');
});
