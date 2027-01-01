/* Coolant's shard: a sealed cartridge: a chrome nut with a window on mint fluid, full of bubbles. A part (kit.js, makeMap) for shardPictures. */
import {TAU, clamp, col, rise, sdHex, soft, sstep, swell} from '../kit.js';
import {cover, glowIn} from '../shard.js';

const MINT = [60, 255, 195], WINDOW = .13;
const BUBBLES = [[-.035, .02, .036], [.045, .05, .024], [.04, -.03, .018], [-.02, .08, .016], [-.05, -.055, .02], [.005, -.085, .012], [.088, .005, .012], [-.09, .035, .011]];   // x, y, radius
export function shard(x, y, o) {
  const r = Math.hypot(x, y), nut = sdHex(x, y, .19, TAU / 12);
  if (!cover(o, nut)) return;
  o.h = .07 + rise(nut, .02, .05); col(o, .1, .14, .2, 1, .2);
  if (r < .163) { o.h = .13 + swell(r - .163, .012, .03); col(o, .3, .38, .48, 1, .2); }
  if (r >= WINDOW) return;
  o.h = .11 + .45 * Math.sqrt(.0225 - r * r); col(o, .01, .04, .06, .1, .05);   // a flat dome of glass
  let k = .3 + .25 * sstep(WINDOW, .03, r);
  for (const [bx, by, br] of BUBBLES) { const d = Math.hypot(x - bx, y - by); k += .5 * soft(d - br, .005) - .22 * sstep(br, .5 * br, d); }
  glowIn(o, MINT, clamp(k));
}
