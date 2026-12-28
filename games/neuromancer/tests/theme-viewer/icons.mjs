/* The themes' icons for the Theme row in Settings (README 11.9): ../../icons/<theme>.webp, one tile close up with the live line lit
   across it. Run by hand from the repo's folder when a theme is new or its look has changed, then look at the result:
     node games/neuromancer/tests/theme-viewer/icons.mjs [theme ...]
   Without themes: all of them. It ends with 1 if a page has an error. */
import {mkdirSync, writeFileSync} from 'node:fs';
import {THEMES} from '../../scenes/themes.js';
import {forEach, withBrowser, withViewer} from './viewer.mjs';

/* A tile of CELL CSS pixels is drawn and photographed at twice that, then made smaller: an icon is WIDTH x HEIGHT, one tile high. */
const CELL = 150, SCREEN = 1000, WIDTH = 315, HEIGHT = 210, QUALITY = .85;
const themes = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(THEMES), unknown = themes.filter(t => !THEMES[t]);
if (unknown.length) { console.error(`no such theme: ${unknown.join(', ')}; there are ${Object.keys(THEMES).join(', ')}`); process.exit(2); }
const folder = new URL('../../icons/', import.meta.url);
mkdirSync(folder, {recursive: true});

try { await withBrowser(browser => forEach(themes, theme => make(browser, theme))); } catch (e) { process.exitCode = 1; console.error(e.message); }

async function make(browser, theme) {
  try {
    const icon = await withViewer(browser, {theme, state: 'lit', cell: CELL}, {width: SCREEN, height: SCREEN, scale: 2}, async p => {
      const {x, y} = await p.evaluate(bend), width = CELL * WIDTH / HEIGHT;
      const shot = await p.screenshot({clip: {x: x - width / 2, y: y - CELL / 2, width, height: CELL}});
      return Buffer.from(await p.evaluate(smaller, {src: 'data:image/png;base64,' + shot.toString('base64'), w: WIDTH, h: HEIGHT, quality: QUALITY}), 'base64');
    });
    writeFileSync(new URL(`${theme}.webp`, folder), icon);
    console.log(`${theme}: ${(icon.length / 1024).toFixed(1)} KB`);
  } catch (e) { process.exitCode = 1; console.error(`${theme}: ${e.message}`); }
}

/* In the page: the middle of the first tile of the lit line, away from the grid's edge, where the line comes from the left and goes down. */
function bend() {
  const {grid: {path, n}, layout: {x0, y0, cs}} = window.viewer;
  const i = path.findIndex((cell, k) => k && path[k - 1] === cell - 1 && path[k + 1] === cell + n && cell % n < n - 1);
  if (i < 0) throw new Error('the line has no such bend in this grid');
  return {x: x0 + (path[i] % n + .5) * cs, y: y0 + (Math.floor(path[i] / n) + .5) * cs};
}
/* In the page: the picture at the icon's size, as WebP in base64. */
async function smaller({src, w, h, quality}) {
  const picture = new Image();
  picture.src = src;
  await picture.decode();
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = w; c.height = h;
  g.imageSmoothingQuality = 'high';
  g.drawImage(picture, 0, 0, w, h);
  return c.toDataURL('image/webp', quality).split(',')[1];
}
