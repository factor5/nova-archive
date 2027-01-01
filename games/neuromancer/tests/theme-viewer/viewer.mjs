/* What shots.mjs, icons.mjs and help.mjs share: the test server and a browser for as long as they work, and page.html opened on one theme. */
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';

const PORT = 4196, AT_ONCE = 3;

/* Runs work(browser) with the server up, and stops both after it. */
export async function withBrowser(work) {
  const server = spawn(process.execPath, [fileURLToPath(new URL('../../../../tests/support/serve.mjs', import.meta.url)), PORT], {stdio: ['ignore', 'pipe', 'inherit']});
  try {
    await Promise.race([once(server.stdout, 'data'), once(server, 'exit').then(() => { throw new Error(`port ${PORT} is taken`); })]);
    const browser = await chromium.launch();
    try { await work(browser); } finally { await browser.close(); }
  } finally { server.kill(); }
}
/* Does job(item, i) for every item, a few at once. */
export async function forEach(items, job) {
  const todo = items.map((item, i) => [item, i]);
  await Promise.all(Array.from({length: AT_ONCE}, async () => { for (let next; (next = todo.shift());) await job(...next); }));
}
/* Opens page.html with this query, waits until its state is drawn, and gives the page to use(page). An error in the page is thrown. */
export async function withViewer(browser, query, {width, height, scale}, use) {
  const p = await browser.newPage({viewport: {width, height}, deviceScaleFactor: scale}), wrong = new Promise((_, no) => p.on('pageerror', no));
  wrong.catch(() => {});
  try {
    await p.goto(`http://127.0.0.1:${PORT}/games/neuromancer/tests/theme-viewer/page.html?${new URLSearchParams(query)}`);
    await Promise.race([p.waitForFunction(() => window.viewer, null, {timeout: 60_000}), wrong]);
    return await use(p);
  } finally { await p.close(); }
}
