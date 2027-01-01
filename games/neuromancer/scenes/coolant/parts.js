/* Coolant's parts, as height maps for the kit (scenes/kit.js, makeMap): tanks of dark liquid with a coil on the floor, the clear hose in
   each (hose.js), crystals of frozen coolant, a pump with an impeller, a glass barrel with a piston, a core in a glass sphere. Each fills
   in one point (x, y) of a part, lengths in cells; an edge is smoothed over one point of the map, so a part is made for one RES. Then the
   pictures made from them, a few a step (PARTS). Black on black shows only by what it reflects: few strong lights in env, and the metal
   nearly black. */
import {TAU, bell, clamp, col, coverAt, frac, lamplight, lampOn, lerp, makeMap, noise, paint, quarters, sdBox, sdHex, shade, shadowOf, soft, softened, sstep, swell, wireAt} from '../kit.js';
import {brushPictures, veilGreys} from '../brush.js';
import {frostPictures} from '../frost.js';
import {shardPictures} from '../shard.js';
import {shard} from './shard.js';
import {FITTING, HUB, TUBE, find} from './hose.js';

export const RES = 200;   // points a cell the parts are made at
const LOW = 116;          // the same for those only seen moving, or as soft light
export const LIVE = [70, 170, 255], PALE = [214, 242, 255], BLUE = [40, 120, 255], RED = [255, 18, 22];   // as bytes
export const FONT = '"Avenir Next Condensed","Roboto Condensed","Arial Narrow",system-ui,sans-serif';
export const VANES = 5, VANE_STEPS = 6;    // the impeller's blades, and its pictures from one blade to the next
export const BARREL = .185;                // half as wide as the glass barrel
export const TANKS = ['coil', 'radiator']; // what lies on a tank's floor
const LIVE_LIGHT = [.1, .5, 1.5];          // light on metal
const WINDOW = .088;                       // the manifold's window

/* A dark pump room: one long cold lamp above, a blue strip on the right, a deep blue floor. */
export function env(rx, ry, ro, out) {
  const w = .06 + ro * .42, k = 1 - .5 * ro, base = .035 + .1 * clamp(.3 - ry * .7);
  const A = 2.5 * k * bell((ry + .48 + rx * .25) / w), B = 1.4 * k * bell((rx - .55 + ry * .2) / w), C = .8 * k * bell((ry - .62) / (w * 1.5));
  out[0] = base * .4 + A * .74 + B * .07 + C * .03; out[1] = base * .75 + A * .9 + B * .4 + C * .22; out[2] = base * 1.6 + A * 1.1 + B * 1.3 + C * .85;
}

/* ---- materials and shapes ---- */
export const chrome = (o, l = .1, ro = .16) => col(o, l * .6, l * .74, l, 1, ro);
const cover = coverAt(RES);
/* The height of a hex nut across a hose, `a` from its middle: flat on top, two slanted sides from `flat` on. */
const nut = (a, flat, top = .08, slope = .7) => Math.min(top, top - (a - flat) * slope);
/* The chrome star that shows between the round corners of four tiles. */
function corner(x, y, o) {
  const s = 1 - Math.abs(x) - Math.abs(y);
  o.h = -.02; chrome(o, .02, .4);
  if (s < .1) { o.h = .02 + swell(s - .1, .05, .05); chrome(o, .16, .2); }
}
const tileEdge = (x, y) => sdBox(x, y, .488, .488, .14);

/* ---- the hose ---- */
const wire = (along, u) => (.5 + .5 * Math.cos(TAU * along / .082 + u * 1.3)) ** 2;   // a wire wound in the clear wall: 1 on it
const hoseOf = kind => (x, y, o) => {
  const {across, along} = find(kind, x, y), a = Math.abs(across), end = .5 - Math.max(Math.abs(x), Math.abs(y)), r = Math.hypot(x, y);
  if (end < .15) {   // the fitting: a hex nut, a collar and a black seal
    const hex = end > .035 && end < .125, w = hex ? .13 : .108;
    if (!cover(o, a - w)) return;
    if (hex) { o.h = .12 + nut(a, .062, .085, .75) - .012 * sstep(.012, 0, Math.min(end - .035, .125 - end)); chrome(o, .34, .16); }
    else { o.h = .1 + Math.sqrt(Math.max(0, w * w - a * a)) * .7; chrome(o, end < .035 ? .2 : .05, .2); }
    return;
  }
  if (kind === 'T' && r < HUB) {   // the manifold, a ring of bolts and a window
    o.h = .13 + swell(r - HUB, .05, .07) - (r > .11 && Math.abs(frac((Math.atan2(y, x) + .52) / TAU * 6) - .5) < .07 ? .02 : 0); chrome(o, .3, .16);
    if (r < WINDOW) { o.h = .17 + .4 * Math.sqrt(.09 ** 2 - r * r); col(o, .1, .17, .3, .6, .08); lampOn(o, BLUE, .1 + .12 * sstep(.05, WINDOW, r)); }
    return;
  }
  if (!cover(o, a - TUBE)) return;
  const u = clamp(a / TUBE), edge = sstep(.58, .98, u), c = wire(along, across / TUBE), l = .2 + .17 * c;
  o.h = .1 + TUBE * Math.sqrt(1 - u * u) + .003 * c; col(o, l * .58, l * .86, l * 1.25, .7, .1); lampOn(o, [80, 150, 240], .05 + .26 * edge + .06 * c * (1 - edge));
  o.a = Math.min(o.a, .58 + .4 * Math.max(edge, c * .6));
};
/* The live liquid's colour, u from its middle (0) to the wall (1): white, then blue. */
const liquid = u => { const k = clamp(1 - u * u); return [lerp(6, 236, k ** 2.2), lerp(84, 250, k ** 1.15), 255]; };
/* The liquid in the hose, and in the manifold's window. */
const filled = kind => (x, y) => {
  const {across, along} = find(kind, x, y), end = .5 - Math.max(Math.abs(x), Math.abs(y)), r = Math.hypot(x, y);
  if (kind === 'T' && r < HUB) return [...liquid(clamp(r / .1)), .5 - (r - WINDOW + .002) * RES];
  const u = across / TUBE;
  return [...liquid(clamp(Math.abs(u) + .16 * wire(along, u))), end < FITTING + .005 ? 0 : .5 - (Math.abs(across) - TUBE) * RES];
};
/* The same hose deep down in the tank: soft and blue. */
function sunken(pic) {
  const c = softened(pic.c, 8), g = c.getContext('2d');
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(120,196,255,.62)'; g.fillRect(0, 0, c.width, c.height);
  return {...pic, c};
}
/* The quick coupling that closes over two nuts, for a line that runs left to right; and the light in its window. */
function sleeve(x, y, o) {
  const ax = Math.abs(x), ay = Math.abs(y), e = sdBox(x, y, .075, .15, .03);
  if (!cover(o, e)) return;
  o.h = .15 + nut(ay, .085, .09, .95) - .012 * sstep(.012, 0, -e); chrome(o, .3, .15);
  if (Math.abs(ax - .046) < .008) { o.h -= .014; chrome(o, .05, .3); }
  if (ax < .027 && ay < .1) { o.h -= .012; col(o, .02, .05, .1, .2, .1); lampOn(o, BLUE, .14); }
}
const sleeveLit = (x, y) => [...liquid(clamp(Math.abs(y) / .105)), .5 - sdBox(x, y, .027, .1, .01) * RES];

/* ---- the tank: a chrome rim, a coil on its floor, dark liquid over it ---- */
const RIM = .432, LANE = .137;   // where the rim ends, and between two lanes of the radiator
const liquidEdge = (x, y) => sdBox(x, y, RIM, RIM, .1);
/* The distance from the coil's middle line: a spiral, or a pipe that runs to and fro. */
function coilAt(tank, x, y) {
  if (tank === 'coil') {
    const r = Math.hypot(x, y);
    return r > .37 ? 9 : Math.abs(frac(r / .1 + Math.atan2(y, x) / TAU) - .5) * .1;
  }
  const lane = Math.abs(y - (Math.floor(y / LANE) + .5) * LANE);
  if (Math.abs(x) < .2) return lane;
  const j = Math.round(y / LANE), side = j % 2 ? 1 : -1;   // the nearest turn, left and right by turns
  return x * side > 0 ? Math.abs(Math.hypot(Math.abs(x) - .2, y - j * LANE) - LANE / 2) : Math.hypot(Math.abs(x) - .2, lane);
}
const tankOf = tank => (x, y, o) => {
  const i = liquidEdge(x, y);
  if (tileEdge(x, y) > 0) { corner(x, y, o); return; }
  if (i > 0) { o.h = .05 + .055 * Math.sin(clamp(i / (.488 - RIM)) * Math.PI) ** .7; chrome(o, .11, .16); return; }
  const d = coilAt(tank, x, y) - .038, on = d < 0, l = on ? .16 : .012, n = noise(x * 3 + 9, y * 3 + 9 + 7 * TANKS.indexOf(tank), 3), rim = sstep(-.075, 0, i);
  o.h = -.04 - .05 * sstep(0, -.2, i) + (on ? swell(d, .038, .04) : 0); col(o, l * .1, l * .36, l * 1.05, .85, .3); lampOn(o, [8, 54, 170], .02 + .035 * n + .15 * rim * rim + (on ? .03 : 0));
};
/* What lies over a hose that has sunk: the liquid's skin with the lamp's soft reflection. */
function skin(x, y) {
  const w = .03 * Math.sin(y * 17 + x * 6), s = x + y * .55 + w, k = bell((s + .2) / .085) * .5 + bell((s - .02) / .035) * .3;
  return [lerp(8, 170, k), lerp(44, 215, k), lerp(120, 255, k), sstep(0, -.03, liquidEdge(x, y)) * (.3 + .4 * k)];
}
/* A ripple: a low round wave, light on the side that faces the lamp and dark on the other. */
function ripple(x, y) {
  const r = Math.hypot(x, y), d = (r - .4) / .085, facing = -(x * .6 + y * .8) / (r + 1e-6), s = clamp(.72 + .5 * facing * Math.sign(-d) * Math.min(1, Math.abs(d) * 1.6));
  return [lerp(2, 200, s), lerp(18, 235, s), lerp(60, 255, s), Math.exp(-d * d) * .62];
}
function bubble(x, y) {
  const r = Math.hypot(x, y) / .13, rim = sstep(.45, .95, r), hi = sstep(1, .2, Math.hypot(x + .045, y + .05) / .045), k = Math.max(rim, hi);
  return [lerp(150, 255, k), lerp(210, 255, k), 255, sstep(1, .9, r) * clamp(.12 + .8 * rim * rim + hi)];
}

/* ---- locked ICE: crystals of frozen coolant, grown in from a corner over the hose, and the rime round them ---- */
export const SPIKES = [[-.5, -.2, .06, .17, .04], [-.21, -.5, 1.5, .2, .042], [-.5, -.29, .2, .29, .05], [-.31, -.5, 1.33, .25, .048], [-.5, -.42, .42, .35, .056], [-.41, -.5, 1.12, .4, .056], [-.5, -.5, .8, .52, .068]];   // root x, y, way, length, half its width
const SHINE = [.75, .95, 1.1, .8, .9, 1.15, 1];
/* All that grow in the top left corner, or only one. Each has a ridge along it: flat, it would look like a leaf. */
const spikesOf = (only = null, res = RES) => (x, y, o) => {
  let top = -9, most = 0;
  SPIKES.forEach(([px, py, way, long, wide], k) => {
    if (only !== null && k !== only) return;
    const c = Math.cos(way), s = Math.sin(way), u = (x - px) * c + (y - py) * s, v = (y - py) * c - (x - px) * s, t = u / long;
    if (u < -.03 || u > long) return;
    const half = wide * clamp((long - u) / (wide * 2.4)), part = .5 - (Math.abs(v) - half * (1.12 - .3 * t)) * res, h = .2 + .012 * k + 1.35 * (half - Math.abs(v - .3 * half));
    if (part <= 0) return;
    most = Math.max(most, part);
    if (h <= top) return;
    const f = noise(x * 11, y * 11, 7), hi = v > .3 * half ? .55 : 1, l = SHINE[k] * hi;
    top = h; o.h = h; o.a = .97 - .12 * t; col(o, (.1 + .16 * f) * l, (.3 + .2 * f) * l, .78 * l, .45, .1); lampOn(o, [90, 170, 255], (.04 + .3 * (1 - t) ** 2 + .12 * f) * hi + .1 * t);
  });
  o.a = top > -9 ? Math.min(most, o.a) * clamp(.5 - sdBox(x, y, .49, .49, .13) * res) : 0;
};
function rime(x, y) {
  const e = tileEdge(x, y), f = .6 * noise(x * 7 + 30, y * 7 + 30, 7) + .4 * noise(x * 19 + 30, y * 19 + 30, 8);
  return [lerp(84, 214, f), lerp(160, 240, f), 255, sstep(.004, -.01, e) * clamp(.1 + .22 * f + .45 * sstep(-.4, 0, e) * (.3 + f))];
}
/* The cracks a hold drives through it. */
function cracks(x, y) {
  const r = Math.hypot(x, y), a = Math.atan2(y, x) + (noise(x * 5 + 60, y * 5 + 60, 9) - .5) * 1.2, d = Math.abs(frac(a / TAU * 7) - .5) * TAU / 7 * r;
  return [235, 248, 255, sstep(.5, .42, Math.max(Math.abs(x), Math.abs(y))) * (.95 * soft(d, .004 + .016 * r) + .28 * soft(d, .035))];
}

/* ---- black ICE: a pump. A snail-shell housing, and an impeller that turns in red light ---- */
const BORE = .262;
function housing(x, y, o) {
  const ax = Math.abs(x), ay = Math.abs(y), r = Math.hypot(x, y), a = Math.atan2(y, x) / TAU, shell = Math.min(r - .34 - .095 * frac(a + .25), Math.max(sdBox(x + .315, y + .27, .115, .25, .02), .3 - r));
  if (tileEdge(x, y) > 0) { corner(x, y, o); return; }
  chrome(o, .035, .3);
  if (Math.hypot(ax - .4, ay - .4) < .04) { o.h = .05; chrome(o, .2, .2); }
  if (shell < 0) { o.h = swell(shell, .1, .16); chrome(o, .085, .15); }
  if (r < BORE + .045) {
    o.h = .17 + .02 * Math.sin(clamp((BORE + .045 - r) / .045) * Math.PI) + (Math.abs(frac(a * 10) - .5) < .13 && Math.abs(r - BORE - .022) < .012 ? .012 : 0);
    col(o, .3, .1, .11, 1, .16);
  }
  if (r < BORE) { const g = .28 + .85 * sstep(.05, BORE, r); o.h = -.06; col(o, .12, 0, .004, .2, .4); o.er = g; o.eg = .012 * g; o.eb = .02 * g; }
}
/* The impeller, k steps on its way from one blade to the next. */
const vanesOf = k => (x, y, o) => {
  const r = Math.hypot(x, y), blade = TAU / VANES, t = frac((Math.atan2(y, x) - k * blade / VANE_STEPS) / blade + r * 2.7) - .5;
  const e = Math.min(Math.max((Math.abs(t) * blade * Math.max(r, .05) - .03 - .05 * (1 - r / BORE)) * .75, r - BORE + .016), r - .085);
  if (!cover(o, e)) return;
  o.h = .02 + swell(e, .035, .05); col(o, .055, .02, .024, 1, .2);
  if (r < .085) { o.h = .07 + swell(r - .085, .06, .06); col(o, .16, .03, .035, 1, .16); }
  if (r < .03) lampOn(o, RED, 1.1);
};
/* The glass over it. */
function port(x, y) {
  const r = Math.hypot(x, y) / BORE, k = bell((x + y * .6 + .13) / .05) * .5;
  return [255, lerp(60, 225, k), lerp(60, 225, k), sstep(1, .97, r) * (.42 * k + .1 * sstep(.8, 1, r))];
}

/* ---- the entry point: a glass barrel between two black caps, its outlet to the right, and the piston in it ---- */
function barrel(x, y, o) {
  const ax = Math.abs(x), ay = Math.abs(y), cap = sdBox(x, ay - .355, .265, .085, .035), out = sdBox(x - .24, y, .09, .118, .02), rod = Math.max(ay - .3, Math.abs(ax - .232) - .02);
  if (!cover(o, Math.min(cap, out, rod))) return;
  if (cap < 0) { const groove = Math.abs(ay - .355) < .012; o.h = .16 + swell(cap, .07, .12) - (groove ? .014 : 0); if (groove) chrome(o, .04, .3); else chrome(o, .16, .15); }
  else if (out < 0) { o.h = .16 + nut(ay, .06); chrome(o, .28, .16); }
  else { o.h = .1 + Math.sqrt(Math.max(0, .02 ** 2 - (ax - .232) ** 2)); chrome(o, .3, .15); }
}
function barrelGlass(x, y) {
  const u = x / BARREL, hi = bell((u + .5) / .13), lo = bell((u - .62) / .09) * .5;
  if (Math.abs(u) > 1) return [0, 0, 0, 0];
  return [lerp(90, 235, hi + lo), lerp(150, 248, hi + lo), 255, clamp(.5 * sstep(.7, 1, Math.abs(u)) + .75 * hi + .5 * lo) * sstep(.28, .25, Math.abs(y))];
}
function piston(x, y, o) {
  const u = x / BARREL;
  if (!cover(o, sdBox(x, y, BARREL - .01, .045, .012))) return;
  o.h = .1 * Math.sqrt(Math.max(0, 1 - u * u)); chrome(o, Math.abs(y) < .012 ? .03 : .34, .18);
}
/* The liquid under the piston, from side to side; it is stretched to its height. */
const column = x => { const k = 1 - Math.abs(x) / BARREL; return [lerp(lerp(6, 58, clamp(k * 2)), 226, clamp(k * 2 - 1)), lerp(lerp(72, 168, clamp(k * 2)), 247, clamp(k * 2 - 1)), lerp(216, 255, clamp(k * 2)), 1]; };

/* ---- the core: six-sided plates in a glass sphere, held by a ring and four grips ---- */
const BALL = .302, PLATES = .165;
function cradle(x, y, o) {
  const r = Math.hypot(x, y), ay = Math.abs(y), t = frac(Math.atan2(y, x) / TAU * 4) - .5, ring = Math.abs(r - .335) - .035, grip = Math.max(Math.abs(t) * TAU / 4 * r - .075, r - .43, .268 - r), pipe = Math.max(ay - .118, x + .3, -x - .42);
  o.pd = r;
  if (!cover(o, Math.min(ring, grip, pipe))) return;
  if (grip < 0) { o.h = .2 + swell(grip, .03, .05) - (Math.abs(r - .37) < .008 ? .014 : 0); chrome(o, .26, .16); }
  else if (ring < 0) { o.h = .1 + swell(ring, .035, .06); chrome(o, .13, .16); }
  else { o.h = .12 + nut(ay, .06); chrome(o, .28, .16); }
}
function plates(x, y, o) {
  const e = sdHex(x, y, PLATES), p = clamp(-e / PLATES) * 4, k = Math.floor(p), f = p - k;
  if (!cover(o, e)) return;
  o.h = .03 * (k + sstep(0, .22, f)); chrome(o, .3, .18);
  if (f > .72) { col(o, .02, .08, .2, .2, .3); lampOn(o, BLUE, .3); }
}
function platesLit(x, y) {
  const e = sdHex(x, y, PLATES), p = clamp(-e / PLATES) * 4, k = clamp(p / 4 + .35 * bell((frac(p) - .86) / .2));
  return [lerp(40, 255, k), lerp(150, 255, k), 255, sstep(.004, -.004, e) * lerp(.72, 1, k)];
}
function sphereBack(x, y) {
  const r = Math.hypot(x, y) / BALL, k = sstep(.55, 1, r) * clamp(.5 + (x + y) * 1.3);
  return [lerp(1, 22, k), lerp(8, 92, k), lerp(28, 190, k), sstep(1.01, .985, r)];
}
function sphereGlass(x, y) {
  const r = Math.hypot(x, y) / BALL, hi = sstep(1, .35, Math.hypot((x + .1) / .1, (y + .15) / .06)), lo = bell((r - .86) / .07) * clamp((x + y) * 2.4), k = Math.max(hi, lo);
  return [lerp(60, 240, k), lerp(140, 250, k), 255, sstep(1.01, .985, r) * clamp(.4 * sstep(.8, 1, r) + .85 * hi + .5 * lo)];
}

/* ---- the case round the grid, and the gauge above it ---- */
/* A black manifold: a clear hose and a ribbed one down each side, vents and the plate for the words above, a long window below. */
export function caseOf(n, res) {
  const g = n / 2, tag = Math.min(1.5, g * .62);
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), inner = sdBox(x, y, g, g), e = sdBox(x, y, g + .69, g + .5, .2);
    if (inner < -.02) { o.a = 0; return; }
    if (!cover(o, e, res)) return;
    o.h = swell(e, .16, .15); chrome(o, .036, .16);
    if (inner < .05) { o.h = .1 + .05 * Math.sin(clamp(inner / .05) * Math.PI); chrome(o, .2, .17); return; }
    if (ay <= g) { sides(o, ax - g, y, Math.sign(x)); return; }
    const v = ay - g - .275, high = y < 0 ? .13 : .075, s = sdBox(x, v, y < 0 ? tag : g - .3, high, high);
    if (s < .035) { o.h = .14 + swell(s - .035, .035, .035); chrome(o, .24, .16); }
    if (s < 0) { o.h = .12 - .06 * clamp(-s / .03); chrome(o, .02, .12); }
    if (s < 0 && y > 0) { const u = v / high; o.h = .1 + .05 * Math.sqrt(Math.max(0, 1 - u * u)); col(o, .03, .06, .13, .7, .1); lampOn(o, BLUE, .04 + .16 * u * u); }
    if (y < 0 && ax > tag + .14 && ax < g + .1) {
      const t = (frac((ax - tag) / .16) - .5) * .16, hole = Math.hypot(t, v), mid = ax - t;
      if (hole < .05 && mid > tag + .19 && mid < g + .05) { o.h -= .05 * clamp((.05 - hole) / .012); chrome(o, .015, .4); }
    }
  };
  /* The bed the hoses lie in, w from the grid's edge, and the clamps across it. */
  function sides(o, w, y, way) {
    if (w < .06 || w > .64) return;
    const clear = (w - .2) / .115, ribbed = (w - .47) / .14, t = Math.abs(frac(y + .5) - .5);
    o.h = .02; chrome(o, .02, .3);
    if (Math.abs(clear) < 1) { const c = .5 + .5 * Math.cos(y * TAU / .13 + clear * 1.2 * way); o.h = .04 + .115 * Math.sqrt(1 - clear * clear); col(o, .03 + .02 * c, .06 + .04 * c, .13 + .07 * c, .75, .1); lampOn(o, BLUE, .015 + .15 * sstep(.45, 1, Math.abs(clear)) + .03 * c); }
    if (Math.abs(ribbed) < 1) { const c = .5 + .5 * Math.cos(y * TAU / .1); o.h = .05 + (.12 + .006 * c) * Math.sqrt(1 - ribbed * ribbed); chrome(o, .025 + .07 * c, .5); }
    if (t < .055) { const bolt = Math.abs(w - .335) < .025; o.h = .16 + swell(t - .055, .03, .05) + (bolt ? .015 : 0); chrome(o, bolt ? .3 : .2, bolt ? .2 : .16); }
  }
}
/* The gauge, w x h units: black chrome with a long opening for the clock's liquid and three for the words. */
export function gaugeOf(w, h, res) {
  const openings = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .12, .12), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .1), sdBox(x, y - .2, 1.05, .27, .1), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .1));
  return (x, y, o) => {
    const e = sdBox(x, y, w / 2 - .03, h / 2 - .03, .3), s = openings(x, y);
    if (!cover(o, e, res)) return;
    o.h = swell(e, .1, .14); chrome(o, .075, .16);
    if (s < .05) { o.h = .14 + swell(s - .05, .05, .045); chrome(o, .24, .16); }
    if (s < 0) { o.h = .16 - .1 * clamp(-s / .05); chrome(o, .015, .14); }
  };
}
/* The clock's liquid: a rod lit from above, round at its left end. Its colours from the top: middle, bright, middle, dark. */
const rodOf = (mid, bright, dark) => (x, y) => {
  const v = y + .5, u = x + 2, c = v < .28 ? mid.map((m, k) => lerp(m, bright[k], v / .28)) : v < .5 ? bright.map((b, k) => lerp(b, mid[k], (v - .28) / .22)) : mid.map((m, k) => lerp(m, dark[k], (v - .5) / .5));
  return [...c, sstep(.5, .4, Math.abs(y)) * sstep(0, .05, u)];
};
/* The lamp of an icebreaker held: a drop. */
function pick(x, y) {
  const w = y > -.02 ? Math.sqrt(Math.max(0, .0144 - (y - .04) ** 2)) : .104 * clamp((y + .2) / .18) ** 1.25, hi = bell((x + .045) / .02) * bell((y - .04) / .05), k = clamp(1 - Math.abs(x) / .13);
  return [lerp(20, 150, k) + 100 * hi, lerp(110, 215, k) + 40 * hi, 255, y < -.2 || y > .16 ? 0 : sstep(.008, -.008, Math.abs(x) - w)];
}

/* ---- the pictures, one or a few a step; a part that turns has one for each quarter turn, so the light always falls from the top left ---- */
const KINDS = ['I', 'L', 'T'];
const map = (w, h, fn, dirt = .2, res = RES) => makeMap(res, w, h, fn, {dirt});
const plain = (w, h, fn) => paint(RES, w, h, fn);

export const PARTS = [
  brushPictures, shardPictures(shard, env),
  ...TANKS.map(tank => function* (pics) { pics[`tank:${tank}`] = yield* shade(yield* map(1, 1, tankOf(tank)), env); }),
  ...KINDS.map(kind => function* (pics) {
    const m = yield* map(1, 1, hoseOf(kind), .15);
    yield* quarters(pics, `hose:${kind}`, m, env);
    pics[`hose:${kind}:shadow`] = yield* shadowOf(m, .8);
    pics[`deep:${kind}`] = sunken(pics[`hose:${kind}:0`]);
    pics[`liquid:${kind}`] = yield* plain(1, 1, filled(kind));
    pics[`spill:${kind}`] = yield* paint(60, 2, 2, (x, y) => {   // a live line's light on the tanks round its own
      const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(find(kind, clamp(x, -.5, .5), clamp(y, -.5, .5)).across, out);
      return [30, 120, 255, .34 * Math.exp(-d * d * 20) * sstep(.5, .15, out)];
    });
  }),
  // a live hose's light on its own tank; the tank does not turn with it, so there is one for each quarter turn
  ...TANKS.flatMap(tank => KINDS.map(kind => function* (pics) {
    const m = yield* map(1, 1, tankOf(tank), .2, LOW);
    for (let q = 0; q < 4; q++) {
      wireAt(m, q, (x, y) => Math.abs(find(kind, x, y).across));
      yield;
      pics[`lamp:${tank}:${kind}:${q}`] = yield* lamplight(m, LIVE_LIGHT, {up: .12, reach: .17, power: 3});
    }
  })),
  function* (pics) { pics.skin = yield* plain(1, 1, skin); pics.ripple = yield* plain(1, 1, ripple); pics.bubble = yield* plain(.3, .3, bubble); },
  function* (pics) {
    const m = yield* map(.22, .36, sleeve, .1);
    for (const q of [0, 1]) pics[`sleeve:${q}`] = yield* shade(m, env, {q});
    pics['sleeve:shadow'] = yield* shadowOf(m, .7); pics.sleeveLit = yield* plain(.22, .36, sleeveLit);
  },
  function* (pics) { const m = yield* map(1, 1, spikesOf(), 0); yield* quarters(pics, 'spikes', m, env); pics['spikes:shadow'] = yield* shadowOf(m, .5); },
  function* (pics) { pics.rime = yield* plain(1, 1, rime); pics.cracks = yield* plain(1, 1, cracks); },
  ...SPIKES.map((_, k) => function* (pics) { pics[`spike:${k}`] = yield* shade(yield* map(1, 1, spikesOf(k, LOW), 0, LOW), env); }),
  function* (pics) { pics.housing = yield* shade(yield* map(1, 1, housing), env); pics.port = yield* plain(.6, .6, port); },
  ...Array.from({length: VANE_STEPS}, (_, k) => function* (pics) { pics[`vanes:${k}`] = yield* shade(yield* map(.6, .6, vanesOf(k), .1), env); }),
  function* (pics) {
    const m = yield* map(.66, .92, barrel);
    pics.barrel = yield* shade(m, env); pics['barrel:shadow'] = yield* shadowOf(m, .8); pics.barrelGlass = yield* plain(.6, .9, barrelGlass);
    pics.piston = yield* shade(yield* map(.4, .12, piston, 0), env); pics.column = yield* plain(2 * BARREL, .1, column); pics.barrelBack = yield* plain(2 * BARREL, .1, () => [2, 10, 26, 1]);
  },
  function* (pics) {
    const m = yield* map(.92, .92, cradle);
    pics.cradle = yield* shade(m, env); pics.cradleLit = yield* lamplight(m, LIVE_LIGHT, {at: [0, 0], up: .35, reach: .3, power: 1.6}); pics['cradle:shadow'] = yield* shadowOf(m, .8);
  },
  function* (pics) {
    pics.plates = yield* shade(yield* map(.4, .4, plates, 0), env); pics.platesLit = yield* plain(.4, .4, platesLit);
    pics.sphereBack = yield* plain(.7, .7, sphereBack); pics.sphereGlass = yield* plain(.7, .7, sphereGlass);
  },
  function* (pics) {
    pics.pick = yield* plain(.5, .5, pick);
    pics.poison = yield* paint(64, 4, 1, rodOf([47, 127, 224], [159, 210, 255], [4, 34, 94])); pics.poisonLow = yield* paint(64, 4, 1, rodOf([255, 154, 42], [255, 224, 168], [90, 40, 0]));
    pics.greys = yield* veilGreys();
  },
  frostPictures(RES, [{name: 'rime'}, ...[0, 1, 2, 3].flatMap(q => [{name: 'spikes:shadow', x: .015, y: .03, rot: q * TAU / 4}, {name: 'spikes:' + q, rot: q * TAU / 4}])]),
];
