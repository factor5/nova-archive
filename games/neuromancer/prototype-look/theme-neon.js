/* PROTOTYPE, throwaway. Theme "Neon city": small dark modules full of chips, vents and lamps on pistons, glass neon tubes in metal
   collars, magenta gas when live, a jack socket and a data vault, a night city over water behind. See engine.js for the kit. */
const RES = 200, BEND = .5, MAG = [255, 24, 150], MAG1 = [1.5, .05, .72], PALE = [255, 214, 240], CYAN = [60, 214, 255], AMBER = [255, 176, 80], RED = [255, 30, 26];
const MONO = 'ui-monospace,"Roboto Mono",Menlo,monospace';
/* The street as metal sees it: a cold sign above, cyan on the left, violet on the right. */
function env(rx, ry, ro, out) {
  const w = .08 + ro * .42, k = 1 - .5 * ro, a = (ry + .48 + rx * .16) / w, b = (rx + .62) / (w * 1.1), c = (rx - .6) / (w * 1.2), base = .05 + .13 * clamp(.4 - ry * .7);
  const A = a < 3 && a > -3 ? 1.75 * k * Math.exp(-a * a) : 0, B = b < 3 && b > -3 ? .75 * k * Math.exp(-b * b) : 0, C = c < 3 && c > -3 ? .8 * k * Math.exp(-c * c) : 0;
  out[0] = base * .95 + A * .95 + B * .1 + C * 1.0; out[1] = base + A * 1.12 + B * .85 + C * .3; out[2] = base * 1.45 + A * 1.35 + B * 1.15 + C * 1.3;
}
const col = (o, r, g, b, m, ro) => { o.r = r; o.g = g; o.b = b; o.m = m; o.ro = ro; o.p = 0; };
const alloy = (o, l = .16, ro = .36) => col(o, l, l, l * 1.2, 1, ro);
const lampOn = (o, c, k = 1) => { o.er = c[0] / 255 * k; o.eg = c[1] / 255 * k; o.eb = c[2] / 255 * k; };
function screw(o, x, y, cx, cy, r, base) {
  const u = x - cx, v = y - cy, d = Math.hypot(u, v); if (d > r * 1.35) return; if (d > r) { o.h -= .012; return; }
  o.h = base + rise(d - r, r * .5, .008); alloy(o, .24, .34); if (Math.abs(u + v) < r * .22 && d < r * .75) o.h -= .012;
}
function chip(o, x, y, cx, cy, hw, hh, base) {   // black epoxy, silver legs along the long sides
  const u = x - cx, v = y - cy, e = sdBox(u, v, hw, hh, .008), legs = sdBox(u, v, hw + .024, hh - .012);
  if (e > 0 && legs < 0) { if (((v / .034) % 1 + 1) % 1 > .5) { o.h = base + .014 - .5 * e; col(o, .5, .5, .54, 1, .3); } return; }
  if (e > 0) return; o.h = base + rise(e, .012, .042); col(o, .018, .018, .026, 0, .3); if (Math.hypot(u + hw - .03, v + hh - .03) < .011) o.h -= .01;
  if (Math.abs(u) < hw - .035 && Math.abs(v) < hh * .32) { const t = ((v + 1) / .03) % 1; if (t < .4 && hash(Math.floor(u * 90), Math.floor((v + 1) / .03), 6) > .25) col(o, .22, .24, .3, 0, .6); }
}
function can(o, x, y, cx, cy, r, base) { const d = Math.hypot(x - cx, y - cy); if (d > r) return; o.h = base + rise(d - r, .01, .055); alloy(o, .42, .25); if (d < r * .7) { o.h -= .006; if (x - cx < -r * .25) col(o, .02, .05, .09, 0, .4); } }
function led(o, x, y, cx, cy, c, r = .019) { const d = Math.hypot(x - cx, y - cy); if (d > r * 1.7) return; if (d > r) { o.h += .008; alloy(o, .2, .3); return; } o.h += .012; col(o, c[0] / 900, c[1] / 900, c[2] / 900, 0, .2); lampOn(o, c, .75 * (1.1 - d / r * .6)); }

/* ---- a module ---- */
const LED = {I: [.3, .3], L: [-.31, -.29], T: [-.29, .32]};
function moduleFn(kind, board, only) {
  return (x, y, o) => {
    const e = sdBox(x, y, .472, .472, .1), d = wireD(kind, x, y, BEND); o.pd = d; o.a = .5 - e * RES; if (o.a <= 0) return; let collar = false;
    o.h = rise(e, .034, .1); alloy(o, board ? .085 : .13, .36); o.h += .0009 * noise(x * 130, y * 6, 3);
    const p = sdBox(x, y, .405, .405, .065), base = .084;
    if (Math.abs(p) < .007) o.h -= .012;
    if (p < 0 && d > .132) {
      o.h = .1 - .016 * clamp(-p / .01);
      if (board) {   // a circuit board, its tracks running beside the tube
        col(o, .008, .062, .078, 0, .32); const q = (d - .14) / .026, f = q % 1, n = Math.floor(q), along = Math.atan2(y, x) * 3 + n * 1.7;
        if (n < 7 && f > .36 && f < .7 && Math.sin(along) > -.72) { o.h += .003; col(o, .42, .27, .09, 1, .35); }
      } else { col(o, .1, .072, .17, 1, .42); o.h += .001 * noise(x * 5, y * 160, 4); }
      if (kind !== 'L') {
        if (board) { chip(o, x, y, -.275, -.02, .078, .17, base); if (kind === 'I') { can(o, x, y, .215, -.29, .034, base); can(o, x, y, .215, -.2, .034, base); chip(o, x, y, .28, .06, .06, .1, base); can(o, x, y, .33, -.25, .034, base); } }
        else for (const s of kind === 'I' ? [-1, 1] : [-1]) { const u = x - s * .275, v = y - (s > 0 ? -.06 : -.02), b = sdBox(u, v, .1, s > 0 ? .2 : .25, .02); if (b < 0) { const f = Math.abs(((v / .05) % 1 + 1) % 1 - .5); o.h = f < .24 ? .125 : .03; f < .24 ? alloy(o, .17, .3) : col(o, .008, .008, .014, 0, .8); } }
      } else if (board) { chip(o, x, y, -.14, .15, .15, .16, base); can(o, x, y, -.33, -.08, .032, base); can(o, x, y, .12, .33, .032, base); can(o, x, y, .21, .33, .032, base); }
      else {   // a small fan behind a ring
        const u = x + .13, v = y - .13, r = Math.hypot(u, v), a = Math.atan2(v, u); if (r < .222) { o.h = .1 + rise(r - .222, .014, .022); alloy(o, .16, .3); }
        if (r < .19) { const f = ((a / TAU * 7 + r * 2.4) % 1 + 1) % 1; o.h = .03 + .045 * f; col(o, .06, .055, .09, 1, .4); if (f < .12) { o.h = .01; col(o, .004, .004, .008, 0, .9); } } if (r < .06) { o.h = .1 + rise(r - .06, .02, .018); alloy(o, .2, .26); }
      }
      if (kind === 'L') screw(o, x, y, .345, -.345, .026, base); if (kind === 'T') { screw(o, x, y, .31, -.31, .028, base); if (board) chip(o, x, y, .28, .27, .055, .06, base); else screw(o, x, y, .31, .31, .028, base); }
      led(o, x, y, ...LED[kind], CYAN); led(o, x, y, LED[kind][0] + (kind === 'I' ? -.075 : .075), LED[kind][1], AMBER, .012);
    }
    if (d <= .132) {   // the trough: a dark mirror behind the glass
      o.h = d > .108 ? Math.max(.1, .1 + .012 * clamp((.132 - d) / .008)) * clamp(-e / .03) : .1 - .072 * clamp((.108 - d) / .035); alloy(o, d > .108 ? .2 : .07, d > .108 ? .28 : .22);
      if (d < .054) { o.h = .04 + 1.15 * Math.sqrt(.054 ** 2 - d * d); col(o, .40, .36, .50, 0, .1); if (d < .02) col(o, .56, .52, .66, 0, .1); }
      const along = kind === 'I' ? Math.abs(y) : kind === 'L' ? Math.abs(x + y) * .707 : 9;
      if (along < .042 && d < .072) { o.h = .05 + 1.15 * Math.sqrt(.072 ** 2 - d * d); alloy(o, .26, .26); if (Math.abs(along - .022) < .006) o.h -= .012; collar = true; }
      if (kind === 'T') { const c = Math.hypot(x, y); if (c < .098) { o.h = .05 + .9 * Math.sqrt(.098 ** 2 - c * c); alloy(o, .24, .25); collar = true; if (c > .062 && c < .07) o.h -= .014; if (c < .044) { col(o, .52, .47, .6, 0, .1); collar = false; } } }
      if (e > -.092 && d < .08) { o.h = .045 + 1.1 * Math.sqrt(.08 ** 2 - d * d); const t = -e; alloy(o, .27, .26); if (Math.abs(t - .03) < .007 || Math.abs(t - .06) < .007) { o.h -= .014; alloy(o, .1, .4); } collar = true; }
    }
    if (only && !collar) o.a = 0;
  };
}
/* Under a module: a well with the piston, a ring lamp round it and gold pins. */
function wellFn(x, y, o) {
  const ax = Math.abs(x), ay = Math.abs(y), r = Math.hypot(x, y), e = sdBox(x, y, .485, .485, .1); alloy(o, .06, .5); o.h = .02;
  if (e > 0) { o.h = .05; if (Math.hypot(ax - .5, ay - .5) < .03) { o.h = .07; alloy(o, .2, .3); } return; }
  o.h = .05 - .16 * clamp(-e / .02); if (e > -.03) return; col(o, .02, .02, .035, 1, .5);
  if (r > .3 && r < .33) { o.h += .02; col(o, .02, .1, .13, 0, .3); lampOn(o, CYAN, .5); }
  if (ax > .36 && ay < .09 || ay > .36 && ax < .09) { const t = (Math.min(ax, ay) / .045) % 1; if (t < .6) { o.h = -.05; col(o, .55, .36, .12, 1, .3); } }
  if (r < .22) { o.h = -.09 + rise(r - .22, .02, .03); alloy(o, .16, .35); } if (r < .15) { o.h = -.06 + rise(r - .15, .012, .05); alloy(o, .42, .16); } if (r < .09) { o.h = -.01 + rise(r - .09, .012, .04); alloy(o, .5, .14); }
}
function sleeveFn(x, y, o) { const r = .088, d = Math.abs(y), e = Math.max(Math.abs(x) - .062, d - r); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .06 + 1.05 * Math.sqrt(Math.max(0, r * r - d * d)) - (Math.abs(x) > .05 ? .012 : 0); col(o, .34, .26, .2, 1, .22); if (Math.abs(x) < .012) { o.h -= .012; alloy(o, .08, .3); } }

/* ---- black ICE: a sentinel ---- */
function pitFn(x, y, o) { const e = sdBox(x, y, .472, .472, .1), r = Math.hypot(x, y); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = rise(e, .034, .1); alloy(o, .05, .4); if (r < .44) { o.h = .1 - .13 * clamp((.44 - r) / .06); const t = ((Math.atan2(y, x) / TAU * 24) % 1 + 1) % 1; if (t < .12) o.h -= .02; alloy(o, .012, .6); } }
function spikesFn(x, y, o) {
  const r = Math.hypot(x, y), t = Math.atan2(y, x) / TAU * 10, k = Math.round(t), v = Math.abs(Math.sin((t - k) / 10 * TAU)) * r, long = k % 2 ? .35 : .46, w = .062 * clamp((long - r) / (long - .14)) ** .8, e = Math.max(v - w, r - long, .1 - r);
  o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .02 + 1.5 * Math.max(0, w - v) + .1 * (1 - r / long); col(o, .17, .13, .15, 1, .26); if (Math.abs(r - .29) < .008 && k % 2 === 0) o.h -= .02;
}
function headFn(x, y, o) {
  const r = Math.hypot(x, y); o.a = .5 - (r - .235) * RES; if (o.a <= 0) return; o.h = .08 + .8 * Math.sqrt(Math.max(0, .24 ** 2 - r * r)); alloy(o, .085, .24);
  const t = ((Math.atan2(y, x) / TAU * 5 + .25) % 1 + 1) % 1; if (Math.abs(t - .5) * r < .006 && r > .15) o.h -= .02; if (Math.abs(r - .19) < .004) o.h -= .01;
  if (r < .15) { o.h = .24 + rise(r - .15, .01, .014); alloy(o, .22, .25); } if (r < .128) { o.h = .16; col(o, .01, .004, .006, 0, .1); }
}

/* ---- the jack socket and the data vault ---- */
function jackFn(x, y, o) {
  const e = sdBox(x, y, .29, .5, .12), r = Math.hypot(x + .05, y); o.pd = r; o.a = .5 - e * RES; if (o.a <= 0) return; o.h = rise(e, .04, .17); alloy(o, .11, .32); const ay = Math.abs(y), i = sdBox(x, y, .235, .445, .08); if (Math.abs(i) < .007) o.h -= .014;
  if (ay > .29 && ay < .41 && Math.abs(x) < .17) { const f = ((ay / .04) % 1); if (f < .5) { o.h -= .05; col(o, .006, .006, .012, 0, .9); } }
  if (r < .235) { const h6 = sdHex(x + .05, y, .2, .26); o.h = .17 + rise(h6, .02, .05); if (h6 < 0) alloy(o, .4, .22); }
  if (r < .16) { o.h = .22 + rise(r - .16, .012, .03); col(o, .5, .36, .16, 1, .2); } if (r < .115) { o.h = .1; col(o, .02, .01, .02, 0, .2); }
  if (x > .02 && ay < .085) { o.h = .1 + 1.2 * Math.sqrt(Math.max(0, .085 ** 2 - y * y)) + .08; alloy(o, .28, .24); if (((x / .045) % 1) < .22) o.h -= .02; }
  for (const s of [-1, 1]) led(o, x, y, .17, s * .23, CYAN, .016);
}
function vaultFn(x, y, o) {
  const r = Math.hypot(x, y), a = Math.atan2(y, x), e = Math.min(r - .34, sdBox(x, y, .29, .52, .05)); o.pd = r; o.a = .5 - e * RES; if (o.a <= 0) return; o.h = rise(e, .035, .14); alloy(o, .1, .34); const ay = Math.abs(y);
  if (ay > .37 && ay < .48 && Math.abs(x) < .2) { const t = ((x + .2) / .08) % 1; if (t > .22) { o.h += .025; alloy(o, .2, .28); } }
  if (r < .325) { o.h = .15 + rise(r - .325, .025, .08); alloy(o, .34, .26); const t = ((a / TAU * 12) % 1 + 1) % 1, u = (t - .5) * TAU / 12 * r; if (Math.hypot(u, r - .285) < .021) { o.h += .02; col(o, .5, .36, .16, 1, .22); } }
  if (r < .24) { o.h = .2; col(o, .02, .08, .1, 0, .3); const t = ((a / TAU * 16) % 1 + 1) % 1; if (t > .16) lampOn(o, CYAN, .55); } if (r < .205) { o.h = .235; alloy(o, .22, .25); } if (r < .185) { o.h = .05; col(o, .004, .004, .01, 0, .2); }
  if (x < -.18 && ay < .08) { o.h = .16 + 1.1 * Math.sqrt(.08 ** 2 - y * y); alloy(o, .28, .24); if (Math.abs(x + .25) < .008) o.h -= .02; }
}
function leafFn(x, y, o) { const r = Math.hypot(x, y), e = Math.max(r - .19, y + .006 - .03 * (Math.abs(x) < .06 ? 1 : 0)); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .1 + rise(e, .012, .06); alloy(o, .3, .26); if (Math.abs(r - .12) < .006) o.h -= .015; if (y > -.05 && Math.abs(x) < .04) col(o, .5, .36, .16, 1, .22); if (y < -.06 && y > -.15 && Math.abs(((x / .036) % 1 + 1) % 1 - .5) < .16 && r < .15) o.h -= .02; }

/* The chassis: a lacquered case with cables down its sides, a sign above and a row of lamps below. */
function caseFn(n, res) {
  const g = n / 2, CAB = [[.13, .042, [.02, .16, .2], 1], [.235, .05, [.07, .035, .16], 2], [.35, .058, [.018, .018, .03], 3], [.465, .042, [.2, .1, .02], 4], [.55, .034, [.02, .16, .2], 5]];
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), i0 = sdBox(x, y, g, g); if (i0 < -.02) { o.a = 0; return; }
    const e = sdBox(x, y, g + .69, g + .5, x * y > 0 ? .32 : .06); o.a = .5 - e * res; if (o.a <= 0) return; o.h = rise(e, .05, .17); alloy(o, .1, .34); o.h += .0009 * noise(x * 4, y * 90, 5);
    if (i0 < .05) { o.h = .1 + .05 * clamp(i0 / .02); alloy(o, .17, .3); return; } if (i0 < .066) { o.h -= .03; return; }
    if (ay > g) {
      const v = ay - g; if (Math.abs(sdBox(x, v - .275, g + .1, .15, .07)) < .007) o.h -= .016;
      if (y < 0) { const s = sdBox(x, v - .275, Math.min(1.45, g * .62), .125, .1); if (s < 0) { o.h = .15 - .07 * clamp(-s / .03); col(o, .012, .012, .022, 0, .22); } const u = ax - (g - .5); if (u > 0 && u < .5 && v > .19 && v < .36) { const t = (u / .07) % 1; if (t > .45) { o.h -= .05; col(o, .006, .006, .012, 0, .9); } } }
      else { const k = Math.round(x * 4) / 4; if (ax < g - .1 && Math.abs(v - .275) < .05) { const b = sdBox(x - k, v - .275, .085, .035, .015); if (b < 0) { o.h -= .02; const on = hash(Math.round(k * 4) + 50, n, 8); col(o, .01, .02, .03, 0, .3); if (on > .45) lampOn(o, on > .88 ? AMBER : CYAN, .16 + .3 * on); } } }
    } else {
      const w = ax - g; o.h = .02; col(o, .012, .012, .022, 1, .5); if (w > .62) { o.h = .17; alloy(o, .1, .34); return; }
      for (const [at, r, c, k] of CAB) { const u = w - at - .022 * Math.sin(y * (1.3 + k * .37) + k * 2 + (x > 0 ? 2 : 0)), d = Math.abs(u); if (d < r) { const h = .03 + .02 * Math.sin(y * 1.9 + k * 1.9) + 1.2 * Math.sqrt(r * r - d * d); if (h > o.h) { o.h = h; col(o, ...c, 0, .26); } } }
      const f = Math.abs(y - Math.round(y)); if (f < .045 && w < .61 && w > .07) { o.h = .13 + rise(f - .045, .015, .03); alloy(o, .2, .3); for (const b of [.11, .57]) screw(o, w, y - Math.round(y), b, 0, .02, .16); }
    }
  };
}

/* ---- the city: four depths of towers over water, each its own picture so they can drift apart ---- */
function skyline(W, H) {
  const u = Math.max(.75, Math.min(1.5, H / 750)), sea = H * .8, out = [], lights = [];
  const DEEP = [{y: .17, v: .13, w: 34, c: [30, 40, 84], fog: .62, cell: 3, seed: 2}, {y: .22, v: .13, w: 46, c: [20, 26, 60], fog: .42, cell: 3.4, seed: 9}, {y: .17, v: .2, w: 70, c: [10, 13, 34], fog: .22, cell: 3.9, seed: 17}];
  DEEP.forEach((L, li) => {
    const c = canvasOf(W + 40, H), x = c.getContext('2d'), l = canvasOf(W + 40, H), z = l.getContext('2d'); let px = -10, k = 0;
    while (px < W + 50) {
      const r = q => hash(k, q, L.seed), w = L.w * u * (.7 + .8 * r(1)), mid = Math.abs((px + w / 2 - 20) / W - .5) * 2, gap = li === 2 ? (mid < .55 ? .34 + .1 * r(2) : .07 + L.v * r(2)) : li === 0 && mid < .3 ? .1 + .05 * r(2) : L.y + L.v * r(2), top = H * gap;
      const tiers = 1 + Math.floor(r(3) * 3), side = w * (.2 + .15 * r(4)), dir = r(5) < .5; let ty = top;
      for (let t = 0; t < tiers; t++) {
        const f = tiers === 1 ? 1 : .55 + .45 * t / (tiers - 1), tw = w * f, tx = px + (w - tw) / 2, tone = L.c, sd = side * f;
        const gr = x.createLinearGradient(tx, 0, tx + tw, 0), a = tone.map(v => Math.round(v * 1.5)), b = tone.map(v => Math.round(v * .55)), s = sd / tw;
        if (dir) { gr.addColorStop(0, rgba(b)); gr.addColorStop(s, rgba(b.map(v => v * 1.2 | 0))); gr.addColorStop(Math.min(1, s + .02), rgba(a)); gr.addColorStop(1, rgba(tone)); } else { gr.addColorStop(0, rgba(tone)); gr.addColorStop(1 - s - .02, rgba(a)); gr.addColorStop(1 - s, rgba(b.map(v => v * 1.2 | 0))); gr.addColorStop(1, rgba(b)); }
        x.fillStyle = gr; x.fillRect(tx, ty, tw, sea - ty); x.fillStyle = rgba(tone.map(v => Math.min(255, v * 2.4 | 0)), .5); x.fillRect(tx, ty, tw, 1);
        // panels and ribs, lit from the street below
        for (let i = 0, ribs = Math.floor(tw / (7 * u)); i <= ribs; i++) { x.fillStyle = i % 2 ? 'rgba(130,140,230,.07)' : 'rgba(0,0,10,.2)'; x.fillRect(tx + i * tw / ribs, ty, 1.6 * u, sea - ty); }
        const cell = L.cell * u, cols = Math.floor(tw / cell), end = t < tiers - 1 ? ty + H * .035 : sea; let row = 0;
        for (let yy = ty + cell; yy < end - 2; yy += cell * 1.35, row++) {
          if (row % 9 === 8) { x.fillStyle = rgba(b, .8); x.fillRect(tx, yy, tw, cell * .8); continue; } const floor = hash(row, k * 7 + t, L.seed + 1), dens = (floor > .88 ? .85 : .12 + .8 * noise(k * 5 + 9, yy / 26, 8) * r(6)) * lerp(1, .55, li / 2); if (floor < .12) continue;
          for (let i = 0; i < cols; i++) { if (hash(i, row + t * 99, L.seed + k * 13) > dens) continue; const xx = tx + (i + .22) * cell, shade = dir === (i * cell < sd) ? .4 : 1, h = hash(i, row, L.seed + k), q = r(7) < .55 ? [255, 206, 142] : [150, 218, 255], p = h > .93 ? [255, 120, 210] : q; z.fillStyle = rgba(p, (.25 + .6 * h) * shade * (li === 0 ? .55 : .85)); z.fillRect(xx, yy, cell * (.4 + .5 * hash(row, k, 6)), cell * .5); }
        }
        ty += H * (.018 + .03 * r(8 + t));
      }
      if (r(12) < .55) { x.fillStyle = rgba(L.c.map(v => v * 1.3 | 0)); const mh = H * (.02 + .035 * r(13)); x.fillRect(px + w / 2 - .7, top - mh, 1.5, mh); z.fillStyle = 'rgba(200,235,255,.9)'; z.fillRect(px + w / 2 - 1, top - mh - 1, 2, 2); }
      if (r(14) < (li ? .75 : .35)) {   // a sign: soft bars of light like characters on a dim board
        const hc = [[255, 40, 165], [40, 214, 255], [255, 170, 70], [150, 90, 255]][Math.floor(r(15) * 4)], sw = (5 + 6 * r(16)) * u * (1 + li * .35), sh = sw * (4 + 3 * r(17)), sx = dir ? px + w - sw * .8 : px - sw * .2, sy = Math.max(top + 8, H * (.12 + .15 * r(18)));
        const gl = z.createRadialGradient(sx + sw / 2, sy + sh / 2, 0, sx + sw / 2, sy + sh / 2, sh); gl.addColorStop(0, rgba(hc, .3)); gl.addColorStop(.4, rgba(hc, .1)); gl.addColorStop(1, rgba(hc, 0)); z.fillStyle = gl; z.fillRect(sx - sh, sy - sh, sh * 3, sh * 3);
        z.fillStyle = rgba(hc, .3); z.fillRect(sx, sy, sw, sh); z.fillStyle = rgba(hc.map(v => Math.round(lerp(v, 255, .35))), .85);
        for (let q = 0; q * sw < sh - sw * .6; q++) { const cy = sy + sw * (q + .18); for (let b = 0; b < 3; b++) if (hash(q, b, k + L.seed) > .25) z.fillRect(sx + sw * .2, cy + b * sw * .24, sw * (.35 + .28 * hash(q, b, k)), Math.max(1, sw * .1)); if (hash(q, 5, k) > .4) z.fillRect(sx + sw * (.25 + .4 * hash(q, 6, k)), cy, Math.max(1, sw * .11), sw * .6); }
      }
      px += w * (li === 2 ? 1.05 : .86 + .3 * r(19)); k++;
    }
    // haze: thick at the water, thinner up high, so each depth sinks into light
    x.globalCompositeOperation = 'source-atop'; const f = x.createLinearGradient(0, H * .1, 0, sea); f.addColorStop(0, `rgba(48,60,128,${L.fog * .45})`); f.addColorStop(.35, `rgba(84,66,160,${L.fog * .85})`); f.addColorStop(1, `rgba(150,70,170,${Math.min(1, L.fog * 1.3)})`); x.fillStyle = f; x.fillRect(0, 0, W + 40, H); x.globalCompositeOperation = 'lighter';
    x.globalAlpha = [.55, .7, .85][li]; x.drawImage(l, 0, 0); x.globalAlpha = 1;
    const b1 = canvasOf((W + 40) / 4, H / 4), b2 = canvasOf((W + 40) / 12, H / 12), s1 = b1.getContext('2d'), s2 = b2.getContext('2d'); s1.imageSmoothingQuality = s2.imageSmoothingQuality = 'high'; s1.drawImage(l, 0, 0, b1.width, b1.height); s2.drawImage(b1, 0, 0, b2.width, b2.height);
    x.globalCompositeOperation = 'source-over'; const soft = canvasOf(c.width * [.8, .75, .62][li], c.height * [.8, .75, .62][li]), q = soft.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, soft.width, soft.height); out.push(soft); lights.push(b1, b2);   // out of focus
  });
  // the sky, and the light of the whole city in the air
  const sky = paint(120 / W, W, H, (x, y) => { const v = y / H + .5, n = noise(x / W * 3 + 9, y / H * 7 + 3, 41) * .6 + noise(x / W * 8 + 9, y / H * 17 + 3, 42) * .4, k = sstep(-.05, .8, v), hz = Math.exp(-(((v - .36) / .22) ** 2)) * (.4 + .9 * n) * Math.exp(-((x / W * 1.5) ** 2)); return [lerp(7, 70, k) + 74 * hz, lerp(9, 30, k) + 40 * hz, lerp(30, 104, k) + 104 * hz, 1]; }).c;
  const beam = paint(1, 90, 300, (x, y) => { const v = .5 - y / 300, w = 4 + 34 * v, d = x / w; return [130, 175, 255, .55 * Math.exp(-d * d * 3) * (1 - v) ** 1.6 * sstep(0, .06, v)]; }).c;
  return {out, lights, sky, sea, beam};
}

THEMES.neon = {
  name: 'Neon city', bend: BEND, motion: {up: .12, turn: .15, down: .105},
  *bake() {
    const P = this.pic, turns = m => [0, 1, 2, 3].map(q => shade(m, env, {q}));
    P.mod = {}; P.lamp = {}; P.collar = {};
    for (const kind of ['I', 'L', 'T']) {
      for (const b of [1, 0]) {
        const m = makeMap(RES, .98, .98, moduleFn(kind, b), {dirt: .5}); yield; P.mod[kind + b] = []; for (let q = 0; q < 4; q++) { P.mod[kind + b].push(shade(m, env, {q})); yield; }
        P.lamp[kind + b] = lamplight(m, MAG1, {up: .14, reach: .15, power: 1.7}); yield;
      }
      const m = makeMap(RES, .98, .98, moduleFn(kind, 0, true), {dirt: .3}); P.collar[kind] = turns(m); yield;
      P['spill' + kind] = paint(60, 2, 2, (x, y) => { const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(wireD(kind, clamp(x, -.5, .5), clamp(y, -.5, .5), BEND) * .8, out); return [...MAG, .6 * Math.exp(-d * d * 12) * sstep(.5, .2, out)]; }); yield;
    }
    P.well = shade(makeMap(RES, 1, 1, wellFn), env); yield; { const m = makeMap(RES, .2, .2, sleeveFn, {dirt: .3}); P.sleeve = turns(m); }
    P.side = paint(RES, .98, .98, (x, y) => { const e = sdBox(x, y, .472, .472, .1); return [16, 14, 28, .5 - e * RES]; }); P.sideLit = paint(RES, .98, .98, (x, y) => { const e = sdBox(x, y, .472, .472, .1); return [30, 92, 124, .5 - e * RES]; }); yield;
    const pit = makeMap(RES, .98, .98, pitFn), sp = makeMap(RES, .98, .98, spikesFn, {dirt: .3}), hd = makeMap(RES, .5, .5, headFn, {dirt: .3});
    P.pit = shade(pit, env); P.pitRed = lamplight(pit, [1.7, .015, .012], {at: [0, 0], up: .2, reach: .15, power: .9}); yield;
    P.spikes = shade(sp, env); P.spikesRed = lamplight(sp, [1.6, .015, .012], {at: [0, 0], up: .3, reach: .15, power: 1.1}); yield;
    P.head = shade(hd, env); P.headRed = lamplight(hd, [1.7, .015, .012], {at: [0, 0], up: .36, reach: .1, power: 1.1});
    P.iris = paint(RES, .25, .25, (x, y) => { const r = Math.hypot(x, y) / .115, a = Math.atan2(y, x), f = .55 + .45 * noise(a * 9 + 40, r * 2.5, 5) * 1.3, slit = Math.hypot(x / .022, y / .085), k = sstep(1.05, .75, r) * f, p = sstep(.8, 1.15, slit), hot = Math.exp(-(((slit - 1.25) / .5) ** 2)); return [255 * clamp(k * 1.1) * p, 255 * hot * .42 * p * k, 40 * hot * p * k, sstep(1, .93, r)]; });
    P.wet = paint(RES, .3, .3, (x, y) => { const h = Math.hypot((x + .035) / 1.5, y + .062), k = sstep(.034, .012, h) * .75 + .16 * sstep(.128, .11, Math.hypot(x, y)) * sstep(.02, .12, -y); return [225, 238, 255, k]; }); yield;
    // cryo glass over a module: a hexagon lattice frozen in a block, and its nine pieces
    const lat = (x, y) => { const s = .155, a = x / s, b = y / s * 1.1547, q = a - b / 2; let i = Math.round(q), j = Math.round(b); let m1 = 9, m2 = 9; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const d = Math.hypot(x - (i + u + (j + v) / 2) * s, y - (j + v) * s * .866); if (d < m1) { m2 = m1; m1 = d; } else if (d < m2) m2 = d; } return [m2 - m1, m1, hash(Math.round(q * 1) + 20, j + 20, 6)]; };
    const ice = (x, y) => {
      const e = -sdBox(x, y, .488, .488, .06); if (e < -.004) return [0, 0, 0, 0]; const [w, m] = lat(x + .03 + .012 * noise(x * 9 + 9, y * 9 + 9, 3), y + .02 + .012 * noise(x * 9 + 9, y * 9 + 9, 4)), slope = lat(x + .012, y + .016)[1] - m, n = noise(x * 6 + 30, y * 6 + 30, 7), f = noise(x * 34 + 30, y * 34 + 30, 8), rib = Math.exp(-((w / .02) ** 2)) * (.35 + .65 * n), soft = Math.exp(-w / .05), face = clamp(.5 + slope * 26), rim = Math.exp(-e / .035), tl = clamp((-x - y) * 1.1 + .35), edge = Math.exp(-(((e - .035) / .007) ** 2)) * .6;
      const l = (.3 + .55 * face) + .2 * rib + .25 * tl + .3 * edge + .12 * f, a = .12 + .14 * n * f * 2 + .22 * rib + .14 * soft + .3 * face * soft + .08 * face + .5 * rim + .3 * edge + .16 * tl * (1 - m * 4); return [30 + 150 * l * l, 95 + 130 * l, 145 + 100 * l, Math.min(.85, a * .74) * sstep(-.004, .006, e)];
    };
    P.cryo = paint(RES, 1, 1, ice); yield;
    this.seeds = [...Array(9)].map((_, k) => [((k % 3) - 1) * .32 + (hash(k, 1, 3) - .5) * .2, (Math.floor(k / 3) - 1) * .32 + (hash(k, 2, 3) - .5) * .2]);
    const cell = (x, y) => { let a = 9, b = 9, k = 0; const wx = x + .03 * noise(x * 14 + 9, y * 14 + 9, 2), wy = y + .03 * noise(x * 14 + 9, y * 14 + 9, 3); this.seeds.forEach(([sx, sy], i) => { const d = Math.hypot(wx - sx, wy - sy); if (d < a) { b = a; a = d; k = i; } else if (d < b) b = d; }); return [k, b - a]; };
    P.shard = []; for (let k = 0; k < 9; k++) { P.shard.push(paint(110, 1, 1, (x, y) => { const [i, w] = cell(x, y); if (i !== k) return [0, 0, 0, 0]; const p = ice(x, y), r = Math.exp(-w / .02); return [p[0] + 60 * r, p[1] + 40 * r, p[2], Math.min(1, p[3] + .18 + .5 * r) * sstep(0, .012, w)]; })); if (k % 3 === 2) yield; }
    P.cracks = paint(RES, 1, 1, (x, y) => { const [, w] = cell(x, y), e = -sdBox(x, y, .488, .488, .06); return [235, 250, 255, e < 0 ? 0 : .95 * Math.exp(-((w / .009) ** 2)) + .25 * Math.exp(-w / .03)]; }); yield;
    const jk = makeMap(RES, .62, 1.06, jackFn, {dirt: .4}), vt = makeMap(RES, .72, 1.1, vaultFn, {dirt: .4}), lf = makeMap(RES, .42, .42, leafFn, {dirt: .3});
    P.jack = shade(jk, env); P.jackLit = lamplight(jk, MAG1, {at: [-.05, 0], up: .3, reach: .18, power: 1.7}); yield;
    P.vault = shade(vt, env); P.vaultLit = lamplight(vt, MAG1, {at: [0, 0], up: .34, reach: .24, power: 2.2}); P.leaf = [shade(lf, env), shade(lf, env, {q: 2})]; yield;
    P.shadow = paint(60, 1.8, 1.8, (x, y) => [0, 0, 4, .85 * sstep(.24, -.16, sdBox(x, y, .46, .46, .12))]); P.under = paint(80, 1.2, 1.2, (x, y) => [0, 0, 4, .8 * sstep(.05, -.04, sdBox(x, y, .47, .47, .1))]);
    P.dusk = paint(80, 1, 1, (x, y) => [14, 0, 3, .8 * sstep(.47, .3, Math.hypot(x, y))]);
    P.pick = shade(makeMap(RES, .5, .5, (x, y, o) => { const e = Math.abs(x) * 1.9 + Math.abs(y) - .19; o.a = .5 - e * .5 * RES; if (o.a <= 0) return; o.h = .04 + rise(e * .5, .06, .08); alloy(o, .3, .25); }), env); yield;
  },
  *fit({W, H, D, n, cs}) {
    const F = this.fitted, size = W + 'x' + H; if (this.cityFor !== size) { this.city = skyline(W, H); this.cityFor = size; this.tintFor = null; yield; }
    const res = Math.min(RES, cs * D), key = n + ',' + res; if (this.caseKey !== key) { const m = makeMap(res, n + 1.44, n + 1.06, caseFn(n, res), {dirt: .5}); yield; this.caseC = shade(m, env); this.caseKey = key; } F.box = this.caseC; yield;
    const U = 40, w = (W - 12) / U, h = 52 / U, slot = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .13, .13), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .13), sdBox(x, y - .2, 1.05, .27, .13), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .13));
    F.gauge = shade(makeMap(U * D, w, h, (x, y, o) => {
      const e = sdBox(x, y, w / 2 - .02, h / 2 - .02, x * y > 0 ? .34 : .08), s = slot(x, y); o.a = .5 - e * U * D; if (o.a <= 0) return; o.h = rise(e, .05, .14); alloy(o, .11, .34); if (s < .04) { o.h += .016; alloy(o, .22, .28); } if (s < 0) { o.h = .14 - .12 * clamp(-s / .05); col(o, .01, .01, .02, 0, .2); }
    }, {dirt: .4}), env); this.U = U; yield;
  },

  ground(g, {W, H, D, depth, now, still, sinceCrack}) {
    const C = this.city, step = Math.round(depth * 24), key = this.cityFor + step + D;
    if (this.tintFor !== key) {   // steel blue at first, violet by grid 13
      this.tintFor = key; const d = step / 24, hue = d < .5 ? lerp(208, 236, d * 2) : lerp(236, 276, d * 2 - 1);
      this.tint = [C.sky, ...C.out].map((p, i) => { const c = canvasOf(i ? W + 40 : W, H), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(p, 0, 0, c.width, c.height); x.globalCompositeOperation = 'color'; x.globalAlpha = .42; x.fillStyle = `hsl(${hue},62%,50%)`; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.globalAlpha = 1; if (i) x.drawImage(p, 0, 0, c.width, c.height); return c; });
      const m = this.mirror = canvasOf(W, H - C.sea), y = m.getContext('2d');   // the water: the towers upside down, broken by ripples
      for (let r = 0; r < m.height; r++) { const k = r / m.height, src = Math.max(0, C.sea - 1 - r * 2.6 - 3 * Math.sin(r * .9)), sx = (hash(r >> 1, 3, 1) - .5) * (2 + 9 * k); for (const c of this.tint.slice(1)) y.drawImage(c, 20 + sx, src, W, 1, 0, r, W, 1); }
      const f = y.createLinearGradient(0, 0, 0, m.height); f.addColorStop(0, `hsla(${hue},60%,60%,.3)`); f.addColorStop(.12, `hsla(${hue},60%,16%,.35)`); f.addColorStop(1, `hsla(${hue},60%,5%,.82)`); y.fillStyle = f; y.fillRect(0, 0, W, m.height);
    }
    const sway = (k, a) => still ? 0 : a * Math.sin(now * .085 + k * .25), T3 = this.tint; g.drawImage(T3[0], 0, 0, W, H);
    const add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); }, blaze = clamp(1 - sinceCrack / 2.2);
    add(() => { for (const [px, sp, w] of [[.3, .11, .1], [.74, -.083, .075]]) { const a = -Math.PI / 2 + .42 * Math.sin((still ? 5 : now) * sp + px * 9), L = H * .62; g.save(); g.globalAlpha = .5; g.translate(W * px, H * .5); g.rotate(a + Math.PI / 2); g.drawImage(C.beam, -L * w * 1.5, -L, L * w * 3, L); g.restore(); } });
    C.out.forEach((c, i) => {
      const dx = -20 + sway(i, 3 + i * 5); g.drawImage(T3[i + 1], dx, 0);
      add(() => { g.globalAlpha = .3 + .4 * blaze; g.drawImage(C.lights[i * 2], dx, 0, W + 40, H); g.globalAlpha = .55 + .25 * blaze; g.drawImage(C.lights[i * 2 + 1], dx, 0, W + 40, H); 
        g.globalAlpha = 1; if (i < 2) for (let k = 0; k < 9; k++) { const way = (k + i) % 2 ? 1 : -1, sp = (9 + 8 * i) * (.8 + .5 * hash(k, i, 3)), span = W + 60, p = ((hash(k, i, 5) * span + (still ? 0 : now * sp)) % span + span) % span, x = way > 0 ? p - 30 : W + 30 - p, y = H * (.185 + .05 * i + (way > 0 ? .022 : 0) + .012 * hash(k, i, 7)) + 2 * Math.sin(p * .03), c = way > 0 ? [255, 214, 150] : [120, 225, 255]; glow(g, x, y, 5 + 3 * i, c, .55); glow(g, x - way * 6, y, 11 + 4 * i, c, .22, 1.6); glow(g, x, y, 1.6 + .5 * i, [255, 250, 240], .95); } });
    });
    g.drawImage(this.mirror, 0, C.sea);
    add(() => {
      for (const [px, py, r, a, sp, c] of [[.2, .3, .75, .11, .06, [120, 60, 190]], [.8, .24, .65, .1, .045, [40, 110, 190]], [.5, .8, .9, .14, .05, [170, 60, 170]]]) glow(g, W * (px + (still ? 0 : .13 * Math.sin(now * sp + px * 9))), H * py, W * r, c, a, W * r * .3);
      if (!still) for (let k = 0; k < 14; k++) { const x = W * hash(k, 1, 71), y = C.sea + (H - C.sea) * hash(k, 2, 71) * .8, a = Math.max(0, Math.sin(now * (.7 + hash(k, 3, 71)) + k * 2)); glow(g, x, y, 14, k % 3 ? CYAN : [255, 90, 200], .3 * a, 1.6); }
      if (blaze > 0) glow(g, W / 2, H * .5, W * 1.1, MAG, .3 * blaze ** 2, H * .6);
    });
  },

  still(g, {X, Y, cs, n, x0, y0, tiles, links, s}) {
    const P = this.pic, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
    g.save(); g.shadowColor = 'rgba(0,0,6,.85)'; g.shadowBlur = cs * .45 * D; g.shadowOffsetY = cs * .16 * D; g.fillStyle = '#080712'; g.fillRect(cx - (n / 2 + .4) * cs, cy - (n / 2 + .25) * cs, (n + .8) * cs, (n + .5) * cs); g.restore();
    put(g, this.fitted.box, cx, cy, cs); tiles.forEach((t, i) => put(g, P.well, X(i), Y(i), cs));
    tiles.forEach((t, i) => { if (t.busy) return; put(g, P.under, X(i), Y(i) + cs * .015, cs); if (t.kind) this.module(g, t, X(i), Y(i), cs); else put(g, P.pit, X(i), Y(i), cs); });
    const f = g.createLinearGradient(x0, y0 - cs, x0 + n * cs, y0 + (n + 1) * cs); f.addColorStop(0, 'rgba(60,170,230,.13)'); f.addColorStop(.45, 'rgba(60,60,140,0)'); f.addColorStop(1, 'rgba(130,30,150,.14)'); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = f; g.fillRect(x0 - cs, y0 - cs, (n + 2) * cs, (n + 2) * cs); g.restore();
    for (const l of links) this.sleeve(g, l, x0 + l.x * cs, y0 + l.y * cs, cs);
    put(g, P.jack, x0 - .34 * cs, y0 + (s.grid.r0 + .5) * cs, cs); put(g, P.vault, x0 + (n + .33) * cs, y0 + (s.grid.r1 + .5) * cs, cs);
    // the sign on the case: thin blue glass, never as bright as the line
    g.save(); g.font = `600 ${cs * .17}px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(150,232,255,.9)'; g.shadowColor = '#28b4f0'; for (const b of [.16, .07]) { g.shadowBlur = cs * b * D; g.fillText(n > 4 ? 'C H I B A  C I T Y' : 'C H I B A', cx, y0 - .27 * cs); } g.restore();
  },
  key: t => t.kind + (t.v < .5 ? 1 : 0),
  module(g, t, x, y, cs, scale = 1, set = this.pic.mod[this.key(t)]) {
    const u = t.part ? turning(t.part) : 0, q = t.rot % 4, rot = (t.rot + u) * Math.PI / 2; put(g, set[q], x, y, cs, {rot, scale}); if (u > 0) put(g, set[(q + 1) % 4], x, y, cs, {rot, scale, a: u});
  },
  /* A gold sleeve that closes round two glass ends. */
  sleeve(g, l, x, y, cs) { if (l.shut <= 0) return; const u = l.shut * l.shut * (3 - 2 * l.shut); put(g, this.pic.sleeve[l.across ? 0 : 1], x, y, cs, {rot: l.across ? 0 : Math.PI / 2, a: u, scale: lerp(1.5, 1, u)}); },

  live(g, v, dt) {
    const {X, Y, cs, n, x0, y0, tiles, links, lit, s, now, still, coreGlow, sinceArmed, sinceLost, sinceCrack} = v, P = this.pic, jx = x0 - .34 * cs, jy = y0 + (s.grid.r0 + .5) * cs, vx = x0 + (n + .33) * cs, vy = y0 + (s.grid.r1 + .5) * cs;
    const hum = still ? 1 : .95 + .05 * noise(now * 24, 0, 2), dying = s.end ? clamp(1 - sinceLost / 1.1) * (hash(Math.floor(now * 26), 1, 1) > .45 ? 1 : .15) : 1, surge = clamp(1 - sinceCrack / 1.2);
    // gas strikes with a stutter when the light arrives
    if (!this.struck || this.struckFor !== s.grid.number) { this.struck = tiles.map(() => -9); this.struckFor = s.grid.number; }
    const power = i => { const t = tiles[i]; if (t.lit < .05) this.struck[i] = now; const a = now - this.struck[i]; return hum * dying * (still || a > .3 ? 1 : hash(Math.floor(now * 34), i, 5) > a * 2.6 + .25 ? .35 : 1); }, pw = tiles.map((t, i) => t.lit > 0 ? power(i) : (this.struck[i] = now, 0));
    // small lamps on the modules
    g.save(); g.globalCompositeOperation = 'lighter';
    tiles.forEach((t, i) => { if (!t.kind || t.busy) return; const [a, b] = LED[t.kind], r = t.rot % 4, [lx, ly] = [[a, b], [-b, a], [-a, -b], [b, -a]][r], k = still ? .5 : Math.sin(now * (1 + 2 * t.v) + t.v * 40) > .2 ? .8 : .22; glow(g, X(i) + lx * cs, Y(i) + ly * cs, cs * .085, CYAN, k); });
    g.restore();
    tiles.forEach((t, i) => { if (t.lit <= 0 || !t.kind || t.busy) return; const a = t.lit * pw[i], rot = t.rot % 4 * Math.PI / 2; put(g, P.lamp[this.key(t)], X(i), Y(i), cs, {rot, a, add: true}); put(g, P['spill' + t.kind], X(i), Y(i), cs, {rot, a: a * (.4 + .3 * surge), add: true}); });
    // the jack always has gas behind it
    const beat = still ? .8 : .75 + .25 * Math.sin(now * 3.1); put(g, P.jackLit, jx, jy, cs, {a: .8 * beat * dying, add: true}); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, jx - .05 * cs, jy, cs * .3, MAG, .6 * beat * dying); glow(g, jx - .05 * cs, jy, cs * .09, PALE, .9 * beat * dying); g.restore();
    if (lit.size && dying > 0) this.tubes(g, v, pw, dying, surge);
    // metal in front of the light: collars and sleeves
    tiles.forEach((t, i) => { if (t.lit > 0 && t.kind && !t.busy) { this.module(g, t, X(i), Y(i), cs, 1, P.collar[t.kind]); } });
    for (const l of links) { const a = Math.min(l.a < 0 ? 1 : tiles[l.a].lit, l.b < 0 ? 1 : tiles[l.b].lit); if (a <= 0 || l.shut <= 0) continue; const x = x0 + l.x * cs, y = y0 + l.y * cs; this.sleeve(g, l, x, y, cs); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * .13, MAG, .55 * a * l.shut * dying); g.restore(); }
    this.pulses(g, v, dying, surge);
    // the vault: two leaves slide apart when the line reaches it
    const op = sstep(0, 1, coreGlow); g.save(); g.beginPath(); g.arc(vx, vy, cs * .186, 0, TAU); g.clip(); g.fillStyle = '#05040c'; g.fillRect(vx - cs, vy - cs, 2 * cs, 2 * cs);
    if (op > 0) { g.fillStyle = rgba([210, 10, 120], op); g.fillRect(vx - cs, vy - cs, 2 * cs, 2 * cs); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 5; k++) { const y = vy + ((k / 5 + (still ? 0 : now * .5)) % 1 - .5) * cs * .4; glow(g, vx, y, cs * .2, PALE, .5 * op, cs * .02); } glow(g, vx, vy, cs * .17, PALE, op); g.globalCompositeOperation = 'source-over'; }
    put(g, P.leaf[0], vx, vy - op * cs * .165, cs); put(g, P.leaf[1], vx, vy + op * cs * .165, cs, {rot: Math.PI}); g.restore();
    if (op > 0) put(g, P.vaultLit, vx, vy, cs, {a: op * hum, add: true});
    g.save(); g.globalCompositeOperation = 'lighter'; if (!still) { const a = now * 1.4; glow(g, vx + Math.cos(a) * cs * .222, vy + Math.sin(a) * cs * .222, cs * .1, CYAN, .8); } glow(g, vx, vy, cs * (.7 + .5 * surge), MAG, .6 * op);
    if (sinceCrack < 1.1 && !still) {   // the vault gives: rings of light open square over the case, like a sign switching on
      g.beginPath(); g.rect(x0 - .69 * cs, y0 - .5 * cs, (n + 1.38) * cs, (n + 1) * cs); g.clip();
      tiles.forEach((t, i) => { const d = Math.max(Math.abs(X(i) - vx), Math.abs(Y(i) - vy)) / cs / (n + 1), u = sinceCrack / .8 - d * 1.1, a = u > 0 && u < .4 ? Math.sin(u / .4 * Math.PI) : 0; if (a > 0) { const c = (i + Math.floor(i / n)) % 2 ? CYAN : MAG; glow(g, X(i), Y(i), cs * .75, c, .5 * a); } });
    } g.restore();
    this.sentinels(g, v, dt); this.cryo(g, v);
    // modules on their pistons
    tiles.forEach((t, i) => { if (!t.busy) return; const h = sstep(0, 1, t.lift); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, X(i), Y(i) + .06 * cs, cs * .85, CYAN, .5 * h); g.restore(); });
    tiles.forEach((t, i) => {
      if (!t.busy) return; const x = X(i), y = Y(i), h = sstep(0, 1, t.lift), sc = 1 + .12 * h, up = cs * .15 * h, rot = (t.rot + (t.part ? turning(t.part) : 0)) * Math.PI / 2;
      put(g, P.shadow, x, y + cs * .1 * h, cs, {a: .3 + .3 * h}); for (let k = 0; k < 7; k++) put(g, k ? P.side : P.sideLit, x, y - up + cs * .085 * h * (1 - k / 7), cs, {rot, scale: sc}); this.module(g, t, x, y - up, cs, sc);
    });
  },
  /* The gas: a full tube of colour with a pale heart, laid over the glass, then its glow in the air. */
  tubes(g, v, pw, dying, surge) {
    const {cs, x0, y0, s, n, coreGlow, X, Y, lit} = v, runs = liveRuns(v), jy = y0 + (s.grid.r0 + .5) * cs, vy = y0 + (s.grid.r1 + .5) * cs; if (!runs.length) return;
    runs.unshift([[x0 - .08 * cs, jy], [x0, jy]]); if (coreGlow > 0) runs.push([[x0 + n * cs, vy], [x0 + (n + .1) * cs, vy]]);
    const p = new Path2D(), dim = new Path2D(), ids = [...lit.keys()], near = r => { const m = r[r.length >> 1], i = Math.floor((m[1] - y0) / cs) * n + Math.floor((m[0] - x0) / cs); return ids.includes(i) ? pw[i] : 1; };
    for (const r of runs) { const q = near(r) < .5 * dying ? dim : p; r.forEach((c, i) => i ? q.lineTo(...c) : q.moveTo(...c)); }
    const line = (q, w, c, a) => { g.lineWidth = w * cs; g.strokeStyle = rgba(c, clamp(a * dying)); g.stroke(q); }; g.save(); g.lineCap = g.lineJoin = 'round';
    line(dim, .1, [150, 0, 84], .8); line(p, .112, [214, 0, 118], 1); line(p, .086, [255, 26, 150], 1); line(p, .05, [255, 118, 200], .9); line(p, .024, [255, 236, 248], 1);
    g.globalCompositeOperation = 'lighter'; for (const [w, a] of [[.42, .05], [.3, .08], [.2, .12]]) line(p, w * (1 + .4 * surge), MAG, a * (1 + surge)); g.restore();
  },
  /* Packets of data run down the line, tile after tile. */
  pulses(g, {lit, X, Y, cs, now, still}, dying, surge) {
    if (still) return; const at = new Map(), gap = surge > 0 ? 2 : 6; g.save(); g.globalCompositeOperation = 'lighter';
    for (const [i, o] of lit) {
      const d = o.parent >= 0 ? at.get(o.parent) + 1 : 0; at.set(i, d); if (o.p < 1) continue; const u = ((now * (4.5 + 5 * surge) - d) % gap + gap) % gap; if (u >= 1) continue; const outs = sides(o.m).filter(b => b !== o.from);
      for (const b of outs) { const c = curve(o.from, b, outs.length > 1 ? 0 : BEND), f = u * (c.length - 1), k = Math.floor(f), t = f - k, x = X(i) + lerp(c[k][0], c[k + 1][0], t) * cs, y = Y(i) + lerp(c[k][1], c[k + 1][1], t) * cs; glow(g, x, y, cs * .3, [255, 90, 190], .55 * dying); glow(g, x, y, cs * .1, PALE, dying); }
    } g.restore();
  },
  /* Black ICE: spikes that reach out and an eye that watches the module you turn. */
  sentinels(g, {tiles, X, Y, cs, s, now, still, sinceArmed, sinceLost}, dt) {
    const P = this.pic, arming = s.arming > 0, power = arming ? 1 - sec(s.arming) / T.blackArm : 0, beat = still ? .7 : .5 + .5 * Math.sin(now * (arming ? 14 : 2.4)), lost = s.end ? clamp(1 - sinceLost / 1.5) : 0, hot = clamp(.6 + .15 * beat + (arming ? .15 + .2 * beat : 0) + clamp(1 - sinceArmed / .5) * .4 + lost), busy = tiles.findIndex(t => t.busy); if (busy >= 0) { this.watch = busy; this.watchAt = now; }
    tiles.forEach((t, i) => {
      if (t.kind) return; const x = X(i), y = Y(i), wander = Math.floor(now / 1.9 + i * .37); let a = hash(wander, i, 3) * TAU, far = hash(wander, i, 4) * .032; if (this.watchAt > now - 1.4 && this.watch < tiles.length) { a = Math.atan2(Y(this.watch) - y, X(this.watch) - x); far = .036; } if (still) far = 0;
      const e = (this.eyes ||= {})[i] ||= [0, 0], k = 1 - Math.exp(-dt * 13); e[0] += (Math.cos(a) * far - e[0]) * k; e[1] += (Math.sin(a) * far - e[1]) * k;
      const reach = still ? 1 : .93 + .025 * Math.sin(now * 1.7 + i) + .12 * power + .1 * lost, rot = still ? 0 : .12 * Math.sin(now * .6 + i) + (arming ? .05 * Math.sin(now * 41) : 0);
      put(g, P.dusk, x, y, cs, {a: .8}); put(g, P.pitRed, x, y, cs, {a: hot, add: true}); put(g, P.spikes, x, y, cs, {scale: reach, rot}); put(g, P.spikesRed, x, y, cs, {scale: reach, rot, a: .5 + .5 * hot, add: true});
      put(g, P.head, x, y, cs); put(g, P.iris, x + e[0] * cs, y + e[1] * cs, cs, {scale: .92 + .14 * power}); put(g, P.headRed, x, y, cs, {a: .55 * hot, add: true}); put(g, P.wet, x, y, cs, {a: .8});
      g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * (.55 + .2 * power), [205, 0, 4], (.2 + .22 * power) * hot); glow(g, x + e[0] * cs, y + e[1] * cs, cs * .2, RED, .35 * hot); g.restore();
    });
  },
  /* Locked ICE: a block of cryo glass that grows from pieces, cracks while held and flies apart. */
  cryo(g, v) {
    const {tiles, X, Y, cs, s, now, still} = v, P = this.pic, pieces = (x, y, u, a) => this.seeds.forEach(([sx, sy], k) => { const d = u * cs * (1.1 + hash(k, 4, 4)); put(g, P.shard[k], x + sx * d * 2, y + sy * d * 2 + u * u * cs * .3, cs, {a, rot: (hash(k, 5, 4) - .5) * 2.4 * u, scale: 1 - .25 * u}); });
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), held = v.held(i), lock = s.grid.cells[i].lock;
      if (lock) {
        const u = still ? 1 : clamp((now - t.lockAt) / .3); if (u < 1) pieces(x, y, (1 - u) ** 2, u); else { const j = held && !still ? (hash(Math.floor(now * 40), i, 1) - .5) * cs * .035 * held : 0; put(g, P.cryo, x + j, y, cs); put(g, P.cracks, x + j, y, cs, {a: held ? .25 + .75 * held : 0});
          if (!still) { const w = (now * .22 + hash(i, 1, 9)) % 1; if (w < .3) { g.save(); g.beginPath(); g.rect(x - .47 * cs, y - .47 * cs, .94 * cs, .94 * cs); g.clip(); g.globalCompositeOperation = 'lighter'; g.translate(x, y); g.rotate(-.6); glow(g, 0, (w / .3 - .5) * 1.8 * cs, cs * .8, [170, 230, 255], .26, cs * .1); g.restore(); } } }
      } else if (!still && now - t.brokeAt < .5) { const u = (now - t.brokeAt) / .5; pieces(x, y, 1 - (1 - u) ** 2, (1 - u) ** 1.5); }
      if (held > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (const [w, a] of [[.18, .16], [.1, .35], [.04, 1]]) { g.strokeStyle = rgba(s.breakers ? [120, 232, 255] : AMBER, a); g.lineWidth = cs * w; g.beginPath(); g.arc(x, y, cs * .7, -Math.PI / 2, -Math.PI / 2 + TAU * held); g.stroke(); } g.restore(); }
    });
  },

  hud(g, {W, s, y0, n, cs, words, now, still}) {
    const cx = W / 2, left = sec(s.clock), low = left <= T.beatFrom, U = this.U, w = W - 12 - .84 * U - 8, x = cx - w / 2, y = 32 - .37 * U; put(g, this.fitted.gauge, cx, 32, U);
    const c = low ? [255, 150, 40] : CYAN, k = low && !still ? .7 + .3 * Math.sin(now * 9) : 1, len = w * left / T.clockMax;
    g.save(); g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; for (const [t, a, q] of [[9, .2, c], [6, .5, c], [2, .85, c.map(v => Math.round(lerp(v, 255, .6)))]]) { g.lineWidth = t; g.strokeStyle = rgba(q, a * k); g.beginPath(); g.moveTo(x + 4, y); g.lineTo(x + Math.max(4.1, len - 4), y); g.stroke(); } glow(g, x + Math.max(4, len - 4), y, 10, c, .8 * k); g.restore();
    const say = (t, x, y, size, c, halo) => { g.save(); g.font = `600 ${size}px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.shadowColor = halo; g.shadowBlur = 7 * D; g.fillText(t, x, y); g.restore(); }, ty = 32 + .2 * U + 1;
    say(Math.ceil(left) + ' s', 6 + 1.12 * U, ty, 16, low ? '#ffc27a' : '#b8f3ff', low ? '#ff8a20' : '#20a8e0'); say('GRID ' + s.grid.number, cx, ty, 14, '#cfd0f2', '#5a4ad0');
    for (let i = 0; i < T.breakersMax; i++) { const hx = W - 6 - 1.12 * U + (i - 1) * 18, on = i < s.breakers; put(g, this.pic.pick, hx, ty, 48, {a: on ? 1 : .4}); if (on) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, hx, ty, 13, CYAN, .6); glow(g, hx, ty, 3.4, [220, 250, 255], .95, 7); g.restore(); } }
    const my = y0 + (n + .5) * cs + 20, tell = (t, y, size, c) => { say(t, cx, y, size, c, '#000'); say(t, cx, y, size, c, '#000'); };
    if (s.end) { tell('BURNED BY BLACK ICE', my, 16, '#ff7a6a'); tell('Tap to try this grid again', my + 21, 13, '#cfd0f2'); } else if (s.mode === 'card') say(words, cx, my, 17, '#fff', '#ff1c96'); else if (s.arming > 0) tell('BLACK ICE ARMING', my, 15, '#ff6a58');
  },

  landed(i, {X, Y, cs}) { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) spray(X(i) + a * cs * .47, Y(i) + b * cs * .47, 4, {speed: 85, col: CYAN, life: .24, size: .7, dir: Math.atan2(b, a) + Math.PI / 2, fan: 5, fall: 0}); },
  joined(l, {x0, y0, cs, lit}) { if (lit.has(l.a) && lit.has(l.b) || l.a === -1 && lit.has(l.b)) spray(x0 + l.x * cs, y0 + l.y * cs, 9, {speed: 100, col: [255, 70, 180], life: .36}); },
  crept(i, {X, Y, cs}) { spray(X(i), Y(i), 14, {speed: 110, col: [150, 230, 255], life: .4, fall: 0}); },
  broke(i, {X, Y, cs}) { spray(X(i), Y(i), 34, {speed: 210, col: [150, 230, 255], life: .6}); },
  cracked({x0, y0, n, cs, s, lit, X, Y}) { const x = x0 + (n + .33) * cs, y = y0 + (s.grid.r1 + .5) * cs; spray(x, y, 34, {speed: 240, col: [255, 80, 190], life: .8, fall: 60}); spray(x, y, 18, {speed: 200, col: CYAN, life: .8, fall: 60}); for (const i of lit.keys()) spray(X(i), Y(i), 4, {speed: 90, col: [255, 70, 180], life: .5, fall: -80}); },
  burned({tiles, X, Y}) { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 46, {speed: 270, col: [255, 60, 40], life: .8, size: 1.2, fall: 60}); }); },
};
