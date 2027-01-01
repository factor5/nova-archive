/* Black glass's shard: an orb of black glass in a steel ring, light caught in it. A part (kit.js, makeMap) for shardPictures. */
import {col, soft, sstep, swell} from '../kit.js';
import {cover, glowIn} from '../shard.js';

const ICY = [110, 220, 255], R = .15;
export function shard(x, y, o) {
  const r = Math.hypot(x, y), lug = Math.max(.5 * r * Math.abs(Math.sin(2 * Math.atan2(y, x))) - .018, r - .235), ring = Math.min(r - .205, lug);
  if (!cover(o, ring)) return;
  o.h = .06 + swell(ring, .012, .03); col(o, .2, .27, .29, 1, .25);
  if (r < .172) { o.h = .06; col(o, .01, .015, .02, .3, .1); glowIn(o, ICY, .95 * soft(r - .163, .009)); }
  if (r >= R) return;
  o.h = .06 + Math.sqrt(R * R - r * r); col(o, .008, .014, .018, .1, .05);
  const arc = y - .02 + 1.4 * x * x;
  glowIn(o, ICY, .28 * soft(arc, .05) + soft(arc, .012) * sstep(.135, .07, Math.abs(x)) + .3 * sstep(.11, .15, r) * sstep(-.05, .12, y));
}
