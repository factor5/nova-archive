/* Neon city's one-way tiles (README 12.11): three chevrons of thin neon along the tube, in a dark channel so that they show on the pale
   glass and on the burning gas alike. The pictures point right; index.js draws them along the tile's line, turning with it. */
import {paint, sdSeg, soft, sstep} from '../kit.js';

const RES = 200, SIZE = .34;
/* How far along the tile's line each chevron sits, 0 to 1. */
export const CHEVRONS = [.24, .5, .76];
const edge = (x, y) => Math.min(sdSeg(x, y, -.05, -.105, .05, 0), sdSeg(x, y, .05, 0, -.05, .105));
export function* arrowPictures(pics) {
  pics.chevronDark = yield* paint(RES, SIZE, SIZE, (x, y) => [6, 4, 16, .85 * sstep(.062, .036, edge(x, y))]);
  pics.chevron = yield* paint(RES, SIZE, SIZE, (x, y) => [255, 255, 255, sstep(.03, .02, edge(x, y))]);   // tinted as it is drawn
  pics.chevronGlow = yield* paint(RES, SIZE, SIZE, (x, y) => [255, 255, 255, .6 * soft(edge(x, y), .045) * sstep(.17, .13, Math.hypot(x, y))]);
}
