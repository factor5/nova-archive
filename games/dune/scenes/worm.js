/* Spice Run: the worm's look (README 10.6, ideas 63 to 74), style B of the prototype: one smooth ridged tube from the head back, a
   shaded head with a round mouth and rings of teeth. Two parts, both the scenes' own, never rules:
   - wormLook(), trackWorm(), surfaced(), swallowed(), stepBits(): the look state worked out each frame from the worm's positions and
     state on the run's clock (its trail, the furrow, the mouth, the coil, the crater it bursts out of, the sweep as it dives) and
     the flying bits (pouring sand, grains, spray, sparks). They read the state and never change it; only the head catches you
     (the rules' wormR).
   - drawGround(), drawBody(), drawHead(), drawBits(): drawn on the world's Graphics. Phaser's Graphics has no gradients, so the soft
     shading (the head's dome, the borderless hump, the crater) is stacked discs whose alphas add up to the prototype's gradients.
   Colours are in look.js, the first-guess numbers (length, timings) in tuning.js; the shapes' numbers are the drawing. */
import {COL, mix} from './look.js';

const TAU = Math.PI * 2;
// the light comes from the top left, as for the walker (figure.js): shadows fall to the lower right, lit sides face up and left
const LIGHT = {x: -0.6, y: -0.8};
const SHADOW = {x: 2.6, y: 3.6};
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* ---------------------------------------------------------------- the look state */

/* A fresh look state for a worm (key: which worm, where it first surfaced): its trail is only its head. */
export function wormLook(key, s, w) {
  return {key, w: s.w, h: s.h, t: s.t, dive: w.dive, trail: [{x: w.x, y: w.y}], furrow: [], mouth: 0.3, coil: 0,
    crater: null, sweep: null, surfacedAt: -9, swallowAt: -9, pour: 0, spray: 0, shown: null};
}

/* The points along a path from its start, d units in, with the direction there (towards the start). */
function along(pts, d, dir) {
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.y - a.y);
    if (l > 0 && acc + l >= d) { const u = (d - acc) / l; return {x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, dir: Math.atan2(a.y - b.y, a.x - b.x)}; }
    acc += l;
  }
  const l = pts[pts.length - 1], p = pts[pts.length - 2];
  return {x: l.x, y: l.y, dir: p ? Math.atan2(p.y - l.y, p.x - l.x) : dir};
}

/* One frame of a worm's look: s the simulation's state, w the worm, L the look tuning, bits the world's flying bits, rnd the scenes'
   seeded randomness, still reduced motion. */
export function trackWorm(k, s, w, L, bits, rnd, still) {
  const t = s.t, C = s.tuning;
  // the phone turned: everything on the sand scales with the world
  if (k.w !== s.w || k.h !== s.h) {
    const sx = s.w / k.w, sy = s.h / k.h, sc = p => { p.x *= sx; p.y *= sy; };
    k.trail.forEach(sc); k.furrow.forEach(sc);
    if (k.crater) sc(k.crater);
    if (k.sweep) { k.sweep.pts.forEach(sc); sc(k.sweep.hole); }
    k.w = s.w; k.h = s.h;
  }
  const dt = Math.max(0, t - k.t);
  k.t = t;
  // it came up from a dive: it bursts out of a crater, its body streaming out behind the head
  if (k.dive !== 'up' && w.dive === 'up') surfaced(k, w, s, bits, rnd, still);
  // it starts to sink (a dive, or the end of a ride): the body slides head first into a hole where it went down
  if (k.dive === 'up' && w.dive === 'sink') k.sweep = {pts: [{x: w.x, y: w.y}, ...k.trail], eaten: 0, end: -1, hole: {x: w.x, y: w.y}};
  k.dive = w.dive;
  if (k.sweep) {
    const sw = k.sweep;
    sw.eaten += Math.max(w.speed, 40) * dt * L.sweepSpeed;
    if (sw.end < 0 && sw.eaten > L.wormSegs * L.wormGap + C.wormR) sw.end = t;
    if (sw.end >= 0 && t - sw.end > L.holeClose) k.sweep = null;
  }
  // the trail behind the head, and the furrow it churns, only while it is above the sand
  if (w.dive === 'up') {
    const last = k.trail[0];
    if (Math.hypot(w.x - last.x, w.y - last.y) > L.trailStep) {
      k.trail.unshift({x: w.x, y: w.y});
      if (k.trail.length > L.wormSegs * L.wormGap / L.trailStep + 4) k.trail.length = Math.ceil(L.wormSegs * L.wormGap / L.trailStep + 4);
    }
    const h = k.furrow[0];
    if (!h || Math.hypot(w.x - h.x, w.y - h.y) > 4) k.furrow.unshift({x: w.x, y: w.y, t});
  }
  k.furrow = k.furrow.filter(h => t - h.t < L.furrowLife && t >= h.t);
  if (k.crater && t - k.crater.t0 > L.craterLife) k.crater = null;
  // the mouth: wider while it hunts, shut as it swallows; it coils while stuck in the water
  const want = t - k.swallowAt < L.mouthShut ? 0 : w.state === 'hunt' ? 1 : 0.3;
  k.mouth += clamp(want - k.mouth, -dt * 8, dt * 3);
  k.coil = clamp(k.coil + dt * (w.stuck > 0 ? 2.5 : -1.6));
  if (still || dt <= 0) return k;
  // sand pours off its back for a moment after it surfaces (65)
  if (w.dive === 'up' && t - k.surfacedAt < L.pourFor) {
    k.pour += dt * 150;
    const segs = segments(k, w, s, L, still);
    for (; k.pour >= 1; k.pour--) {
      const g = segs[Math.floor(rnd() * Math.min(10, segs.length))], side = rnd() < 0.5 ? -1 : 1, a = g.dir + side * Math.PI / 2, v = 10 + rnd() * 14;
      bits.push({k: 'pour', x: g.x + Math.cos(a) * g.r * 0.6, y: g.y + Math.sin(a) * g.r * 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.4 + rnd() * 0.3, level: s.level});
    }
  }
  // spray rising where the coiled body meets the water (73)
  if (w.stuck > 0) {
    k.spray += dt * 48;
    for (; k.spray >= 1; k.spray--) {
      const a = rnd() * TAU, r = C.puddleR * (0.8 + rnd() * 0.3), v = 5 + rnd() * 15;
      bits.push({k: 'spray', x: w.x + Math.cos(a) * r, y: w.y + Math.sin(a) * r, vx: Math.cos(a) * v, vy: Math.sin(a) * v, z: 0, vz: 30 + rnd() * 30, life: 1.5, level: s.level});
    }
  }
  return k;
}

/* It came up (from a dive, or the second worm's wormSurfaced event; e: where): the body streams out of a crater of sand (67), with grains thrown up round it. */
export function surfaced(k, e, s, bits, rnd, still) {
  k.trail = [{x: e.x, y: e.y}];
  k.sweep = null;
  k.surfacedAt = s.t;
  k.crater = {x: e.x, y: e.y, t0: s.t};
  if (!still) for (let i = 0; i < 26; i++) {
    const a = rnd() * TAU, v = 30 + rnd() * 60;
    bits.push({k: 'grain', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, z: 4, vz: 60 + rnd() * 60, life: 2, level: s.level});
  }
}

/* It swallowed the device (the deviceSwallowed event): the mouth closes over it with a burst of steel sparks (74). */
export function swallowed(k, e, s, bits, rnd, still) {
  if (s.t - k.swallowAt < 0.25) return;   // already seen
  k.swallowAt = s.t;
  if (still) return;
  for (let i = 0; i < 22; i++) {
    const a = rnd() * TAU, v = 60 + rnd() * 90;
    bits.push({k: 'spark', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.3 + rnd() * 0.3, level: s.level});
  }
  bits.push({k: 'flash', x: e.x, y: e.y, life: 0.25, level: s.level});
}

/* The flying bits move on the run's clock; the ones gone, landed or from another level are dropped. */
export function stepBits(bits, dt, level) {
  for (const p of bits) {
    p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt;
    if (p.z !== undefined) {
      p.vz -= 260 * dt; p.z += p.vz * dt;
      if (p.z <= 0) { p.z = 0; p.vx *= 0.8; p.vy *= 0.8; p.landed = (p.landed || 0) + dt; }
    }
    if (p.k === 'pour' || p.k === 'spark') { p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; }
    p.life -= dt;
  }
  return bits.filter(p => p.level === level && p.life > 0 && !(p.landed > 0.4));
}

/* The body's segment middles from the head back, along the trail (or along where it dived, as it slides under), each with its
   radius: as thick as the head at the front, tapering to wormTail at the end. Stuck in the water, the body curls round the head. */
function segments(k, w, s, L, still) {
  const R = s.tuning.wormR, sw = k.sweep, src = sw ? sw.pts : [{x: w.x, y: w.y}, ...k.trail], out = [];
  for (let j = 0; j < L.wormSegs; j++) {
    const d = j * L.wormGap - (sw ? sw.eaten : 0);
    if (sw && d < 0) continue;   // already under the sand
    const p = along(src, Math.max(0, d), w.dir);
    p.d = d; p.j = j; p.r = R * (1 - (1 - L.wormTail) * Math.pow(j / (L.wormSegs - 1), 1.15));
    out.push(p);
  }
  if (k.coil > 0 && !sw && out.length) {
    const h = out[0], e = k.coil * k.coil * (3 - 2 * k.coil);
    let th = w.dir + Math.PI * 0.6;
    for (let j = 1; j < out.length; j++) {
      const rr = R * 0.95 + j * 0.9;
      th += L.wormGap * 0.95 / rr;
      const wob = still ? 0 : Math.sin(s.t * 7 - j * 0.5) * 1.6 * (j / L.wormSegs);
      const cx = h.x + Math.cos(th) * (rr + wob), cy = h.y + Math.sin(th) * (rr + wob);
      out[j].x += (cx - out[j].x) * e; out[j].y += (cy - out[j].y) * e;
      if (e > 0.5) out[j].dir = th + Math.PI / 2;
    }
  }
  return out;
}

/* ---------------------------------------------------------------- drawing helpers, on the world's Graphics */

/* An ellipse's outline (radii rx, ry, turned by a). */
function oval(x, y, rx, ry, a = 0, n = 20) {
  const ca = Math.cos(a), sa = Math.sin(a), pts = [];
  for (let i = 0; i < n; i++) { const u = i / n * TAU, px = Math.cos(u) * rx, py = Math.sin(u) * ry; pts.push({x: x + px * ca - py * sa, y: y + px * sa + py * ca}); }
  return pts;
}

/* A soft disc, borderless: c at alpha a0 in the middle, am halfway out, nothing at the edge, as stacked ovals whose alphas add up. */
function soft(g, x, y, rx, ry, a, c, a0, am, n = 10) {
  const at = f => (f < 0.5 ? a0 + (am - a0) * f / 0.5 : am * (1 - f) / 0.5);
  let acc = 0;
  for (let k = 0; k < n; k++) {
    const f = 1 - k / n, want = at(1 - (k + 0.5) / n), op = acc >= 1 ? 0 : (want - acc) / (1 - acc);
    acc = want;
    if (op <= 0) continue;
    g.fillStyle(c, op);
    g.fillPoints(oval(x, y, rx * f, ry * f, a), true);
  }
}

/* A shaded dome (the head): dark at the rim, the colour round the middle and lit towards the light, as discs stacked towards the
   highlight. fade puts a colour on the sand as the worm's faintness wants (opaque, so the stacked discs never add up). */
function dome(g, x, y, r, base, fade) {
  const hx = x + r * LIGHT.x * 0.6, hy = y + r * LIGHT.y * 0.6, n = 7;
  const at = u => (u < 0.45 ? mix(mix(base, COL.wormShade, 0.85), base, u / 0.45) : mix(base, mix(base, COL.wormLit, 0.9), (u - 0.45) / 0.55));
  for (let k = 0; k < n; k++) {
    const u = k / (n - 1), rr = r * (1 - u * 0.82);
    g.fillStyle(fade(at(u)), 1);
    g.fillCircle(x + (hx - x) * u, y + (hy - y) * u, rr);
  }
}

/* A band of the body: a four-sided piece between each pair of segments and a disc at each, at wk times their radius, moved by ox, oy. */
function tube(g, segs, wk, ox, oy, c, op) {
  g.fillStyle(c, op);
  for (let i = segs.length - 1; i > 0; i--) {
    const a = segs[i], b = segs[i - 1], d = Math.atan2(b.y - a.y, b.x - a.x), nx = -Math.sin(d), ny = Math.cos(d), ra = a.r * wk, rb = b.r * wk;
    g.fillPoints([{x: a.x + ox + nx * ra, y: a.y + oy + ny * ra}, {x: b.x + ox + nx * rb, y: b.y + oy + ny * rb},
      {x: b.x + ox - nx * rb, y: b.y + oy - ny * rb}, {x: a.x + ox - nx * ra, y: a.y + oy - ny * ra}], true);
  }
  for (const a of segs) g.fillCircle(a.x + ox, a.y + oy, a.r * wk);
}

/* How much of the worm shows above the sand: all of it while it slides into its hole; otherwise it fades as it starts to sink (a
   look made mid-dive), and nothing while it is under or rising. */
function visible(k, w, C) {
  return k.sweep || w.dive === 'up' ? 1 : w.dive === 'sink' ? Math.max(0, w.diveT / C.diveSink) : 0;
}

/* What the tests read of a worm's look (only what shows, never sizes): how many of its segments were drawn and where the first is,
   whether the hump shows, whether it is coiled, and whether a crater or a hole is open on the sand. */
export function wormSeen(k, segs, hump) {
  return {body: segs.length, head: segs[0] ? {x: segs[0].x, y: segs[0].y} : null, hump, coiled: k.coil > 0.5, crater: !!k.crater, hole: !!k.sweep};
}

/* The sand's colours by day and at night (dark: how far night has fallen), and the sand's own colour under the night. */
function sands(dark) {
  return {lit: mix(COL.sandLit, COL.sandLitNight, dark), shade: mix(COL.sandShade, COL.sandShadeNight, dark), ground: mix(COL.sand, COL.night, 0.88 * dark)};
}

/* ---------------------------------------------------------------- drawing */

/* What lies on the sand under the worms: the furrow (65), the hole it dives into (68), the crater it bursts out of (67), and, under
   the sand, the borderless hump every waveEvery seconds (69). Returns whether the hump shows. */
export function drawGround(g, k, w, s, L, dark, still) {
  const t = s.t, C = s.tuning, R = C.wormR, sd = sands(dark), nf = 1 - L.nightFaint * dark;
  // the furrow: churned sand along where it went, fading
  for (let i = 1; i < k.furrow.length; i++) {
    const a = k.furrow[i - 1], b = k.furrow[i], f = 1 - (t - b.t) / L.furrowLife;
    g.lineStyle(15, sd.lit, 0.22 * f * nf); g.lineBetween(a.x, a.y, b.x, b.y);
    g.lineStyle(6.6, sd.shade, 0.3 * f * nf); g.lineBetween(a.x, a.y, b.x, b.y);
  }
  // the hole it slides into, closing over it once all of it is in
  if (k.sweep) {
    const sw = k.sweep, close = sw.end >= 0 ? 1 - clamp((t - sw.end) / L.holeClose) : 1, r = R * 1.05 * close;
    if (r > 0) { g.fillStyle(sd.lit, 0.6 * close * nf); g.fillCircle(sw.hole.x, sw.hole.y, r + 4); g.fillStyle(COL.figShadow, 0.55 * close); g.fillCircle(sw.hole.x, sw.hole.y, r); }
  }
  // the crater: it opens, then fills back in
  if (k.crater) {
    const c = k.crater, age = t - c.t0, open = clamp(age / L.craterOpen), f = 1 - clamp((age - 0.5) / (L.craterLife - 0.5)), r = R * 1.7 * open;
    if (r > 0 && f > 0) {
      g.fillStyle(sd.lit, 0.7 * f * nf); g.fillCircle(c.x, c.y, r + 5);
      g.fillStyle(sd.shade, 0.7 * f); g.fillCircle(c.x, c.y, r);
      soft(g, c.x + r * 0.3, c.y + r * 0.35, r * 0.85, r * 0.85, 0, COL.figShadow, 0.8 * f, 0.5 * f, 6);
    }
  }
  // the hump, moving with it under the sand, where its head really is (even while the body still slides into its hole)
  let hump = false;
  if (w.dive === 'under') {
    const ph = (t - w.underAt + L.waveEvery * 0.5) % L.waveEvery;
    if (ph >= 0 && ph < L.waveShow) {
      hump = true;
      const op = Math.sin(Math.PI * ph / L.waveShow), cx = w.x - Math.cos(w.dir) * 3, cy = w.y - Math.sin(w.dir) * 3, ca = Math.cos(w.dir), sa = Math.sin(w.dir);
      const at = (px, py) => ({x: cx + (px * ca - py * 0.62 * sa), y: cy + (px * sa + py * 0.62 * ca)});
      const hl = mix(sd.lit, dark > 0.5 ? COL.ringNight : COL.humpHi, 0.4), p1 = at(3, 4), p2 = at(-1.5, -2.5);
      soft(g, p1.x, p1.y, 18, 18 * 0.62, w.dir, sd.shade, 0.85 * op, 0.5 * op);
      soft(g, p2.x, p2.y, 16, 16 * 0.62, w.dir, hl, op, 0.75 * op);
      if (!still) for (let j = 0; j < 6; j++) {
        const side = j % 2 ? 1 : -1, u = (t * 2 + j * 0.37) % 1, a = w.dir + side * Math.PI / 2;
        g.fillStyle(sd.lit, (1 - u) * op);
        g.fillCircle(cx + Math.cos(a) * (8 + u * 7) - ca * (j - 3) * 3, cy + Math.sin(a) * (8 + u * 7) - sa * (j - 3) * 3, 1.1);
      }
    }
  }
  return hump;
}

/* How far it has come out of the crater (67): the head small at first, its shadow further off. */
const emerged = (k, t, L) => clamp((t - k.surfacedAt) / L.emerge);

/* The body behind the head (63): sand banked along it, its shadow, the dark underside, the brown, the lit stripe along its back, and
   ring ridges across it; a hunting worm's bow wave ahead (66). dark: night. Returns the segments drawn (none while it is under, once
   it has slid in). */
export function drawBody(g, k, w, s, L, dark, still) {
  const C = s.tuning, R = C.wormR, t = s.t, vis = visible(k, w, C);
  if (vis <= 0) return [];
  const segs = segments(k, w, s, L, still), sd = sands(dark), nf = 1 - L.nightFaint * dark, alpha = vis * nf;
  if (!segs.length) return segs;
  const e = emerged(k, t, L);
  for (const p of segs) p.r *= (p.j === 0 ? 0.55 + 0.45 * e : 1) * (k.sweep ? clamp(p.d / R, 0.35, 1) : 1);
  const fade = c => mix(sd.ground, c, alpha), sk = 1 + 1.6 * (1 - e), so = {x: SHADOW.x * sk, y: SHADOW.y * sk};
  // the bow wave: a crescent of sand ahead of a hunting worm, growing with its speed
  if (!still && w.state === 'hunt' && w.dive === 'up' && !(w.stuck > 0) && !k.sweep) {
    const a = clamp((w.speed - C.wormRoam) / Math.max(1, C.wormHunt - C.wormRoam));
    if (a > 0.02) {
      const r0 = R + 1, r1 = R + 3 + 7 * a, sp = 1.25, pts = [];
      for (let i = 0; i <= 12; i++) { const an = w.dir - sp + 2 * sp * i / 12; pts.push({x: w.x + Math.cos(an) * r1, y: w.y + Math.sin(an) * r1}); }
      for (let i = 12; i >= 0; i--) { const an = w.dir - sp + 2 * sp * i / 12; pts.push({x: w.x + Math.cos(an) * r0, y: w.y + Math.sin(an) * r0}); }
      g.fillStyle(sd.lit, (0.5 + 0.35 * a) * nf); g.fillPoints(pts, true);
      g.lineStyle(1.5, sd.shade, 0.5 * a * nf); g.strokePoints(pts.slice(0, 13), false, false);
    }
  }
  tube(g, segs, 1.25, 0, 0, sd.lit, 0.45 * alpha);
  tube(g, segs, 1, so.x, so.y, COL.figShadow, 0.16 * alpha);
  tube(g, segs, 1, 0, 0, fade(COL.wormShade), 1);
  tube(g, segs, 0.84, -0.4, -0.6, fade(COL.worm), 1);
  tube(g, segs, 0.34, -2.2, -3, fade(mix(COL.worm, COL.wormLit, 0.8)), 1);
  // the ring ridges: a dark line with a lit line just ahead of it, bowed backwards
  const dk = fade(mix(COL.worm, COL.wormShade, 0.75)), hi = fade(mix(COL.worm, COL.wormLit, 0.55));
  for (const p of segs) {
    if (p.j === 0) continue;
    const r = p.r * 0.95, nx = -Math.sin(p.dir), ny = Math.cos(p.dir), bx = -Math.cos(p.dir), by = -Math.sin(p.dir), arc = [];
    for (let i = 0; i <= 4; i++) { const u = i / 4 * 2 - 1; arc.push({x: p.x + nx * r * u + bx * r * 0.25 * (1 - u * u), y: p.y + ny * r * u + by * r * 0.25 * (1 - u * u)}); }
    g.lineStyle(1.2, dk, 1); g.strokePoints(arc, false, false);
    g.lineStyle(0.9, hi, 1); g.strokePoints(arc.map(q => ({x: q.x - bx * 1.1, y: q.y - by * 1.1})), false, false);
  }
  return segs;
}

/* The head (on the first segment, if it is still above the sand): its shadow, the shaded dome (darker while it hunts, 71), two ridges
   round the mouth, the mouth with rings of teeth glowing orange inside while it hunts (64, 71), and a rim (gold on the worm you
   ride), all as faint as the body at night. op: the ride's flicker, shake: how far it thrashes sideways. */
export function drawHead(g, k, w, s, segs, L, dark, {op = 1, rim = null, lw = 2, shake = 0} = {}) {
  const head = segs[0];
  if (!head || head.j !== 0) return;
  const t = s.t, vis = visible(k, w, s.tuning);
  const alpha = vis * (1 - L.nightFaint * dark) * op, sd = sands(dark), fade = c => mix(sd.ground, c, alpha);
  const x = head.x + shake, y = head.y, r = head.r, e = emerged(k, t, L), sk = 1 + 1.6 * (1 - e), hunt = w.state === 'hunt';
  const dir = k.sweep ? head.dir : w.dir;
  g.fillStyle(COL.figShadow, 0.16 * alpha); g.fillCircle(x + SHADOW.x * sk, y + SHADOW.y * sk, r);
  dome(g, x, y, r, hunt ? COL.wormHunt : COL.worm, fade);
  const mx = x + Math.cos(dir) * r * 0.32, my = y + Math.sin(dir) * r * 0.32, ridge = fade(mix(COL.worm, COL.wormShade, 0.6));
  for (const f of [0.92, 0.75]) { g.lineStyle(1, ridge, 1); g.strokeCircle(mx, my, r * f * (0.6 + 0.25 * k.mouth)); }
  // the mouth
  const m = r * (0.26 + 0.38 * k.mouth), glow = hunt ? k.mouth : 0;
  g.fillStyle(fade(mix(COL.wormLit, COL.worm, 0.3)), 1); g.fillCircle(mx, my, m * 1.12);
  g.fillStyle(fade(COL.mouth), 1); g.fillCircle(mx, my, m);
  if (glow > 0) {
    g.fillStyle(fade(mix(COL.mouth, mix(COL.glow, COL.mouth, 0.5), glow)), 1); g.fillCircle(mx, my, m * 0.75);
    g.fillStyle(fade(mix(COL.mouth, COL.glow, glow)), 1); g.fillCircle(mx, my, m * 0.4);
  }
  g.fillStyle(fade(COL.tooth), 0.95);
  for (const [n, rr, len] of [[12, 0.95, 0.34], [9, 0.62, 0.26]]) for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rr, ca = Math.cos(a), sa = Math.sin(a), wd = m * 0.11;
    g.fillTriangle(mx + ca * m * rr - sa * wd, my + sa * m * rr + ca * wd, mx + ca * m * (rr - len), my + sa * m * (rr - len), mx + ca * m * rr + sa * wd, my + sa * m * rr - ca * wd);
  }
  if (rim != null) { g.lineStyle(lw, rim, alpha); g.strokeCircle(x, y, r); }
}

/* The flying bits: pouring sand and grains (sand), spray (water), sparks and the flash (steel). */
export function drawBits(g, bits, dark, L) {
  const lit = sands(dark).lit, nf = 1 - L.nightFaint * dark;
  for (const p of bits) {
    if (p.k === 'grain') {
      g.fillStyle(COL.figShadow, 0.2); g.fillCircle(p.x + p.z * 0.25, p.y + p.z * 0.35, 1.3);
      g.fillStyle(lit, nf * (p.landed ? 1 - p.landed / 0.4 : 1)); g.fillCircle(p.x, p.y - p.z * 0.4, 1.6);
    } else if (p.k === 'pour') { g.fillStyle(lit, clamp(p.life / 0.4) * nf); g.fillCircle(p.x, p.y, 1.3); }
    else if (p.k === 'spray') { g.fillStyle(COL.waterHi, p.landed ? 1 - p.landed / 0.4 : 0.9); g.fillCircle(p.x, p.y - p.z * 0.4, 1.5); }
    else if (p.k === 'spark') {
      const sp = Math.hypot(p.vx, p.vy) || 1, l = Math.min(9, sp * 0.06);
      g.lineStyle(1.4, COL.steel, clamp(p.life / 0.3)); g.lineBetween(p.x, p.y, p.x - p.vx / sp * l, p.y - p.vy / sp * l);
    } else if (p.k === 'flash') { g.fillStyle(COL.steel, p.life / 0.25 * 0.8); g.fillCircle(p.x, p.y, 12 * (1 - p.life / 0.25) + 6); }
  }
}
