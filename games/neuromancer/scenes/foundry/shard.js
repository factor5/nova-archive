/* Foundry's shard: a fuse: a glass tube between brass caps, its wire aglow. A part (kit.js, makeMap) for shardPictures. */
import {col, sdBox, soft} from '../kit.js';
import {aslant, cover, glowIn} from '../shard.js';

const AMBER = [255, 150, 45];
const tube = (r, d) => .06 + 1.05 * Math.sqrt(Math.max(0, r * r - d * d));   // the height of a round part of radius r, d from its middle
export function shard(px, py, o) {
  const [x, y] = aslant(px, py), ax = Math.abs(x), cap = sdBox(ax - .185, y, .05, .092, .012), glass = sdBox(x, y, .16, .078, .03), nose = sdBox(ax - .245, y, .025, .035, .008);
  if (!cover(o, Math.min(cap, glass, nose))) return;
  if (cap < 0) { o.h = tube(.096, y) + (Math.abs(ax - .165) < .008 ? .008 : 0) - (Math.abs(ax - .2) < .006 ? .01 : 0); col(o, .78, .5, .2, 1, .28); return; }
  if (ax > .2) { o.h = tube(.038, y); col(o, .4, .41, .43, 1, .36); return; }
  o.h = tube(.08, y); col(o, .1, .06, .03, .1, .08);
  glowIn(o, AMBER, .14 + .3 * soft(y, .05) + .75 * soft(y - .03 * Math.sin(x * 105), .009));
}
