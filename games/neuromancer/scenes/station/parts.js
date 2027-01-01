/* Station's parts (README 11.8): modules of a space station over a berth of open truss, a glazed corridor with docking rings, a moored
   shuttle, a domed bridge, a small black hole in a wrung-out berth, plates of ice, a case of truss with tanks in it.
   A part is a function (x, y, o) that gives a map its height and material at one point (kit.js, makeMap); x and y are cells from the
   part's middle. PARTS lists the generators that make every picture that does not depend on the screen or the grid. */
import {TAU, bell, canvasOf, clamp, cloud, col, coverAt, frac, hash, lamplight, lerp, makeMap, noise, paint, quarters, rise, sdBox, sdHex, shade, sstep, wireD} from '../kit.js';
import {brushPictures, clockFluid} from '../brush.js';
import {frostPictures} from '../frost.js';
import {shardPictures} from '../shard.js';
import {shard} from './shard.js';

export const FONT = '"Avenir Next","Segoe UI",Roboto,system-ui,sans-serif';
export const LINE = [[255, 178, 88], [255, 208, 140], [255, 248, 230]];   // the live line, Lamplight: its edge, its middle, its heart
export const UNDER = [120, 66, 18], LAMP = [255, 206, 138];               // the dark colour under it, and what it throws on the modules
export const SKY = [120, 190, 255], GAS = [206, 230, 255], ICE = [170, 220, 255], RED = [255, 40, 24], WARM = [255, 214, 150], WHITE = [255, 255, 255];
export const RES = 176;      // points a cell in the parts' maps: enough for the largest tile on a phone
export const BEND = .34;     // the radius of a bent corridor's corner
export const PLATES = [[0, 0], ...Array.from({length: 6}, (_, k) => [Math.cos((k + .5) * TAU / 6) * .298, Math.sin((k + .5) * TAU / 6) * .298])];   // where the seven plates of locked ICE lie
const KINDS = ['I', 'L', 'T'];
const LOOKS = ['cells', 'quarters'];   // the two kinds of modules: solar cells, or living quarters

/* What a surface that faces this way reflects of space: one hard warm sun from the upper left, blue light from the planet below. */
export function env(rx, ry, ro, out) {
  const w = .07 + ro * .5, k = 1 - .5 * ro, base = .035 + .05 * clamp(.3 - ry * .7);
  const A = 2.3 * k * bell((ry + .5 + rx * .3) / w), B = .7 * k * bell((ry - .58 + rx * .1) / (w * 1.7));
  out[0] = base * .9 + A * 1.06 + B * .16; out[1] = base + A * .98 + B * .44; out[2] = base * 1.25 + A * .86 + B;
}

/* ---- materials and shapes ---- */
const hull = (o, l = .2, ro = .42) => col(o, l * .95, l, l * 1.08, .12, ro);
const steel = (o, l = .2, ro = .3) => col(o, l * .92, l, l * 1.1, 1, ro);
const brass = (o, l = .5, ro = .28) => col(o, l, l * .62, l * .27, 1, ro);
const glass = o => col(o, .015, .024, .048, .3, .1);
const foil = (o, x, y, l = .5) => { const a = noise(x * 22, y * 22, 21), b = noise(x * 9 + 5, y * 9, 22); o.h += .006 * a + .008 * b; brass(o, l * (.85 + .25 * a), .42); };   // crumpled gold foil
const cover = coverAt(RES);
const map = (w, h, fn, dirt = .15) => makeMap(RES, w, h, fn, {dirt});
const halfRound = (d, r, k = 1) => k * Math.sqrt(Math.max(0, r * r - d * d));   // the height of a rod or a dome of radius r, d from its middle
const field = (v, step) => (frac(v / step + .5) - .5) * step;                  // how far v is from the middle of its own field in a pattern `step` wide
const seam = v => Math.abs(frac(v) - .5);                                      // .5 on the seams between plates 1 wide, 0 midway
/* A rod of truss: it lies over what is lower. */
const rod = (o, d, r, z, material) => { if (d >= r) return; const h = z + halfRound(d, r); if (h > o.h) { o.h = h; material(o); } };
/* A module's outline: a square with its corners scooped out, to clear the truss's round nodes. */
const sdModule = (x, y, a = .462, c = .165) => Math.max(sdBox(x, y, a, a, .02), c - Math.hypot(Math.abs(x) - .5, Math.abs(y) - .5));

/* ---- a module ---- */
const DECK = .075, PANE = .06, TUBE = .112, RIB = .1435, CELL = .062;   // the deck's height; half the width of the corridor's glass, and of all of it; from rib to rib; a solar cell
/* How far along the corridor a point lies, for its ribs and the windows beside it. */
function runOf(kind, x, y) {
  if (kind === 'I') return y;
  if (kind === 'T') return x > Math.abs(y) ? x : y;
  if (y <= -BEND) return y + BEND;
  if (x >= BEND) return x - BEND + BEND * TAU / 4;
  return BEND * Math.atan2(y + BEND, BEND - x);
}
/* The frame under a module, seen while it is in the air. */
function chassis(x, y, o) {
  const e = sdModule(x, y, .47, .155), along = Math.abs(x) > Math.abs(y) ? y : x;
  if (!cover(o, e)) return;
  o.h = rise(e, .03, .05); brass(o, .2, .36);
  if (e > -.05 && Math.abs(field(along, .07)) < .011) { o.h -= .02; steel(o, .05, .5); }
}
/* The distance to the nearest window of the living quarters: a row on each side of the corridor. The rim of the deck counts as a window's
   edge, so it is a plain pale band that shines a little when they light up. */
function windowAt(kind, x, y) {
  if (Math.max(Math.abs(x), Math.abs(y)) > .4) return 0;
  return Math.max(Math.abs(Math.abs(wireD(kind, x, y, BEND)) - .185) - .013, Math.abs(field(runOf(kind, x, y) - .025, .05)) - .0135);
}
const cellAt = (x, y) => { const u = frac(x / CELL), w = frac(y / CELL); return {rim: Math.min(u, 1 - u, w, 1 - w), w, i: Math.floor(x / CELL), j: Math.floor(y / CELL)}; };
const deckOf = (kind, look) => (x, y, o) => {
  const e = sdModule(x, y), d = wireD(kind, x, y, BEND);
  o.pd = d;
  if (!cover(o, e)) return;
  o.h = rise(e, .022, DECK);
  if (e > -.028) hull(o, .3, .34);
  else if (d < .135) { o.h = DECK - .03 * clamp((.135 - d) / .02); steel(o, .045, .5); }   // the bed the corridor lies in, and its lip
  else if (d < .15) { o.h = DECK + .008; steel(o, .3, .26); }
  else if (look === 'cells') solar(x, y, o, d, e);
  else quartersDeck(kind, x, y, o);
};
/* Wings of deep blue solar cells in a thin silver frame. */
function solar(x, y, o, d, e) {
  if (d < .19 || e > -.05) { hull(o, .2, .36); o.h += .006; return; }
  const {rim, w, i, j} = cellAt(x, y), h = hash(i, j, 31);
  o.h = DECK - .012;
  if (rim < .07) { col(o, .3, .32, .36, 1, .3); o.h += .003; }
  else if (seam(w * 3) > .44) col(o, .06, .09, .2, 1, .3);
  else col(o, .012 + .014 * h, .03 + .03 * h, .13 + .1 * h, .75, .2);
}
/* Living quarters: a few large pale plates with faint seams, windows, a hatch, a patch of gold foil. */
function quartersDeck(kind, x, y, o) {
  const gx = Math.floor((x + .5) / .25), down = (y + .5) / .3 + .5 * (gx & 1), gy = Math.floor(down), sx = seam((x + .5) / .25), sy = seam(down);
  hull(o, .15 + .045 * hash(gx, gy, 34)); o.h += .004 * hash(gx, gy, 35);
  if (sx > .482 || sy > .485) { o.h -= .005; hull(o, .13, .6); } else if (sx > .4 && sy > .415 && Math.hypot((sx - .43) * .25, (sy - .44) * .3) < .0065) { o.h += .004; steel(o, .3); }
  const win = windowAt(kind, x, y);
  if (win < .008) { o.h = DECK + .006; hull(o, .24); if (win < 0) { o.h -= .012; glass(o); } return; }
  const hx = x + .265, hy = y - .265, r = Math.hypot(hx, hy);
  if (r < .085) {
    o.h = DECK + .016 * clamp((.085 - r) / .015); steel(o, .24, .3);
    if (r < .058) { o.h -= .008; hull(o, .28); }
    if (r < .045 && Math.abs(Math.atan2(hy, hx) * 3 / Math.PI % 1) < .16) o.h -= .006;
    if (r < .014) { o.h += .016; brass(o); }
    return;
  }
  const patch = kind === 'T' ? sdBox(x + .305, y + .15, .1, .08) : sdBox(x + .305, y + .11, .1, .08);
  if (patch < 0 && (kind !== 'T' ? x < -.2 && y < -.02 && y > -.2 : x < -.17 && y < -.06 && y > -.24)) { o.h = DECK + rise(patch, .02, .012); foil(o, x, y, .52); }
}
/* The light of a module's own: in its windows, or the sun on its solar cells. */
const wakeOf = (kind, look) => (x, y) => {
  const e = sdModule(x, y);
  if (e > 0) return [0, 0, 0, 0];
  if (look === 'cells') { const {rim, i, j} = cellAt(x, y); return [70, 140, 255, wireD(kind, x, y, BEND) > .19 && e < -.05 ? .55 * sstep(.05, .3, rim) * (.35 + .65 * hash(i, j, 32)) : 0]; }
  const win = windowAt(kind, x, y);
  return [255, 226, 170, Math.max(sstep(.004, -.004, win), .4 * Math.exp(-Math.max(0, win) / .016))];
};

/* The corridor: a pale pressure hull with a glazed roof, a few ribs across it and a brass docking ring at each end; three meet in a round
   node with a window of six panes. paned(…) is where the light under it shows through. */
const hubE = (kind, x, y) => kind === 'T' ? Math.hypot(x, y) - .165 : 9;
const paneBar = (x, y, r) => r > .1 || Math.abs(frac(Math.atan2(y, x) / TAU * 6 + .5) - .5) * TAU * r / 6 < .009 || Math.abs(r - .045) < .008;
const ribbed = (kind, x, y) => Math.abs(field(runOf(kind, x, y), RIB)) < .011;
const atEnd = (x, y, d) => Math.max(Math.abs(x), Math.abs(y)) > .405 && d < .128;
function paned(kind, x, y) {
  const r = Math.hypot(x, y), d = wireD(kind, x, y, BEND);
  if (hubE(kind, x, y) < 0) return r < .112 && !paneBar(x, y, r);
  return d <= PANE - .008 && !atEnd(x, y, d) && !ribbed(kind, x, y);
}
const tubeOf = kind => (x, y, o) => {
  const d = wireD(kind, x, y, BEND), m = Math.max(Math.abs(x), Math.abs(y)), hub = hubE(kind, x, y), open = paned(kind, x, y);
  o.pd = d; o.a = 0;
  if (m > .487) return;
  if (hub < 0) {
    const r = Math.hypot(x, y);
    cover(o, hub); o.h = .1 + halfRound(r, .165, .62);
    if (r > .148) brass(o, .5); else if (r >= .112) hull(o, .44, .32); else if (open) { o.h -= .012; col(o, .014, .024, .05, .3, .08); } else hull(o, .4, .3);
  } else if (atEnd(x, y, d)) {
    const e = Math.max(d - .128, .405 - m, m - .482);
    cover(o, e); o.h = .09 + halfRound(d, .13, .6) + rise(e, .012, .014); brass(o, .5, .26);
    if (Math.abs(m - .444) < .008) { o.h -= .016; steel(o, .05, .5); }
  } else if (d <= TUBE) {
    cover(o, d - TUBE); o.h = .07 + halfRound(d, TUBE, .85); hull(o, .46, .34);
    if (ribbed(kind, x, y)) { o.h += .008; hull(o, .5, .3); return; }
    if (d >= PANE) return;
    o.h -= .012 * clamp((PANE - d) / .008);
    if (open) { const c = clamp(1 - d / PANE); col(o, .03 + .05 * c, .055 + .08 * c, .1 + .13 * c, .3, .1); } else steel(o, .3, .26);
  }
};
/* The collar that slides shut over the joint of two modules, for a corridor that runs left to right. */
function collar(x, y, o) {
  const ay = Math.abs(y), e = sdBox(x, y, .052, .14, .02);
  if (!cover(o, e)) return;
  o.h = .1 + halfRound(ay, .145, .62) + rise(e, .012, .012); steel(o, .36, .26);
  if (Math.abs(x) < .04 && seam(x / .026 + .5) > .3) { o.h -= .014; steel(o, .06, .5); }
  if (Math.abs(ay - .1) < .014 && Math.abs(x) < .014) { o.h += .008; brass(o); }
}
/* The berth under a module: open truss, a docking cross, a quarter of a round brass node in each corner. */
function berth(x, y, o) {
  const ax = Math.abs(x), ay = Math.abs(y), q = Math.hypot(ax - .5, ay - .5), r = Math.hypot(x, y);
  o.h = -.12; steel(o, .012, .6);
  rod(o, Math.abs(ax - ay) * .7071, .026, -.06, o => steel(o, .13, .34));
  rod(o, Math.min(Math.abs(ax - .24), Math.abs(ay - .24)), .014, -.07, o => steel(o, .1, .36));
  rod(o, Math.min(.5 - ax, .5 - ay), .03, -.01, o => hull(o, .3, .36));
  if (Math.abs(r - .15) < .03) { o.h = -.02 + halfRound(r - .15, .03, .8); brass(o, .34, .3); }
  else if (r < .12) { o.h = -.05; hull(o, .1, .4); if (Math.min(ax, ay) < .012) { o.h += .01; col(o, .7, .72, .74, 0, .4); } }
  if (q >= .135) return;
  o.h = .01 + halfRound(q, .135, .75); brass(o, .46, .24);
  if (q < .06) { o.h = .1; steel(o, .3, .24); if (q < .036) { o.h -= .01; glass(o); } } else if (Math.abs(q - .1) < .007) o.h -= .012;
}

/* ---- ICE ---- */
/* Locked: one six-sided plate, clear in the middle and white at its edge. */
const plateOf = v => (x, y, o) => {
  const e = sdHex(x, y, .143), n = noise(x * 17 + v * 7, y * 17, 51), fine = noise(x * 46, y * 46 + v * 5, 52), deep = clamp(-e / .143);
  if (!cover(o, e)) return;
  o.h = .16 + rise(e, .035, .05) + .012 * n; col(o, .1 + .15 * n, .24 + .2 * n, .44 + .24 * n, .1, .12 + .2 * fine);
  o.a = clamp(o.a) * (.34 + .56 * (1 - clamp(deep * 3.4)) + .22 * sstep(.45, .85, n) + .06 * fine);
};
/* Black: the berth, wrung round and drawn down into the middle; and what turns over it. */
function well(x, y, o) {
  const e = sdModule(x, y), r = Math.hypot(x, y), turned = (Math.atan2(y, x) + 1.5 * Math.log(r + .05)) / TAU * 11, step = Math.log(r + .02) * 3.1 + .3 * hash(Math.floor(turned + 40), 1, 53);
  if (!cover(o, e)) return;
  o.h = rise(e, .02, .06) - .16 * clamp(1 - r / .5) ** 1.4; hull(o, .045 * clamp(r * 2.2), .4);
  if (e > -.022) hull(o, .22); else if (seam(turned) > .45 || frac(step) < .07) { o.h -= .014; steel(o, .012, .6); }
}
function disc(x, y) {   // red-hot matter in a spiral, paler towards the hole
  const r = Math.hypot(x, y), s = Math.atan2(y, x) + 3.2 * Math.log(r + .03), h = sstep(.36, .19, r);
  const n = .5 * noise(Math.cos(s) * 3 + 9, Math.sin(s) * 3 + r * 26, 64) + .5 * noise(Math.cos(s) * 5 + 4, Math.sin(s) * 5 + r * 60, 65);
  const a = sstep(.16, .2, r) * sstep(.5, .3, r) * clamp(.12 + 1.25 * n * (.35 + .75 * h));
  return [255, lerp(26, 176, h * h * (.4 + .8 * n)), lerp(14, 110, h ** 3 * n * 1.4), 1 - (1 - a) ** 2];
}
function lens(x, y) {   // light bent round the hole's edge, stronger at the top
  const r = Math.hypot(x, y), d = r - .163;
  return [255, 150, 104, (.6 - .4 * y / (r + 1e-6)) * (Math.exp(-((d / .012) ** 2)) + .4 * Math.exp(-Math.abs(d) / .035) * (d > -.02 ? 1 : 0) * sstep(.18, .06, d))];
}

/* ---- the ends of the line ---- */
/* The entry point: a shuttle on its pad at the airlock, its nose to the station. */
function shuttle(x, y, o) {
  const pad = sdBox(x, y, .3, .42, .05), ay = Math.abs(y), w = .105 * Math.sqrt(clamp((.262 - x) / .2));
  const wing = Math.max(ay - .34, ay * .62 + x - .12, -x - .25, .06 - ay), pod = Math.max(Math.abs(ay - .1) - .03, x + .2, -x - .33);
  if (cover(o, pad)) {
    o.h = rise(pad, .03, .09); hull(o, pad > -.03 ? .26 : .12);
    if (pad <= -.03) { o.h -= .02; if (Math.abs(pad + .055) < .008) col(o, .55, .42, .14, 0, .5); if (seam(x / .1) > .46) o.h -= .008; }
  }
  if (wing < .004) {
    o.a = Math.max(o.a, .5 - wing * RES); o.h = .13 + rise(wing, .02, .025); hull(o, .5, .36);
    if (wing > -.026) col(o, .02, .022, .028, .1, .4); else if (Math.abs(ay - .215) < .006) o.h -= .008;
  }
  if (pod < 0) { o.a = 1; o.h = .15 + halfRound(ay - .1, .032); steel(o, .16, .3); if (x < -.29) brass(o, .4); }
  if (x > -.31 && x < .262 && ay < w) {   // the body: a dark nose, the cockpit's two panes, the closed doors of its hold
    o.a = 1; o.h = .15 + halfRound(ay, Math.max(w, .001), 1.05); hull(o, .62, .3);
    if (x > .18) col(o, .025, .027, .033, .1, .36);
    else if (x > .1 && x < .15 && ay < .062 && ay > .008) { o.h -= .008; col(o, .02, .03, .05, .4, .08); }
    else if (x < .06 && x > -.2 && ay < .058) { hull(o, .5); if (ay < .005 || seam((x + .2) / .13) > .46) { o.h -= .01; hull(o, .16); } }
  }
  if (x > .24 && x < .33 && ay < .128) { o.a = 1; o.h = .13 + halfRound(ay, .13, .55); brass(o, .5); if (Math.abs(x - .285) < .01) { o.h -= .02; steel(o, .05, .5); } }
}
/* The core: the bridge under its dome, three rings of windows (radius, how many). */
const DECKS = [[.232, 34], [.168, 24], [.104, 14]];
function bridge(x, y, o) {
  const r = Math.hypot(x, y), a = Math.atan2(y, x), e = Math.min(sdModule(x, y * .82, .35, .33), r - .345);
  o.pd = r;
  if (!cover(o, e)) return;
  o.h = rise(e, .03, .11); hull(o, .22);
  if (r > .345) { if (Math.abs(Math.abs(x) - .2) < .035 && Math.abs(y) > .33) { o.h += .02; foil(o, x, y, .45); } }
  else if (r > .272) { o.h = .13 + halfRound(r - .308, .037, .9); brass(o, .5, .25); if (frac(a / TAU * 18) < .12) { o.h -= .016; steel(o, .06, .5); } }
  else {
    o.h = .1 + halfRound(r, .272, .5); hull(o, .1, .3);
    for (const [R, N] of DECKS) if (Math.abs(r - R) < .026) { o.h -= .012; hull(o, .26, .3); if (Math.abs(r - R) < .014 && seam(a / TAU * N) < .32) { o.h -= .01; glass(o); } }
    if (r < .06) { o.h += .02; steel(o, .3, .22); if (r < .035) glass(o); }
  }
  if (x < -.24 && Math.abs(y) < .128) { o.h = .13 + halfRound(y, .13, .55); brass(o, .5); if (Math.abs(x + .31) < .01) o.h -= .02; }
}
const ringOf = ([R, N]) => (x, y) => {   // one ring of its windows, lit
  const r = Math.hypot(x, y), off = Math.abs(r - R) - .014, e = Math.max(off, (seam(Math.atan2(y, x) / TAU * N) - .32) * TAU * R / N);
  return [255, 255, 255, sstep(.004, -.004, e) + .35 * Math.exp(-Math.max(0, off) / .014)];
};

/* ---- the case and the gauge, made for the screen in index.js ---- */
export const signOf = n => Math.min(1.1, n / 4);              // half the width of the plate with the words
export const WINDOW = .125;                                   // from one window in the case's decks to the next
/* Decks with windows above and below the n x n tiles, open truss with tanks of gold foil in it down the sides. */
export function caseOf(n, res) {
  const g = n / 2, half = signOf(n);
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), inner = sdBox(x, y, g, g);
    if (inner < -.02) { o.a = 0; return; }
    const e = Math.max(sdBox(x, y, g + .69, g + .5, .1), .2 - Math.hypot(ax - g - .72, ay - g - .53));   // its corners are scooped out too
    if (!cover(o, e, res)) return;
    o.h = rise(e, .05, .14); hull(o, .115 + .02 * noise(x * 3, y * 3, 6), .36);
    if (inner < .045) { o.h = .1 + .05 * clamp(inner / .03); hull(o, .32, .3); } else if (ay > g) deckAt(x, y, o); else trussAt(x, y, o);
  };
  function deckAt(x, y, o) {
    const ax = Math.abs(x), v = Math.abs(y) - g - .27, sign = y < 0 && ax < half;
    if (sign) {
      const s = sdBox(x, v, half - .02, .13, .05);
      if (s < .02) { o.h += .012; brass(o, .4); }
      if (s < 0) { o.h = .15 - .04 * clamp(-s / .02); col(o, .014, .02, .036, .4, .2); }
    } else if (Math.abs(frac(x / .5 + .5 * (g % 1)) - .5) < .012) { o.h -= .014; hull(o, .07, .6); }
    else if (ax > g - .02) {   // a brass bolt in each corner
      const q = Math.hypot(ax - g - .33, v - .01);
      if (q < .085) { o.h += halfRound(q, .085, .7); brass(o, .46, .24); if (q < .03) { o.h += .004; steel(o, .3); } }
    } else {
      const s = sdBox(field(x - WINDOW / 2, WINDOW), v, .034, .042, .012);
      if (s < .012) { o.h += .006; hull(o, .3); }
      if (s < 0) { o.h -= .016; glass(o); }
      if (Math.abs(v - .14) < .012) { o.h += .008; brass(o, .42); }
    }
  }
  function trussAt(x, y, o) {
    const w = Math.abs(x) - g - .33, t = frac(y + g % 1), right = x > 0;
    if (Math.abs(w) > .22) { hull(o, .26, .34); return; }
    o.h = -.1; steel(o, .012, .6);
    const tank = sdBox(w, t - .5, .13, .33, .13), slant = .19 * (1 - 4 * Math.abs(t - .5));
    if (tank < 0 && hash(Math.floor(y + g), right ? 1 : 2, 91) < .62) { o.h = -.06 + halfRound(.13 + tank, .13, .9); foil(o, w + (right ? 3 : 0), y, .4); if (Math.abs(Math.abs(t - .5) - .14) < .02) { o.h += .01; steel(o, .26); } }
    rod(o, Math.abs(w - (right ? slant : -slant)) * .8, .02, .06, o => steel(o, .3, .3));
    rod(o, Math.abs(Math.abs(w) - .19), .026, .08, o => hull(o, .4, .32));
    rod(o, Math.min(t, 1 - t), .034, .08, o => hull(o, .4, .32));
  }
}
export function gaugeOf(w, h, res) {   // the clock's slot above, three windows below: the seconds, the grid's number, the icebreakers
  const openings = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .11, .11), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .12), sdBox(x, y - .2, 1.05, .27, .12), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .12));
  return (x, y, o) => {
    const e = sdBox(x, y, w / 2 - .02, h / 2 - .02, .22), s = openings(x, y);
    if (!cover(o, e, res)) return;
    o.h = rise(e, .05, .14); hull(o, .125, .36);
    if (Math.abs(field(x, 1.35)) < .011) { o.h -= .012; hull(o, .07, .6); }
    if (s < .035) { o.h = .152; brass(o, .4); }
    if (s < 0) { o.h = .14 - .08 * clamp(-s / .03); col(o, .012, .018, .034, .4, .2); }
  };
}

/* ---- the pictures ---- */
/* A copy of a picture without what draw(g, width, height) takes from it; how: 'destination-in' keeps what is drawn, 'destination-out' what is not. */
function cut(pic, how, draw) {
  const c = canvasOf(pic.c.width, pic.c.height), g = c.getContext('2d');
  g.drawImage(pic.c, 0, 0); g.globalCompositeOperation = how; draw(g, c.width, c.height);
  return {c, w: pic.w, h: pic.h};
}
const outline = (e, thin, wide, far, halo) => [255, 255, 255, .8 * Math.exp(-((e / thin) ** 2)) + halo * Math.exp(-Math.abs(e) / wide) * sstep(far, far * .28, Math.abs(e))];   // soft light along an edge
const glare = (x, y) => clamp((.42 - Math.abs(x)) / .04) * clamp((.23 - Math.abs(y)) / .04);   // nothing at a jet's picture's own sides

export const PARTS = [
  brushPictures, shardPictures(shard, env),
  function* (pics) { pics.chassis = yield* shade(yield* map(.98, .98, chassis, .2), env); },   // the same from all four sides
  ...KINDS.flatMap(kind => LOOKS.map(look => function* (pics) {
    const name = kind + ':' + look, m = yield* map(.96, .96, deckOf(kind, look), .3);
    yield* quarters(pics, 'deck:' + name, m, env);
    pics['lamp:' + name] = yield* lamplight(m, [1.2, 1.2, 1.2], {up: .13, reach: .16, power: 1.9});
    pics['wake:' + name] = yield* paint(RES, .96, .96, wakeOf(kind, look));
  })),
  ...KINDS.map(kind => function* (pics) {
    yield* quarters(pics, 'tube:' + kind, yield* map(.98, .98, tubeOf(kind), .12), env);
    const roof = yield* paint(RES, .98, .98, (x, y) => [0, 0, 0, paned(kind, x, y) ? 1 : 0]);
    for (let q = 0; q < 4; q++) pics[`ribs:${kind}:${q}`] = cut(pics[`tube:${kind}:${q}`], 'destination-out', g => g.drawImage(roof.c, 0, 0));   // what stands over the light
    pics['spill:' + kind] = yield* paint(50, 2, 2, (x, y) => {   // light over the edge, onto the modules beside it
      const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(wireD(kind, clamp(x, -.5, .5), clamp(y, -.5, .5), BEND) * .85, out);
      return [255, 255, 255, .4 * Math.exp(-d * d * 14) * sstep(.5, .15, out)];
    });
  }),
  function* (pics) {
    pics.berth = yield* shade(yield* map(1.02, 1.02, berth, .3), env);   // a little over its cell, so that no gap shows between two
    const m = yield* map(.14, .32, collar, .1);
    for (const q of [0, 1]) {   // whole, and in halves: the left or upper one, the right or lower one
      const whole = pics['collar:' + q] = yield* shade(m, env, {q});
      for (const half of [0, 1]) pics[`collar:${q}:${half}`] = cut(whole, 'destination-in', (g, w, h) => g.fillRect(half ? w / 2 : 0, 0, w / 2, h));
    }
  },
  function* (pics) {
    pics.edge = yield* paint(RES, 1.3, 1.3, (x, y) => outline(sdModule(x, y), .013, .045, .18, .4));
    pics.under = yield* paint(60, 1.5, 1.5, (x, y) => [0, 1, 6, .85 * sstep(.13, -.14, sdModule(x, y, .47))]);
    pics.jet = yield* paint(100, .9, .5, (x, y) => {   // gas from a nozzle at its left end
      const u = clamp((x + .4) / .8), w = .018 + .15 * u ** .8, n = .8 + 1.4 * noise(x * 13 - 2, y * 22, 61) * noise(x * 31, y * 40, 62);
      return [214, 234, 255, glare(x, y) * (x < -.4 ? 0 : Math.exp(-((y / w) ** 2)) * (1 - u) ** 1.7 * n * sstep(0, .03, u)) + .8 * Math.exp(-(((x + .37) / .05) ** 2) - (y / .02) ** 2) * clamp((x + .45) / .04)];
    });
    pics.puff = yield* paint(70, 1, 1, (x, y) => { const r = Math.hypot(x, y) * 2; return [206, 226, 250, r < 1 ? clamp((cloud(x * 5 + 3, y * 5, 63, 4) - .25) * 2) * (1 - r) ** 1.3 : 0]; });
  },
  function* (pics) {
    for (const v of [0, 1, 2]) pics['plate:' + v] = yield* shade(yield* map(.36, .36, plateOf(v), 0), env);
    pics.rim = yield* paint(RES, .44, .44, (x, y) => outline(sdHex(x, y, .143), .009, .03, .07, .3));
  },
  function* (pics) {
    const m = yield* map(.96, .96, well, .2);
    pics.well = yield* shade(m, env); pics.wellRed = yield* lamplight(m, [1.8, .1, .04], {at: [0, 0], up: .22, reach: .15, power: 1.1});
    pics.disc = yield* paint(RES, 1, 1, disc);
    pics.lens = yield* paint(RES, .7, .7, lens); pics.hole = yield* paint(RES, .5, .5, (x, y) => [3, 0, 2, sstep(.16, .143, Math.hypot(x, y))]);
  },
  function* (pics) {
    pics.shuttle = yield* shade(yield* map(.72, .9, shuttle), env);
    const m = yield* map(.8, .96, bridge);
    pics.bridge = yield* shade(m, env); pics.bridgeLit = yield* lamplight(m, [1.3, 1.3, 1.3], {at: [0, 0], up: .4, reach: .24, power: 1.6});
  },
  function* (pics) {
    for (const [k, deck] of DECKS.entries()) pics['ring:' + k] = yield* paint(RES, .7, .7, ringOf(deck));
    pics.car = yield* paint(64, 2, 2, (x, y) => [255, 255, 255, sstep(1, .4, Math.hypot(Math.max(0, Math.abs(x) - .3) / .7, y))]);   // a car of light along the corridor, its ends round and soft
    pics.beam = yield* paint(70, 2, 2, (x, y) => { const r = Math.hypot(x, y); return [255, 255, 255, r < 1 ? .8 * Math.exp(-((Math.atan2(y, x) / .2) ** 2)) * (1 - r) ** 1.4 * sstep(.02, .1, r) : 0]; });   // to the right
    pics.breaker = yield* paint(RES, .5, .5, (x, y) => {   // a star with four points
      const r = Math.hypot(x, y), k = sstep(.2, .15, (Math.sqrt(Math.abs(x)) + Math.sqrt(Math.abs(y))) ** 2);
      return [lerp(130, 240, k), lerp(200, 250, k), 255, Math.min(1, k + .45 * Math.exp(-r / .06) * sstep(.24, .14, r))];
    });
    pics.fluid = yield* clockFluid();
  },
  frostPictures(RES, PLATES.flatMap(([x, y], k) => [{name: 'plate:' + k % 3, x, y}, {name: 'rim', x, y, a: .3}])),
];
