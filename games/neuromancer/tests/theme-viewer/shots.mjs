/* Pictures of an Icebreaker theme in the states that matter, joined in one image (scenes/THEMES.md 5). From the repo's folder:
     node games/neuromancer/tests/theme-viewer/shots.mjs <theme> <out.png> [state ...] [--scale=2] [--size=390x730]
   Without states: all of page.html's. scale: 1 is enough for an overview, 2 is what a phone shows. It prints how long the pictures took
   to make and ends with 1 if a page has an error, or if anything moves with reduced motion. */
import {spawn} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';

const args = process.argv.slice(2), option = (name, usual) => args.find(a => a.startsWith(`--${name}=`))?.split('=')[1] ?? usual;
const [theme, out, ...asked] = args.filter(a => !a.startsWith('--')), scale = Number(option('scale', 1)), [width, height] = option('size', '374x730').split('x').map(Number);
if (!theme || !out) { console.error('usage: shots.mjs <theme> <out.png> [state ...] [--scale=2] [--size=390x730]'); process.exit(2); }
const page = readFileSync(new URL('page.html', import.meta.url), 'utf8'), all = [...page.matchAll(/^  (\w+): \{grid:/gm)].map(m => m[1]);
const states = asked.length ? asked : all, ACROSS = 6, AT_ONCE = 3, PORT = 4196;

const server = spawn(process.execPath, [fileURLToPath(new URL('../../../../tests/support/serve.mjs', import.meta.url)), PORT], {stdio: ['ignore', 'pipe', 'inherit']});
let failed = false;
const fail = text => { failed = true; console.error(text); };
try {
  await Promise.race([once(server.stdout, 'data'), once(server, 'exit').then(() => { throw new Error(`port ${PORT} is taken`); })]);
  const browser = await chromium.launch(), shots = [];
  try {
    const todo = states.map((state, i) => ({state, i}));
    await Promise.all(Array.from({length: AT_ONCE}, async () => { for (let job; (job = todo.shift());) shots[job.i] = await shoot(browser, job.state); }));
    const good = shots.filter(Boolean);
    if (good.length) writeFileSync(out, await joined(browser, good));
  } finally { await browser.close(); }
} catch (e) { fail(e.message); } finally { server.kill(); }
process.exitCode = failed ? 1 : 0;

async function shoot(browser, state) {
  const p = await browser.newPage({viewport: {width, height}, deviceScaleFactor: scale}), wrong = new Promise((_, no) => p.on('pageerror', no));
  wrong.catch(() => {});
  try {
    await p.goto(`http://127.0.0.1:${PORT}/games/neuromancer/tests/theme-viewer/page.html?theme=${theme}&state=${state}`);
    await Promise.race([p.waitForFunction(() => window.viewer, null, {timeout: 60_000}), wrong]);
    const shot = await p.screenshot(), {baked, still} = await p.evaluate(() => ({baked: viewer.baked, still: viewer.still}));
    console.log(`${state}: pictures made in ${baked} ms`);
    if (still) { await p.evaluate(() => viewer.later()); if (!shot.equals(await p.screenshot())) fail(`${state}: something moves with reduced motion`); }
    return {state, src: 'data:image/png;base64,' + shot.toString('base64')};
  } catch (e) { fail(`${state}: ${e.message}`); return null; } finally { await p.close(); }
}
/* The pictures side by side, each with its state's name, in rows of ACROSS. */
async function joined(browser, shots) {
  const p = await browser.newPage(), w = width * scale;
  await p.setContent(`<body style="margin:0;background:#000;color:#fff;font:${14 * scale}px sans-serif"><div style="display:grid;gap:${6 * scale}px;width:max-content;grid-template-columns:repeat(${Math.min(ACROSS, shots.length)},${w}px)">${shots.map(s => `<div>${s.state}<br><img src="${s.src}" width="${w}"></div>`).join('')}</div>`);
  return p.locator('body > div').screenshot();
}
