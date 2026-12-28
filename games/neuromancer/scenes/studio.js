/* Icebreaker: where a theme's pictures are made, a little every frame (README 11.5): on the start screen, behind the grid card for the
   next grid, or behind the loading bar if the player is quicker. It knows no Phaser: it makes canvases, and scenes/brush.js hands them
   to Phaser as textures.
   A theme gives it
     parts          generator functions (pics) => {…} that each add to pics, {name: picture} (scenes/kit.js); made once
     sheets(spec)   what depends on the screen and the grid: [{key, make: function* (pics) -> sheet}]; a key names everything the
                    sheet depends on, so one that fits already is kept
   spec is {W, H, D, n, cs, step}: the play area in CSS pixels, the pixel ratio, the grid's size, a cell's size and how deep the run is.
   A sheet is {canvas, frames: {name: {x, y, w, h (points), cw, ch (cells), u (points a cell)}}}. A set is {key, frames: {name: {sheet key,
   …}}, sheets} with everything one grid needs.
   The parts stay for the next run and the next time the game opens (one theme at a time); of the sheets, those of the last two sets. */
import {canvasOf, shrinkInto} from './kit.js';
import {BRUSH_PICTURES} from './brush.js';

let shelf = null;   // {theme, pics, baking, done: parts made, sheets: key -> sheet}

/* now(): the time in milliseconds. */
export function createStudio(theme, now = () => performance.now()) {
  if (!shelf || shelf.theme !== theme) {
    shelf = {theme, pics: {}, baking: null, done: 0, sheets: new Map()};
    shelf.baking = bake(shelf);
  }
  const here = shelf, sets = new Map();   // the last two sets: the grid in play and the next one
  let job = null;
  const keyOf = ({W, H, D, n, step}) => [W, H, D, n, step].join();

  function* prepare(spec, j) {
    yield* here.baking;
    const plan = theme.sheets(spec), set = {key: j.key, frames: {}, sheets: new Map()};
    j.total = theme.parts.length + plan.length;
    for (const {key, make} of plan) {
      if (!here.sheets.has(key)) here.sheets.set(key, yield* make(here.pics));
      const sheet = here.sheets.get(key);
      set.sheets.set(key, sheet);
      for (const [name, f] of Object.entries(sheet.frames)) set.frames[name] = {...f, sheet: key};
      j.done++;
      yield;
    }
    if (sets.size > 1) sets.delete(sets.keys().next().value);
    sets.set(j.key, set);
    for (const key of here.sheets.keys()) if (![...sets.values()].some(s => s.sheets.has(key))) here.sheets.delete(key);
  }
  return {
    /* The set for spec, or null while it is still being made; asking for it is what gets it made. */
    want(spec) {
      const key = keyOf(spec);
      if (sets.has(key)) {   // the one asked for last goes last, so a new one never pushes out the grid in play
        const set = sets.get(key);
        sets.delete(key); sets.set(key, set);
        return set;
      }
      if (!job || job.key !== key) { job = {key, done: 0, total: theme.parts.length + 1}; job.run = prepare(spec, job); }
      return null;
    },
    /* Work for about ms milliseconds, at least one step. */
    work(ms) {
      if (!job) return;
      const from = now();
      do if (job.run.next().done) { job = null; return; } while (now() - from < ms);
    },
    get progress() { return job ? (here.done + job.done) / job.total : 1; },   // 0 to 1, for the loading bar
  };
}
function* bake(s) { for (const part of s.theme.parts) { yield* part(s.pics); s.done++; yield; } }

/* A sheet with these pictures, each made to its size on the screen: list is [{name, pic, u}], u points a cell, never more than the
   picture has. */
const WIDE = 2048, GAP = 2;
export function* pack(list) {
  const items = list.map(({name, pic, u}) => { const k = Math.min(u, pic.c.width / pic.w); return {name, pic, u: k, w: Math.max(1, Math.round(pic.w * k)), h: Math.max(1, Math.round(pic.h * k))}; })
    .sort((a, b) => b.h - a.h);
  let x = GAP, y = GAP, row = 0;
  for (const i of items) {
    if (x + i.w + GAP > WIDE) { x = GAP; y += row + GAP; row = 0; }
    i.x = x; i.y = y; x += i.w + GAP; row = Math.max(row, i.h);
  }
  const canvas = canvasOf(WIDE, y + row + GAP), g = canvas.getContext('2d'), frames = {};
  for (const {name, pic, u, x, y, w, h} of items) { shrinkInto(g, pic.c, x, y, w, h); frames[name] = {x, y, w, h, cw: pic.w, ch: pic.h, u}; yield; }
  return {canvas, frames};
}
/* A sheet with all of a theme's parts for tiles of res points; sizes: {name: points a cell} for those drawn at another size. */
export const packParts = (pics, res, sizes = {}) => pack(Object.entries(pics).filter(([, p]) => p.c)
  .map(([name, pic]) => ({name, pic, u: BRUSH_PICTURES.includes(name) ? Infinity : sizes[name] || res})));
/* A sheet of one canvas, u points a cell. */
export const single = (name, canvas, u) => ({canvas, frames: {[name]: {x: 0, y: 0, w: canvas.width, h: canvas.height, cw: canvas.width / u, ch: canvas.height / u, u}}});
