/* Spice Run: the worm's look (README 10.6, ideas 63 to 74, and 10.8, ideas 146 to 148): one smooth tube sunk in the sand from the head
   back, its sides fading into it so only the line of its back shows, with faint ridges, low banks of sand along it and a short trough
   behind; a shaded head with a round mouth and rings of teeth. Two parts, both the scenes' own, never rules:
   - wormLook(), trackWorm(), surfaced(), swallowed(), stepBits(): the look state worked out each frame from the worm's positions and
     state on the run's clock (its trail, the mouth, the coil, the rare arch of its back, the crater it bursts out of, the sweep as it
     dives) and the flying bits (pouring sand, grains, spray, sparks). They read the state and never change it; only the head catches
     you (the rules' wormR).
   - drawGround(), drawBody(), drawHead(), drawBits(): drawn as images from the world's pools (imagePool), one quad each: textures
     painted once with Canvas 2D gradients (wormTextures(): a soft glow, tinted for sand, shadow, spray, ridges; the body's and the
     head's disc by day, at night and between; the mouth per opening step), so everything is soft, with no outlines, and cheap to draw
     (Phaser's Graphics has no gradients, and its shapes cost many triangles each frame; the Long Tour way, ../../forever-war/HISTORY.md).
   Colours are in look.js, the first-guess numbers (length, timings) in tuning.js; the shapes' numbers are the drawing. */
import {COL, mix} from './look.js';
import {inLight, lightOn} from './light.js';

const TAU = Math.PI * 2;
// the light comes from the top left, as for the walker (figure.js): shadows fall to the lower right, lit sides face up and left
const LIGHT = {x: -0.6, y: -0.8};
const SHADOW = {x: 2.6, y: 3.6};
const WHITE = 0xffffff;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const bodyLen = L => (L.wormSegs - 1) * L.wormGap;   // from the head's middle to the tail's, along the trail

/* ---------------------------------------------------------------- the look state */

/* A fresh look state for a worm (key: which worm, where it first surfaced): its trail is only its head. */
export function wormLook(key, s, w) {
  return {key, w: s.w, h: s.h, t: s.t, dive: w.dive, trail: [{x: w.x, y: w.y}], mouth: 0.3, coil: 0,
    arch: null, nextArch: null, crater: null, sweep: null, surfacedAt: -9, swallowAt: -9, pour: 0, spray: 0, shown: null};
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
    k.trail.forEach(sc);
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
  // the trail behind the head, as long as the body and the trough behind it, only while it is above the sand
  if (w.dive === 'up') {
    const last = k.trail[0];
    if (Math.hypot(w.x - last.x, w.y - last.y) > L.trailStep) {
      k.trail.unshift({x: w.x, y: w.y});
      k.trail.length = Math.min(k.trail.length, Math.ceil((L.wormSegs * L.wormGap + L.troughLen) / L.trailStep + 4));
    }
  }
  if (k.crater && t - k.crater.t0 > L.craterLife) k.crater = null;
  // the mouth: wider while it hunts, shut as it swallows; it coils while stuck in the water
  const want = t - k.swallowAt < L.mouthShut ? 0 : w.state === 'hunt' ? 1 : 0.3;
  k.mouth += clamp(want - k.mouth, -dt * 8, dt * 3);
  k.coil = clamp(k.coil + dt * (w.stuck > 0 ? 2.5 : -1.6));
  // now and then one hump of its back rises and rolls from the head to the tail (148): it begins only while the worm moves above the
  // sand, its body out of the crater; one due meanwhile waits for that, and one under way rolls on to its end as the worm dives
  if (still) k.arch = k.nextArch = null;
  else {
    if (k.arch !== null && t - k.arch > L.archLast) k.arch = null;
    if (k.nextArch === null) k.nextArch = t + L.archEvery[0] + rnd() * (L.archEvery[1] - L.archEvery[0]);
    if (t >= k.nextArch && w.dive === 'up' && !(w.stuck > 0) && t - k.surfacedAt > L.pourFor) { k.arch = t; k.nextArch = null; }
  }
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

/* How high its back arches d units behind the head (0 to 1): the rare hump, rolling from the head to past the tail
   (flat as it coils in the water). */
function archAt(k, t, d, L) {
  if (k.arch === null) return 0;
  const u = (d - ((t - k.arch) / L.archLast * (bodyLen(L) + 20) - 10)) / 13;
  return Math.abs(u) < 1 ? (0.5 + 0.5 * Math.cos(u * Math.PI)) * (1 - k.coil) : 0;
}

/* The body's colour in shade, dark: 0 by day to 1 at night. */
const shadeOf = dark => mix(COL.wormShade, COL.wormShadeNight, dark);

/* The body as a smooth tube: n places from each segment to the next, from the tail to the head, each {x, y, r, dir, d, j} (j: how many
   segments behind the head, with a fraction). Where it is bunched up (streaming out of the crater) the places that fall together are
   left out, so soft images laid along it never pile up into a hard blob. */
function tube(segs, n) {
  const out = [];
  let was = null;
  for (let i = segs.length - 1; i > 0; i--) {
    const p = segs[i], q = segs[i - 1];
    for (let m = 0; m < n; m++) {
      const f = m / n, at = key => p[key] + (q[key] - p[key]) * f;
      const o = {x: at('x'), y: at('y'), r: at('r'), d: at('d'), j: at('j'), dir: p.dir};
      if (was && Math.hypot(o.x - was.x, o.y - was.y) < 1.2 / n) continue;
      out.push(was = o);
    }
  }
  return out;
}

/* ---------------------------------------------------------------- textures and image pools */

// one texture, painted once with Canvas 2D gradients (soft, no outlines), a cell of BOX texture pixels for each shape: a soft glow,
// a softer puff (the storm's dust), a soft ring, the body's and the head's disc per step from day to
// night, and the mouth per opening and glow step. One texture, so all of a frame's worm images draw in one
// batch (many textures, or images changing texture, cost far more). A body's, head's or mouth's disc has radius DISC in its cell.
const BOX = 128, DISC = 62, RING = 0.8, MOUTH_STEPS = 10, GLOW_STEPS = 4, NIGHT_STEPS = 7, COLS = 8, ATLAS = 'sr-worm';
const SUNK = 1.12;   // a body's or head's disc drawn this much wider than its radius, as its rim fades into the sand
const KEY = {glow: 'glow', ring: 'ring', puff: 'puff'};
const bodyKey = dark => `body-${Math.round(dark * NIGHT_STEPS)}`, headKey = dark => `head-${Math.round(dark * NIGHT_STEPS)}`;
const mouthKey = (m, gl) => `mouth-${m}-${gl}`;
const rgba = (c, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;

/* The worms' texture, once per game. */
export function wormTextures(scene) {
  if (scene.textures.exists(ATLAS)) return;
  const names = [KEY.glow, KEY.puff, KEY.ring];
  for (let n = 0; n <= NIGHT_STEPS; n++) names.push(bodyKey(n / NIGHT_STEPS), headKey(n / NIGHT_STEPS));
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
  // a soft ring, white, its brightest line at RING of the cell's half (tinted for the rings round the head and in the water)
  canvas(KEY.ring, ctx => {
    const h = BOX / 2, g = ctx.createRadialGradient(h, h, 0, h, h, h);
    g.addColorStop(RING - 0.1, 'rgba(255,255,255,0)'); g.addColorStop(RING, 'rgba(255,255,255,1)'); g.addColorStop(RING + 0.1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, BOX, BOX);
  });
  // a disc of the body and the head, seen from above and lit from the top left (fixed in the world, never turned), by day a pale dusty
  // ochre, at night a moonlit blue-grey, and the steps between for dusk (147). Its rim fades out (stops: [share of the radius,
  // alpha]). The body's discs lie close together along its spine, so their faint rims add up to one soft edge and only its back
  // shows clearly (146); what shows of each is the part just behind its middle, so there it is already most of the way to the shade
  // (mid, end: where on the radius). The head is one disc, so its rim is as soft as the body's edge comes out
  const disc = (dark, mid, end, stops) => ctx => {
    const h = BOX / 2, r = DISC, lit = mix(COL.wormLit, COL.wormLitNight, dark), shade = shadeOf(dark);
    let g = ctx.createRadialGradient(h + r * LIGHT.x * 0.5, h + r * LIGHT.y * 0.5, 0, h, h, r);
    g.addColorStop(0, rgba(lit)); g.addColorStop(mid, rgba(mix(lit, shade, 0.3))); g.addColorStop(end, rgba(mix(shade, lit, 0.4)));
    ctx.fillStyle = g; ctx.fillRect(0, 0, BOX, BOX);
    ctx.globalCompositeOperation = 'destination-in';
    g = ctx.createRadialGradient(h, h, 0, h, h, r);
    for (const [u, a] of stops) g.addColorStop(u, `rgba(0,0,0,${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, BOX, BOX);
    ctx.globalCompositeOperation = 'source-over';
  };
  for (let n = 0; n <= NIGHT_STEPS; n++) {
    canvas(bodyKey(n / NIGHT_STEPS), disc(n / NIGHT_STEPS, 0.22, 0.6, [[0, 1], [0.5, 1], [0.72, 0.36], [0.87, 0.12], [1, 0]]));
    canvas(headKey(n / NIGHT_STEPS), disc(n / NIGHT_STEPS, 0.5, 0.9, [[0, 1], [0.55, 1], [0.8, 0.45], [1, 0]]));
  }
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
    g.addColorStop(0, rgba(mix(COL.wormLit, COL.wormShade, 0.1))); g.addColorStop(1, rgba(mix(COL.wormLit, COL.wormShade, 0.1), 0));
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
   frame needs (past the pool's size an image is skipped), end() hides the rest. They show the worms' texture, or another (atlas) with
   a cell of box pixels a shape and one named 'glow'; blend: a Phaser blend mode for all of them. */
export function imagePool(scene, n, {atlas = ATLAS, box = BOX, blend = null} = {}) {
  const imgs = Array.from({length: n}, () => scene.add.image(0, 0, atlas, KEY.glow).setVisible(false));
  if (blend !== null) for (const im of imgs) im.setBlendMode(blend);
  let used = 0;
  return {
    begin() { used = 0; },
    /* An image of the cell key, its middle at x, y, w by h world units, turned by rot. */
    put(key, x, y, w, h, tint = WHITE, alpha = 1, rot = 0) {
      if (used >= imgs.length || alpha <= 0 || w <= 0 || h <= 0) return;
      const im = imgs[used++];
      if (im.frame.name !== key) im.setFrame(key, false, false);
      im.setPosition(x, y).setScale(w / box, h / box).setRotation(rot).setTint(tint).setAlpha(Math.min(1, alpha)).setVisible(true);
    },
    end() { for (let i = used; i < imgs.length; i++) if (imgs[i].visible) imgs[i].setVisible(false); },
  };
}

/* Rings a second round a roaming worm's head (the Ride button pulses with them, hudlook.js). */
export const ROAM_RINGS = 1.5;

/* A soft ring whose brightest line is at radius r. */
const ring = (pool, x, y, r, c, a) => pool.put(KEY.ring, x, y, r / RING * 2, r / RING * 2, c, a);

/* A soft glow of radius r, or an oval rx by ry turned by rot (the blown grains use it too). */
export const glow = (pool, x, y, r, c, a, ry = r, rot = 0) => pool.put(KEY.glow, x, y, r * 2, ry * 2, c, a, rot);

/* A puff of dust of radius r, or an oval rx by ry. */
export const puff = (pool, x, y, r, c, a, ry = r) => pool.put(KEY.puff, x, y, r * 2, ry * 2, c, a);

/* The tint of the worm's images in the light at its place: the storm's shadow and a surge's red (night is painted in). */
const wormTint = (li, c = WHITE) => inLight(c, li.cast);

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

/* The trough it leaves behind its tail (146): short, close to the sand's colour, fading out within troughLen; as the body slides into its
   hole the trough follows it there and closes with it (close: 1 open to 0). */
function drawTrough(pool, k, w, L, sd, close) {
  const sw = k.sweep;
  if (!sw && w.dive !== 'up') return;
  const pts = sw ? sw.pts : [{x: w.x, y: w.y}, ...k.trail], c = mix(sd.ground, sd.shade, 0.45);
  let u = (sw ? sw.eaten : 0) - bodyLen(L);   // how far behind the tail
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i], d = Math.hypot(q.x - p.x, q.y - p.y), f = 1 - (u + d / 2) / L.troughLen;
    if (f <= 0) return;
    if (u >= 0) {
      const hw = 6 * (0.6 + 0.4 * f);
      glow(pool, (p.x + q.x) / 2, (p.y + q.y) / 2, d / 2 + hw, c, 0.4 * f * close * (1 - k.coil), hw, Math.atan2(q.y - p.y, q.x - p.x));
    }
    u += d;
  }
}

/* What lies on the sand under a worm, from the pool under the worms: the trough behind it (146), the hole it dives into (68), the crater it
   bursts out of (67), and, under the sand, the borderless hump every waveEvery seconds with grains trickling off it (69). Returns
   whether the hump shows. */
export function drawGround(pool, k, w, s, L, li, still) {
  const t = s.t, R = s.tuning.wormR, sd = li.sand, dark = li.dark, nf = 1 - L.nightFaint * dark;
  // the hole it slides into, closing over it (and the end of the trough) once all of it is in
  const close = k.sweep && k.sweep.end >= 0 ? 1 - clamp((t - k.sweep.end) / L.holeClose) : 1;
  drawTrough(pool, k, w, L, sd, close);
  if (k.sweep) {
    const sw = k.sweep, r = R * 1.05 * close;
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
    const ph = (t * (hunt ? 2.4 : ROAM_RINGS) + r / n) % 1;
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

/* The body behind the head (63, sunk in the sand: 146), from the pool under the worms: a hunting worm's bow wave ahead (66), a faint
   shadow under a rising arch (148; none otherwise, as it lies in the sand), the smooth tube from the tail to the head, its faint
   ridges, then the low banks of sand along its sides, lit on the side toward the light and darker on the other, smaller near the head
   and none round its front. li: the light (light.js). Returns the segments drawn (none while it is under, once it has slid in), the
   head first. */
export function drawBody(pool, k, w, s, L, li, still) {
  const C = s.tuning, R = C.wormR, t = s.t, vis = visible(k, w, C);
  if (vis <= 0) return [];
  const segs = segments(k, w, s, L, still), sd = li.sand, nf = 1 - L.nightFaint * li.dark;
  if (!segs.length) return segs;
  const e = emerged(k, t, L), arch = d => archAt(k, t, d, L);
  for (const p of segs) p.r *= (p.j === 0 ? 0.55 + 0.45 * e : 1) * (k.sweep ? clamp(p.d / R, 0.35, 1) : 1);
  // the bow wave: sand heaped up in an arc ahead of a hunting worm, growing with its speed
  if (!still && w.state === 'hunt' && w.dive === 'up' && !(w.stuck > 0) && !k.sweep) {
    const a = clamp((w.speed - C.wormRoam) / Math.max(1, C.wormHunt - C.wormRoam));
    if (a > 0.02) for (let i = 0; i < 5; i++) {
      const an = w.dir + (i - 2) * 0.55, rr = R + 2 + 5 * a;
      glow(pool, w.x + Math.cos(an) * rr, w.y + Math.sin(an) * rr, 4 + 3 * a, sd.lit, (0.45 + 0.35 * a) * nf * (i === 2 ? 1 : 0.8));
    }
  }
  if (k.arch !== null) for (const p of segs) {
    const v = arch(p.d) * li.shadow.len;
    glow(pool, p.x + SHADOW.x * 1.6 * v, p.y + SHADOW.y * 1.6 * v, p.r * 1.2 * li.shadow.soft, COL.figShadow, 0.12 * arch(p.d) * li.shadow.alpha * vis);
  }
  const key = bodyKey(li.dark), tint = wormTint(li);
  for (const p of tube(segs, 4)) {
    const side = p.r * SUNK * (1 + 0.15 * arch(p.d)) * BOX / DISC;
    pool.put(key, p.x, p.y, side, side, tint, vis);
  }
  const ridge = wormTint(li, shadeOf(li.dark));
  for (const p of tube(segs, 1)) glow(pool, p.x, p.y, p.r * 0.4, ridge, 0.22 * vis, p.r * 0.95, p.dir);
  // the banks: only a step from the sand's own colour, passing through it as a side turns from the light to the shade
  const lit = mix(sd.ground, sd.lit, L.bankLit), shade = mix(sd.ground, sd.shade, L.bankShade), flat = 1 - k.coil;
  if (flat > 0) for (const p of tube(segs, 2)) {
    const near = clamp((p.j - 0.5) / 3), b = p.r * (0.27 + 0.27 * near) * (1 - 0.6 * arch(p.d));
    for (const side of [-1, 1]) {
      const nx = -Math.sin(p.dir) * side, ny = Math.cos(p.dir) * side, face = clamp((nx * LIGHT.x + ny * LIGHT.y) * 6, -1, 1);
      glow(pool, p.x + nx * p.r * 0.95, p.y + ny * p.r * 0.95, b + L.wormGap / 2, mix(sd.ground, face > 0 ? lit : shade, Math.abs(face)),
        0.6 * Math.min(1, near * 3) * flat * vis, b, p.dir);
    }
  }
  return segs;
}

/* The head (on the first segment, if it is still above the sand), from the pool over the rings: the shaded dome, sunk in the sand as
   the body is (darker while it hunts, 71), and the mouth with rings of teeth, wider and glowing orange inside while it hunts (64, 71);
   its soft shadow, from the pool under the worms, only while it bursts out of the crater. op: the ride's flicker, shake: how far it
   thrashes sideways. Returns where the head was drawn and its radius (for the ridden worm's rim), or null. */
export function drawHead(lo, hi, k, w, s, segs, L, li, {op = 1, shake = 0} = {}) {
  const head = segs[0];
  if (!head || head.j !== 0) return null;
  const t = s.t, vis = visible(k, w, s.tuning), nf = 1 - L.nightFaint * li.dark, sd = li.sand, hunt = w.state === 'hunt';
  const x = head.x + shake, y = head.y, r = head.r, up = 1 - emerged(k, t, L), size = BOX / DISC * r;
  const dir = k.sweep ? head.dir : w.dir, sl = (1 + 1.6 * up) * li.shadow.len;
  glow(lo, x + SHADOW.x * sl, y + SHADOW.y * sl, r * 1.3 * li.shadow.soft, COL.figShadow, 0.3 * up * vis * li.shadow.alpha);
  hi.put(headKey(li.dark), x, y, size * SUNK, size * SUNK, wormTint(li, hunt ? COL.wormHuntTint : WHITE), vis * op);
  const m = Math.round(k.mouth * MOUTH_STEPS), gl = hunt ? Math.round(k.mouth * GLOW_STEPS) : 0;
  hi.put(mouthKey(m, gl), x, y, size, size, mix(sd.ground, li.cast, nf), vis * op, dir);
  return {x, y, r, alpha: vis * nf};
}

/* For whoever rides it (README 10.10), segs: as drawBody() returned them, not empty: the place on its back d units behind the head. */
export function backAt(segs, d) {
  const i = segs.findIndex(p => p.d >= d), q = segs[i < 0 ? segs.length - 1 : i], p = segs[Math.max(0, (i < 0 ? segs.length : i) - 1)];
  const f = q.d > p.d ? clamp((d - p.d) / (q.d - p.d)) : 0;
  return {x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f};
}

/* And where the two hooks sit in its sides, d units behind the head's middle, by side (-1 left, 1 right), each with the way it points: from the
   head and the way the worm faces (dir), never from the body, which may be coiled round the head as you mount. */
export function hookSides(head, dir, d) {
  const ca = Math.cos(dir), sa = Math.sin(dir), side = {};
  for (const sd of [-1, 1]) side[sd] = {x: head.x - ca * d - sa * sd * head.r * 0.86, y: head.y - sa * d + ca * sd * head.r * 0.86, a: dir + sd * 1.9};
  return side;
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
