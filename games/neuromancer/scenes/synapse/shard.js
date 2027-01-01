/* Synapse's shard: a cluster of bubbles full of light in one thin skin, a memory not yet let go. A part (kit.js, makeMap) for shardPictures. */
import {col, soft, swell} from '../kit.js';
import {cover, glowIn} from '../shard.js';

const LILAC = [215, 140, 255];
const BUBBLES = [[0, .005, .078], [-.1, -.055, .056], [.005, -.115, .05], [.1, -.06, .058], [.115, .045, .048], [.04, .115, .055], [-.065, .1, .057], [-.13, .03, .042]];   // x, y, radius
export function shard(x, y, o) {
  const skin = Math.hypot(x, y) - .2 - .014 * Math.sin(5 * Math.atan2(y, x) + 1);
  if (!cover(o, skin)) return;
  o.h = .04 + swell(skin, .05, .05); col(o, .07, .1, .28, .15, .2); glowIn(o, LILAC, .16);
  for (const [bx, by, r] of BUBBLES) {
    const d = Math.hypot(x - bx, y - by), h = .06 + 1.05 * Math.sqrt(Math.max(0, r * r - d * d));
    if (d >= r || h <= o.h) continue;
    o.h = h; col(o, .3, .16, .4, .1, .14);
    glowIn(o, LILAC, .2 + .35 * (d / r) ** 3 + .6 * soft(Math.hypot(x - bx - .012, y - by - .014), .42 * r));
  }
}
