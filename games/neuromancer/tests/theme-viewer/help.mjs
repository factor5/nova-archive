/* The boards' pictures for How to play (README 12.7): ../../help/<theme>.webp, one strip with a square for each of THINGS
   (../../whatiswhat.js), and one more for the board's special rule. Run by hand from the repo's folder when a theme is new or its look has changed, then look at the result:
     node games/neuromancer/tests/theme-viewer/help.mjs [theme ...]
   Without themes: all of them. It ends with 1 if a page has an error. */
import {mkdirSync, writeFileSync} from 'node:fs';
import {THEMES} from '../../scenes/themes.js';
import {SPECIALS} from '../../sim/index.js';
import {THINGS} from '../../whatiswhat.js';
import {forEach, withBrowser, withViewer} from './viewer.mjs';

const CELL = 84, SIDE = 144, QUALITY = .85;   // a tile's size in the pictures taken, and a square's in the strip: twice what the panel shows
/* The pictures taken, in the viewer's states, and what each is good for. */
const SHOTS = [
  {state: 'part', cell: CELL, width: 620, height: 760, of: ['line', 'core', 'shard']},
  {state: 'frost', cell: CELL, width: 720, height: 800, of: ['lock', 'black', 'frost']},
  {state: 'frost', width: 330, height: 440, of: ['clock', 'breakers']},
];
/* A special rule's own picture. */
const SPECIAL_SHOTS = {linked: {state: 'part', cell: CELL, width: 620, height: 760, of: ['linked']}, oneWay: {state: 'ice', cell: CELL, width: 620, height: 760, of: ['oneWay']},
  dark: {state: 'ice', cell: CELL, width: 620, height: 760, of: ['dark']},
  crossing: {state: 'crossing', cell: CELL, width: 620, height: 760, of: ['crossing']},
  brittle: {state: 'ice', cell: CELL, width: 620, height: 760, of: ['brittle']},
  twoCores: {state: 'twoCores', cell: CELL, width: 720, height: 800, of: ['twoCores']}};
const shotsOf = theme => SPECIALS[theme] ? [...SHOTS, SPECIAL_SHOTS[SPECIALS[theme]]] : SHOTS;
const thingsOf = theme => [...THINGS.map(([thing]) => thing), ...(SPECIALS[theme] ? [SPECIALS[theme]] : [])];
const themes = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(THEMES), unknown = themes.filter(t => !THEMES[t]);
if (unknown.length) { console.error(`no such theme: ${unknown.join(', ')}; there are ${Object.keys(THEMES).join(', ')}`); process.exit(2); }
const folder = new URL('../../help/', import.meta.url);
mkdirSync(folder, {recursive: true});

const squares = Object.fromEntries(themes.map(t => [t, {}]));
try {
  await withBrowser(async browser => {
    await forEach(themes.flatMap(theme => shotsOf(theme).map(shot => ({theme, ...shot, plain: SHOTS.includes(shot)}))), job => take(browser, job));
    const p = await browser.newPage();
    for (const theme of themes) {
      const missing = thingsOf(theme).filter(thing => !squares[theme][thing]);
      if (missing.length) { process.exitCode = 1; console.error(`${theme}: no picture of ${missing.join(', ')}`); continue; }
      const strip = Buffer.from(await p.evaluate(joined, {list: thingsOf(theme).map(thing => squares[theme][thing]), side: SIDE, quality: QUALITY}), 'base64');
      writeFileSync(new URL(`${theme}.webp`, folder), strip);
      console.log(`${theme}: ${(strip.length / 1024).toFixed(1)} KB`);
    }
  });
} catch (e) { process.exitCode = 1; console.error(e.message); }

async function take(browser, {theme, state, cell, width, height, of, plain}) {
  try {
    await withViewer(browser, {theme, state, ...(cell ? {cell} : {}), ...(plain ? {plain: 1} : {})}, {width, height, scale: 2}, async p => {
      const places = await p.evaluate(whereabouts);
      for (const thing of of) {
        const {x, y, w, h = w} = places[thing];
        squares[theme][thing] = 'data:image/png;base64,' + (await p.screenshot({clip: {x: x - w / 2, y: y - h / 2, width: w, height: h}})).toString('base64');
      }
    });
  } catch (e) { process.exitCode = 1; console.error(`${theme}, ${state}: ${e.message}`); }
}

/* In the page: where each thing is (its middle, and how much of the picture to take). */
function whereabouts() {
  const {grid: {n, r0, r1, r2, cells}, layout: {x0, y0, cs}, frost} = window.viewer;
  const at = (i, w, dx = 0, dy = 0) => ({x: x0 + (i % n + .5 + dx) * cs, y: y0 + (Math.floor(i / n) + .5 + dy) * cs, w: w * cs});
  return {
    line: at(r0 * n, 1.7), core: at(r1 * n + n - 1, 1.5, .5), shard: at(cells.findIndex(c => c.shard), 1.2), lock: at(cells.findLastIndex(c => c.lock), 1.2),
    black: at(cells.findIndex(c => c.black), 1.2), frost: frost && at(frost.cell, 1.4, .2, .1),   // with some of the lock it comes from, on its right
    oneWay: at(cells.findIndex(c => c.out), 1.2),
    dark: at(cells.findIndex(c => c.dark), 1.2),
    crossing: at(cells.findIndex(c => c.cross), 1.2),
    brittle: at(cells.findIndex(c => c.left !== null), 1.2),
    twoCores: r2 !== null && at(Math.min(r1, r2) * n + n - 1, Math.abs(r1 - r2) + 1.3, .6 - Math.abs(r1 - r2) / 2, Math.abs(r1 - r2) / 2),   // both of them, and how the line splits
    linked: at(cells.findLastIndex(c => c.link === 1), 1.2),
    clock: {x: 44, y: 36, w: 84, h: 50}, breakers: {x: innerWidth - 44, y: 36, w: 84, h: 50},
  };
}
/* In the page: the pictures side by side as WebP in base64, each in the middle of its square. */
async function joined({list, side, quality}) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = side * list.length; c.height = side;
  g.fillStyle = '#0b0e11'; g.fillRect(0, 0, c.width, side);
  g.imageSmoothingQuality = 'high';
  for (const [i, src] of list.entries()) {
    const picture = new Image();
    picture.src = src;
    await picture.decode();
    const h = side * picture.height / picture.width;
    g.drawImage(picture, i * side, (side - h) / 2, side, h);
  }
  return c.toDataURL('image/webp', quality).split(',')[1];
}
