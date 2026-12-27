/* PROTOTYPE, throwaway. Theme "Coolant" (round 3): black chrome tanks with coils under dark liquid, a clear hose in each that sinks, fades,
   turns down there, comes up and couples; white-blue liquid with bubbles when live; ice crystals, a red pump with an impeller, a piston
   pump and a core in a glass sphere; behind it hoses running into a burst of light. See engine.js for the kit. */
const RES = 200, LOW = 116, BEND = .3, TUBE = .088, LIVE = [70, 170, 255], LIVE1 = [.1, .5, 1.5], PALE = [214, 242, 255], BLUE = [40, 120, 255], RED = [255, 18, 22];
const FONT = '"Avenir Next Condensed","Roboto Condensed","Arial Narrow",system-ui,sans-serif', mod = (v, m = 1) => ((v % m) + m) % m, bell = v => v < 3 && v > -3 ? Math.exp(-v * v) : 0;
/* A dark pump room: one long cold lamp above, a blue strip on the right, a deep blue floor. */
function env(rx, ry, ro, out) {
  const w = .06 + ro * .42, k = 1 - .5 * ro, A = 2.5 * k * bell((ry + .48 + rx * .25) / w), B = 1.4 * k * bell((rx - .55 + ry * .2) / w), C = .8 * k * bell((ry - .62) / (w * 1.5)), base = .035 + .1 * clamp(.3 - ry * .7);
  out[0] = base * .4 + A * .74 + B * .07 + C * .03; out[1] = base * .75 + A * .9 + B * .4 + C * .22; out[2] = base * 1.6 + A * 1.1 + B * 1.3 + C * .85;
}
const col = (o, r, g, b, m, ro) => { o.r = r; o.g = g; o.b = b; o.m = m; o.ro = ro; o.p = 0; };
const chrome = (o, l = .1, ro = .16) => col(o, l * .6, l * .74, l, 1, ro), lampOn = (o, c, k = 1) => { o.er = c[0] / 255 * k; o.eg = c[1] / 255 * k; o.eb = c[2] / 255 * k; };
const dome = (d, w, top) => { const t = clamp(-d / w); return top * Math.sqrt(1 - (1 - t) * (1 - t)); };
const shadeOf = (m, k) => { const b = blurred(m.a, m.W, m.H, Math.round(m.res * .035)); return paint(m.res, m.w, m.h, (x, y) => [0, 2, 8, k * b[Math.min(m.H - 1, Math.floor((y + m.h / 2) * m.res)) * m.W + Math.min(m.W - 1, Math.floor((x + m.w / 2) * m.res))]]); };

/* ---- the hose: v across it, s along it, in cells ---- */
const at = {v: 0, s: 0};
function along(kind, x, y) {
  const R = BEND;
  if (kind === 'I') { at.v = x; at.s = y; }
  else if (kind === 'T') { if (x > 0 && Math.abs(y) <= x) { at.v = y; at.s = x; } else { at.v = x; at.s = y; } }
  else if (y <= -R && Math.abs(x) < R) { at.v = x; at.s = y + R; } else if (x >= R) { at.v = -y; at.s = R * Math.PI / 2 + x - R; }
  else { const p = x - R, q = y + R; at.v = R - Math.hypot(p, q); at.s = R * Math.atan2(q, -p); }
  return at;
}
const HUB = .165;
function hoseFn(kind, res) {
  return (x, y, o) => {
    along(kind, x, y); const {v, s} = at, a = Math.abs(v), end = .5 - Math.max(Math.abs(x), Math.abs(y)); o.pd = a; let e = a - TUBE;
    if (end < .15) {   // the fitting: a hex nut, a collar, a black seal
      const nut = end > .035 && end < .125, w = nut ? .13 : .108; e = a - w; o.a = Math.min(.5 - e * res, .5 + end * res + .5); if (o.a <= 0) return;
      if (nut) { o.h = .12 + Math.min(.085, .085 - (a - .062) * .75) - .012 * sstep(.012, 0, Math.min(end - .035, .125 - end)); chrome(o, .34, .16); }
      else { o.h = .1 + Math.sqrt(Math.max(0, w * w - a * a)) * .7; chrome(o, end < .035 ? .2 : .05, .2); } return;
    }
    if (kind === 'T') {   // three hoses meet in a round manifold with a window
      const r = Math.hypot(x, y); if (r < HUB) { o.a = 1; o.h = .13 + dome(r - HUB, .05, .07); chrome(o, .3, .16); const t = mod((Math.atan2(y, x) + .52) / TAU * 6); if (r > .11 && Math.abs(t - .5) < .07) o.h -= .02; if (r < .088) { o.h = .17 + .4 * Math.sqrt(.09 ** 2 - r * r); col(o, .1, .17, .3, .6, .08); lampOn(o, BLUE, .1 + .12 * sstep(.05, .088, r)); } return; } if (r < HUB + .5 / res) { o.a = 1; }
    }
    o.a = .5 - e * res; if (o.a <= 0) return;
    const u = clamp(a / TUBE), edge = sstep(.58, .98, u), c = (.5 + .5 * Math.cos(TAU * (s / .082) + v / TUBE * 1.3)) ** 2;   // a wire wound in the clear wall
    o.h = .1 + TUBE * Math.sqrt(1 - u * u) + .003 * c; const l = .2 + .17 * c; col(o, l * .58, l * .86, l * 1.25, .7, .1); lampOn(o, [80, 150, 240], .05 + .26 * edge + .06 * c * (1 - edge));
    o.a = Math.min(o.a, .58 + .4 * Math.max(edge, c * .6));
  };
}
/* The liquid in it, seen when live: white in the middle, blue at the wall. */
const liquid = u => { const k = clamp(1 - u * u); return [lerp(6, 236, k ** 2.2), lerp(84, 250, k ** 1.15), 255]; };
const hoseLit = kind => paint(RES, 1, 1, (x, y) => {
  along(kind, x, y); const {v, s} = at, end = .5 - Math.max(Math.abs(x), Math.abs(y)), r = Math.hypot(x, y); let e = Math.abs(v) - TUBE, u = v / TUBE;
  if (kind === 'T' && r < HUB) { if (r > .088) return [0, 0, 0, 0]; e = r - .086; u = r / .1; }
  const c = kind === 'T' && r < HUB ? 0 : (.5 + .5 * Math.cos(TAU * (s / .082) + u * 1.3)) ** 2, p = liquid(clamp(Math.abs(u) + .16 * c)); return [...p, end < .125 ? 0 : .5 - e * RES];
});

/* ---- the tank: a chrome rim, a coil on its floor, dark liquid over it ---- */
const TANK = .432;
function coilD(v, x, y) {   // distance from the coil's middle line
  if (v) { const P = .137, k = Math.floor(y / P), lo = Math.abs(y - (k + .5) * P); if (Math.abs(x) < .2) return Math.abs(y - (Math.round(y / P - .5) + .5) * P); const j = Math.round(y / P), side = j % 2 ? 1 : -1; return x * side > 0 ? Math.abs(Math.hypot(Math.abs(x) - .2, y - j * P) - P / 2) : Math.hypot(Math.abs(x) - .2, lo); }
  const r = Math.hypot(x, y), t = mod(r / .1 + Math.atan2(y, x) / TAU); return r > .37 ? 9 : Math.abs(t - .5) * .1;
}
function tankFn(v, res) {
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), e = sdBox(x, y, .488, .488, .14), i = sdBox(x, y, TANK, TANK, .1), n = noise(x * 3 + 9, y * 3 + 9 + v * 7, 3), s = 1 - ax - ay; o.pd = 9;
    if (e > 0) { o.h = -.02; chrome(o, .02, .4); if (s < .1) { o.h = .02 + dome(s - .1, .05, .05); chrome(o, .16, .2); } return; }
    if (i > 0) { const q = clamp(i / (.488 - TANK)); o.h = .05 + .055 * Math.sin(q * Math.PI) ** .7; chrome(o, .11, .16); return; }
    const d = coilD(v, x, y) - .038, deep = sstep(0, -.2, i); o.h = -.04 - .05 * deep + (d < 0 ? dome(d, .038, .04) : 0);
    const l = d < 0 ? .16 : .012; col(o, l * .1, l * .36, l * 1.05, .85, .3); const g = sstep(-.075, 0, i); lampOn(o, [8, 54, 170], .02 + .035 * n + .15 * g * g + (d < 0 ? .03 : 0));
  };
}
/* What lies over a sunk hose: the liquid's skin with the lamp's soft reflection. */
const skinOf = () => paint(RES, 1, 1, (x, y) => { const i = sdBox(x, y, TANK, TANK, .1), w = .03 * Math.sin(y * 17 + x * 6), k = bell((x + y * .55 + .2 + w) / .085) * .5 + bell((x + y * .55 - .02 + w) / .035) * .3; return [lerp(8, 170, k), lerp(44, 215, k), lerp(120, 255, k), sstep(0, -.03, i) * (.3 + .4 * k)]; });
/* A ripple: a low round wave, light on the side that faces the lamp and dark on the other. */
const rippleOf = () => paint(RES, 1, 1, (x, y) => { const r = Math.hypot(x, y), d = (r - .4) / .085, f = -(x * .6 + y * .8) / (r + 1e-6), k = Math.exp(-d * d), s = clamp(.5 + .5 * f * Math.sign(-d) * Math.min(1, Math.abs(d) * 1.6) + .22); return [lerp(2, 200, s), lerp(18, 235, s), lerp(60, 255, s), k * .62]; });
function sleeveFn(x, y, o) {   // the quick coupling that closes over two nuts; the line runs along x
  const ax = Math.abs(x), ay = Math.abs(y), e = sdBox(x, y, .075, .15, .03); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .15 + Math.min(.09, .09 - (ay - .085) * .95); o.h -= .012 * sstep(.012, 0, -e); chrome(o, .3, .15);
  if (Math.abs(ax - .046) < .008) { o.h -= .014; chrome(o, .05, .3); } if (ax < .027 && ay < .1) { o.h -= .012; col(o, .02, .05, .1, .2, .1); lampOn(o, BLUE, .14); }
}

/* ---- locked ICE: crystals of frozen coolant, grown in from the corners over the hose ---- */
const SPIKES = [[-.5, -.2, .06, .17, .04], [-.21, -.5, 1.5, .2, .042], [-.5, -.29, .2, .29, .05], [-.31, -.5, 1.33, .25, .048], [-.5, -.42, .42, .35, .056], [-.41, -.5, 1.12, .4, .056], [-.5, -.5, .8, .52, .068]];   // root x, y, angle, length, half width
function spikeFn(only) {
  return (x, y, o) => {
    let top = -9, cover = 0; for (let k = 0; k < SPIKES.length; k++) {
      if (only >= 0 && k !== only) continue; const [px, py, a, L, w] = SPIKES[k], c = Math.cos(a), s = Math.sin(a), u = (x - px) * c + (y - py) * s, v = (y - py) * c - (x - px) * s; if (u < -.03) continue;
      const tip = clamp((L - u) / (w * 2.4)), e = Math.abs(v) - w * tip * (1.12 - .3 * u / L), q = .5 - e * RES; if (q <= 0 || u > L) continue; cover = Math.max(cover, q);
      const h = .2 + .012 * k + 1.35 * (w * tip - Math.abs(v - .3 * w * tip)); if (h > top) { top = h; o.h = h; const t = u / L, f = noise(x * 11, y * 11, 7); const g = [.75, .95, 1.1, .8, .9, 1.15, 1][k], hi = v > .3 * w * tip ? .55 : 1; col(o, (.1 + .16 * f) * g * hi, (.3 + .2 * f) * g * hi, .78 * g * hi, .45, .1); lampOn(o, [90, 170, 255], (.04 + .3 * (1 - t) ** 2 + .12 * f) * hi + .1 * t); o.a = .97 - .12 * t; }
    }
    o.a = top > -9 ? Math.min(cover, o.a) * clamp(.5 - sdBox(x, y, .49, .49, .13) * RES) : 0;
  };
}
const rimeOf = () => paint(RES, 1, 1, (x, y) => { const e = sdBox(x, y, .488, .488, .14), f = .6 * noise(x * 7 + 30, y * 7 + 30, 7) + .4 * noise(x * 19 + 30, y * 19 + 30, 8), k = sstep(-.4, 0, e); return [lerp(84, 214, f), lerp(160, 240, f), 255, sstep(.004, -.01, e) * clamp(.1 + .22 * f + .45 * k * (.3 + f))]; });

/* ---- black ICE: a pump. A snail-shell housing, and an impeller turning in red light. ---- */
const VANES = 5, STEPS = 6, BORE = .262;
function housingFn(x, y, o) {
  const ax = Math.abs(x), ay = Math.abs(y), r = Math.hypot(x, y), a = Math.atan2(y, x), e = sdBox(x, y, .488, .488, .14), turn = mod(a / TAU + .25), shell = Math.min(r - (.34 + .095 * turn), Math.max(sdBox(x + .315, y + .27, .115, .25, .02), -(r - .3))), s = 1 - ax - ay;
  if (e > 0) { o.h = -.02; chrome(o, .02, .4); if (s < .1) { o.h = .02 + dome(s - .1, .05, .05); chrome(o, .16, .2); } return; }
  o.h = 0; chrome(o, .035, .3); if (r > .4 && ax > .34 && ay > .34 && Math.hypot(ax - .4, ay - .4) < .04) { o.h = .05; chrome(o, .2, .2); }
  if (shell < 0) { o.h = dome(shell, .1, .16); chrome(o, .085, .15); }
  if (r < BORE + .045) { o.h = .17 + .02 * Math.sin(clamp((BORE + .045 - r) / .045) * Math.PI); col(o, .3, .1, .11, 1, .16); const t = mod(a / TAU * 10); if (Math.abs(t - .5) < .13 && Math.abs(r - BORE - .022) < .012) { o.h += .012; } }
  if (r < BORE) { o.h = -.06; col(o, .12, 0, .004, .2, .4); const g = .28 + .85 * sstep(.05, BORE, r); o.er = g; o.eg = .012 * g; o.eb = .02 * g; }
}
function vanesFn(k) {
  return (x, y, o) => { const r = Math.hypot(x, y), a = Math.atan2(y, x) - k * TAU / VANES / STEPS, t = mod(a / TAU * VANES + r * 2.7) - .5, w = Math.abs(t) * TAU / VANES * Math.max(r, .05) - (.03 + .05 * (1 - r / BORE)), e = Math.min(Math.max(w * .75, r - BORE + .016), r - .085); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .02 + dome(e, .035, .05); col(o, .055, .02, .024, 1, .2); if (r < .085) { o.h = .07 + dome(r - .085, .06, .06); col(o, .16, .03, .035, 1, .16); } if (r < .03) lampOn(o, RED, 1.1); };
}

/* ---- start and finish ---- */
const BARREL = .185, STROKE = .235;
function barrelFn(x, y, o) {   // a glass barrel between two black caps, its outlet to the right
  const ax = Math.abs(x), ay = Math.abs(y), cap = sdBox(x, ay - .355, .265, .085, .035), out = sdBox(x - .24, y, .09, .118, .02), rod = Math.max(ay - .3, Math.abs(ax - .232) - .02), e = Math.min(cap, rod); o.a = Math.max(.5 - e * RES, 0);
  if (cap < 0) { o.h = .16 + dome(cap, .07, .12); chrome(o, .16, .15); if (Math.abs(ay - .355) < .012) { o.h -= .014; chrome(o, .04, .3); } return; }
  if (out < 0) { o.a = .5 - out * RES; o.h = .16 + Math.min(.08, .08 - (ay - .06) * .7); chrome(o, .28, .16); return; }
  if (rod < 0) { o.h = .1 + Math.sqrt(Math.max(0, .02 ** 2 - (ax - .232) ** 2)); chrome(o, .3, .15); }
}
const barrelGlass = () => paint(RES, .6, .9, (x, y) => { const u = x / BARREL, e = Math.max(Math.abs(u) - 1, (Math.abs(y) - .28) * 5); if (e > 0) return [0, 0, 0, 0]; const rim = sstep(.7, 1, Math.abs(u)), hi = bell((u + .5) / .13), lo = bell((u - .62) / .09) * .5; return [lerp(90, 235, hi + lo), lerp(150, 248, hi + lo), 255, clamp(.5 * rim + .75 * hi + .5 * lo) * sstep(.28, .25, Math.abs(y))]; });
function pistonFn(x, y, o) { const e = sdBox(x, y, BARREL - .01, .045, .012), u = x / BARREL; o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .1 * Math.sqrt(Math.max(0, 1 - u * u)); chrome(o, Math.abs(y) < .012 ? .03 : .34, .18); }
function cradleFn(x, y, o) {   // the ring and four grips that hold the sphere
  const r = Math.hypot(x, y), a = Math.atan2(y, x), t = mod(a / TAU * 4) - .5, ring = Math.abs(r - .335) - .035, grip = Math.max(Math.abs(t) * TAU / 4 * r - .075, r - .43, .268 - r), pipe = Math.max(Math.abs(y) - .118, x + .3, -x - .42), e = Math.min(ring, grip, pipe); o.pd = r; o.a = .5 - e * RES; if (o.a <= 0) return;
  if (grip < 0) { o.h = .2 + dome(grip, .03, .05); chrome(o, .26, .16); if (Math.abs(r - .37) < .008) o.h -= .014; } else if (ring < 0) { o.h = .1 + dome(ring, .035, .06); chrome(o, .13, .16); } else { o.h = .12 + Math.min(.08, .08 - (Math.abs(y) - .06) * .7); chrome(o, .28, .16); }
}
const BALL = .302;
function dieFn(x, y, o) {   // the core: a stack of six-sided plates
  const e = sdHex(x, y, .165), p = clamp(-e / .165) * 4, k = Math.floor(p), f = p - k; o.pd = Math.hypot(x, y); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .03 * (k + sstep(0, .22, f)); chrome(o, .3, .18); if (f > .72) { col(o, .02, .08, .2, .2, .3); lampOn(o, BLUE, .3); }
}
const dieLit = () => paint(RES, .6, .6, (x, y) => { const e = sdHex(x, y, .165), p = clamp(-e / .165) * 4, f = p - Math.floor(p), k = clamp(p / 4 + .35 * bell((f - .86) / .2)); return [lerp(40, 255, k), lerp(150, 255, k), 255, sstep(.004, -.004, e) * lerp(.72, 1, k)]; });
const ballBack = () => paint(RES, .7, .7, (x, y) => { const r = Math.hypot(x, y) / BALL, k = sstep(.55, 1, r) * clamp(.5 + (x + y) * 1.3); return [lerp(1, 22, k), lerp(8, 92, k), lerp(28, 190, k), sstep(1.01, .985, r)]; });
const ballGlass = () => paint(RES, .7, .7, (x, y) => { const r = Math.hypot(x, y) / BALL, rim = sstep(.8, 1, r), hi = sstep(1, .35, Math.hypot((x + .1) / .1, (y + .15) / .06)), lo = bell((r - .86) / .07) * clamp((x + y) * 2.4), k = Math.max(hi, lo); return [lerp(60, 240, k), lerp(140, 250, k), 255, sstep(1.01, .985, r) * clamp(.4 * rim + .85 * hi + .5 * lo)]; });
const bubbleOf = () => paint(RES, .3, .3, (x, y) => { const r = Math.hypot(x, y) / .13, rim = sstep(.45, .95, r), hi = sstep(1, .2, Math.hypot(x + .045, y + .05) / .045); return [lerp(150, 255, Math.max(rim, hi)), lerp(210, 255, Math.max(rim, hi)), 255, sstep(1, .9, r) * clamp(.12 + .8 * rim * rim + hi)]; });

/* ---- the case: a black manifold. A ribbed hose and a clear one down each side. ---- */
function caseFn(n, res) {
  const g = n / 2, tag = Math.min(1.5, g * .62);
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), i0 = sdBox(x, y, g, g); if (i0 < -.02) { o.a = 0; return; }
    const e = sdBox(x, y, g + .69, g + .5, .2); o.a = .5 - e * res; if (o.a <= 0) return; o.h = dome(e, .16, .15); chrome(o, .036, .16); if (i0 < .05) { o.h = .1 + .05 * Math.sin(clamp(i0 / .05) * Math.PI); chrome(o, .2, .17); return; }
    if (ay > g) {
      const v = ay - g - .275, s = sdBox(x, v, y < 0 ? tag : g - .3, y < 0 ? .13 : .075, y < 0 ? .13 : .075); if (s < .035) { o.h = .14 + dome(s - .035, .035, .035); chrome(o, .24, .16); } if (s < 0) { o.h = .12 - .06 * clamp(-s / .03); chrome(o, .02, .12); if (y > 0) { const u = v / .075; o.h = .1 + .05 * Math.sqrt(Math.max(0, 1 - u * u)); col(o, .03, .06, .13, .7, .1); lampOn(o, BLUE, .04 + .16 * u * u); } }
      if (y < 0 && ax > tag + .14 && ax < g + .1) { const t = mod((ax - tag) / .16) - .5, h = Math.hypot(t * .16, v), mid = ax - t * .16; if (h < .05 && mid > tag + .19 && mid < g + .05) { o.h -= .05 * clamp((.05 - h) / .012); chrome(o, .015, .4); } }
      return;
    }
    const w = ax - g; if (w < .06 || w > .64) return; const t = mod(y + .5) - .5;   // the bed the hoses lie in
    o.h = .02; chrome(o, .02, .3); const p = (w - .2) / .115, q = (w - .47) / .14;
    if (Math.abs(p) < 1) { const c = .5 + .5 * Math.cos(y * TAU / .13 + p * 1.2 * Math.sign(x)); o.h = .04 + .115 * Math.sqrt(1 - p * p); col(o, .03 + .02 * c, .06 + .04 * c, .13 + .07 * c, .75, .1); lampOn(o, BLUE, .015 + .15 * sstep(.45, 1, Math.abs(p)) + .03 * c); }
    if (Math.abs(q) < 1) { const c = .5 + .5 * Math.cos(y * TAU / .1); o.h = .05 + (.12 + .006 * c) * Math.sqrt(1 - q * q); chrome(o, .025 + .07 * c, .5); }
    if (Math.abs(t) < .055) { o.h = .16 + dome(Math.abs(t) - .055, .03, .05); chrome(o, .2, .16); if (Math.abs(w - .335) < .025) { o.h += .015; chrome(o, .3, .2); } }
  };
}

/* ---- behind it all: hoses running into a burst of light. Baked dark, and once more as that light sees them. ---- */
const UNIT = 100;
function soften(c, f) { let s = c; const sizes = []; for (let k = f; k > 1; k /= 2) { sizes.push([s.width, s.height]); const t = canvasOf(s.width / 2, s.height / 2), x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, t.width, t.height); s = t; } while (sizes.length) { const [w, h] = sizes.pop(), t = canvasOf(w, h), x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, w, h); s = t; } return s; }
function wall(W, H, fx, fy, S) {
  const res = 104, w = W / UNIT, h = H / UNIT, PW = Math.ceil(w * res), PH = Math.ceil(h * res), top = new Float32Array(PW * PH).fill(-9), kind = new Uint8Array(PW * PH), cx = fx * w, cy = fy * h, R0 = S * .1 / UNIT, far = Math.hypot(w, h);
  const N = 45; for (let k = 0; k < N; k++) {
    const layer = k % 3, a0 = (k + .8 * hash(k, 1, 81)) * TAU / N * 1.0, curl = (hash(k, 2, 81) - .5) * 1.5, r0 = [.06, .095, .13][layer] * (.75 + .6 * hash(k, 3, 81)) * S / 380, type = hash(k, 4, 81) < .42 ? 1 : hash(k, 4, 81) < .62 ? 2 : 0, z = layer * .13 + .06 * hash(k, 5, 81), wob = hash(k, 6, 81) * TAU; let s = 0, px = 0, py = 0;
    for (let d = R0 * (.75 + .5 * hash(k, 7, 81)); d < far;) {
      const f = d / far, a = a0 + curl * (1 - Math.exp(-f * 4)) + .16 * Math.sin(f * 11 + wob) * Math.min(1, f * 5), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, R = r0 * (.42 + 2.5 * f), rib = type === 1 ? 1 + .045 * Math.cos(s / (R * .8) * TAU) : 1, q = R * rib; s += Math.hypot(x - px, y - py) * (s ? 1 : 0) + 1e-6; px = x; py = y;
      const i0 = Math.max(0, Math.floor((x - q) * res)), i1 = Math.min(PW - 1, Math.ceil((x + q) * res)), j0 = Math.max(0, Math.floor((y - q) * res)), j1 = Math.min(PH - 1, Math.ceil((y + q) * res));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = (i + .5) / res - x, dy = (j + .5) / res - y, c = q * q - dx * dx - dy * dy; if (c <= 0) continue; const v = z * (.4 + f) + Math.sqrt(c), n = j * PW + i; if (v > top[n]) { top[n] = v; kind[n] = type + 1; } }
      d += Math.max(.012, R * .13);
    }
  }
  const m = makeMap(res, w, h, (x, y, o) => {
    const i = Math.min(PW - 1, Math.floor((x + w / 2) * res)), j = Math.min(PH - 1, Math.floor((y + h / 2) * res)), n = j * PW + i, r = Math.hypot(x + w / 2 - cx, y + h / 2 - cy), near = Math.exp(-r / (S * .00095)); o.pd = r;
    if (top[n] < -1) { const b = (y + .32 * Math.sin(x * .8 + 1) + .14 * Math.sin(x * 2.1)) / .46, k = Math.floor(b), u = 2 * mod(b) - 1; o.h = -.7 + .23 * Math.sqrt(Math.max(0, 1 - u * u)) + .05 * hash(k, 1, 83); chrome(o, .05, .34); if (hash(k, 2, 83) < .4) o.h += .008 * Math.cos(x * 60); lampOn(o, [16, 76, 220], .3 * near); return; }
    o.h = top[n]; if (kind[n] === 3) { col(o, .03, .09, .2, .7, .14); lampOn(o, [14, 66, 210], .03 + .2 * near); } else { chrome(o, kind[n] === 2 ? .05 : .06, .3); lampOn(o, [12, 60, 190], .1 * near); }
  }, {dirt: 0});
  return {m, at: [cx - w / 2, cy - h / 2]};
}

THEMES.coolant = {
  name: 'Coolant', bend: BEND, motion: {up: .115, turn: .155, down: .105},   // up is down here: it sinks first
  *bake() {
    const P = this.pic; P.hose = {}; P.lit = {}; P.drop = {}; P.deep = {}; P.lamp = {}; P.spill = {};
    P.tank = []; for (const v of [0, 1]) { P.tank.push(shade(makeMap(RES, 1, 1, tankFn(v, RES), {dirt: .2}), env)); yield; }
    for (const kind of ['I', 'L', 'T']) {
      const m = makeMap(RES, 1, 1, hoseFn(kind, RES), {dirt: .15}); P.hose[kind] = []; for (let q = 0; q < 4; q++) { P.hose[kind].push(shade(m, env, {q})); yield; } P.drop[kind] = shadeOf(m, .8); P.lit[kind] = hoseLit(kind);
      const c = canvasOf(RES, RES), x = c.getContext('2d'); let s = P.hose[kind][0].c; for (const f of [2, 4, 6]) { const t = canvasOf(RES / f, RES / f), g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, t.width, t.height); s = t; } x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, RES, RES); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(120,196,255,.62)'; x.fillRect(0, 0, RES, RES); P.deep[kind] = {c, w: 1, h: 1}; yield;   // the same hose deep down: soft and blue
      P.spill[kind] = paint(60, 2, 2, (x, y) => { const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), e = Math.abs(along(kind, clamp(x, -.5, .5), clamp(y, -.5, .5)).v), d = Math.hypot(e, out); return [30, 120, 255, .34 * Math.exp(-d * d * 20) * sstep(.5, .15, out)]; }); yield;
    }
    for (const v of [0, 1]) { const m = makeMap(LOW, 1, 1, tankFn(v, LOW), {dirt: .2}); for (const kind of ['I', 'L', 'T']) { P.lamp[kind + v] = []; for (let q = 0; q < 4; q++) { for (let j = 0, i = 0; j < m.H; j++) for (let k = 0; k < m.W; k++, i++) { let x = (k + .5) / LOW - .5, y = (j + .5) / LOW - .5; for (let r = 0; r < q; r++) [x, y] = [y, -x]; m.pd[i] = Math.abs(along(kind, x, y).v); } P.lamp[kind + v].push(lamplight(m, LIVE1, {up: .12, reach: .17, power: 3})); } yield; } }
    P.skin = skinOf(); P.ripple = rippleOf(); P.bubble = bubbleOf(); yield;
    { const m = makeMap(RES, .22, .36, sleeveFn, {dirt: .1}); P.sleeve = [shade(m, env), shade(m, env, {q: 1})]; P.sleeveDrop = shadeOf(m, .7); } P.sleeveLit = paint(RES, .22, .36, (x, y) => { const p = liquid(clamp(Math.abs(y) / .105)), e = sdBox(x, y, .027, .1, .01); return [...p, .5 - e * RES]; }); yield;
    { const m = makeMap(RES, 1, 1, spikeFn(-1), {dirt: 0}); P.spikes = []; for (let q = 0; q < 4; q++) { P.spikes.push(shade(m, env, {q})); yield; } P.spikeDrop = shadeOf(m, .5); } P.rime = rimeOf(); P.shard = SPIKES.map((_, k) => shade(makeMap(LOW, 1, 1, spikeFn(k), {dirt: 0}), env)); yield;
    P.crack = paint(RES, 1, 1, (x, y) => { const n = noise(x * 5 + 60, y * 5 + 60, 9) - .5, r = Math.hypot(x, y), a = Math.atan2(y, x) + n * 1.2, t = Math.abs(mod(a / TAU * 7) - .5) * TAU / 7 * r, w = .004 + .016 * r; return [235, 248, 255, sstep(.5, .42, Math.max(Math.abs(x), Math.abs(y))) * (.95 * Math.exp(-((t / w) ** 2)) + .28 * Math.exp(-((t / .035) ** 2)))]; }); yield;
    P.housing = shade(makeMap(RES, 1, 1, housingFn, {dirt: .2}), env); yield; P.vanes = []; for (let k = 0; k < STEPS; k++) { P.vanes.push(shade(makeMap(RES, .6, .6, vanesFn(k), {dirt: .1}), env)); yield; }
    P.port = paint(RES, .6, .6, (x, y) => { const r = Math.hypot(x, y) / BORE, k = bell((x + y * .6 + .13) / .05) * .5; return [255, lerp(60, 225, k), lerp(60, 225, k), sstep(1, .97, r) * (.42 * k + .1 * sstep(.8, 1, r))]; });
    { const m = makeMap(RES, .66, .92, barrelFn, {dirt: .2}); P.barrel = shade(m, env); P.barrelDrop = shadeOf(m, .8); } P.barrelGlass = barrelGlass(); P.piston = shade(makeMap(RES, .4, .12, pistonFn, {dirt: 0}), env); yield;
    { const m = makeMap(RES, .92, .92, cradleFn, {dirt: .2}); P.cradle = shade(m, env); P.cradleLit = lamplight(m, LIVE1, {at: [0, 0], up: .35, reach: .3, power: 1.6}); P.cradleDrop = shadeOf(m, .8); } P.die = shade(makeMap(RES, .4, .4, dieFn, {dirt: 0}), env); P.dieLit = dieLit(); P.ballBack = ballBack(); P.ballGlass = ballGlass(); yield;
    P.dropIcon = paint(RES, .5, .5, (x, y) => { const w = y > -.02 ? Math.sqrt(Math.max(0, .0144 - (y - .04) ** 2)) : .104 * clamp((y + .2) / .18) ** 1.25, e = Math.abs(x) - w, hi = bell((x + .045) / .02) * bell((y - .04) / .05), k = clamp(1 - Math.abs(x) / .13); return [lerp(20, 150, k) + 100 * hi, lerp(110, 215, k) + 40 * hi, 255, y < -.2 || y > .16 ? 0 : sstep(.008, -.008, e)]; });
  },
  *fit({W, H, D, n, cs}) {
    const F = this.fitted, size = W + 'x' + H;
    if (this.wallFor !== size) {
      const side = W > H, S = Math.min(W, H * .62), fx = side ? .13 : .5, fy = side ? .42 : .235; this.focus = [fx, fy, S]; const b = wall(W, H, fx, fy, S); yield;
      this.dark = soften(shade(b.m, env, {sun: .5, amb: .1}).c, 4); yield; this.bright = soften(lamplight(b.m, [.16, .62, 1.9], {at: b.at, up: .7, reach: S * .0085, power: 1.9}).c, 4); yield; this.wallFor = size; this.tintFor = null;
    }
    const res = Math.min(RES, cs * D), key = n + ',' + res; if (this.caseKey !== key) { const m = makeMap(res, n + 1.44, n + 1.06, caseFn(n, res), {dirt: .2}); yield; this.caseC = shade(m, env); this.caseKey = key; } F.box = this.caseC; yield;
    const U = 40, w = (W - 12) / U, h = 52 / U, slot = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .12, .12), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .1), sdBox(x, y - .2, 1.05, .27, .1), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .1));
    F.gauge = shade(makeMap(U * D, w, h, (x, y, o) => { const e = sdBox(x, y, w / 2 - .03, h / 2 - .03, .3), s = slot(x, y); o.a = .5 - e * U * D; if (o.a <= 0) return; o.h = dome(e, .1, .14); chrome(o, .075, .16); if (s < .05) { o.h = .14 + dome(s - .05, .05, .045); chrome(o, .24, .16); } if (s < 0) { o.h = .16 - .1 * clamp(-s / .05); chrome(o, .015, .14); } }, {dirt: .2}), env); this.U = U; yield;
  },

  ground(g, {W, H, D, depth, now, still, sinceCrack}) {
    const step = Math.round(depth * 24), key = this.wallFor + step, [fx, fy, S] = this.focus, t = still ? 3 : now;
    if (this.tintFor !== key) {   // deep blue at first, violet by grid 13
      this.tintFor = key; const d = step / 24, hue = lerp(214, 266, d), tint = c => { const o = canvasOf(c.width, c.height), x = o.getContext('2d'); x.drawImage(c, 0, 0); if (d > 0) { x.globalCompositeOperation = 'hue'; x.fillStyle = `hsl(${hue},80%,50%)`; x.globalAlpha = Math.min(1, d * 1.6); x.fillRect(0, 0, o.width, o.height); } return o; };
      this.backC = tint(this.dark); this.litC = tint(this.bright); this.sweep ||= canvasOf(1, 1); if (this.sweep.width !== this.litC.width || this.sweep.height !== this.litC.height) { this.sweep.width = this.litC.width; this.sweep.height = this.litC.height; } this.fog = d < .5 ? [40, 120, 255] : [Math.round(lerp(60, 120, d * 2 - 1)), Math.round(lerp(104, 74, d * 2 - 1)), 255];
    }
    const x = W * fx, y = H * fy, blaze = still ? 0 : clamp(1 - sinceCrack / 2.4), breath = .5 + .5 * Math.sin(t * .7); g.drawImage(this.backC, 0, 0, W, H);
    // ripples of light run outwards over the hoses: the lit picture shows only where a wave is
    const c = this.sweep, q = c.getContext('2d'), k = c.width / W, far = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)), f = q.createRadialGradient(x * k, y * k, 0, x * k, y * k, far * k), L = 1 / 40;
    for (let i = 0; i <= 40; i++) { const r = i * L, ph = r * 5.2 - t * .2, wave = Math.max(0, Math.sin(mod(ph) * Math.PI) ** 8) * (1 - .45 * r), boom = blaze > 0 ? bell((r - (1 - blaze) * 1.7) / .13) * blaze ** .5 * 1.4 : 0, near = .5 * Math.exp(-r * 7); f.addColorStop(r, `rgba(255,255,255,${clamp(.1 + near * (.85 + .15 * breath) + wave + boom)})`); }
    q.globalCompositeOperation = 'copy'; q.drawImage(this.litC, 0, 0); q.globalCompositeOperation = 'destination-in'; q.fillStyle = f; q.fillRect(0, 0, c.width, c.height);
    g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(c, 0, 0, W, H); glow(g, x, y, S * (.5 + .04 * breath), this.fog, .3 + .4 * blaze); glow(g, x, y, S * (.19 + .02 * breath + .12 * blaze), [90, 180, 255], .6); glow(g, x, y, S * (.075 + .06 * blaze), [225, 244, 255], .7);
    for (let i = 0; i < 26; i++) { const p = .035 + .05 * hash(i, 1, 91) + .3 * blaze * hash(i, 5, 91), u = mod(t * p + hash(i, 2, 91)), a = hash(i, 3, 91) * TAU + u * (hash(i, 4, 91) - .5), r = S * (.06 + 1.1 * u); glow(g, x + Math.cos(a) * r, y + Math.sin(a) * r, 1.6 + 5 * u * hash(i, 6, 91), [150, 210, 255], .75 * Math.sin(u * Math.PI)); }
    g.restore();
  },

  still(g, {X, Y, cs, n, x0, y0, tiles, links}) {
    const P = this.pic, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
    g.save(); g.shadowColor = 'rgba(0,2,10,.95)'; g.shadowBlur = cs * .6 * D; g.shadowOffsetY = cs * .16 * D; g.fillStyle = '#02060e'; g.beginPath(); g.roundRect(cx - (n / 2 + .5) * cs, cy - (n / 2 + .3) * cs, (n + 1) * cs, (n + .6) * cs, cs * .2); g.fill(); g.restore();
    put(g, this.fitted.box, cx, cy, cs); tiles.forEach((t, i) => put(g, t.kind ? P.tank[t.v < .5 ? 0 : 1] : P.housing, X(i), Y(i), cs, {scale: 1.012}));
    tiles.forEach((t, i) => { if (t.kind && !t.busy) this.hose(g, t, X(i), Y(i), cs); });
    for (const l of links) this.sleeve(g, l, x0 + l.x * cs, y0 + l.y * cs, cs);
    g.save(); g.font = `600 ${cs * .16}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(176,214,255,.92)'; g.shadowColor = '#2f86ff'; g.shadowBlur = cs * .12 * D; g.fillText('ONO-SENDAI'.split('').join('\u2009\u2009'), cx, y0 - .27 * cs); g.restore();
  },
  hose(g, t, x, y, cs, o = {}) { const q = t.rot % 4, rot = q * Math.PI / 2; put(g, this.pic.drop[t.kind], x + cs * .02, y + cs * .045, cs, {rot, ...o}); put(g, this.pic.hose[t.kind][q], x, y, cs, {rot, ...o}); },
  sleeve(g, l, x, y, cs, lit = 0) {   // it slides shut over the two nuts
    if (l.shut <= 0) return; const u = l.shut * l.shut * (3 - 2 * l.shut), o = {rot: l.across ? 0 : Math.PI / 2, a: Math.min(1, u * 1.5), scale: lerp(1.35, 1, u)}, P = this.pic; if (!lit) { put(g, P.sleeveDrop, x + cs * .015, y + cs * .03, cs, o); put(g, P.sleeve[l.across ? 0 : 1], x, y, cs, o); } else put(g, P.sleeveLit, x, y, cs, {...o, a: u * lit});
  },
  /* A point on the way through a tile, f 0..1, even steps; dx, dy its direction. */
  way(from, b, straight, f) {
    const key = from + ',' + b + straight; let w = (this.ways ||= new Map()).get(key); if (!w) { const p = curve(from, b, straight ? 0 : BEND), L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.ways.set(key, w = {p, L}); }
    const {p, L} = w, d = f * L[L.length - 1]; let i = 1; while (i < L.length - 1 && L[i] < d) i++; const A = p[i - 1], B = p[i], q = (d - L[i - 1]) / (L[i] - L[i - 1]), m = L[i] - L[i - 1]; return [lerp(A[0], B[0], q), lerp(A[1], B[1], q), (B[0] - A[0]) / m, (B[1] - A[1]) / m];
  },

  live(g, v, dt) {
    const {X, Y, cs, n, x0, y0, tiles, links, s, now, still, coreGlow, sinceLost, sinceCrack} = v, P = this.pic, jx = x0 - .36 * cs, jy = y0 + (s.grid.r0 + .5) * cs, vx = x0 + (n + .36) * cs, vy = y0 + (s.grid.r1 + .5) * cs;
    const dying = s.end ? clamp(1 - sinceLost / 1.3) ** 1.5 : 1, surge = still ? 0 : clamp(1 - sinceCrack / 1.5), add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
    const heat = tiles.map(t => t.kind && !t.busy ? t.lit * dying : 0), beat = still ? .5 : .5 + .5 * Math.sin(now * 3.2);
    tiles.forEach((t, i) => { const a = heat[i]; if (a <= 0) return; const q = t.rot % 4; put(g, P.lamp[t.kind + (t.v < .5 ? 0 : 1)][q], X(i), Y(i), cs, {a: a * (.88 + .12 * beat), add: true}); put(g, P.spill[t.kind], X(i), Y(i), cs, {rot: q * Math.PI / 2, a: a * (.7 + .3 * surge), add: true}); });
    // the liquid: a full tile is a picture, the one being filled is drawn as far as the liquid has come
    tiles.forEach((t, i) => { const o = v.lit.get(i); if (heat[i] > 0 && (!o || o.p >= 1 || o.p <= 0)) put(g, P.lit[t.kind], X(i), Y(i), cs, {rot: t.rot % 4 * Math.PI / 2, a: heat[i]}); });
    this.filling(g, v, dying);
    for (const l of links) { const a = Math.min(l.a < 0 ? 1 : heat[l.a], l.b < 0 ? 1 : heat[l.b]) * (l.b < 0 || l.a < 0 ? dying : 1); if (a > 0) { this.sleeve(g, l, x0 + l.x * cs, y0 + l.y * cs, cs, a); add(() => glow(g, x0 + l.x * cs, y0 + l.y * cs, cs * .26, LIVE, .4 * a * l.shut)); } }
    this.flow(g, v, dying, surge); this.pump(g, v, jx, jy, dying, surge); this.core(g, v, vx, vy, dying, surge); this.impeller(g, v);
    tiles.forEach((t, i) => { if (t.busy) this.sunk(g, t, X(i), Y(i), cs, i, still); });
    if (!still) tiles.forEach((t, i) => {
      if (!t.kind || t.busy) return; const u = (now - t.at) / .45, x = X(i), y = Y(i);
      if (u >= 0 && u < 1) { put(g, P.ripple, x, y, cs, {a: .55 * (1 - u) ** 1.4, scale: .55 + .5 * u}); add(() => { for (const b of sides(s.grid.cells[i].m)) glow(g, x + SIDE[b][0] * .88 * cs, y + SIDE[b][1] * .88 * cs, cs * (.12 + .12 * u), LIVE, .7 * (1 - u) ** 1.6); }); }   // up again: it couples
      const w = (sinceCrack - Math.hypot(x - vx, y - vy) / cs / (n + 1) * .9) / .6; if (sinceCrack >= 0 && w > 0 && w < 1) { put(g, P.ripple, x, y, cs, {a: .6 * Math.sin(w * Math.PI), scale: .45 + .6 * w}); add(() => glow(g, x, y, cs * .7, LIVE, .5 * Math.sin(w * Math.PI))); }   // the core cracks: a wave through every tank
    });
    this.frozen(g, v);
    if (!still) { const y = y0 + (n + .275) * cs, w = n * cs - .8 * cs; for (let k = 0; k < 9; k++) { const u = mod(now * (.03 + .02 * hash(k, 1, 95)) + k / 9); put(g, P.bubble, x0 + .4 * cs + u * w, y + (hash(k, 2, 95) - .5) * cs * .05, cs, {scale: .16 + .2 * hash(k, 3, 95), a: .75 * Math.sin(u * Math.PI) ** .5}); } }
  },
  /* A hose on its way: down, fading and going soft; round; up again. */
  sunk(g, t, x, y, cs, i, still) {
    const P = this.pic, h = sstep(0, 1, t.lift), q = t.rot % 4, p = turning(t.part), rot = (q + p) * Math.PI / 2, scale = 1 - .32 * h, dy = cs * .02 * h, up = !t.owed, sharp = clamp(1 - h * 1.15);
    g.save(); g.beginPath(); g.roundRect(x - cs * .56, y - cs * .56, cs * 1.12, cs * 1.12, cs * .1); g.clip();
    put(g, P.drop[t.kind], x + cs * .02, y + cs * .045, cs, {rot, scale, a: 1 - h}); put(g, P.deep[t.kind], x, y + dy, cs, {rot, scale, a: .85 * sstep(0, .5, h)}); if (sharp > 0) { put(g, P.hose[t.kind][q], x, y + dy, cs, {rot, scale, a: sharp}); }
    put(g, P.skin, x, y, cs, {a: .8 * h}); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * .5, BLUE, .14 * h); g.restore();
    if (!still) {   // rings where it went under, others as it breaks the surface; bubbles while it is down
      const w = up ? 1 - t.lift : t.lift; put(g, P.ripple, x, y, cs, {a: .8 * Math.sin(clamp(w) * Math.PI) + (t.part > 0 ? .3 : 0), scale: t.part > 0 ? .5 + .5 * t.part : .35 + .6 * w}); if (t.part > 0) put(g, P.ripple, x, y, cs, {a: .5 * Math.sin(t.part * Math.PI), scale: .15 + .5 * t.part});
      for (let k = 0; k < 7; k++) { const a = hash(k, i, 97) * TAU + p, r = (.1 + .26 * hash(k, i, 98)) * cs, f = mod(t.part + t.lift * .5 + k / 7); put(g, P.bubble, x + Math.cos(a) * r, y + Math.sin(a) * r - f * cs * .06, cs, {scale: .2 + .5 * f * hash(k, i, 99), a: h * Math.sin(f * Math.PI)}); }
    }
    g.restore();
  },
  /* The front of the liquid, running into an empty hose. */
  filling(g, {X, Y, cs, lit, tiles}, dying) {
    g.save(); g.lineCap = 'butt'; g.lineJoin = 'round';
    for (const [i, o] of lit) {
      if (o.p <= 0 || o.p >= 1 || tiles[i].busy) continue; const outs = sides(o.m).filter(b => b !== o.from), T3 = outs.length > 1;
      for (const b of outs) { g.beginPath(); for (let k = 0; k <= 10; k++) { const [x, y] = this.way(o.from, b, T3, .12 + .76 * o.p * k / 10); g[k ? 'lineTo' : 'moveTo'](X(i) + x * cs, Y(i) + y * cs); } for (const [w, c, a] of [[.17, '#0a58ff', .9], [.12, '#46b4ff', .9], [.06, '#eafaff', 1]]) { g.strokeStyle = c; g.globalAlpha = a * dying; g.lineWidth = w * cs; g.stroke(); } g.globalAlpha = 1; const [x, y] = this.way(o.from, b, T3, .12 + .76 * o.p); g.globalCompositeOperation = 'lighter'; glow(g, X(i) + x * cs, Y(i) + y * cs, cs * .27, PALE, .8 * dying); g.globalCompositeOperation = 'source-over'; }
    }
    g.restore();
  },
  /* What shows the liquid moving: darker swirls and bubbles carried along, hidden while they pass under a nut. */
  flow(g, v, dying, surge) {
    if (dying <= 0) return; const {X, Y, cs, lit, tiles, still} = v, now = still ? 1 : v.now, order = new Map(), P = this.pic, speed = surge > 0 ? 6.5 : 2.6;
    for (const [i, o] of lit) {
      const k = o.parent >= 0 ? order.get(o.parent) + 1 : 0; order.set(i, k); if (o.p < 1 || tiles[i].busy) continue; const outs = sides(o.m).filter(b => b !== o.from), T3 = outs.length > 1;
      outs.forEach((b, w) => { for (let q = 0; q < 5; q++) {
        const u = now * speed * .5 + q / 5 - k * .5, f = mod(u), id = Math.floor(u) * 7 + q, vis = sstep(.13, .2, f) * sstep(.87, .8, f) * (T3 && w && f < .5 ? 0 : 1) * dying; if (vis <= 0) continue; const [x, y, dx, dy] = this.way(o.from, b, T3, f), off = (hash(id, k, 101) - .5) * .085, r = hash(id, k, 102), px = X(i) + (x - dy * off) * cs, py = Y(i) + (y + dx * off) * cs;
        if (q % 2) glow(g, px, py, cs * .1, [0, 84, 230], .75 * vis); put(g, P.bubble, px, py, cs, {scale: .2 + .3 * r, a: vis});
      } });
    }
  },
  /* The start: a glass barrel, its piston pressing the liquid out. */
  pump(g, {cs, now, still, sinceLost, s}, x, y, dying, surge) {
    const P = this.pic, u = mod(now * (.8 + (surge > 0 ? 1.2 : 0))), push = still || s.end ? .5 : u < .72 ? sstep(0, .72, u) : 1 - sstep(.72, 1, u), py = y + lerp(-STROKE + .03, -.05, push) * cs, w = BARREL * cs;
    put(g, P.barrelDrop, x + cs * .02, y + cs * .05, cs); g.save(); g.fillStyle = '#020a1a'; g.fillRect(x - w, y - .29 * cs, 2 * w, .58 * cs); const f = g.createLinearGradient(x - w, 0, x + w, 0); for (const [k, c] of [[0, '#0648d8'], [.25, '#3aa8ff'], [.5, '#e2f7ff'], [.75, '#3aa8ff'], [1, '#0648d8']]) f.addColorStop(k, c); g.globalAlpha = .2 + .8 * dying; g.fillStyle = f; g.fillRect(x - w, py, 2 * w, y + .29 * cs - py); g.restore();
    if (!still) for (let k = 0; k < 5; k++) { const f = mod(now * (.35 + .2 * hash(k, 1, 111)) + k / 5), by = y + .26 * cs - f * (y + .2 * cs - py); put(g, P.bubble, x + (hash(k, 2, 111) - .5) * w * 1.3, by, cs, {scale: .2 + .25 * hash(k, 3, 111), a: dying * Math.sin(f * Math.PI)}); }
    put(g, P.piston, x, py, cs); put(g, P.barrelGlass, x, y, cs); put(g, P.barrel, x, y, cs); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y + .1 * cs, cs * .5, LIVE, (.2 + .16 * Math.sin(push * Math.PI)) * dying); g.restore();
  },
  /* The finish: a core asleep in a glass sphere of dark liquid. The line wakes it. */
  core(g, {cs, now, still, coreGlow, sinceCrack}, x, y, dying, surge) {
    const P = this.pic, on = coreGlow * dying, t = still ? 0 : now, rot = t * (.25 + .9 * on), sc = 1 + .05 * on * Math.sin(t * 7) + .3 * (still ? 0 : Math.sin(clamp(sinceCrack / .5) * Math.PI)), bob = still ? 0 : .012 * cs * Math.sin(t * 1.3);
    put(g, P.cradleDrop, x + cs * .02, y + cs * .05, cs); put(g, P.ballBack, x, y, cs); const add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); }; add(() => glow(g, x, y, cs * .3, on > 0 ? LIVE : BLUE, .3 + .5 * on));
    put(g, P.die, x, y + bob, cs, {rot, scale: sc}); if (on > 0) put(g, P.dieLit, x, y + bob, cs, {rot, scale: sc, a: on});
    if (!still) for (let k = 0; k < 6; k++) { const f = mod(t * (.25 + .5 * on) + k / 6), a = k * 2.4 + t * .8, r = (.17 + .07 * hash(k, 1, 121)) * cs; put(g, P.bubble, x + Math.cos(a) * r, y + Math.sin(a) * r, cs, {scale: .14 + .2 * hash(k, 2, 121), a: (.35 + .65 * on) * Math.sin(f * Math.PI)}); }
    add(() => { glow(g, x, y, cs * .24, PALE, .5 * on); }); put(g, P.ballGlass, x, y, cs); put(g, P.cradle, x, y, cs); if (on > 0) put(g, P.cradleLit, x, y, cs, {a: on, add: true}); add(() => { glow(g, x, y, cs * (.85 + .6 * surge), LIVE, .42 * on + .3 * surge); if (surge > 0) glow(g, x, y, cs * .5, PALE, .8 * surge ** 2); });
  },
  /* Black ICE: the impeller idles; arming it races and the red light swells; killing, it floods. */
  impeller(g, v) {
    const {tiles, X, Y, cs, s, now, still, sinceArmed, sinceLost} = v, P = this.pic, arming = s.arming > 0, power = arming ? 1 - sec(s.arming) / T.blackArm : 0, lost = s.end ? clamp(sinceLost / .2) : 0, jolt = clamp(1 - sinceArmed / .4), dt = Math.min(.05, now - (this.last ?? now)); this.last = now; if (!still) this.spin = mod((this.spin || 0) + dt * (1.5 + (arming ? 6 + 9 * power : 0) + 14 * lost * clamp(1.6 - sinceLost)), TAU);
    tiles.forEach((t, i) => {
      if (t.kind) return; const x = X(i), y = Y(i), a = still ? .2 : mod(this.spin + i, TAU), st = TAU / VANES / STEPS, k = Math.floor(a / st), beat = still ? .5 : .5 + .5 * Math.sin(now * (arming ? 13 : 1.9) + i), hot = .5 + .18 * beat + .35 * power + .3 * jolt + lost;
      g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * .3, RED, .4 * hot); g.restore(); put(g, P.vanes[k % STEPS], x, y, cs, {rot: a - (k % STEPS) * st}); put(g, P.port, x, y, cs); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * (.62 + .5 * lost), [200, 0, 6], .36 * hot); if (arming || lost) glow(g, x, y, cs * .26, RED, .4 * (power * beat + lost)); g.restore();
    });
  },
  /* Locked ICE: the crystals grow in, crack while held, and break away one by one. */
  frozen(g, v) {
    const {tiles, X, Y, cs, s, now, still} = v, P = this.pic;
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), held = v.held(i);
      if (s.grid.cells[i].lock) { const u = still ? 1 : clamp((now - t.lockAt) / .4), k = u * u * (3 - 2 * u), j = held && !still ? (hash(Math.floor(now * 40), i, 1) - .5) * cs * .03 * held : 0; put(g, P.rime, x, y, cs, {a: k}); for (let q = 0; q < 4; q++) { const rot = q * Math.PI / 2, o = cs * .3 * (1 - k), a = rot + Math.PI * 1.25, px = x + j + Math.cos(a) * o, py = y + Math.sin(a) * o; put(g, P.spikeDrop, px + cs * .015, py + cs * .03, cs, {rot, a: k}); put(g, P.spikes[q], px, py, cs, {rot, a: k}); } if (held > 0) put(g, P.crack, x + j, y, cs, {a: sstep(0, .75, held)}); }
      else if (!still && now - t.brokeAt < .6) { const u = (now - t.brokeAt) / .6, k = 1 - (1 - u) ** 2; put(g, P.rime, x, y, cs, {a: (1 - u) ** 3}); for (let q = 0; q < 4; q++) P.shard.forEach((p, c) => { const a = q * Math.PI / 2 + Math.PI * 1.25 + (SPIKES[c][2] - .785) * .9, d = cs * k * (.2 + .5 * hash(c, q, 71)); put(g, p, x + Math.cos(a) * d, y + Math.sin(a) * d + cs * .25 * u * u, cs, {a: (1 - u) ** 1.1, rot: q * Math.PI / 2 + (hash(c, q, 72) - .5) * 1.2 * k, scale: 1 - .2 * u}); }); }
      if (held > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const c = s.breakers ? [120, 205, 255] : [235, 235, 235]; for (let k = 0; k < 24; k++) { const f = clamp(held * 24 - k), a = -Math.PI / 2 + (k + .5) * TAU / 24; glow(g, x + Math.cos(a) * cs * .7, y + Math.sin(a) * cs * .7, cs * (.08 + .05 * f), c, .22 + .78 * f); } g.restore(); }
    });
  },

  hud(g, {W, s, y0, n, cs, words, now, still}) {
    const cx = W / 2, left = sec(s.clock), low = left <= T.beatFrom, U = this.U, w = W - 12 - .84 * U - 10, x = cx - w / 2, y = 32 - .37 * U, P = this.pic; put(g, this.fitted.gauge, cx, 32, U);
    const len = Math.max(10, w * left / T.clockMax), k = low && !still ? .7 + .3 * Math.sin(now * 9) : 1, bar = low ? ['#5a2800', '#ff9a2a', '#ffe0a8', '#a04c00'] : ['#04225e', '#2f7fe0', '#9fd2ff', '#0a3c96'];   // amber when low: nothing else here is
    g.save(); const f = g.createLinearGradient(0, y - 4.5, 0, y + 4.5); f.addColorStop(0, bar[1]); f.addColorStop(.28, bar[2]); f.addColorStop(.5, bar[1]); f.addColorStop(1, bar[0]); g.globalAlpha = k; g.fillStyle = f; g.beginPath(); g.roundRect(x, y - 4, len, 8, 4); g.fill(); g.restore();
    if (!still) for (let b = 0; b < 8; b++) { const u = mod(now * (.05 + .04 * hash(b, 1, 131)) + b / 8); if (u * w < len - 5) put(g, P.bubble, x + 3 + u * w, y + (hash(b, 2, 131) - .5) * 3, 20, {scale: .5 + .6 * hash(b, 3, 131), a: .9}); }
    g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x + len - 4, y, 12, low ? [255, 170, 70] : LIVE, .6 * k); g.restore();
    const say = (t, x, y, size, c, halo = '#000', wt = 600) => { g.save(); g.font = `${wt} ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.shadowColor = halo; g.shadowBlur = 7 * D; g.fillText(t, x, y); g.restore(); }, ty = 32 + .2 * U + 1;
    say(Math.ceil(left) + ' s', 6 + 1.12 * U, ty, 18, low ? '#ffc070' : '#d2ebff', low ? '#c06000' : '#1c70e0'); say('GRID ' + s.grid.number, cx, ty, 15, '#b8d6f6'); for (let i = 0; i < T.breakersMax; i++) put(g, P.dropIcon, W - 6 - 1.12 * U + (i - 1) * 18, ty, 44, {a: i < s.breakers ? 1 : .2});
    const my = y0 + (n + .5) * cs + 20, tell = (t, y, size, c) => { say(t, cx, y, size, c, '#000', 700); say(t, cx, y, size, c, '#000', 700); };
    if (s.end) { tell('BURNED BY BLACK ICE', my, 17, '#ff7a80'); tell('Tap to try this grid again', my + 21, 14, '#dcecff'); } else if (s.mode === 'card') tell(words, my, 18, '#d8f1ff'); else if (s.arming > 0) tell('BLACK ICE ARMING', my, 16, '#ff6a72');
  },

  landed() {},
  joined(l, {x0, y0, cs, lit}) { if (lit.has(l.a) && lit.has(l.b) || l.a === -1 && lit.has(l.b)) spray(x0 + l.x * cs, y0 + l.y * cs, 6, {speed: 70, col: [120, 200, 255], life: .35, size: .9, fall: 120}); },
  crept(i, {X, Y, cs}) { spray(X(i), Y(i), 8, {speed: 60, col: [200, 230, 255], life: .4, fall: 40}); },
  broke(i, {X, Y, cs}) { spray(X(i), Y(i), 22, {speed: 180, col: [200, 230, 255], life: .5, fall: 300}); },
  cracked({x0, y0, n, cs, s}) { spray(x0 + (n + .36) * cs, y0 + (s.grid.r1 + .5) * cs, 30, {speed: 230, col: [130, 205, 255], life: .8, fall: 160}); },
  burned({tiles, X, Y}) { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 40, {speed: 240, col: [255, 30, 34], life: .8, size: 1.3, fall: 200}); }); },
};
