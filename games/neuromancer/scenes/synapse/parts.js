/* Synapse's parts, as height maps for the kit (scenes/kit.js, makeMap): dark wet cells wound from thread or held in a web, the neuron on
   them (neuron.js) at rest, on fire and on its way round, a sheath of frozen gel, a dead cell with red claws, an eye, a brain. Each fills
   in one point (x, y) of a part, lengths in cells; an edge is smoothed over one point of the map, so a part is made for one RES. Then the
   pictures made from them, a few a step (PARTS). Blue tissue needs very little red, or it looks like grey stone; and orange light added
   to blue goes grey, so a dark brown picture (dusk) goes over a cell before its own light. */
import {TAU, bell, blurred, clamp, col, coverAt, frac, hash, lamplight, lampOn, lerp, makeMap, noise, paint, quarters, sdBox, shade, soft, smin, sstep, swell} from '../kit.js';
import {brushPictures, clockFluid} from '../brush.js';
import {fibreAt, find, leadOf, neuronOf} from './neuron.js';

export const RES = 200;   // points a cell the parts are made at
const LOW = 116;          // the same for those only seen moving, or as soft light
export const LIVE = [255, 122, 20], PALE = [255, 226, 168], BLUE = [84, 158, 255], RED = [255, 22, 26];   // as bytes
export const FONT = 'ui-rounded,"Avenir Next","Nunito","Segoe UI",system-ui,sans-serif';
export const CLAWS = 6, BASE = .13;      // the claws of a dead cell, and how far from its middle they grow
export const DRAWN = 4, FLOWN = 10;      // a turn's shapes: steps in which the arms draw in, and in which they flow a quarter round
const LIVE_LIGHT = [1.5, .56, .07];      // light on tissue

/* Under water, in the dark: a soft blue light above, a fainter violet one on the right, a little teal from below. */
export function env(rx, ry, ro, out) {
  const w = .15 + ro * .6, k = 1 - .55 * ro, base = .07 + .15 * clamp(.4 - ry * .6);
  const A = 1.7 * k * bell((ry + .55 + rx * .35) / w), B = .6 * k * bell((rx - .8 + ry * .2) / w), C = .4 * k * bell((ry - .78) / (w * 1.3));
  out[0] = base * .3 + A * .42 + B * .5 + C * .05; out[1] = base * .7 + A * .82 + B * .34 + C * .55; out[2] = base * 1.7 + A * 1.45 + B * 1.2 + C * .8;
}

/* ---- materials and shapes ---- */
const tissue = (o, l = .06, ro = .3) => col(o, l * .2, l * .58, l * 1.85, .3, ro * .8);
const cover = coverAt(RES);
/* Fine threads wound in patches that cross each other; f is how fine they are, in radians to a cell: 0..1. */
function yarn(x, y, f, s) {
  const w = .3 * noise(x * f * .05 + 9, y * f * .05 + 9, s), a = .5 + .5 * Math.cos((x * .8 + y * .6 + w) * f), b = .5 + .5 * Math.cos((x * .5 - y * .87 + w) * f);
  return lerp(a, b, sstep(.44, .56, noise(x * f * .07 + 40, y * f * .07 + 40, s + 1)));
}
/* Which of these places a point is nearest to, and how far it is from the border to the next one's. */
function facet(x, y, places) {
  let a = 9, b = 9, k = 0;
  for (let i = 0; i < places.length; i++) { const d = Math.hypot(x - places[i][0], y - places[i][1]); if (d < a) { b = a; a = d; k = i; } else if (d < b) b = d; }
  return {k, border: (b - a) / 2};
}

/* ---- a cell: wound from thread, or facets held in a web; and the gel between cells ---- */
const FACETS = Array.from({length: 13}, (_, k) => {   // x, y, and how each leans
  const a = k * 2.4, r = .47 * Math.sqrt((k + .3) / 13);
  return [Math.cos(a) * r + .07 * (hash(k, 1, 31) - .5), Math.sin(a) * r + .07 * (hash(k, 2, 31) - .5), hash(k, 3, 31) - .5, hash(k, 4, 31) - .5];
});
const LOOKS = ['web', 'yarn'];
const cellEdge = (look, x, y) => {
  const wound = look === 'yarn';
  return sdBox(x, y, .474, .474, .25) + (wound ? .008 : .01) * Math.cos(Math.atan2(y, x) * (wound ? 7 : 5) + (wound ? 2 : 1)) * sstep(.3, .45, Math.hypot(x, y));
};
const cellOf = (look, res) => (x, y, o) => {
  const e = cellEdge(look, x, y), n = noise(x * 4 + 9, y * 4 + 9, 3), rim = sstep(-.015, -.09, e);
  if (!cover(o, e, res)) return;
  o.h = swell(e, .2, .15);
  if (look === 'yarn') { const t = yarn(x, y, 82, 21); o.h += (.013 * t - .006) * rim; tissue(o, .03 + .06 * t * rim + .02 * n, .3); }
  else {
    const {k, border} = facet(x + .03 * n, y - .03 * n, FACETS), [fx, fy, leanX, leanY] = FACETS[k], web = sstep(.036, .004, border) * rim;
    o.h += ((x - fx) * leanX + (y - fy) * leanY) * .5 * rim - .01 * sstep(.07, .02, border) + .024 * web;
    tissue(o, .026 + .022 * n + .075 * web, lerp(.14, .36, web));
  }
  lampOn(o, BLUE, .09 * sstep(-.06, -.005, e));   // light held in the edge of the membrane
};
/* Between the cells, with a small knot of thread at every corner. */
function gel(x, y, o) {
  const X = .5 - Math.abs(x), Y = .5 - Math.abs(y), k = Math.hypot(X, Y), n = noise(x * 6 + 20, y * 6 + 20, 5);
  tissue(o, .02 + .02 * n, .25); o.h = -.1;
  const r = .036 * Math.exp(-Math.max(X, Y) / .2) + .008, e = smin(smin(X, Y, .05) - r, k - .06, .06);
  if (e < 0) { o.h = -.05 + swell(e, .06, .09); tissue(o, .13, .3); lampOn(o, BLUE, .03 * sstep(.09, 0, k)); }
}

/* ---- the neuron ---- */
const nerveOf = (neuron, res) => (x, y, o) => {
  const at = find(neuron, x, y), {e, twig} = at;
  if (!cover(o, e, res)) return;
  const f = fibreAt(at, x, y), k = sstep(0, -.04, e), l = twig ? .1 + .1 * k : .27 + .24 * k + .13 * f * k;
  o.h = .1 + swell(e, .125, .125) + .008 * f * k; col(o, l * .3, l * .7, l * 1.6, .2, .22);
  lampOn(o, BLUE, twig ? .02 : .05 * (1 - k) + .035);
};
/* The same while it fires: light from inside, fibre by fibre. */
const firing = neuron => (x, y) => {
  const at = find(neuron, x, y), {e, core, twig} = at;
  if (e > .01) return [0, 0, 0, 0];
  const l = clamp(sstep(.004, -.066, e) * (twig ? .62 : 1) * (.84 + .2 * fibreAt(at, x, y)) + .16 * sstep(.02, -.09, core)), low = l / .6, high = (l - .6) / .4;
  return [lerp(168, 255, sstep(0, .35, l)), l < .6 ? lerp(40, 128, low) : lerp(128, 226, high), l < .6 ? lerp(2, 22, low) : lerp(22, 150, high), .5 - e * RES];
};
/* The soft dark a neuron throws on its cell: its own outline, blurred. */
function* shadowOf(m) {
  const b = yield* blurred(m.a, m.W, m.H, Math.round(m.res * .035)), index = (v, size, most) => Math.min(most - 1, Math.floor((v + size / 2) * m.res));
  return yield* paint(m.res, m.w, m.h, (x, y) => [0, 2, 10, .85 * b[index(y, m.h, m.H) * m.W + index(x, m.w, m.W)]]);
}
/* A synapse: two feet in one soft bulb, for a line that runs left to right; and its light. */
function joint(x, y, o) {
  const e = Math.hypot(x * 1.12, y) - .083 - .012 * Math.cos(Math.atan2(y, x) * 2), s = .5 + .5 * Math.cos(y * 105);
  if (!cover(o, e)) return;
  o.h = .16 + swell(e, .08, .1) + .005 * s - (Math.abs(x) < .012 ? .012 : 0); col(o, .14 + .05 * s, .38 + .1 * s, .85 + .1 * s, .15, .18); lampOn(o, BLUE, .07);
}
function jointLit(x, y) {
  const r = Math.hypot(x * 1.12, y) / .092, k = clamp(1 - r * r);
  return [255, lerp(96, 238, k), lerp(8, 190, k * k), sstep(1, .82, r)];
}

/* ---- locked ICE: a sheath of frozen gel, and the pieces it bursts into ---- */
export const SHARDS = Array.from({length: 9}, (_, k) => { const a = k * 2.4 + .5, r = k ? .38 * Math.sqrt(k / 8) : 0; return [Math.cos(a) * r, Math.sin(a) * r]; });
const frostAt = (x, y) => .72 * noise(x * 6 + 30, y * 6 + 30, 7) + .28 * noise(x * 13 + 30, y * 13 + 30, 8);
const shardAt = (x, y, f) => facet(x + .05 * f, y - .05 * f, SHARDS);
/* All of it, or only one piece. */
const iceOf = (piece = null) => (x, y, o) => {
  const e = sdBox(x, y, .492, .492, .2) + .006 * Math.cos(Math.atan2(y, x) * 9), f = frostAt(x, y), whole = piece === null;
  if (!cover(o, e, whole ? RES : LOW)) return;
  let a = clamp(o.a);
  if (!whole) { const {k, border} = shardAt(x, y, f); if (k !== piece) { o.a = 0; return; } a = Math.min(a, border * LOW); }
  const edge = sstep(-.17, -.02, e), frost = sstep(.36, .68, f + .32 * edge), l = .3 + .35 * f + .2 * edge;
  o.h = .24 + swell(e, .16, .14) + .07 * f; col(o, l * .42, l * .78, l * 1.45, .45, .1); lampOn(o, [110, 170, 255], .14 * edge);
  o.a = a * clamp(.13 + .2 * frost + .52 * edge * (.6 + .6 * f) + .08 * sstep(.2, .45, Math.hypot(x, y))) * (whole ? 1 : 1.25);
};
/* The cracks a hold drives through it. */
function cracks(x, y) {
  const {border} = shardAt(x, y, frostAt(x, y));
  return [225, 242, 255, sstep(0, -.03, sdBox(x, y, .48, .48, .19)) * (.95 * soft(border, .009) + .3 * soft(border, .035))];
}

/* ---- black ICE: a dead cell, shrunken and split, with red claws, in the pit it has left ---- */
function pit(x, y, o) {
  const a = Math.atan2(y, x), r = Math.hypot(x, y), t = Math.cos(a * 17 + 4 * noise(x * 5 + 9, y * 5 + 9, 8)), e = cellEdge('web', x, y);
  if (!cover(o, e)) return;
  o.h = swell(e, .1, .1) - .1 * sstep(.44, .12, r) + .014 * t * sstep(.12, .3, r); col(o, .03 + .02 * t, .004, .008, .75, .3);
}
const huskEdge = (x, y) => { const a = Math.atan2(y, x); return Math.hypot(x, y) - .215 - .022 * Math.cos(a * 6 + .4) - .014 * Math.cos(a * 11 + 2); };
/* How far the nearest of five splits is, in its own widths: 0 in the middle of it, 1 at its lip. They run out from the middle and close
   towards the rim: a few wide ones that taper, as thin ones look drawn. */
function splitAt(x, y) {
  const r = Math.hypot(x, y), a = Math.atan2(y, x) + 1.1 * (noise(x * 9 + 50, y * 9 + 50, 15) - .5) + .3, fifth = TAU / 5;
  return Math.abs(frac(a / fifth) * fifth - fifth / 2) * r / (.034 * (1 - clamp(r / .2)) + .002);
}
function husk(x, y, o) {
  const e = huskEdge(x, y), n = noise(x * 13 + 9, y * 13 + 9, 17);
  if (!cover(o, e)) return;
  o.h = .16 + swell(e, .16, .16) + .03 * n - .05 * sstep(1.6, .4, splitAt(x, y)); col(o, .012 + .02 * n, .008 + .01 * n, .012 + .014 * n, .3, .2);
}
function splits(x, y) {
  const c = splitAt(x, y), k = Math.exp(-c * c * 2);
  return [255, lerp(6, 96, k), lerp(8, 52, k), sstep(0, -.05, huskEdge(x, y)) * (.95 * Math.exp(-c * c * .8) + .3 * Math.exp(-c * .5))];
}
/* A claw, its root at (0, 0), reaching out and hooking round; way: where round the husk it grows. */
function clawAt(way) {
  const c = Math.cos(way), s = Math.sin(way);
  return (x, y, o) => {
    const u = x * c + y * s, t = clamp(u / .33), off = (y * c - x * s - 1.02 * u * u + .06 * Math.sin(t * Math.PI)) * .86, w = .078 * (1 - t) ** .75 + .003;
    if (!cover(o, Math.max(Math.abs(off) - w, u - .33, -u - .03))) return;
    const l = sstep(.1, .8, t);
    o.h = .1 + .07 * Math.sin(t * 2.4) + Math.sqrt(Math.max(0, w * w - off * off)); col(o, lerp(.1, .85, l), .012, .016, .8, .2); lampOn(o, [255, 8, 10], .03 + .3 * l);
  };
}

/* ---- the entry point: a blue eye between lids of thread ---- */
const EYE = .235, slit = (x, y) => Math.abs(y) - .185 * clamp(1 - (x / .262) ** 2) ** .75;   // the opening between the lids: below 0 in it
const lidOf = open => (x, y, o) => {
  const e = Math.hypot(x, y * .88) - .32 + .008 * Math.cos(Math.atan2(y, x) * 9), a = slit(x, y);
  if (!cover(o, open ? Math.max(e, -a) : e)) return;
  const lip = open ? soft(a - .02, .02) : 0, t = yarn(x, y, 90, 25), seam = open ? 0 : soft(Math.abs(y - .05 + x * x * .8), .022) * sstep(.26, .2, Math.abs(x));
  o.h = .1 + swell(e, .15, .17) + .035 * lip + .05 * seam + .008 * t; tissue(o, .1 + .05 * t + .08 * lip, .28);
};
const socket = (x, y) => [10, 20, 48, sstep(1, .94, Math.hypot(x / .275, y / .21))];   // the dark behind the eyeball
function eyeball(x, y) {
  const r = Math.hypot(x, y) / EYE, l = (.22 + .78 * Math.sqrt(Math.max(0, 1 - r * r))) * clamp(.82 - (x + y) * 1.1);
  const iris = sstep(.66, .57, r), f = .6 + .6 * noise(frac(Math.atan2(y, x) / TAU) * 46 + 2, r * 4, 5), ring = soft(r - .34, .1), dark = sstep(.44, .62, r);
  return [lerp(196 * l, (46 + 190 * ring) * f * (1 - .5 * dark), iris), lerp(214 * l, (150 + 40 * ring) * f * (1 - .5 * dark), iris), lerp(240 * l, (245 - 120 * ring) * f * (1 - .35 * dark), iris), sstep(1, .95, r)];
}
const pupil = (x, y) => [3, 5, 14, sstep(.1, .088, Math.hypot(x, y))];
/* The light on its wet front, and the shadow of the upper lid on it. */
const wet = (x, y) => [225, 238, 255, .9 * sstep(1, .3, Math.hypot((x + .07) / .045, (y + .075) / .034)) + .3 * sstep(1, .2, Math.hypot((x - .07) / .05, (y - .08) / .02)) * sstep(1, .9, Math.hypot(x, y) / EYE)];
const lidShade = (x, y) => [0, 4, 16, .75 * sstep(-.075, 0, slit(x, y - .03)) * sstep(1.02, .98, Math.hypot(x, y) / EYE)];

/* ---- the core: a brain seen from above, two halves of deep folds ---- */
const brainEdge = (x, y) => Math.hypot(x * 1.12, y * .87) - .315 + .012 * Math.cos(Math.atan2(y, x) * 9 + 1) + .04 * soft(x, .035) * sstep(.2, .34, Math.abs(y));
/* 1 on the crest of a fold, 0 in a groove. */
function foldAt(x, y) { const X = Math.abs(x); return .5 + .5 * Math.cos((noise(X * 8.5 + 3, y * 8.5 + 40, 33) + .35 * noise(X * 17 + 9, y * 17 + 20, 34)) * 15); }
function brain(x, y, o) {
  const e = brainEdge(x, y);
  o.pd = Math.hypot(x, y);
  if (!cover(o, e)) return;
  const f = foldAt(x, y) ** .6, l = .1 + .26 * f;
  o.h = .06 + swell(e, .24, .22) + .042 * f - .07 * soft(x, .016); col(o, l * .8, l * .9, l * 1.35, .1, .26); lampOn(o, BLUE, .02 + .02 * f);
}
/* It all alight. */
function thought(x, y) {
  const k = sstep(.45, .95, foldAt(x, y)), l = clamp(1 - Math.hypot(x, y) * 1.3);
  return [255, lerp(84, 214, k * l), lerp(8, 130, k * l), sstep(0, -.05, brainEdge(x, y)) * (.35 + .65 * k) * (.6 + .4 * l)];
}

/* ---- the case round the grid, and the gauge above it ---- */
/* Four strands of nerve wound round each other: s along them, w across from the middle; k: noise, big: how thick. */
function braid(o, s, w, k, big = 1) {
  let top = -9;
  for (let j = 0; j < 4; j++) {
    const q = s * 1.9 + j * TAU / 4 + (j % 2) * .5, r = (.062 + .026 * Math.sin(s * 1.3 + j * 2.2)) * big, u = (w - Math.sin(q) * .15 * big) / r;
    if (Math.abs(u) >= 1) continue;
    const h = .04 + .05 * Math.cos(q) + 1.1 * r * Math.sqrt(1 - u * u);
    if (h <= top) continue;
    const f = .5 + .5 * Math.cos(Math.asin(u) * 5 + s * 9);
    top = h; o.h = .07 + h + .006 * f; tissue(o, .085 + .075 * f + .04 * k + (j === 1 ? .05 : 0), .3);
  }
}
/* A skin of dark tissue; braids run round it, knotted at the corners. */
export function caseOf(n, res) {
  const g = n / 2, tag = Math.min(1.45, g * .6);
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), inner = sdBox(x, y, g, g), run = ay > g ? x : y, k = noise(x * 2.2 + 30, y * 2.2 + 30, 5);
    if (inner < -.02) { o.a = 0; return; }
    const e = sdBox(x, y, g + .68, g + .49, .34) + .012 * Math.sin(run * 5 + 1) + .008 * Math.sin(run * 11);
    if (!cover(o, e, res)) return;
    o.h = swell(e, .16, .13); tissue(o, .035 + .03 * k, .3); lampOn(o, BLUE, .06 * sstep(-.05, 0, e));
    if (inner < .06) { o.h = .07 + .05 * Math.sin(clamp(inner / .06) * Math.PI); tissue(o, .11, .28); return; }
    const kr = Math.hypot(ax - g - .37, ay - g - .2);
    if (kr < .25) { const t = yarn(x + 3, y + 5, 74, 27); o.h = .1 + Math.sqrt(.25 ** 2 - kr * kr) + .013 * t; tissue(o, .07 + .13 * t, .32); return; }
    if (ay <= g) { const v = ax - g - .35; if (Math.abs(v) < .27) braid(o, y + (x > 0 ? 2 : 0), v, k, 1.12); return; }
    const v = ay - g - .275;
    if (Math.abs(v) < .2) braid(o, x * (y < 0 ? 1 : -1) + 3, v, k, .82);
    if (y > 0) return;
    const p = sdBox(x, v, tag, .135, .135);   // the plate for the words
    if (p < .04) { o.h = .16 + swell(p - .04, .045, .06); tissue(o, .13, .25); }
    if (p < 0) { o.h = .2 - .07 * clamp(-p / .05); tissue(o, .014, .14); }
  };
}
/* The gauge, w x h units: a cushion of thread with a long opening for the clock's light and three for the words. */
export function gaugeOf(w, h, res) {
  const openings = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .12, .12), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .27), sdBox(x, y - .2, 1.05, .27, .27), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .27));
  return (x, y, o) => {
    const e = sdBox(x, y, w / 2 - .03, h / 2 - .03, .5) + .012 * Math.sin(x * 4) + .008 * Math.sin(x * 9 + y), s = openings(x, y), t = yarn(x, y, 44, 29);
    if (!cover(o, e, res)) return;
    o.h = swell(e, .2, .17) + .016 * t * sstep(.05, .16, s); tissue(o, .05 + .075 * t, .32); lampOn(o, BLUE, .06 * sstep(-.06, 0, e));
    if (s < .07) { o.h = .16 + swell(s - .07, .07, .05); tissue(o, .13, .26); }
    if (s < 0) { o.h = .18 - .1 * clamp(-s / .06); tissue(o, .012, .12); }
  };
}
/* The lamp of an icebreaker held: a bubble. */
function pick(x, y) {
  const r = Math.hypot(x, y) / .2, k = Math.exp(-r * r * 5);
  return [lerp(70, 235, k), lerp(150, 248, k), 255, sstep(1, .93, r) * clamp(.22 + .75 * sstep(.55, .95, r) + k + .6 * Math.exp(-((x + .07) ** 2 + (y + .08) ** 2) / .0011))];
}

/* ---- the dark cell in the background (net.js): dark facets wrapped in an orange web ---- */
const BALL = .42, SIDES = Array.from({length: 46}, (_, k) => {   // the way each facet of the ball looks, and how it leans
  const z = 1 - (k + .2 + .9 * hash(k, 5, 44)) / 46 * 1.5, a = k * 2.39996 + 1.5 * hash(k, 1, 44), r = Math.sqrt(1 - z * z);
  return [Math.cos(a) * r, Math.sin(a) * r, z, hash(k, 2, 44) - .5, hash(k, 3, 44) - .5];
});
/* At a point of the ball: z, how far it bulges out (0..1); k, its facet; border, the angle to the next one. */
function ballAt(x, y) {
  const X = x / BALL, Y = y / BALL, z = Math.sqrt(Math.max(0, 1 - X * X - Y * Y));
  let a = -9, b = -9, k = 0;
  for (let i = 0; i < SIDES.length; i++) { const s = SIDES[i], d = X * s[0] + Y * s[1] + z * s[2]; if (d > a) { b = a; a = d; k = i; } else if (d > b) b = d; }
  return {z, k, border: Math.acos(Math.min(1, b)) - Math.acos(Math.min(1, a))};
}
function ball(x, y, o) {
  if (!cover(o, Math.hypot(x, y) - BALL, 60)) return;   // its edge is soft, as it is far away
  const {z, k, border} = ballAt(x, y), [, , , leanX, leanY] = SIDES[k], thick = .5 + 1.1 * noise(x * 7 + 9, y * 7 + 9, 45), web = sstep(.12 * thick, .02 * thick, border);
  o.h = BALL * .8 * z + (x * leanX + y * leanY) * .3 + .035 * web; tissue(o, .05, .16);
  if (web > 0) { col(o, lerp(o.r, .5, web), lerp(o.g, .15, web), lerp(o.b, .03, web), .1, .4); lampOn(o, LIVE, .1 * web * z); }
}
function ballWeb(x, y) {
  const e = Math.hypot(x, y) - BALL;
  if (e > 0) return [0, 0, 0, 0];
  const {z, border} = ballAt(x, y), k = sstep(.06, 0, border);
  return [255, lerp(110, 200, k), lerp(14, 90, k), (.95 * soft(border, .07) + .25 * soft(border, .2)) * (.35 + .65 * z) * sstep(0, -.02, e)];
}

/* ---- the pictures, one or a few a step; a part that turns has one for each quarter turn, so the light always falls from the top left ---- */
const KINDS = ['I', 'L', 'T'];
const map = (w, h, fn, dirt = .5, res = RES) => makeMap(res, w, h, fn, {dirt});
const plain = (w, h, fn) => paint(RES, w, h, fn);
/* A neuron's four pictures and its shadow, under a name. */
function* nervePictures(pics, name, neuron, res, dirt) {
  const m = yield* map(1, 1, nerveOf(neuron, res), dirt, res);
  yield* quarters(pics, name, m, env);
  pics[`${name}:shadow`] = yield* shadowOf(m);
}

export const PARTS = [
  brushPictures,
  ...LOOKS.map(look => function* (pics) {
    pics[`cell:${look}`] = yield* shade(yield* map(1, 1, cellOf(look, RES), .4), env);
    pics[`dusk:${look}`] = yield* plain(1, 1, (x, y) => [44, 12, 2, .74 * sstep(0, -.05, cellEdge(look, x, y))]);
  }),
  ...KINDS.flatMap(kind => [
    function* (pics) {
      const neuron = neuronOf(kind);
      yield* nervePictures(pics, `nerve:${kind}`, neuron, RES, .25);
      pics[`fire:${kind}`] = yield* plain(1, 1, firing(neuron));
      pics[`spill:${kind}`] = yield* paint(60, 2, 2, (x, y) => {   // a live line's light on the cells round its own
        const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(Math.max(0, find(neuron, clamp(x, -.5, .5), clamp(y, -.5, .5)).e), out);
        return [...LIVE, .36 * Math.exp(-d * d * 22) * sstep(.5, .15, out)];
      });
    },
    // the shapes of a turn: the arms drawn in, step by step, and then on their way round
    ...Array.from({length: DRAWN + FLOWN - 1}, (_, i) => i + 1).map(k => function* (pics) {
      yield* nervePictures(pics, `morph:${kind}:${k}`, k <= DRAWN ? neuronOf(kind, k / DRAWN) : neuronOf(kind, 1, (k - DRAWN) / FLOWN), LOW, .2);
    }),
    // a live neuron's light on its own cell; the cell does not turn with it, so there is one for each quarter turn
    ...LOOKS.map(look => function* (pics) {
      const neuron = neuronOf(kind), m = yield* map(1, 1, cellOf(look, LOW), .4, LOW);
      for (let q = 0; q < 4; q++) {
        for (let j = 0, i = 0; j < m.H; j++) for (let k = 0; k < m.W; k++, i++) {
          let x = (k + .5) / LOW - .5, y = (j + .5) / LOW - .5;
          for (let r = 0; r < q; r++) [x, y] = [y, -x];
          m.pd[i] = Math.max(0, find(neuron, x, y).e + .05);
        }
        yield;
        pics[`lamp:${look}:${kind}:${q}`] = yield* lamplight(m, LIVE_LIGHT, {up: .16, reach: .1, power: 1.5});
      }
    }),
  ]),
  function* (pics) { pics.gel = yield* shade(yield* map(1, 1, gel, .3), env); },
  function* (pics) {
    const m = yield* map(.24, .24, joint, 0);
    for (const q of [0, 1]) pics[`joint:${q}`] = yield* shade(m, env, {q});
    pics.jointLit = yield* plain(.24, .24, jointLit);
  },
  function* (pics) { pics.ice = yield* shade(yield* map(1, 1, iceOf(), 0), env); pics.cracks = yield* plain(1, 1, cracks); },
  ...SHARDS.map((_, k) => function* (pics) { pics[`shard:${k}`] = yield* shade(yield* map(1, 1, iceOf(k), 0, LOW), env); }),
  function* (pics) { pics.pit = yield* shade(yield* map(1, 1, pit, .4), env); },
  function* (pics) { pics.husk = yield* shade(yield* map(.6, .6, husk, .3), env); pics.splits = yield* plain(.6, .6, splits); },
  ...Array.from({length: CLAWS}, (_, k) => function* (pics) { pics[`claw:${k}`] = yield* shade(yield* map(.8, .8, clawAt(k * TAU / CLAWS), .1), env); }),
  function* (pics) { pics.lid = yield* shade(yield* map(.72, .8, lidOf(true), .3), env); pics.shut = yield* shade(yield* map(.72, .8, lidOf(false), .3), env); },
  function* (pics) {
    for (const [name, size, fn] of [['socket', .58, socket], ['eyeball', .56, eyeball], ['pupil', .3, pupil], ['wet', .56, wet], ['lidShade', .56, lidShade]]) pics[name] = yield* plain(size, size, fn);
  },
  function* (pics) {
    const m = yield* map(.8, .84, brain, .6);
    pics.brain = yield* shade(m, env); pics.brainLit = yield* lamplight(m, LIVE_LIGHT, {at: [0, 0], up: .5, reach: .26, power: 1.1}); pics.thought = yield* plain(.8, .84, thought);
  },
  function* (pics) {   // the nerves from the eye and to the brain
    for (const [name, side] of [['leadIn', 1], ['leadOut', -1]]) { const lead = leadOf(side); pics[name] = yield* shade(yield* map(1, .3, nerveOf(lead, RES), .2), env); pics[name + 'Lit'] = yield* plain(1, .3, firing(lead)); }
  },
  function* (pics) { pics.ball = yield* shade(yield* map(1, 1, ball, .4, 230), env); pics.ballWeb = yield* paint(230, 1, 1, ballWeb); },
  function* (pics) {
    pics.under = yield* paint(60, 1.2, 1.2, (x, y) => [0, 2, 10, .8 * sstep(.05, -.05, sdBox(x, y, .46, .46, .24))]);   // the dark round a cell
    pics.pick = yield* plain(.5, .5, pick);
    pics.fluid = yield* clockFluid();
  },
];
