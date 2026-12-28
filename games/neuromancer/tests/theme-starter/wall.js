/* The Starter theme's background: a wall of soft light and dark, made once for each shape of play area, then coloured for how deep the
   run is, blue at grid 1 to violet at grid 13 (README 11.3). */
import {noise, paint, tint} from '../../scenes/kit.js';

const UNIT = 100;   // CSS pixels: the lengths here are in these

export function* wallPicture(W, H) {
  return (yield* paint(48, W / UNIT, H / UNIT, (x, y) => { const v = 26 + 46 * noise(x * .9 + 20, y * .5 + 20, 5) + 16 * noise(x * 3 + 40, y * 2 + 40, 6); return [v * .7, v * .85, v * 1.3, 1]; })).c;
}
/* depth: 0 at grid 1 to 1 at grid 13. */
export const deepened = (c, depth) => tint(c, `hsl(${215 + 55 * depth} 70% 45%)`, .85);
