/* Spice Run: spice and rich patches (README 10.9, ideas 98 to 104 with 89 and 124): a thin, uneven layer of loose dust in rose gold
   lying flat on the sand, with hundreds of tiny specks that thin out past its edge. Two parts, both the scenes' own, never rules:
   - spiceLook(): the look state, worked out each frame from the run's state and events on its own clock, with the scenes' seeded
     randomness: each piece's variation and its next glint (99); the puff as a piece appears during play (100); the sparkle where one
     was picked up and the grains flying to the HUD's counter, on foot and riding (101, 124); a rich patch's blow and stain (103)
     and its grains blowing off down the wind as it fades (104). All cleared at a new level.
   - drawSpice(), drawAir(), drawFly(): drawn as images from the world's pools (worm.js's imagePool) of one texture painted once with
     Canvas 2D (spiceTextures()), one quad each, so everything is soft and nothing is a line.
   The light never touches spice (README 10.7); only the dust in the air darkens at night. Colours are in look.js (SPICE), the
   first-guess numbers in tuning.js; the shapes' numbers are the drawing, from the author's prototype. */
import {SPICE, looks, mix} from './look.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const f = clamp((x - a) / (b - a)); return f * f * (3 - 2 * f); };
const rgba = (c, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;

const VARS = 4;         // variations of a piece
const GONE = 10;        // steps of a rich piece's grains blowing off
const LONG_AGO = -9;    // born then: a piece already lying there

/* ---------------------------------------------------------------- the look state */

/* Which variation a piece is: from where it lies, so what the storm buries there still looks the same (drawSpice). */
const variation = p => Math.floor(Math.abs(p.x * 7.3 + p.y * 3.1)) % VARS;

/* rnd: the scenes' seeded randomness; L: the look tuning. The state's lists: pieces {x, y, rich, v, born, glintAt (when the glint
   showing now started, or null), next (when the next one is due)}; puffs, sparks, fly and drift, each with t0 and life; stain
   {x, y, a} or null. puffed, flown, blows and glints count what came this run (for the tests). */
export function spiceLook(rnd, L) {
  const k = {t: null, level: null, w: 0, h: 0, pieces: [], puffs: [], sparks: [], fly: [], drift: [], stain: null, patch: false,
    puffed: 0, flown: 0, blows: 0, glints: 0};
  const pick = (a, b) => a + rnd() * (b - a);

  /* One small puff of dust, thrown a little down the wind. */
  function puff(p, t) {
    k.puffed++;
    for (let i = 0; i < 9; i++) {
      const a = pick(0, TAU), d = Math.sqrt(rnd()) * 9;
      k.puffs.push({x: p.x, y: p.y, dx: Math.cos(a) * d + 2, dy: Math.sin(a) * d * 0.8 - 1, r0: 3, r1: pick(7, 10), a: 0.4, pale: rnd() < 0.4, t0: t, life: L.spicePuffLast * pick(0.75, 1)});
    }
  }

  /* The spice blow: a soft fan of dust and grains bursting out of the sand, opening down the wind. */
  function blow(c, t) {
    const wind = Math.atan2(1, L.windLean);
    k.blows++;
    for (let i = 0; i < 80; i++) {
      const a = wind + (rnd() + rnd() - 1) * 1.15, d = Math.pow(rnd(), 0.7) * 84, dust = i < 46;
      k.puffs.push({blow: true, x: c.x + pick(-7, 7), y: c.y - 26 + pick(-6, 6), dx: Math.cos(a) * d, dy: Math.sin(a) * d, r0: dust ? 5 : 1.4, r1: dust ? pick(14, 26) : 0.9,
        a: dust ? 0.5 : 0.95, pale: !dust || rnd() < 0.4, t0: t + pick(0, 0.16), life: L.blowLast * pick(0.65, 1)});
    }
  }

  /* Picked up: a short sparkle where it lay, and a few grains off to the counter. */
  function taken(p, rich, t) {
    const n = L.flyGrains[rich ? 1 : 0];
    for (let i = 0; i < n + 5; i++) {
      const a = i / (n + 5) * TAU + pick(-0.3, 0.3);
      k.sparks.push({x: p.x, y: p.y, dx: Math.cos(a) * pick(8, 17), dy: Math.sin(a) * pick(8, 17), r: pick(1, 1.9), t0: t, life: L.sparkLast * pick(0.7, 1)});
    }
    for (let i = 0; i < n; i++) k.fly.push({x: p.x + pick(-5, 5), y: p.y + pick(-5, 5), bend: pick(-26, 26), r: pick(1.3, 2), t0: t + i * 0.035, life: pick(...L.flyLast)});
    k.flown += n;
  }

  /* The pieces on the sand now, each keeping its look from the last frame: by where it lies, or by its place in the list on the
     frame the phone turned (turned), when all of them moved. quiet: nothing new shows its coming (a level's start). */
  function pieces(s, quiet, turned, still) {
    const on = (list, rich) => {
      const was = k.pieces.filter(p => p.rich === rich);
      return list.map(({x, y}, i) => {
        const old = turned ? was.length === list.length && was[i] : was.find(p => p.x === x && p.y === y);
        if (old) return Object.assign(old, {x, y});
        const shows = !quiet && !turned && !still, p = {x, y, rich, v: variation({x, y}), born: shows ? s.t : LONG_AGO, glintAt: null, next: s.t + pick(0.5, L.spiceGlintEvery[1])};
        if (shows && !rich) puff(p, s.t);   // a rich one comes with its patch's blow
        return p;
      });
    };
    k.pieces = [...on(s.spice, false), ...on(s.patch ? s.patch.pieces : [], true)];
  }

  function patch(s, quiet, dt, still) {
    const list = s.patch && s.patch.pieces;
    if (!list || !list.length) {   // gone: its stain fades out soon after the last piece, never in one frame
      k.patch = false;
      if (k.stain && (k.stain.a -= dt / L.stainOut) <= 0) k.stain = null;
      return;
    }
    if (!k.patch) {
      const mean = key => list.reduce((n, p) => n + p[key], 0) / list.length;
      k.patch = true;
      k.stain = {x: mean('x'), y: mean('y'), a: 0};
      if (!quiet && !still) blow(k.stain, s.t);
    }
    const left = clamp(s.patch.t / L.patchFade);   // 1 until it starts to fade, then down to 0
    k.stain.a = left * (still ? 1 : smooth(0, 0.5, s.tuning.patchLast - s.patch.t));
    if (still || left >= 1) return;
    for (const p of list) for (let i = 0; i < 2; i++) if (rnd() < dt * 13) {
      k.drift.push({x: p.x + pick(-9, 9), y: p.y + pick(-8, 8) * (0.6 + 0.4 * left), v: pick(26, 52), r: pick(0.7, 1.5), ph: pick(0, TAU), t0: s.t, life: pick(0.7, 1.2)});
    }
  }

  function glints(t) {
    for (const p of k.pieces) {
      if (p.glintAt !== null && t - p.glintAt >= L.spiceGlintLast) { p.glintAt = null; p.next = t + pick(...L.spiceGlintEvery); }
      else if (p.glintAt === null && t >= p.next) { p.glintAt = t; k.glints++; }
    }
  }

  return {
    /* Follow the run to state s (once a frame). events: this frame's; still: reduced motion. Returns the look state. */
    update(s, events, still) {
      const fresh = k.t === null || s.t < k.t, quiet = fresh || s.level !== k.level;
      if (fresh) Object.assign(k, {puffed: 0, flown: 0, blows: 0, glints: 0});
      if (quiet) Object.assign(k, {level: s.level, w: s.w, h: s.h, t: s.t, pieces: [], puffs: [], sparks: [], fly: [], drift: [], stain: null, patch: false});
      const turned = k.w !== s.w || k.h !== s.h, dt = s.t - k.t;
      if (turned) {
        const sx = s.w / k.w, sy = s.h / k.h;
        for (const p of [...k.puffs, ...k.sparks, ...k.fly, ...k.drift, ...(k.stain ? [k.stain] : [])]) { p.x *= sx; p.y *= sy; }
        k.w = s.w; k.h = s.h;
      }
      k.t = s.t;
      pieces(s, quiet, turned, still);
      patch(s, quiet, dt, still);
      if (!still) {
        glints(s.t);
        // the pickup that clears the level stops the clock with it, so its grains could never fly: none are sent
        if (s.mode === 'play') for (const e of events) if (e.type === 'spicePicked' || e.type === 'patchPicked') taken(e, e.type === 'patchPicked', s.t);
      }
      for (const list of ['puffs', 'sparks', 'fly', 'drift']) k[list] = k[list].filter(p => s.t - p.t0 < p.life);
      return k;
    },
  };
}

/* What the tests read of it (what shows and what came this run, never sizes or colours). */
export const spiceSeen = k => ({pieces: k.pieces.length, puffed: k.puffed, flying: k.fly.length, flown: k.flown, blows: k.blows,
  blowing: k.puffs.some(p => p.blow), stain: !!k.stain, glints: k.glints});

/* ---------------------------------------------------------------- the texture */

// one texture, a cell of BOX pixels for each shape: a soft glow and a glint (white, tinted), the stains under a piece and under a
// patch, a piece and a rich piece in each variation, and the steps of a rich one's grains blowing off. A cell shows REACH piece
// sizes each way from its middle.
const ATLAS = 'sr-spice', BOX = 128, REACH = 3.4, COLS = 8;
const pieceKey = (rich, v, step = 0) => `${rich ? 'rich' : 'piece'}-${v}${step ? `-${step}` : ''}`;
export const SPICE_IMAGES = {atlas: ATLAS, box: BOX};   // what the world's pools for spice show (worm.js, imagePool)

/* Smooth value noise, 0 to 1. */
function noise(seed) {
  const h = (i, j) => {
    let v = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 982451653)) | 0;
    v = Math.imul(v ^ (v >>> 13), 1274126177);
    return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
  };
  const one = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
  };
  return (x, y) => (one(x, y) * 2 + one(x * 2.1 + 9, y * 2.1)) / 3;
}

/* A cell painted pixel by pixel: f(x, y), in piece sizes from its middle, gives [colour, alpha]. */
function pixels(ctx, x0, y0, f) {
  const d = ctx.createImageData(BOX, BOX);
  for (let j = 0; j < BOX; j++) for (let i = 0; i < BOX; i++) {
    const [c, a] = f(((i + 0.5) / BOX * 2 - 1) * REACH, ((j + 0.5) / BOX * 2 - 1) * REACH), n = (j * BOX + i) * 4;
    d.data[n] = c >> 16; d.data[n + 1] = (c >> 8) & 255; d.data[n + 2] = c & 255; d.data[n + 3] = 255 * clamp(a);
  }
  ctx.putImageData(d, x0, y0);
}

/* Loose dust, flat on the sand, with no light and shade (which is what makes a heap): a thin veil, denser in uneven patches, that
   thins out to nothing, and hundreds of tiny specks scattered past its edge. */
function paintDust(ctx, x0, y0, rich, seed) {
  const [dark, middle, light] = rich ? SPICE.rich : SPICE.piece, shape = noise(seed & 1023), fine = noise((seed + 311) & 1023), R = looks(seed);
  const out = (x, y) => { const d = Math.hypot(x, y) * 0.94 / 2.15; return [d + 0.8 * (shape(x * 1.5 + 20, y * 1.5 + 20) - 0.5), d]; };   // how far out: uneven, and even
  pixels(ctx, x0, y0, (x, y) => {
    const [e, d] = out(x, y), f = fine(x * 9 + 60, y * 9 + 60), body = smooth(0.95, 0.1, e) * smooth(1.45, 0.9, d);
    return [mix(dark, middle, clamp(smooth(1, 0, e) + (f - 0.5) * 0.7)), body * (0.62 + 0.75 * (f - 0.35))];
  });
  const px = BOX / (2 * REACH);
  ctx.save();
  ctx.setTransform(px, 0, 0, px, x0 + BOX / 2, y0 + BOX / 2);
  for (let i = 0; i < (rich ? 420 : 300); i++) {
    const a = R() * TAU, q = Math.sqrt(R()) * 2.7, x = Math.cos(a) * q, y = Math.sin(a) * q, z = R(), r = (0.035 + 0.05 * z * z) * 1.7;
    if (R() > smooth(1.25, 0.35, out(x, y)[0])) continue;
    const c = z > 0.55 ? light : z > 0.25 ? mix(middle, light, 0.4) : dark, g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(c, 0.95)); g.addColorStop(0.5, rgba(c, 0.6)); g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  ctx.restore();
}

/* Spice's texture, once per game. */
export function spiceTextures(scene) {
  if (scene.textures.exists(ATLAS)) return;
  const cells = 4 + 2 * VARS + VARS * (GONE - 1), tex = scene.textures.createCanvas(ATLAS, COLS * BOX, Math.ceil(cells / COLS) * BOX), ctx = tex.getContext();
  let n = 0;
  const cell = (name, paint) => {
    const x = (n % COLS) * BOX, y = Math.floor(n / COLS) * BOX;
    n++;
    paint(x, y);
    tex.add(name, 0, x, y, BOX, BOX);
  };
  cell('glow', (x, y) => {
    const h = BOX / 2, g = ctx.createRadialGradient(x + h, y + h, 0, x + h, y + h, h);
    for (const [at, a] of [[0, 1], [0.2, 0.86], [0.45, 0.45], [0.7, 0.15], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`);
    ctx.fillStyle = g; ctx.fillRect(x, y, BOX, BOX);
  });
  // a glint: a soft point with four soft rays
  cell('glint', (x, y) => pixels(ctx, x, y, (px, py) => {
    const u = Math.abs(px) / REACH, v = Math.abs(py) / REACH, r = Math.hypot(u, v), end = smooth(1, 0.2, r);
    return [0xffffff, Math.exp(-r * r * 60) + end * 0.7 * (Math.exp(-u * u * 900) + Math.exp(-v * v * 900)) * Math.exp(-r * 2.2) + 0.25 * end * Math.exp(-r * r * 9)];
  }));
  const under = noise(5), wide = noise(8);
  cell('stain', (x, y) => pixels(ctx, x, y, (px, py) => [SPICE.stain, smooth(0.98, 0.1, Math.hypot(px, py) / REACH + 0.5 * (under(px * 1.3 + 9, py * 1.3 + 9) - 0.5))]));
  cell('patch', (x, y) => pixels(ctx, x, y, (px, py) => {
    const f = wide(px * 1.2 + 9, py * 1.2 + 9);
    return [mix(...SPICE.patch, f), smooth(0.95, 0.15, Math.hypot(px, py) / REACH + 0.55 * (f - 0.5))];
  }));
  for (const rich of [false, true]) for (let v = 0; v < VARS; v++) cell(pieceKey(rich, v), (x, y) => {
    paintDust(ctx, x, y, rich, 77 + v * 131 + (rich ? 7 : 0));
    if (!rich) return;
    // its grains gone more and more with each step, the thinnest places first, a little sooner at the top left, where the wind comes from
    const whole = ctx.getImageData(x, y, BOX, BOX), where = noise(300 + v);
    for (let step = 1; step < GONE; step++) cell(pieceKey(true, v, step), (gx, gy) => {
      const d = new ImageData(new Uint8ClampedArray(whole.data), BOX, BOX), th = step / GONE * 1.1;
      for (let j = 0; j < BOX; j++) for (let i = 0; i < BOX; i++) {
        d.data[(j * BOX + i) * 4 + 3] *= smooth(th - 0.1, th + 0.05, 0.05 + 0.85 * where(i * 25 / BOX, j * 25 / BOX) + 0.1 * (i + j) / BOX);
      }
      ctx.putImageData(d, gx, gy);
    });
  });
  tex.refresh();
}

/* ---------------------------------------------------------------- drawing */

/* An image of a cell, r from its middle to its edge. */
const dot = (pool, key, x, y, r, c, a) => { if (a > 0.004) pool.put(key, x, y, r * 2, r * 2, c, a); };
const WHITE = 0xffffff;

/* The pieces, the patch's stain and what the storm buries. pools: {under (stains and pale glows), warm (added: the night's glow),
   dust (the pieces), shine (added: their brightness at night, the shimmer, the glints)}, from the bottom up; sunk: what the storm
   took (grains.js); li: the light; still: reduced motion. */
export function drawSpice(pools, k, s, sunk, li, L, still) {
  const {under, warm, dust, shine} = pools, C = s.tuning, t = s.t, night = li.dark;
  const left = s.patch ? clamp(s.patch.t / L.patchFade) : 0;
  if (k.stain) dot(under, 'patch', k.stain.x, k.stain.y, 58, WHITE, 0.5 * k.stain.a * (1 - 0.55 * night));
  for (const p of k.pieces) {
    const r = p.rich ? C.richR : C.spiceR, big = p.rich ? 1.2 : 1, op = p.rich ? left : 1;
    const grow = smooth(0, L.spiceGrow, t - p.born), a = op * grow, breathe = still ? 1 : 1 + 0.06 * Math.sin(t * 2.2 + p.x);
    dot(under, 'glow', p.x, p.y, r * 4.2 * breathe, SPICE.halo, a * 0.6 * (1 - night) * big);
    dot(under, 'stain', p.x + 0.4, p.y + 0.8, r * 2.15, WHITE, a * 0.12);
    dot(warm, 'glow', p.x, p.y, r * 5 * breathe, SPICE.warm, a * 0.42 * night * big);
    dot(warm, 'glow', p.x, p.y, r * 2.4, SPICE.warm, a * 0.25 * night * big);
    // fading, its grains blow off step by step and shimmer; with reduced motion it only fades
    const gone = still ? 0 : 1 - op, key = pieceKey(p.rich, p.v, Math.min(GONE - 1, Math.floor(gone * GONE))), size = r * REACH * (0.75 + 0.25 * grow);
    dot(dust, key, p.x, p.y, size, WHITE, grow * (still ? op : Math.min(1, op * GONE)));
    const shimmer = gone > 0 ? 0.35 * (0.5 + 0.5 * Math.sin(t * 17 + p.x)) * op : 0;
    dot(shine, key, p.x, p.y, size, WHITE, (0.3 * night + shimmer) * a);
    if (p.glintAt !== null) {
      const f = Math.sin(clamp((t - p.glintAt) / L.spiceGlintLast) * Math.PI);
      dot(shine, 'glint', p.x - r * 0.35, p.y - r * 0.45, r * 1.9 * (0.6 + 0.4 * f), SPICE.spark, f * a);
    }
  }
  // going under in the storm (97), shrinking; the swirl over it is drawn above the band (grains.js)
  for (const p of sunk) if (p.kind === 'spice' || p.kind === 'rich') {
    const f = 1 - clamp((t - p.t0) / L.buryLast), rich = p.kind === 'rich';
    dot(dust, pieceKey(rich, variation(p)), p.x, p.y, (rich ? C.richR : C.spiceR) * REACH * f, WHITE, f);
  }
}

/* The dust in the air close over the sand, under the worms, so it never hides one: the puffs, the blow, the grains blowing off, the sparkles. */
export function drawAir(pool, k, t, li) {
  const lit = c => mix(c, mix(c, SPICE.nightDust, 0.6), 0.6 * li.dark), {x: wx, y: wy} = li.wind;
  for (const p of k.puffs) {
    const q = (t - p.t0) / p.life;
    if (q < 0) continue;
    const e = 1 - Math.pow(1 - q, 2.4);
    dot(pool, 'glow', p.x + p.dx * e + wx * 8 * q, p.y + p.dy * e + wy * 8 * q, p.r0 + (p.r1 - p.r0) * e, lit(p.pale ? SPICE.dustPale : SPICE.dust), p.a * Math.min(1, q * 9) * Math.pow(1 - q, 1.3));
  }
  for (const p of k.drift) {
    const q = (t - p.t0) / p.life, d = p.v * q * p.life * (0.5 + q), x = p.x + wx * d + Math.sin(t * 5 + p.ph) * 1.6, y = p.y + wy * d, a = Math.sin(Math.PI * Math.sqrt(q));
    dot(pool, 'glow', x, y, p.r * 2, SPICE.dust, 0.8 * a);
    dot(pool, 'glow', x, y, p.r, SPICE.spark, a * (0.6 + 0.4 * Math.sin(t * 20 + p.ph)));
  }
  for (const p of k.sparks) {
    const q = (t - p.t0) / p.life, e = 1 - (1 - q) * (1 - q), x = p.x + p.dx * e, y = p.y + p.dy * e;
    dot(pool, 'glow', x, y, p.r * 3 * (1 - q * 0.4), SPICE.warm, 0.8 * (1 - q));
    dot(pool, 'glow', x, y, p.r * 1.5, SPICE.spark, 1 - q);
  }
}

/* The grains flying to the counter (to: where it is on the field), over everything: small, each with a short tail, on a slightly bent way. */
export function drawFly(pool, k, t, to) {
  for (const p of k.fly) {
    const q = (t - p.t0) / p.life;
    if (q < 0) continue;
    const dx = to.x - p.x, dy = to.y - p.y, n = Math.hypot(dx, dy) || 1;
    for (let i = 3; i >= 0; i--) {
      const u = Math.max(0, q - i * 0.035), e = u * u * (1.6 - 0.6 * u), b = Math.sin(e * Math.PI) * p.bend / n, x = p.x + dx * e - dy * b, y = p.y + dy * e + dx * b;
      dot(pool, 'glow', x, y, p.r * 2.6, SPICE.warm, 0.5 * (1 - i / 4));
      if (!i) dot(pool, 'glow', x, y, p.r * 1.6, SPICE.spark, 1);
    }
  }
}
