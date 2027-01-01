/* Foundry's linked tiles (README 12.9): enamelled steel in a colour nothing else in the hall has: a plate with the pair's number, and a
   corner for each corner of the tile. Parts (kit.js, makeMap); index.js draws them on both tiles of a pair. */
import {clamp, col, coverAt, quarters, makeMap, rise, sdBox, shade, shadowOf, stencil} from '../kit.js';

const RES = 200, cover = coverAt(RES);
export const TEAL = [70, 255, 225];
const enamel = (o, k = 1) => col(o, .012 * k, .44 * k, .36 * k, .25, .3);
/* The corner at the top left of a tile, its picture's middle on the corner's own. */
function corner(x, y, o) {
  const e = Math.min(sdBox(x - .05, y, .09, .034, .012), sdBox(x, y - .05, .034, .09, .012));
  if (!cover(o, e)) return;
  o.h = rise(e, .018, .05); enamel(o);
}
/* The plate: a steel rim round enamel, the number let into it. */
const plate = digit => (x, y, o) => {
  const e = Math.hypot(x, y) - .17;
  if (!cover(o, e)) return;
  o.h = rise(e, .02, .07);
  if (e > -.022) { col(o, .5, .52, .54, 1, .3); return; }
  enamel(o);
  const ink = clamp(digit(x, y));
  if (ink > 0) { o.h -= .01 * ink; col(o, .012 * (1 - ink) + .002, .44 * (1 - ink) + .004, .36 * (1 - ink) + .005, .25 * (1 - ink), .4); }
};
/* How many pairs a grid can have: a plate for each. */
export const PAIRS = [1, 2];
export const linkPictures = (font, env) => function* (pics) {
  yield* quarters(pics, 'linkCorner', yield* makeMap(RES, .32, .32, corner, {dirt: .3}), env);
  for (const k of PAIRS) {
    const m = yield* makeMap(RES, .4, .4, plate(stencil(.3, .3, g => { g.font = `700 .27px ${font}`; g.fillText(k, 0, .015); })), {dirt: .2});
    pics[`link:${k}`] = yield* shade(m, env);
    if (k === PAIRS[0]) pics.linkShadow = yield* shadowOf(m);
  }
};
