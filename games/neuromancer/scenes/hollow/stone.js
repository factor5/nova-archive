/* The Hollow theme's stuff: old brick and stained concrete, rust, moss and the wet on them, each laid on a map's point (kit.js, makeMap).
   Every part of the theme is made of these, in one height map, so that nothing looks laid on top (README 11.7). */
import {col, hash, lerp, noise, sdBox, sstep, swell} from '../kit.js';

export const wrap = (v, m = 1) => ((v % m) + m) % m;   // v within 0 to m, also below 0
/* Noise pulled about by more noise, so it shows no square patches; and a finer one of three sizes, for rough surfaces. */
export const warped = (x, y, s) => noise(x + 1.1 * noise(x * 1.3 + 7, y * 1.3 + 3, s + 50) + .35 * noise(x * 4, y * 4 + 5, s + 51), y + 1.1 * noise(x * 1.3 + 2, y * 1.3 + 8, s + 52) + .35 * noise(x * 4 + 6, y * 4, s + 53), s);
export const rough = (x, y, s) => .5 * warped(x * 7 + 9, y * 7 + 9, s) + .3 * noise(x * 23 + 9, y * 23 + 9, s + 1) + .2 * noise(x * 51 + 9, y * 51 + 9, s + 2);

/* The colour of o times k: one number, or one each for red, green and blue. */
export const dim = (o, r, g = r, b = r) => { o.r *= r; o.g *= g; o.b *= b; };
/* The colour of o on its way to r, g, b. */
export const blend = (o, r, g, b, k) => { o.r = lerp(o.r, r, k); o.g = lerp(o.g, g, k); o.b = lerp(o.b, b, k); };

/* Old iron: dark where it still holds, orange-brown where it does not, with pits. l: how light. */
export function rust(o, x, y, l = 1, seed = 20) {
  const n = rough(x + 5, y + 5, seed), k = sstep(.3, .72, n), pit = .6 * sstep(.62, .8, noise(x * 31 + 9, y * 31 + 9, seed + 5));
  col(o, l * lerp(.075, .3, k), l * lerp(.064, .125, k), l * lerp(.06, .045, k), lerp(.85, .15, k), lerp(.3, .6, k));
  o.h += .008 * k * n - .009 * pit;
  dim(o, 1 - .5 * pit, 1 - .5 * pit, 1 - .4 * pit);
}
/* Moss over what is there, k 0 to 1. */
export function moss(o, x, y, k) {
  if (k <= 0) return;
  const n = noise(x * 44 + 9, y * 44 + 9, 31), l = .012 + .042 * n;
  blend(o, l * .8, l * 1.45, l * .42, k);
  o.m *= 1 - k; o.ro = lerp(o.ro, .75, k); o.h += k * (.016 + .03 * n);
}
export function wet(o, k) { dim(o, 1 - .45 * k, 1 - .35 * k, 1 - .3 * k); o.ro = lerp(o.ro, .14, k); o.m = lerp(o.m, .3, k); }

export function bricks(o, x, y) {
  const row = Math.floor(y * 4 + 40), shift = row % 2 ? .25 : 0, id = hash(row, Math.floor((x + shift) * 2 + 20), 41), n = rough(x, y, 43), gone = sstep(.62, .7, warped(x * 3 + 5, y * 3 + 5, 44));
  const e = sdBox(wrap(x + shift, .5) - .25, wrap(y, .25) - .125, .238, .113, .035) + .016 * (n - .5) + .03 * gone;
  if (e > 0) { col(o, .016, .017, .014, .05, .7); o.h = -.03 + .01 * n; return; }   // the joints
  const k = .028 + .04 * n + .02 * id;
  col(o, k * 1.16, k * .86, k * .72, .05, .5); o.h = -.03 + swell(e, .035, .032 - .02 * gone) + .016 * n + .01 * (id - .5);
}
/* Cast concrete, with cracks, and stains running down it. l: how light. */
export function concrete(o, x, y, l = 1) {
  const n = rough(x + 3, y + 3, 45), big = warped(x * 1.9 + 9, y * 1.9 + 9, 46), run = noise(x * 13 + 9, y * 1.6 + 9, 47), pit = .6 * sstep(.72, .9, warped(x * 15 + 9, y * 15 + 9, 48));
  const crack = big > .45 ? sstep(.012, .002, Math.abs(warped(x * 1.7 + 30, y * 1.7 + 30, 49) - .5)) * sstep(.45, .6, big) : 0;
  const k = l * (.034 + .034 * n + .03 * big) * (1 - .45 * sstep(.5, .75, run)) * (1 - .6 * crack) * (1 - .4 * pit);
  o.h = .012 * n - .012 * pit - .02 * crack; col(o, k, k * 1.02, k * .84, .05, .55);
}
/* How far a slab's worn edge is, below 0 inside; and how far a point is from the tile's side. */
export const sideOf = (x, y) => .5 - Math.max(Math.abs(x), Math.abs(y));
export function slabEdge(x, y) {
  const worn = sstep(.1, 0, sideOf(x, y));
  return sdBox(x, y, .494, .494, .045) + (worn ? .02 * (warped(x * 5 + 9, y * 5 + 9, 54) - .5) * worn : 0);
}
/* Its rounded-off rim, taken from the height. */
export const wornRim = (o, e) => { o.h -= .1 * sstep(-.05, 0, e) ** 2; };
/* A hole broken into the wall: how far its rim is from the middle, in the direction a. */
export const holeRim = (a, s) => .405 + .05 * Math.cos(a * 3 + s) + .035 * Math.cos(a * 5 + 2 * s) + .1 * (noise(Math.cos(a) * 3 + 9 + s, Math.sin(a) * 3 + 9, 63) - .5) + .03 * (noise(Math.cos(a) * 11 + 20, Math.sin(a) * 11 + 20 + s, 64) - .5);
