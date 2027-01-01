/* Icebreaker theme "Hollow": its parts. A part is a function (x, y, o) that gives a map its height and material at one point (kit.js,
   makeMap); x and y are cells from the part's middle. Stone, iron, moss, threads and fungus of a part are one height map, lit together:
   that is what makes the pipe lie in the wall and not on it. What they are made of is in stone.js, fungus.js and threads.js. PARTS lists
   the generators that make every picture that does not depend on the screen or the grid. */
import {TAU, bell, clamp, col, coverAt, lamplight, lampOn, lerp, makeMap, noise, paint, quarters, sdBox, shade, shadowOf, smin, sstep, swell, wireD} from '../kit.js';
import {brushPictures} from '../brush.js';
import {frostPictures} from '../frost.js';
import {shardPictures} from '../shard.js';
import {shard} from './shard.js';
import {blend, bricks, concrete, dim, holeRim, moss, rough, rust, sideOf, slabEdge, warped, wet, wornRim, wrap} from './stone.js';
import {CLUMP, CORNERS, NESTS, ON, PATCHES, clumpLight, clumpOf, fansAt, gillLight, skin} from './fungus.js';
import {WEB, frayEdge, halfOf, knotEdge, strand} from './threads.js';

export const FONT = '"Arial Black","Roboto Black",Roboto,system-ui,sans-serif';
export const LIVE = [40, 255, 48], PALE = [214, 255, 120], RED = [255, 34, 12];   // the live line, its middle, black ICE
const LIVE_LIGHT = [.16, 1.3, .14];
export const RES = 176;              // points a cell in the parts' maps: enough for the largest tile on a phone
const LOW = 116;                     // the same for soft ones
export const BEND = .4;              // the radius of a bent pipe
const PIPE = .118;                   // half as wide as the pipe
const SLABS = 3;              // kinds of slab for each line: two of brick, one of concrete
/* Which of them a tile is, by its look, 0 to 1. */
export const slabOf = look => look < .42 ? 0 : look < .7 ? 1 : 2;
export const hasPatch = (kind, slab) => !!PATCHES[kind][slab];
const cover = coverAt(RES);

/* What a surface that faces this way reflects underground: one pale shaft of daylight from above, a weak blue one from the right, a breath
   of green from the water. */
export function env(rx, ry, ro, out) {
  const w = .1 + ro * .55, k = 1 - .55 * ro, base = .05 + .13 * clamp(.4 - ry * .6);
  const A = 1.9 * k * bell((ry + .52 + rx * .3) / w), B = .45 * k * bell((rx - .7 + ry * .2) / w), C = .35 * k * bell((ry - .7) / (w * 1.4));
  out[0] = base * .85 + A * .86 + B * .42 + C * .3; out[1] = base + A * .96 + B * .62 + C * .9; out[2] = base * 1.15 + A * 1.04 + B + C * .4;
}

/* ---- the slab, with a rusted pipe laid into it, split open along its top, and fungus living in the split ---- */
const pipeAt = (kind, x, y) => kind === 'T' ? smin(Math.abs(x), x > 0 ? Math.abs(y) : Math.hypot(x, y), .1) : wireD(kind, x, y, BEND);
const splitAt = (x, y) => .05 + .036 * (noise(x * 13 + 9, y * 13 + 9, 52) - .5) + .026 * (noise(x * 34 + 9, y * 34 + 9, 53) - .5);
const gillsAt = (x, y) => sstep(.25, .8, .6 * noise(x * 31 + 9, y * 31 + 9, 59) + .4 * noise(x * 60 + 9, y * 60 + 9, 62));

function slabWith(kind, slab) {
  const patch = PATCHES[kind][slab], seed = kind.charCodeAt(0) + slab;
  return (x, y, o) => {
    const e = slabEdge(x, y), d = pipeAt(kind, x, y), side = sideOf(x, y);
    o.pd = d;
    if (!cover(o, e) && d >= PIPE) return;
    if (d < PIPE) o.a = 1;   // the pipe runs on to the tile's side
    if (slab === 2) concrete(o, x, y, 1.1); else bricks(o, x + slab * .25, y + slab * .125);
    const mossy = warped(x * 3.2 + 20 + slab * 7, y * 3.2 + 20, 55), n = noise(x * 30 + 9, y * 30 + 9, 56);
    // the bed was broken out by hand, and has silted up since
    const edge = PIPE + .035 + .05 * (warped(x * 5 + 40, y * 5 + 40 + slab * 5, 57) - .35), bed = sstep(edge + .012, edge - .012, d);
    wornRim(o, e);
    if (bed > 0) { const k = .012 + .014 * n; o.h = lerp(o.h, -.062 + .02 * n, bed); blend(o, k * 1.1, k, k * .7, bed); wet(o, .5 * bed); }
    wet(o, .8 * sstep(.52, .68, warped(x * 2 + 60 + slab * 9, y * 2 + 60, 58)) * (1 - bed));
    if (d < PIPE) pipe(o, x, y, d, side, n, seed);
    // moss and silt creep over stone, bed and iron alike, so nothing lies on top of anything
    moss(o, x, y, clamp(sstep(.58, .78, mossy) * 1.1 * sstep(.052, .085, d) + .9 * bell((d - PIPE - .012) / .035) * sstep(.42, .62, mossy) + .5 * sstep(-.09, -.01, e) * sstep(.4, .6, mossy)));
    if (d > .05) {
      const web = WEB[kind](x, y);
      if (web < .02) { const k = sstep(.008, -.006, web), l = .06 + .05 * n; o.h += .014 * k; blend(o, l, l, l * .72, .75 * k); }
    }
    if (!patch) return;
    if (fansAt(patch, x, y) && e < -.004) { skin(o, x, y); o.h += .02; lampOn(o, LIVE, .05 * gillLight()[3]); }
    else if (ON.e < .06) dim(o, 1 - .75 * sstep(.06, 0, ON.e));
  };
}
function pipe(o, x, y, d, side, n, seed) {
  const s = d - splitAt(x, y), top = -.062 + .98 * Math.sqrt(PIPE * PIPE - d * d) + .01 * bell((side - .05) / .012);
  if (top > o.h) {
    const lip = bell((s - .01) / .011);
    o.h = top; rust(o, x, y, 1.45, seed); dim(o, .55 + .45 * sstep(0, .035, PIPE - d));
    o.h += .01 * lip; o.r += .06 * lip; o.g += .032 * lip; o.b += .016 * lip;
  }
  if (s < 0) { const k = clamp(-s / .018), g = gillsAt(x, y), l = .02 + .06 * g * k; o.h = lerp(o.h, -.02 + .016 * g + .02 * n, k); col(o, l, l * 1.02, l * .6, .05, .5); }
}
/* The split alight: gills of light, deep green at the lips, pale only in the middle. */
const splitLit = kind => (x, y) => {
  const w = splitAt(x, y) + .004, e = pipeAt(kind, x, y) - w;
  if (e > .008) return [0, 0, 0, 0];
  const l = clamp(clamp(-e / w) * (.62 + .5 * gillsAt(x, y) + .2 * noise(x * 30, y * 30, 60)));
  return [230 * sstep(.4, 1, l), lerp(74, 255, sstep(0, .42, l)), 14 + 120 * sstep(.5, 1, l), Math.min(sstep(.008, -.01, e), clamp((sideOf(x, y) - .001) * RES))];
};
const patchLit = (kind, slab) => (x, y) => {
  if (fansAt(PATCHES[kind][slab], x, y)) return gillLight();
  return [...LIVE, ON.e < 1 ? .3 * Math.exp(-Math.max(0, ON.e) / .05) * sstep(0, .1, sideOf(x, y)) : 0];
};
const webLit = kind => (x, y) => {
  const e = WEB[kind](x, y);
  if (e > .07) return [0, 0, 0, 0];
  const k = clamp(-e / .01), film = .34 * sstep(.06, .008, e) * sstep(.25, .6, noise(x * 26 + 9, y * 26 + 9, 64));
  return [lerp(20, 190, k), 255, lerp(40, 96, k), Math.max(.88 * sstep(.004, -.006, e), .12 * Math.exp(-Math.max(0, e) / .014) + film)];
};
/* A live line's light on what lies round its own slab. */
const spill = kind => (x, y) => {
  const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(pipeAt(kind, clamp(x, -.5, .5), clamp(y, -.5, .5)), out);
  return [...LIVE, .32 * Math.exp(-d * d * 20) * sstep(.5, .15, out)];
};
/* What frays at a slab's edges when it is pulled out, and the same alight. */
const fray = (x, y) => { const k = clamp(-frayEdge(x, y) / .01); return [70 + 60 * k, 74 + 60 * k, 52 + 44 * k, .5 - frayEdge(x, y) * RES]; };
const frayLit = (x, y) => { const e = frayEdge(x, y), k = clamp(-e / .01); return [lerp(10, 190, k), 255, lerp(30, 90, k), .9 * sstep(.006, -.006, e) + .16 * Math.exp(-Math.max(0, e) / .02)]; };

/* Half of the knot of threads round a joint, and its light. */
const knot = half => (x, y, o) => {
  o.a = Math.min(.5 - knotEdge(x, y) * RES, .5 + halfOf(half, x, y) * RES);
  if (o.a <= 0) return;
  const f = strand(x, y), l = .03 + .075 * f;
  o.h = -.03 + Math.sqrt(Math.max(0, .15 ** 2 - y * y)) * .7 + .022 * f; col(o, l * .98, l * 1.04, l * .7, .08, .4);
};
const knotLit = half => (x, y) => {
  const k = clamp(strand(x, y) * (1 - Math.abs(y) / .19) * 1.35);
  return [lerp(4, 214, k * k), lerp(90, 255, k), lerp(16, 110, k * k), clamp(Math.min(sstep(.006, -.012, knotEdge(x, y)), .5 + halfOf(half, x, y) * RES)) * (.4 + .6 * k)];
};

/* ---- holes: what is under a slab, its glow, and black ICE's, broken into the wall ---- */
const well = (x, y, o) => { const e = sdBox(x, y, .5, .5, .05), n = rough(x + 8, y + 8, 69), l = .006 + .02 * n * sstep(-.14, 0, e); o.h = -.12 - .16 * sstep(0, -.12, e) + .03 * n; col(o, l, l * 1.1, l * .8, .1, .3); };
const wellLit = (x, y) => { const e = Math.max(Math.abs(x), Math.abs(y)); return [30, 255, 50, .5 * sstep(.35, .75, warped(x * 5 + 9, y * 5 + 9, 68)) * sstep(.52, .3, e) + .22 * sstep(.5, .1, e)]; };
const hole = s => (x, y, o) => {
  const e = slabEdge(x, y), r = Math.hypot(x, y), a = Math.atan2(y, x), d = holeRim(a, s) - r;
  if (!cover(o, e)) return;
  if (s % 2) bricks(o, x, y); else concrete(o, x, y, 1.1);
  wornRim(o, e);
  const n = rough(x + s, y, 65);
  if (d < 0) {
    const chip = sstep(-.075, -.02, d + .05 * (n - .5));
    o.h -= .035 * chip * (.4 + n); dim(o, lerp(1, .8 + .9 * n, chip)); moss(o, x, y, sstep(.5, .7, warped(x * 3 + 70 + s, y * 3 + 70, 66)) * (1 - .6 * chip));
    return;
  }
  // inside: broken courses of the wall going down, dark, lit only on the side that faces the light
  const down = clamp(d / .2), course = Math.floor(down * 3.2 + .5 * (noise(a * 5 + 9, 3, 67) - .5)), face = clamp((x * .6 + y * .8) / Math.max(.1, r)), l = (.045 * (1 - down) ** 1.6 * (.25 + face) + .003) * (.6 + .8 * n) * (1 - .25 * (course % 2));
  o.h = -.05 - .07 * course - .05 * down + .012 * n; col(o, l * 1.1, l * .9, l * .72, .1, .5); wet(o, .5 * down);
};
/* The cracks a hold makes in dead fungus. */
const fissure = (x, y) => {
  const q = Math.abs(warped(x * 3.4 + 80, y * 3.4 + 80, 73) - .5);
  return [255, 246, 214, sstep(0, -.08, sdBox(x, y, .485, .485, .1)) * (.7 * sstep(.045, 0, q) ** 2 + .4 * sstep(.16, 0, q)) * (.35 + .9 * noise(x * 6 + 9, y * 6 + 9, 75))];
};

/* ---- the entry point and the core, each in a piece of the case that fades out into it ---- */
const inWall = (part, w, h) => (x, y, o) => { concrete(o, x + 5, y + 3, 1.15); o.h += .1; o.a = clamp((.5 - Math.max(Math.abs(x) / w, Math.abs(y) / h)) * 9); part(x, y, o); };
const barAt = x => Math.abs(wrap(x + .055, .11) - .055) - .015;
/* A barred drain set deep in the wall, silted green, running out through a broken channel. */
function drain(x, y, o) {
  const r = Math.hypot(x, y), n = rough(x, y, 81), bank = x > 0 ? Math.abs(y) - .062 - .025 * (n - .5) : 9, inner = r - .225;
  if (bank < .03 && r > .2) { const k = sstep(.03, -.01, bank); o.h = lerp(o.h, 0, k); dim(o, 1 - .8 * k, 1 - .75 * k, 1 - .8 * k); if (r > .28) return; }
  if (r - .29 - .02 * (n - .5) < 0) {
    if (inner > 0) { if (bank >= 0) { o.h = .1 + .035 * Math.sin(clamp(inner / .06) * Math.PI); rust(o, x, y, .75, 82); } }
    else if (barAt(x) < 0 && x < .12) { o.h = Math.sqrt(Math.max(0, .015 ** 2 - (barAt(x) + .015) ** 2)); rust(o, x, y, .6, 83); }
    else { o.h = -.16; col(o, .006, .009, .006, .1, .3); }
  }
  moss(o, x, y, sstep(.45, .65, warped(x * 4 + 90, y * 4 + 90, 84)) * bell((r - .3) / .07));
}
const drainLit = (x, y) => {
  const r = Math.hypot(x, y), n = noise(x * 16 + 9, y * 16 + 9, 85), channel = x > .1 && Math.abs(y) < .06;
  if (!channel && (r > .22 || barAt(x) < 0)) return [...LIVE, .22 * Math.exp(-Math.max(0, r - .2) / .07) * sstep(.45, .35, Math.max(Math.abs(x), Math.abs(y)))];
  const l = clamp(channel ? (1 - Math.abs(y) / .06) * (.7 + .5 * n) : (.3 + .7 * clamp((y + .2) / .4)) * (.5 + .6 * n));
  return [214 * l ** 2.4, lerp(50, 255, l), 110 * l ** 2.4, (channel ? sstep(0, .3, l) : .95) * sstep(.5, .42, x)];
};
/* The hole the great clump grows in. */
function den(x, y, o) {
  const d = .9 * holeRim(Math.atan2(y, x), 4) - Math.hypot(x * 1.04, y * .84), n = rough(x, y, 86), k = clamp(d / .16), l = .05 * (1 - k) * (.3 + n) + .004;
  if (d < 0) { o.h -= .04 * sstep(-.06, 0, d) * n; moss(o, x, y, sstep(.45, .65, warped(x * 4 + 95, y * 4 + 95, 87)) * sstep(-.14, -.03, d)); return; }
  o.h = .08 - .22 * k + .02 * n; col(o, l, l * .95, l * .75, .1, .5);
}
/* A valve wheel, for an icebreaker. */
const valve = (x, y, o) => {
  const r = Math.hypot(x, y), spoke = Math.abs(r * Math.sin(wrap(Math.atan2(y, x), TAU / 5) - TAU / 10)) - .028, e = Math.min(Math.abs(r - .2) - .042, Math.max(spoke, r - .2), r - .07);
  if (cover(o, e)) { o.h = .1 + swell(e, .04, .05); col(o, .62, .66, .7, .9, .24); }
};

/* ---- the case round n x n tiles: the wall itself, cast concrete, with an iron name plate and a gutter; and the gauge at the top ---- */
export const GUTTER = {y: .275, h: .08, side: .3};   // the gutter under the tiles: its middle below them, half its height, how much shorter it is at each end
export function caseOf(n, res) {
  const g = n / 2, plate = Math.min(1.25, g * .55);
  return (x, y, o) => {
    const ay = Math.abs(y), inner = sdBox(x, y, g, g);
    if (inner < -.02) { o.a = 0; return; }
    const e = sdBox(x, y, g + .69, g + .5, .1) + .03 * (warped(x * 4 + 9, y * 4 + 9, 6) - .5);
    if (!cover(o, e, res)) return;
    concrete(o, x, y, 1.15); o.h += .1 + swell(e, .09, .06);
    if (ay < g) { const joint = Math.abs(wrap(y - g + .5, 1) - .5) - .5; o.h -= .03 * bell(joint / .014); dim(o, 1 - .6 * bell(joint / .03)); }
    else if (y < 0) {
      const p = sdBox(x, ay - g - .275, plate, .135, .03);
      if (p < .02) { o.h = .14 + swell(p - .02, .025, .03); rust(o, x, y, .42, 90); }
      if (p < -.02) { o.h -= .018; dim(o, .55); }
    } else {
      const p = sdBox(x, ay - g - GUTTER.y, g - GUTTER.side, GUTTER.h, .06) + .03 * (warped(x * 6, y * 6, 7) - .5);
      if (p < 0) { o.h = .02; col(o, .01, .016, .01, .3, .12); lampOn(o, [16, 92, 34], .1 * sstep(0, -.03, p)); wetRim(o, inner); return; }
    }
    wet(o, .7 * sstep(.5, .7, warped(x * 1.1 + 50, y * 1.1 + 50, 8)) * sstep(.02, .1, inner));
    moss(o, x, y, clamp(sstep(.55, .74, warped(x * 1.6 + 30, y * 1.6 + 30, 5)) * sstep(.35, .6, warped(x * 5, y * 5, 7)) * 1.3));
    wetRim(o, inner);
  };
}
/* Dark and low where the case meets the tiles. */
const wetRim = (o, inner) => { const k = sstep(.07, 0, inner); o.h -= .06 * k; dim(o, 1 - .7 * k); };
export function gaugeOf(w, h, res) {   // the clock's slot above, three windows below: the seconds, the grid's number, the icebreakers
  const openings = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .12, .1), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .06), sdBox(x, y - .2, 1.05, .27, .06), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .06));
  return (x, y, o) => {
    const n = warped(x * 1.8 + 9, y * 1.8 + 9, 5), e = sdBox(x, y, w / 2 - .03, h / 2 - .03, .12) + .02 * (n - .5), s = openings(x, y);
    if (!cover(o, e, res)) return;
    concrete(o, x * .6, y * .6, 1.1); o.h += swell(e, .1, .11);
    if (s < .05) o.h = .13 + swell(s - .05, .05, .04);
    if (s < 0) { o.h = .14 - .09 * clamp(-s / .05); col(o, .008, .012, .012, .4, .14); } else moss(o, x, y, .9 * sstep(.6, .8, n) * sstep(.02, .1, s));
  };
}

/* ---- the pictures ---- */
const KINDS = ['I', 'L', 'T'], EACH = Array.from({length: SLABS}, (_, slab) => slab);
const map = (w, h, fn, dirt) => makeMap(RES, w, h, fn, {dirt});
const plain = (w, h, fn, res = RES) => paint(res, w, h, fn);
/* A clump of fungus: its picture, its soft dark, and its light if it has any. */
function* clump(pics, name, fans, {dead = false, red = false, dark = .9} = {}) {
  const m = yield* map(1, 1, clumpOf(fans, RES, dead), .5);
  pics[name] = yield* shade(m, env);
  pics[name + ':shadow'] = yield* shadowOf(m, dark, .07);
  if (!dead) pics[name + ':lit'] = yield* clumpLight(fans, RES, red);
}
export const PARTS = [
  brushPictures, shardPictures(shard, env),
  ...KINDS.flatMap(kind => EACH.map(slab => function* (pics) {
    const name = `${kind}:${slab}`, m = yield* map(1, 1, slabWith(kind, slab), .7);
    yield* quarters(pics, 'slab:' + name, m, env);
    pics['lamp:' + name] = yield* lamplight(m, LIVE_LIGHT, {up: .14, reach: .13, power: 2.7});
    if (hasPatch(kind, slab)) pics['patch:' + name] = yield* plain(1, 1, patchLit(kind, slab));
  })),
  ...KINDS.map(kind => function* (pics) { pics['split:' + kind] = yield* plain(1, 1, splitLit(kind)); pics['web:' + kind] = yield* plain(1, 1, webLit(kind)); pics['spill:' + kind] = yield* plain(2, 2, spill(kind), 60); }),
  function* (pics) {
    pics.well = yield* shade(yield* map(1, 1, well, .5), env); pics.wellLit = yield* plain(1, 1, wellLit, LOW);
    pics.slabShadow = yield* plain(1.5, 1.5, (x, y) => [0, 3, 2, .8 * sstep(.13, -.1, sdBox(x, y, .5, .5, .08))], 60);
    pics.fray = yield* plain(1.24, 1.24, fray); pics.frayLit = yield* plain(1.24, 1.24, frayLit);
  },
  ...[0, 1].map(half => function* (pics) {
    const m = yield* map(.5, .4, knot(half), .4);
    for (const q of [0, 1]) pics[`knot:${half}:${q}`] = yield* shade(m, env, {q});   // the line runs left to right, or up and down
    pics[`knotLit:${half}`] = yield* plain(.5, .4, knotLit(half));
  }),
  ...NESTS.map((fans, k) => function* (pics) { pics[`hole:${k}`] = yield* shade(yield* map(1, 1, hole(k + 1), .7), env); yield* clump(pics, `nest:${k}`, fans, {red: true}); }),
  ...CORNERS.map(({fans}, k) => function* (pics) { yield* clump(pics, `shell:${k}`, fans, {dead: true}); }),
  function* (pics) { pics.fissure = yield* plain(1, 1, fissure); yield* clump(pics, 'clump', CLUMP, {dark: .95}); },
  function* (pics) {
    pics.drain = yield* shade(yield* map(1, .9, inWall(drain, .78, .9), .6), env); pics.drainLit = yield* plain(1, .9, drainLit);
    pics.den = yield* shade(yield* map(1, 1, inWall(den, .8, 1), .6), env); pics.breaker = yield* shade(yield* map(.56, .56, valve, 0), env);
  },
  frostPictures(RES, CORNERS.flatMap((_, k) => [{name: `shell:${k}:shadow`, x: .025, y: .04}, {name: 'shell:' + k}])),
];
