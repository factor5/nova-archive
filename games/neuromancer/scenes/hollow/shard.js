/* Hollow's shard: a lump of amber that the roots have kept, a beetle in it. A part (kit.js, makeMap) for shardPictures. */
import {clamp, col, noise, sdSeg, soft, sstep, swell} from '../kit.js';
import {aslant, cover, glowIn, unlit} from '../shard.js';

const HONEY = [255, 176, 55];
const ROOTS = [[.7, .125, .026, 21], [-.75, -.13, .022, 25], [2.35, .15, .014, 28]];   // the way each runs, how far from the middle, half its width, how it winds
const LEGS = [[-.03, -.075, .062], [0, .005, .072], [.03, .075, .06]];   // from where on the beetle, to where: along it and across
/* How far outside the beetle a point is, u along it. */
function beetle(u, v) {
  let d = Math.min(Math.hypot(u / 1.5, v) - .032, Math.hypot(u - .058, v) - .02);
  for (const [from, to, far] of LEGS) d = Math.min(d, sdSeg(u, Math.abs(v), from, .02, to, far) - .0065);
  return d;
}
function rootsAt(x, y) {
  let d = 9;
  for (const [way, off, w, wind] of ROOTS) {
    const u = x * Math.cos(way) + y * Math.sin(way), v = y * Math.cos(way) - x * Math.sin(way) - off - .014 * Math.sin(u * wind);
    d = Math.min(d, Math.max(Math.abs(v) - w * sstep(.27, .1, Math.abs(u)) - .003, Math.abs(u) - .25));
  }
  return d;
}
export function shard(x, y, o) {
  const a = Math.atan2(y, x), n = noise(x * 14 + 5, y * 14 + 5, 9), r = Math.hypot(x, y * 1.08), R = .172 + .016 * Math.sin(a * 3 + .6) + .01 * Math.sin(a * 5), lump = r - R, root = rootsAt(x, y);
  if (!cover(o, Math.min(lump, root))) return;
  const top = .05 + .6 * Math.sqrt(Math.max(0, R * R - r * r));
  if (lump < 0) {
    o.h = top + .01 * n; col(o, .4, .2, .04, .05, .12);
    glowIn(o, HONEY, clamp(.3 + .2 * n + .28 * soft(Math.hypot(x - .05, y - .06), .09)) * (1 - .95 * sstep(.004, -.004, beetle(...aslant(x, y)))));
  }
  if (root < 0) { const l = .1 + .07 * n; o.h = top + swell(root, .02, .03) + .006 * noise(x * 60, y * 60, 3); col(o, l * 1.1, l * .85, l * .55, .05, .7); unlit(o); }
}
