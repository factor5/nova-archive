/* Icebreaker theme "Starter": its parts, in plain grey. A part is a function (x, y, o) that gives a map its height and material at one
   point (kit.js, makeMap); x and y are cells from the part's middle. PARTS lists the generators that make every picture that does not
   depend on the screen or the grid. */
import {bell, clamp, col, coverAt, lamplight, makeMap, paint, quarters, rise, sdBox, sdHex, sdSeg, shade, sstep, swell, wireD} from '../../scenes/kit.js';
import {brushPictures} from '../../scenes/brush.js';
import {frostPictures} from '../../scenes/frost.js';
import {shardPictures} from '../../scenes/shard.js';
import {shard} from './shard.js';

export const FONT = '"Segoe UI",system-ui,sans-serif';
export const LIVE = [90, 190, 255], WHITE = [240, 250, 255], RED = [255, 44, 40];   // the live line, its middle, black ICE
export const RES = 176;      // points a cell in the parts' maps: enough for the largest tile on a phone
export const BEND = .3;      // the radius of a bent line's corner
const KINDS = ['I', 'L', 'T'];

/* What a surface that faces this way reflects of the room: one lamp above, a weaker one from the right. */
export function env(rx, ry, ro, out) {
  const w = .06 + ro * .42, k = 1 - .5 * ro, base = .05 + .1 * clamp(.3 - ry * .7), A = 2.2 * k * bell((ry + .48 + rx * .25) / w), B = .8 * k * bell((rx - .55 + ry * .2) / w);
  out[0] = base + A + B * .5; out[1] = base * 1.05 + A + B * .7; out[2] = base * 1.2 + A + B;
}

/* ---- materials and shapes ---- */
const steel = (o, l = .3, ro = .35) => col(o, l * .95, l, l * 1.08, 1, ro);
const cover = coverAt(RES);
const map = (w, h, fn, dirt = .4) => makeMap(RES, w, h, fn, {dirt});

/* A tile with its line of `kind` let into it. o.pd, the distance from the line, is what lamplight() lights it by. */
const plateOf = kind => (x, y, o) => {
  const e = sdBox(x, y, .48, .48, .07), d = wireD(kind, x, y, BEND);
  if (!cover(o, e)) return;
  o.pd = d; o.h = rise(e, .05, .08) - .045 * sstep(.085, .06, d); steel(o, .2, .42);
  if (d < .05) { o.h += swell(d - .05, .05, .03); steel(o, .5, .25); }
};
/* Black ICE lies in the same tile: a hole with a spiked wheel over it. */
const pit = (x, y, o) => { const e = sdBox(x, y, .48, .48, .07), d = Math.hypot(x, y) - .34; if (!cover(o, e)) return; o.h = rise(e, .05, .08) - .07 * sstep(0, -.04, d); steel(o, d < 0 ? .03 : .16, .5); };
const wheel = (x, y, o) => { const r = Math.hypot(x, y), a = Math.atan2(y, x), e = r - .24 - .07 * Math.cos(a * 8); if (!cover(o, e)) return; o.h = rise(e, .05, .06); steel(o, .12, .3); };
/* Locked ICE: a pale lid, and the cracks a hold makes in it. */
const lid = (x, y, o) => { const e = sdBox(x, y, .44, .44, .1); if (!cover(o, e)) return; o.h = swell(e, .1, .09); col(o, .55, .7, .85, .1, .2); };
const CRACKS = [[0, 0, .3, -.32], [0, 0, -.34, -.2], [0, 0, -.12, .36], [0, 0, .36, .16]];
const cracks = (x, y) => [250, 253, 255, sstep(.02, .004, Math.min(...CRACKS.map(l => sdSeg(x, y, ...l))) + .012 * Math.sin(x * 60 + y * 47))];
/* The entry point and the core are one shape here; the clamp closes over the joint between two tiles, drawn for a line left to right. */
const socket = (x, y, o) => { const e = sdHex(x, y, .27); if (!cover(o, e)) return; o.h = swell(e, .08, .12) - .06 * sstep(.15, .12, Math.hypot(x, y)); steel(o, .26, .3); };
const clampShape = (x, y, o) => { const e = sdBox(x, y, .06, .1, .03); if (!cover(o, e)) return; o.h = swell(e, .04, .07); steel(o, .42, .25); };

/* The case round n x n tiles, open where they lie, and the gauge at the top; both are made for the screen, in index.js. */
export function caseOf(n, res) {
  return (x, y, o) => {
    const inner = sdBox(x, y, n / 2, n / 2), e = sdBox(x, y, n / 2 + .69, n / 2 + .5, .2);
    if (inner < -.02) { o.a = 0; return; }
    if (!cover(o, e, res)) return;
    o.h = rise(e, .08, .16) - .1 * sstep(.05, 0, inner); steel(o, .14, .4);
  };
}
export function gaugeOf(w, h, res) {   // the clock's slot above, three windows below: the seconds, the grid's number, the icebreakers
  const openings = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .12, .12), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .1), sdBox(x, y - .2, 1.05, .27, .1), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .1));
  return (x, y, o) => {
    const e = sdBox(x, y, w / 2 - .03, h / 2 - .03, .2), s = openings(x, y);
    if (!cover(o, e, res)) return;
    o.h = rise(e, .07, .14) - .1 * sstep(.02, -.03, s); steel(o, s < 0 ? .02 : .15, .4);
  };
}

/* ---- the pictures ---- */
/* The soft dark under a part, from its picture's own outline. */
const shadow = (w, h, r) => paint(60, w + .3, h + .3, (x, y) => [0, 0, 0, .7 * sstep(.1, -.1, sdBox(x, y, w / 2, h / 2, r))]);
export const PARTS = [
  brushPictures, shardPictures(shard, env),   // the brush's own: glow, line, streak, ring, ...
  ...KINDS.map(kind => function* (pics) {
    const m = yield* map(1, 1, plateOf(kind));
    yield* quarters(pics, 'plate:' + kind, m, env);   // lit for each quarter turn: plate:I:0 to plate:I:3
    pics['lamp:' + kind] = yield* lamplight(m, LIVE.map(v => v / 255), {hot: WHITE.map(v => v / 255), wide: .035});
  }),
  function* (pics) {
    pics.pit = yield* shade(yield* map(1, 1, pit), env);
    pics.wheel = yield* shade(yield* map(.7, .7, wheel), env, {flat: true});   // flat: it spins, so its light must not
    pics.lid = yield* shade(yield* map(1, 1, lid, 0), env);
    pics.cracks = yield* paint(RES, 1, 1, cracks);
  },
  function* (pics) {
    pics.socket = yield* shade(yield* map(.64, .64, socket), env);
    const m = yield* map(.2, .26, clampShape);
    for (const q of [0, 1]) pics['clamp:' + q] = yield* shade(m, env, {q});   // the line runs left to right, or up and down
    pics.shadow = yield* shadow(.96, .96, .07);
    pics.breaker = yield* paint(RES, .5, .5, (x, y) => [150, 215, 255, sstep(.01, -.01, sdHex(x, y, .15))]);
  },
  frostPictures(RES, [{name: 'lid', a: .85}]),
];
