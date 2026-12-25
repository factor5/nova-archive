/* PROTOTYPE, throwaway (branch prototype/spice-run-stillsuit, never merged). Built into prototype-stillsuit.html with
     npx esbuild games/dune/prototype-stillsuit.src.js --bundle --format=iife   (then put in the page's <script>)
   Question: how should Spice Run's player look instead of today's hooded walker (README 10.5)? The author: "I dont like how the player
   figure is drawn now", with a picture of a figure in a stillsuit as the example: dark hair and beard, a mask at the chin, a charcoal
   chest plate with hoses, a grey-tan ribbed suit, charcoal shoulder and knee pads, gloves and boots, no cloak.
   One figure seen three ways, beside today's (T), ?variant=T|A|B|C:
     A From above:  straight down, as the worm and the sand are seen
     B Tilted:      looked at from above at a slant: the whole suit shows, face, sides and back as it turns
     C Upright:     seen almost from the side, closest to the picture
   The figure is a small solid model (round limbs and plates), shaded softly, pixel by pixel, with no lines. The sand, the light, the
   rocks, the footprints, the puffs and today's figure are the game's own code. No rule is the game's (no storm, no worm). Nothing is saved. */
import {COL, looks, mix} from './scenes/look.js';
import {lightLook} from './scenes/light.js';
import {sandDetails, sandGlints, paintSand} from './scenes/sand.js';
import {paintRock, ROCK_BOX} from './scenes/rocks.js';
import {walker, track, drawPrints, drawPuffs, paintFigure, FIG_BOX} from './scenes/figure.js';
import {C as LOOK} from './tuning.js';
import RULES from './sim/tuning.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sstep = (a, b, x) => { const f = clamp((x - a) / (b - a)); return f * f * (3 - 2 * f); };
const rgba = (c, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
const $ = id => document.getElementById(id);
const cv0 = (w, h = w) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
const cache = new Map(), once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

/* ---------- the figure ---------- */
const STYLES = {
  T: {name: 'Today', note: 'The hooded walker as it is in the game now.'},
  A: {name: 'A · From above', note: 'Straight down, like the worm. You see hair, shoulders, arms and boots.', pitch: 86, k: 1.2},
  B: {name: 'B · Tilted', note: 'From above at a slant. The whole suit shows, front, side and back.', pitch: 48, k: 1},
  C: {name: 'C · Upright', note: 'Almost from the side, closest to your picture.', pitch: 22, k: 0.95},
};
const ORDER = ['B', 'C', 'A', 'T'], BOX = 60;
const SUIT = [168, 157, 140], SUITD = [134, 123, 108], PLATE = [84, 91, 102], PLATEL = [122, 129, 140], HOSE = [164, 166, 168], SKIN = [214, 166, 132], HAIR = [46, 32, 25], SOLE = [40, 40, 44], GLOVE = [162, 151, 135];
const mx = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
const wave = v => 0.5 + 0.5 * Math.sin(v);

/* The model: points are [forward, to its right, up]; sp 0 to 1, ph the step's phase (two steps a turn). Each part is a round limb
   {a, b, ra, rb} or an egg {c, r, tilt}, with its colour from the place on it. */
function model(sp, ph) {
  const m = Math.min(1, sp * 6), parts = [], lean = (0.05 + 0.24 * sp) * m, HIP = 16, LEG = 7.3;
  const limb = (a, b, ra, rb, col) => parts.push({a, b, ra, rb, col}), egg = (c, r, col, tilt = 0) => parts.push({c, r, col, tilt});
  const feet = [];
  let low = 99;
  for (const sd of [-1, 1]) {
    const p = ph + (sd > 0 ? Math.PI : 0), th = m * (0.32 + 0.24 * sp) * Math.sin(p) + 0.04, kn = m * (0.35 + 0.85 * sp) * Math.max(0, Math.cos(p)) + 0.08;
    const hip = [0, sd * 2.1, HIP], knee = [Math.sin(th) * LEG, sd * 2.75, HIP - Math.cos(th) * LEG], an = [knee[0] + Math.sin(th - kn) * LEG, sd * 3.1, knee[2] - Math.cos(th - kn) * LEG];
    low = Math.min(low, an[2]); feet.push({sd, hip, knee, an, kn});
  }
  const dz = 1.5 - low, up = p => [p[0], p[1], p[2] + dz];
  // the body leans forward from the hips as it runs
  const L = ([f, s, z]) => { const h = z - HIP, c = Math.cos(lean), n = Math.sin(lean); return up([f * c + h * n, s, HIP + h * c - f * n]); };
  for (const {sd, hip, knee, an, kn} of feet) {
    const H = up(hip), K0 = up(knee), A = up(an), toe = [A[0] + 2.7, A[1] + sd * 0.35, A[2] - 0.25 - Math.min(1.2, kn)];
    limb(H, K0, 2.35, 1.8, q => q.s * sd > 3.6 && q.u > 0.2 && q.u < 0.85 ? PLATE : mx(SUIT, SUITD, 0.45 * wave(q.u * 32 + q.f)));
    limb(K0, A, 1.85, 1.45, q => mx(SUIT, SUITD, 0.4 * wave(q.u * 22 + q.s * 1.5)));
    egg([K0[0] + 1.0, K0[1], K0[2]], [1.25, 1.5, 1.8], () => PLATE);
    limb([A[0] - 0.3, A[1], A[2]], toe, 1.5, 1.2, q => q.z < 0.75 ? SOLE : SUITD);
  }
  egg(L([0, 0, 17.6]), [2.8, 3.9, 4], q => mx(SUIT, SUITD, 0.5 * wave(q.h * 5.5)), lean);
  egg(L([0, 0, 18.4]), [3.15, 4.1, 1.05], () => PLATEL, lean);                                    // the belt and its plate
  egg(L([2.5, 0, 16.7]), [0.9, 1.7, 2.3], () => PLATE, lean);
  egg(L([0, 0, 23.6]), [3.35, 5.1, 4.9], q => mx(PLATE, PLATEL, 0.4 * wave(q.h * 3.6) * (q.ff > 0 ? 1 : 0.6)), lean);       // the chest plate
  egg(L([2.6, 0, 22.2]), [1.3, 1.35, 3], q => mx(PLATEL, SOLE, 0.8 * sstep(0.5, 0.9, wave(q.h * 4.4))), lean);          // its middle, with slots
  egg(L([-2.7, 0, 24]), [1.6, 2.7, 3.7], q => mx(PLATEL, PLATE, sstep(0.3, 0.8, wave(q.h * 3.4))), lean);                 // the pack on its back
  for (const sd of [-1, 1]) {
    limb(L([2.2, sd * 1.3, 28.2]), L([3.35, sd * 2.5, 25]), 0.5, 0.5, () => HOSE);
    limb(L([3.35, sd * 2.5, 25]), L([2.7, sd * 3.1, 21]), 0.5, 0.5, () => HOSE);
    limb(L([-1.4, sd * 1.6, 28.2]), L([-3.2, sd * 2.6, 25]), 0.5, 0.5, () => HOSE);
    // the arms swing against the legs, the elbows bent at a run
    const p = ph + (sd > 0 ? 0 : Math.PI), an = m * (0.3 + 0.55 * sp) * Math.sin(p), el = 0.18 + m * (0.25 + 1.0 * sp), U = 5.6;
    const sh = [0, sd * 5.5, 26.2], eb = [Math.sin(an) * U, sd * (6.9 - 0.3 * m), 26.2 - Math.cos(an) * U], ha = [eb[0] + Math.sin(an + el) * 5.4, sd * (7.5 - 1.3 * sp), eb[2] - Math.cos(an + el) * 5.4];
    limb(L(sh), L(eb), 1.85, 1.5, q => mx(SUIT, SUITD, 0.4 * wave(q.u * 26)));
    limb(L(eb), L(ha), 1.55, 1.2, q => q.u < 0.22 ? PLATE : mx(SUIT, SUITD, 0.4 * wave(q.u * 24)));
    egg(L([sh[0] + Math.sin(an), sd * 6.1, 25.4]), [1.95, 1.6, 2.4], () => PLATE, lean);
    egg(L([ha[0] + 0.2, ha[1], ha[2] - 0.6]), [1.35, 1.15, 1.5], () => GLOVE);
  }
  limb(L([0, 0, 27.6]), L([0.3, 0, 29.4]), 2.6, 2.15, q => mx(SUIT, SUITD, 0.6 * wave(q.h * 5)));                             // the collar
  const hd = v => { const q = L([0, 0, 28.5]); return [q[0] + v[0], v[1], q[2] + v[2]]; };                                     // the head stays level
  egg(hd([2.3, 0, 1.0]), [1.25, 1.45, 1.25], () => PLATE);                                                                     // the mask at the chin
  egg(hd([0.6, 0, 4]), [2.75, 2.4, 3.2], q => {
    if (q.dz < -0.75 + 0.35 * Math.abs(q.ds)) return HAIR;                                                                     // the beard
    const eye = Math.hypot((Math.abs(q.ds) - 1.0) / 0.55, (q.dz - 0.55) / 0.38), brow = Math.hypot((Math.abs(q.ds) - 1.05) / 0.8, (q.dz - 1.3) / 0.2);
    return q.df > 0 && (eye < 1 || brow < 1) ? (eye < 1 ? [40, 52, 92] : HAIR) : SKIN;
  });
  egg(hd([1.0, 0, 3.9]), [2.75, 0.5, 0.75], () => SKIN);                                                                       // the nose
  egg(hd([-0.35, 0, 4.9]), [2.95, 2.75, 3.0], q => mx(HAIR, [92, 66, 50], 0.7 * wave(q.ds * 5 + q.df * 1.7) * wave(q.df * 3)));
  return parts;
}

/* Paints the model into a sprite: for every pixel the nearest part, its soft shading by the game's light, the shade where parts meet. */
const LW = (() => { const v = [-0.6, -0.42, 0.85], n = Math.hypot(...v); return v.map(x => x / n); })();
function sprite(pitch, a, sp, ph, dark, unit) {
  const N = Math.ceil(BOX * unit), half = N / 2, Z = new Float32Array(N * N).fill(-1e9), C = new Float32Array(N * N * 3), NR = new Float32Array(N * N * 3);
  const ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(pitch), spi = Math.sin(pitch), foot = BOX * footAt(pitch) * unit;
  const cam = ([f, s, z]) => { const x = f * ca - s * sa, y = f * sa + s * ca; return [x, y * spi - z * cp, z * spi + y * cp]; };
  const back = (X, Y, D) => { const y = Y * spi + D * cp, z = -Y * cp + D * spi; return [X * ca + y * sa, -X * sa + y * ca, z]; };
  for (const P of model(sp, ph)) {
    let x0, x1, y0, y1, hit;
    if (P.c) {
      const c = cam(P.c), ct = Math.cos(P.tilt), st = Math.sin(P.tilt), ax = [cam([ct, 0, -st]), cam([0, 1, 0]), cam([st, 0, ct])].map((v, i) => v.map(q => q / P.r[i])), R = Math.max(...P.r);
      const A = ax[0][2] ** 2 + ax[1][2] ** 2 + ax[2][2] ** 2;
      x0 = c[0] - R; x1 = c[0] + R; y0 = c[1] - R; y1 = c[1] + R;
      hit = (X, Y) => {
        const dx = X - c[0], dy = Y - c[1], u = ax.map(v => v[0] * dx + v[1] * dy), B = u[0] * ax[0][2] + u[1] * ax[1][2] + u[2] * ax[2][2], q = B * B - A * (u[0] ** 2 + u[1] ** 2 + u[2] ** 2 - 1);
        if (q <= 0) return null;
        const D = (-B + Math.sqrt(q)) / A, w = u.map((v, i) => v + D * ax[i][2]), n = [0, 1, 2].map(j => w[0] * ax[0][j] + w[1] * ax[1][j] + w[2] * ax[2][j]), l = Math.hypot(...n);
        return {D: c[2] + D, n: n.map(v => v / l), u: 0, h: w[2] * P.r[2], ff: w[0]};
      };
    } else {
      const p = cam(P.a), q = cam(P.b), d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], dr = P.rb - P.ra, R = Math.max(P.ra, P.rb);
      x0 = Math.min(p[0], q[0]) - R; x1 = Math.max(p[0], q[0]) + R; y0 = Math.min(p[1], q[1]) - R; y1 = Math.max(p[1], q[1]) + R;
      hit = (X, Y) => {
        const ex = X - p[0], ey = Y - p[1], g = t => (P.ra + dr * t) ** 2 - (ex - d[0] * t) ** 2 - (ey - d[1] * t) ** 2;
        const den = d[0] ** 2 + d[1] ** 2 - dr * dr;
        let t = den > 1e-6 ? clamp((ex * d[0] + ey * d[1] + P.ra * dr) / den) : (g(1) > g(0) ? 1 : 0);
        if (g(t) <= 0) return null;
        // the nearest point of the round limb to the eye: its depth rises, then falls, along the limb
        let lo = d[2] > 0 ? t : 0, hi = d[2] > 0 ? 1 : t;
        const D = v => { const G = g(v); return G > 0 ? d[2] * v + Math.sqrt(G) : -1e6 - Math.abs(v - t); };
        for (let i = 0; i < 11; i++) { const a1 = lo + (hi - lo) * 0.4, b1 = lo + (hi - lo) * 0.6; if (D(a1) < D(b1)) lo = a1; else hi = b1; }
        t = (lo + hi) / 2; const G = g(t); if (G <= 0) return null;
        const n = [ex - d[0] * t, ey - d[1] * t, Math.sqrt(G)], l = Math.hypot(...n);
        return {D: p[2] + d[2] * t + n[2], n: n.map(v => v / l), u: t, h: 0, ff: 0};
      };
    }
    const c = P.c || P.a;
    for (let j = Math.max(0, Math.floor(y0 * unit + foot)); j <= Math.min(N - 1, y1 * unit + foot); j++) for (let i = Math.max(0, Math.floor(x0 * unit + half)); i <= Math.min(N - 1, x1 * unit + half); i++) {
      const X = (i + 0.5 - half) / unit, Y = (j + 0.5 - foot) / unit, h = hit(X, Y), o = j * N + i;
      if (!h || h.D <= Z[o]) continue;
      const w = back(X, Y, h.D); Z[o] = h.D;
      const col = P.col({f: w[0], s: w[1], z: w[2], u: h.u, h: P.c ? h.h : w[2], ff: h.ff, df: w[0] - c[0], ds: w[1] - c[1], dz: w[2] - c[2]});
      for (let k = 0; k < 3; k++) { C[o * 3 + k] = col[k]; NR[o * 3 + k] = h.n[k]; }
    }
  }
  const LC = [LW[0], LW[1] * spi - LW[2] * cp, LW[2] * spi + LW[1] * cp], UP = [0, -cp, spi], cvs = cv0(N), x = cvs.getContext('2d'), im = x.createImageData(N, N);
  // seen low, the light behind the figure would leave its front dark: it comes round a little
  LC[2] = Math.max(LC[2], 0.6); { const l = Math.hypot(...LC); LC.forEach((v, i) => { LC[i] = v / l; }); }
  const day = [1.04, 1, 0.94], ni = [0.62, 0.68, 0.88], tint = mx(day, ni, dark), ring = Array.from({length: 12}, (_, i) => { const r = (i % 2 ? 1.5 : 0.75) * unit; return [Math.round(Math.cos(i / 12 * TAU) * r), Math.round(Math.sin(i / 12 * TAU) * r)]; });
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = j * N + i; if (Z[o] < -1e8) continue;
    let occ = 0;
    for (const [a1, b1] of ring) { const u = i + a1, v = j + b1; if (u >= 0 && v >= 0 && u < N && v < N) occ += clamp((Z[v * N + u] - Z[o] - 0.35) / 2); }
    const n = [NR[o * 3], NR[o * 3 + 1], NR[o * 3 + 2]], df = Math.max(0, n[0] * LC[0] + n[1] * LC[1] + n[2] * LC[2]), sky = 0.5 + 0.5 * (n[0] * UP[0] + n[1] * UP[1] + n[2] * UP[2]);
    const lum = (0.4 + 0.24 * sky + 0.7 * df) * (1 - 0.6 * occ / 12), edge = (1 - n[2]) ** 2 * df, moon = [206, 220, 255], sun = [255, 240, 214];
    for (let k = 0; k < 3; k++) im.data[o * 4 + k] = C[o * 3 + k] * lum * tint[k] + edge * (dark * 120 * moon[k] / 255 + (1 - dark) * 70 * sun[k] / 255);
    let cover = 0;   // a soft edge: see-through where the figure ends
    for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) if (Z[o + v * N + u] > -1e8) cover++;
    im.data[o * 4 + 3] = 255 * Math.min(1, cover / 8);
  }
  x.putImageData(im, 0, 0);
  return cvs;
}
const footAt = pitch => 0.5 + 0.3 * Math.cos(pitch);   // where the feet stand in the sprite, down from its top

/* One figure on the sand at (px, py): its soft shadow, then its sprite, kept for the next time it stands so (32 ways, 16 steps). */
const shCv = cv0(8), sprites = new Map(), lastAt = new Map();
let fresh = 0;   // new sprites painted this frame: at most three, so a slow phone never stalls (the last one drawn there stays)
function drawStillsuit(x, st, px, py, {a, sp, ph, li, size, k, slot = 'play'}) {
  const S = STYLES[st], unit = S.k * size, pitch = S.pitch * Math.PI / 180, q = (v, n) => Math.round(v * n) / n;
  const ai = ((Math.round(a / TAU * 32) % 32) + 32) % 32, sv = sp < 0.03 ? 0 : Math.max(0.2, q(sp, 5)), pi = sv ? ((Math.round(ph / TAU * 16) % 16) + 16) % 16 : 0, dk = q(li.dark, 4);
  const res = Math.min(7, unit * k * 1.7), key = [st, ai, sv, pi, dk, res.toFixed(2)].join();
  let im = sprites.get(key);
  if (!im && fresh >= 3 && lastAt.has(slot + st)) im = lastAt.get(slot + st);
  if (!im) { fresh++; if (sprites.size > 500) sprites.delete(sprites.keys().next().value); sprites.set(key, im = sprite(pitch, ai / 32 * TAU, sv, pi / 16 * TAU, dk, res)); }
  lastAt.set(slot + st, im);
  // the shadow: every part laid down on the sand away from the light, blurred
  const n = Math.ceil(100 * unit * k), kk = unit * k, far = 4000, s = shCv.getContext('2d');
  shCv.width = shCv.height = n;
  s.setTransform(kk, 0, 0, kk, n * 0.35 - far, n * 0.35); s.shadowColor = '#140a04'; s.shadowOffsetX = far; s.shadowBlur = 1.6 * li.shadow.soft * kk; s.lineCap = 'round';
  const c = Math.cos(ai / 32 * TAU), e = Math.sin(ai / 32 * TAU), lay = ([f, r, z]) => [f * c - r * e + z * 0.27 * li.shadow.len, f * e + r * c + z * 0.27 * li.shadow.len];
  for (const p of model(sv, pi / 16 * TAU)) {
    const [A, B] = p.c ? [[p.c[0], p.c[1], p.c[2] - p.r[2] * 0.6], [p.c[0], p.c[1], p.c[2] + p.r[2] * 0.6]] : [p.a, p.b];
    s.lineWidth = 2 * (p.c ? Math.min(p.r[0], p.r[1]) : p.ra); s.beginPath(); s.moveTo(...lay(A)); s.lineTo(...lay(B)); s.stroke();
  }
  x.globalAlpha = 0.4 * li.shadow.alpha; x.drawImage(shCv, px - 35 * unit, py - 35 * unit, 100 * unit, 100 * unit); x.globalAlpha = 1;
  const b = BOX * unit; x.imageSmoothingQuality = 'high'; x.drawImage(im, px - b / 2, py - b * footAt(pitch), b, b);
}
const figCv = cv0(8);
function drawToday(x, px, py, {a, sp, li, size, k}) {
  const b = FIG_BOX * size, n = Math.ceil(b * k); figCv.width = figCv.height = n;
  paintFigure(figCv.getContext('2d'), {cx: n / 2, cy: n / 2, unit: size * k, a, sp, t, dark: li.dark, shadow: li.shadow, still: false});
  x.drawImage(figCv, px - b / 2, py - b / 2, b, b);
}
const drawMan = (x, st, px, py, o) => st === 'T' ? drawToday(x, px, py, o) : drawStillsuit(x, st, px, py, o);

/* ---------- the ground: the game's own sand and rocks ---------- */
let F = {w: 360, h: 600}, K = 2, SEED = Math.floor(Math.random() * 1e9);
function ground(level) {
  return once(`ground${level}|${SEED}|${F.h}|${K}`, () => {
    const R = looks(SEED + level * 13), rocks = [[70 + R() * 50, F.h * 0.36], [230 + R() * 70, F.h * 0.7]].map(([x, y]) => ({x, y, r: 24 + R() * 10}));
    const li = lightLook(LOOK).update({t: 0, level}, false, 0, true), m = 0, k = Math.min(2, K);
    const s = cv0(F.w * k, F.h * k), moon = cv0(F.w * k, F.h * k);
    paintSand(s.getContext('2d'), {w: F.w, h: F.h, m, k, pal: li.pal, seed: SEED, level, details: sandDetails(SEED, level, rocks, F.w, F.h, LOOK), moon: moon.getContext('2d'), glints: sandGlints(SEED, level, rocks, F.w, F.h, LOOK), L: LOOK});
    const art = rocks.map((o, i) => {
      const n = o.r * ROCK_BOX * K, [img, shadow, rim] = [cv0(n), cv0(n), cv0(n)];
      paintRock({img: img.getContext('2d'), shadow: shadow.getContext('2d'), rim: rim.getContext('2d')}, o, {seed: SEED, level, i, k: K, pal: li.pal, L: LOOK});
      return {img, shadow, rim};
    });
    return {s, moon, rocks, art};
  });
}
function drawGround(x, level, li, rocks = true) {
  const gr = ground(level);
  x.drawImage(gr.s, 0, 0, F.w, F.h);
  if (rocks) gr.rocks.forEach((o, i) => {
    const b = o.r * ROCK_BOX, len = o.r * (LOOK.rockShadow + (LOOK.rockShadowNight - LOOK.rockShadow) * li.dark);
    x.globalAlpha = LOOK.rockShadowA * li.shadow.alpha;
    for (let j = 1; j <= 4; j++) x.drawImage(gr.art[i].shadow, o.x + len * 0.15 * j - b / 2, o.y + len * 0.2 * j - b / 2, b, b);
    x.globalAlpha = 1; x.drawImage(gr.art[i].img, o.x - b / 2, o.y - b / 2, b, b);
  });
  if (li.tint !== 0xffffff) { x.globalCompositeOperation = 'multiply'; x.fillStyle = rgba(li.tint); x.fillRect(0, 0, F.w, F.h); }
  if (li.dark > 0) {
    x.globalCompositeOperation = 'screen'; x.globalAlpha = li.dark; x.drawImage(gr.moon, 0, 0, F.w, F.h); x.globalAlpha = LOOK.rockRim * li.dark;
    if (rocks) gr.rocks.forEach((o, i) => { const b = o.r * ROCK_BOX; x.drawImage(gr.art[i].rim, o.x - b / 2, o.y - b / 2, b, b); });
  }
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
}
/* As much of Phaser's Graphics as the game's own drawing code needs, on Canvas 2D (today's spice, the footprints, the puffs). */
function gfx(x) {
  let f = '', s = '', lw = 1;
  const path = (p, close) => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y)); if (close) x.closePath(); };
  return {
    fillStyle(c, a) { f = rgba(c, a); }, lineStyle(w, c, a) { lw = w; s = rgba(c, a); },
    fillCircle(a, b, r) { x.fillStyle = f; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); },
    strokeCircle(a, b, r) { x.strokeStyle = s; x.lineWidth = lw; x.beginPath(); x.arc(a, b, r, 0, TAU); x.stroke(); },
    fillPoints(p) { x.fillStyle = f; path(p, true); x.fill(); }, strokePoints(p) { x.strokeStyle = s; x.lineWidth = lw; path(p, true); x.stroke(); },
    lineBetween(a, b, c, d) { x.strokeStyle = s; x.lineWidth = lw; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); },
  };
}

/* ---------- the two views ---------- */
const q0 = new URLSearchParams(location.search);
const ui = {style: STYLES[q0.get('variant')] ? q0.get('variant') : 'B', view: q0.get('view') === 'play' ? 'play' : 'compare', level: [1, 5, 10].includes(+q0.get('level')) ? +q0.get('level') : 1, night: q0.get('night') === '1', size: 1, gait: 'run', circle: false};
const cv = $('c'), ctx = cv.getContext('2d'), man = {x: 180, y: 330, want: null}, light = lightLook(LOOK), feet = walker();
let turnRow = 0, t = 0, W = 0, H = 0, ph = 0, shown = 0;
function resize() {
  W = innerWidth; const top = Math.ceil($('bar').getBoundingClientRect().height); H = innerHeight - top;
  const d = Math.min(3, devicePixelRatio || 1); cv.width = W * d; cv.height = H * d; cv.style.top = top + 'px'; cv.style.height = H + 'px';
  K = d * W / 360; F = {w: 360, h: Math.round(H / (W / 360))}; man.y = Math.min(man.y, F.h - 90); cache.clear();
}
function update(dt) {
  t += dt;
  if (man.want) { const dx = man.want.x - man.x, dy = man.want.y - man.y, d = Math.hypot(dx, dy), s = Math.min(d, RULES.maxSpeed * dt * clamp(d / 70, 0.2, 1)); if (d > 1) { man.x += dx / d * s; man.y += dy / d * s; } }
}
const GAITS = {stand: 0, walk: 0.3, run: 1};
function render() {
  fresh = 0;
  const li = light.update({t, level: ui.level}, ui.night, 0, false);
  ctx.setTransform(K, 0, 0, K, 0, 0);
  if (ui.view === 'compare') {
    const ch = F.h / 4, sp = GAITS[ui.gait], z = Math.min(3.2, ch / 54);
    ctx.save(); ctx.scale(2, 2); drawGround(ctx, ui.level, li, false); ctx.restore();
    const rows = ['T', 'A', 'B', 'C'], from = turnRow++ % 4;   // a different row first each frame, so each gets its new sprites
    rows.map((_, i) => (i + from) % 4).forEach(r => {
      const st = rows[r];
      [Math.PI / 2, 0.35, -Math.PI / 2].forEach((a, c) => drawMan(ctx, st, 62 + c * 112, ch * r + ch * (st === 'T' || st === 'A' ? 0.55 : 0.86), {a, sp, ph: t * (sp > 0.5 ? 11 : 6), li, size: z / (STYLES[st].k || 1), k: K, slot: c}));
      ctx.font = 'bold 11px sans-serif'; ctx.textBaseline = 'top'; ctx.fillStyle = rgba(mix(COL.ink, COL.hudNight, li.dark)); ctx.fillText(STYLES[st].name, 6, ch * r + 6);
    });
    return;
  }
  drawGround(ctx, ui.level, li);
  const s = {t, w: F.w, h: F.h, level: ui.level, player: man, tuning: RULES, ride: null}, g = gfx(ctx), k = track(feet, s, LOOK, Math.random, false);
  shown += (k.sp - shown) * 0.25;
  const run = k.sp > RULES.quietBelow; ph = Math.PI * (k.steps + clamp(k.dist / (run ? LOOK.strideRun : LOOK.strideWalk)));
  drawPrints(g, k, t, li, LOOK); drawPuffs(g, k, t, li, LOOK);
  if (ui.circle) { ctx.strokeStyle = 'rgba(255,60,40,.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(man.x, man.y, RULES.playerR, 0, TAU); ctx.stroke(); }
  drawMan(ctx, ui.style, man.x, man.y, {a: k.a, sp: shown, ph, li, size: ui.size, k: K});
}

/* ---------- the buttons ---------- */
const next = (a, v, d = 1) => a[(a.indexOf(v) + d + a.length) % a.length];
function sync() {
  const cmp = ui.view === 'compare';
  $('view').textContent = cmp ? 'Try it in play' : 'Compare close up'; $('lv').textContent = `Level ${ui.level} sand`; $('time').textContent = ui.night ? 'Night' : 'Day';
  $('gait').textContent = {stand: 'Standing', walk: 'Walking', run: 'Running'}[ui.gait]; $('size').textContent = `Size ${ui.size * 100} %`;
  $('gait').hidden = !cmp; $('size').hidden = $('circle').hidden = cmp; $('circle').classList.toggle('on', ui.circle);
  $('lab').textContent = STYLES[ui.style].name; $('sw').style.display = cmp ? 'none' : 'flex';
  $('info').textContent = cmp ? 'Coming toward you, sideways, going away. About 3 times the size in play.' : STYLES[ui.style].note + ' Drag to walk; a short drag is a quiet walk.';
  if (W && Math.ceil($('bar').getBoundingClientRect().height) !== parseInt(cv.style.top)) resize();
}
const on = (id, f) => $(id).addEventListener('click', () => { f(); sync(); });
on('view', () => { ui.view = ui.view === 'play' ? 'compare' : 'play'; });
on('lv', () => { ui.level = next([1, 5, 10], ui.level); });
on('time', () => { ui.night = !ui.night; });
on('gait', () => { ui.gait = next(['run', 'stand', 'walk'], ui.gait); });
on('size', () => { ui.size = next([1, 1.25, 1.5], ui.size); });
on('circle', () => { ui.circle = !ui.circle; });
on('prev', () => { ui.style = next(ORDER, ui.style, -1); }); on('fwd', () => { ui.style = next(ORDER, ui.style); });
const aim = e => { const r = cv.getBoundingClientRect(); man.want = {x: clamp((e.clientX - r.left) * 360 / W, 10, 350), y: clamp((e.clientY - r.top) * 360 / W, 10, F.h - 10)}; };
cv.addEventListener('pointerdown', e => { if (ui.view === 'compare') return; cv.setPointerCapture(e.pointerId); aim(e); });
cv.addEventListener('pointermove', e => { if (man.want) aim(e); });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { man.want = null; });
addEventListener('resize', resize);
sync(); resize();
let last = performance.now(), auto = true;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (auto) { update(dt); render(); } requestAnimationFrame(loop); }
requestAnimationFrame(loop);
window.__proto = {ui, man, sync, sprite, hold: () => { auto = false; }, step: (dt, n = 1) => { for (let i = 0; i < n; i++) { update(dt); render(); } }};
