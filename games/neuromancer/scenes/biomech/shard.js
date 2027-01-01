/* Biomech's shard: a pearl held by claws of bone. A part (kit.js, makeMap) for shardPictures. */
import {TAU, col, soft, sstep, swell} from '../kit.js';
import {cover, glowIn, unlit} from '../shard.js';

const COLD = [95, 160, 255], R = .135, CLAWS = 6;
const bone = (o, l) => col(o, l * 1.1, l * .9, l * .66, .12, .34);
export function shard(x, y, o) {
  const r = Math.hypot(x, y), a = Math.atan2(y, x), own = a - Math.round(a / TAU * CLAWS) * TAU / CLAWS;   // from the middle of the nearest claw
  const wide = .034 * sstep(.05, .16, r) * sstep(.245, .2, r) + .004, claw = Math.max(r * Math.abs(Math.sin(own - 1.65 * (r - .1))) - wide, .062 - r, r - .235), ring = Math.abs(r - .19) - .03;
  if (!cover(o, Math.min(claw, ring, r - R))) return;
  if (ring < 0) { o.h = .05 + swell(ring, .03, .05); bone(o, .16); }
  if (r < R) { o.h = .05 + Math.sqrt(R * R - r * r); col(o, .2, .35, .55, .1, .1); glowIn(o, COLD, .36 + .5 * soft(Math.hypot(x - .03, y - .035), .07)); }
  if (claw < 0) { o.h = .1 + 1.1 * Math.sqrt(.0225 - Math.min(r, .15) ** 2) + swell(claw, .026, .035); bone(o, .4); unlit(o); }
}
