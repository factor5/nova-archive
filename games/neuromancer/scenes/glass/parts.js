/* Black glass's parts, as height maps for the kit (scenes/kit.js, makeMap): round glossy rotors with turbine blades or lens rings under
   the glass, prisms in channels with cut corners, latches, a ring of light, a lens beacon, a black pyramid, a cage of hard light. Each
   fills in one point (x, y) of a part, lengths in cells; an edge is smoothed over one point of the map, so a part is made for one RES.
   Then the pictures made from them, a few a step (PARTS). A colour under .03 is what reads as black glass; brighter, it is grey steel. */
import {TAU, bell, clamp, col, coverAt, frac, lamplight, lampOn, lerp, makeMap, noise, paint, quarters, rise, sdBox, shade, soft, sstep} from '../kit.js';
import {brushPictures} from '../brush.js';
import {frostPictures} from '../frost.js';
import {shardPictures} from '../shard.js';
import {shard} from './shard.js';
import {shutters} from './iris.js';

export const RES = 200;      // points a cell the parts are made at
export const RIM = .432;     // a rotor's radius
const CUT = .2;              // where a corner of the line is cut off, from the tile's middle
export const BEND = {cut: CUT};
export const AMBER = [255, 138, 18], PALE = [255, 226, 160], CYAN = [70, 214, 245], ICE = [150, 226, 255], RED = [255, 26, 20];   // as bytes
export const FONT = '"Helvetica Neue",Roboto,system-ui,sans-serif';
const AMBER_LIGHT = [1.5, .6, .06], RED_LIGHT = [1.6, .012, .01];   // the same as light on glass

/* A dark studio: one long cold light above, a cyan strip on the left, the glowing floor below. */
export function env(rx, ry, ro, out) {
  const w = .05 + ro * .42, k = 1 - .5 * ro, base = .05 + .12 * clamp(.3 - ry * .7);
  const A = 2.3 * k * bell((ry + .44 + rx * .2) / w), B = 1.1 * k * bell((rx + .56 - ry * .2) / w), C = .55 * k * bell((ry - .62) / (w * 1.5));
  out[0] = base * .8 + A * .9 + B * .14 + C * .1; out[1] = base + A + B * .85 + C * .7; out[2] = base * 1.2 + A * 1.08 + B * 1.05 + C * .95;
}

/* ---- materials and shapes ---- */
const black = (o, l = .05, ro = .16) => col(o, l * .36, l * .42, l * .48, 1, ro);
const chrome = (o, l = .24, ro = .22) => col(o, l * .62, l * .68, l * .74, 1, ro);
const cover = coverAt(RES);
const turn = (x, y) => Math.atan2(y, x) / TAU;   // where round the middle a point lies, in whole turns
const octagon = (x, y, a, c = Math.SQRT1_2) => Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) * c) - a;
/* A box hw x hh with its corners cut off by c. */
const cutBox = (x, y, hw, hh, c) => Math.max(Math.abs(x) - hw, Math.abs(y) - hh, (Math.abs(x) + Math.abs(y) - hw - hh + c) * Math.SQRT1_2);

/* The distance from a tile's middle line, for the three kinds as motion.js has them unturned. */
function lineD(kind, x, y) {
  if (kind === 'I') return Math.abs(x);
  if (kind === 'T') return Math.min(Math.abs(x), x > 0 ? Math.abs(y) : 9);
  return Math.abs(Math.min(x, -y, (x - y - CUT) * Math.SQRT1_2));
}
/* The prism in its channel, d from the middle, in a surface at `top`. */
function channel(o, d, top) {
  if (d > .104) return;
  if (d > .084) { o.h = top + .012 * clamp((.104 - d) / .008); chrome(o, .3, .2); return; }
  o.h = top - .06 * clamp((.084 - d) / .012); black(o, .03, .3);
  if (d < .062) { o.h = d < .012 ? top - .0075 : top - .055 + .95 * (.062 - d); col(o, .12, .2, .235, .15, .1); lampOn(o, [70, 150, 175], .06); }
}

/* ---- a rotor, and the slab it turns in ---- */
function rotorOf(kind, blades) {
  return (x, y, o) => {
    const r = Math.hypot(x, y), t = turn(x, y), d = lineD(kind, x, y), e = r - RIM;
    o.pd = d;
    if (!cover(o, e)) return;
    const top = r < .372 ? .092 - .1 * r * r : rise(e, .018, .1);
    o.h = top;
    if (r > .372) {   // the rim
      chrome(o, .15, .26);
      if (r > .4 && frac(t * 60) < .4) o.h -= .012;
      if (r < .382) { o.h -= .02; black(o, .02, .5); }
    } else {
      black(o, .055, .13);
      if (d > .125) {
        (blades ? turbine : lens)(o, r, t, top);
        if (d < .131) o.h -= .01;
      }
      if (kind === 'T' && d > .104 && Math.abs(x) + Math.abs(y) < .2) { o.h = top + .014; chrome(o, .24, .2); }
    }
    channel(o, d, kind === 'T' && r < .1 ? top + .004 : r > .372 ? .1 : top);
  };
}
function turbine(o, r, t, top) {
  if (r > .15 && r < .335) {
    const f = frac(t * 28 + r * 5);
    o.h = top - .03 + .032 * f; col(o, .02, .042, .052, 1, .2);
    if (f < .1) { o.h = top - .045; black(o, .01, .6); }
  }
  if (Math.abs(r - .347) < .007 && frac(t * 8) < .62) lampOn(o, CYAN, .3);
}
function lens(o, r, t, top) {
  o.h = top - .016 * frac(r / .046); col(o, .02, .032, .04, 1, .14);
  if (Math.abs(r - .3) < .008 && frac(t * 24) < .55) lampOn(o, CYAN, .28);
  if (r > .318 && r < .362 && frac(t * 12 + .5) < .36) { o.h = top + .012; chrome(o, .2, .24); }
}
/* The slab round a rotor: a round socket with a ring lamp, a stud where four cells meet. */
function socket(x, y, o) {
  const r = Math.hypot(x, y), lip = r - .458, s = 1 - Math.abs(x) - Math.abs(y);
  black(o, .06, .14); o.h = .1;
  if (lip > 0) {
    if (lip < .014) { o.h = .1 + .012 * clamp(lip / .005) * clamp((.014 - lip) / .005); chrome(o, .2, .2); }
    if (s < .085) { o.h = .1 + rise(s - .085, .03, .024); chrome(o, .13, .2); }
    if (s < .03) { o.h = .085; col(o, .02, .08, .1, 0, .2); lampOn(o, CYAN, .22); }
    return;
  }
  o.h = .1 - .12 * clamp(-lip / .006); black(o, .02, .5);
  if (r > .434 && r < .454) { o.h = -.01; col(o, .02, .1, .12, 0, .3); lampOn(o, CYAN, .3); }
  if (r < .42) { o.h = frac(turn(x, y) * 32) < .2 ? -.07 : -.05; black(o, .035, .4); }
  if (r < .2) { o.h = -.03 + rise(r - .2, .02, .02); chrome(o, .16, .24); }
}
/* A latch on the slab's diagonal, its tooth over the rotor's rim, for the corner k quarter turns on from the lower right. */
const latchOf = k => (px, py, o) => {
  const a = (k + .5) * TAU / 4, c = Math.cos(a), s = Math.sin(a), x = px * c + py * s, y = py * c - px * s, e = Math.max(sdBox(x, y, .062, .046), (Math.abs(y) - x) * Math.SQRT1_2 - .052);
  if (!cover(o, e)) return;
  o.h = .1 + rise(e, .012, .034); chrome(o, .15, .22);
  if (Math.abs(x - .02) < .006 && Math.abs(y) < .028) { o.h -= .012; col(o, .02, .1, .12, 0, .2); lampOn(o, CYAN, .45); }
};
/* The prism that closes the gap between two rotors, for a line that runs left to right. */
function bridge(x, y, o) {
  const ax = Math.abs(x), ay = Math.abs(y), e = Math.max(ax - .08, ay - .118, (ax + ay - .172) * Math.SQRT1_2);
  if (!cover(o, e)) return;
  o.h = .1 + rise(e, .01, .02); chrome(o, .2, .2); channel(o, ay, .115);
}
/* The studio's light on a rotor's glass, which stays where it is while the rotor turns under it. */
function gloss(x, y) {
  const r = Math.hypot(x, y), window = sstep(0, .03, Math.hypot(x - .16, y - .5) - .53) * (.1 + .3 * clamp((-y - x * .35 + .02) * 1.9));
  const rim = .3 * soft(r - .355, .012) * clamp((-x - y) * 1.6), low = .16 * soft(r - .345, .02) * clamp((x + y) * 1.7 - .3);
  return [185 - 450 * low, 232, 250, sstep(.372, .355, r) * (window + rim + low)];
}
/* The socket's ring lamp, lit: a soft ring of light. */
const ringOf = c => (x, y) => {
  const d = Math.hypot(x, y) - .444, far = Math.abs(d);
  return [...c.map(v => lerp(v, 255, .35 * soft(d, .009))), .8 * soft(d, .011) + .4 * Math.exp(-far / .035) * sstep(.155, .05, far)];
};
/* Two lights, half a turn apart, that race round the socket, each with its tail behind it. */
function comets(x, y) {
  const d = Math.hypot(x, y) - .444, t = frac(-2 * turn(x, y));
  return [200, 246, 255, 2 * (1 - t) ** 3 * sstep(0, .04, t) * (soft(d, .013) + .4 * Math.exp(-Math.abs(d) / .04) * sstep(.155, .05, Math.abs(d)))];
}

/* ---- black ICE: a pyramid of two glass tiers with a hot tip, over its pit ---- */
export const FACES = 6;   // it is made at this many angles of a quarter turn, so that its facets catch the light as it turns
function pit(x, y, o) {
  const r = Math.hypot(x, y);
  if (!cover(o, r - .44)) return;
  o.h = .1 - .14 * clamp((.44 - r) / .1); black(o, .04, .3);
  if (r > .33 && frac(turn(x, y) * 16) < .08) o.h -= .02;
  if (r > .41) { o.h = .1; chrome(o, .12, .24); }
}
function pyramidAt(face) {
  const a = face * TAU / 4 / FACES, c = Math.cos(a), s = Math.sin(a);
  return (x, y, o) => {
    const u = x * c + y * s, v = y * c - x * s, p = Math.abs(u), q = Math.abs(v), m = Math.max(p, q), e = Math.max(m - .285, (p + q) * Math.SQRT1_2 - .355);
    if (!cover(o, e)) return;
    const upper = m < .17;   // the upper tier overhangs a lit gap
    o.h = upper ? .2 + 1.15 * (.17 - m) : .05 + .62 * (.285 - m); col(o, .04, .034, .038, 1, .16);
    if (m > .17 && m < .188) { o.h = .06; col(o, .02, 0, 0, 0, .4); }
    const w = Math.abs(p - q), ridge = soft(w, .009) + .08 * Math.exp(-w / .03), gap = soft(m - .179, .012) + .12 * Math.exp(-Math.abs(m - .179) / .025), tip = soft(m, .035);
    const edge = Math.max(ridge * (upper ? .8 : .5), .55 * soft(e, .012), gap * .5);
    // one facet at a time takes the studio's light
    const fu = p > q ? Math.sign(u) : 0, fv = p > q ? 0 : Math.sign(v), facing = Math.max(0, -.62 * (fu * c - fv * s) - .78 * (fu * s + fv * c)) ** 3;
    const shine = facing * (.3 + .7 * clamp(upper ? m / .17 : (m - .19) / .1)) * .16;
    o.er = edge + 1.5 * tip + shine * .8; o.eg = .01 * edge + .2 * tip + shine; o.eb = .01 * edge + .1 * tip + shine * 1.15;
  };
}

/* ---- locked ICE: a cage of hard light, eight panes round a lid ---- */
const LID = .19, OUTER = .43;   // from the middle to the lid's edge and to the cage's
export const PANE = .31;        // from the middle to the middle of a pane's picture
/* Which of the eight sides a point lies towards: the side's direction, how far out along it, and how far from the edge to the next. */
function sideOf(x, y) {
  const eighth = TAU / 8, side = Math.floor(frac((Math.atan2(y, x) + eighth / 2) / TAU) * 8), way = side * eighth, off = Math.atan2(y, x) - way, r = Math.hypot(x, y);
  return {side, way, out: r * Math.cos(off), edge: r * Math.sin(eighth / 2 - Math.abs(Math.atan2(Math.sin(off), Math.cos(off))))};
}
function cage(x, y, hot = 0) {
  const {way, out, edge} = sideOf(x, y), lid = out < LID;
  if (out > OUTER + .05) return [0, 0, 0, 0];
  const lit = lid ? .55 + .6 * clamp(-x - y) : .5 + .5 * Math.cos(way + Math.PI * .72), deep = lid ? .4 : clamp((out - LID) / (OUTER - LID));
  const bar = Math.max(soft(out - OUTER, .022), .85 * soft(out - LID, .021), lid ? 0 : .8 * soft(edge, .02) * sstep(OUTER + .02, OUTER, out));
  const halo = Math.max(Math.exp(-Math.abs(out - OUTER) / .035), .7 * Math.exp(-Math.abs(out - LID) / .03), lid || out > OUTER ? 0 : .7 * Math.exp(-edge / .03));
  const body = out < OUTER ? .04 + .46 * lit * lit * (.2 + .8 * deep) : 0, l = clamp(bar * (.55 + .6 * lit) + hot);
  return [lerp(70, 226, l), lerp(178, 250, l), lerp(222, 255, l), Math.min(.94, bar * (.26 + .4 * lit) + halo * .24 + body) * sstep(OUTER + .05, OUTER + .015, out)];
}
const cageHot = (x, y) => { const a = cage(x, y, .3)[3]; return [235, 252, 255, a * a * (.5 + noise(x * 26 + 30, y * 26 + 30, 4))]; };
const pane = (x, y) => sideOf(x + PANE, y).side ? [0, 0, 0, 0] : cage(x + PANE, y);   // the one on the right
const lid = (x, y) => sideOf(x, y).out < LID + .02 ? cage(x, y) : [0, 0, 0, 0];

/* ---- the entry point and the core ---- */
/* A ring of light in an eight-sided block on the left, its channel to the right. */
function gate(x, y, o) {
  const r = Math.hypot(x, y), e = octagon(x, y * .78, .3, .72), ay = Math.abs(y);
  o.pd = Math.abs(r - .17);
  if (!cover(o, e)) return;
  o.h = rise(e, .04, .16); black(o, .07, .16);
  if (Math.abs(e + .055) < .006) o.h -= .012;
  if (r < .235) { o.h = .16 + rise(r - .235, .016, .03); chrome(o, .2, .2); if (r > .212 && frac(turn(x, y) * 24) < .3) o.h -= .014; }
  if (r < .2) { o.h = .1; black(o, .03, .3); }
  if (r < .195 && r > .145) { o.h = .1 + 1.2 * Math.sqrt(Math.max(0, .025 ** 2 - (r - .17) ** 2)); col(o, .42, .34, .22, 0, .1); }
  if (r < .13) { o.h = .1 + .7 * Math.sqrt(.14 ** 2 - r * r); black(o, .06, .1); }
  if (x > .19) channel(o, ay, .17);
}
const gateRing = (x, y) => {
  const d = Math.hypot(x, y) - .17, k = soft(d, .012), far = Math.abs(d);
  return [255, lerp(138, 236, k), lerp(18, 180, k), Math.min(1, soft(d, .02) + .32 * Math.exp(-far / .045) * sstep(.17, .08, far))];
};
/* A lens tower on the right, its channel to the left. */
function beacon(x, y, o) {
  const r = Math.hypot(x, y), ay = Math.abs(y), e = Math.min(octagon(x, y, .335), sdBox(x, y, .27, .47));
  o.pd = r;
  if (!cover(o, e)) return;
  o.h = rise(e, .035, .14); black(o, .07, .16);
  if (ay > .36 && ay < .43 && Math.abs(x) < .18) { o.h -= .02; col(o, .02, .08, .1, 0, .2); if (frac((x + .18) / .09) < .7) lampOn(o, CYAN, .26); }
  if (r < .3) { o.h = .15 + rise(r - .3, .02, .06); chrome(o, .2, .2); if (r > .262 && frac(turn(x, y) * 16) < .35) { o.h -= .03; black(o, .02, .4); } }
  if (r < .245) { o.h = .2 + .03 * (1 - frac(r / .041)) + .1 * (1 - r / .245); col(o, .1, .15, .17, .7, .1); }
  if (r < .06) { o.h = .34; col(o, .3, .36, .38, .3, .08); }
  if (x < -.24) channel(o, ay, .18);
}
/* Its two beams, 6 cells across. */
const beams = c => (x, y) => {
  const r = Math.hypot(x, y) / 3, t = Math.abs(Math.atan2(y, x));
  return [...c, (soft(t, .2) + soft(Math.PI - t, .2)) * clamp(1 - r) ** 2.2 * sstep(0, .03, r)];
};

/* ---- the case round the grid, and the gauge above it ---- */
/* A black slab with cut corners: a plate for the words above, a line of light below, fins of glass and a shaft of light down each side. */
export function caseOf(n, res) {
  const g = n / 2;
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), inner = sdBox(x, y, g, g), e = cutBox(x, y, g + .69, g + .5, .32);
    if (inner < -.02) { o.a = 0; return; }
    if (!cover(o, e, res)) return;
    o.h = rise(e, .06, .17); black(o, .075, .15);
    if (Math.abs(e + .1) < .008) o.h -= .012;
    if (inner < .045) { o.h = .1 + .06 * clamp(inner / .03); chrome(o, .15, .2); return; }
    if (inner < .06) { o.h -= .03; return; }
    if (ay > g) plate(y < 0, ay - g - .27); else fins(ax - g);

    function plate(above, v) {
      const long = above ? Math.min(1.7, g * .7) : g - .35, s = cutBox(x, v, long, above ? .13 : .05, above ? .07 : .03);
      if (s < .02) { o.h += .012; chrome(o, .16, .2); }
      if (s < 0) { o.h = .16 - .06 * clamp(-s / .025); black(o, .025, .12); if (!above) lampOn(o, CYAN, .42 * soft(v, .017) * sstep(0, -.12, s) * (.35 + .65 * soft(x, g * .55))); }
      if (above && ax > long + .15 && ax < g + .1 && Math.abs(v) < .07 && frac((ax - long) / .085) < .55) { o.h -= .04; black(o, .02, .4); }
    }
    function fins(w) {
      if (w > .6) return;
      const u = Math.abs(w - .33), t = frac(y * 7 + Math.sign(x) * w * 2.2), f = Math.abs(y - Math.round(y));
      o.h = .035 + .085 * t; black(o, .1, .16);
      if (t < .12) { o.h = .02; black(o, .01, .6); }
      if (u < .075) { o.h = .12 - .07 * clamp((.06 - u) / .012); chrome(o, .15, .2); }
      if (u < .05) { col(o, .02, .09, .11, 0, .2); lampOn(o, CYAN, .34 * soft(u, .022) * (.45 + .55 * noise(y * 1.7 + 30, x > 0 ? 3 : 9, 4))); }
      if (f < .05) { o.h = .14 + rise(f - .05, .014, .024); chrome(o, .12, .2); }
    }
  };
}
/* The gauge, w x h units: a slab with a long window for the lamp and three for the words. */
export function gaugeOf(w, h, res) {
  const windows = (x, y) => Math.min(cutBox(x, y + .37, w / 2 - .42, .12, .1), cutBox(x + w / 2 - 1.12, y - .2, .72, .27, .14), cutBox(x, y - .2, 1.05, .27, .14), cutBox(x - w / 2 + 1.12, y - .2, .8, .27, .14));
  return (x, y, o) => {
    const s = windows(x, y), e = cutBox(x, y, w / 2 - .02, h / 2 - .02, .26);
    if (!cover(o, e, res)) return;
    o.h = rise(e, .05, .14); black(o, .085, .15);
    if (s < .035) { o.h += .014; chrome(o, .2, .2); }
    if (s < 0) { o.h = .14 - .1 * clamp(-s / .04); black(o, .02, .12); }
  };
}
/* The lamp of an icebreaker held: an eight-sided ring with a light in it. */
const pick = (x, y) => {
  const e = octagon(x, y, .13), l = soft(e, .022);
  return [lerp(80, 220, l), lerp(205, 248, l), 255, Math.min(1, l * .95 + .3 * Math.exp(-Math.abs(e) / .04) * sstep(.12, .05, e) + .75 * sstep(.012, -.012, octagon(x, y, .05)))];
};

/* ---- the pictures, one or a few a step; a part that turns has one for each quarter turn, so the light always falls from the top left ---- */
const map = (w, h, fn, dirt = .15) => makeMap(RES, w, h, fn, {dirt});

export const PARTS = [
  brushPictures, shardPictures(shard, env),
  ...['I', 'L', 'T'].flatMap(kind => [
    ...[true, false].map(blades => function* (pics) {
      const m = yield* map(.88, .88, rotorOf(kind, blades)), name = kind + (blades ? ':blades' : ':lens');
      yield* quarters(pics, `rotor:${name}`, m, env);
      pics[`lamp:${name}`] = yield* lamplight(m, AMBER_LIGHT, {up: .13, reach: .12, power: 1.5});
    }),
    function* (pics) {
      pics[`spill:${kind}`] = yield* paint(60, 2, 2, (x, y) => {   // a live line's light on the slab and the rotors round its own
        const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(lineD(kind, clamp(x, -.5, .5), clamp(y, -.5, .5)) * .85, out);
        return [...AMBER, .5 * Math.exp(-d * d * 14) * sstep(.5, .15, out)];
      });
    },
  ]),
  function* (pics) { pics.socket = yield* shade(yield* map(1.03, 1.03, socket, .2), env); },
  function* (pics) { const m = yield* map(.26, .26, bridge, .2); for (const q of [0, 1]) pics[`bridge:${q}`] = yield* shade(m, env, {q}); },
  function* (pics) { for (let k = 0; k < 4; k++) pics[`latch:${k}`] = yield* shade(yield* map(.2, .2, latchOf(k), .1), env); },
  function* (pics) { pics.gloss = yield* paint(RES, .9, .9, gloss); },
  function* (pics) { pics.ringLit = yield* paint(RES, 1.2, 1.2, ringOf(CYAN)); pics.ringLive = yield* paint(RES, 1.2, 1.2, ringOf(AMBER)); },
  function* (pics) { pics.comets = yield* paint(RES, 1.2, 1.2, comets); },
  function* (pics) {   // the dark over a rotor sunk into the slab, and round one at rest
    pics.deep = yield* paint(RES, .94, .94, (x, y) => [0, 2, 4, sstep(.462, .452, Math.hypot(x, y)) * (.3 + .7 * sstep(.3, .47, Math.hypot(x - .05, y - .07)))]);
    pics.under = yield* paint(80, 1.1, 1.1, (x, y) => [0, 0, 0, .7 * sstep(.47, .41, Math.hypot(x, y))]);
  },
  function* (pics) { pics.cage = yield* paint(RES, 1, 1, (x, y) => cage(x, y)); },
  function* (pics) { pics.cageHot = yield* paint(RES, 1, 1, cageHot); },
  function* (pics) { pics.pane = yield* paint(RES, .5, .5, pane); pics.lid = yield* paint(RES, .5, .5, lid); },
  ...Array.from({length: FACES}, (_, k) => function* (pics) { pics[`pyramid:${k}`] = yield* shade(yield* map(.76, .76, pyramidAt(k), 0), env); }),
  function* (pics) {
    const m = yield* map(.9, .9, pit, .2);
    pics.pit = yield* shade(m, env); pics.pitRed = yield* lamplight(m, RED_LIGHT, {at: [0, 0], up: .16, reach: .2, power: .8});
    pics.dusk = yield* paint(80, 1, 1, (x, y) => [6, 0, 0, .85 * sstep(.4, .2, Math.hypot(x, y))]);   // the pyramid's shadow
  },
  function* (pics) { const m = yield* map(.66, .82, gate); pics.gate = yield* shade(m, env); pics.gateLit = yield* lamplight(m, AMBER_LIGHT, {up: .12, reach: .07, power: 1.6}); pics.gateRing = yield* paint(RES, .7, .7, gateRing); },
  function* (pics) { const m = yield* map(.72, 1, beacon); pics.beacon = yield* shade(m, env); pics.beaconLit = yield* lamplight(m, AMBER_LIGHT, {at: [0, 0], up: .4, reach: .24, power: 2}); },
  function* (pics) { pics.beams = yield* paint(60, 6, 6, beams(CYAN)); pics.beamsLive = yield* paint(60, 6, 6, beams([255, 176, 70])); },
  function* (pics) {
    pics.pick = yield* paint(RES, .5, .5, pick);
    pics.fuse = yield* paint(64, 4, 1, (x, y) => [255, 255, 255, (.13 + .87 * (x / 4 + .5)) * clamp(.95 * soft(y, .16) + .5 * sstep(1, 0, Math.abs(y) * 2))]);   // the clock's light, brightest at its end
  },
  ...shutters(RES, env),
  frostPictures(RES, [{name: 'cage'}]),
];
