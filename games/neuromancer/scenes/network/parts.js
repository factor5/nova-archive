/* Network's parts (README 11.8): wafers of circuits in three layers over a socket of gold pins, a ribbon of five glass fibres, a network
   port, a quantum computer's gold plates, black cubes over a red light, cipher rings of ice, a switch in a rack for a case.
   A part is a function (x, y, o) that gives a map its height and material at one point (kit.js, makeMap); x and y are cells from the
   part's middle. PARTS lists the generators that make every picture that does not depend on the screen or the grid. */
import {TAU, bell, clamp, col, coverAt, frac, hash, lamplight, lampOn, lerp, makeMap, noise, paint, quarters, rise, sdBox, shade, shadowOf, soft, sstep, wireD} from '../kit.js';
import {brushPictures} from '../brush.js';
import {frostPictures} from '../frost.js';
import {shardPictures} from '../shard.js';
import {shard} from './shard.js';
import {blockAt, tracksAt} from './circuits.js';

export const FONT = '"SF Pro Display","Segoe UI",Roboto,system-ui,sans-serif';
export const FIBRES = [[60, 255, 226], [70, 200, 255], [120, 160, 255], [176, 120, 255], [236, 120, 255]];   // the live line: turquoise over blue to violet
export const LAMPS = [[50, 235, 225], [80, 130, 255], [180, 90, 255]];   // what the line throws on the wafers
export const SKY = [96, 176, 255], EMBER = [255, 150, 70], RED = [255, 30, 26], ICE = [176, 222, 255], WHITE = [255, 255, 255];
export const RES = 176;      // points a cell in the parts' maps: enough for the largest tile on a phone
export const BEND = .34;     // the radius of a bent line's corner
export const GAP = .037;     // from one fibre to the next
export const RINGS = [[.395, .052], [.285, .045], [.183, .04]];   // the cipher rings of locked ICE: radius, half their width
const KINDS = ['I', 'L', 'T', 'X'];
const LOOKS = ['die', 'tracks'];   // the two kinds of circuits; a crossing tile (X) is a metal plate instead
const HALF = .46, CUT = .82;       // a wafer's half side, and where its corners are cut off
const CARRIER = .02, FACE = .07, LINE = .1;   // how high the three layers lie on one another

/* What a surface that faces this way reflects: a dark room, a long cold lamp above, a violet one at the left, a little blue from below. */
export function env(rx, ry, ro, out) {
  const w = .06 + ro * .45, k = 1 - .5 * ro, base = .03 + .08 * clamp(.3 - ry * .7);
  const A = 2.1 * k * bell((ry + .46 + rx * .24) / w), B = .9 * k * bell((rx + .58 - ry * .2) / w), C = .4 * k * bell((ry - .62) / (w * 1.5));
  out[0] = base * .6 + A * .8 + B * .6 + C * .12; out[1] = base * .9 + A * .94 + B * .5 + C * .4; out[2] = base * 1.4 + A * 1.16 + B * 1.15 + C;
}

/* ---- materials and shapes ---- */
const metal = (o, l = .1, ro = .3) => col(o, l * .74, l * .86, l * 1.12, 1, ro);
const gold = (o, l, ro = .24) => col(o, l, l * .66, l * .32, 1, ro);
const cover = coverAt(RES);
const map = (w, h, fn, dirt = .15) => makeMap(RES, w, h, fn, {dirt});
/* The distance to a square with its corners cut off; how far a point is from the middle of its own field in a pattern `step` wide; and
   from the nearest of the fibres, y across them. */
const sdCut = (x, y, a = HALF, c = CUT) => Math.max(Math.abs(x) - a, Math.abs(y) - a, (Math.abs(x) + Math.abs(y) - c) * .7071);
const field = (v, step) => frac(v / step + .5) - .5;
const offFibre = y => Math.abs(y - Math.round(y / GAP) * GAP);
const sdHub = (x, y) => sdCut(x, y, .16, .24);
/* The ends of the ribbon where it goes into the port and the core. */
const fibreEnds = (o, y, h) => { o.h = h + 1.2 * Math.sqrt(Math.max(0, .00034 - offFibre(y) ** 2)); col(o, .3, .38, .5, .1, .15); };

/* The carrier: the lowest layer, metal with gold contacts. */
const carrier = (x, y, o) => {
  const e = sdCut(x, y);
  if (!cover(o, e)) return;
  o.h = rise(e, .03, CARRIER + .02); metal(o, .13, .28);
  if (e >= -.045) return;
  o.h = CARRIER; metal(o, .05, .5);
  if (Math.max(Math.abs(field(x, .083)), Math.abs(field(y, .083))) < .27) { o.h += .012; col(o, .34, .2, .07, 1, .3); }
};
/* The circuits: the middle layer, with a groove for the line. o.pd, the distance from the line, is what lamplight() lights it by. */
const faceOf = (kind, look) => (x, y, o) => {
  const e = sdCut(x, y, HALF - .022, CUT - .04), d = wireD(kind, x, y, BEND);
  o.pd = kind === 'X' ? Math.abs(x) : d;   // a crossing's lanes light up one by one, so its lamp is a straight's, turned for the other
  if (!cover(o, e)) return;
  o.h = CARRIER + rise(e, .012, FACE - CARRIER);
  if (e > -.03) { metal(o, .17, .24); return; }
  if (d < .128) { o.h = FACE - .034 * clamp((.128 - d) / .016); col(o, .008, .012, .028, .4, .45); return; }
  if (d < .14) { o.h = FACE + .008; metal(o, .2, .22); return; }
  ({tracks, die, plate})[look](x, y, o);
};
/* The metal of a crossing tile: a screw in every corner, each in a groove, as it is fixed. */
const ofScrew = (x, y) => [Math.abs(x) - .31, Math.abs(y) - .31];
const inGroove = (x, y) => { const e = Math.max(...ofScrew(x, y).map(Math.abs)); return e > .105 && e < .117; };
function plate(x, y, o) {
  const [sx, sy] = ofScrew(x, y), r = Math.hypot(sx, sy);
  metal(o, .1 + .02 * noise(x * 3, y * 60, 6), .3);
  if (inGroove(x, y)) { o.h -= .012; metal(o, .04, .5); }
  if (r >= .062) return;
  o.h += rise(r - .062, .016, .024); metal(o, .24, .2);
  if (Math.abs(sx - sy) < .011 && r < .045) { o.h -= .02; metal(o, .03, .5); }
}
function tracks(x, y, o) {   // fine tracks over a field of contacts
  const t = tracksAt(x, y), b = blockAt(y, x), h = hash(b.id, 3, 84), dot = sstep(.34, .2, Math.hypot(field(x, .04), field(y, .04)));
  col(o, .008 + .014 * h, .02 + .014 * h, .06 + .03 * h, .5, .26);
  if (b.e < .006) o.h -= .006;
  else if (h > .45 && t < .02) { o.h += .008 * dot; col(o, .02 + .07 * dot, .04 + .09 * dot, .09 + .13 * dot, .8, .24); }
  if (t > .02) { o.h = FACE + .008 * t; col(o, .02 + .05 * t, .04 + .12 * t, .09 + .23 * t, .8, .24); }
}
function die(x, y, o) {   // a processor's floor plan, which shines in several colours at once
  const b = blockAt(x, y), h = hash(b.id, 3, 79), g = hash(b.id, 5, 80), sheen = .5 + .5 * Math.sin(x * 5 + y * 7 + h * 6), l = .05 + .07 * g;
  if (b.e < .008) { o.h = FACE - .008; col(o, .01, .016, .03, .5, .5); return; }
  col(o, l * lerp(.35, 1.25, h * sheen), l * lerp(1.05, .55, h), l * 2.1, .8, .2);
  o.h = FACE + (g > .3 && frac(b.across / .026) < .42 ? -.007 : 0) - (frac(b.along / .07) < .12 ? .004 : 0);
}
/* How brightly the circuits themselves light up at a point when they wake, 0 to 1. */
function waking(kind, look, x, y) {
  if (wireD(kind, x, y, BEND) < .14 || sdCut(x, y, HALF - .022, CUT - .04) > -.03) return 0;
  if (look === 'plate') return .7 * inGroove(x, y);
  if (look === 'tracks') return tracksAt(x, y);
  const b = blockAt(x, y);
  return b.e < .012 ? .25 : .75 * hash(b.id, 9, 82) ** 2 * (frac(b.across / .026) < .5 ? 1 : .55);
}
/* The fibres: the highest layer, a ribbon of five in a clamp at every end, in a T a hub where it parts, and in a crossing a bridge that
   carries the ribbon from left to right over the other one. */
const fibresOf = kind => (x, y, o) => {
  const d = wireD(kind, x, y, BEND), m = Math.max(Math.abs(x), Math.abs(y)), hub = kind === 'T' ? sdHub(x, y) : 9;
  o.pd = d; o.a = 0;
  if (m > .485 || (kind === 'X' && bridge(x, y, m, o))) return;
  if (hub < .004) {
    const r = Math.hypot(x, y);
    cover(o, hub); o.h = LINE + rise(hub, .018, .035); metal(o, .2, .24);
    if (hub < -.03) { o.h -= .012; col(o, .02, .03, .07, .6, .14); }
    if (hub < -.05) { o.h += .02 * clamp((.085 - r) / .02); if (r < .085) col(o, .2, .28, .4, .2, .12); }
  } else if (inClamp(m) && d < .122) {
    const e = Math.max(d - .122, m - .474, .4 - m);
    cover(o, e); o.h = LINE + rise(e, .014, .034); metal(o, .24, .22);
    if (Math.abs(m - .437) < .007) { o.h -= .014; metal(o, .05, .5); }
  } else if (d <= .1) glass(o, d, LINE);
};
function glass(o, d, h) {   // the fibres themselves, d across the ribbon
  const f = offFibre(d), r = GAP / 2, c = sstep(r, r * .45, f);
  cover(o, d - .097); o.h = h - .03 + 1.5 * Math.sqrt(Math.max(0, r * r - f * f));
  col(o, .008 + .13 * c, .014 + .25 * c, .035 + .44 * c, .1, .1); lampOn(o, [90, 150, 255], .05 * c * c);
}
/* The bridge of a crossing and the ribbon on it, between two rails; whether this point is part of them. */
const onRail = (x, y) => Math.abs(x) < .25 && Math.abs(y) > .1 && Math.abs(y) < .145;
function bridge(x, y, m, o) {
  const ax = Math.abs(x), ay = Math.abs(y), up = LINE + .05 * sstep(.27, .17, ax);
  if (onRail(x, y)) {
    const e = Math.max(ay - .145, ax - .25);
    cover(o, e); o.h = up + rise(e, .012, .034); metal(o, .26, .22);
    if (Math.abs(ay - .122) < .005) { o.h -= .012; metal(o, .06, .5); }
    return true;
  }
  if (ay > .1 || inClamp(m)) return false;
  glass(o, ay, up);
  return true;
}
const inClamp = m => m > .4 && m < .474;
/* Leave of a map of fibres only its metal, which goes back over the light: the clamps, the hub and the bridge's rails. */
function metalOnly(m, kind) {
  for (let j = 0, i = 0; j < m.H; j++) for (let k = 0; k < m.W; k++, i++) {
    const x = (k + .5 - m.W / 2) / m.res, y = (j + .5 - m.H / 2) / m.res;
    if (!inClamp(Math.max(Math.abs(x), Math.abs(y))) && !(kind === 'T' && sdHub(x, y) < .004) && !(kind === 'X' && onRail(x, y))) m.a[i] = 0;
  }
}
/* The plug that closes over the joint between two wafers, drawn for a line left to right. */
const plug = (x, y, o) => {
  const ay = Math.abs(y), e = Math.max(Math.abs(x) - .062, sdCut(x, y, .135, .175));
  if (!cover(o, e)) return;
  o.h = .12 + rise(e, .014, .035); metal(o, .15, .26);
  if (ay >= .1 || Math.abs(x) >= .034) return;
  o.h -= .012; col(o, .02, .03, .06, .4, .3);
  if (offFibre(ay) < .009) { o.h += .01; col(o, .3, .4, .52, .1, .2); }
};
/* The socket a wafer sits in: a field of gold pins, and metal in the corners it leaves free. */
const socket = (x, y, o) => {
  const e = sdCut(x, y, .478, .86), corner = 1 - Math.abs(x) - Math.abs(y);
  metal(o, .07, .3); o.h = .06;
  if (e > 0) {
    if (corner < .09) { o.h += rise(corner - .09, .02, .02); metal(o, .14, .24); }
    if (corner < .035) { o.h -= .012; col(o, .02, .03, .06, .2, .3); }
    return;
  }
  const r = Math.hypot(field(x, .083), field(y, .083));
  o.h -= .12 * clamp(-e / .012); metal(o, .025, .6);
  if (r < .32 && e < -.05) { o.h += .1 * Math.sqrt(.1024 - r * r); col(o, .5, .3, .1, 1, .24); }
};

/* ---- ICE ---- */
const cipherRing = ([R, w]) => (x, y, o) => {
  const d = Math.abs(Math.hypot(x, y) - R) - w;
  if (!cover(o, d)) return;
  const n = noise(x * 21 + 9, y * 21 + 5, 51), q = clamp(-d / w);
  o.h = .16 + .06 * Math.sqrt(q * (2 - q)) + .012 * n; col(o, .1 + .14 * n, .22 + .2 * n, .42 + .24 * n, .1, .14 + .25 * n);
  o.a = clamp(o.a) * (.3 + .5 * (1 - q) ** 1.5 + .14 * n);
};
/* The cipher on ring k: one key notch, at angle 0, and signs of different lengths. */
const marksOf = k => (x, y) => {
  const [R, w] = RINGS[k], N = [40, 30, 20][k], t = frac(Math.atan2(y, x) / TAU) * N, i = Math.floor(t), key = i === 0;
  if (!key && hash(i, k, 72) < .25) return [0, 0, 0, 0];
  const across = Math.abs(t - i - .5) * TAU * R / N, d = Math.max(across - (key ? .013 : .006), Math.abs(Math.hypot(x, y) - R) - w * (key ? .9 : .2 + .55 * hash(i, k, 71)));
  return [255, 255, 255, (key ? 1 : .6) * (sstep(.005, -.003, d) + .3 * Math.exp(-Math.max(0, d) / .014))];
};
const frost = (x, y) => {
  const n = noise(x * 9 + 4, y * 9 + 7, 52) * .5 + noise(x * 27, y * 27, 53) * .5, d = Math.max(Math.abs(x), Math.abs(y));
  return [lerp(120, 200, n), lerp(176, 226, n), 246, sstep(.01, -.01, sdCut(x, y, .465, .84)) * (.05 + .5 * sstep(.3, .5, d) * n + .05 * n)];
};
/* Black ICE: three kinds of black cube, their edges just lit, and the pit they stand in. */
const cube = v => (x, y, o) => {
  const e = sdBox(x, y, .078, .078, .012), m = Math.max(Math.abs(x), Math.abs(y));
  if (!cover(o, e)) return;
  o.h = rise(e, .02, .09); col(o, .03, .024, .03, 1, .2);
  if (e < -.02 && ((v === 1 && Math.abs(m - .036) < .006) || (v === 2 && frac(y / .03) < .3 && Math.abs(x) < .045))) o.h -= .012;
  if (e > -.012) lampOn(o, RED, .32);
};
const pit = (x, y, o) => {
  const e = sdCut(x, y, .45, .8);
  if (!cover(o, e)) return;
  o.h = .1 - .17 * clamp(-e / .05); col(o, .05, .04, .05, 1, .32);
  if (e < -.06 && Math.abs(frac(e / .05) - .5) < .12) o.h -= .02;
};

/* ---- the entry point and the core ---- */
/* The face of a network port: eight gold contacts, the notch for the latch, two lamps. */
const port = (x, y, o) => {
  const e = sdBox(x, y, .29, .37, .035), px = x + .02;
  if (!cover(o, e)) return;
  o.h = rise(e, .03, .15); metal(o, .24, .26);
  const hole = Math.min(sdBox(px, y + .035, .19, .165, .012), sdBox(px, y - .16, .115, .06, .01), sdBox(px, y - .235, .062, .05, .008));
  if (hole < .022) { o.h += .012; metal(o, .16, .22); }
  if (hole < 0) {
    o.h = .15 - .14 * clamp(-hole / .02); col(o, .012, .015, .03, .5, .5);
    if (y < -.035 && y > -.185 && Math.abs(px) < .168 && Math.abs(field(px, .042)) < .26) { o.h = .05 + .05 * clamp((-y - .03) / .15); col(o, .95, .6, .2, 1, .2); }
  }
  for (const s of [-1, 1]) if (sdBox(px - s * .15, y + .285, .055, .028, .012) < 0) { o.h = .165; col(o, .1, .12, .14, .1, .2); }
  if (x > .18 && Math.abs(y) < .12) { o.h = .15; if (Math.abs(y) < .1) fibreEnds(o, y, .13); }
};
/* The quantum computer, seen from below: gold plates one above the other, loops of cable between them, a chip in the middle. */
const core = (x, y, o) => {
  const r = Math.hypot(x, y), a = Math.atan2(y, x), box = sdCut(x, y, .35, .58), e = Math.min(box, sdBox(x, y, .25, .47, .03));
  o.pd = r;
  if (!cover(o, e)) return;
  o.h = rise(e, .03, .13); metal(o, .13, .28);
  if (box > -.012) { if (Math.abs(y) > .38 && Math.abs(y) < .44 && Math.abs(x) < .2 && frac(x / .06) < .6) { o.h += .014; gold(o, .4); } return; }
  if (r < .325) { o.h = .1; col(o, .015, .018, .035, .6, .4); }
  if (r < .315 && r > .262) { o.h = .16 + rise(Math.abs(r - .288) - .026, .01, .02); gold(o, .42); if (frac(a / TAU * 24) < .2) o.h -= .02; }
  if (r < .262 && r > .19) {
    const t = Math.abs(frac(a / TAU * 20) - .5) * TAU * .226 / 20;
    if (t < .015) { o.h = .13 + 1.6 * Math.sqrt(Math.max(0, .000225 - t * t)) + .05 * Math.sin((r - .19) / .072 * Math.PI); col(o, .62, .46, .3, 1, .2); }
  }
  if (r < .19) { o.h = .2 + rise(r - .19, .012, .02); gold(o, .5); if (r < .176 && r > .14 && frac(a / TAU * 12) < .34) { o.h -= .03; gold(o, .1, .5); } }
  if (r < .125) {
    o.h = .2; col(o, .02, .024, .05, .7, .2);
    if (sdCut(x, y, .078, .13) < 0) { o.h = .235; col(o, .06, .09, .2, .8, .12); if (Math.abs(frac(x / .032) - .5) > .4 || Math.abs(frac(y / .032) - .5) > .4) o.h -= .01; }
  }
  if (x < -.22 && Math.abs(y) < .1 && r > .3) fibreEnds(o, y, .15);
};
/* An orbit of light: three comets on one circle, their heads clockwise (way 1) or the other way round (-1). */
const ORBIT = .33;
const orbitOf = way => (x, y) => {
  const r = Math.hypot(x, y), t = frac(-way * Math.atan2(y, x) / TAU * 3), off = Math.abs(r - ORBIT);
  return [255, 255, 255, (1 - t) ** 2.2 * sstep(0, .03, t) * (soft(off, .012) + .35 * Math.exp(-off / .035) * sstep(.17, .08, off))];
};
/* An icebreaker held: a ring with a gap and a dot in it. */
const breaker = (x, y) => {
  const r = Math.hypot(x, y), a = Math.atan2(y, x) + .9, gap = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .42, ring = gap ? 0 : sstep(.01, -.008, Math.abs(r - .12) - .017), dot = sstep(.01, -.01, r - .05);
  return [lerp(120, 230, dot), lerp(200, 246, dot), 255, ring + dot + .3 * Math.exp(-Math.max(0, r - .12) / .035) * sstep(.24, .15, r)];
};

/* ---- the case and the gauge, made for the screen in index.js ---- */
/* The words' plate reaches this far to each side in the case's upper edge. */
export const plateOf = n => Math.min(1.15, n * .25);
/* A switch in a rack: rows of small ports above and below, bundles of fibre behind glass down the sides, open where the tiles lie. */
export function caseOf(n, res) {
  const g = n / 2;
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), inner = sdBox(x, y, g, g), e = Math.max(sdBox(x, y, g + .69, g + .5, .05), (ax + ay - 2 * g - 1.02) * .7071);
    if (inner < -.02) { o.a = 0; return; }
    if (!cover(o, e, res)) return;
    o.h = rise(e, .04, .15); metal(o, .085 + .02 * noise(x * 2, y * 60, 6), .32);
    if (inner < .04) { o.h = .1 + .05 * clamp(inner / .03); metal(o, .17, .22); } else if (ay > g) rowOfPorts(x, y, o, ax, ay - g - .27); else bundle(x, y, o, ax - g - .33);
  };
  function rowOfPorts(x, y, o, ax, v) {
    const long = y < 0 ? plateOf(n) : 0;
    if (ax < long) {   // the plate for the words
      const s = sdBox(x, v, long - .02, .13, .03);
      if (s < .02) { o.h += .01; metal(o, .16, .22); }
      if (s < 0) { o.h = .15 - .05 * clamp(-s / .02); col(o, .012, .016, .034, .6, .16); }
      return;
    }
    if (ax > g - (y > 0 ? 0 : .1)) {   // a screw in the corner
      const q = Math.hypot(ax - g - .33, v);
      if (q < .07) { o.h += rise(q - .07, .016, .02); metal(o, .2, .22); if (q < .035) o.h -= .03; }
      return;
    }
    const t = (frac(x / .2) - .5) * .2, s = sdBox(t, v, .07, .052, .01);
    if (s < .012) { o.h += .008; metal(o, .13, .24); }
    if (s < 0) {
      o.h = .15 - .05 * clamp(-s / .014); col(o, .01, .012, .024, .5, .4);
      if (v < -.012 && Math.abs(t) < .05 && frac(t / .017) < .5) { o.h += .02; col(o, .4, .25, .09, 1, .3); }
    }
  }
  function bundle(x, y, o, w) {
    const s = Math.abs(w) - .19, f = Math.abs(y - Math.round(y));
    if (s < .02) { o.h += .01; metal(o, .16, .24); }
    if (s < 0) {
      const at = w + .02 * Math.sin(y * 2.1 + (x > 0 ? 1 : 4)), k = Math.round(at / .045), h = hash(k, x > 0 ? 1 : 2, 91);
      o.h = .03 + 1.4 * Math.sqrt(Math.max(0, .00049 - (at - k * .045) ** 2)); col(o, lerp(.03, .11, h), .07 + .05 * h, .2 + .1 * hash(k, 4, 92), .2, .22);
      if (k % 3 === 0) lampOn(o, SKY, .05);
    }
    if (f < .055 && s < .02) { o.h = .14 + rise(f - .055, .014, .024); metal(o, .15, .22); }   // a strap round the bundle
  }
}
export function gaugeOf(w, h, res) {   // the clock's slot above, three windows below: the seconds, the grid's number, the icebreakers
  const openings = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .11, .03), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .06), sdBox(x, y - .2, 1.05, .27, .06), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .06));
  return (x, y, o) => {
    const e = Math.max(sdBox(x, y, w / 2 - .02, h / 2 - .02, .08), (Math.abs(x) + Math.abs(y) - w / 2 - h / 2 + .24) * .7071), s = openings(x, y);
    if (!cover(o, e, res)) return;
    o.h = rise(e, .04, .14); metal(o, .1, .3);
    if (s < .03) { o.h += .012; metal(o, .19, .22); }
    if (s < 0) { o.h = .14 - .09 * clamp(-s / .03); col(o, .01, .014, .03, .6, .16); }
  };
}

/* ---- the pictures of light ---- */
/* The line's colours, from its first fibre at the left to its last: across it a fibre with a pale middle (spectrum), or its glow in the
   air (aura). A strip shows each of its points where that point's colour is. */
const spectrum = x => { const p = clamp(x / 4 + .5) * (FIBRES.length - 1), k = Math.min(FIBRES.length - 2, Math.floor(p)); return FIBRES[k].map((v, i) => lerp(v, FIBRES[k + 1][i], p - k)); };
function* lineLight(pics) {
  pics.spectrum = yield* paint(64, 4, 2, (x, y) => { const d = Math.abs(y), pale = .3 * soft(d, .3); return [...spectrum(x).map(v => lerp(v, 255, pale)), sstep(1, .35, d)]; });
  pics.aura = yield* paint(32, 4, 2, (x, y) => [...spectrum(x), (1 - Math.min(1, y * y)) ** 2.4]);
  // a packet of data, its head to the right, and an arc of light on the processor's lid
  pics.packet = yield* paint(32, 4, 2, (x, y) => { const u = x / 4 + .5; return [255, 255, 255, sstep(0, .8, u) * sstep(1, .93, u) * sstep(1, .2, Math.abs(y))]; });
  pics.arc = yield* paint(32, 4, 2, (x, y) => { const u = x / 4 + .5; return [255, 255, 255, (.12 + .88 * u * u) * sstep(0, .06, u) * sstep(1, .94, u) * (1 - Math.min(1, y * y)) ** 2]; });
  pics.cell = yield* paint(64, 1, 1, (x, y) => [255, 255, 255, sstep(.06, -.06, sdBox(x, y, .42, .42, .2))]);   // of the clock, stretched
}

/* A wafer's picture for every way round it can lie; a crossing tile never turns. */
function* turned(pics, kind, name, m) {
  if (kind === 'X') pics[name + ':0'] = yield* shade(m, env); else yield* quarters(pics, name, m, env);
}

export const PARTS = [
  brushPictures, shardPictures(shard, env), lineLight,
  function* (pics) { yield* quarters(pics, 'carrier', yield* map(.96, .96, carrier, .2), env); },
  ...KINDS.flatMap(kind => (kind === 'X' ? ['plate'] : LOOKS).map(look => function* (pics) {
    const m = yield* map(.96, .96, faceOf(kind, look));
    yield* turned(pics, kind, `face:${kind}:${look}`, m);
    pics[`lamp:${kind}:${look}`] = yield* lamplight(m, [1.15, 1.15, 1.15], {up: .1, reach: .15, power: 2});
    pics[`wake:${kind}:${look}`] = yield* paint(RES, .96, .96, (x, y) => { const l = waking(kind, look, x, y); return [90 + 90 * l, 190, 255, l]; });
  })),
  ...KINDS.map(kind => function* (pics) {
    const m = yield* map(.98, .98, fibresOf(kind), .05);
    yield* turned(pics, kind, 'fibres:' + kind, m);
    pics['cast:' + kind] = yield* shadowOf(m, .8, .05);
    metalOnly(m, kind);
    yield* turned(pics, kind, 'clamps:' + kind, m);
    // the line's light on what lies beside it
    pics['spill:' + kind] = yield* paint(50, 2, 2, (x, y) => {
      const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(wireD(kind, clamp(x, -.5, .5), clamp(y, -.5, .5), BEND) * .85, out);
      return [255, 255, 255, .42 * Math.exp(-d * d * 13) * sstep(.5, .15, out)];
    });
  }),
  function* (pics) {
    pics.socket = yield* shade(yield* map(1.02, 1.02, socket, .25), env);
    const m = yield* map(.16, .3, plug, .1);
    for (const q of [0, 1]) pics['plug:' + q] = yield* shade(m, env, {q});   // the line runs left to right, or up and down
    pics.edge = yield* paint(RES, 1.3, 1.3, (x, y) => { const e = sdCut(x, y); return [255, 255, 255, .85 * soft(e, .013) + .4 * Math.exp(-Math.abs(e) / .045) * sstep(.18, .05, Math.abs(e))]; });
    pics.under = yield* paint(60, 1.5, 1.5, (x, y) => [0, 1, 6, .8 * sstep(.13, -.14, sdCut(x, y, .47, .82))]);
  },
  function* (pics) {
    for (const [k, ring] of RINGS.entries()) {
      pics['ring:' + k] = yield* shade(yield* map(1, 1, cipherRing(ring), 0), env);
      pics['marks:' + k] = yield* paint(RES, 1, 1, marksOf(k));
    }
    pics.frost = yield* paint(RES, 1, 1, frost);
  },
  function* (pics) {
    for (const v of [0, 1, 2]) pics['cube:' + v] = yield* shade(yield* map(.19, .19, cube(v), 0), env);
    const m = yield* map(.96, .96, pit, .2);
    pics.pit = yield* shade(m, env); pics.pitRed = yield* lamplight(m, [1.7, .014, .012], {at: [0, 0], up: .2, reach: .3, power: 1.1});
  },
  function* (pics) {
    pics.port = yield* shade(yield* map(.66, .82, port), env);
    const m = yield* map(.76, 1, core, .12);
    pics.core = yield* shade(m, env); pics.coreLit = yield* lamplight(m, [1.3, 1.3, 1.3], {at: [0, 0], up: .35, reach: .24, power: 2});
    for (const [name, way] of [['orbit:on', 1], ['orbit:back', -1]]) pics[name] = yield* paint(RES, 1, 1, orbitOf(way));
    pics.breaker = yield* paint(RES, .5, .5, breaker);
  },
  frostPictures(RES, [{name: 'frost'}, ...RINGS.flatMap((_, k) => [{name: 'ring:' + k}, {name: 'marks:' + k, a: .5}])]),
];
