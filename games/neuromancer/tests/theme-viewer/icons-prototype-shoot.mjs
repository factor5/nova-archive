/* PROTOTYPE, throwaway: whole boards at a large size to cut icon samples from. node … <out folder> theme:state:WxH:cell[:after] … */
import {spawn} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {once} from 'node:events';
import {chromium} from '@playwright/test';
const [out, ...jobs] = process.argv.slice(2), PORT = 4198;
const server = spawn(process.execPath, ['tests/support/serve.mjs', PORT], {stdio: ['ignore', 'pipe', 'inherit']});
await once(server.stdout, 'data');
const browser = await chromium.launch();
await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift());) {
  const [theme, state, size, cell, after = ''] = j.split(':'), [width, height] = size.split('x').map(Number), p = await browser.newPage({viewport: {width, height}, deviceScaleFactor: 2});
  p.on('pageerror', e => console.error(j, e.message));
  try {
    await p.goto(`http://127.0.0.1:${PORT}/games/neuromancer/tests/theme-viewer/icons-prototype.html?theme=${theme}&state=${state}&cell=${cell}&after=${after}`);
    await p.waitForFunction(() => window.viewer, null, {timeout: 60_000});
    const name = [theme, state, cell].join('-');
    await p.screenshot({path: `${out}/${name}.png`}); writeFileSync(`${out}/${name}.json`, JSON.stringify(await p.evaluate(() => ({layout: viewer.layout, path: viewer.grid.path, n: viewer.grid.n}))));
    console.log(name);
  } catch (e) { console.error(j, e.message.split('\n')[0]); } finally { await p.close(); }
} }));
await browser.close(); server.kill();
