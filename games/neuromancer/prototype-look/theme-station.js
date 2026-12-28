/* PROTOTYPE, throwaway. Theme "Station" (README 11.8): modules of a space station berthed in an open truss, a glazed corridor whose lamps
   come on, a turn that undocks the module and spins it on jets of gas, plates of ice, a small black hole, a moored shuttle, a domed
   bridge; behind it all a station still being built, over a planet at sunrise. The line's colour is open: LINES (?line=). */
const RES = 200, BEND = .34, TAUQ = Math.PI / 2, SKY = [120, 190, 255], GAS = [206, 230, 255], ICE = [170, 220, 255], RED = [255, 40, 24], WARM = [255, 214, 150];
const SANS = '"Avenir Next","Segoe UI",Roboto,system-ui,sans-serif', mod = (v, m = 1) => ((v % m) + m) % m, bell = v => v < 3 && v > -3 ? Math.exp(-v * v) : 0;
/* c: the light's edge, middle and heart. body: under it. lamp: what it throws on the module. low: the clock when it runs out. */
const LINES = {
  lamplight: {name: 'Lamplight', c: [[255, 178, 88], [255, 208, 140], [255, 248, 230]], body: [120, 66, 18], lamp: [255, 206, 138], low: [255, 126, 60]},
  aurora: {name: 'Aurora', c: [[30, 222, 168], [92, 255, 206], [226, 255, 244]], body: [0, 78, 62], lamp: [52, 240, 180], low: [255, 176, 60]},
  sunrise: {name: 'Sunrise', c: [[255, 96, 120], [255, 146, 150], [255, 232, 226]], body: [120, 20, 40], lamp: [255, 112, 124], low: [255, 196, 70]},
};
const LN = () => LINES[ui.line] || LINES.lamplight;
/* Space: one hard warm sun from the upper left, blue light from the planet below, nothing else. */
function env(rx, ry, ro, out) {
  const w = .07 + ro * .5, k = 1 - .5 * ro, A = 2.3 * k * bell((ry + .5 + rx * .3) / w), B = .7 * k * bell((ry - .58 + rx * .1) / (w * 1.7)), base = .035 + .05 * clamp(.3 - ry * .7);
  out[0] = base * .9 + A * 1.06 + B * .16; out[1] = base + A * .98 + B * .44; out[2] = base * 1.25 + A * .86 + B;
}
const col = (o, r, g, b, m, ro) => { o.r = r; o.g = g; o.b = b; o.m = m; o.ro = ro; o.p = 0; };
const hull = (o, l = .2, ro = .42) => col(o, l * .95, l, l * 1.08, .12, ro), steel = (o, l = .2, ro = .3) => col(o, l * .92, l, l * 1.1, 1, ro), brass = (o, l = .5, ro = .28) => col(o, l, l * .62, l * .27, 1, ro);
const foil = (o, x, y, l = .5) => { const a = noise(x * 22, y * 22, 21), b = noise(x * 9 + 5, y * 9, 22); o.h += .006 * a + .008 * b; brass(o, l * (.85 + .25 * a), .42); };
const lampOn = (o, c, k = 1) => { o.er = c[0] / 255 * k; o.eg = c[1] / 255 * k; o.eb = c[2] / 255 * k; };
const dome = (d, r, k = 1) => k * Math.sqrt(Math.max(0, r * r - d * d));
/* A module's outline: a square with its corners scooped out, to clear the truss's round nodes. */
const module = (x, y, a = .462, c = .165) => Math.max(sdBox(x, y, a, a, .02), c - Math.hypot(Math.abs(x) - .5, Math.abs(y) - .5));
const tints = new Map();
function tinted(p, c) {
  const k = (p.id || (p.id = ++sizedTo.n)) + ':' + c.join(); let t = tints.get(k); if (t) return t;
  const cv = canvasOf(p.c.width, p.c.height), x = cv.getContext('2d'); x.drawImage(p.c, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = rgba(c); x.fillRect(0, 0, cv.width, cv.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(p.c, 0, 0);
  t = {c: cv, w: p.w, h: p.h}; tints.set(k, t); return t;
}
const added = (g, f) => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };

/* ---- the corridor's way across a tile, by its true length ---- */
function along(a, b, t) {
  const A = [SIDE[a][0] * 2, SIDE[a][1] * 2], B = [SIDE[b][0] * 2, SIDE[b][1] * 2]; if (BACK[a] === b) return [A[0] * (.5 - t), A[1] * (.5 - t)];
  const s = .5 - BEND, q = BEND * TAUQ, l = t * (2 * s + q); if (l <= s) return [A[0] * (.5 - l), A[1] * (.5 - l)]; if (l >= s + q) { const d = BEND + l - s - q; return [B[0] * d, B[1] * d]; }
  const f = (l - s) / BEND, c = Math.cos(f), n = Math.sin(f); return [(A[0] + B[0]) * BEND - B[0] * BEND * c - A[0] * BEND * n, (A[1] + B[1]) * BEND - B[1] * BEND * c - A[1] * BEND * n];
}
/* How far along the corridor a point lies, for its ribs and windows. */
function runOf(kind, x, y) {
  if (kind === 'I') return y; if (kind === 'T') return x > Math.abs(y) ? x : y;
  if (y <= -BEND) return y + BEND; if (x >= BEND) return x - BEND + BEND * TAUQ; return BEND * Math.atan2(y + BEND, BEND - x);   // round the corner, from the top to the right
}

/* ---- a module ---- */
const DECK = .075, PANE = .06, TUBE = .112, RIB = .1435, cells = (x, y) => [mod(x / .062), mod(y / .062)];
function chassisFn(x, y, o) { const e = module(x, y, .47, .155); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = rise(e, .03, .05); brass(o, .2, .36); if (e > -.05 && Math.abs(mod((Math.abs(x) > Math.abs(y) ? y : x) / .07) - .5) < .16) { o.h -= .02; steel(o, .05, .5); } }
/* Where a hull module has windows: rows beside the corridor, and one on the free side. */
const windowsAt = (kind, x, y) => { const d = wireD(kind, x, y, BEND), s = runOf(kind, x, y); if (Math.max(Math.abs(x), Math.abs(y)) > .4) return 0; const a = Math.abs(d - .185), b = Math.abs(mod(s / .05) - .5) * .05; return Math.max(a - .013, b - .0135); };
function deckFn(kind, v) {
  return (x, y, o) => {
    const e = module(x, y), d = wireD(kind, x, y, BEND); o.pd = d; o.a = .5 - e * RES; if (o.a <= 0) return; o.h = rise(e, .022, DECK);
    if (e > -.028) { hull(o, .3, .34); return; }
    if (d < .135) { o.h = DECK - .03 * clamp((.135 - d) / .02); steel(o, .045, .5); return; }
    if (d < .15) { o.h = DECK + .008; steel(o, .3, .26); return; }
    if (v) {   // wings of solar cells, deep blue, in a thin silver frame
      if (d < .19 || e > -.05) { hull(o, .2, .36); o.h += .006; return; }
      const [u, w] = cells(x, y), m = Math.min(u, 1 - u, w, 1 - w); o.h = DECK - .012; if (m < .07) { col(o, .3, .32, .36, 1, .3); o.h += .003; return; }
      const h = hash(Math.floor(x / .062), Math.floor(y / .062), 31), f = Math.abs(mod(w * 3) - .5) > .44; col(o, .012 + .014 * h, .03 + .03 * h, .13 + .1 * h, .75, .2); if (f) col(o, .06, .09, .2, 1, .3);
    } else {   // living quarters: pale plates, windows, a hatch, a patch of gold foil
      const gx = Math.floor((x + .5) / .25), oy = .5 * (gx & 1), gy = Math.floor((y + .5) / .3 + oy), l = .15 + .045 * hash(gx, gy, 34), sx = Math.abs(mod((x + .5) / .25) - .5), sy = Math.abs(mod((y + .5) / .3 + oy) - .5); hull(o, l); o.h += .004 * hash(gx, gy, 35); if (sx > .482 || sy > .485) { o.h -= .005; hull(o, .13, .6); } else if (sx > .4 && sy > .415 && Math.hypot((sx - .43) * .25, (sy - .44) * .3) < .0065) { o.h += .004; steel(o, .3); }
      const win = windowsAt(kind, x, y); if (win < .008) { o.h = DECK + .006; hull(o, .24); if (win < 0) { o.h -= .012; col(o, .015, .022, .04, .3, .12); } return; }
      const px = -.265, py = .265, q = Math.hypot(x - px, y - py); if (q < .085) { o.h = DECK + .016 * clamp((.085 - q) / .015); steel(o, .24, .3); if (q < .058) { o.h -= .008; hull(o, .28); } if (q < .045 && Math.abs(Math.atan2(y - py, x - px) * 3 / Math.PI % 1) < .16) o.h -= .006; if (q < .014) { o.h += .016; brass(o); } return; }
      if (kind !== 'T' ? x < -.2 && y < -.02 && y > -.2 : x < -.17 && y < -.06 && y > -.24) { const f = Math.max(Math.abs(x + .305) - .1, Math.abs(y + (kind === 'T' ? .15 : .11)) - .08); if (f < 0) { o.h = DECK + rise(f, .02, .012); foil(o, x, y, .52); } }
    }
  };
}
const hubE = (x, y) => Math.hypot(x, y) - .165;
/* The corridor: a pale pressure hull with a glazed roof, ribs across it, a brass docking ring at each end. part: 0 all of it, 1 what stands over the light. */
function tubeFn(kind, part = 0) {
  return (x, y, o) => {
    const d = wireD(kind, x, y, BEND), m = Math.max(Math.abs(x), Math.abs(y)), s = runOf(kind, x, y), hub = kind === 'T' ? hubE(x, y) : 9; o.pd = d; o.a = 0; if (m > .487) return;
    if (hub < 0) {   // where three meet: a round node with a window of six panes
      const r = Math.hypot(x, y); o.a = .5 - hub * RES; o.h = .1 + dome(r, .165, .62); hull(o, .44, .32); if (r > .148) { brass(o, .5); return; }
      if (r < .112) { o.h -= .012; const t = Math.abs(mod(Math.atan2(y, x) / TAU * 6 + .5) - .5) * TAU * r / 6; if (r > .1 || t < .009 || Math.abs(r - .045) < .008) { hull(o, .4, .3); o.h += .012; } else { col(o, .014, .024, .05, .3, .08); if (part) o.a = 0; } } return;
    }
    if (m > .405 && d < .128) { const e = Math.max(d - .128, .405 - m, m - .482); o.a = .5 - e * RES; o.h = .09 + dome(d, .13, .6) + rise(e, .012, .014); brass(o, .5, .26); if (Math.abs(m - .444) < .008) { o.h -= .016; steel(o, .05, .5); } return; }
    if (d > TUBE) return; o.a = .5 - (d - TUBE) * RES; o.h = .07 + dome(d, TUBE, .85); hull(o, .46, .34);
    const rib = Math.abs(mod(s / RIB + .5) - .5) * RIB; if (rib < .011) { o.h += .008; hull(o, .5, .3); return; }
    if (d < PANE) { o.h -= .012 * clamp((PANE - d) / .008); if (d > PANE - .008) steel(o, .3, .26); else { const c = clamp(1 - d / PANE); col(o, .03 + .05 * c, .055 + .08 * c, .1 + .13 * c, .3, .1); if (part) o.a = 0; } }
  };
}
function collarFn(x, y, o) { const ay = Math.abs(y), e = sdBox(x, y, .052, .14, .02); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .1 + dome(ay, .145, .62) + rise(e, .012, .012); steel(o, .36, .26); const t = Math.abs(mod(x / .026 + .5) - .5); if (Math.abs(x) < .04 && t > .3) { o.h -= .014; steel(o, .06, .5); } if (Math.abs(ay - .1) < .014 && Math.abs(x) < .014) { o.h += .008; brass(o); } }

/* ---- the berth under a module: open truss, a docking cross, a round brass node in each corner ---- */
const rod = (o, d, r, z, f) => { if (d < r) { const h = z + dome(d, r, 1); if (h > o.h) { o.h = h; f(o); } } };
function berthFn(x, y, o) {
  const ax = Math.abs(x), ay = Math.abs(y), q = Math.hypot(ax - .5, ay - .5); o.h = -.12; steel(o, .012, .6);
  rod(o, Math.abs(ax - ay) * .7071, .026, -.06, o => steel(o, .13, .34)); rod(o, Math.min(Math.abs(ax - .24), Math.abs(ay - .24)), .014, -.07, o => steel(o, .1, .36)); rod(o, Math.min(.5 - ax, .5 - ay), .03, -.01, o => hull(o, .3, .36));
  const r = Math.hypot(x, y); if (Math.abs(r - .15) < .03) { o.h = -.02 + dome(r - .15, .03, .8); brass(o, .34, .3); } else if (r < .12) { o.h = -.05; hull(o, .1, .4); if (Math.min(ax, ay) < .012) { o.h += .01; col(o, .7, .72, .74, 0, .4); } }
  if (q < .135) { o.h = .01 + dome(q, .135, .75); brass(o, .46, .24); if (q < .06) { o.h = .1; steel(o, .3, .24); if (q < .036) { o.h -= .01; col(o, .03, .05, .09, .3, .1); } } else if (Math.abs(q - .1) < .007) o.h -= .012; }
}

/* ---- ICE: seven six-sided plates; and the well of the black hole ---- */
const PLATES = [[0, 0], ...Array.from({length: 6}, (_, k) => [Math.cos(k * TAU / 6 + TAU / 12) * .298, Math.sin(k * TAU / 6 + TAU / 12) * .298])];
function plateFn(v) { return (x, y, o) => { const e = sdHex(x, y, .143, 0), n = noise(x * 17 + v * 7, y * 17, 51), f = noise(x * 46, y * 46 + v * 5, 52), q = clamp(-e / .143); o.a = clamp(.5 - e * RES); if (o.a <= 0) return; o.h = .16 + rise(e, .035, .05) + .012 * n; col(o, .1 + .15 * n, .24 + .2 * n, .44 + .24 * n, .1, .12 + .2 * f); o.a *= .34 + .56 * (1 - clamp(q * 3.4)) + .22 * sstep(.45, .85, n) + .06 * f; }; }
function wellFn(x, y, o) {   // the berth, wrung round and drawn down into the middle
  const e = module(x, y), r = Math.hypot(x, y), a = Math.atan2(y, x), t = mod((a + 1.5 * Math.log(r + .05)) / TAU * 11), k = mod(Math.log(r + .02) * 3.1 + .3 * hash(Math.floor((a + 1.5 * Math.log(r + .05)) / TAU * 11 + 40), 1, 53)); o.a = .5 - e * RES; if (o.a <= 0) return;
  o.h = rise(e, .02, .06) - .16 * clamp(1 - r / .5) ** 1.4; hull(o, .045 * clamp(r * 2.2), .4); if (e > -.022) { hull(o, .22); return; } if (Math.abs(t - .5) > .45 || k < .07) { o.h -= .014; steel(o, .012, .6); }
}

/* ---- start: a shuttle moored at the airlock, its nose to the station ---- */
function shuttleFn(x, y, o) {
  const pad = sdBox(x, y, .3, .42, .05), ay = Math.abs(y); o.a = .5 - pad * RES; if (o.a > 0) { o.h = rise(pad, .03, .09); hull(o, .12); if (pad > -.03) hull(o, .26); else { o.h -= .02; if (Math.abs(pad + .055) < .008) col(o, .55, .42, .14, 0, .5); if (Math.abs(mod(x / .1) - .5) > .46) o.h -= .008; } }
  const u = clamp((x + .27) / .5), w = .105 * Math.sqrt(clamp((.262 - x) / .2)) * (x < -.1 ? 1 : 1), wing = Math.max(ay - .34, ay * .62 + x - .12, -x - .25, .06 - ay), tail = Math.max(Math.abs(ay - .1) - .03, x + .2, -x - .33);
  if (wing < .004) { o.a = Math.max(o.a, .5 - wing * RES); o.h = .13 + rise(wing, .02, .025); hull(o, .5, .36); if (wing > -.026) col(o, .02, .022, .028, .1, .4); else if (Math.abs(ay - .215) < .006) o.h -= .008; }
  if (tail < 0) { o.a = 1; o.h = .15 + dome(ay - .1, .032, 1); steel(o, .16, .3); if (x < -.29) brass(o, .4); }
  if (x > -.31 && x < .262 && ay < w) { o.a = 1; o.h = .15 + dome(ay, Math.max(w, .001), 1.05); hull(o, .62, .3); if (x > .18) col(o, .025, .027, .033, .1, .36); else if (x > .1 && x < .15 && ay < .062 && ay > .008) { o.h -= .008; col(o, .02, .03, .05, .4, .08); } else if (x < .06 && x > -.2 && ay < .058) { hull(o, .5); if (ay < .005 || Math.abs(mod((x + .2) / .13) - .5) > .46) { o.h -= .01; hull(o, .16); } } }
  if (x > .24 && ay < .128 && x < .33) { o.a = 1; o.h = .13 + dome(ay, .13, .55); brass(o, .5); if (Math.abs(x - .285) < .01) { o.h -= .02; steel(o, .05, .5); } }
}
/* ---- finish: the bridge under a dome, its decks in rings ---- */
const DECKS = [[.232, 34], [.168, 24], [.104, 14]];
function bridgeFn(x, y, o) {
  const r = Math.hypot(x, y), a = Math.atan2(y, x), box = module(x, y * .82, .35, .33), e = Math.min(box, r - .345); o.pd = r; o.a = .5 - e * RES; if (o.a <= 0) return; o.h = rise(e, .03, .11); hull(o, .22);
  if (r > .345) { if (Math.abs(ax_(x) - .2) < .035 && Math.abs(y) > .33) { o.h += .02; foil(o, x, y, .45); } } else if (r > .272) { o.h = .13 + dome(r - .308, .037, .9); brass(o, .5, .25); if (mod(a / TAU * 18) < .12) { o.h -= .016; steel(o, .06, .5); } }
  else { o.h = .1 + dome(r, .272, .5); hull(o, .1, .3); for (const [R, N] of DECKS) if (Math.abs(r - R) < .026) { o.h -= .012; hull(o, .26, .3); if (Math.abs(r - R) < .014 && Math.abs(mod(a / TAU * N) - .5) < .32) { o.h -= .01; col(o, .014, .024, .05, .3, .08); } } if (r < .06) { o.h += .02; steel(o, .3, .22); if (r < .035) col(o, .03, .05, .1, .3, .08); } }
  if (x < -.24 && Math.abs(y) < .128) { o.h = .13 + dome(y, .13, .55); brass(o, .5); if (Math.abs(x + .31) < .01) o.h -= .02; }
}
const ax_ = Math.abs;

/* The case: open truss with tanks of gold foil in it down the sides, decks with windows above and below. */
const bar = (g, ax) => ax < Math.min(1.1, g * .5);
function caseFn(n, res) {
  const g = n / 2;
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), i0 = sdBox(x, y, g, g); if (i0 < -.02) { o.a = 0; return; }
    const e = Math.max(sdBox(x, y, g + .69, g + .5, .1), .2 - Math.hypot(ax - g - .72, ay - g - .53)); o.a = .5 - e * res; if (o.a <= 0) return; o.h = rise(e, .05, .14); hull(o, .115 + .02 * noise(x * 3, y * 3, 6), .36);
    if (i0 < .045) { o.h = .1 + .05 * clamp(i0 / .03); hull(o, .32, .3); return; }
    if (ay > g) {
      const v = ay - g - .27, top = y < 0; if (Math.abs(mod(x / .5 + .5 * (g % 1)) - .5) < .012 && !(top && bar(g, ax))) { o.h -= .014; hull(o, .07, .6); return; }
      if (top && bar(g, ax)) { const s = sdBox(x, v, Math.min(1.1, g * .5) - .02, .13, .05); if (s < .02) { o.h += .012; brass(o, .4); } if (s < 0) { o.h = .15 - .04 * clamp(-s / .02); col(o, .014, .02, .036, .4, .2); } return; }
      if (ax > g - .02) { const q = Math.hypot(ax - g - .33, v - .01); if (q < .085) { o.h += dome(q, .085, .7); brass(o, .46, .24); if (q < .03) { o.h += .004; steel(o, .3); } } return; }
      const s = sdBox((mod(x / .125) - .5) * .125, v, .034, .042, .012); if (s < .012) { o.h += .006; hull(o, .3); } if (s < 0) { o.h -= .016; col(o, .015, .024, .045, .3, .1); } if (Math.abs(ay - g - .41) < .012) { o.h += .008; brass(o, .42); }
    } else {
      const w = ax - g - .33, t = mod(y + g % 1), c = Math.abs(w) - .22; if (c > 0) { hull(o, .26, .34); return; }
      o.h = -.1; steel(o, .012, .6); const tk = sdBox(w, t - .5, .13, .33, .13); if (hash(Math.floor(y + g), x > 0 ? 1 : 2, 91) < .62 && tk < 0) { o.h = -.06 + dome(Math.max(0, .13 + tk), .13, .9); foil(o, w + (x > 0 ? 3 : 0), y, .4); if (Math.abs(Math.abs(t - .5) - .14) < .02) { o.h += .01; steel(o, .26); } }
      const z = .19 * (1 - 4 * Math.abs(mod(y + g % 1) - .5)), f = Math.min(t, 1 - t); rod(o, Math.abs(w - (x > 0 ? z : -z)) * .8, .02, .06, o => steel(o, .3, .3)); rod(o, Math.abs(Math.abs(w) - .19), .026, .08, o => hull(o, .4, .32)); rod(o, f, .034, .08, o => hull(o, .4, .32));
    }
  };
}

/* ---- the station far behind: a small ray marcher. Its ring is three quarters built, the last quarter still bare ribs. ---- */
function* starbase(px, scale) {
  const w = Math.ceil(px * 2.9), h = Math.ceil(px * 2.1), c = canvasOf(w, h), l = canvasOf(w, h), cx = c.getContext('2d'), lx = l.getContext('2d'), im = cx.createImageData(w, h), li = lx.createImageData(w, h);
  const el = .36, se = Math.sin(el), ce = Math.cos(el), GAP0 = -.95, HALFGAP = .62, S = [.9, .31, .31]; let mat = 0;
  const cyl = (r, y, R, y0, y1, k = .012) => { const a = r - R + k, b = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + k; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - k; };
  const map = (x, y, z) => {
    const r = Math.hypot(x, z); let m = 9; const take = (d, k) => { if (d < m) { m = d; mat = k; } };
    if (r > .7 || Math.abs(y) < .2) { const a = Math.atan2(z, x), g = Math.abs(Math.atan2(Math.sin(a - GAP0), Math.cos(a - GAP0))), qx = Math.abs(r - 1) - .07, qy = Math.abs(y) - .085, sec_ = Math.hypot(Math.max(qx + .035, 0), Math.max(qy + .035, 0)) + Math.min(Math.max(qx, qy) + .035, 0) - .035, cut = (HALFGAP - g) * r; take(Math.max(sec_, cut), 1);
      if (g < HALFGAP + .1) { take(Math.hypot(Math.abs(r - 1) - .058, Math.abs(y) - .07) - .009, 2); const s = TAU / 48, f = (mod(a / s + .5) - .5) * s * r; take(Math.hypot(Math.max(Math.abs(sec_ + .012) - .008, 0), Math.max(Math.abs(f) - .007, 0)) - .003, 2); } }
    if (r < 1) {
      take(cyl(r, y, .12, -.42, .4), 1); take(Math.hypot(r, (y - .06) * 1.25) - .235, 3); take(cyl(r, y, .19, .3, .37), 4); take(cyl(r, y, .055, .4, .66), 1); take(cyl(r, y, .13, .54, .59), 3); take(cyl(r, y, .012, .66, 1.02, .004), 2); take(cyl(r, y, .16, -.4, -.34), 4); take(cyl(r, y, .05, -.74, -.4), 2);
      for (let k = 0; k < 4; k++) { const A = GAP0 + Math.PI + (k - 1.5) * 1.18, ca = Math.cos(A), sa = Math.sin(A), u = clamp(x * ca + z * sa, .12, .96), q = Math.hypot(x - ca * u, y, z - sa * u); take(q - .021, 1); if (Math.abs(u - .58) < .06) take(Math.hypot(q, 0) - .04, 4); }
    }
    if (y < -.34) { const ay = y + .6, ax = Math.abs(x); take(Math.hypot(ay, z) + Math.max(0, ax - 1.3) - .014, 2); for (const s of [.52, 1.04]) { const u = ay * .5 + z * .866, v = ay * .866 - z * .5; take(Math.max(Math.abs(ax - s) - .225, Math.abs(u) - .27, Math.abs(v) - .006) * .9, 5); } const T_ = Math.hypot(ax - .13, ay + .02, z - .06) - .095; take(T_, 4); }
    return m;
  };
  const rot = -.2, cr = Math.cos(rot), sr = Math.sin(rot), n = [0, 0, 0];
  for (let j = 0, i = 0; j < h; j++) { if (j % 12 === 11) yield;
    for (let k = 0; k < w; k++, i += 4) {
      const X = (k - w / 2) / px, Y = (h / 2 - j) / px, a = X * cr + Y * sr, b = Y * cr - X * sr; if (a * a / 2 + b * b / 1.15 > 1) continue;
      const ox = a, oy = b * ce + 2.2 * se, oz = -b * se + 2.2 * ce; let t = 0, d = 1, near = 1; for (let s = 0; s < 64 && t < 4.4; s++) { d = map(ox, oy - se * t, oz - ce * t); if (d < near) near = d; if (d < .0022) break; t += d * .92; }
      if (d >= .006) continue; const x = ox, y = oy - se * t, z = oz - ce * t, M = mat, q = .004, d0 = map(x, y, z); n[0] = map(x + q, y, z) - d0; n[1] = map(x, y + q, z) - d0; n[2] = map(x, y, z + q) - d0; const L = Math.hypot(...n) || 1; n[0] /= L; n[1] /= L; n[2] /= L;
      let sh = 1; for (let s = 0, u = .03; s < 14 && u < 1.6 && sh > .02; s++) { const e = map(x + S[0] * u, y + S[1] * u, z + S[2] * u); sh = Math.min(sh, 9 * e / u); u += Math.max(.03, e); } sh = clamp(sh);
      const ao = clamp(.35 + map(x + n[0] * .07, y + n[1] * .07, z + n[2] * .07) / .07 * .65), sun = Math.max(0, n[0] * S[0] + n[1] * S[1] + n[2] * S[2]) * sh, sea = clamp(.5 - .5 * n[1]) * ao, rim = (1 - Math.abs(n[1] * se + n[2] * ce)) ** 3 * sh;
      const r = Math.hypot(x, z), A = Math.atan2(z, x); let c_ = [.33, .35, .39], lamp = 0;
      if (M === 1 || M === 3) { const p = r > .7 ? Math.floor(A / TAU * 64) : Math.floor(A / TAU * 14), f = .72 + .4 * hash(p + 90, Math.floor(y * 22) + 40, 5); c_ = c_.map(v => v * f); if (Math.abs(n[1]) < .55) { const N = r > .7 ? 150 : 44, u = mod(A / TAU * N), v = mod(y * (r > .7 ? 30 : 26) + .5); if (u < .56 && v > .3 && v < .72 && hash(Math.floor(A / TAU * N) + 200, Math.floor(y * 30 + .5) + 40, 7) < .66) lamp = .45 + .55 * hash(Math.floor(A / TAU * N) + 200, Math.floor(y * 30) + 40, 8); } else if (r > .7 && mod(A / TAU * 48) < .14) c_ = c_.map(v => v * .5); }
      else if (M === 2) c_ = [.3, .32, .36]; else if (M === 4) c_ = [.42, .21, .07]; else if (M === 5) { const u = mod(x * 17), v = mod((y * .5 + z * .866) * 13); c_ = Math.min(u, v) < .1 ? [.3, .32, .36] : [.03, .07, .24]; }
      const e = [2.1, 1.72, 1.3], f = [.04, .11, .27], spec = M === 5 || M === 4 ? .5 * sun ** 6 : 0; for (let p = 0; p < 3; p++) im.data[i + p] = toByte(c_[p] * (sun * e[p] + sea * f[p] * 1.6 + .035 * ao) + spec * e[p] * .4 + rim * .22 * e[p]);
      const cov = 255 * clamp(1.25 - d / .006); im.data[i + 3] = cov; if (lamp) { li.data[i] = 255; li.data[i + 1] = 208; li.data[i + 2] = 138; li.data[i + 3] = 255 * lamp; }
    } }
  cx.putImageData(im, 0, 0); lx.putImageData(li, 0, 0);
  const spot = (x, y, z) => { const a = x, b = y * ce - z * se; return [(a * cr - b * sr) * scale, -(a * sr + b * cr) * scale, z * ce + y * se]; };
  return {c, l, w: w / px * scale, h: h / px * scale, spot, gap: GAP0, half: HALFGAP};
}
const fbm = (x, y, s, k = 5) => { let v = 0, a = .5; for (let i = 0; i < k; i++) { v += a * noise(x, y, s + i); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; a *= .5; } return v; };
/* The planet: its ground turns slowly under a still rim of air, with the sun coming up on the right. */
function* world(W, H) {
  const wide = W > H * 1.2, R = 1.25 * Math.max(H, W * .8), top = H * (wide ? .42 : .245), cx = W * .46, cy = top + R, M = 110, sunA = Math.asin(clamp((W * .85 - cx) / R)), sun = [cx + Math.sin(sunA) * R, cy - Math.cos(sunA) * R], land = canvasOf(W + 2 * M, H - top + 30), x = land.getContext('2d'), im = x.createImageData(land.width, land.height), d = im.data;
  for (let j = 0, i = 0; j < land.height; j++) { if (j % 60 === 59) yield;
    for (let k = 0; k < land.width; k++, i += 4) {
      const X = k + .5 - M - cx, Y = cy - (top - 20 + j + .5), r = Math.hypot(X, Y) / R; if (r > 1.002) continue; const f = Math.atan2(X, Y) * 7, th = Math.acos(Math.min(1, r)) * 5.4, wx = fbm(f * 1.4, th * 1.4, 71, 3) - .5, wy = fbm(f * 1.4 + 9, th * 1.4 + 4, 74, 3) - .5;
      const g_ = fbm(f * 1.15 + 3 + wx * .7, th * 1.15 + 1.3 + wy * .7, 77), l = sstep(.5, .54, g_), cl = sstep(.46, .78, fbm(f * 2.1 + wx * 3.2 + 5, th * 3 + wy * 3.2, 83, 6)), thin = sstep(.4, .8, fbm(f * 5 + wx * 4, th * 7, 91, 4)) * .25, dry = noise(f * 5, th * 5, 96), hz = clamp((r - .8) / .2);
      let a = [lerp(.012, .09 + .07 * dry, l), lerp(.06, .095 + .035 * dry, l), lerp(.2, .06, l)]; const c = clamp(cl + thin), day = .32 + .68 * hz; a = a.map((v, p) => (lerp(v, [.56, .64, .76][p], c * .85) * day + [.02, .07, .19][p] * hz * hz));
      for (let p = 0; p < 3; p++) d[i + p] = toByte(a[p] * .72); d[i + 3] = 255 * clamp((1.0005 - r) * R);
    } }
  x.putImageData(im, 0, 0); yield;
  const K = 1.5, air = canvasOf(W * K, H * K), y = air.getContext('2d'), ai = y.createImageData(air.width, air.height), e = ai.data, night = canvasOf(W, H), nx = night.getContext('2d'), ni = nx.createImageData(W, H);
  for (let j = 0, i = 0; j < air.height; j++) for (let k = 0; k < air.width; k++, i += 4) { const X = (k + .5) / K - cx, Y = cy - (j + .5) / K, q = Math.hypot(X, Y) - R; if (q > 90 || q < -140) continue; const near = Math.exp(-(((Math.atan2(X, Y) - sunA) * R / (W * .42)) ** 2)), v = q > 0 ? Math.exp(-q / 9) * .75 + Math.exp(-q / 28) * .22 : Math.exp(q / 34) * .55 * clamp((140 + q) / 60), line = Math.exp(-(((q - 1) / 1.5) ** 2)), k_ = (.42 + .58 * near) * v + line * (.25 + .7 * near); const wm = near * near * Math.exp(-Math.abs(q) / 7); e[i] = lerp(70, 255, wm); e[i + 1] = lerp(150, 224, wm); e[i + 2] = lerp(255, 196, wm); e[i + 3] = 255 * clamp(k_) * clamp((90 - q) / 30) + Math.random() - .5; }
  y.putImageData(ai, 0, 0); yield;
  for (let j = 0, i = 0; j < night.height; j++) for (let k = 0; k < night.width; k++, i += 4) { const X = k - cx, Y = cy - j, q = R - Math.hypot(X, Y); if (q < -2) continue; ni.data[i + 1] = 2; ni.data[i + 2] = 10; ni.data[i + 3] = 255 * clamp(q + 1) * clamp(.66 * sstep(0, H * .45, q) + .34 * sstep(W * .25, -W * .6, X - (sun[0] - cx))) + Math.random() - .5; }
  nx.putImageData(ni, 0, 0);
  const sky = canvasOf(W * 2, H * 2), s = sky.getContext('2d'); s.scale(2, 2); const gr = s.createLinearGradient(0, 0, 0, top + 40); gr.addColorStop(0, '#040a1c'); gr.addColorStop(1, '#0b1c3e'); s.fillStyle = gr; s.fillRect(0, 0, W, H); s.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 26; k++) { const u = hash(k, 1, 101) * W * 1.2 - W * .1, v = (top + 30) * hash(k, 2, 101) - u * .12 + 20; glow(s, u, v, 40 + 70 * hash(k, 3, 101), [40, 70, 150], .1, 26 + 40 * hash(k, 4, 101)); }
  for (let k = 0; k < 230 * W / 390; k++) { const u = hash(k, 1, 103) * W, v = hash(k, 2, 103) * (top + 40), b = hash(k, 3, 103) ** 3; glow(s, u, v, 1 + 1.5 * b, [200, 220, 255], .25 + .7 * b); if (b > .7) glow(s, u, v, 6, [130, 180, 255], .3); }
  const C = []; for (let k = 0; k < 420; k++) { const f = -.42 + .84 * hash(k >> 3, 1, 105) + (hash(k, 2, 105) - .5) * .05, q = 40 + H * .8 * hash(k >> 3, 3, 105) + (hash(k, 4, 105) - .5) * 26; C.push([f, R - q, .7 + 1.1 * hash(k, 5, 105) ** 3]); }
  const tw = canvasOf(land.width, land.height), tx = tw.getContext('2d'); tx.globalCompositeOperation = 'lighter'; for (const [f, r, z] of C) { const u = cx + Math.sin(f) * r, v = cy - Math.cos(f) * r; glow(tx, u + M, v - top + 20, z * 1.7, WARM, .55 * sstep(W * .9, W * .2, u) * sstep(20, 90, R - r)); }
  return {land, air, night, sky, R, cx, cy, top, sun, M, towns: tw, wide};
}

THEMES.station = {
  name: 'Station', bend: BEND, motion: {up: .17, turn: .285, down: .17}, lines: LINES,
  *bake() {
    const P = this.pic; P.deck = {}; P.lamp = {}; P.wake = {}; P.tube = {}; P.ribs = {}; P.spill = {}; const four = m => [0, 1, 2, 3].map(q => shade(m, env, {q}));
    P.base = four(makeMap(RES, .98, .98, chassisFn, {dirt: .2})); yield;
    for (const kind of ['I', 'L', 'T']) {
      for (const v of [1, 0]) {
        const m = makeMap(RES, .96, .96, deckFn(kind, v), {dirt: .3}); yield; P.deck[kind + v] = []; for (let q = 0; q < 4; q++) { P.deck[kind + v].push(shade(m, env, {q})); if (q % 2) yield; }
        P.lamp[kind + v] = lamplight(m, [1.2, 1.2, 1.2], {up: .13, reach: .16, power: 1.9}); yield;
        P.wake[kind + v] = paint(RES, .96, .96, (x, y) => { const e = module(x, y); if (e > 0) return [0, 0, 0, 0]; let l = 0; if (v) { const d = wireD(kind, x, y, BEND); if (d > .19 && e < -.05) { const [a, b] = cells(x, y), k = Math.min(a, 1 - a, b, 1 - b); l = .55 * sstep(.05, .3, k) * (.35 + .65 * hash(Math.floor(x / .062), Math.floor(y / .062), 32)); } return [70, 140, 255, l]; } const w = windowsAt(kind, x, y); l = Math.max(sstep(.004, -.004, w), .4 * Math.exp(-Math.max(0, w) / .016)); return [255, 226, 170, l]; }); yield;
      }
      const f = makeMap(RES, .98, .98, tubeFn(kind), {dirt: .12}), r = makeMap(RES, .98, .98, tubeFn(kind, 1), {dirt: .12}); P.tube[kind] = four(f); yield; P.ribs[kind] = four(r); yield;
      P.spill[kind] = paint(50, 2, 2, (x, y) => { const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(wireD(kind, clamp(x, -.5, .5), clamp(y, -.5, .5), BEND) * .85, out); return [255, 255, 255, .4 * Math.exp(-d * d * 14) * sstep(.5, .15, out)]; }); yield;
    }
    P.berth = shade(makeMap(RES, 1, 1, berthFn, {dirt: .3}), env); { const m = makeMap(RES, .14, .32, collarFn, {dirt: .1}); P.collar = [shade(m, env), shade(m, env, {q: 1})]; } yield;
    P.edge = paint(RES, 1.3, 1.3, (x, y) => { const e = module(x, y); return [255, 255, 255, .8 * Math.exp(-((e / .013) ** 2)) + .4 * Math.exp(-Math.abs(e) / .045) * sstep(.18, .05, Math.abs(e))]; }); yield;
    P.under = paint(60, 1.5, 1.5, (x, y) => [0, 1, 6, .85 * sstep(.13, -.14, module(x, y, .47))]);
    P.jet = paint(100, .9, .5, (x, y) => { const u = clamp((x + .4) / .8), w = .018 + .15 * u ** .8, n = .8 + .7 * noise(x * 13 - 2, y * 22, 61) * noise(x * 31, y * 40, 62) * 2; return [214, 234, 255, x < -.4 ? 0 : Math.exp(-((y / w) ** 2)) * (1 - u) ** 1.7 * n * sstep(0, .03, u) + .8 * Math.exp(-(((x + .37) / .05) ** 2) - (y / .02) ** 2)]; });
    P.puff = paint(70, 1, 1, (x, y) => { const r = Math.hypot(x, y) * 2, n = fbm(x * 5 + 3, y * 5, 63, 4); return [206, 226, 250, clamp((n - .25) * 2) * (1 - r) ** 1.3 * (r < 1 ? 1 : 0)]; }); yield;
    P.plate = [0, 1, 2].map(v => shade(makeMap(RES, .36, .36, plateFn(v), {dirt: 0}), env)); P.rim = paint(RES, .44, .44, (x, y) => { const e = sdHex(x, y, .143, 0); return [255, 255, 255, .8 * Math.exp(-((e / .009) ** 2)) + .3 * Math.exp(-Math.abs(e) / .03) * sstep(.07, .02, Math.abs(e))]; }); yield;
    { const m = makeMap(RES, .96, .96, wellFn, {dirt: .2}); P.well = shade(m, env); P.wellRed = lamplight(m, [1.8, .1, .04], {at: [0, 0], up: .22, reach: .15, power: 1.1}); } yield;
    P.disc = paint(RES, 1, 1, (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x), s = a * 1 + 3.2 * Math.log(r + .03), n = .5 * noise(Math.cos(s) * 3 + 9, Math.sin(s) * 3 + r * 26, 64) + .5 * noise(Math.cos(s) * 5 + 4, Math.sin(s) * 5 + r * 60, 65), q = sstep(.16, .2, r) * sstep(.5, .3, r), h = sstep(.36, .19, r); return [255, lerp(26, 176, h * h * (.4 + .8 * n)), lerp(14, 110, h ** 3 * n * 1.4), q * clamp(.12 + 1.25 * n * (.35 + .75 * h))]; }); yield;
    P.lens = paint(RES, .7, .7, (x, y) => { const r = Math.hypot(x, y) - .163, t = .6 + .4 * -y / (Math.hypot(x, y) + 1e-6); return [255, 150, 104, t * (Math.exp(-((r / .012) ** 2)) + .4 * Math.exp(-Math.abs(r) / .035) * (r > -.02 ? 1 : 0) * sstep(.18, .06, r))]; }); P.hole = paint(RES, .5, .5, (x, y) => [3, 0, 2, sstep(.16, .143, Math.hypot(x, y))]);
    P.ship = shade(makeMap(RES, .72, .9, shuttleFn, {dirt: .15}), env); yield; const br = makeMap(RES, .8, .96, bridgeFn, {dirt: .15}); P.bridge = shade(br, env); P.bridgeLit = lamplight(br, [1.3, 1.3, 1.3], {at: [0, 0], up: .4, reach: .24, power: 1.6}); yield;
    P.rings = DECKS.map(([R, N]) => paint(RES, .7, .7, (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x), e = Math.max(Math.abs(r - R) - .014, (Math.abs(mod(a / TAU * N) - .5) - .32) * TAU * R / N); return [255, 255, 255, sstep(.004, -.004, e) + .35 * Math.exp(-Math.max(0, Math.abs(r - R) - .014) / .014)]; }));
    P.beam = paint(70, 2, 2, (x, y) => { const r = Math.hypot(x, y), a = Math.abs(Math.atan2(y, x)); return [255, 255, 255, .8 * Math.exp(-((a / .2) ** 2)) * (1 - r) ** 1.4 * (r < 1 ? 1 : 0) * sstep(.02, .1, r)]; }); yield;
    P.star = paint(RES, .5, .5, (x, y) => { const r = Math.hypot(x, y), s = Math.pow(Math.abs(x) ** .5 + Math.abs(y) ** .5, 2), k = sstep(.2, .15, s); return [lerp(130, 240, k), lerp(200, 250, k), 255, Math.min(1, k + .45 * Math.exp(-r / .06) * sstep(.24, .14, r))]; }); yield;
  },
  *fit({W, H, D, n, cs}) {
    const F = this.fitted, size = W + 'x' + H; if (this.skyFor !== size) { yield; this.world = yield* world(W, H); const w = this.world, sc = w.wide ? Math.min(W * .125, H * .3) : Math.min(W * .33, H * .14); this.base = yield* starbase(sc * 2.6, sc); this.at = w.wide ? [W * .16, H * .4] : [W * .45, H * .178]; this.skyFor = size; this.tintFor = null; yield; }
    const res = Math.min(RES, cs * D), key = n + ',' + res; if (this.caseKey !== key) { const m = makeMap(res, n + 1.44, n + 1.06, caseFn(n, res), {dirt: .25}); yield; this.caseC = shade(m, env); this.caseKey = key; } F.box = this.caseC; yield;
    const U = 40, w = (W - 12) / U, h = 52 / U, slot = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .11, .11), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .12), sdBox(x, y - .2, 1.05, .27, .12), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .12));
    F.gauge = shade(makeMap(U * D, w, h, (x, y, o) => { const e = sdBox(x, y, w / 2 - .02, h / 2 - .02, .22), s = slot(x, y); o.a = .5 - e * U * D; if (o.a <= 0) return; o.h = rise(e, .05, .14); hull(o, .125, .36); if (Math.abs(mod(x / 1.35 + .5) - .5) < .008) { o.h -= .012; hull(o, .07, .6); } if (s < .035) { o.h = .152; brass(o, .4); } if (s < 0) { o.h = .14 - .08 * clamp(-s / .03); col(o, .012, .018, .034, .4, .2); } }, {dirt: .2}), env); this.U = U; yield;
  },

  ground(g, {W, H, D, depth, now, still, sinceCrack, coreGlow}) {
    const w = this.world, B = this.base, step = Math.round(depth * 24), d = step / 24, key = this.skyFor + step;
    if (this.tintFor !== key) {   // blue at first, violet by grid 13; the sun and the station keep their colours
      this.tintFor = key; const dye = (src, a) => { const c = canvasOf(src.width, src.height), x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'color'; x.globalAlpha = a; x.fillStyle = `hsl(${lerp(214, 268, d)},70%,55%)`; x.fillRect(0, 0, c.width, c.height); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(src, 0, 0); return c; };
      const land = dye(w.land, .12 + .72 * d), lx = land.getContext('2d'); lx.globalCompositeOperation = 'lighter'; lx.drawImage(w.towns, 0, 0); lx.drawImage(w.towns, 0, 0);
      const rim = canvasOf(w.air.width, w.air.height), rx = rim.getContext('2d'); rx.drawImage(w.night, 0, 0, rim.width, rim.height); rx.drawImage(dye(w.air, .85 * d), 0, 0); this.dyed = {sky: dye(w.sky, .3 + .6 * d), land, rim};   // three layers: the sky, the turning ground, the night with the rim of air
    }
    const t = still ? 8 : now, blaze = still ? 0 : clamp(1 - sinceCrack / 2.2), turn = .055 * Math.sin(t / 45), L = this.dyed; g.drawImage(L.sky, 0, 0, W, H);
    g.save(); g.translate(w.cx, w.cy); g.rotate(turn); g.translate(-w.cx, -w.cy); g.drawImage(L.land, -w.M, w.top - 20); g.restore(); g.drawImage(L.rim, 0, 0, W, H);
    added(g, () => {
      const [sx, sy] = w.sun, p = still ? 1 : 1 + .03 * Math.sin(t * .8); glow(g, sx, sy - 1, W * .4 * p, [255, 150, 90], .4, W * .17); glow(g, sx, sy - 2, W * .5, [255, 214, 170], .5, 5); glow(g, sx, sy - 2, 30 * p, [255, 226, 180], .9); glow(g, sx, sy - 2, 12, [255, 255, 246], 1);
    });
    // the station: its windows, its beacons, the welders on the open quarter, light running round the ring
    const [bx, by0] = this.at, by = by0 + (still ? 0 : 1.6 * Math.sin(t * .23)), on = Math.max(blaze, .3 * coreGlow); g.drawImage(B.c, bx - B.w / 2, by - B.h / 2, B.w, B.h);
    added(g, () => {
      g.globalAlpha = .8 + .2 * on; g.drawImage(B.l, bx - B.w / 2, by - B.h / 2, B.w, B.h); if (on > 0) { g.globalAlpha = .7 * on; g.drawImage(B.l, bx - B.w / 2, by - B.h / 2, B.w, B.h); } g.globalAlpha = 1;
      const lamp = (x, y, z, c, r, a) => { const p = B.spot(x, y, z); glow(g, bx + p[0], by + p[1], r, c, a); }, blink = (p, o) => still ? .7 : Math.exp(-mod(t + o, p) * 5);
      lamp(0, 1.02, 0, [235, 245, 255], 9, blink(1.9, 0)); lamp(0, -.74, 0, SKY, 7, blink(1.9, .9)); for (const s of [-1, 1]) lamp(1.3 * s, -.6, 0, SKY, 6, blink(2.6, s));
      const N = 72, lead = still ? 1 : t * .22; for (let k = 0; k < N; k++) { const a = k / N * TAU, g_ = Math.abs(Math.atan2(Math.sin(a - B.gap), Math.cos(a - B.gap))), f = mod((a - lead) / TAU * 3); if (g_ < B.half && blaze <= 0) continue; const p = B.spot(1.075 * Math.cos(a), .085, 1.075 * Math.sin(a)); if (p[2] < -.1) continue; glow(g, bx + p[0], by + p[1], 2.4 + 2 * on, blaze > 0 ? LN().c[1] : SKY, .12 + .7 * f ** 5 + .8 * blaze); }
      if (!still) for (let k = 0; k < 3; k++) { const a = B.gap + (k - 1) * .36, r = Math.floor(t * 17), burst = hash(Math.floor(t * .7 + k * .37), k, 111) < .5; if (burst && hash(r, k, 112) < .6) { lamp(Math.cos(a), .06, Math.sin(a), [190, 220, 255], 10, .8); lamp(Math.cos(a), .06, Math.sin(a), [255, 255, 255], 3.2, 1); } }
      if (blaze > 0) glow(g, bx, by, B.w * .6, LN().lamp, .28 * blaze ** 2, B.h * .55);
      // ships coming and going
      if (!still) for (let k = 0; k < 4; k++) { const f = t / (26 + 9 * k) + hash(k, 1, 113), run = Math.floor(f), u = f - run, q = (1 - u) ** 1.6, s = hash(k, run, 114) < .5 ? -1 : 1, X = bx + s * W * .8 * q, Y = by + (hash(k, run, 115) - .6) * H * .2 * q + 8 * (k - 1.5), a = sstep(0, .06, u) * sstep(1, .93, u); for (let j = 0; j < 6; j++) glow(g, X + s * j * 2.6 * (.3 + q), Y + (hash(k, run, 115) - .6) * j * .6, 2.6 - j * .3, GAS, .4 * a * (1 - j / 6)); glow(g, X, Y, 1.9, [255, 255, 255], a); if (mod(t * 1.1 + k * .4) < .12) glow(g, X, Y, 7, SKY, .8 * a); }
    });
  },

  still(g, {X, Y, cs, n, x0, y0, tiles, links, s}) {
    const P = this.pic, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2; g.save(); g.shadowColor = 'rgba(0,0,8,.9)'; g.shadowBlur = cs * .5 * D; g.shadowOffsetY = cs * .18 * D; g.fillStyle = '#02040a'; g.fillRect(cx - (n / 2 + .4) * cs, cy - (n / 2 + .25) * cs, (n + .8) * cs, (n + .5) * cs); g.restore();
    put(g, this.fitted.box, cx, cy, cs); tiles.forEach((t, i) => put(g, P.berth, X(i), Y(i), cs));
    tiles.forEach((t, i) => { if (t.busy) return; if (!t.kind) put(g, P.well, X(i), Y(i), cs); else this.module(g, t, X(i), Y(i), cs); });
    for (const l of links) this.collar(g, l, x0 + l.x * cs, y0 + l.y * cs, cs); put(g, P.ship, x0 - .35 * cs, y0 + (s.grid.r0 + .5) * cs, cs); put(g, P.bridge, x0 + (n + .35) * cs, y0 + (s.grid.r1 + .5) * cs, cs);
    // sunlight over the whole case, soft; the far corner falls into the planet's shade
    g.save(); g.globalCompositeOperation = 'source-atop'; const f = g.createLinearGradient(x0 - cs, y0 - cs, x0 + n * cs, y0 + n * cs); f.addColorStop(0, 'rgba(255,226,190,.1)'); f.addColorStop(.4, 'rgba(120,150,255,.02)'); f.addColorStop(.65, 'rgba(0,4,30,.08)'); f.addColorStop(1, 'rgba(0,4,34,.38)'); g.fillStyle = f; g.fillRect(x0 - cs, y0 - cs, (n + 2) * cs, (n + 2) * cs); g.restore();
    g.save(); g.font = `600 ${cs * .15}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,240,214,.92)'; g.shadowColor = '#ffb45a'; g.shadowBlur = cs * .1 * D; g.fillText('HIGH ORBIT'.split('').join('\u2009\u200a'), cx, y0 - .265 * cs); g.restore();
  },
  key: t => t.kind + (t.v < .42 ? 1 : 0),
  /* A module in weightless flight: it lets go gently, is thrown round by its jets, caught by them, and drawn in. */
  pose(t) { const l = t.lift * t.lift * (3 - 2 * t.lift), u = t.part ? turning(t.part) : 0; return {l, u, up: .15 * l, sc: 1 + .13 * l, rot: (t.rot + u) * TAUQ}; },
  module(g, t, x, y, cs) {
    const P = this.pic, L = this.pose(t), q = t.rot % 4, mix = (set, up, sc) => { put(g, set[q], x, y - up * cs, cs, {rot: L.rot, scale: sc}); if (L.u > 0) put(g, set[(q + 1) % 4], x, y - up * cs, cs, {rot: L.rot, scale: sc, a: clamp(L.u)}); };
    if (L.l > 0) mix(P.base, L.up * .3, 1 + .05 * L.l); mix(P.deck[this.key(t)], L.up * .85, L.sc - .02 * L.l); mix(P.tube[t.kind], L.up, L.sc); return L;
  },
  /* A docking collar in two halves: each slides out of its own module, and they meet in the middle. */
  collar(g, l, x, y, cs) {
    if (l.shut <= 0) return; const u = l.shut * l.shut * (3 - 2 * l.shut), rot = l.across ? 0 : TAUQ, p = this.pic.collar[l.across ? 0 : 1]; if (u >= 1) { put(g, p, x, y, cs, {rot}); return; }
    for (const s of [-1, 1]) { const d = s * (1 - u) * .075 * cs; g.save(); g.beginPath(); if (l.across) g.rect(s < 0 ? x - cs : x, y - cs, cs, 2 * cs); else g.rect(x - cs, s < 0 ? y - cs : y, 2 * cs, cs); g.clip(); put(g, p, x + (l.across ? d : 0), y + (l.across ? 0 : d), cs, {rot: rot || 1e-6, a: Math.min(1, u * 2)}); g.restore(); }
  },

  live(g, v, dt) {
    const {X, Y, cs, n, x0, y0, tiles, links, lit, s, now, still, coreGlow, sinceLost, sinceCrack} = v, P = this.pic, ln = LN(), jx = x0 - .35 * cs, jy = y0 + (s.grid.r0 + .5) * cs, vx = x0 + (n + .35) * cs, vy = y0 + (s.grid.r1 + .5) * cs;
    const lost = s.end ? clamp(1 - sinceLost / 1.1) : 1, dying = s.end ? lost * (hash(Math.floor(now * 22), 1, 1) > .4 ? 1 : .25) : 1, surge = still ? 0 : clamp(1 - sinceCrack / 1.3);
    if (this.cameFor !== s.grid.number) { this.came = tiles.map(() => -9); this.cameFor = s.grid.number; } this.flow = still ? .4 : (this.flow || 0) + dt * (s.end ? 0 : 1.5 + 5 * surge);
    // the case lives: windows in its decks, lamps in the nodes of the truss, in a slow wave
    added(g, () => {
      const g2 = n / 2, m = Math.round(n / .125); for (let k = 0; k <= m; k++) { const x = (Math.floor(-g2 / .125) + k + .5) * .125; if (Math.abs(x) > g2 - .08) continue; for (const top of [1, 0]) { if (top && Math.abs(x) < Math.min(1.1, g2 * .5) + .07) continue; const h = hash(k, top, 95), on = still ? h > .45 : hash(k, Math.floor(now * .13 + h * 9), 96 + top) > .45; if (on) glow(g, x0 + (x + g2) * cs, top ? y0 - .27 * cs : y0 + (n + .27) * cs, cs * .055, WARM, .34 + .3 * h, cs * .065); } }
      for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) { const w = still ? .5 : Math.max(0, Math.sin(now * 1.3 - (r + c) * .55)) ** 6; glow(g, x0 + c * cs, y0 + r * cs, cs * .06, SKY, .3 + .6 * w); }
    });
    const order = this.order = new Map(); for (const [i, o] of lit) order.set(i, o.parent >= 0 ? order.get(o.parent) + 1 : 0);
    tiles.forEach((t, i) => {
      if (t.lit < .05) this.came[i] = now; if (!t.kind || t.busy) return; const rot = t.rot % 4 * TAUQ, k = this.key(t), land = still ? 9 : now - t.at, home = .18 + .16 * hash(i, 4, 97);
      if (t.lit > 0) { const a = t.lit * dying, flash = still ? 0 : Math.exp(-(now - this.came[i]) * 3.5) * t.lit; put(g, tinted(P.lamp[k], ln.lamp), X(i), Y(i), cs, {rot, a: a * (.4 + .3 * flash + .15 * surge), add: true}); put(g, tinted(P.spill[t.kind], ln.lamp), X(i), Y(i), cs, {rot, a: a * (.34 + .14 * surge), add: true}); put(g, P.wake[k], X(i), Y(i), cs, {rot, a: a * clamp(.4 + .6 * flash + .3 * surge), add: true}); }
      else put(g, P.wake[k], X(i), Y(i), cs, {rot, a: (k.endsWith('0') ? home : still ? .1 : .3 * Math.max(0, Math.sin(now * .5 + X(i) * .012 + Y(i) * .02)) ** 8) * dying, add: true});   // a few people are awake; the sun slides over the cells
      if (land < .6) put(g, P.wake[k], X(i), Y(i), cs, {rot, a: (1 - land / .6) ** 1.4, add: true});
    });
    this.line(g, v, dying, surge, jx, jy, vx, vy);
    tiles.forEach((t, i) => { if (!t.lit || !t.kind || t.busy) return; put(g, P.ribs[t.kind][t.rot % 4], X(i), Y(i), cs, {rot: t.rot % 4 * TAUQ, a: Math.min(1, t.lit * 3)}); if (t.kind === 'T') added(g, () => { glow(g, X(i), Y(i), cs * .2, ln.c[0], .8 * t.lit * dying); glow(g, X(i), Y(i), cs * .1, ln.c[2], .8 * t.lit * dying); }); });
    // the hull over the light glows too: the corridor is the brightest thing on the board
    if (lit.size && dying > 0 && this.path) { g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; for (const [p, w, c, a] of [[this.path, .3, 0, .07], [this.path, .235, 0, .24], [this.path, .15, 0, .1], [this.cars, .2, 1, .22]]) { g.lineWidth = w * cs; g.strokeStyle = rgba(ln.c[c], a * dying * (1 + .4 * surge)); g.stroke(p); } g.restore(); }
    for (const l of links) if (l.shut > 0 && (lit.get(l.a)?.p >= 1 || l.a === -1) && lit.has(l.b) || l.b === -2 && coreGlow > 0) { this.collar(g, l, x0 + l.x * cs, y0 + l.y * cs, cs); added(g, () => { const a = .8 * dying * l.shut; for (const s of [-1, 1]) glow(g, x0 + (l.x + (l.across ? 0 : s * .1)) * cs, y0 + (l.y + (l.across ? s * .1 : 0)) * cs, cs * .06, ln.c[1], a); glow(g, x0 + l.x * cs, y0 + l.y * cs, cs * (l.across ? .05 : .13), ln.c[1], a, cs * (l.across ? .13 : .05)); }); }
    // the shuttle: its engines idle, its cabin is lit, a strobe on each wing
    added(g, () => { const f = still ? 1 : .8 + .2 * Math.sin(now * 13) * Math.sin(now * 5); for (const s of [-1, 1]) { glow(g, jx - .33 * cs, jy + .1 * s * cs, cs * .09 * f, SKY, .85 * dying, cs * .05); glow(g, jx - .2 * cs, jy + .33 * s * cs, cs * .08, s < 0 ? SKY : [120, 255, 210], still ? .7 : Math.exp(-mod(now + (s < 0 ? 0 : .6), 1.5) * 6)); glow(g, jx + .125 * cs, jy + .035 * s * cs, cs * .05, WARM, .8); } glow(g, jx + .285 * cs, jy, cs * .07, ln.c[1], .8 * dying, cs * .15); });
    this.bridge(g, v, dt, vx, vy, dying, surge); this.holes(g, v, dt); this.plates(g, v); tiles.forEach((t, i) => { if (t.busy) this.flight(g, t, i, X(i), Y(i), cs, ln, now); });
    // docked: gas pressed out from under it, the seal lights up all round
    if (!still) tiles.forEach((t, i) => { const u = (now - t.at) / .5; if (!t.kind || t.busy || u >= 1) return; const e = tinted(P.edge, ln.lamp), x = X(i), y = Y(i); put(g, e, x, y, cs, {a: (1 - u) ** 1.4, add: true}); for (let k = 0; k < 4; k++) { const a = (k + .5) * TAUQ, r = (.5 + .3 * (1 - (1 - u) ** 2)) * cs; put(g, P.puff, x + Math.cos(a) * r, y + Math.sin(a) * r, cs * .62, {rot: a + i, scale: .5 + u, a: .5 * (1 - u) ** 1.5, add: true}); } });
    if (surge > 0) { g.save(); g.beginPath(); g.rect(x0 - .69 * cs, y0 - .5 * cs, (n + 1.38) * cs, (n + 1) * cs); g.clip(); tiles.forEach((t, i) => { const d = Math.hypot(X(i) - vx, Y(i) - vy) / cs / (n + 1), u = (sinceCrack / .8 - d) / .55; if (t.kind && !t.busy && !s.grid.cells[i].lock && u > 0 && u < 1) { const b = Math.sin(u * Math.PI); put(g, P.wake[this.key(t)], X(i), Y(i), cs, {rot: t.rot % 4 * TAUQ, a: b, add: true}); put(g, tinted(P.edge, ln.lamp), X(i), Y(i), cs, {a: .55 * b, add: true}); } }); g.restore(); }
  },
  /* Undock, spin, brake, dock. The jets sit in the four scooped corners: they push one way, then the other. */
  flight(g, t, i, x, y, cs, ln, now) {
    const P = this.pic, h = t.lift, L = this.pose(t), push = t.part > 0 ? t.part < .5 ? sstep(0, .08, t.part) * sstep(.5, .3, t.part) : -sstep(.5, .62, t.part) * sstep(1, .86, t.part) : 0, going = t.owed > 0;
    added(g, () => { glow(g, x, y, cs * .3, ln.lamp, .55 * h); for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) { const a = k * TAUQ, r = (.2 + .1 * j) * cs, f = mod(now * 3.2 + j / 3); glow(g, x + Math.cos(a) * r, y + Math.sin(a) * r, cs * .05, ln.c[1], h * (.25 + .75 * f)); } });   // the berth's lights lead inwards
    if (going && h < 1) for (let k = 0; k < 4; k++) { const a = k * TAUQ, r = (.46 + .2 * h) * cs; put(g, P.puff, x + Math.cos(a) * r, y + Math.sin(a) * r, cs * .5, {rot: a + i + 1e-6, scale: .5 + .8 * h, a: .75 * Math.sin(h * Math.PI), add: true}); }   // air left in the collars escapes
    put(g, P.under, x + cs * .05 * h, y + cs * .1 * h, cs, {a: .85 * h, scale: 1 + .04 * h}); const jets = back => { for (let k = 0; k < 4; k++) { const a = L.rot + (k + .5) * TAUQ, r = .47 * L.sc * cs, dir = a - Math.sign(push) * TAUQ * .66, len = 1.25, px = x + Math.cos(a) * r, py = y - L.up * cs + Math.sin(a) * r; if (!push) continue; const fl = Math.abs(push) * (.8 + .2 * hash(Math.floor(now * 40), k, 121)); put(g, P.jet, px + Math.cos(dir) * .37 * cs * len, py + Math.sin(dir) * .37 * cs * len, cs, {rot: dir, a: back ? fl : .5 * fl, scale: 1.17 + .08 * fl, add: true}); if (!back) added(g, () => { glow(g, px, py, cs * .14, GAS, .9 * fl); glow(g, px, py, cs * .05, [255, 255, 255], fl); }); } };
    jets(true); this.module(g, t, x, y, cs); jets(false); const rim = {rot: L.rot, scale: L.sc, add: true}; put(g, P.wake[this.key(t)], x, y - L.up * .85 * cs, cs, {...rim, a: .75 * h}); put(g, tinted(P.edge, GAS), x, y - L.up * .85 * cs, cs, {...rim, a: .28 * h});
    added(g, () => { for (const b of sides(CANON[t.kind])) { const a = Math.atan2(SIDE[b][1], SIDE[b][0]) + L.rot, c = Math.cos(a), n = Math.sin(a), r = .46 * cs * L.sc; for (const k of [-.1, 0, .1]) glow(g, x + c * r - n * k * cs, y - L.up * cs + n * r + c * k * cs, cs * (k ? .06 : .13), ln.c[1], (k ? .9 : .6) * h); } });   // the open ends stay lit, so the eye can follow them
  },
  /* The light under the glass: warm at its edges, white at its heart, and cars of brighter light running to the bridge. */
  line(g, v, dying, surge, jx, jy, vx, vy) {
    const {cs, x0, n, coreGlow, X, Y, lit} = v, ln = LN(); if (!lit.size || dying <= 0) return; const path = new Path2D(), cars = new Path2D(), heads = [];
    const run = (p, i, a, b, t0, t1) => { if (t1 - t0 < .002) return; const N = BACK[a] === b ? 1 : Math.max(1, Math.ceil((t1 - t0) * 14)); for (let k = 0; k <= N; k++) { const q = along(a, b, lerp(t0, t1, k / N)); k ? p.lineTo(X(i) + q[0] * cs, Y(i) + q[1] * cs) : p.moveTo(X(i) + q[0] * cs, Y(i) + q[1] * cs); } };
    for (const [i, o] of lit) {
      if (o.p <= 0) continue; const outs = sides(o.m).filter(b => b !== o.from), at = this.order.get(i), legs = outs.length === 1 ? [[o.from, outs[0], 0, 1]] : [[o.from, BACK[o.from], 0, .5], ...outs.map(b => [BACK[b], b, .5, 1])];
      for (const [a, b, t0, t1] of legs) { const e = Math.min(t1, o.p); if (e <= t0) continue; run(path, i, a, b, t0, e); const f = mod(at - this.flow, .8); for (let z = -(.8 - (.8 - f)); z < 1; z += .8) { const p = Math.max(t0, z), q = Math.min(e, z + .24); if (q > p) run(cars, i, a, b, p, q); } if (o.p < 1 && o.p > t0 && o.p <= t1) { const q = along(a, b, o.p); heads.push([X(i) + q[0] * cs, Y(i) + q[1] * cs]); } }
    }
    path.moveTo(jx + .3 * cs, jy); path.lineTo(x0, jy); if (coreGlow > 0) { path.moveTo(x0 + n * cs, vy); path.lineTo(x0 + (n + .05) * cs, vy); }
    const stroke = (p, w, c, a) => { g.lineWidth = w * cs; g.strokeStyle = rgba(c); g.globalAlpha = clamp(a * dying); g.stroke(p); };
    g.save(); g.lineJoin = 'round'; g.lineCap = 'butt'; stroke(path, .13, ln.body, 1); stroke(path, .125, ln.c[0], .85); stroke(path, .09, ln.c[0], .8); stroke(path, .065, ln.c[1], .6); stroke(path, .035, ln.c[1], .8);
    g.globalCompositeOperation = 'lighter'; for (const [w, a] of [[.5, .03], [.36, .045]]) stroke(path, w * (1 + .4 * surge), ln.c[0], a * (1 + surge)); g.lineCap = 'round'; stroke(cars, .1, ln.c[2], .5); stroke(cars, .06, [255, 255, 255], 1); g.globalAlpha = 1; this.path = path; this.cars = cars;
    for (const [x, y] of heads) { glow(g, x, y, cs * .45, ln.c[0], .8 * dying); glow(g, x, y, cs * .17, [255, 255, 255], dying); } g.restore();
  },
  /* The finish: decks of windows under a dome. Asleep only a few are lit; the line lights them deck by deck, and a lighthouse beam goes round. */
  bridge(g, {cs, x0, y0, n, now, still, coreGlow, sinceCrack}, dt, x, y, dying, surge) {
    const P = this.pic, ln = LN(), on = coreGlow * dying, a = this.spin = still ? .6 : (this.spin || 0) + dt * (.35 + 1.3 * coreGlow + 4 * surge); if (on > 0) put(g, tinted(P.bridgeLit, ln.lamp), x, y, cs, {a: .9 * on, add: true});
    P.rings.forEach((p, k) => { const u = clamp(on * 3 - k); put(g, tinted(p, SKY), x, y, cs, {a: (.3 + (still ? 0 : .12 * Math.sin(now * 1.1 + k * 2))) * (1 - u), add: true}); put(g, tinted(p, ln.c[1]), x, y, cs, {a: u, add: true}); });
    g.save(); g.beginPath(); g.rect(x0 - .69 * cs, y0 - .5 * cs, (n + 1.38) * cs, (n + 1) * cs); g.clip(); for (const s of [0, Math.PI]) put(g, tinted(P.beam, on > .3 ? ln.lamp : SKY), x, y, cs, {rot: a + s, scale: lerp(.36, .75, on) + (n + 1) * 1.1 * Math.sin(surge * Math.PI / 2) * (surge > 0 ? 1 : 0), a: lerp(.35, .75, on), add: true});
    added(g, () => { glow(g, x, y, cs * (.6 + .6 * surge), ln.c[0], .5 * on); glow(g, x, y, cs * .11, on > .3 ? ln.c[2] : SKY, .6 + .4 * on); if (surge > 0) { const u = clamp(sinceCrack / 1.1), R = u * (n + 2) * cs; for (const [w, k] of [[.8, .05], [.5, .08], [.26, .1]]) { g.lineWidth = w * cs * (1 + u); g.strokeStyle = rgba(ln.c[1], k * (1 - u) ** 1.4); g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke(); } } }); g.restore();
  },
  /* Black ICE: a small black hole in a wrung-out berth. Its disc of red-hot matter turns, faster as it arms; when it strikes it takes in the neighbours. */
  holes(g, {tiles, X, Y, cs, s, now, still, sinceArmed, sinceLost}, dt) {
    const P = this.pic, power = s.arming > 0 ? 1 - sec(s.arming) / T.blackArm : 0, lost = s.end ? clamp(sinceLost / 1.5) : 0, burst = s.end ? Math.sin(clamp(sinceLost / 1.2) * Math.PI) ** .7 : 0; this.whirl = still ? 1 : (this.whirl || 0) + dt * (.8 + 4 * power + 6 * burst); const hot = clamp(.72 + .28 * power + .3 * clamp(1 - sinceArmed / .5) + burst);
    tiles.forEach((t, i) => {
      if (t.kind) return; const x = X(i), y = Y(i), size = 1.02 + .1 * power + 1.15 * burst, tilt = -.42 + (still ? 0 : .1 * Math.sin(now * .6 + i)), flat = .36 + .1 * power; put(g, P.under, x, y, cs * .66, {a: .75}); put(g, P.wellRed, x, y, cs, {a: .7 * hot, add: true}); added(g, () => glow(g, x, y, cs * .5 * size, RED, .3 * hot)); if (burst > 0) put(g, P.under, x, y, cs, {scale: 1.2 * size, a: .8 * burst});
      const disc = front => { g.save(); g.translate(x, y); g.rotate(tilt); g.beginPath(); g.rect(-2 * cs, front ? 0 : -2 * cs, 4 * cs, 2 * cs); g.clip(); g.scale(1, flat); put(g, P.disc, 0, 0, cs, {rot: this.whirl + i, scale: size, a: hot}); put(g, P.disc, 0, 0, cs, {rot: this.whirl * 1.7 + i + 2, scale: size * .86, a: .6 * hot, add: true}); g.restore(); };
      disc(false); disc(false); put(g, P.hole, x, y, cs, {scale: size}); put(g, P.lens, x, y, cs, {rot: tilt, scale: size, a: hot, add: true}); disc(true); disc(true);
      if (!still && (power > 0 || burst > 0)) added(g, () => { for (let k = 0; k < 14; k++) { const f = this.whirl * .22 + hash(k, i, 131), u = 1 - f + Math.floor(f), a = hash(k, Math.floor(f), 132) * TAU + (1 - u) * 5, r = (.16 + .62 * u * (1 + burst)) * cs; glow(g, x + Math.cos(a) * r, y + Math.sin(a) * r, cs * .045, [255, 130, 80], Math.sin(u * Math.PI) * Math.max(power, burst)); } });   // it draws in what is near
    });
  },
  /* Locked ICE: seven plates of ice bolted over a module. Held, they lift off and turn one after another; then they drift apart. */
  plates(g, v) {
    const {tiles, X, Y, cs, s, now, still} = v, P = this.pic, up = -TAUQ;
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), held = v.held(i), lock = s.grid.cells[i].lock;
      const draw = (open, a, k0, form = 1) => PLATES.forEach(([px, py], k) => {
        const u = k0 > 0 ? sstep(0, 1, k0 * 2.6 - k * .24) : 0, f = clamp(form * 2 - k / 6), out = 1 + .1 * u + open * (1.3 + hash(i, k, 73)) + (1 - f) * .5, r = (hash(i, k, 74) - .5) * (open * 5 + (1 - f) * 2) + .16 * u * (still ? 0 : Math.sin(now * 26 + k * 2)), X_ = x + px * out * cs, Y_ = y + (py * out - .05 * u) * cs, al = a * f, sc = 1 + .1 * u + .3 * open;
        if (u > 0) put(g, P.under, X_ + .02 * cs, Y_ + .06 * cs, cs * .32, {a: .5 * u * al}); put(g, P.plate[(k + i) % 3], X_, Y_, cs, {rot: r, scale: sc, a: al}); const gl = still ? 0 : Math.max(0, Math.sin(now * .8 - (px + py) * 2.4 + i)) ** 20; put(g, tinted(P.rim, ICE), X_, Y_, cs, {rot: r, scale: sc, a: al * clamp(.16 + .5 * gl + .8 * u), add: true});
      });
      if (lock) { const f = still ? 1 : clamp((now - t.lockAt) / .5); draw(0, 1, held, f); put(g, P.tube[t.kind][t.rot % 4], x, y, cs, {rot: t.rot % 4 * TAUQ, a: .3 * f * (1 - t.lit)});   // the corridor shows through
        if (held > 0) added(g, () => { glow(g, x, y, cs * .5, ICE, .4 * held); const c = s.breakers ? ICE : [235, 240, 245]; for (const [w, a] of [[.15, .14], [.085, .3], [.035, 1]]) { g.lineWidth = cs * w; g.strokeStyle = rgba(c, a * .16); g.beginPath(); g.arc(x, y, cs * .7, 0, TAU); g.stroke(); g.strokeStyle = rgba(c, a); g.beginPath(); g.arc(x, y, cs * .7, up, up + TAU * held); g.stroke(); } });
      } else if (!still && now - t.brokeAt < .8) { const u = (now - t.brokeAt) / .8; draw(1 - (1 - u) ** 2, (1 - u) ** 1.3, 1); added(g, () => glow(g, x, y, cs * .7, ICE, .8 * (1 - u) ** 4)); }
    });
  },

  hud(g, {W, s, y0, n, cs, words, now, still}) {
    const ln = LN(), cx = W / 2, left = sec(s.clock), low = left <= T.beatFrom, U = this.U, w = W - 12 - .84 * U - 10, x = cx - w / 2, y = 32 - .37 * U, c = low ? ln.low : SKY, k = low && !still ? .65 + .35 * Math.sin(now * 9) : 1, len = Math.max(3, w * left / T.clockMax); put(g, this.fitted.gauge, cx, 32, U);
    // the clock: air left in the tank, a smooth bar
    g.save(); g.globalCompositeOperation = 'lighter'; const f = g.createLinearGradient(x, 0, x + len, 0); f.addColorStop(0, rgba(c, .35 * k)); f.addColorStop(1, rgba(c, k)); g.fillStyle = f; g.beginPath(); g.roundRect(x, y - 2.4, len, 4.8, 2.4); g.fill(); glow(g, x + len / 2, y, len * .62, c, .24 * k, 10); glow(g, x + len - 2, y, 12, c, .9 * k, 8); glow(g, x + len - 2, y, 4, [255, 255, 255], k); g.restore();
    const say = (t, x, y, size, c, halo, wt = 600) => { g.save(); g.font = `${wt} ${size}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.shadowColor = halo; g.shadowBlur = 7 * D; g.fillText(t, x, y); g.restore(); }, ty = 32 + .2 * U + 1;
    say(Math.ceil(left) + ' s', 6 + 1.12 * U, ty, 17, low ? rgba(ln.low) : '#eef6ff', low ? rgba(ln.low) : '#3f8cff'); say('GRID ' + s.grid.number, cx, ty, 14, '#e6dcc8', '#5c3a0a'); for (let i = 0; i < T.breakersMax; i++) put(g, this.pic.star, W - 6 - 1.12 * U + (i - 1) * 18, ty, 50, {a: i < s.breakers ? 1 : .16});
    const my = y0 + (n + .5) * cs + 20, tell = (t, y, size, c) => { say(t, cx, y, size, c, '#000', 700); say(t, cx, y, size, c, '#000', 700); };
    if (s.end) { tell('BURNED BY BLACK ICE', my, 16, '#ff7466'); tell('Tap to try this grid again', my + 21, 13, '#dfe9f8'); } else if (s.mode === 'card') { say(words, cx, my, 17, '#fff', '#000', 700); say(words, cx, my, 17, '#fff', rgba(ln.lamp), 700); } else if (s.arming > 0) tell('BLACK ICE ARMING', my, 15, '#ff6654');
  },

  landed(i, {X, Y, cs}) { for (let k = 0; k < 4; k++) { const a = (k + .5) * TAUQ; spray(X(i) + Math.cos(a) * cs * .5, Y(i) + Math.sin(a) * cs * .5, 3, {speed: 80, col: GAS, life: .3, size: .6, dir: a, fan: 1.6, fall: 0}); } },
  joined(l, {x0, y0, cs, lit}) { const on = lit.has(l.a) && lit.has(l.b) || l.a === -1 && lit.has(l.b); for (const s of [0, Math.PI]) spray(x0 + l.x * cs, y0 + l.y * cs, on ? 6 : 2, {speed: 120, col: on ? LN().c[1] : GAS, life: .3, size: .7, dir: s + (l.across ? TAUQ : 0), fan: .7, fall: 0}); },
  crept(i, {X, Y}) { spray(X(i), Y(i), 14, {speed: 110, col: ICE, life: .4, fall: 0}); },
  broke(i, {X, Y}) { spray(X(i), Y(i), 40, {speed: 220, col: ICE, life: .7, fall: 0}); },
  cracked({x0, y0, n, cs, s, lit, X, Y}) { const c = LN().c; for (let k = 0; k < 3; k++) spray(x0 + (n + .35) * cs, y0 + (s.grid.r1 + .5) * cs, 18, {speed: 190 + 60 * k, col: c[k], life: 1, fall: 0}); for (const i of lit.keys()) spray(X(i), Y(i), 3, {speed: 90, col: c[i % 3], life: .6, fall: 0}); },
  burned({tiles, X, Y}) { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 40, {speed: 250, col: [255, 80, 44], life: .8, size: 1.1, fall: 0}); }); },
};
