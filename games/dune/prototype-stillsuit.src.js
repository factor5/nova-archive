/* PROTOTYPE, throwaway (branch prototype/spice-run-stillsuit, never merged). Built into prototype-stillsuit.html with
     npx esbuild games/dune/prototype-stillsuit.src.js --bundle --format=iife   (then put in the page's <script>)
   Question: how should Spice Run's player look instead of today's hooded walker (README 10.5)? The author: "I dont like how the player
   figure is drawn now", with a picture of a figure in a stillsuit as the example: dark hair and beard, a mask at the chin, a charcoal
   chest plate with hoses, a grey-tan ribbed suit, charcoal shoulder and knee pads, gloves and boots, no cloak.
   One figure seen three ways, beside today's (T), ?variant=T|A|B|C:
     A From above:  straight down, as the worm and the sand are seen
     B Tilted:      looked at from above at a slant: the whole suit shows, face, sides and back as it turns
     C Upright:     seen almost from the side, closest to the picture
   Round 2 (the author: "i like the B. Tilted", size 100 %): only B now. The silent walk is crouched low (the author's answer). Riding,
   from the author's second picture: "Those worms are big, and cant be ridden like a horse. The player sits standing, hooked with hooks
   to the worm using them to turn it left or right": a wide stance on its back, a line in each hand to a hook in each side by its head;
   turning, the figure pulls that side's line in and leans to it. Three views: Poses (close up), Walk, Ride. The worm is the game's own
   drawing and its ride steers by the game's own rules (rideStep), without the time limit, spice or storm.
   The figure is a small solid model (round limbs and plates), shaded softly, pixel by pixel, with no lines. The sand, the light, the
   rocks, the footprints, the puffs and today's figure are the game's own code. No rule is the game's (no storm, no worm). Nothing is saved. */
import {COL, looks, mix} from './scenes/look.js';
import {lightLook} from './scenes/light.js';
import {sandDetails, sandGlints, paintSand} from './scenes/sand.js';
import {paintRock, ROCK_BOX} from './scenes/rocks.js';
import {walker, track, drawPrints, drawPuffs} from './scenes/figure.js';
import {wormLook, trackWorm, drawGround as wormGround, drawBody, drawRings, drawHead, wormTextures} from './scenes/worm.js';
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
  B: {name: 'B · Tilted', note: 'From above at a slant. The whole suit shows, front, side and back.', pitch: 48, k: 1},
};
const BOX = 60;
const SUIT = [168, 157, 140], SUITD = [134, 123, 108], PLATE = [84, 91, 102], PLATEL = [122, 129, 140], HOSE = [164, 166, 168], SKIN = [214, 166, 132], HAIR = [46, 32, 25], SOLE = [40, 40, 44], GLOVE = [162, 151, 135];
const mx = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
const wave = v => 0.5 + 0.5 * Math.sin(v);

/* The model: points are [forward, to its right, up]; sp 0 to 1, ph the step's phase (two steps a turn). Each part is a round limb
   {a, b, ra, rb} or an egg {c, r, tilt}, with its colour from the place on it. */
function model({sp = 0, ph = 0, low: cr = 0, ride = false, steer = 0}) {
  const m = Math.min(1, sp * 6), parts = [], HIP = 16, LEG = 7.3, roll = ride ? 0.24 * steer : 0;
  const lean = ride ? 0.2 - 0.12 * Math.abs(steer) : (0.05 + 0.24 * sp) * m + 0.42 * cr;
  const limb = (a, b, ra, rb, col) => parts.push({a, b, ra, rb, col}), egg = (c, r, col, tilt = 0) => parts.push({c, r, col, tilt});
  const feet = [], hands = {};
  let low = 99;
  for (const sd of [-1, 1]) {
    let p = ph + (sd > 0 ? Math.PI : 0), th = m * (0.32 + 0.24 * sp) * Math.sin(p) + 0.04, kn = m * (0.35 + 0.85 * sp) * Math.max(0, Math.cos(p)) + 0.08;
    if (ride) { const give = 0.05 * Math.sin(ph); th = sd < 0 ? 0.98 + give : -0.5 - give; kn = sd < 0 ? 1.1 + 2 * give : 0.16; }   // one foot well ahead, its knee bent
    else { th += 0.62 * cr; kn += 1.15 * cr; }
    const hip = [0, sd * 2.1, HIP], knee = [Math.sin(th) * LEG, sd * 2.75, HIP - Math.cos(th) * LEG], an = [knee[0] + Math.sin(th - kn) * LEG, sd * 3.1, knee[2] - Math.cos(th - kn) * LEG];
    low = Math.min(low, an[2]); feet.push({sd, hip, knee, an, kn});
  }
  const dz = 1.5 - low, up = p => [p[0], p[1], p[2] + dz];
  // the body leans forward from the hips as it runs
  const L = ([f, s, z]) => { const h = z - HIP, c = Math.cos(lean), n = Math.sin(lean); return up([f * c + h * n, s + h * roll, HIP + h * c - f * n]); };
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
    const sh = [0, sd * 5.5, 26.2]; let eb = [Math.sin(an) * U, sd * (6.9 - 0.3 * m), 26.2 - Math.cos(an) * U], ha = [eb[0] + Math.sin(an + el) * 5.4, sd * (7.5 - 1.3 * sp), eb[2] - Math.cos(an + el) * 5.4];
    if (ride) {                                                                                                               // a line in each hand: pulled in to turn that way
      const pull = clamp(0.35 + 0.65 * steer * sd), out = [8.6, sd * 4.6, 24.2], inn = [0.2, sd * 7.6, 18.6];
      ha = out.map((v, i) => v + (inn[i] - v) * pull);
      const mid = ha.map((v, i) => (v + sh[i]) / 2), d = Math.hypot(...ha.map((v, i) => v - sh[i])), b = Math.sqrt(Math.max(0.2, 30 - d * d / 4));
      eb = [mid[0] - b * 0.55, mid[1] + sd * b * 0.45, mid[2] - b * 0.7]; hands[sd] = L(ha);
    }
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
  parts.hands = hands;
  return parts;
}

/* Paints the model into a sprite: for every pixel the nearest part, its soft shading by the game's light, the shade where parts meet. */
const LW = (() => { const v = [-0.6, -0.42, 0.85], n = Math.hypot(...v); return v.map(x => x / n); })();
function sprite(pitch, a, pose, dark, unit) {
  const N = Math.ceil(BOX * unit), half = N / 2, Z = new Float32Array(N * N).fill(-1e9), C = new Float32Array(N * N * 3), NR = new Float32Array(N * N * 3);
  const ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(pitch), spi = Math.sin(pitch), foot = BOX * footAt(pitch) * unit;
  const cam = ([f, s, z]) => { const x = f * ca - s * sa, y = f * sa + s * ca; return [x, y * spi - z * cp, z * spi + y * cp]; };
  const back = (X, Y, D) => { const y = Y * spi + D * cp, z = -Y * cp + D * spi; return [X * ca + y * sa, -X * sa + y * ca, z]; };
  for (const P of model(pose)) {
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
function drawStillsuit(x, st, px, py, {a, sp, ph, low = 0, ride = false, steer = 0, hooks = null, li, size, k, slot = 'play'}) {
  const S = STYLES[st], unit = S.k * size, pitch = S.pitch * Math.PI / 180, q = (v, n) => Math.round(v * n) / n;
  const ai = ((Math.round(a / TAU * 32) % 32) + 32) % 32, sv = sp < 0.03 ? 0 : Math.max(0.2, q(sp, 5)), pi = sv ? ((Math.round(ph / TAU * 16) % 16) + 16) % 16 : 0, dk = q(li.dark, 4);
  const pose = {sp: ride ? 0 : sv, ph: (ride ? Math.round(ph / TAU * 8) / 8 : pi / 16) * TAU, low: q(low, 3), ride, steer: q(steer, 3)};
  const res = Math.min(7, unit * k * 1.7), key = [st, ai, pose.sp, pose.ph.toFixed(2), pose.low, ride, pose.steer, dk, res.toFixed(2)].join();
  let im = sprites.get(key);
  if (!im && fresh >= 3 && lastAt.has(slot + st)) im = lastAt.get(slot + st);
  if (!im) { fresh++; if (sprites.size > 500) sprites.delete(sprites.keys().next().value); sprites.set(key, im = sprite(pitch, ai / 32 * TAU, pose, dk, res)); }
  lastAt.set(slot + st, im);
  // the shadow: every part laid down on the sand away from the light, blurred
  const n = Math.ceil(100 * unit * k), kk = unit * k, far = 4000, s = shCv.getContext('2d');
  shCv.width = shCv.height = n;
  s.setTransform(kk, 0, 0, kk, n * 0.35 - far, n * 0.35); s.shadowColor = '#140a04'; s.shadowOffsetX = far; s.shadowBlur = 1.6 * li.shadow.soft * kk; s.lineCap = 'round';
  const c = Math.cos(ai / 32 * TAU), e = Math.sin(ai / 32 * TAU), lay = ([f, r, z]) => [f * c - r * e + z * 0.27 * li.shadow.len, f * e + r * c + z * 0.27 * li.shadow.len];
  const body = model(pose);
  for (const p of body) {
    const [A, B] = p.c ? [[p.c[0], p.c[1], p.c[2] - p.r[2] * 0.6], [p.c[0], p.c[1], p.c[2] + p.r[2] * 0.6]] : [p.a, p.b];
    s.lineWidth = 2 * (p.c ? Math.min(p.r[0], p.r[1]) : p.ra); s.beginPath(); s.moveTo(...lay(A)); s.lineTo(...lay(B)); s.stroke();
  }
  x.globalAlpha = 0.4 * li.shadow.alpha; x.drawImage(shCv, px - 35 * unit, py - 35 * unit, 100 * unit, 100 * unit); x.globalAlpha = 1;
  // the lines to the hooks: behind the figure when it faces away, before it when it comes toward you
  const lines = () => { if (hooks) for (const sd of [-1, 1]) {
    const [f, r, z] = body.hands[sd], hx = px + (f * c - r * e) * unit, hy = py + ((f * e + r * c) * Math.sin(pitch) - z * Math.cos(pitch)) * unit, k1 = hooks[sd], sag = 3 * (1 - clamp(0.5 + 0.5 * steer * sd));
    drawLine(x, hx, hy, k1, sag, li);
  } };
  if (e < 0) lines();
  const b = BOX * unit; x.imageSmoothingQuality = 'high'; x.drawImage(im, px - b / 2, py - b * footAt(pitch), b, b);
  if (e >= 0) lines();
}
/* A line from a hand to its hook in the worm's side, slack or taut, with its soft shadow on the worm; the hook a small steel claw. */
function drawLine(x, hx, hy, k, sag, li) {
  const path = (dx, dy) => { x.beginPath(); x.moveTo(hx + dx, hy + dy); x.quadraticCurveTo((hx + k.x) / 2 + dx, (hy + k.y) / 2 + sag + dy, k.x + dx * 0.3, k.y + dy * 0.3); x.stroke(); };
  const dim = (c1, c2) => rgba(mix(c1, c2, li.dark));
  x.lineCap = 'round';
  x.strokeStyle = 'rgba(20,10,4,.28)'; x.lineWidth = 1.5; path(1.6, 2.2);
  x.strokeStyle = dim(0x4a3a2c, 0x2c2c3e); x.lineWidth = 1.05; path(0, 0);
  x.strokeStyle = dim(0xc9b79c, 0x9aa4c4); x.lineWidth = 0.4; path(-0.15, -0.2);
  x.strokeStyle = dim(0x34363f, 0x22242e); x.lineWidth = 1.7; x.beginPath(); x.moveTo(k.x, k.y); x.lineTo(k.x + Math.cos(k.a) * 3.2, k.y + Math.sin(k.a) * 3.2); x.stroke();
  x.strokeStyle = dim(0xd6deec, 0xa8b4d6); x.lineWidth = 0.6; x.stroke();
}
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

/* ---------- the worm: the game's own drawing (scenes/worm.js), its image pools on Canvas 2D ---------- */
const atlas = {cv: null, at: new Map()}, tinted = new Map();
wormTextures({textures: {exists: () => false, createCanvas: (key, w, h) => { atlas.cv = cv0(w, h); return {getContext: () => atlas.cv.getContext('2d'), add: (n, i, x, y, w1) => atlas.at.set(n, [x, y, w1]), refresh() {}}; }}});
function cell(key, tint) {
  const id = key + tint; let c = tinted.get(id);
  if (!c) {
    if (tinted.size > 600) tinted.clear();
    const [x, y, n] = atlas.at.get(key), g = (c = cv0(n)).getContext('2d');
    g.drawImage(atlas.cv, x, y, n, n, 0, 0, n, n);
    if (tint !== 0xffffff) { g.globalCompositeOperation = 'multiply'; g.fillStyle = rgba(tint); g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'destination-in'; g.drawImage(atlas.cv, x, y, n, n, 0, 0, n, n); }
    tinted.set(id, c);
  }
  return c;
}
const pool = {put(key, x, y, w, h, tint = 0xffffff, alpha = 1, rot = 0) {
  if (alpha <= 0.003 || w <= 0 || h <= 0) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, alpha); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.drawImage(cell(key, tint), -w / 2, -h / 2, w, h); ctx.restore();
}};

/* ---------- the three views ---------- */
const q0 = new URLSearchParams(location.search), VIEWS = ['poses', 'walk', 'ride'];
const ui = {view: VIEWS.includes(q0.get('view')) ? q0.get('view') : 'ride', level: 1, night: false, close: true, big: 1};
const cv = $('c'), ctx = cv.getContext('2d'), man = {x: 180, y: 330, want: null}, light = lightLook(LOOK), feet = walker(), rnd = looks(5);
const worm = {x: 90, y: 160, dir: 0.4, speed: 35, state: 'roam', dive: 'up', diveT: 0, stuck: 0, steer: 0, tx: 260, ty: 200};
const LK = () => ({...LOOK, wormGap: LOOK.wormGap * ui.big});   // the worm larger in every direction (the size button; 1 is the game's)
let t = 0, W = 0, H = 0, ph = 0, shown = 0, low = 0, wl = null;
const riding = () => ui.view === 'ride', BACK = 24;   // the rider stands this far behind the worm's head (its middle), on its back
const state = () => ({t, w: F.w, h: F.h, level: ui.level, player: man, tuning: {...RULES, wormR: RULES.wormR * ui.big}, worms: [worm], ride: riding() ? {worm: 0, t: 9} : null});
const turnBy = (a, b) => ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
function resize() {
  W = innerWidth; const top = Math.ceil($('bar').getBoundingClientRect().height); H = innerHeight - top;
  const d = Math.min(3, devicePixelRatio || 1); cv.width = W * d; cv.height = H * d; cv.style.top = top + 'px'; cv.style.height = H + 'px';
  K = d * W / 360; F = {w: 360, h: Math.round(H / (W / 360))}; man.y = Math.min(man.y, F.h - 90); cache.clear();
}
function update(dt) {
  t += dt;
  if (ui.view === 'poses') return;
  const w = worm;
  if (riding()) {   // the game's rideStep, with the finger's place in the joystick's stead
    const amount = man.want ? 1 : 0, off = amount ? turnBy(w.dir, Math.atan2(man.want.y - w.y, man.want.x - w.x)) : 0, turn = RULES.rideTurn * dt, by = clamp(off, -turn, turn);
    w.dir += by;
    const want = RULES.rideSpeed * (RULES.rideIdle + (1 - RULES.rideIdle) * amount); w.speed += clamp(want - w.speed, -RULES.rideAccel * dt, RULES.rideAccel * dt);
    w.steer += (clamp(off * 1.6, -1, 1) - w.steer) * (1 - Math.exp(-dt / 0.12));
  } else {
    if (Math.hypot(w.tx - w.x, w.ty - w.y) < 40) { w.tx = 40 + rnd() * 280; w.ty = 60 + rnd() * (F.h - 120); }
    w.dir += clamp(turnBy(w.dir, Math.atan2(w.ty - w.y, w.tx - w.x)), -1.2 * dt, 1.2 * dt); w.speed += clamp(RULES.wormRoam - w.speed, -160 * dt, 160 * dt);
    if (man.want) { const dx = man.want.x - man.x, dy = man.want.y - man.y, d = Math.hypot(dx, dy), v = Math.min(d, RULES.maxSpeed * dt * clamp(d / 90, 0.25, 1)); if (d > 1) { man.x += dx / d * v; man.y += dy / d * v; } }
  }
  w.x += Math.cos(w.dir) * w.speed * dt; w.y += Math.sin(w.dir) * w.speed * dt;
  if (w.x < 12 || w.x > F.w - 12 || w.y < 12 || w.y > F.h - 12) { w.x = clamp(w.x, 12, F.w - 12); w.y = clamp(w.y, 12, F.h - 12); if (!man.want) { w.dir += turnBy(w.dir, Math.atan2(F.h / 2 - w.y, F.w / 2 - w.x)) > 0 ? 3 * dt : -3 * dt; } }
  for (const o of ground(ui.level).rocks) { const d = Math.hypot(w.x - o.x, w.y - o.y) || 1, m = o.r + RULES.wormR * ui.big; if (d < m) { w.x = o.x + (w.x - o.x) / d * m; w.y = o.y + (w.y - o.y) / d * m; } }
  if (riding()) { man.x = w.x; man.y = w.y; }
  wl = trackWorm(wl || wormLook(0, state(), w), state(), w, LK(), [], rnd, false);
}
function render() {
  fresh = 0;
  const li = light.update({t, level: ui.level}, ui.night, 0, false);
  ctx.setTransform(K, 0, 0, K, 0, 0);
  if (ui.view === 'poses') {
    const ch = F.h / 3, z = Math.min(4, ch / 52);
    ctx.save(); ctx.scale(2, 2); drawGround(ctx, ui.level, li, false); ctx.restore();
    [['Standing', 0, 0, 0], ['Silent walk', 0.3, 1, 5.5], ['Running', 1, 0, 11]].forEach(([name, sp, lw, rate], r) => {
      [Math.PI / 2, 0.35, -Math.PI / 2].forEach((a, c) => drawStillsuit(ctx, 'B', 58 + c * 116, ch * (r + 0.84), {a, sp, low: lw, ph: t * rate, li, size: z, k: K, slot: name + c}));
      ctx.font = 'bold 11px sans-serif'; ctx.textBaseline = 'top'; ctx.fillStyle = rgba(mix(COL.ink, COL.hudNight, li.dark)); ctx.fillText(name, 6, ch * r + 6);
    });
    return;
  }
  const BK = 10 + (BACK - 10) * ui.big, zoom = ui.close ? 2.2 : 1, cx = clamp(man.x, F.w / 2 / zoom, F.w - F.w / 2 / zoom), cy = clamp(man.y, F.h / 2 / zoom, F.h - F.h / 2 / zoom);
  view = {zoom, x: cx - F.w / 2 / zoom, y: cy - F.h / 2 / zoom};
  ctx.scale(zoom, zoom); ctx.translate(-view.x, -view.y);
  drawGround(ctx, ui.level, li);
  const s = state(), g = gfx(ctx), k = track(feet, s, LOOK, rnd, false), run = k.sp > RULES.quietBelow + 0.01, size = 1, ringCol = mix(COL.ink, COL.ringNight, li.dark);
  shown += (k.sp - shown) * 0.25; low += ((!riding() && !run && k.sp > 0.03 && man.want ? 1 : 0) - low) * 0.2;
  drawPrints(g, k, t, li, LOOK);
  if (wl) {
    wormGround(pool, wl, worm, s, LK(), li, false);
    const segs = drawBody(pool, wl, worm, s, LK(), li, false); drawRings(pool, worm, s, li, ringCol);
    const head = drawHead(pool, pool, wl, worm, s, segs, LK(), li);
    if (riding() && head && segs.length > 2) {
      ctx.strokeStyle = rgba(COL.gold); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(head.x, head.y, head.r, 0, TAU); ctx.stroke();   // the ridden worm's gold rim, as in the game
      const at = d => { let q = segs[0]; for (const p of segs) if (Math.abs(p.d - d) < Math.abs(q.d - d)) q = p; return q; }, a1 = segs.findIndex(p => p.d >= BK), A = segs[Math.max(1, a1)], B = segs[Math.max(0, a1 - 1)], f = clamp((A.d - BK) / ((A.d - B.d) || 1));
      const x = A.x + (B.x - A.x) * f, y = A.y + (B.y - A.y) * f, hk = at(6 * ui.big), hooks = {};
      for (const sd of [-1, 1]) hooks[sd] = {x: hk.x - Math.sin(worm.dir) * sd * hk.r * 0.86, y: hk.y + Math.cos(worm.dir) * sd * hk.r * 0.86, a: worm.dir + sd * 1.9};
      drawStillsuit(ctx, 'B', x, y + 2, {a: k.a, sp: 0, ride: true, steer: worm.steer, hooks, ph: t * 7, li, size, k: K * zoom});
      return;
    }
  }
  drawPuffs(g, k, t, li, LOOK);
  ph = Math.PI * (k.steps + clamp(k.dist / (run ? LOOK.strideRun : LOOK.strideWalk)));
  drawStillsuit(ctx, 'B', man.x, man.y, {a: k.a, sp: shown, low, ph, li, size, k: K * zoom});
}
let view = {zoom: 1, x: 0, y: 0};

/* ---------- the buttons ---------- */
const next = (a, v) => a[(a.indexOf(v) + 1) % a.length];
function sync() {
  for (const v of VIEWS) $(v).classList.toggle('on', ui.view === v);
  $('time').textContent = ui.night ? 'Night' : 'Day'; $('lv').textContent = `Level ${ui.level}`; $('close').textContent = ui.close ? 'Close up' : 'Real size'; $('big').textContent = `Worm ${ui.big * 100} %`; $('big').hidden = $('close').hidden = ui.view === 'poses';
  $('info').textContent = {poses: 'Coming toward you, sideways, going away.', walk: 'Drag to walk. A finger close to the figure is a silent walk, further away a run.', ride: 'Hold a finger where the worm should go. The figure pulls the line on that side.'}[ui.view];
  if (W && Math.ceil($('bar').getBoundingClientRect().height) !== parseInt(cv.style.top)) resize();
}
const on = (id, f) => $(id).addEventListener('click', () => { f(); sync(); });
for (const v of VIEWS) on(v, () => { if (ui.view === 'ride' && v === 'walk') { man.x = clamp(worm.x + 50, 20, 340); man.want = null; } ui.view = v; });
on('lv', () => { ui.level = next([1, 5, 10], ui.level); }); on('time', () => { ui.night = !ui.night; }); on('big', () => { ui.big = next([1, 1.5, 2], ui.big); wl = null; for (let i = 0; i < 40; i++) update(1 / 30); }); on('close', () => { ui.close = !ui.close; });
let finger = null;
const aim = () => { if (!finger) return; const u = 360 / W; man.want = {x: finger.x * u / view.zoom + view.x, y: finger.y * u / view.zoom + view.y}; if (!riding()) { man.want.x = clamp(man.want.x, 10, 350); man.want.y = clamp(man.want.y, 10, F.h - 10); } };
const touch = e => { const r = cv.getBoundingClientRect(); finger = {x: e.clientX - r.left, y: e.clientY - r.top}; aim(); };
cv.addEventListener('pointerdown', e => { if (ui.view === 'poses') return; cv.setPointerCapture(e.pointerId); touch(e); });
cv.addEventListener('pointermove', e => { if (finger) touch(e); });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { finger = man.want = null; });
addEventListener('resize', resize);
sync(); resize();
for (let i = 0; i < 60; i++) update(1 / 30);   // the worm's body lies out behind it from the start
let last = performance.now(), auto = true;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (auto) { aim(); update(dt); render(); } requestAnimationFrame(loop); }
requestAnimationFrame(loop);
window.__proto = {ui, man, worm, sync, hold: () => { auto = false; }, step: (dt, n = 1) => { for (let i = 0; i < n; i++) { update(dt); render(); } }};
