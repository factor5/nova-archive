/* Neon city's shard: a coil of neon tube between two caps on a dark plate. A part (kit.js, makeMap) for shardPictures. */
import {col, sdBox, soft, swell} from '../kit.js';
import {aslant, cover, glowIn, unlit} from '../shard.js';

const CYAN = [70, 225, 255], TUBE = .02, WAVE = .062;
export function shard(px, py, o) {
  const [x, y] = aslant(px, py), ax = Math.abs(x), plate = sdBox(x, y, .2, .15, .05), cap = sdBox(ax - .17, y, .032, .1, .015);
  if (!cover(o, plate)) return;
  o.h = .05 + swell(plate, .02, .03);
  if (plate > -.016) col(o, .4, .2, .42, 1, .25); else col(o, .1, .045, .13, .9, .3);
  const a = x / WAVE * Math.PI, d = Math.abs(y - WAVE * Math.cos(a)) / Math.hypot(1, Math.PI * Math.sin(a));
  if (ax < .15) {
    glowIn(o, CYAN, .5 * soft(d, .035));
    if (d < TUBE) { o.h = .08 + 1.6 * Math.sqrt(TUBE * TUBE - d * d); col(o, .1, .25, .3, .1, .1); glowIn(o, CYAN, .5 + .55 * soft(d, .011)); }
  }
  if (cap < 0) { o.h = .09 + swell(cap, .025, .045); col(o, .42, .3, .46, 1, .24); unlit(o); }
}
