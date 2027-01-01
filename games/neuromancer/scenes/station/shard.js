/* Station's shard: a small probe: a body in gold foil, two wings of solar cells, a lamp. A part (kit.js, makeMap) for shardPictures. */
import {col, noise, rise, sdBox, sdHex, soft, swell} from '../kit.js';
import {aslant, cover, field, glowIn} from '../shard.js';

const GREEN = [90, 255, 195], CELL = .036;
export function shard(px, py, o) {
  const [x, y] = aslant(px, py), r = Math.hypot(x, y), out = Math.abs(x) - .195, body = sdHex(x, y, .098), wing = sdBox(out, y, .062, .1, .008), arm = sdBox(out + .085, y, .03, .012);
  if (!cover(o, Math.min(body, wing, arm))) return;
  o.h = .08; col(o, .3, .32, .35, 1, .3);
  if (wing < 0) {
    o.h += rise(wing, .008, .018);
    if (wing < -.009 && Math.max(Math.abs(field(out, CELL)), Math.abs(field(y, CELL))) < .43 * CELL) col(o, .02, .05, .18, .7, .2);
  }
  if (body < 0) { o.h = .09 + rise(body, .022, .06) + .006 * noise(x * 50, y * 50, 6); col(o, .62, .42, .14, 1, .3); }
  if (r < .068) { o.h = .15 + swell(r - .068, .01, .02); col(o, .45, .48, .5, 1, .25); }
  if (r < .052) { o.h = .14 + .6 * Math.sqrt(.0035 - r * r); col(o, .02, .08, .06, .1, .08); glowIn(o, GREEN, .5 + .6 * soft(r, .028)); }
}
