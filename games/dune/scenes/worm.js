/* Spice Run: the worm's look (README 10.6, ideas 63 to 74), style B of the prototype: one smooth ridged tube from the head back, a
   shaded head with a round mouth and rings of teeth. Two parts, both the scenes' own, never rules:
   - wormLook(), trackWorm(), surfaced(), swallowed(), stepBits(): the look state worked out each frame from the worm's positions and
     state on the run's clock (its trail, the furrow, the mouth, the coil, the crater it bursts out of, the sweep as it dives) and
     the flying bits (pouring sand, grains, spray, sparks). They read the state and never change it; only the head catches you
     (the rules' wormR).
   - drawGround(), drawBody(), drawHead(), drawBits(): drawn as images from the world's pools (imagePool), one quad each: textures
     painted once with Canvas 2D gradients (wormTextures(): a soft glow, tinted for sand, shadow, spray; the body's segment; a soft
     ridge band; the mouth per opening step), so everything is soft, with no outlines, and cheap to draw (Phaser's Graphics has no
     gradients, and its shapes cost many triangles each frame; the Long Tour way, ../../forever-war/HISTORY.md).
   Colours are in look.js, the first-guess numbers (length, timings) in tuning.js; the shapes' numbers are the drawing. */
import {COL, mix} from './look.js';
import {inLight, lightOn} from './light.js';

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

/* ---------------------------------------------------------------- textures and image pools */

// one texture, painted once with Canvas 2D gradients (soft, no outlines), a cell of BOX texture pixels for each shape: a soft glow,
// a softer puff (the storm's dust), the body's segment, a soft ring, the segment with a ring ridge across it per direction, and the mouth per opening and glow step. One texture, so all of a frame's worm images draw in one
// batch (many textures, or images changing texture, cost far more). A segment's or mouth's disc has radius DISC in its cell.
const BOX = 128, DISC = 62, RING = 0.8, MOUTH_STEPS = 10, GLOW_STEPS = 4, DIRS = 16, COLS = 8, ATLAS = 'sr-worm';
const KEY = {glow: 'glow', seg: 'seg', ring: 'ring', puff: 'puff'};
const ridgedKey = dir => `ridged-${(Math.round(dir / TAU * DIRS) % DIRS + DIRS) % DIRS}`;
const mouthKey = (m, gl) => `mouth-${m}-${gl}`;
const rgba = (c, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;

/* The worms' texture, once per game. */
export function wormTextures(scene) {
  if (scene.textures.exists(ATLAS)) return;
  const names = [KEY.glow, KEY.puff, KEY.seg, KEY.ring];
  for (let d = 0; d < DIRS; d++) names.push(ridgedKey(d / DIRS * TAU));
  for (let m = 0; m <= MOUTH_STEPS; m++) for (let gl = 0; gl <= GLOW_STEPS; gl++) names.push(mouthKey(m, gl));
  const tex = scene.textures.createCanvas(ATLAS, COLS * BOX, Math.ceil(names.length / COLS) * BOX), ctx = tex.getContext();
  let cell = 0;
  const canvas = (name, paint) => {
    const x = (cell % COLS) * BOX, y = Math.floor(cell / COLS) * BOX;
    cell++;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, BOX, BOX); ctx.clip(); ctx.translate(x, y);
    paint(ctx);
    ctx.restore();
    tex.add(name, 0, x, y, BOX, BOX);
  };
  // a soft round glow: white, fading out to nothing at its edge (tinted for sand, shadow, spray...)
  canvas(KEY.glow, ctx => {
    const GLOW_PX = BOX, h = GLOW_PX / 2, g = ctx.createRadialGradient(h, h, 0, h, h, h);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, GLOW_PX, GLOW_PX);
  });
  // a puff of dust: softer still, thinning out smoothly with no edge to see (the storm and the dust devils, band.js and grains.js)
  canvas(KEY.puff, ctx => {
    const h = BOX / 2, g = ctx.createRadialGradient(h, h, 0, h, h, h);
    for (let i = 0; i <= 10; i++) { const u = i / 10; g.addColorStop(u, `rgba(255,255,255,${Math.pow(1 - u * u, 2)})`); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, BOX, BOX);
  });
  // a segment of the body seen from above, lit from the top left (fixed in the world, never turned): lit towards the light, the
  // brown round the middle, dark at the rim away from it; overlapped along the body, the lit sides make the stripe along its back
  // a soft ring, white, its brightest line at RING of the cell's half (tinted for the rings round the head and in the water)
  canvas(KEY.ring, ctx => {
    const h = BOX / 2, g = ctx.createRadialGradient(h, h, 0, h, h, h);
    g.addColorStop(RING - 0.1, 'rgba(255,255,255,0)'); g.addColorStop(RING, 'rgba(255,255,255,1)'); g.addColorStop(RING + 0.1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, BOX, BOX);
  });
  const segment = ctx => {
    const h = BOX / 2, r = DISC, b = COL.worm;
    const g = ctx.createRadialGradient(h + r * LIGHT.x * 0.55, h + r * LIGHT.y * 0.55, r * 0.08, h, h, r * 1.05);
    g.addColorStop(0, rgba(mix(b, COL.wormLit, 0.9))); g.addColorStop(0.55, rgba(b)); g.addColorStop(1, rgba(mix(b, COL.wormShade, 0.85)));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h, h, r, 0, TAU); ctx.fill();
    // its rim feathered into what lies under it, so the segments blend into one body with no hard edge
    ctx.globalCompositeOperation = 'destination-out';
    const e = ctx.createRadialGradient(h, h, r * 0.86, h, h, r);
    e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = e; ctx.beginPath(); ctx.arc(h, h, r + 1, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  };
  canvas(KEY.seg, segment);
  // the segment with a ring ridge across it, for each direction its front can point (a light fixed in the world, so the ridge is
  // painted turned, not the image): a faint, soft dark band with a fainter lit band just ahead of it, bowed backwards, inside the disc
  for (let d = 0; d < DIRS; d++) canvas(ridgedKey(d / DIRS * TAU), ctx => {
    segment(ctx);
    ctx.translate(BOX / 2, BOX / 2); ctx.rotate(d / DIRS * TAU); ctx.translate(-BOX / 2, -BOX / 2);
    const h = BOX / 2, r = DISC * 0.95;
    ctx.save(); ctx.beginPath(); ctx.arc(h, h, DISC, 0, TAU); ctx.clip();
    const band = (dx, c, a) => {
      for (const [lw, f] of [[r * 0.34, 0.2], [r * 0.22, 0.3], [r * 0.12, 0.4]]) {
        ctx.beginPath(); ctx.moveTo(h + dx, h - r); ctx.quadraticCurveTo(h + dx - r * 0.5, h, h + dx, h + r);
        ctx.strokeStyle = rgba(c, a * f); ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
      }
    };
    band(0, COL.wormShade, 0.45);
    band(r * 0.14, COL.wormLit, 0.3);
    ctx.restore();
  });
  // the mouth for each opening step (0 shut, MOUTH_STEPS wide) and glow step (0 none, GLOW_STEPS full; only while it hunts): two soft
  // ridges round the mouth, the lip, the mouth dark and glowing orange inside, and rings of teeth; its front along +x
  for (let m = 0; m <= MOUTH_STEPS; m++) for (let gl = 0; gl <= GLOW_STEPS; gl++) canvas(mouthKey(m, gl), ctx => {
    const R = DISC, mouth = m / MOUTH_STEPS, glow = gl / GLOW_STEPS, x = BOX / 2 + R * 0.32, y = BOX / 2, r = R * (0.26 + 0.38 * mouth);
    for (const f of [0.92, 0.75]) {
      ctx.beginPath(); ctx.arc(x, y, R * f * (0.6 + 0.25 * mouth), 0, TAU);
      ctx.strokeStyle = rgba(COL.wormShade, 0.25); ctx.lineWidth = R * 0.09; ctx.stroke();
      ctx.strokeStyle = rgba(COL.wormShade, 0.35); ctx.lineWidth = R * 0.04; ctx.stroke();
    }
    let g = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 1.25);
    g.addColorStop(0, rgba(mix(COL.wormLit, COL.worm, 0.3))); g.addColorStop(1, rgba(mix(COL.wormLit, COL.worm, 0.3), 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.25, 0, TAU); ctx.fill();
    g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(mix(COL.mouth, COL.glow, glow))); g.addColorStop(0.7, rgba(mix(COL.mouth, mix(COL.glow, COL.mouth, 0.5), glow)));
    g.addColorStop(1, rgba(COL.mouth));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(COL.tooth, 0.95);
    for (const [n, rr, len] of [[12, 0.95, 0.34], [9, 0.62, 0.26]]) for (let i = 0; i < n; i++) {
      const a = i / n * TAU + rr, ca = Math.cos(a), sa = Math.sin(a), wd = r * 0.11;
      ctx.beginPath();
      ctx.moveTo(x + ca * r * rr - sa * wd, y + sa * r * rr + ca * wd); ctx.lineTo(x + ca * r * (rr - len), y + sa * r * (rr - len));
      ctx.lineTo(x + ca * r * rr + sa * wd, y + sa * r * rr - ca * wd); ctx.closePath(); ctx.fill();
    }
  });
  tex.refresh();
}

/* A pool of images made at once, so they keep their place in the scene's drawing order: each frame begin(), put() as many as the
   frame needs (past the pool's size an image is skipped), end() hides the rest. */
export function imagePool(scene, n) {
  const imgs = Array.from({length: n}, () => scene.add.image(0, 0, ATLAS, KEY.glow).setVisible(false));
  let used = 0;
  return {
    begin() { used = 0; },
    /* An image of the cell key, its middle at x, y, w by h world units, turned by rot. */
    put(key, x, y, w, h, tint = 0xffffff, alpha = 1, rot = 0) {
      if (used >= imgs.length || alpha <= 0 || w <= 0 || h <= 0) return;
      const im = imgs[used++];
      if (im.frame.name !== key) im.setFrame(key, false, false);
      im.setPosition(x, y).setScale(w / BOX, h / BOX).setRotation(rot).setTint(tint).setAlpha(Math.min(1, alpha)).setVisible(true);
    },
    end() { for (let i = used; i < imgs.length; i++) if (imgs[i].visible) imgs[i].setVisible(false); },
  };
}

/* A soft ring whose brightest line is at radius r. */
const ring = (pool, x, y, r, c, a) => pool.put(KEY.ring, x, y, r / RING * 2, r / RING * 2, c, a);

/* A soft glow of radius r, or an oval rx by ry turned by rot (the blown grains use it too). */
export const glow = (pool, x, y, r, c, a, ry = r, rot = 0) => pool.put(KEY.glow, x, y, r * 2, ry * 2, c, a, rot);

/* A puff of dust of radius r, or an oval rx by ry. */
export const puff = (pool, x, y, r, c, a, ry = r) => pool.put(KEY.puff, x, y, r * 2, ry * 2, c, a);

/* Soft ovals along a line of points, each over `every` steps of it (fewer, longer glows cost less to fill than one at each point):
   w(i) is the half-width at point i; ox, oy move them. */
function streak(pool, pts, every, w, c, a, ox = 0, oy = 0) {
  for (let i = 0; i < pts.length - 1; i += every) {
    const p = pts[i], q = pts[Math.min(pts.length - 1, i + every)], d = Math.hypot(q.x - p.x, q.y - p.y), hw = w(i);
    glow(pool, (p.x + q.x) / 2 + ox, (p.y + q.y) / 2 + oy, d / 2 + hw, c, typeof a === 'function' ? a(i) : a, hw, Math.atan2(q.y - p.y, q.x - p.x));
  }
}

/* The tint that turns the worm's brown (the colour its segment was painted in) into colour c: a tint only scales, so c must be no
   lighter than the brown, as a hunting head (darker) and the night's faintness on the dark night sand are. */
function tintTo(c) {
  const ch = s => Math.round(255 * Math.min(1, ((c >> s) & 255) / Math.max(1, (COL.worm >> s) & 255)));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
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

/* ---------------------------------------------------------------- drawing */

/* What lies on the sand under a worm, from the pool under the worms: the furrow (65), the hole it dives into (68), the crater it
   bursts out of (67), and, under the sand, the borderless hump every waveEvery seconds with grains trickling off it (69). Returns
   whether the hump shows. */
export function drawGround(pool, k, w, s, L, li, still) {
  const t = s.t, R = s.tuning.wormR, sd = li.sand, dark = li.dark, nf = 1 - L.nightFaint * dark;
  // the furrow: churned sand along where it went, fading
  const fade = i => 1 - (t - k.furrow[i].t) / L.furrowLife;
  streak(pool, k.furrow, 6, () => 9, sd.lit, i => 0.2 * fade(i) * nf);
  streak(pool, k.furrow, 6, () => 4.5, sd.shade, i => 0.28 * fade(i) * nf);
  // the hole it slides into, closing over it once all of it is in
  if (k.sweep) {
    const sw = k.sweep, close = sw.end >= 0 ? 1 - clamp((t - sw.end) / L.holeClose) : 1, r = R * 1.05 * close;
    glow(pool, sw.hole.x, sw.hole.y, r + 7, sd.lit, 0.6 * close * nf);
    glow(pool, sw.hole.x, sw.hole.y, r * 1.2, COL.figShadow, 0.75 * close);
  }
  // the crater: it opens, then fills back in
  if (k.crater) {
    const c = k.crater, age = t - c.t0, open = clamp(age / L.craterOpen), f = 1 - clamp((age - 0.5) / (L.craterLife - 0.5)), r = R * 1.7 * open;
    glow(pool, c.x, c.y, r + 9, sd.lit, 0.7 * f * nf);
    glow(pool, c.x, c.y, r * 1.05, sd.shade, 0.75 * f);
    glow(pool, c.x + r * 0.25, c.y + r * 0.3, r * 0.8, COL.figShadow, 0.7 * f);
  }
  // the hump, moving with it under the sand where its head really is: a shaded side and a lit side fading into the sand
  let hump = false;
  if (w.dive === 'under') {
    const ph = (t - w.underAt + L.waveEvery * 0.5) % L.waveEvery;
    if (ph >= 0 && ph < L.waveShow) {
      hump = true;
      const op = Math.sin(Math.PI * ph / L.waveShow), cx = w.x - Math.cos(w.dir) * 3, cy = w.y - Math.sin(w.dir) * 3, ca = Math.cos(w.dir), sa = Math.sin(w.dir);
      const at = (px, py) => ({x: cx + (px * ca - py * 0.62 * sa), y: cy + (px * sa + py * 0.62 * ca)});
      const hl = mix(sd.lit, dark > 0.5 ? COL.ringNight : COL.humpHi, 0.4), p1 = at(3, 4), p2 = at(-1.5, -2.5);
      glow(pool, p1.x, p1.y, 18, sd.shade, 0.85 * op, 18 * 0.62, w.dir);
      glow(pool, p2.x, p2.y, 16, hl, op, 16 * 0.62, w.dir);
      if (!still) for (let j = 0; j < 6; j++) {
        const side = j % 2 ? 1 : -1, u = (t * 2 + j * 0.37) % 1, a = w.dir + side * Math.PI / 2;
        glow(pool, cx + Math.cos(a) * (8 + u * 7) - ca * (j - 3) * 3, cy + Math.sin(a) * (8 + u * 7) - sa * (j - 3) * 3, 1.8, sd.lit, (1 - u) * op);
      }
    }
  }
  return hump;
}

/* The rings round its head (the author's playtest: soft, faint, half see-through), from the pool under the worms: one slow ring
   while it roams, three faster, a little stronger, while it hunts, fading as it starts to sink and none while it is under or coming
   up; stuck in the water, splashing rings of water. li: the light (light.js); c: the rings' colour (ink by
   day, pale at night). */
export function drawRings(pool, w, s, li, c) {
  const C = s.tuning, R = C.wormR, t = s.t, hunt = w.state === 'hunt', dark = li.dark;
  if (w.stuck > 0) {
    for (let r = 0; r < 3; r++) { const ph = (t * 3 + r / 3) % 1; ring(pool, w.x, w.y, R + ph * 22, COL.waterHi, (1 - ph) * 0.35); }
    return;
  }
  if (w.dive === 'rise' || w.dive === 'under') return;
  const vis = w.dive === 'up' ? 1 : Math.max(0, w.diveT / C.diveSink), col = dark > 0.5 ? c : mix(c, li.sand.ground, 0.35), n = hunt ? 3 : 1;
  for (let r = 0; r < n; r++) {
    const ph = (t * (hunt ? 2.4 : 1.5) + r / n) % 1;
    ring(pool, w.x, w.y, R + 3 + ph * 26, col, (1 - ph) * (hunt ? 0.28 : 0.2) * vis);
  }
}

/* Coming up (the author's playtest: soft, like the hump), from the pool under the worms: a mound of sand swells and trembles where
   it will burst out, grains running down it, and a ring of soft puffs of churned sand closes in on it (the warning of where it comes
   up). c: the rings' colour. */
export function drawRise(pool, w, s, L, li, still, c) {
  if (w.dive !== 'rise') return;
  const C = s.tuning, R = C.wormR, t = s.t, q = 1 - Math.max(0, w.diveT) / C.surfaceWarn, sd = li.sand, dark = li.dark, nf = 1 - L.nightFaint * dark;
  const x = w.rx + (still ? 0 : Math.sin(t * 34) * 0.7 * q), y = w.ry, r = R * (0.5 + q);
  const hl = mix(sd.lit, dark > 0.5 ? COL.ringNight : COL.humpHi, 0.4);
  glow(pool, x + r * 0.22, y + r * 0.3, r * 1.15, sd.shade, 0.8 * q);
  glow(pool, x - r * 0.15, y - r * 0.2, r, hl, 0.95 * q);
  const rr = R + 6 + 28 * (1 - q), n = 14;
  for (let k = 0; k < n; k++) {
    const a = k / n * TAU + t * 0.8, px = w.rx + Math.cos(a) * rr, py = w.ry + Math.sin(a) * rr;
    glow(pool, px, py, 6, sd.lit, (0.35 + 0.4 * q) * nf);
    glow(pool, px, py, 3.2, c, 0.35 + 0.35 * q);
  }
  if (!still) for (let k = 0; k < 8; k++) {
    const a = k / 8 * TAU + k * 0.7, u = (t * 1.6 + k * 0.29) % 1;
    glow(pool, x + Math.cos(a) * r * (0.3 + 0.8 * u), y + Math.sin(a) * r * (0.3 + 0.8 * u), 1.8, sd.lit, (1 - u) * q);
  }
}

/* How far it has come out of the crater (67): the head small at first, its shadow further off. */
const emerged = (k, t, L) => clamp((t - k.surfacedAt) / L.emerge);

/* The body behind the head (63), from the pool under the worms: sand banked along it and its soft shadow, a hunting worm's bow
   wave ahead (66), the segments from the tail to the head (their lit sides line up into the stripe along its back), then the ring
   ridges across them. li: the light (light.js). Returns the segments drawn (none while it is under, once it has slid in), the head first. */
export function drawBody(pool, k, w, s, L, li, still) {
  const C = s.tuning, R = C.wormR, t = s.t, vis = visible(k, w, C);
  if (vis <= 0) return [];
  const segs = segments(k, w, s, L, still), sd = li.sand, nf = 1 - L.nightFaint * li.dark;
  if (!segs.length) return segs;
  const e = emerged(k, t, L);
  for (const p of segs) p.r *= (p.j === 0 ? 0.55 + 0.45 * e : 1) * (k.sweep ? clamp(p.d / R, 0.35, 1) : 1);
  const sk = (1 + 1.6 * (1 - e)) * li.shadow.len, so = {x: SHADOW.x * sk, y: SHADOW.y * sk}, tint = tintTo(mix(sd.ground, inLight(COL.worm, li.cast), nf)), size = BOX / DISC;   // a cell's side for a disc of radius 1
  streak(pool, segs, 5, i => segs[i].r * 1.6, sd.lit, 0.4 * vis * nf);
  streak(pool, segs, 5, i => segs[i].r * 1.25 * li.shadow.soft, COL.figShadow, 0.24 * vis * nf * li.shadow.alpha, so.x, so.y);
  // the bow wave: sand heaped up in an arc ahead of a hunting worm, growing with its speed
  if (!still && w.state === 'hunt' && w.dive === 'up' && !(w.stuck > 0) && !k.sweep) {
    const a = clamp((w.speed - C.wormRoam) / Math.max(1, C.wormHunt - C.wormRoam));
    if (a > 0.02) for (let i = 0; i < 5; i++) {
      const an = w.dir + (i - 2) * 0.55, rr = R + 2 + 5 * a;
      glow(pool, w.x + Math.cos(an) * rr, w.y + Math.sin(an) * rr, 4 + 3 * a, sd.lit, (0.45 + 0.35 * a) * nf * (i === 2 ? 1 : 0.8));
    }
  }
  for (let i = segs.length - 1; i >= 1; i--) { const p = segs[i]; pool.put(ridgedKey(p.dir), p.x, p.y, p.r * size, p.r * size, tint, vis); }
  return segs;
}

/* The head (on the first segment, if it is still above the sand), from the pool over the rings: the shaded dome (darker while it
   hunts, 71) and the mouth with rings of teeth, wider and glowing orange inside while it hunts (64, 71), as faint as the body at
   night; and its soft shadow, from the pool under the worms. op: the ride's flicker, shake: how far it thrashes sideways. Returns
   where the head was drawn and its radius (for the ridden worm's rim), or null. */
export function drawHead(lo, hi, k, w, s, segs, L, li, {op = 1, shake = 0} = {}) {
  const head = segs[0];
  if (!head || head.j !== 0) return null;
  const t = s.t, vis = visible(k, w, s.tuning), nf = 1 - L.nightFaint * li.dark, sd = li.sand, hunt = w.state === 'hunt';
  const x = head.x + shake, y = head.y, r = head.r, e = emerged(k, t, L), sk = 1 + 1.6 * (1 - e), size = BOX / DISC * r;
  const dir = k.sweep ? head.dir : w.dir, base = hunt ? COL.wormHunt : COL.worm;
  const sl = sk * li.shadow.len;   // its shadow follows the light (84): long by day, shorter, softer and fainter at night
  glow(lo, x + SHADOW.x * sl, y + SHADOW.y * sl, r * 1.3 * li.shadow.soft, COL.figShadow, 0.3 * vis * nf * li.shadow.alpha);
  // the dome: the segment's texture, tinted darker while it hunts and fainter at night
  hi.put(KEY.seg, x, y, size, size, tintTo(mix(sd.ground, inLight(base, li.cast), nf)), vis * op);
  const m = Math.round(k.mouth * MOUTH_STEPS), gl = hunt ? Math.round(k.mouth * GLOW_STEPS) : 0;
  hi.put(mouthKey(m, gl), x, y, size, size, mix(sd.ground, li.cast, nf), vis * op, dir);
  return {x, y, r, alpha: vis * nf};
}

/* The flying bits, from the pool over the rings: pouring sand and grains (sand, the grains with a faint shadow), spray (water) and
   the flash (steel) as soft dots; the sparks are short steel strokes on g. */
export function drawBits(pool, g, bits, li, L) {
  const nf = 1 - L.nightFaint * li.dark;
  for (const p of bits) {
    const lit = lightOn(li, p.y).sand.lit;
    if (p.k === 'grain') {
      glow(pool, p.x + p.z * 0.25 * li.shadow.len, p.y + p.z * 0.35 * li.shadow.len, 2, COL.figShadow, 0.25 * li.shadow.alpha);
      glow(pool, p.x, p.y - p.z * 0.4, 2.4, lit, nf * (p.landed ? 1 - p.landed / 0.4 : 1));
    } else if (p.k === 'pour') glow(pool, p.x, p.y, 2, lit, clamp(p.life / 0.4) * nf);
    else if (p.k === 'spray') glow(pool, p.x, p.y - p.z * 0.4, 2.2, COL.waterHi, p.landed ? 1 - p.landed / 0.4 : 0.9);
    else if (p.k === 'flash') glow(pool, p.x, p.y, 14 * (1 - p.life / 0.25) + 8, COL.steel, p.life / 0.25 * 0.9);
    else if (p.k === 'spark') {
      const sp = Math.hypot(p.vx, p.vy) || 1, l = Math.min(9, sp * 0.06);
      g.lineStyle(1.4, COL.steel, clamp(p.life / 0.3)); g.lineBetween(p.x, p.y, p.x - p.vx / sp * l, p.y - p.vy / sp * l);
    }
  }
}
