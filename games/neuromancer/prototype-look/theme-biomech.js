/* PROTOTYPE, throwaway. Theme "Biomech" (round 3): bone and cartilage plates held by tendons in a metal frame, a spine whose fluid
   glows yellow-green when live, shells of bone, a red eye behind claws, a heart and a honeycomb sac, a ribbed hall in fog. See engine.js. */
const RES = 200, BEND = .5, LIVE = [178, 226, 26], LIVE1 = [.92, 1.25, .1], PALE = [240, 255, 170], MIST = [112, 168, 235], RED = [255, 26, 16], GOLD = [255, 190, 100];
const SERIF = 'Georgia,"Noto Serif",serif', mod = (v, m = 1) => ((v % m) + m) % m, bell = v => v < 3 && v > -3 ? Math.exp(-v * v) : 0;
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
/* Dusk in fog: a broad cold light above, a violet one on the right, a little warmth from below. Wet things mirror it softly. */
function env(rx, ry, ro, out) {
  const w = .16 + ro * .6, k = 1 - .55 * ro, A = 1.7 * k * bell((ry + .5 + rx * .3) / w), B = .55 * k * bell((rx - .75 + ry * .2) / w), C = .3 * k * bell((ry - .7) / (w * 1.4)), base = .1 + .2 * clamp(.4 - ry * .6);
  out[0] = base * .95 + A * .92 + B * .72 + C; out[1] = base * .95 + A * .98 + B * .6 + C * .7; out[2] = base * 1.15 + A * 1.1 + B * 1.05 + C * .5;
}
const col = (o, r, g, b, m, ro) => { o.r = r; o.g = g; o.b = b; o.m = m; o.ro = ro; o.p = 0; };
const bone = (o, l = .3, ro = .4) => col(o, l * 1.1, l * .9, l * .66, .12, ro), flesh = (o, l = .1, ro = .3) => col(o, l * 1.12, l * .92, l * .98, .2, ro), metal = (o, l = .12, ro = .35) => col(o, l, l * 1.02, l * 1.12, 1, ro);
const lampOn = (o, c, k = 1) => { o.er = c[0] / 255 * k; o.eg = c[1] / 255 * k; o.eb = c[2] / 255 * k; };
/* A swollen edge: 0 outside, `top` once `w` inside, round all the way. */
const swell = (d, w, top) => { const t = clamp(-d / w); return top * Math.sqrt(1 - (1 - t) * (1 - t)); };

/* ---- the line: a spine. `along` counts its vertebrae, one in the middle of every whole step. ---- */
function along(kind, x, y) {
  if (kind === 'I' || kind === 'T' && (x < 0 || Math.abs(y) > x)) return (y + .5) * 9;
  if (kind === 'T') return (x + .5) * 9;
  return Math.atan2(y + .5, .5 - x) / (Math.PI / 2) * 7;
}
const TUBE = .096;
/* The tube at distance d from its middle. Vertebrae are pale bone; between them a clear skin over the fluid. */
function spine(o, d, a, base) {
  if (d > TUBE + .012) return false; const t = mod(a) - .5, ring = sstep(.36, .22, Math.abs(t)), r = TUBE - .02 + .03 * ring * (1 - .35 * (t / .3) ** 2); if (d > r) return false;
  o.h = base + .82 * Math.sqrt(r * r - d * d); if (ring > .5) { bone(o, .74, .32); if (d < .018) o.h += .008 * (1 - d / .018); } else col(o, .15, .175, .085, .25, .14); return true;
}
const knot = (o, x, y) => { const r = Math.hypot(x, y); if (r > .142) return; const h = .05 + .95 * Math.sqrt(.142 ** 2 - r * r); if (h > o.h) { o.h = h; bone(o, .7, .32); if (r < .075) { o.h = h - .03 * sstep(.075, .06, r); col(o, .15, .175, .085, .25, .12); } } };

/* ---- a plate ---- */
const PORES = {I: [[-.29, -.2, .07], [-.27, .07, .046], [-.31, .27, .056], [.28, .21, .074], [.3, -.06, .05], [.26, -.28, .05]], L: [[-.2, .2, .1], [-.34, -.02, .046], [.02, .345, .046], [.335, -.335, .056], [-.35, .35, .04]], T: [[-.29, -.21, .07], [-.28, .06, .05], [-.31, .28, .056], [.29, .29, .068], [.29, -.29, .062]]};
const edgeOf = (x, y) => sdBox(x, y, .458, .458, .2) + .006 * Math.cos(Math.atan2(y, x) * 20) * sstep(.36, .46, Math.hypot(x, y));
function plateFn(kind, ribbed, only) {
  return (x, y, o) => {
    const d = wireD(kind, x, y, BEND), a = along(kind, x, y), e = edgeOf(x, y), n = noise(x * 5 + 9, y * 5 + 9, 3), base = .035 + .0 * n; o.pd = d; o.h = -.02;
    const tube = Math.max(Math.abs(x), Math.abs(y)) < .497;
    if (only) { o.a = 0; if (tube && spine(o, d, a, base) && Math.abs(mod(a) - .5) < .29) o.a = sstep(.29, .25, Math.abs(mod(a) - .5)) * lerp(.3, 1, sstep(.012, .06, d)); if (kind === 'T' && Math.hypot(x, y) < .142) { knot(o, x, y); o.a = sstep(.07, .085, Math.hypot(x, y)) * sstep(.142, .136, Math.hypot(x, y)); } return; }
    o.a = Math.max(.5 - e * RES, tube && d < TUBE ? 1 : 0); if (o.a <= 0) return;
    o.h = swell(e, .1, .1) + .008 * n; bone(o, .125 + .06 * n, .46); const lip = Math.exp(-(((d - .15) / .022) ** 2)), rim = sstep(-.02, -.075, e);
    if (ribbed) {   // ribs that leave the spine and bend with it
      const s = kind === 'T' && x > 0 ? Math.hypot(x - .56, Math.abs(y) - .56) * 9.2 : kind === 'L' ? a * 1.0 + (Math.hypot(x - .5, y + .5) - .5) * 1.1 : a + d * d * 9 * (x > 0 ? 1 : -1), t = mod(s) - .5, rib = .5 + .5 * Math.cos(t * TAU);
      if (d > .13) { const k = sstep(.13, .19, d) * rim; o.h += (.05 * rib ** .7 - .036) * k; const l = lerp(.14, .035 + .15 * rib, k) + .04 * n; bone(o, l, .4); o.b *= 1 + .25 * (1 - rib); }
    } else {   // cartilage with openings, mist inside
      o.h += .006 * noise(x * 16 + 20, y * 16 + 20, 8) + .004 * Math.sin((d + .03 * n) * 95) * sstep(.17, .24, d); let near = 9, pr = 1; for (const [px, py, r] of PORES[kind]) { const q = Math.hypot((x - px) * 1.06, y - py) - r; if (q < near) { near = q; pr = r; } }
      o.h += .03 * Math.exp(-(((near - .012) / .017) ** 2)); if (Math.abs(near) < .03) bone(o, .32, .32);
      if (near < 0) { const q = clamp(-near / pr); o.h = .1 - .12 * sstep(0, .35, q); flesh(o, .05, .2); lampOn(o, MIST, .05 + .13 * q); }
    }
    o.h += .02 * lip; if (d < .15) { const k = clamp((.15 - d) / .035); o.h = lerp(o.h, .012, k * .9); flesh(o, .06, .3); }
    if (tube) spine(o, d, a, base); if (kind === 'T') knot(o, x, y);
  };
}
/* Under a plate: wet muscle round a dark throat, in a thin metal frame with a bone knuckle at each corner. */
function wellFn(x, y, o) {
  const r = Math.hypot(x, y), an = Math.atan2(y, x), m = Math.max(Math.abs(x), Math.abs(y)), k = Math.hypot(.5 - Math.abs(x), .5 - Math.abs(y)), f = noise(mod(an / TAU * 34, 34) + 3, r * 5, 5), str = mod(an / TAU * 44 + 1.6 * r + .4 * f) - .5;
  flesh(o, .07 + .06 * f, .28); o.r *= 1.25; o.h = -.13 + .11 * sstep(.12, .46, r) + .018 * Math.sqrt(1 - 4 * str * str) * sstep(.1, .2, r);
  if (r < .13) { o.h = -.16; flesh(o, .02, .3); lampOn(o, MIST, .22 * (1 - r / .13)); }
  const wall = m - .474; if (wall > 0) { o.h = -.01 + .05 * Math.sqrt(clamp(wall / .02)); metal(o, .1, .4); }
  if (k < .092) { o.h = Math.max(o.h, .02 + 1.05 * Math.sqrt(.092 ** 2 - k * k)); bone(o, .24, .36); if (k < .034) { o.h -= .026; metal(o, .16, .3); } }
}
/* A strand of muscle between a knuckle and a plate, 1 cell long, stretched to fit. */
const strand = paint2 => paint(160, 1, .2, (x, y) => { const u = Math.abs(x) * 2, w = .042 + .046 * u ** 3, v = y / w, f = .72 + .28 * Math.sin(v * 7 + 3 * noise(x * 4 + 9, 1, 2)), l = (.35 + .65 * clamp(.62 - v * .5)) * f * Math.sqrt(Math.max(0, 1 - v * v)); return [168 * l + 26, 122 * l + 14, 118 * l + 20, sstep(1, .84, Math.abs(v))]; });
/* A joint between two spines: a swollen ring of cartilage. */
function jointFn(x, y, o) { const w = .05 - .1 * (y * y), e = Math.hypot(Math.max(0, Math.abs(y) - .06), x * 1.35) - .068; o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .06 + swell(e, .06, .09); bone(o, .52, .3); if (Math.abs(x) < .011) { o.h -= .02; flesh(o, .09, .25); } }

/* ---- locked ICE: four shells of old bone that leave a cross free, so the spine still shows ---- */
function shellFn(x, y, o) {   // the lower right one; (0, 0) here is (.29, .29) in the tile
  const X = x + .29, Y = y + .29, e = Math.max(sdBox(X - .295, Y - .295, .2, .2, .1), .25 - Math.hypot(X, Y)); o.a = .5 - e * RES; if (o.a <= 0) return;
  const r = Math.hypot(X - .53, Y - .53), an = Math.atan2(.53 - Y, .53 - X), t = .5 + .5 * Math.cos(r / .075 * TAU), fan = Math.cos(an * 12); o.h = .13 + swell(e, .07, .1) + .012 * t + .01 * fan * sstep(.06, .2, r); const l = (.27 + .23 * t) * (1 + .5 * sstep(.36, .16, r)); col(o, l, l * .93, l * .84, .12, .3);
}
const film = (x, y) => { const e = sdBox(x, y, .485, .485, .1), n = noise(x * 6 + 30, y * 6 + 30, 7), f = noise(x * 21 + 30, y * 21 + 30, 8), r = Math.hypot(x, y), a = Math.min(Math.abs(x), Math.abs(y)), near = Math.max(Math.exp(-Math.max(0, .115 - a) / .03) * sstep(.2, .3, r), Math.exp(-Math.max(0, .29 - r) / .04)); return [178 + 50 * n, 200 + 40 * n, 228 + 20 * n, sstep(0, -.02, e) * (.1 + .2 * n * f * 2 + .34 * near)]; };

/* ---- black ICE: a wet red eye behind eight claws ---- */
const CLAWS = 8, BASE = .4;
function denFn(x, y, o) { const r = Math.hypot(x, y), e = edgeOf(x, y), an = Math.atan2(y, x), t = Math.cos(an * CLAWS * 2); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = swell(e, .07, .09) - .015 * (t < 0 ? -t : 0) * sstep(.4, .3, -e); flesh(o, .055, .28); if (r < .36) { o.h = .08 - .16 * sstep(.36, .27, r); flesh(o, .03, .2); o.h += .01 * Math.sin(an * 40); } }
function clawFn(rot) {   // base at (0, 0), curling to the tip; `rot` is its place round the eye
  const c = Math.cos(rot), s = Math.sin(rot);
  return (x, y, o) => {
    const u = -(x * c + y * s), v = y * c - x * s, t = clamp((u + .03) / .34), mid = .34 * u * u * 2.6 - .02 * t, w = .062 * (1 - t) ** .75 + .004, e = Math.max(Math.abs(v - mid) - w, u - .315, -u - .055 + v * v * 4); o.a = .5 - e * RES * .9; if (o.a <= 0) return;
    o.h = .1 + .06 * Math.sin(Math.min(1, t * 1.4) * Math.PI / 2) + 1.05 * Math.sqrt(Math.max(0, w * w - (v - mid) ** 2)); bone(o, lerp(.13, .3, t), .26); const g0 = mod(u / .038); if (t < .5 && g0 < .25) { o.h -= .008; bone(o, .07, .4); }
  };
}

/* ---- start and finish ---- */
function heartFn(x, y, o) {
  let e = Math.hypot((x + .01) / .92, (y + .055) / 1.04) - .19; e = smin(e, Math.hypot(x + .035, (y - .1) * .92) - .155, .12); e = smin(e, sdSeg(x, y, -.08, -.18, -.14, -.36) - .058, .06); e = smin(e, sdSeg(x, y, .05, -.2, .09, -.38) - .05, .05); e = smin(e, sdSeg(x, y, -.06, .2, -.1, .38) - .045, .07); e = smin(e, sdSeg(x, y, .1, 0, .32, 0) - .072, .07);
  o.a = .5 - e * RES; o.pd = Math.hypot(x, y); if (o.a <= 0) return; const n = noise(x * 7 + 20, y * 7 + 20, 4); o.h = swell(e, .17, .24) + .01 * n; col(o, .24 + .06 * n, .15, .15, .16, .22);
  const v = Math.abs(noise(x * 6 + 40, y * 6 + 40, 9) - .5), w = Math.abs(noise(x * 10 + 60, y * 8 + 60, 12) - .5); const vein = Math.max(sstep(.05, .015, v), .7 * sstep(.05, .015, w)); o.h += .014 * vein; o.r = lerp(o.r, .3, vein * .6); o.g = lerp(o.g, .32, vein * .6); o.b = lerp(o.b, .1, vein * .6);
  if (Math.abs(y) > .23) { const t = mod(y / .042); if (t < .6) { o.h += .016; bone(o, .34, .34); } } if (x > .17 && Math.abs(y) < .1) spine(o, Math.abs(y), (x + .02) * 9, .1);
}
/* The honeycomb: cells packed six round one. Returns the distance to a wall and the cell's own number. */
function comb(x, y, s) { let m1 = 9, m2 = 9, id = 0; const b = Math.round(y / s * 1.1547), a = Math.round(x / s - b / 2); for (let j = b - 1; j <= b + 1; j++) for (let i = a - 1; i <= a + 1; i++) { const d = Math.hypot(x - (i + j / 2) * s, y - j * s * .866); if (d < m1) { m2 = m1; m1 = d; id = hash(i + 20, j + 20, 6); } else if (d < m2) m2 = d; } return [(m2 - m1) / 2, m1, id]; }
const SAC = .232, sacE = (x, y) => Math.hypot(x, y * .84) - SAC;
function sacFn(x, y, o) {
  const e0 = Math.min(Math.hypot(x * 1.04, y * .8) - .335), s = sacE(x, y), an = Math.atan2(y * .84, x); o.pd = Math.hypot(x, y); let e = e0 + .012 * Math.cos(an * 14); e = smin(e, sdBox(x + .3, y, .08, .1, .03), .05); o.a = .5 - e * RES; if (o.a <= 0) return;
  const t = Math.cos(an * 14); o.h = swell(e, .07, .15) + .022 * t * sstep(.02, .06, s); bone(o, .26 + .1 * t, .36);
  if (s < .012) { const [w, , id] = comb(x, y, .088), dome = .2 * Math.sqrt(Math.max(0, 1 - ((s + SAC) / (SAC + .012)) ** 2)); o.h = .08 + dome + .022 * sstep(.017, .004, w); if (w < .011) bone(o, .3, .24); else { col(o, .12, .14, .05, .3, .1); lampOn(o, LIVE, .03 + .07 * id); } }
  if (x < -.24 && Math.abs(y) < .1) spine(o, Math.abs(y), (x + .02) * 9, .1);
}
/* The case: cartilage grown over a metal frame. Ribs above and below, bundles of segmented tubes down the sides. */
function caseFn(n, res) {
  const g = n / 2, tag = Math.min(1.5, g * .62);
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), i0 = sdBox(x, y, g, g); if (i0 < -.02) { o.a = 0; return; }
    const an = Math.atan2(ay - g, ax - g), e = sdBox(x, y, g + .68, g + .49, .3) + .012 * Math.cos((ay > g ? x : y) * 25.13); o.a = .5 - e * res; if (o.a <= 0) return; const k = noise(x * 2.4 + 30, y * 2.4 + 30, 5); o.h = swell(e, .14, .15); flesh(o, .1 + .05 * k, .36);
    if (i0 < .05) { o.h = .08 + .045 * clamp(i0 / .03); metal(o, .13, .34); return; } if (i0 < .068) { o.h -= .05; return; }
    const kx = ax - g - .36, ky = ay - g - .2, kr = Math.hypot(kx, ky);
    if (kr < .235) { const t = mod(kr / .062 + Math.atan2(ky, kx) / TAU); o.h = .13 + .55 * Math.sqrt(.235 ** 2 - kr * kr) - (t < .24 ? .022 : 0); bone(o, t < .24 ? .14 : .3, .36); return; }   // a knuckle in each corner, grown in a spiral
    if (ay > g) {
      const v = ay - g - .27, l = Math.abs(v) / .2, s = x + (y < 0 ? -1 : 1) * v * v * 1.5 * clamp(x * 2, -1, 1), t = mod(s / .125) - .5, rib = Math.sqrt(Math.max(0, 1 - (t / .41) ** 2)) * Math.sqrt(Math.max(0, 1 - l * l));
      if (rib > 0) { o.h = .1 + .085 * rib; bone(o, .13 + .15 * rib + .05 * k, .4); } else { o.h -= .03; flesh(o, .045, .3); }
      if (y < 0) { const p = sdBox(x, v, tag, .135, .13); if (p < .035) { o.h = .13 + swell(p - .035, .035, .05); bone(o, .27, .34); } if (p < 0) { o.h = .17 - .05 * clamp(-p / .03); flesh(o, .045, .2); } }
    } else {
      const w = ax - g; o.h = .02; flesh(o, .04, .3);
      for (const [c, r, f, l] of [[.17, .078, 11, .26], [.34, .092, 8, .17], [.52, .085, 10, .22]]) { const u = w - c - .022 * Math.sin(y * 2.1 + c * 20 + (x > 0 ? 2 : 0)), t = mod(y * f + c * 7) - .5, q = r * (.84 + .16 * Math.sqrt(1 - 4 * t * t)); if (Math.abs(u) < q) { o.h = .03 + 1.15 * Math.sqrt(q * q - u * u); bone(o, Math.abs(t) < .36 ? l + .06 * k : l * .4, .36); } }
      const f = Math.abs(y - Math.round(y)); if (f < .055 && w < .63) { o.h = .13 + swell(f - .055, .025, .035); metal(o, .15, .34); if (Math.hypot(w - .34, f) < .03) { o.h += .012; col(o, .3, .2, .1, 0, .2); lampOn(o, GOLD, .6); } }
    }
  };
}

/* ---- the hall: ribs, tubes and a spine overhead, marched in 3D once, small and soft ---- */
function hallD(x, y, z) {
  const r = Math.hypot(x * .96, y), a = Math.atan2(y, x), zr = mod(z, 3.4) - 1.7, st = TAU / 18, ak = mod(a, st) - st / 2; let d = 5.5 - r;
  d = smin(d, Math.hypot(ak * r, r - 5.25) - .4 - .07 * Math.cos(z * 7 + Math.floor(a / st) * 2), .25);
  d = smin(d, Math.hypot(zr, (r - 4.75) * .8) - .55 - .1 * Math.cos(a * 22), .22);
  return smin(d, Math.hypot(x, y - 4.3) - .5 - .2 * Math.cos(z * 5.54), .5);
}
const mouthD = (x, y, z) => Math.hypot(Math.abs(x) - 5.1, y - .9, mod(z - 1.7, 6.8) - 3.4);   // an opening in every second bay
function* hall(W, H) {
  const w = 230, h = Math.round(w * H / W), c = canvasOf(w, h), X = c.getContext('2d'), im = X.createImageData(w, h), asp = H / W, k0 = asp > 1 ? .62 : .6 * W / H;
  for (let j = 0, i = 0; j < h; j++) {
    for (let k = 0; k < w; k++, i += 4) {
      let dx = ((k + .5) / w - .5) * 2 * k0, dy = -((j + .5) / h - .27) * 2 * k0 * asp, dz = 1; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; let t = .2, haze = 0, hit = 0;
      for (let q = 0; q < 120 && t < 60; q++) { const x = dx * t, y = dy * t, z = 1 + dz * t, d = hallD(x, y, z), m = mouthD(x, y, z), st = Math.max(.03, Math.min(d * .7, .3 + m * .5)); haze += st * .05 / (.35 + m * m) * Math.exp(-t * .035); if (d < .012 + t * .002) { hit = 1; break; } t += st; }
      const x = dx * t, y = dy * t, z = 1 + dz * t; let li = 0, em = 0, warm = 0;
      if (hit) {
        const e = .12, d0 = hallD(x, y, z); let nx = hallD(x + e, y, z) - d0, ny = hallD(x, y + e, z) - d0, nz = hallD(x, y, z + e) - d0; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        const ao = clamp(hallD(x + nx * .8, y + ny * .8, z + nz * .8) * 1.35, .06, 1) ** 1.6, m = mouthD(x, y, z); em = 1.1 * sstep(1.15, .5, m); li = .02 + .3 * Math.max(0, .35 + nz * .45 + ny * .25) * clamp(t / 14);
        const bz = Math.round((z - 5.1) / 6.8) * 6.8 + 5.1; for (const s of [-1, 1]) { const vx = s * 4.4 - x, vy = .9 - y, vz = bz - z, L2 = vx * vx + vy * vy + vz * vz, L = Math.sqrt(L2); li += Math.max(0, (nx * vx + ny * vy + nz * vz) / L * .6 + .4) * 4.6 / (3 + L2); }
        const rz = Math.abs(mod(z, 3.4) - 1.7), ang = Math.atan2(y, x); li *= (.2 + 1.5 * sstep(.95, .1, rz) * (.72 + .28 * Math.cos(ang * 22))) * ao * (.55 + .75 * noise(x * 1.3 + z, y * 1.3 + z * .5, 21)); warm = 1;
      }
      const f = Math.exp(-t * .04), axis = Math.exp(-(dx * dx + dy * dy) * 9), low = 1 - Math.exp(-Math.max(0, -dy) * t * .04), F = (1 - f) ** 1.6 * (.05 + .42 * axis) + low * .02 + haze * .75;
      const R = (li * .42 * warm + em * .3) * f + F * .56, G = (li * .33 * warm + em * .52) * f + F * .72, B = (li * .33 * warm + em * .85) * f + F * 1.05; [R, G, B].forEach((v, r) => { im.data[i + r] = toByte(v * .62) + (hash(k, j, r) - .5) * 2; }); im.data[i + 3] = 255;
    }
    if (j % 6 === 5) yield;
  }
  X.putImageData(im, 0, 0); const f = canvasOf(w * 2, h * 2), y = f.getContext('2d'); y.imageSmoothingQuality = 'high';
  for (let k = 0; k < 11; k++) { const a = k * 2.4, d = 2.4 * Math.sqrt(k / 10); y.globalAlpha = 1 / (k + 1); y.drawImage(c, Math.cos(a) * d - 2, Math.sin(a) * d - 2, w * 2 + 4, h * 2 + 4); }
  return f;
}
/* A growth that hangs in the fog: a ribbed cap over a glowing honeycomb. Its tendrils are drawn live. */
function capFn(x, y, o) {
  const top = y + .16, dome = Math.hypot(x / .47, Math.min(0, top - .16) / .36 ) - 1, skirt = .012 * Math.cos(x * 60), e = Math.max(dome * .36, y - .06 - skirt - .05 * Math.cos(x * 3.2)); o.a = clamp(.5 - e * 70); if (o.a <= 0) return;
  const u = clamp(x / .47 / Math.sqrt(Math.max(.05, 1 - Math.min(1, ((top - .16) / .36) ** 2))), -1, 1), rib = Math.cos(Math.asin(u) * 13); o.h = .3 * Math.sqrt(Math.max(0, 1 - Math.min(1, (dome + 1) ** 2))) + .014 * rib; bone(o, .2 + .07 * rib, .4); o.b *= 1.5;
}

THEMES.biomech = {
  name: 'Biomech', bend: BEND, motion: {up: .165, turn: .325, down: .135},
  *bake() {
    const P = this.pic; P.plate = {}; P.lamp = {}; P.rings = {}; P.pore = {};
    for (const kind of ['I', 'L', 'T']) {
      for (const v of [1, 0]) { const m = makeMap(RES, 1, 1, plateFn(kind, v), {dirt: .8}); yield; P.plate[kind + v] = []; for (let q = 0; q < 4; q++) { P.plate[kind + v].push(shade(m, env, {q})); yield; } P.lamp[kind + v] = lamplight(m, LIVE1, {up: .13, reach: .085, power: 1.15}); yield; }
      const m = makeMap(RES, 1, 1, plateFn(kind, 0, true), {dirt: .3}); P.rings[kind] = [0, 1, 2, 3].map(q => shade(m, env, {q})); yield;
      P.pore[kind] = paint(100, 1, 1, (x, y) => { let a = 0; for (const [px, py, r] of PORES[kind]) { const q = Math.hypot(x - px, y - py) / r; a += .6 * Math.exp(-q * q * 1.8) + .12 * Math.exp(-q * q * .3); } return [...MIST, a]; });
      P['spill' + kind] = paint(60, 2, 2, (x, y) => { const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(wireD(kind, clamp(x, -.5, .5), clamp(y, -.5, .5), BEND) * .85, out); return [...LIVE, .3 * Math.exp(-d * d * 15) * sstep(.5, .18, out)]; }); yield;
    }
    P.well = shade(makeMap(RES, 1, 1, wellFn, {dirt: .5}), env); P.strand = strand(); yield;
    { const m = makeMap(RES, .2, .3, jointFn, {dirt: .3}); P.joint = [shade(m, env), shade(m, env, {q: 1})]; P.jointLit = lamplight(m, LIVE1, {at: [0, 0], up: .3, reach: .1, power: 1.2}); }
    { const m = makeMap(RES, .5, .5, shellFn, {dirt: .7}); P.shell = [0, 1, 2, 3].map(q => shade(m, env, {q})); yield; P.shellHot = lamplight(m, [.9, 1.1, 1.5], {at: [-.2, -.2], up: .25, reach: .16, power: 1.8}); } P.film = paint(RES, 1, 1, film); yield;
    const den = makeMap(RES, 1, 1, denFn, {dirt: .4}); P.den = shade(den, env); P.denRed = lamplight(den, [1.8, .03, .012], {at: [0, 0], up: .2, reach: .16, power: 1.1}); yield;
    P.claw = []; P.clawRed = []; for (let k = 0; k < CLAWS; k++) { const a = k * TAU / CLAWS, m = makeMap(RES, .8, .8, clawFn(a), {dirt: .4}); P.claw.push(shade(m, env)); P.clawRed.push(lamplight(m, [1.9, .03, .012], {at: [-BASE * Math.cos(a), -BASE * Math.sin(a)], up: .1, reach: .13, power: .8})); if (k % 2) yield; }
    P.eye = paint(RES, .64, .64, (x, y) => { const r = Math.hypot(x, y) / .29, a = Math.atan2(y, x), ball = Math.sqrt(Math.max(0, 1 - r * r)), vein = sstep(.07, .01, Math.abs(noise(x * 17 + 30, y * 17 + 30, 3) - .5)) * sstep(.45, .8, r), f = .55 + .75 * noise(mod(a / TAU * 40, 40) + 2, r * 3, 5), iris = sstep(.62, .52, r), pupil = sstep(.2, .15, r), l = (.25 + .75 * ball) * clamp(.75 - (x + y) * 1.2); return [lerp(118 * l + 60 * vein * l, 255 * f * (1 - .35 * r), iris) * (1 - pupil), lerp(30 * l, 60 * f * Math.exp(-(((r - .24) / .13) ** 2)) + 6, iris) * (1 - pupil), lerp(30 * l, 10, iris) * (1 - pupil), sstep(1, .95, r)]; });
    P.wet = paint(RES, .64, .64, (x, y) => { const r = Math.hypot(x, y) / .29; return [225, 232, 255, .75 * sstep(1, .3, Math.hypot((x + .075) / .05, (y + .1) / .032)) + .16 * sstep(1, .9, r) * sstep(.6, 1, r) * clamp(-x - y + .1) * 3]; }); yield;
    const ht = makeMap(RES, .72, .9, heartFn, {dirt: .5}), sc = makeMap(RES, .8, .96, sacFn, {dirt: .5}); P.heart = shade(ht, env); P.heartLit = lamplight(ht, LIVE1, {at: [0, 0], up: .42, reach: .13, power: .55}); yield; P.sac = shade(sc, env); P.sacLit = lamplight(sc, LIVE1, {at: [0, 0], up: .5, reach: .24, power: 1.6}); yield;
    P.veins = paint(RES, .72, .9, (x, y) => { const e = Math.min(Math.hypot((x + .01) / .92, (y + .055) / 1.04) - .19, Math.hypot(x + .035, (y - .1) * .92) - .155), v = Math.abs(noise(x * 6 + 40, y * 6 + 40, 9) - .5), w = Math.abs(noise(x * 10 + 60, y * 8 + 60, 12) - .5); return [205, 240, 70, sstep(.01, -.06, e) * (.8 * Math.exp(-((v / .025) ** 2)) + .45 * Math.exp(-((w / .025) ** 2)) + .08)]; });
    P.cells = paint(RES, .6, .7, (x, y) => { const s = sacE(x, y), [w, m, id] = comb(x, y, .088), k = Math.exp(-((m / .04) ** 2)), l = .55 + .45 * id; return [lerp(140, 250, k * l), lerp(190, 255, k * l), lerp(8, 160, k * l), sstep(0, -.03, s) * sstep(.006, .02, w) * l]; }); yield;
    P.shadow = paint(60, 1.7, 1.7, (x, y) => [2, 0, 4, .8 * sstep(.22, -.14, sdBox(x, y, .44, .44, .2))]); P.under = paint(80, 1.2, 1.2, (x, y) => [2, 0, 4, .8 * sstep(.05, -.04, sdBox(x, y, .46, .46, .2))]);
    P.cap = shade(makeMap(190, 1.04, .7, capFn, {dirt: .5}), env); P.capSac = paint(190, .8, .7, (x, y) => { const e = Math.hypot(x / .27, y / .25) - 1, [w, m, id] = comb(x + .02 * Math.sin(y * 9), y, .078), k = Math.exp(-((m / .035) ** 2)) * (.45 + .55 * id), dome = clamp(1 - (e + 1) ** 2 * .7); return [lerp(66, 226, k) * dome, lerp(74, 238, k) * dome, lerp(30, 96, k) * dome, sstep(0, -.1, e) * lerp(.72, .95, sstep(.012, .004, w))]; });
    P.bead = paint(60, 1, 1, (x, y) => { const r = Math.hypot(x, y) * 2, l = clamp(.55 - (x * .8 + y * .7)) + .12; return [168 * l, 156 * l, 178 * l, sstep(1, .7, r)]; }); yield;
    P.pick = shade(makeMap(RES, .5, .5, (x, y, o) => { const t = clamp((y + .19) / .3), e = y > .06 ? Math.hypot(x, y - .06) - .11 : Math.abs(x) - .11 * t ** 1.3; o.a = .5 - Math.max(e, -y - .2) * RES; if (o.a <= 0) return; o.h = swell(e, .09, .12); col(o, .3, .5, .72, .2, .12); lampOn(o, MIST, .3); }, {dirt: 0}), env); yield;
  },
  *fit({W, H, D, n, cs}) {
    const F = this.fitted, size = W + 'x' + H; if (this.hallFor !== size) { this.hallC = yield* hall(W, H); this.hallFor = size; this.tintFor = null; }
    const res = Math.min(RES, cs * D), key = n + ',' + res; if (this.caseKey !== key) { const m = makeMap(res, n + 1.44, n + 1.06, caseFn(n, res), {dirt: .8}); yield; this.caseC = shade(m, env); this.caseKey = key; } F.box = this.caseC; yield;
    const U = 40, w = (W - 12) / U, h = 52 / U, slot = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .12, .12), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .26), sdBox(x, y - .2, 1.05, .27, .26), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .26));
    F.gauge = shade(makeMap(U * D, w, h, (x, y, o) => { const e = sdBox(x, y, w / 2 - .03, h / 2 - .03, .42) + .015 * Math.cos(x * 16), s = slot(x, y), t = Math.cos(x * 25 + 3 * (y - .2) * Math.sign(x)); o.a = .5 - e * U * D; if (o.a <= 0) return; o.h = swell(e, .16, .16) + .022 * t * sstep(.05, .14, s); bone(o, .16 + .05 * t, .4); if (s < .06) { o.h = .15 + swell(s - .06, .05, .045); bone(o, .27, .34); } if (s < 0) { o.h = .16 - .1 * clamp(-s / .05); flesh(o, .03, .16); } }, {dirt: .6}), env); this.U = U; yield;
  },

  ground(g, {W, H, D, depth, now, still, sinceCrack}) {
    const step = Math.round(depth * 24), key = this.hallFor + step + D;
    if (this.tintFor !== key) {   // cold blue fog at first, violet by grid 13
      this.tintFor = key; const c = this.tint = canvasOf(W * D, H * D), x = c.getContext('2d'), d = step / 24, hue = d < .5 ? lerp(212, 238, d * 2) : lerp(238, 272, d * 2 - 1); x.imageSmoothingQuality = 'high'; x.drawImage(this.hallC, 0, 0, c.width, c.height);
      x.globalCompositeOperation = 'color'; x.globalAlpha = .55; x.fillStyle = `hsl(${hue},38%,50%)`; x.fillRect(0, 0, c.width, c.height); this.fog = d < .5 ? [90, 130, 200] : [Math.round(lerp(96, 140, d * 2 - 1)), Math.round(lerp(124, 96, d * 2 - 1)), 200];
    }
    const t = still ? 4 : now, blaze = clamp(1 - sinceCrack / 2.4), add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); }, S = Math.min(W, H * .62), hy = H * .27;
    g.drawImage(this.tint, 0, 0, W, H); add(() => { glow(g, W / 2, hy, S * .5, this.fog, .12 + .03 * Math.sin(t * .5), S * .3); });
    // three growths drift in the fog, far to near
    const side = W > H; [[.5, .3, .2, 0], [side ? .1 : .17, side ? .36 : .225, .27, 2.4], [side ? .9 : .84, side ? .34 : .25, .33, 4.6]].forEach(([px, py, k, ph], i) => { this.growth(g, W * px + S * .02 * Math.sin(t * .21 + ph), H * py + S * .018 * Math.sin(t * .43 + ph), S * k, t, ph, .5 + .2 * i, blaze); if (i < 2) add(() => glow(g, W * (.5 + .2 * Math.sin(t * .05 + i)), hy + S * .06, S * .75, this.fog, .13, S * .22)); });
    add(() => {
      for (const [px, py, r, a, sp] of [[.2, .36, .8, .07, .06], [.85, .5, .7, .06, .045], [.5, .9, .9, .1, .05]]) glow(g, W * (px + .14 * Math.sin(t * sp + px * 9)), H * (py + .02 * Math.sin(t * sp * 1.7)), W * r, this.fog, a, S * r * .3);
      for (let k = 0; k < 26; k++) { const z = .4 + hash(k, 3, 8), x = mod(hash(k, 1, 8) + t * .006 * z + .02 * Math.sin(t * .3 + k), 1) * W, y = mod(hash(k, 2, 8) - t * .011 * z, 1) * H, a = .3 + .3 * Math.sin(t * .8 + k * 2); glow(g, x, y, 1.6 + 2.6 * z * z, blaze > 0 && k % 2 ? LIVE : [190, 200, 235], a * .8 + .4 * blaze); }
      if (blaze > 0) glow(g, W / 2, H * .4, W * 1.1, LIVE, .2 * blaze ** 2, H * .5);
    });
  },
  /* A growth: tendrils of beads that sway, the honeycomb, the cap that opens and closes like a bell. */
  growth(g, x, y, S, t, ph, a, blaze) {
    const P = this.pic, b = Math.sin(t * .9 + ph), w = 1 + .035 * b, bead = P.bead.c; g.save(); g.globalAlpha = a; g.translate(x, y);
    for (let k = 0; k < 7; k++) { const u = (k - 3) / 3, len = S * (.95 + .5 * hash(k, 1, 4 + ph | 0)), N = 26; for (let j = 0; j < N; j++) { const v = j / N, sway = Math.sin(t * .8 + ph + k * 1.3 - v * 3.2) * .1 * v + Math.sin(t * .37 + k) * .06 * v, r = S * (.034 * (1 - v) ** .7 + .007) * (j % 2 ? 1 : .82); g.drawImage(bead, S * (u * .33 * w * (1 - .25 * v) + sway) - r, len * v * .9 + S * .02 - r, 2 * r, 2 * r); } }
    const im = (p, dy, sx) => g.drawImage(sizedTo(p, S * D), -p.w * S * sx / 2, dy * S - p.h * S / sx / 2, p.w * S * sx, p.h * S / sx); im(P.capSac, .1, 1 + .02 * b); g.globalCompositeOperation = 'lighter'; glow(g, 0, S * .13, S * .36, LIVE, a * (.2 + .06 * b + .5 * blaze)); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a; im(P.cap, -.1, w); g.restore();
  },

  still(g, {X, Y, cs, n, x0, y0, tiles, links, s}) {
    const P = this.pic, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
    g.save(); g.shadowColor = 'rgba(2,0,6,.9)'; g.shadowBlur = cs * .5 * D; g.shadowOffsetY = cs * .18 * D; g.fillStyle = '#0a080c'; g.fillRect(cx - (n / 2 + .4) * cs, cy - (n / 2 + .22) * cs, (n + .8) * cs, (n + .44) * cs); g.restore();
    put(g, this.fitted.box, cx, cy, cs); tiles.forEach((t, i) => put(g, P.well, X(i), Y(i), cs)); tiles.forEach((t, i) => { if (!t.busy) this.tendons(g, X(i), Y(i), cs); });
    tiles.forEach((t, i) => { if (t.busy) return; put(g, P.under, X(i), Y(i) + cs * .02, cs); if (t.kind) this.plate(g, t, X(i), Y(i), cs); else put(g, P.den, X(i), Y(i), cs); });
    g.save(); g.globalCompositeOperation = 'source-atop'; const f = g.createLinearGradient(x0, y0 - cs, x0 + n * cs * .7, y0 + (n + 1) * cs); f.addColorStop(0, 'rgba(160,185,240,.15)'); f.addColorStop(.4, 'rgba(110,100,150,0)'); f.addColorStop(1, 'rgba(18,4,30,.34)'); g.fillStyle = f; g.fillRect(x0 - cs, y0 - cs, (n + 2) * cs, (n + 2) * cs); g.restore();
    for (const l of links) this.joint(g, l, x0 + l.x * cs, y0 + l.y * cs, cs);
    put(g, P.under, x0 - .34 * cs, y0 + (s.grid.r0 + .5) * cs, cs, {scale: .74, a: .55}); put(g, P.under, x0 + (n + .33) * cs, y0 + (s.grid.r1 + .5) * cs, cs, {scale: .74, a: .55});
    g.save(); g.font = `400 ${cs * .16}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(222,212,190,.85)'; g.shadowColor = '#7f9ad8'; g.shadowBlur = cs * .1 * D; g.fillText('WINTERMUTE'.split('').join('\u2009\u200a'), cx, y0 - .27 * cs); g.restore();
  },
  key: t => t.kind + (t.v < .5 ? 1 : 0),
  /* A plate at rest, or twisting: its middle goes first and the rim follows, so it is wrung round like flesh, not turned like a wheel. */
  plate(g, t, x, y, cs, scale = 1, set = this.pic.plate[this.key(t)]) {
    const q = t.rot % 4, u = t.part; if (!u) { put(g, set[q], x, y, cs, {rot: q * Math.PI / 2, scale}); return; }
    const mix = turning(u), N = 28; for (let k = 0; k < N; k++) { const r = 1 - k / N, a = (t.rot + turning(clamp(u * 1.5 - .5 * r))) * Math.PI / 2; g.save(); if (k) { g.beginPath(); g.arc(x, y, r * .62 * cs * scale, 0, TAU); g.clip(); } put(g, set[q], x, y, cs, {rot: a, scale}); put(g, set[(q + 1) % 4], x, y, cs, {rot: a, scale, a: mix}); g.restore(); }
  },
  /* Four strands of muscle from the knuckles to the plate. They haul it round, let go and take the next hold. */
  tendons(g, x, y, cs, u = 0, lift = 0) {
    const c = sizedTo(this.pic.strand, cs * D), hold = u < .62 ? turning(clamp(u / .62)) * .62 : .62 * (1 - sstep(.62, 1, u)), pull = Math.sin(clamp(u) * Math.PI);
    for (let k = 0; k < 4; k++) { const a = (k + .5) * Math.PI / 2, b = a + hold * Math.PI / 2, ax = x + Math.cos(a) * .665 * cs, ay = y + Math.sin(a) * .665 * cs, r = (.5 - .06 * pull) * cs, bx = x + Math.cos(b) * r, by = y + Math.sin(b) * r, L = Math.hypot(bx - ax, by - ay), w = cs * .2 * (1 + .5 * lift + .3 * pull); g.save(); g.translate((ax + bx) / 2, (ay + by) / 2); g.rotate(Math.atan2(by - ay, bx - ax)); g.drawImage(c, -L / 2, -w / 2, L, w); g.restore(); }
  },
  joint(g, l, x, y, cs, lit = 0) { if (l.shut <= 0) return; const u = l.shut * l.shut * (3 - 2 * l.shut), o = {rot: l.across ? 0 : Math.PI / 2, a: u, scale: lerp(.45, 1, u) + .16 * Math.sin(u * Math.PI)}; put(g, this.pic.joint[l.across ? 0 : 1], x, y, cs, o); if (lit > 0) put(g, this.pic.jointLit, x, y, cs, {...o, a: u * lit, add: true}); },

  live(g, v, dt) {
    const {X, Y, cs, n, x0, y0, tiles, links, lit, s, now, still, coreGlow, sinceLost, sinceCrack} = v, P = this.pic, jx = x0 - .34 * cs, jy = y0 + (s.grid.r0 + .5) * cs, vx = x0 + (n + .33) * cs, vy = y0 + (s.grid.r1 + .5) * cs;
    const dying = s.end ? clamp(1 - sinceLost / 1.3) ** 1.5 : 1, surge = clamp(1 - sinceCrack / 1.5), add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
    // the heart: two knocks and a rest, faster while the core gives way
    const hb = still ? .15 : mod(now * (surge > 0 ? 1.9 : 1.05)), beat = still ? .3 : Math.exp(-(((hb - .12) / .07) ** 2)) + .6 * Math.exp(-(((hb - .34) / .08) ** 2)), wave = i => { const d = Math.hypot(X(i) - vx, Y(i) - vy) / cs / (n + 1); return clamp((sinceCrack / .95 - d) / .35); };
    // plates breathe out as they settle, and all of them, one after another, when the core cracks
    const breath = tiles.map((t, i) => { if (still || !t.kind || t.busy) return 0; const u = (now - t.at) / .42, w = sinceCrack < 1.6 ? wave(i) : 0; return (u < 1 ? .055 * Math.sin(u * Math.PI) * (1 - u) * 1.6 : 0) + (w > 0 && w < 1 ? .05 * Math.sin(w * Math.PI) : 0); });
    tiles.forEach((t, i) => { if (breath[i] > .001) this.plate(g, t, X(i), Y(i), cs, 1 + breath[i]); });
    tiles.forEach((t, i) => { if (!t.kind || t.busy) return; const rot = t.rot % 4 * Math.PI / 2, a = t.lit * dying; if (t.v >= .5) put(g, P.pore[t.kind], X(i), Y(i), cs, {rot, a: (still ? .5 : .5 + .26 * Math.sin(now * 1.1 + t.v * 40)) + 5 * breath[i], add: true}); if (a > 0) { put(g, P.lamp[this.key(t)], X(i), Y(i), cs, {rot, scale: 1 + breath[i], a: a * (.86 + .14 * beat), add: true}); put(g, P['spill' + t.kind], X(i), Y(i), cs, {rot, a: a * (.42 + .3 * surge), add: true}); } });
    this.fluid(g, v, dying, surge);
    // bone in front of the light: vertebrae and joints
    tiles.forEach((t, i) => { if (t.lit > 0 && t.kind && !t.busy) { const rot = t.rot % 4; put(g, P.rings[t.kind][rot], X(i), Y(i), cs, {rot: rot * Math.PI / 2, scale: 1 + breath[i], a: .92}); } });
    for (const l of links) { const a = Math.min(l.a < 0 ? 1 : tiles[l.a].lit, l.b < 0 ? 1 : tiles[l.b].lit) * dying, br = (breath[l.a] || 0) + (breath[l.b] || 0); if (a > 0 || br > 0) this.joint(g, l, x0 + l.x * cs, y0 + l.y * cs, cs, a); }
    this.pulses(g, v, dying, surge);
    put(g, P.heart, jx, jy, cs, {scale: .97 + .06 * beat}); put(g, P.heartLit, jx, jy, cs, {scale: .97 + .06 * beat, a: (.25 + .5 * beat) * dying, add: true}); put(g, P.veins, jx, jy, cs, {scale: .97 + .06 * beat, a: (.22 + .55 * beat) * dying, add: true}); add(() => glow(g, jx, jy, cs * .5, LIVE, (.2 + .25 * beat) * dying));
    this.sac(g, v, vx, vy, dying, surge); this.eyes(g, v, dt); this.shells(g, v);
    // a breath of mist round a plate that has just settled
    if (!still) add(() => tiles.forEach((t, i) => { const u = (now - t.at) / .6; if (!t.kind || t.busy || u >= 1) return; for (let k = 0; k < 10; k++) { const a = (k + hash(i, k, 3)) * TAU / 10, r = cs * (.44 + .24 * Math.sqrt(u)); glow(g, X(i) + Math.cos(a) * r, Y(i) + Math.sin(a) * r - cs * .06 * u, cs * (.12 + .16 * u), MIST, .34 * (1 - u) ** 1.6); } }));
    // plates being wrung round: drawn in, hauled by their tendons
    tiles.forEach((t, i) => { if (t.busy) { put(g, P.under, X(i), Y(i), cs, {a: .5 * (1 - t.lift)}); this.tendons(g, X(i), Y(i), cs, t.part, sstep(0, 1, t.lift)); } });
    tiles.forEach((t, i) => { if (!t.busy) return; const x = X(i), y = Y(i), h = sstep(0, 1, t.lift), sc = 1 + .1 * h - .13 * Math.sin(t.part * Math.PI); put(g, P.shadow, x + cs * .06 * h, y + cs * .11 * h, cs, {a: .35 + .45 * h, scale: sc}); this.plate(g, t, x, y - cs * .03 * h, cs, sc); });
    if (surge > 0 && !still) add(() => { for (let k = 0; k < 46; k++) { const d = hash(k, 1, 9) * .5, u = (sinceCrack - d) / 1; if (u <= 0 || u >= 1) continue; const x = lerp(vx, x0 + hash(k, 2, 9) * n * cs, u ** .6), y = lerp(vy, y0 + hash(k, 3, 9) * n * cs, u ** .6) - cs * .5 * u; glow(g, x, y, cs * (.05 + .07 * hash(k, 4, 9)), k % 3 ? LIVE : PALE, .9 * Math.sin(u * Math.PI)); } });
  },
  /* The fluid, seen between the vertebrae. */
  fluid(g, v, dying, surge) {
    const {cs, x0, y0, s, n, coreGlow} = v, runs = liveRuns(v); if (!runs.length || dying <= 0) return; const jy = y0 + (s.grid.r0 + .5) * cs, vy = y0 + (s.grid.r1 + .5) * cs, p = new Path2D();
    runs.unshift([[x0 - .1 * cs, jy], [x0, jy]]); if (coreGlow > 0) runs.push([[x0 + n * cs, vy], [x0 + (n + .1) * cs, vy]]); for (const r of runs) r.forEach((c, i) => i ? p.lineTo(...c) : p.moveTo(...c));
    const line = (w, c, a) => { g.lineWidth = w * cs; g.strokeStyle = rgba(c, clamp(a * dying)); g.stroke(p); }; g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    line(.165, [70, 96, 0], .9); line(.14, [120, 162, 0], 1); line(.105, [168, 214, 10], 1); line(.066, [206, 242, 60], .9); line(.028, [242, 255, 176], .9);
    g.globalCompositeOperation = 'lighter'; for (const [w, a] of [[.42, .045], [.3, .07]]) line(w * (1 + .4 * surge), LIVE, a * (1 + surge)); g.restore();
  },
  /* What the heart sends along the line: a swelling of pale fluid that passes from plate to plate. */
  pulses(g, v, dying, surge) {
    if (v.still || dying <= 0) return; const {X, Y, cs, lit, now} = v, order = new Map(); g.save(); g.globalCompositeOperation = 'lighter';
    for (const [i, o] of lit) { const k = o.parent >= 0 ? order.get(o.parent) + 1 : 0; order.set(i, k); if (o.p < 1) continue; const f = mod((now * (surge > 0 ? 1.9 : 1.05) - .12) * 5 - k, 5); if (f >= 1) continue; const outs = sides(o.m).filter(b => b !== o.from); for (const b of outs) { const c = curve(o.from, b, outs.length > 1 ? 0 : BEND), at = f * (c.length - 1), q = Math.floor(at), a = c[q], z = c[Math.min(c.length - 1, q + 1)], x = X(i) + lerp(a[0], z[0], at - q) * cs, y = Y(i) + lerp(a[1], z[1], at - q) * cs; glow(g, x, y, cs * .3, LIVE, .6 * dying); glow(g, x, y, cs * .13, PALE, .95 * dying); } } g.restore();
  },
  /* The finish: a sac that sleeps, a few cells stirring, and fills with light when the line arrives. */
  sac(g, {cs, now, still, coreGlow, sinceCrack}, x, y, dying, surge) {
    const P = this.pic, on = coreGlow * dying, sw = 1 + (still ? 0 : .012 * Math.sin(now * 1.6)) + .05 * on + .13 * (still ? 0 : Math.sin(clamp(sinceCrack / .5) * Math.PI)); put(g, P.sac, x, y, cs, {scale: sw}); put(g, P.cells, x, y, cs, {scale: sw, a: .16 + (still ? 0 : .05 * Math.sin(now * 1.6)) + .84 * on});
    if (on > 0) put(g, P.sacLit, x, y, cs, {scale: sw, a: on, add: true}); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * (.62 + .5 * surge), LIVE, .1 + .45 * on); glow(g, x, y, cs * .2, PALE, .35 * on); g.restore();
  },
  /* Black ICE: the claws part as it arms, close to a slit when armed, and fly open when it kills. The eye looks about. */
  eyes(g, v, dt) {
    const {tiles, X, Y, cs, s, now, still, sinceArmed, sinceLost} = v, P = this.pic, arming = s.arming > 0, power = arming ? 1 - sec(s.arming) / T.blackArm : 1, lost = s.end ? clamp(sinceLost / .18) : 0, busy = tiles.findIndex(t => t.busy);
    tiles.forEach((t, i) => {
      if (t.kind) return; const x = X(i), y = Y(i), beat = still ? .6 : .5 + .5 * Math.sin(now * (arming ? 13 : 2.3) + i), hot = clamp(.6 + .2 * beat + clamp(1 - sinceArmed / .5) * .4 + lost), open = clamp((arming ? .15 + .55 * power * (.7 + .3 * beat) : .34 + (still ? 0 : .12 * Math.sin(now * 1.1 + i * 2))) + clamp(1 - sinceArmed / .4) * .4 + lost, 0, 1.25);
      let ex = still ? 0 : .02 * Math.sin(now * .7 + i * 2), ey = still ? 0 : .02 * Math.sin(now * .9 + i); if (busy >= 0 && !still) { const dx = X(busy) - x, dy = Y(busy) - y, L = Math.hypot(dx, dy) || 1; ex = dx / L * .045; ey = dy / L * .045; }
      const L = (this.look ||= {}), o = L[i] ||= [0, 0], k = 1 - Math.exp(-dt * 12); o[0] += (ex - o[0]) * k; o[1] += (ey - o[1]) * k;
      put(g, P.denRed, x, y, cs, {a: hot, add: true}); put(g, P.eye, x + o[0] * cs, y + o[1] * cs, cs, {a: 1}); put(g, P.wet, x + o[0] * .4 * cs, y + o[1] * .4 * cs, cs);
      for (let c = 0; c < CLAWS; c++) { const a = c * TAU / CLAWS, px = x + Math.cos(a) * BASE * cs, py = y + Math.sin(a) * BASE * cs, rot = .1 - .75 * open; put(g, P.claw[c], px, py, cs, {rot}); put(g, P.clawRed[c], px, py, cs, {rot, a: hot, add: true}); }
      g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * (.62 + .2 * lost), [215, 6, 0], (.24 + .3 * (arming ? power * beat : 0) + .4 * lost) * hot); glow(g, x + o[0] * cs, y + o[1] * cs, cs * .17, RED, .4 * hot); g.restore();
    });
  },
  /* Locked ICE: the shells close, strain while held, and break away. */
  shells(g, v) {
    const {tiles, X, Y, cs, s, now, still} = v, P = this.pic, four = (x, y, out, a, hot, spin = 0) => { for (let q = 0; q < 4; q++) { const an = (q + .5) * Math.PI / 2, d = .29 * Math.SQRT2 + out, o = {rot: q * Math.PI / 2 + spin * (hash(q, 3, 7) - .5), scale: 1 - .2 * clamp(spin), a}; put(g, P.shell[q], x + Math.cos(an) * d * cs, y + Math.sin(an) * d * cs, cs, o); if (hot > 0) put(g, P.shellHot, x + Math.cos(an) * d * cs, y + Math.sin(an) * d * cs, cs, {...o, a: a * hot, add: true}); } };
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), held = v.held(i);
      if (s.grid.cells[i].lock) { const u = still ? 1 : clamp((now - t.lockAt) / .3), k = u * u * (3 - 2 * u), j = held && !still ? (hash(Math.floor(now * 40), i, 1) - .5) * cs * .035 * held : 0; put(g, P.film, x, y, cs, {a: k * (1 - .6 * held)}); four(x + j, y, .22 * (1 - k) + .05 * held, k, held); if (held > 0) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * .45, MIST, .55 * held); g.restore(); } }
      else if (!still && now - t.brokeAt < .5) { const u = (now - t.brokeAt) / .5, k = 1 - (1 - u) ** 2; four(x, y, .05 + .42 * k, (1 - u) ** 1.2, 1 - u, 2.4 * k); }
      if (held > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const c = s.breakers ? [175, 208, 255] : [235, 235, 235]; for (let k = 0; k < 24; k++) { const f = clamp(held * 24 - k), a = -Math.PI / 2 + (k + .5) * TAU / 24; glow(g, x + Math.cos(a) * cs * .7, y + Math.sin(a) * cs * .7, cs * (.08 + .05 * f), c, .22 + .78 * f); } g.restore(); }
    });
  },

  hud(g, {W, s, y0, n, cs, words, now, still}) {
    const cx = W / 2, left = sec(s.clock), low = left <= T.beatFrom, U = this.U, w = W - 12 - .84 * U - 10, x = cx - w / 2, y = 32 - .37 * U; put(g, this.fitted.gauge, cx, 32, U);
    const c = low ? [255, 150, 74] : [138, 182, 240], k = low && !still ? .65 + .35 * Math.sin(now * 9) : 1, len = Math.max(4, w * left / T.clockMax);
    g.save(); g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; const f = g.createLinearGradient(x, 0, x + len, 0); f.addColorStop(0, rgba(c, .3 * k)); f.addColorStop(1, rgba(c, k)); g.strokeStyle = f; for (const [t, a] of [[8, .22], [5.5, .5], [3, .7]]) { g.lineWidth = t; g.globalAlpha = a; g.beginPath(); g.moveTo(x + 3, y); g.lineTo(x + Math.max(3.1, len - 3), y); g.stroke(); } g.globalAlpha = 1; if (!still) for (let b = 0; b < 7; b++) glow(g, x + mod(hash(b, 1, 2) * len + now * 7, len), y + 1.4 * Math.sin(now * 2 + b), 2.6, [225, 236, 255], .6 * k); glow(g, x + len - 3, y, 8, [215, 230, 255], .8 * k); g.restore();
    const say = (t, x, y, size, c, halo = '#000', wt = 400) => { g.save(); g.font = `${wt} ${size}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.shadowColor = halo; g.shadowBlur = 7 * D; g.fillText(t, x, y); g.restore(); }, ty = 32 + .2 * U + 1;
    say(Math.ceil(left) + ' s', 6 + 1.12 * U, ty, 17, low ? '#ffc08c' : '#e2eaff', '#3a4f80'); say('GRID ' + s.grid.number, cx, ty, 14, '#dcd2bd'); for (let i = 0; i < T.breakersMax; i++) put(g, this.pic.pick, W - 6 - 1.12 * U + (i - 1) * 18, ty, 50, {a: i < s.breakers ? 1 : .18});
    const my = y0 + (n + .5) * cs + 20, tell = (t, y, size, c) => { say(t, cx, y, size, c, '#000', 700); say(t, cx, y, size, c, '#000', 700); };
    if (s.end) { tell('BURNED BY BLACK ICE', my, 16, '#ff8272'); tell('Tap to try this grid again', my + 21, 13, '#e6dfd2'); } else if (s.mode === 'card') tell(words, my, 17, '#f3ffc8'); else if (s.arming > 0) tell('BLACK ICE ARMING', my, 15, '#ff7262');
  },

  landed() {},
  joined(l, {x0, y0, cs, lit}) { if (lit.has(l.a) && lit.has(l.b) || l.a === -1 && lit.has(l.b)) spray(x0 + l.x * cs, y0 + l.y * cs, 6, {speed: 70, col: LIVE, life: .4, size: .9, fall: 160}); },
  crept(i, {X, Y, cs}) { spray(X(i), Y(i), 8, {speed: 80, col: [215, 205, 180], life: .4, fall: 200}); },
  broke(i, {X, Y, cs}) { spray(X(i), Y(i), 26, {speed: 190, col: [225, 214, 188], life: .55, fall: 320}); },
  cracked({x0, y0, n, cs, s}) { spray(x0 + (n + .33) * cs, y0 + (s.grid.r1 + .5) * cs, 26, {speed: 200, col: LIVE, life: .8, fall: 120}); },
  burned({tiles, X, Y}) { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 40, {speed: 240, col: [255, 40, 24], life: .8, size: 1.3, fall: 300}); }); },
};
