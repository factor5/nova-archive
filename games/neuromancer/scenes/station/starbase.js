/* Station's background, the station itself (README 11.8), of our own shape: a tower in a ring whose last quarter is still bare ribs, with
   solar panels below it. It is a small model in 3D, made of signed distances, looked at once from a little above and lit by the sun; so
   it has real light and shadow. Lengths are in the model's units: the ring's radius is 1. */
import {TAU, canvasOf, clamp, frac, hash, toByte} from '../kit.js';

const TILT = .36, ROLL = -.2, FAR = 2.2;               // seen from this far above its middle, leaning this much, from this far away
const SE = Math.sin(TILT), CE = Math.cos(TILT), CR = Math.cos(ROLL), SR = Math.sin(ROLL);
export const GAP = -.95, HALF_GAP = .62;               // the middle of the open quarter, and half of it, in radians round the ring
export const WIDE = 2.9, HIGH = 2.1;                   // the picture's size
const SUN = [.9, .31, .31], SUNLIGHT = [2.1, 1.72, 1.3], SEALIGHT = [.064, .176, .432];
const HULL = 1, RIBS = 2, DOME = 3, BRASS = 4, PANEL = 5;   // what a point is made of
const RIB = TAU / 48;

/* Where a point of the model is in the picture, from its middle: [x, y, how near]. */
export const seenAt = (x, y, z) => { const b = y * CE - z * SE; return [x * CR - b * SR, -(x * SR + b * CR), z * CE + y * SE]; };
/* How far round the ring angle a is from the middle of the open quarter. */
export const fromGap = a => Math.abs(Math.atan2(Math.sin(a - GAP), Math.cos(a - GAP)));

/* The distance from a point to the model; `made` is then what it is made of there. */
let made = 0;
const cylinder = (r, y, R, y0, y1, k = .012) => { const a = r - R + k, b = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + k; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - k; };
const ARMS = [0, 1, 2, 3].map(k => { const a = GAP + Math.PI + (k - 1.5) * 1.18; return [Math.cos(a), Math.sin(a)]; });
function model(x, y, z) {
  const r = Math.hypot(x, z);
  let near = 9;
  const take = (d, what) => { if (d < near) { near = d; made = what; } };
  if (r > .7 || Math.abs(y) < .2) {   // the ring: its hull, and in the open quarter only four rails and the ribs
    const a = Math.atan2(z, x), gap = fromGap(a), qx = Math.abs(r - 1) - .035, qy = Math.abs(y) - .05, wall = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - .035;
    take(Math.max(wall, (HALF_GAP - gap) * r), HULL);
    if (gap < HALF_GAP + .1) {
      take(Math.hypot(Math.abs(r - 1) - .058, Math.abs(y) - .07) - .009, RIBS);
      const f = (frac(a / RIB + .5) - .5) * RIB * r;
      take(Math.hypot(Math.max(Math.abs(wall + .012) - .008, 0), Math.max(Math.abs(f) - .007, 0)) - .003, RIBS);
    }
  }
  if (r < 1) {   // the tower and its four arms
    take(cylinder(r, y, .12, -.42, .4), HULL); take(Math.hypot(r, (y - .06) * 1.25) - .235, DOME); take(cylinder(r, y, .19, .3, .37), BRASS); take(cylinder(r, y, .055, .4, .66), HULL);
    take(cylinder(r, y, .13, .54, .59), DOME); take(cylinder(r, y, .012, .66, 1.02, .004), RIBS); take(cylinder(r, y, .16, -.4, -.34), BRASS); take(cylinder(r, y, .05, -.74, -.4), RIBS);
    for (const [c, s] of ARMS) { const u = clamp(x * c + z * s, .12, .96), q = Math.hypot(x - c * u, y, z - s * u); take(q - .021, HULL); if (Math.abs(u - .58) < .06) take(q - .04, BRASS); }
  }
  if (y < -.34) {   // the boom below, two pairs of solar panels and two tanks
    const ay = y + .6, ax = Math.abs(x), u = ay * .5 + z * .866, v = ay * .866 - z * .5;
    take(Math.hypot(ay, z) + Math.max(0, ax - 1.3) - .014, RIBS);
    for (const at of [.52, 1.04]) take(Math.max(Math.abs(ax - at) - .225, Math.abs(u) - .27, Math.abs(v) - .006) * .9, PANEL);
    take(Math.hypot(ax - .13, ay + .02, z - .06) - .095, BRASS);
  }
  return near;
}
/* A point's colour and, in a window, how bright its lamp is. */
function surface(what, x, y, z, up) {
  const ring = Math.hypot(x, z) > .7, turn = Math.atan2(z, x) / TAU;
  if (what === RIBS) return {c: [.3, .32, .36], lamp: 0};
  if (what === BRASS) return {c: [.42, .21, .07], lamp: 0};
  if (what === PANEL) return {c: Math.min(frac(x * 17), frac((y * .5 + z * .866) * 13)) < .1 ? [.3, .32, .36] : [.03, .07, .24], lamp: 0};
  let light = .72 + .4 * hash(Math.floor(turn * (ring ? 64 : 14)) + 90, Math.floor(y * 22) + 40, 5), lamp = 0;
  if (Math.abs(up) < .55) {
    const u = turn * (ring ? 150 : 44), v = frac(y * (ring ? 30 : 26) + .5), i = Math.floor(u) + 200;
    if (frac(u) < .56 && v > .3 && v < .72 && hash(i, Math.floor(y * 30 + .5) + 40, 7) < .66) lamp = .45 + .55 * hash(i, Math.floor(y * 30) + 40, 8);
  } else if (ring && frac(turn * 48) < .14) light *= .5;
  return {c: [.33 * light, .35 * light, .39 * light], lamp};
}
/* How much of the sun reaches a point, and how open it lies. */
function sunAt(x, y, z) {
  let left = 1;
  for (let s = 0, u = .03; s < 14 && u < 1.6 && left > .02; s++) { const d = model(x + SUN[0] * u, y + SUN[1] * u, z + SUN[2] * u); left = Math.min(left, 9 * d / u); u += Math.max(.03, d); }
  return clamp(left);
}

/* Two pictures, `px` points a unit: the station, and its lit windows alone. */
export function* starbasePictures(px) {
  const W = Math.ceil(px * WIDE), H = Math.ceil(px * HIGH), layers = [0, 1].map(() => { const c = canvasOf(W, H), g = c.getContext('2d'); return {c, g, im: g.createImageData(W, H)}; }), [body, lamps] = layers, d = body.im.data, l = lamps.im.data;
  for (let j = 0, i = 0; j < H; j++) {
    if (j % 8 === 7) yield;
    for (let k = 0; k < W; k++, i += 4) {
      const X = (k - W / 2) / px, Y = (H / 2 - j) / px, x = X * CR + Y * SR, b = Y * CR - X * SR;
      if (x * x / 2 + b * b / 1.15 > 1) continue;
      const oy = b * CE + FAR * SE, oz = -b * SE + FAR * CE;
      let t = 0, off = 1;
      for (let s = 0; s < 64 && t < 4.4; s++) { off = model(x, oy - SE * t, oz - CE * t); if (off < .0022) break; t += off * .92; }
      if (off >= .006) continue;
      const y = oy - SE * t, z = oz - CE * t, q = .004, here = model(x, y, z), what = made;
      let nx = model(x + q, y, z) - here, ny = model(x, y + q, z) - here, nz = model(x, y, z + q) - here;
      const long = Math.hypot(nx, ny, nz) || 1;
      nx /= long; ny /= long; nz /= long;
      const open = clamp(.35 + model(x + nx * .07, y + ny * .07, z + nz * .07) / .07 * .65), facing = nx * SUN[0] + ny * SUN[1] + nz * SUN[2], reached = sunAt(x, y, z);
      const sun = Math.max(0, facing) * reached, sea = clamp(.5 - .5 * ny) * open, rim = (1 - Math.abs(ny * SE + nz * CE)) ** 3 * reached, shine = what === PANEL || what === BRASS ? .2 * sun ** 6 : 0;
      const {c, lamp} = surface(what, x, y, z, ny);
      for (let p = 0; p < 3; p++) d[i + p] = toByte(c[p] * (sun * SUNLIGHT[p] + sea * SEALIGHT[p] + .035 * open) + (shine + .22 * rim) * SUNLIGHT[p]);
      d[i + 3] = 255 * clamp(1.25 - off / .006);
      if (lamp) { l[i] = 255; l[i + 1] = 208; l[i + 2] = 138; l[i + 3] = 255 * lamp; }
    }
  }
  return layers.map(({c, g, im}) => { g.putImageData(im, 0, 0); return {c, w: WIDE, h: HIGH}; });
}
