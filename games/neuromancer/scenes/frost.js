/* Icebreaker: frost, as it spreads from a locked tile onto the one beside it (README 12.6): a board's own locked ICE that grows over the tile
   from that side. Every theme's PARTS ends with frostPictures, and board.js draws them. */
import {canvasOf, cloud, noise, paint, sstep} from './kit.js';

const SIZE = 1.04, STAGES = 6;   // the pictures' width in cells; how many there are for a side, the last one nearly the whole tile
const SIDES = 4;
const nameOf = (side, stage) => `frost:${side}:${stage}`;

/* How much of the tile frost covers at a stage, if it comes from the left: an edge that runs ahead in feathers. */
function* edgeOf(stage, res) {
  const front = -.5 + 1.08 * (stage + 1) / STAGES;
  return yield* paint(res, SIZE, SIZE, (x, y) => {
    const fingers = .34 * (cloud(x * 3 + 20, y * 9 + 20, 91, 3) - .45) + .1 * (noise(x * 14 + 20, y * 34 + 20, 92) - .5);
    return [255, 255, 255, sstep(front + .05, front - .07, x - fingers)];
  });
}
/* pieces: what the theme's locked ICE is made of, from the back to the front: [{name, x, y, rot, a}], pictures already in pics, where their
   middles lie in cells from the tile's (default there), how they are turned and how much they show. */
export const frostPictures = (res, pieces) => function* (pics) {
  const W = Math.ceil(SIZE * res), lock = canvasOf(W, W), g = lock.getContext('2d');
  g.translate(W / 2, W / 2); g.scale(res, res);
  for (const {name, x = 0, y = 0, rot = 0, a = 1} of pieces) {
    const {c, w, h} = pics[name];
    g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.drawImage(c, -w / 2, -h / 2, w, h); g.restore();
  }
  for (let stage = 0; stage < STAGES; stage++) {
    const edge = yield* edgeOf(stage, res / 2);   // soft, so half as fine is enough
    for (let side = 0; side < SIDES; side++) {
      const c = canvasOf(W, W), k = c.getContext('2d');
      k.drawImage(lock, 0, 0);
      k.globalCompositeOperation = 'destination-in';
      k.translate(W / 2, W / 2); k.rotate(side * Math.PI / 2); k.drawImage(edge.c, -W / 2, -W / 2, W, W);
      pics[nameOf(side, stage)] = {c, w: SIZE, h: SIZE};
    }
    yield;
  }
};
/* Draw it on a brush's layer, grown to u (0 to 1), from the side (dx, dy) cells away. */
export function putFrost(layer, x, y, u, dx, dy) {
  const side = dx < 0 ? 0 : dy < 0 ? 1 : dx > 0 ? 2 : 3, at = u * STAGES, stage = Math.min(STAGES - 1, Math.floor(at)), f = Math.min(1, at - stage);
  if (stage > 0) layer.put(nameOf(side, stage - 1), x, y, {a: 1 - f * f});
  layer.put(nameOf(side, stage), x, y, {a: 1 - (1 - f) ** 2});
}
