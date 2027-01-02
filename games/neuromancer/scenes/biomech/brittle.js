/* Biomech's brittle tiles (README 12.14): a rim of pale bone round the plate with three spikes over its upper edge, one for every turn left,
   and the crust of a plate that has set like stone. Rim and spikes stay in place as the plate turns. Parts (kit.js, makeMap); index.js draws them. */
import {clamp, col, coverAt, makeMap, noise, paint, rise, sdBox, shade, shadowOf, sstep} from '../kit.js';
import {TURNS} from '../../sim/grid.js';

const RES = 200, cover = coverAt(RES);
const TOP = -.47, APART = .27, LONG = .33;   // the spikes: where they grow, how far from one to the next, how long
const placeOf = k => (k - (TURNS - 1) / 2) * APART;
const bone = (o, l, ro = .3) => col(o, l * 1.16, l * .84, l * .42, .1, ro);   // old and yellow, so that it stands out from the spine

/* The rim, with a knuckle for every spike, rough where one has snapped off. */
function rim(x, y, o) {
  const k = clamp(Math.round(x / APART + (TURNS - 1) / 2), 0, TURNS - 1), r = Math.hypot(x - placeOf(k), (y + .45) * 1.25);
  const ring = Math.abs(sdBox(x, y, .45, .45, .12)) - .026, e = Math.min(ring, r - .085);
  if (!cover(o, e)) return;
  o.h = .1 + rise(ring, .02, .045); bone(o, .5);
  if (ring > -.007) bone(o, .07);
  if (r >= .085) return;
  o.h = .12 + rise(r - .085, .02, .04); bone(o, r > .077 ? .07 : .42);
  if (r < .06) { const n = noise(x * 60 + 40, y * 60 + 40, 5); o.h -= .03 * n; bone(o, .1 + .12 * n, .6); }
}
/* A spike, its root at the top of its picture. */
function spike(x, y, o) {
  const t = (y + LONG / 2) / LONG, w = .088 * clamp(1 - t) ** .66, off = x - .018 * t * t, e = Math.max(Math.abs(off) - w, -t * LONG, (t - 1) * LONG);
  if (!cover(o, e)) return;
  o.h = .14 + Math.sqrt(Math.max(0, w * w - off * off)) * 1.1; bone(o, .9 - .15 * t, .24);
  if (e > -.011) bone(o, .06, .5);   // a dark edge, over any plate
  if (t < .3 && Math.abs(t * 10 % 1 - .5) < .14) { o.h -= .006; bone(o, .4, .4); }
}
/* The crust: lumps of stone that have grown in from the edge, and left the spine free. */
function stone(x, y, o) {
  const in_ = -sdBox(x, y, .475, .475, .14), n = noise(x * 9 + 30, y * 9 + 30, 11), far = .1 + .14 * n, e = Math.max(-in_, in_ - far);
  if (!cover(o, e)) return;
  const lump = noise(x * 24 + 50, y * 24 + 50, 12), l = .2 + .42 * lump;
  o.h = .08 + rise(e, .05, .07) + .05 * lump; col(o, l, l * .82, l * .56, .05, .62);
}
const veil = (x, y) => [176, 156, 118, .5 * sstep(0, -.03, sdBox(x, y, .455, .455, .18)) * (.75 + .5 * noise(x * 14 + 30, y * 14 + 30, 13))];

export const brittlePictures = env => function* (pics) {
  pics.brittleRim = yield* shade(yield* makeMap(RES, 1, 1.06, rim, {dirt: .5}), env);
  const m = yield* makeMap(RES, .34, LONG + .14, spike, {dirt: .3});
  pics.spike = yield* shade(m, env); pics.spikeShadow = yield* shadowOf(m, .8, .05);
  pics.stone = yield* shade(yield* makeMap(RES, 1, 1, stone, {dirt: .6}), env);
  pics.stoneVeil = yield* paint(RES, 1, 1, veil);
};

/* The rim and its spikes, so many of them out (a part of one while it grows); a: how much of it all still shows. They snap off from the right. */
export function putSpikes(layer, x, y, cs, out, a) {
  if (a <= 0) return;
  layer.put('brittleRim', x, y, {a});
  for (let k = 0; k < TURNS; k++) {
    const u = clamp(out - k), px = x + placeOf(k) * cs, py = y + (TOP + LONG / 2 * u) * cs;
    if (u <= 0) continue;
    layer.put('spikeShadow', px + .03 * cs, py + .045 * cs, {scale: u, a: .7 * a}); layer.put('spike', px, py, {scale: u, a});
  }
}
/* A plate that has turned to stone so far; lit: how bright its line is, which shines through. */
export function putStone(layer, x, y, far, lit) {
  if (far <= 0) return;
  const u = sstep(0, 1, far);
  layer.put('stoneVeil', x, y, {a: u * (1 - .7 * lit)}); layer.put('stone', x, y, {a: u, scale: 1.22 - .22 * u});
}
