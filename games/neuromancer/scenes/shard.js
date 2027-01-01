/* Icebreaker: what the themes' shards share (README 12.2). Each theme has one of its own, a thing out of its world that the player wins:
   scenes/<theme>/shard.js gives it as a part (kit.js), and shardPictures makes what board.js draws it with. */
import {coverAt, frac, quarters, makeMap, shadowOf} from './kit.js';

const RES = 200, SIZE = .62;   // points a cell, and the picture's width and height in cells: a shard stays within .3 of the tile's middle
export const cover = coverAt(RES);

/* A theme's entry in PARTS: its shard in the theme's own light, for each quarter turn, and the soft dark under it. */
export const shardPictures = (shard, env) => function* (pics) {
  const m = yield* makeMap(RES, SIZE, SIZE, shard, {dirt: .3});
  yield* quarters(pics, 'shard', m, env);
  pics.shardShadow = yield* shadowOf(m);
};
/* Light from inside a shard: colour c in bytes, k strong, pale where it is strongest. */
export const glowIn = (o, [r, g, b], k) => {
  const lit = v => 1.5 * k * (v / 255) ** 2 + .9 * k ** 4;
  o.er = lit(r); o.eg = lit(g); o.eb = lit(b);
};
export const unlit = o => { o.er = o.eg = o.eb = 0; };
/* A point as a shard sees it that lies aslant, from the bottom left to the top right: along it, and across. */
export const aslant = (x, y) => [(x - y) * .7071, (x + y) * .7071];
/* How far a point is from the middle of its own field in a pattern `step` wide. */
export const field = (v, step) => (frac(v / step + .5) - .5) * step;
