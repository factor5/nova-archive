/* PROTOTYPE, throwaway: one HTML file with the game's real Settings panel, its Theme buttons with sample icons. node … <icons folder> <out.html> <shots folder> */
import {spawn} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {once} from 'node:events';
import {chromium} from '@playwright/test';
const [icons, out, shots] = process.argv.slice(2), PORT = 4198;
const server = spawn(process.execPath, ['tests/support/serve.mjs', PORT], {stdio: ['ignore', 'pipe', 'inherit']});
await once(server.stdout, 'data');
const browser = await chromium.launch();
try {
  let p = await browser.newPage({viewport: {width: 390, height: 844}});
  await p.goto(`http://127.0.0.1:${PORT}/#play/neuromancer--william-gibson`);
  await p.getByRole('button', {name: 'Settings', exact: true}).last().click();
  await p.locator('.ibt').waitFor();
  const dom = await p.evaluate(() => { const g = document.querySelector('.game'); g.querySelector('canvas').remove(); return g.outerHTML; });
  await p.close();
  const css = ['games/engine/shell.css', 'games/neuromancer/frame.css'].map(f => readFileSync(f, 'utf8')).join('\n');
  const pics = Object.fromEntries(['tile', 'board', 'mark'].map(k => [k, Object.fromEntries(['network', 'station', 'hollow'].map(t => [t, 'data:image/webp;base64,' + readFileSync(`${icons}/${t}-${k}.webp`).toString('base64')]))]));
  writeFileSync(out, `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Icebreaker theme icons</title>
<meta name="claude:search" content="Prototype of theme icons for the Icebreaker game: its Settings panel with sample pictures on the Theme buttons, in three versions to switch between.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
html{color-scheme:dark}body{margin:0;background:#04060a}
${css}
.game{bottom:64px;height:auto;padding:0}
.ibt img{display:block;width:100%;aspect-ratio:3/2;border-radius:5px;box-shadow:0 0 0 1px #000,0 1px 3px #000a}
.game-neuromancer .ibt .gbtn.pic{padding:5px 5px 6px}
body.wide .gset.gcustom{flex-direction:column;align-items:stretch}body.wide .gset.gcustom .gsetl{flex:none}
#pick{position:fixed;inset:auto 0 0;height:64px;box-sizing:border-box;padding:8px;display:flex;gap:6px;background:#0c0f15;border-top:1px solid #333b49;z-index:200}
#pick button{flex:1;min-width:0;font:600 14px/1.15 system-ui,sans-serif;color:#dfe6f2;background:#1b212c;border:1px solid #3a4454;border-radius:10px}
#pick button[aria-pressed=true]{background:#dfe6f2;color:#10141b}
</style></head><body>
${dom}
<div id="pick"><button data-k="tile">A: tile</button><button data-k="board">B: board</button><button data-k="mark">C: landmark</button><button id="wide" aria-pressed="false">Bigger icons</button></div>
<script>{
const PICS = ${JSON.stringify(pics)}, NAMES = {Network: 'network', Station: 'station', Hollow: 'hollow', 'Neon city': 'neon', 'Black glass': 'glass'};
const game = document.querySelector('.game'), themes = [...document.querySelectorAll('.ibt .gbtn')], picks = [...document.querySelectorAll('#pick [data-k]')];
for (const b of themes) {
  const name = b.firstChild.textContent, id = NAMES[name] || name.toLowerCase();
  if (PICS.tile[id]) { const i = new Image(); i.alt = ''; i.dataset.id = id; b.querySelector('.ibt-strip').remove(); b.prepend(i); b.classList.add('pic'); }
  b.onclick = () => { for (const o of themes) { o.classList.toggle('ghost', o !== b); o.setAttribute('aria-pressed', o === b); } game.dataset.look = id; };
}
const show = k => { for (const i of document.querySelectorAll('.ibt img')) i.src = PICS[k][i.dataset.id]; for (const b of picks) b.setAttribute('aria-pressed', b.dataset.k === k); };
for (const b of picks) b.onclick = () => show(b.dataset.k);
document.getElementById('wide').onclick = e => e.currentTarget.setAttribute('aria-pressed', document.body.classList.toggle('wide'));
show('tile');
}</script></body></html>`);
  p = await browser.newPage({viewport: {width: 390, height: 844}, deviceScaleFactor: 2});
  p.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
  await p.goto('file://' + out);
  for (const k of ['tile', 'board', 'mark']) { await p.locator(`[data-k=${k}]`).click(); await p.screenshot({path: `${shots}/${k}.png`}); }
  const measure = async () => {
  for (const [w, h] of [[390, 844], [360, 640]]) { await p.setViewportSize({width: w, height: h + 64}); console.log(w, h, await p.evaluate(() => { const g = document.querySelector('.gpanel'), b = document.querySelector('.ibt img').getBoundingClientRect(); return {scrolls: g.scrollHeight - g.clientHeight, icon: [b.width, b.height]}; })); }
  };
  await measure(); await p.setViewportSize({width: 390, height: 844}); await p.locator('#wide').click();
  for (const k of ['tile', 'board', 'mark']) { await p.locator(`[data-k=${k}]`).click(); await p.screenshot({path: `${shots}/${k}-wide.png`}); }
  await measure();
} finally { await browser.close(); server.kill(); }
