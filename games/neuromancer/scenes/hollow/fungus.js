/* The Hollow theme's ghost fungus: wavy fans on a short foot, in rows one before the other; gills on the open side, a tan lip curling over.
   Fans that all point outwards look like a flower, so those of a clump all stand up. */
import {TAU, clamp, col, lerp, noise, paint, sstep} from '../kit.js';
import {slabEdge, wrap} from './stone.js';

/* A fan with its foot at x, y, opening towards deg degrees, R long, `tier` high; cap: seen from above, all lip and no gills. */
const fan = (x, y, deg, R, tier, cap = false) => ({x, y, a: deg * Math.PI / 180, R, tier, cap});

/* Where patches grow on a slab, for each kind of line and each of its three slabs: in the corners its pipe leaves free. The second slab has none. */
function patch(x, y, deg, k) {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), at = (u, v, d, R, tier) => fan(x + (u * c - v * s) * k, y + (u * s + v * c) * k, deg + d, R * k, tier);
  return [at(.05, .03, 14, .19, 0), at(.03, -.05, -24, .18, .012), at(-.02, .07, 44, .15, .035), at(-.02, -.01, -6, .15, .05), at(-.05, -.08, -48, .12, .055)];
}
export const PATCHES = {
  I: [patch(.455, .3, 200, 1.05), null, patch(-.45, -.26, 20, .8)],
  L: [patch(-.42, .43, -45, 1.35), null, patch(.44, -.44, 135, .72)],
  T: [patch(-.455, -.06, 0, 1.1), null, patch(.43, .43, 225, .8)],
};
/* What grows in a black hole: fans from every side of it, leaning in and up; two kinds, the second mirrored. */
export const NESTS = [1, -1].map(m => {
  const f = (x, y, deg, R, tier, cap) => fan(x * m, y, m > 0 ? deg : 180 - deg, R, tier - .1, cap);
  return [f(-.27, -.03, -20, .2, 0), f(-.3, .1, -34, .22, .03), f(.29, 0, -165, .19, 0), f(.02, .16, -84, .27, .02), f(-.12, .2, -112, .25, .05), f(.17, .17, -62, .25, .045),
    f(.29, .15, -140, .19, .075), f(-.2, .27, -118, .2, .1), f(.04, .27, -92, .21, .11), f(.18, .29, -66, .17, .13), f(-.07, .32, -100, .14, .15), f(-.26, .25, -60, .12, .15, true)];
});
/* The core: one great clump. */
export const CLUMP = [fan(-.07, .08, -108, .36, -.03), fan(.1, .06, -68, .34, -.025), fan(-.17, .16, -130, .3, .02), fan(.2, .15, -46, .27, .02), fan(.02, .16, -88, .29, .03), fan(-.2, .28, -142, .26, .07),
  fan(.12, .24, -72, .24, .075), fan(-.07, .29, -106, .26, .085), fan(.24, .28, -38, .2, .1), fan(.05, .34, -84, .2, .125), fan(-.17, .36, -128, .17, .14), fan(.17, .37, -58, .16, .15), fan(.29, .2, -70, .13, .12, true)];
/* Locked ICE: a dead clump on each corner of the slab; a, b: which corner. */
export const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
  const deg = Math.atan2(-b, -a) * 180 / Math.PI, f = (d, R, tier) => fan(a * .47, b * .47, deg + d, R, tier);
  return {a, b, fans: [f(-30, .36, 0), f(29, .37, .01), f(3, .36, .03), f(-24, .26, .07), f(22, .25, .085), f(-2, .17, .12)]};
});

/* The fan on top at a point, in ON: h height, f how far out along it (0 foot to 1 lip), gill and lip 0 to 1, cap; false where there is
   none. e: how far the nearest edge is, below 0 inside. */
export const ON = {h: 0, f: 0, gill: 0, lip: 0, cap: false, e: 9};
export function fansAt(fans, x, y) {
  let top = -9;
  ON.e = 9;
  for (let i = 0; i < fans.length; i++) {
    const p = fans[i], u = x - p.x, v = y - p.y, r = Math.hypot(u, v);
    if (r > p.R * 1.25) continue;
    const w = wrap(Math.atan2(v, u) - p.a + Math.PI, TAU) - Math.PI, open = Math.cos(w * .8);
    if (open <= .05) continue;
    const s = i * 1.7 + p.R * 40, end = p.R * open ** .42 * (1 + .1 * Math.sin(w * 1.7 + s) + .06 * Math.cos(w * 4.6 + s) + .022 * Math.cos(w * 11 + s * 2));
    ON.e = Math.min(ON.e, r - end);
    if (r > end) continue;
    const f = r / end, h = p.tier + p.R * (.5 * f ** 1.5 + .17 * Math.sin(w * 3.3 + s) * f * f - .1 * sstep(.88, 1, f) ** 2);
    if (h <= top) continue;
    const gills = Math.max(16, 90 * p.R + 8), gill = .5 + .5 * Math.cos(w * gills + 1.5 * Math.sin(f * 5 + s) + (f > .5 ? .9 * Math.sin(w * gills * .5) : 0)), lip = sstep(.8, .99, f + .1 * Math.sin(w * 2.3 + s * 1.3));
    top = h;
    ON.h = h + (p.cap ? .004 * gill * f : .007 * gill * (1 - lip)); ON.f = f; ON.gill = gill; ON.lip = p.cap ? 1 : lip; ON.cap = p.cap;
  }
  return top > -9;
}
/* The skin of the fan in ON, unlit: tan and brown above, cream and dull between the gills; dead: hard and bleached. */
export function skin(o, x, y, dead = false) {
  const n = noise(x * 21 + 9, y * 21 + 9, 61), {f, gill, lip} = ON, foot = sstep(0, .3, f);
  o.h = ON.h + .004 * n;
  if (dead) { const k = (.15 + .11 * n + .05 * gill) * (.4 + .6 * foot) * (1 + .15 * lip); col(o, k * 1.06, k * .95, k * .76, .04, .6); return; }
  const tan = (.075 + .07 * n) * (1 - .55 * sstep(.9, 1, f)), cream = (.045 + .06 * gill) * (.3 + .7 * foot);
  col(o, lerp(cream, tan * 1.25, lip), lerp(cream * .98, tan * .82, lip), lerp(cream * .66, tan * .5, lip), .05, lerp(.45, .34, lip));
}
/* The same alight: the light sits deep between the gills and fades towards the lip, which stays dark in front of it. Green, or red. */
export function gillLight(red = false) {
  const {f, gill, lip, cap} = ON, k = cap ? 0 : clamp((1.16 - f) ** 1.25 * (.62 + .5 * gill) * sstep(-.1, .22, f)) * (1 - .85 * lip), a = .96 * sstep(0, .5, k);
  return red ? [lerp(40, 255, sstep(0, .62, k)), lerp(0, 150, k ** 2.8), lerp(0, 60, k ** 3), a] : [lerp(4, 190, k ** 2.2), lerp(50, 255, sstep(0, .66, k)), lerp(6, 84, k ** 2), a];
}
/* A clump as a part of its own, and its light alone. A dead one ends where its slab does. */
export const clumpOf = (fans, res, dead = false) => (x, y, o) => {
  if (!fansAt(fans, x, y)) { o.a = 0; return; }
  o.a = clamp(-ON.e * res);
  skin(o, x, y, dead);
  if (dead) { const e = slabEdge(x, y) + .006; o.a = Math.min(o.a, clamp(-e * res)); o.h -= .09 * sstep(-.06, 0, e) ** 2; }
};
export function* clumpLight(fans, res, red = false) {
  return yield* paint(res, 1, 1, (x, y) => { if (!fansAt(fans, x, y)) return [0, 0, 0, 0]; const c = gillLight(red); c[3] *= clamp(-ON.e * res); return c; });
}
