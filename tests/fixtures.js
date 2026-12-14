// The browser setup every scenario shares (tests/README.md, Determinism rules). Replaces the Env class of tests/conftest.py.
// Each scenario gets `env`: a brand-new browser context (empty storage), outside services always replaced
// (Firebase by tests/support/mocks, Open Library by canned data, fonts blocked), console errors collected,
// and the viewport taken from the scenario's tags (@mobile a phone, otherwise a desktop).
import { readFileSync } from 'node:fs';
import { test as base, createBdd } from 'playwright-bdd';

const MOCKS = new URL('./support/mocks/', import.meta.url);
const mock = name => readFileSync(new URL(name, MOCKS), 'utf8');
const OL = JSON.parse(mock('openlibrary.json'));
const FIREBASE_CONFIG = mock('firebase-config.js');
const FIREBASE_SDK = Object.fromEntries(['app', 'auth', 'firestore'].map(n => [n, mock(`firebase-${n}.js`)]));
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082', 'hex');
const CORS = { 'access-control-allow-origin': '*' };
export const PHONE = { width: 390, height: 844 };
export const DESKTOP = { width: 1280, height: 900 };

/** Per-scenario state shared by the steps. Steps may add their own fields (as the Python steps did on env). */
export class Env {
  constructor(browser, baseURL, tags) {
    this.browser = browser; this.baseURL = baseURL;
    this.mobile = tags.includes('@mobile');
    this.sw = tags.includes('@sw');
    this.firebase = tags.includes('@firebase-mock');
    this.ol = { calls: [], mode: 'ok', pending: [], desc: null };
    this.consoleErrors = [];
    this.ctx = null; this.page = null;
  }

  /** A fresh browser context and page; closes the previous one. A second call stands for a second device. */
  async newPage({ firebase = this.firebase, mobile = this.mobile } = {}) {
    if (this.ctx) await this.ctx.close();
    this.ctx = await this.browser.newContext({
      baseURL: this.baseURL,
      viewport: mobile ? PHONE : DESKTOP,
      serviceWorkers: this.sw ? 'allow' : 'block',
      reducedMotion: 'reduce', locale: 'en-US', acceptDownloads: false,
    });
    await this.ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: this.baseURL.replace(/\/$/, '') });
    await this.ctx.route(/^https:\/\/(fonts\.googleapis|fonts\.gstatic)\.com\//, r => r.abort());
    await this.ctx.route(/\/firebase-config\.js(\?.*)?$/, r => r.fulfill({
      status: 200, contentType: 'text/javascript', body: firebase ? FIREBASE_CONFIG : '/* local only */' }));
    await this.ctx.route(/^https:\/\/www\.gstatic\.com\/firebasejs\/[^/]+\/firebase-(app|auth|firestore)\.js/, r => r.fulfill({
      status: 200, contentType: 'text/javascript', headers: CORS,
      body: FIREBASE_SDK[r.request().url().match(/firebase-(app|auth|firestore)\.js/)[1]] }));
    await this.ctx.route(/^https:\/\/covers\.openlibrary\.org\//, r => r.fulfill({ status: 200, body: PNG, contentType: 'image/png', headers: CORS }));
    await this.ctx.route(/^https:\/\/openlibrary\.org\//, r => this.#openLibrary(r));
    this.page = await this.ctx.newPage();
    this.page.on('pageerror', e => this.consoleErrors.push(String(e)));
    this.page.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load resource')) this.consoleErrors.push(m.text()); });
    return this.page;
  }

  /** Canned Open Library answers. ol.mode: ok, empty, fail (network error), hang (never answers), slow (held in ol.pending). */
  #openLibrary(route, held = false) {
    const url = route.request().url();
    if (!held) this.ol.calls.push(url);
    const json = body => route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(body) });
    if (this.ol.mode === 'fail') return route.abort();
    if (this.ol.mode === 'hang') return;
    if (this.ol.mode === 'slow') { this.ol.pending.push(route); return; }
    if (url.includes('/search.json')) {
      const low = url.toLowerCase();
      if (this.ol.mode === 'empty' || low.includes('nothing') || low.includes('zzzz')) return json(OL.searchEmpty);
      return json(low.includes('solaris') ? OL.searchSolaris : OL.searchAncillary);
    }
    if (url.includes('/works/')) return json(this.ol.desc ? { description: this.ol.desc } : OL.work);
    return route.fulfill({ status: 404, body: '{}', headers: CORS });
  }

  /** Answer the Open Library requests held by the 'slow' mode, and answer the next ones at once. */
  async releaseOpenLibrary() {
    this.ol.mode = 'ok';
    for (const r of this.ol.pending.splice(0)) await this.#openLibrary(r, true);
  }

  async close() { if (this.ctx) await this.ctx.close(); }
}

export const test = base.extend({
  env: async ({ browser, baseURL, $tags }, use) => {
    const env = new Env(browser, baseURL, $tags);
    await use(env);
    await env.close();
  },
});

export const { Given, When, Then, Step } = createBdd(test);
