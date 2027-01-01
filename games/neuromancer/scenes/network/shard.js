/* Network's shard: a processor of its own, gold pins round a lit grid of cells. A part (kit.js, makeMap) for shardPictures. */
import {clamp, col, frac, hash, rise, sdBox, sstep, swell} from '../kit.js';
import {cover, field, glowIn} from '../shard.js';

const AMBER = [255, 170, 60], CELL = .046;
const gold = (o, l) => col(o, l, l * .66, l * .32, 1, .24);
const sdCut = (x, y, a, c) => Math.max(Math.abs(x) - a, Math.abs(y) - a, (Math.abs(x) + Math.abs(y) - c) * .7071);
/* How bright the chip's cells are: each its own, dark lines between them. */
function cells(x, y) {
  const i = Math.floor(x / CELL), j = Math.floor(y / CELL), off = Math.max(Math.abs(frac(x / CELL) - .5), Math.abs(frac(y / CELL) - .5));
  return sstep(.46, .34, off) * (.3 + .7 * hash(i + 9, j + 9, 41));
}
export function shard(x, y, o) {
  const ax = Math.abs(x), ay = Math.abs(y), out = Math.max(ax, ay), along = Math.min(ax, ay);
  const body = sdCut(x, y, .165, .28), pin = Math.max(Math.abs(field(along, .05)) - .013, out - .215, along - .12, .15 - out), window = sdCut(x, y, .115, .2);
  if (!cover(o, Math.min(body, pin))) return;
  if (body > 0) { o.h = .06 + swell(pin, .012, .02); gold(o, .5); return; }
  o.h = .06 + rise(body, .02, .075); col(o, .12, .138, .18, 1, .26);
  if (window < .014) { o.h = .15; gold(o, .5); }
  if (window < 0) { o.h = .125; col(o, .05, .02, .005, .2, .12); glowIn(o, AMBER, .24 + .66 * cells(x, y) * clamp(1.1 - 3 * Math.hypot(x, y))); }
}
