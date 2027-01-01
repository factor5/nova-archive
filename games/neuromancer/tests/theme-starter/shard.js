/* The starter's shard: a grey stud with a pale lamp in it. A part (kit.js, makeMap) for shardPictures. */
import {col, soft, swell} from '../../scenes/kit.js';
import {cover, glowIn} from '../../scenes/shard.js';

const LAMP = [255, 210, 120];
export function shard(x, y, o) {
  const r = Math.hypot(x, y);
  if (!cover(o, r - .18)) return;
  o.h = .06 + swell(r - .18, .03, .06); col(o, .3, .32, .35, 1, .3);
  if (r < .12) { o.h = .1; col(o, .05, .04, .03, .1, .1); glowIn(o, LAMP, .3 + .6 * soft(r, .07)); }
}
