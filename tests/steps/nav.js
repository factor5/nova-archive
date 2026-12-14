// Steps for 11-navigation-and-accessibility.feature (beyond the shared ones in common.js).
import { expect } from '@playwright/test';
import { Given } from '../fixtures.js';
import { T, btn, card, dialog, goBook, goTab, makeList, reload, tapOn } from './common.js';

const TABS = { 'Library': 'library', 'My Lists': 'lists', 'About': 'about' };
const toTop = env => env.page.locator('#toTop');
const sideways = env => env.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const scrollY = env => env.page.evaluate(() => window.scrollY);

/** Open a dialog and wait for it. */
async function openDialog(env, open) {
  await open();
  await expect(dialog(env)).toBeVisible();
}

async function openPreview(env, title) {
  await tapOn(env, '▶ Start', title);
  await openDialog(env, () => env.page.locator('#nowReading .ncard', { hasText: title }).click());
}

// ---------------------------------------------------------------- pages and addresses
Given(/^the "([^"]+)" tab is marked current$/, async ({ env }, tab) => {
  await expect(env.page.locator(`nav.tabs a[data-tab="${TABS[tab]}"]`)).toHaveClass(/\bon\b/);
});

Given(/^the page shows "([^"]+)"$/, async ({ env }, marker) => {
  if (marker === 'the search box') await expect(env.page.locator('#q')).toBeVisible();
  else await expect(env.page.locator('main').first()).toContainText(marker);
});

Given(/^the About page is shown$/, async ({ env }) => { await expect(env.page.locator('.about')).toBeVisible(); });

Given(/^the Library is shown$/, async ({ env }) => { await expect(env.page.locator('#q')).toBeVisible(); });

Given(/^the "Now reading" row shows "([^"]+)" on Library, My Lists and About$/, async ({ env }, title) => {
  for (const tab of ['library', 'lists', 'about']) {
    await goTab(env, tab);
    await expect(env.page.locator('#nowReading .nt'), `on ${tab}`).toHaveText(title);
  }
});

Given(/^a (\d+) px wide screen$/, async ({ env }, width) => { await env.page.setViewportSize({ width, height: 800 }); });

Given(/^the three tabs fit on one row and none wraps$/, async ({ env }) => {
  const boxes = await env.page.locator('nav.tabs a').evaluateAll(as => as.map(a => {
    const r = a.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height)];
  }));
  expect(new Set(boxes.map(b => b[0])).size, `tab tops ${JSON.stringify(boxes)}`).toBe(1);
  for (const [, h] of boxes) expect(h).toBeLessThan(60);
  expect(await sideways(env)).toBeLessThanOrEqual(0);
});

// ---------------------------------------------------------------- back to top
Given(/^I scrolled down (\d+) px$/, async ({ env }, px) => {
  await env.page.evaluate(y => window.scrollTo(0, y), px);
  await expect.poll(() => scrollY(env)).toBeGreaterThanOrEqual(px - 1);
});

Given(/^a back-to-top button is visible$/, async ({ env }) => { await expect(toTop(env)).toBeVisible(); });

Given(/^I tap it$/, async ({ env }) => { await toTop(env).click(); });

Given(/^the page is at the top and the button hides$/, async ({ env }) => {
  await expect.poll(() => scrollY(env)).toBeLessThan(5);
  await expect(toTop(env)).toBeHidden();
});

Given(/^the button is not visible$/, async ({ env }) => { await expect(toTop(env)).toBeHidden(); });

// ---------------------------------------------------------------- dialogs
Given(/^a book preview dialog is open$/, async ({ env }) => { await openPreview(env, 'Hyperion'); });

Given(/^a dialog is open$|^I open a dialog$/, async ({ env }) => { await openDialog(env, () => env.page.click('#themeBtn')); });

Given(/^I click the backdrop$/, async ({ env }) => { await env.page.locator('#ovRoot .ov').click({ position: { x: 3, y: 3 } }); });

Given(/^it closes$/, async ({ env }) => { await expect(dialog(env)).toHaveCount(0); });

Given(/^it has role "dialog" and an accessible name$/, async ({ env }) => {
  await expect(dialog(env)).toHaveAttribute('role', 'dialog');
  await expect(dialog(env)).toHaveAttribute('aria-modal', 'true');
  expect(await dialog(env).evaluate(d => !!(d.getAttribute('aria-label') || d.getAttribute('aria-labelledby'))), 'the dialog has an accessible name').toBe(true);
});

Given(/^focus is inside it$/, async ({ env }) => {
  await expect.poll(() => env.page.evaluate(() => !!document.activeElement?.closest('.modal')), { message: 'focus moved into the dialog' }).toBe(true);
});

Given(/^scrolling the page behind it is prevented$/, async ({ env }) => {
  const hidden = await env.page.evaluate(() => [document.body, document.documentElement].some(e => getComputedStyle(e).overflow === 'hidden'));
  expect(hidden, 'body or html has overflow hidden').toBe(true);
});

// ---------------------------------------------------------------- keyboard
Given(/^I press Tab repeatedly from the top of the page$/, async ({ env }) => {
  await env.page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
  env.focusSeen = [];
  for (let i = 0; i < 25; i++) {
    await env.page.keyboard.press('Tab');
    const seen = await env.page.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      const cs = getComputedStyle(e);
      return {
        tag: e.tagName.toLowerCase(), id: e.id,
        label: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 25),
        where: e.closest('nav.tabs') ? 'nav' : e.closest('#results .card') ? 'card' : e.id === 'q' || e.closest('#filters, .filters') ? 'filter' : 'other',
        ring: (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none',
      };
    });
    if (seen) env.focusSeen.push(seen);
  }
});

Given(/^focus visits the nav, filters, cards' buttons in a logical order$/, async ({ env }) => {
  const where = env.focusSeen.map(s => s.where);
  const nav = where.indexOf('nav'), filter = where.indexOf('filter'), cardAt = where.indexOf('card');
  const order = JSON.stringify(env.focusSeen.map(s => `${s.where}:${s.label}`));
  expect(nav, `the nav is reached: ${order}`).toBeGreaterThanOrEqual(0);
  expect(filter, `the filters come after the nav: ${order}`).toBeGreaterThan(nav);
  expect(cardAt, `a card comes after the filters: ${order}`).toBeGreaterThan(filter);
});

Given(/^every focused element has a visible focus ring$/, async ({ env }) => {
  expect(env.focusSeen.filter(s => !s.ring).map(s => s.label)).toEqual([]);
});

Given(/^the "Now reading" card for "([^"]+)" has focus$/, async ({ env }, title) => {
  await env.page.locator('#nowReading .ncard', { hasText: title }).focus();
});

Given(/^I press Enter$/, async ({ env }) => { await env.page.keyboard.press('Enter'); });

Given(/^the preview dialog opens$/, async ({ env }) => { await expect(dialog(env)).toBeVisible(); });

// ---------------------------------------------------------------- accessibility
Given(/^every button without visible text has an aria-label$/, async ({ env }) => {
  const unnamed = await env.page.evaluate(() => [...document.querySelectorAll('button, a[href]')]
    .filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height; })
    .filter(e => !(e.textContent || '').replace(/[\s​]/g, '').length && !(e.getAttribute('aria-label') || '').trim())
    .map(e => e.outerHTML.slice(0, 80)));
  expect(unnamed).toEqual([]);
});

Given(/^a toast appears$/, async ({ env }) => {
  await tapOn(env, '▶ Start', 'Hyperion');
  await expect(env.page.locator('#toastRoot .toast')).toBeVisible();
});

Given(/^it sits in a live region with role "status"$/, async ({ env }) => {
  await expect(env.page.locator('#toastRoot[role="status"] .toast')).toBeVisible();
});

Given(/^the device prefers reduced motion$/, async ({ env }) => { await env.page.emulateMedia({ reducedMotion: 'reduce' }); });

Given(/^smooth scrolling and transitions are disabled$/, async ({ env }) => {
  const [scroll, transition] = await env.page.evaluate(() => [
    getComputedStyle(document.documentElement).scrollBehavior, getComputedStyle(document.querySelector('.btn')).transitionDuration]);
  expect(scroll).toBe('auto');
  for (const d of transition.split(', ')) expect(parseFloat(d), `transition ${transition}`).toBe(0);
});

Given(/^the html element has lang "([^"]+)"$/, async ({ env }, lang) => { await expect(env.page.locator('html')).toHaveAttribute('lang', lang); });

Given(/^the viewport meta allows zooming$/, async ({ env }) => {
  const c = await env.page.locator('meta[name=viewport]').getAttribute('content');
  expect(c).not.toContain('user-scalable=no');
  expect(c).not.toMatch(/maximum-scale=1(?![.\d])/);
});

// ---------------------------------------------------------------- narrow screens
Given(/^I visit each of Library, My Lists, About, a book page and every dialog$/, async ({ env }) => {
  env.over = [];
  const check = async where => env.over.push([where, await sideways(env)]);
  const inDialog = async (where, open) => { await openDialog(env, open); await check(where); await env.page.keyboard.press('Escape'); await expect(dialog(env)).toHaveCount(0); };
  await goTab(env, 'library'); await check('library');
  await btn(await card(env, 'Dune'), 'Mark read').click();
  await expect(btn(await card(env, 'Dune'), '✓ Read')).toBeVisible(); await check('library read');
  await makeList(env, 'A very long list name that goes on and on and on for a while');
  await goTab(env, 'library');
  await inDialog('list picker', async () => (await card(env, 'Dune')).getByRole('button', { name: /＋ List/ }).first().click());
  await inDialog('note dialog', async () => btn(await card(env, 'Dune'), '✎ Add note').click());
  await inDialog('add book', () => env.page.click('[data-act="addbook"]'));
  await inDialog('theme picker', () => env.page.click('#themeBtn'));
  await goTab(env, 'lists'); await check('lists');
  await goTab(env, 'about'); await check('about');
  await goBook(env, 'Ancillary Justice'); await check('book page');
});

Given(/^the document is not wider than the screen$/, async ({ env }) => {
  expect(env.over.filter(([, px]) => px > 0)).toEqual([]);
});

Given(/^primary buttons are at least (\d+) px high and compact buttons at least 28 px$/, async ({ env }, min) => {
  const short = await env.page.evaluate(min => {
    const low = (sel, h) => [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height < h; })
      .map(e => e.textContent.trim().slice(0, 20) + ':' + Math.round(e.getBoundingClientRect().height));
    return [...low('.btn:not(.sm), nav.tabs a, #authBtn, #themeBtn', min), ...low('.btn.sm', 28)];
  }, min);
  expect(short).toEqual([]);
});

// ---------------------------------------------------------------- console
Given(/^I walk through every feature in the other files$/, async ({ env }) => {
  env.consoleErrors.length = 0;
  await tapOn(env, 'Mark read', 'Dune');
  await tapOn(env, '▶ Start', 'Hyperion');
  await makeList(env, 'L');
  await goTab(env, 'about');
  await goBook(env, 'Dune');
  await goTab(env, 'library');
  await openDialog(env, () => env.page.click('#themeBtn'));
  await env.page.keyboard.press('Escape');
  await reload(env);
});

Given(/^the browser console shows no errors or unhandled rejections$/, async ({ env }) => { expect(env.consoleErrors).toEqual([]); });
