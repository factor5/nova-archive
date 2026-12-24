/* PROTOTYPE, throwaway (branch prototype/spice-run-spice, never merged). Built into prototype-spice.html with:
     npx esbuild games/dune/prototype-spice.src.js --bundle --format=iife   (then put in the page's <script>)
   Question: how should Spice Run's spice look (README 10.9)? Today's look (T) beside three styles, ?variant=T|A|B|C:
     A Glowing grains: a loose cluster of small glowing grains
     B Dust mound:     a small soft mound of orange dust, bright grains on top
     C Soft crystal:   today's diamond painted soft, like a crystal, with small shards beside it
   The same in all three: the stain, the pale glow and the warm night glow, glints, the puff as a piece appears, the sparkle and the
   grains to the counter, the counter's colour with one left, the spice blow, and the grains blowing off as a patch fades.
   Round 2 (the author: "i like A. glowing grains, but i dont like the color"): style A is the default and six colours can be tried,
   ?colour=orange|cinnamon|ember|gold|violet|blue, with the arrows; Compare shows every colour on the sand of levels 1, 5 and 10; the
   Style button still brings the other styles back.
   Round 3 (the author: "make something between violet and gold, also it shouldn't look like a pile but like a dust"): two dust shapes,
   ?variant=D (loose dust) and E (dust drifted by the wind), flat on the sand with no heap, no beads and hardly any stain; three colours
   between violet and gold (rose gold, violet with gold sparks, violet edges with a gold heart) beside plain violet and gold. The other
   styles and colours still open from the address (?variant=, ?colour=) but are out of the buttons.
   The sand, the light, the rocks, the walker and today's spice are the game's own code; the rest is Canvas 2D, not Phaser, and no rule
   is the game's (no storm, no worm, no level end). Nothing is saved. */
import {COL, circle, line, poly, diamond, looks, mix} from './scenes/look.js';
import {lightLook} from './scenes/light.js';
import {sandDetails, sandGlints, paintSand} from './scenes/sand.js';
import {paintRock, ROCK_BOX} from './scenes/rocks.js';
import {walker, track, drawPrints, drawPuffs, paintFigure, FIG_BOX} from './scenes/figure.js';
import {C as LOOK} from './tuning.js';
import RULES from './sim/tuning.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sstep = (a, b, x) => { const f = clamp((x - a) / (b - a)); return f * f * (3 - 2 * f); };
const rgba = (c, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
const rgb = (r, g, b) => (r << 16) | (g << 8) | b;
const rnd = (a, b) => a + Math.random() * (b - a);
const $ = id => document.getElementById(id);

/* ---------- first guesses ---------- */
const STYLES = {
  T: ['Today', 'Flat diamonds, drawn lines and a ring as a patch appears. Nothing else happens.'],
  A: ['Glowing grains', 'A loose cluster of small glowing grains, scattered on a stain.'],
  B: ['Dust mound', 'A small soft heap of orange dust with a few bright grains on top.'],
  D: ['Loose dust', 'A thin layer of fine dust lying on the sand.'],
  E: ['Drifted dust', 'Fine dust drawn out into wisps by the wind.'],
  C: ['Soft crystal', "Today's diamond, painted soft like a crystal, with small shards."],
};
const P = {
  glintEvery: [3, 7.5], glintLast: 0.55, puffLast: 0.65, sparkLast: 0.4, flyLast: [0.4, 0.62], fly: 4, flyRich: 6, blowLast: 1.1, pulseLast: 0.4,
};
/* A colour: a piece's and a rich piece's dark, middle and bright tones; the stain under it, the pale glow by day, the warm glow at
   night, the dust and its lit side, the sparks and glints, the counter with one left by day and at night, the patch's stain. */
const col = (name, note, sm, big, stain, halo, warm, dust, dustHi, spark, leftDay, leftNight, patch) => ({name, note, sm: sm.map(c => rgb(...c)), big: big.map(c => rgb(...c)),
  stain: rgb(...stain), halo: rgb(...halo), warm: rgb(...warm), dust: rgb(...dust), dustHi: rgb(...dustHi), spark: rgb(...spark), leftDay: rgb(...leftDay), leftNight: rgb(...leftNight), patch: patch.map(c => rgb(...c))});
const COLOURS = {
  orange: col('Orange', 'Round 1: bright orange.', [[126, 42, 10], [224, 98, 26], [255, 200, 122]], [[166, 58, 8], [255, 132, 28], [255, 238, 172]],
    [122, 48, 14], [255, 232, 184], [255, 128, 40], [226, 112, 40], [255, 178, 104], [255, 214, 140], [150, 46, 4], [255, 196, 120], [[176, 74, 22], [232, 122, 46]]),
  cinnamon: col('Cinnamon', 'Dark red-brown, like the ground spice, with copper sparks.', [[58, 20, 12], [132, 52, 26], [244, 168, 104]], [[78, 26, 14], [170, 70, 32], [255, 206, 140]],
    [70, 28, 16], [255, 236, 204], [226, 96, 44], [150, 68, 36], [206, 122, 74], [255, 200, 140], [104, 32, 14], [244, 168, 104], [[112, 46, 24], [160, 78, 44]]),
  ember: col('Ember red', 'Deep red with glowing orange tips, like hot coals.', [[96, 8, 10], [196, 32, 22], [255, 162, 84]], [[126, 8, 10], [236, 48, 24], [255, 212, 120]],
    [92, 18, 14], [255, 226, 196], [255, 62, 30], [198, 52, 34], [246, 116, 76], [255, 186, 110], [150, 12, 10], [255, 140, 104], [[150, 34, 24], [206, 70, 46]]),
  gold: col('Gold', 'Bright yellow gold on a dark stain.', [[140, 82, 6], [244, 178, 22], [255, 244, 176]], [[168, 100, 4], [255, 204, 36], [255, 252, 214]],
    [96, 56, 14], [255, 244, 200], [255, 190, 50], [226, 164, 44], [255, 220, 120], [255, 242, 170], [122, 68, 0], [255, 220, 110], [[176, 116, 22], [232, 176, 58]]),
  violet: col('Violet', 'Purple with pink sparks, far from every sand colour.', [[66, 16, 84], [150, 52, 168], [252, 178, 240]], [[86, 20, 110], [190, 72, 214], [255, 214, 250]],
    [72, 30, 74], [255, 232, 240], [204, 84, 255], [158, 78, 164], [216, 146, 214], [255, 202, 246], [98, 18, 116], [236, 166, 255], [[122, 56, 112], [170, 98, 152]]),
  blue: col('Spice blue', 'The deep blue of eyes changed by spice. Close to the water flask.', [[14, 28, 104], [36, 78, 204], [166, 214, 255]], [[18, 36, 140], [48, 108, 246], [206, 236, 255]],
    [34, 38, 84], [244, 240, 232], [60, 120, 255], [66, 98, 178], [130, 166, 226], [190, 226, 255], [16, 36, 128], [150, 200, 255], [[70, 76, 128], [104, 124, 170]]),
};
Object.assign(COLOURS, {
  rose: col('Rose gold', 'The even mix of violet and gold.', [[122, 44, 76], [206, 100, 104], [255, 214, 170]], [[140, 48, 88], [236, 126, 112], [255, 232, 194]],
    [104, 44, 60], [255, 238, 214], [255, 128, 120], [206, 112, 110], [246, 172, 144], [255, 222, 176], [126, 30, 66], [255, 192, 160], [[166, 82, 98], [222, 142, 122]]),
  sparks: col('Violet, gold sparks', 'Violet dust with fine gold specks in it.', [[92, 28, 110], [156, 62, 156], [255, 208, 84]], [[106, 32, 130], [186, 82, 184], [255, 220, 104]],
    [80, 34, 78], [255, 238, 208], [214, 96, 214], [158, 78, 156], [226, 166, 120], [255, 214, 100], [104, 22, 112], [255, 210, 110], [[128, 62, 116], [180, 106, 140]]),
  heart: col('Gold heart', 'Gold in the middle, violet at the edges.', [[132, 44, 142], [238, 170, 52], [255, 238, 164]], [[150, 50, 164], [255, 192, 62], [255, 246, 190]],
    [90, 40, 78], [255, 240, 208], [240, 140, 130], [186, 100, 134], [246, 194, 104], [255, 230, 140], [116, 28, 104], [255, 212, 120], [[146, 74, 122], [222, 156, 88]]),
});
const PICK = ['rose', 'sparks', 'heart', 'violet', 'gold'], SHAPES = ['D', 'E', 'A', 'T'];   // what the buttons step through
let paint = 'orange';
const use = c => { paint = c; Object.assign(P, COLOURS[c]); };   // the colour the next textures and drawings take
use('orange');

/* ---------- textures, painted once ---------- */
const cv0 = (w, h = w) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
const cache = new Map(), once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const soft = c => once('soft' + c, () => {      // one soft round puff of a colour
  const s = 64, o = cv0(s), x = o.getContext('2d'), g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  for (const [at, a] of [[0, 1], [0.2, 0.86], [0.45, 0.45], [0.7, 0.15], [1, 0]]) g.addColorStop(at, rgba(c, a));
  x.fillStyle = g; x.fillRect(0, 0, s, s); return o;
});
const star = c => once('star' + c, () => {      // a glint: a soft point with four soft rays
  const s = 96, o = cv0(s), x = o.getContext('2d'), d = x.createImageData(s, s);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
    const u = Math.abs((i + 0.5) / s * 2 - 1), v = Math.abs((j + 0.5) / s * 2 - 1), r = Math.hypot(u, v), end = sstep(1, 0.2, r);
    const a = Math.exp(-r * r * 60) + end * (0.7 * Math.exp(-u * u * 900) + 0.7 * Math.exp(-v * v * 900)) * Math.exp(-r * 2.2) + 0.25 * end * Math.exp(-r * r * 9);
    const n = (j * s + i) * 4; d.data[n] = c >> 16; d.data[n + 1] = (c >> 8) & 255; d.data[n + 2] = c & 255; d.data[n + 3] = 255 * clamp(a);
  }
  x.putImageData(d, 0, 0); return o;
});
function noise(seed) {                           // smooth value noise, 0 to 1
  const h = (i, j) => { let v = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 982451653)) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  const one = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
  return (x, y) => (one(x, y) * 2 + one(x * 2.1 + 9, y * 2.1)) / 3;
}
const BOX = 3.4, TEX = 224;                      // a piece's texture: +-BOX piece sizes, TEX pixels a side
const tones = rich => rich ? P.big : P.sm;
const ramp = (T, v) => v < 0.5 ? mix(T[0], T[1], clamp(v * 2)) : mix(T[1], T[2], clamp(v * 2 - 1));

function pixels(f) {                             // a texture from f(x, y) in piece sizes: [colour, alpha]
  const o = cv0(TEX), x = o.getContext('2d'), d = x.createImageData(TEX, TEX);
  for (let j = 0; j < TEX; j++) for (let i = 0; i < TEX; i++) {
    const [c, a] = f(((i + 0.5) / TEX * 2 - 1) * BOX, ((j + 0.5) / TEX * 2 - 1) * BOX), n = (j * TEX + i) * 4;
    d.data[n] = c >> 16; d.data[n + 1] = (c >> 8) & 255; d.data[n + 2] = c & 255; d.data[n + 3] = 255 * clamp(a);
  }
  x.putImageData(d, 0, 0); return o;
}
function unitCtx(o) { const x = o.getContext('2d'), k = TEX / (2 * BOX); x.setTransform(k, 0, 0, k, TEX / 2, TEX / 2); return x; }
function grainOn(x, px, py, r, T) {              // one grain: a soft glow, then a rounded body lit from the top left, its rim soft
  let g = x.createRadialGradient(px, py, 0, px, py, r * 2.3);
  g.addColorStop(0, rgba(T[1], 0.55)); g.addColorStop(1, rgba(T[1], 0));
  x.fillStyle = g; x.fillRect(px - r * 2.3, py - r * 2.3, r * 4.6, r * 4.6);
  g = x.createRadialGradient(px - r * 0.3, py - r * 0.35, 0, px, py, r);
  g.addColorStop(0, rgba(T[2])); g.addColorStop(0.35, rgba(mix(T[1], T[2], 0.45), 0.95)); g.addColorStop(0.65, rgba(mix(T[0], T[1], 0.85), 0.7)); g.addColorStop(1, rgba(T[1], 0));
  x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r);
}
const PAINT = {
  A(rich, seed) {
    const R = looks(seed), T = tones(rich), o = cv0(TEX), x = unitCtx(o), n = rich ? 40 : 28, a0 = R() * TAU, g = [];
    const h = x.createRadialGradient(0, 0, 0, 0, 0, 1.5); h.addColorStop(0, rgba(mix(T[0], T[1], 0.6), 0.85)); h.addColorStop(0.5, rgba(mix(T[0], T[1], 0.7), 0.45)); h.addColorStop(1, rgba(T[1], 0));
    x.fillStyle = h; x.fillRect(-1.5, -1.5, 3, 3);
    for (let i = 0; i < n; i++) { const d = 1.6 * Math.pow((i + 0.3) / n, 0.8) * (0.75 + R() * 0.5), a = a0 + i * 2.39996 + (R() - 0.5) * 1.4; g.push([Math.cos(a) * d, Math.sin(a) * d * 0.9, (0.36 - 0.17 * d / 1.6) * (0.5 + Math.pow(R(), 1.6) * 0.95)]); }
    g.sort((a, b) => a[1] - b[1]).forEach(q => grainOn(x, ...q, T));
    return o;
  },
  B(rich, seed) {
    const T = tones(rich), N = noise(seed & 1023), R = looks(seed), a0 = R() * 6;
    const H = (x, y) => { const a = Math.atan2(y, x), e = 1.85 + 0.2 * Math.sin(a * 2 + a0) + 0.14 * Math.sin(a * 3 + a0 * 2), d = Math.hypot(x, y * 1.12) / e; return Math.pow(clamp(1 - d * d), 1.9) * 1.15 + 0.2 * (N(x * 2.6 + 9, y * 2.6 + 9) - 0.5) * sstep(1.05, 0.5, d); };
    const o = pixels((x, y) => {
      const h = H(x, y), e = 0.05, sx = (H(x + e, y) - H(x - e, y)) / (2 * e), sy = (H(x, y + e) - H(x, y - e)) / (2 * e), l = (0.55 * sx + 0.7 * sy) / Math.hypot(sx, sy, 1);
      return [ramp(T, 0.44 + 0.5 * l + 0.16 * h + 0.2 * (N(x * 11 + 40, y * 11 + 40) - 0.5)), sstep(0.0, 0.55, h)];
    }), x = unitCtx(o), n = rich ? 18 : 12;
    for (let i = 0; i < n; i++) { const d = 1.15 * R(), a = R() * TAU; grainOn(x, Math.cos(a) * d - 0.12, Math.sin(a) * d * 0.85 - 0.14, 0.07 + Math.pow(R(), 2) * 0.17, [T[1], T[2], mix(T[2], 0xffffff, 0.5)]); }
    return o;
  },
  C(rich, seed) {
    const T = tones(rich), R = looks(seed), tilt = (R() - 0.5) * 0.4, sd = R() < 0.5 ? -1 : 1;
    const gems = [[0, 0, 1.06, tilt], [sd * 0.95, 0.68, 0.46, tilt + sd * 0.5]];
    if (rich) gems.push([-sd * 0.98, 0.52, 0.52, tilt - sd * 0.45], [sd * 0.62, -0.82, 0.34, tilt + sd * 0.3]);
    return pixels((x, y) => {
      let c = T[1], al = 0;
      for (const [gx, gy, r, t] of [...gems].reverse()) {
        const u0 = (x - gx) / r, v0 = (y - gy) / r, u = u0 * Math.cos(t) + v0 * Math.sin(t), v = (-u0 * Math.sin(t) + v0 * Math.cos(t)) / 1.32;
        const d = Math.pow(Math.pow(Math.abs(u), 1.12) + Math.pow(Math.abs(v), 1.12), 1 / 1.12), a = sstep(1.06, 0.82, d);
        if (a <= 0) continue;
        // four faces that pass softly into each other, lit from the top left, and a paler flat top
        const w = 0.2, fx = sstep(-w, w, u + 0.06), fy = sstep(-w, w, v + 0.08), face = (0.86 * (1 - fx) + 0.55 * fx) * (1 - fy) + (0.4 * (1 - fx) + 0.12 * fx) * fy;
        const top = sstep(0.56, 0.4, d), val = face * (1 - 0.55 * top) + 0.55 * top * (0.78 - 0.3 * (u + v)) + 0.1 * sstep(0.7, 1, d);
        c = mix(c, ramp(T, val), a); al = al + a * (1 - al);
      }
      return [c, al];
    });
  },
};
/* Dust: flat on the sand, no light and shade (which is what makes a heap): a thin veil, denser in uneven patches, that thins out to
   nothing, and hundreds of tiny specks that scatter past its edge. wind: how far it is drawn out into wisps down the wind. */
function dustTex(rich, seed, wind) {
  const T = tones(rich), N = noise(seed & 1023), M = noise((seed + 311) & 1023), R = looks(seed), wa = Math.atan2(1, LOOK.windLean), ca = Math.cos(wa), sa = Math.sin(wa);
  const heart = paint === 'heart' ? 0.4 : 0.55, across = wind ? 1.35 : 1, along = wind ? 0.72 : 0.94;
  const cover = (x, y) => { const u = x * ca + y * sa, v = -x * sa + y * ca, d = Math.hypot(u * along, v * across) / 2.15;
    const n = wind ? N(u * 0.7 + 20, v * 3.4 + 20 + 0.5 * Math.sin(u * 1.4 + seed)) : N(x * 1.5 + 20, y * 1.5 + 20); return [d + (wind ? 0.95 : 0.8) * (n - 0.5), d]; };
  const o = pixels((x, y) => {
    const [e, d] = cover(x, y), f = M(x * 9 + 60, y * 9 + 60), body = sstep(0.95, 0.1, e) * sstep(1.45, 0.9, d);
    return [mix(T[0], T[1], clamp(sstep(1.0, 0.0, e) * (heart + 0.45) + (f - 0.5) * 0.7)), body * (0.62 + 0.75 * (f - 0.35))];
  }), x = unitCtx(o), n = rich ? 420 : 300;
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, q = Math.sqrt(R()) * 2.7, px = Math.cos(a) * q, py = Math.sin(a) * q, [e] = cover(px, py), z = R(), r = 0.035 + 0.05 * z * z;
    if (R() > sstep(1.25, 0.35, e)) continue;
    const c = z > 0.55 ? T[2] : z > 0.25 ? mix(T[1], T[2], 0.4) : T[0], g = x.createRadialGradient(px, py, 0, px, py, r * 1.7);
    g.addColorStop(0, rgba(c, 0.95)); g.addColorStop(0.5, rgba(c, 0.6)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.fillRect(px - r * 2, py - r * 2, r * 4, r * 4);
  }
  return o;
}
PAINT.D = (rich, seed) => dustTex(rich, seed, 0);
PAINT.E = (rich, seed) => dustTex(rich, seed, 1);
const VARS = 4, STEPS = 10;
const pieceTex = (st, rich, v) => once(`${paint}${st}${rich}${v}`, () => PAINT[st](rich, 77 + v * 131 + (rich ? 7 : 0)));
const gone = (st, rich, v, i) => i <= 0 ? pieceTex(st, rich, v) : once(`${paint}${st}${rich}${v}g${i}`, () => {   // the i-th step of its grains blowing off
  const o = cv0(TEX), x = o.getContext('2d'); x.drawImage(pieceTex(st, rich, v), 0, 0);
  const d = x.getImageData(0, 0, TEX, TEX), N = noise(300 + v), th = i / STEPS * 1.1;
  for (let j = 0; j < TEX; j++) for (let k = 0; k < TEX; k++) d.data[(j * TEX + k) * 4 + 3] *= sstep(th - 0.1, th + 0.05, 0.1 + 0.85 * N(k / 9, j / 9) + 0.1 * (k + j) / TEX - 0.05);
  x.putImageData(d, 0, 0); return o;
});
const stainTex = () => once('stain' + paint, () => { const N = noise(5); return pixels((x, y) => { const d = Math.hypot(x, y) / BOX; return [P.stain, sstep(0.98, 0.1, d + 0.5 * (N(x * 1.3 + 9, y * 1.3 + 9) - 0.5))]; }); });
const patchStain = () => once('pstain' + paint, () => { const N = noise(8); return pixels((x, y) => { const d = Math.hypot(x, y) / BOX, n = N(x * 1.2 + 9, y * 1.2 + 9); return [mix(...P.patch, n), sstep(0.95, 0.15, d + 0.55 * (n - 0.5))]; }); });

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
function drawGround(x, level, li) {
  const gr = ground(level);
  x.drawImage(gr.s, 0, 0, F.w, F.h);
  gr.rocks.forEach((o, i) => {
    const b = o.r * ROCK_BOX, len = o.r * (LOOK.rockShadow + (LOOK.rockShadowNight - LOOK.rockShadow) * li.dark);
    x.globalAlpha = LOOK.rockShadowA * li.shadow.alpha;
    for (let j = 1; j <= 4; j++) x.drawImage(gr.art[i].shadow, o.x + len * 0.15 * j - b / 2, o.y + len * 0.2 * j - b / 2, b, b);
    x.globalAlpha = 1; x.drawImage(gr.art[i].img, o.x - b / 2, o.y - b / 2, b, b);
  });
  if (li.tint !== 0xffffff) { x.globalCompositeOperation = 'multiply'; x.fillStyle = rgba(li.tint); x.fillRect(0, 0, F.w, F.h); }
  if (li.dark > 0) {
    x.globalCompositeOperation = 'screen'; x.globalAlpha = li.dark; x.drawImage(gr.moon, 0, 0, F.w, F.h); x.globalAlpha = LOOK.rockRim * li.dark;
    gr.rocks.forEach((o, i) => { const b = o.r * ROCK_BOX; x.drawImage(gr.art[i].rim, o.x - b / 2, o.y - b / 2, b, b); });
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

/* ---------- one field of spice in one style: the play view has one, the compare view twelve ---------- */
const q0 = new URLSearchParams(location.search);
const ui = {style: STYLES[q0.get('variant')] ? q0.get('variant') : 'D', colour: COLOURS[q0.get('colour')] ? q0.get('colour') : 'rose', view: q0.get('view') === 'compare' ? 'compare' : 'play', level: [1, 5, 10].includes(+q0.get('level')) ? +q0.get('level') : 1,
  night: q0.get('night') === '1', still: false};
let t = 0;
const piece = (x, y, rich = false) => ({x, y, rich, v: Math.floor(Math.random() * VARS), born: -9, glint: t + rnd(0.5, P.glintEvery[1])});
function field(style, level, o) {
  return {style, colour: o.colour || ui.colour, level, w: o.w, h: o.h, home: o.home, patchAt: o.patchAt, counter: {x: o.w - 34, y: 17}, target: 8, got: 0, leftAt: -9, spice: (o.home || []).map(p => piece(...p)), respawn: [], patch: null, puffs: [], sparks: [], fly: [], drift: [], T: style === 'T'};
}
function place(f) {
  const rocks = ground(f.level).rocks;
  for (let i = 0; i < 60; i++) {
    const x = rnd(22, f.w - 22), y = rnd(70, f.h - 70);
    if (rocks.some(o => Math.hypot(o.x - x, o.y - y) < o.r + 14) || f.spice.some(s => Math.hypot(s.x - x, s.y - y) < 60) || (f.patch && Math.hypot(f.patch.x - x, f.patch.y - y) < 60) || Math.hypot(man.x - x, man.y - y) < 60) continue;
    return [x, y];
  }
  return [f.w / 2, f.h / 2];
}
function born(f, p) {                            // a piece that appears during play: one small puff of orange dust
  p.born = t; f.spice.push(p);
  if (f.T || ui.still) return;
  for (let i = 0; i < 9; i++) { const a = rnd(0, TAU), d = Math.sqrt(Math.random()) * 9; f.puffs.push({x: p.x, y: p.y, dx: Math.cos(a) * d + 2, dy: Math.sin(a) * d * 0.8 - 1, r: [3, rnd(7, 10)], a: 0.4, t0: t, life: P.puffLast * rnd(0.75, 1), hi: Math.random() < 0.4}); }
}
function blow(f) {                               // a rich patch bursts out: a soft fan of dust, thrown up and carried down the wind
  let c, spots;
  if (f.patchAt) { [c, ...spots] = f.patchAt; } else {
    const rocks = ground(f.level).rocks;
    for (let i = 0; i < 80; i++) { c = [rnd(60, f.w - 60), rnd(120, f.h - 130)]; if (f.spice.every(s => Math.hypot(s.x - c[0], s.y - c[1]) > 58) && rocks.every(o => Math.hypot(o.x - c[0], o.y - c[1]) > o.r + 48) && Math.hypot(man.x - c[0], man.y - c[1]) > 80) break; }
    const n = 3 + Math.floor(Math.random() * 3), a0 = rnd(0, TAU);
    spots = Array.from({length: n}, (_, i) => { const a = a0 + i / n * TAU + rnd(-0.3, 0.3), d = rnd(20, 32); return [c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d]; });
  }
  f.patch = {x: c[0], y: c[1], t0: t, left: RULES.patchLast, pieces: spots.map(p => piece(...p, true)), seed: rnd(0, TAU)};
  if (f.T || ui.still) return;
  const w = Math.atan2(1, LOOK.windLean);        // the fan opens down the wind
  for (let i = 0; i < 80; i++) {
    const a = w + (Math.random() + Math.random() - 1) * 1.15, d = Math.pow(Math.random(), 0.7) * 84, big = i < 46;
    f.puffs.push({x: c[0] + rnd(-7, 7), y: c[1] - 26 + rnd(-6, 6), dx: Math.cos(a) * d, dy: Math.sin(a) * d, r: big ? [5, rnd(14, 26)] : [1.4, 0.9], a: big ? 0.5 : 0.95, t0: t + rnd(0, 0.16), life: P.blowLast * rnd(0.65, 1), hi: !big || Math.random() < 0.4});
  }
}
function take(f, p, list) {
  list.splice(list.indexOf(p), 1);
  if (list === f.spice) f.respawn.push({t: t + (f.home ? 1.3 : RULES.respawn), at: f.home ? [p.x, p.y] : null});
  f.got = f.got + 1 >= f.target ? 0 : f.got + 1;   // the game clears the level here; the prototype starts counting again
  if (f.got === f.target - 1) f.leftAt = t;
  if (f.T || ui.still) return;
  const n = p.rich ? P.flyRich : P.fly;
  for (let i = 0; i < n + 5; i++) { const a = i / (n + 5) * TAU + rnd(-0.3, 0.3); f.sparks.push({x: p.x, y: p.y, dx: Math.cos(a) * rnd(8, 17), dy: Math.sin(a) * rnd(8, 17), r: rnd(1, 1.9), t0: t, life: P.sparkLast * rnd(0.7, 1)}); }
  for (let i = 0; i < n; i++) f.fly.push({x: p.x + rnd(-5, 5), y: p.y + rnd(-5, 5), bend: rnd(-26, 26), r: rnd(1.3, 2), t0: t + i * 0.035, life: rnd(...P.flyLast)});
}
const nearest = (f, x, y) => [...f.spice.map(p => [p, f.spice]), ...(f.patch ? f.patch.pieces.map(p => [p, f.patch.pieces]) : [])].sort((a, b) => Math.hypot(a[0].x - x, a[0].y - y) - Math.hypot(b[0].x - x, b[0].y - y))[0];
function step(f, dt) {
  for (const r of f.respawn.filter(r => r.t <= t)) { f.respawn.splice(f.respawn.indexOf(r), 1); born(f, piece(...(r.at || place(f)))); }
  const pa = f.patch;
  if (pa) {
    pa.left -= dt;
    if (!f.T && !ui.still && pa.left < LOOK.patchFade) for (const p of pa.pieces) for (let n = 0; n < 2; n++) if (Math.random() < dt * 13) {   // its grains blow off down the wind
      const g = 1 - pa.left / LOOK.patchFade; f.drift.push({x: p.x + rnd(-9, 9), y: p.y + rnd(-8, 8) * (1 - g * 0.4), v: rnd(26, 52), r: rnd(0.7, 1.5), ph: rnd(0, TAU), t0: t, life: rnd(0.7, 1.2)});
    }
    if (pa.left <= 0 || (!pa.pieces.length && t - pa.t0 > 1.5 && (pa.left = Math.min(pa.left, 1)) <= 0)) f.patch = null;
  }
  for (const k of ['puffs', 'sparks', 'fly', 'drift']) f[k] = f[k].filter(p => t - p.t0 < p.life);
}

const dot = (x, img, px, py, r, a) => { if (a > 0.004) { x.globalAlpha = Math.min(1, a); x.drawImage(img, px - r, py - r, 2 * r, 2 * r); } };
function drawPiece(x, f, p, li, op, goneBy) {
  const r = p.rich ? RULES.richR : RULES.spiceR, night = li.dark, add = m => { x.globalCompositeOperation = m ? 'lighter' : 'source-over'; };
  const dust = f.style === 'D' || f.style === 'E', breathe = ui.still ? 1 : 1 + 0.06 * Math.sin(t * 2.2 + p.x), grow = ui.still ? 1 : sstep(0, 0.35, t - p.born), a = op * grow, s = p.rich ? 1.2 : 1;
  dot(x, soft(P.halo), p.x, p.y, r * 4.2 * breathe, a * (dust ? 0.6 : 0.85) * (1 - night) * s);
  dot(x, stainTex(), p.x + 0.4, p.y + 0.8, r * 2.15, a * (dust ? 0.12 : 0.55 - 0.1 * night));
  if (night > 0) { add(1); dot(x, soft(P.warm), p.x, p.y, r * 5 * breathe, a * 0.42 * night * s); dot(x, soft(P.warm), p.x, p.y, r * 2.4, a * (dust ? 0.25 : 0.4) * night * s); add(0); }
  const img = gone(f.style, p.rich, p.v, Math.min(STEPS, Math.floor(goneBy * STEPS))), b = r * BOX * (0.75 + 0.25 * grow);
  dot(x, img, p.x, p.y, b, grow * (ui.still ? op : 1));
  const shimmer = goneBy > 0 ? 0.35 * (0.5 + 0.5 * Math.sin(t * 17 + p.x)) * (1 - goneBy) : 0;
  add(1); dot(x, img, p.x, p.y, b, (0.3 * night + shimmer) * grow * op);
  if (!ui.still && t >= p.glint) {                // now and then it glints, each at its own moment
    const q = (t - p.glint) / P.glintLast;
    if (q >= 1) p.glint = t + rnd(...P.glintEvery);
    else dot(x, star(P.spark), p.x - r * 0.35, p.y - r * 0.45, r * 1.9 * (0.6 + 0.4 * Math.sin(q * Math.PI)), Math.sin(q * Math.PI) * op);
  }
  add(0); x.globalAlpha = 1;
}
function drawToday(g, f, li) {                   // scenes/world.js, as it is on main
  const ringCol = mix(COL.ink, COL.ringNight, li.dark);
  for (const p of f.spice) { const k = 1 + 0.15 * Math.sin(t * 5 + p.x); circle(g, p.x, p.y, RULES.spiceR * 1.9 * k, {fill: COL.spiceHi, op: 0.35}); poly(g, diamond(p.x, p.y, RULES.spiceR), {fill: COL.spice}); }
  if (!f.patch) return;
  const op = clamp(f.patch.left / LOOK.patchFade), r = RULES.richR, age = t - f.patch.t0;
  for (const q of f.patch.pieces) {
    const k = 1 + 0.2 * Math.sin(t * 6 + q.x);
    circle(g, q.x, q.y, r * 2.6 * k, {fill: COL.richHi, op: 0.3 * op}); circle(g, q.x, q.y, r * 1.6, {fill: COL.richHi, op: 0.45 * op});
    poly(g, diamond(q.x, q.y, r), {fill: COL.rich, line: ringCol, lw: 1.5, op}); circle(g, q.x - r * 0.25, q.y - r * 0.4, r * 0.22, {fill: COL.player, op: 0.9 * op});
    if (!ui.still && age < 1) {
      const len = r * (1.5 + 3 * age);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + age * 1.5; line(g, q.x + Math.cos(a) * r * 1.2, q.y + Math.sin(a) * r * 1.2, q.x + Math.cos(a) * len, q.y + Math.sin(a) * len, COL.richHi, 2, 1 - age); }
      circle(g, q.x, q.y, r * (1.5 + 4 * age), {line: COL.richHi, lw: 2, op: 0.8 * (1 - age)});
    }
  }
}
function drawSpice(x, f, li) {
  use(f.colour);
  if (f.T) return drawToday(gfx(x), f, li);
  const pa = f.patch, op = pa ? clamp(pa.left / LOOK.patchFade) : 0;
  if (pa) dot(x, patchStain(), pa.x, pa.y, 58, 0.5 * op * (ui.still ? 1 : sstep(0, 0.5, t - pa.t0)) * (1 - 0.55 * li.dark));
  for (const p of f.spice) drawPiece(x, f, p, li, 1, 0);
  if (pa) for (const p of pa.pieces) drawPiece(x, f, p, li, op * (ui.still ? 1 : 0.15 + 0.85 * sstep(0.1, 0.45, t - pa.t0)), ui.still ? 0 : 1 - op);
}
function drawFlying(x, f, li) {
  use(f.colour);
  const wn = Math.hypot(LOOK.windLean, 1), wx = LOOK.windLean / wn, wy = 1 / wn, lit = c => mix(c, mix(c, rgb(30, 24, 48), 0.6), 0.6 * li.dark);
  for (const p of f.puffs) {
    const q = (t - p.t0) / p.life; if (q < 0) continue;
    const e = 1 - Math.pow(1 - q, 2.4);
    dot(x, soft(lit(p.hi ? P.dustHi : P.dust)), p.x + p.dx * e + wx * 8 * q, p.y + p.dy * e + wy * 8 * q, p.r[0] + (p.r[1] - p.r[0]) * e, p.a * Math.min(1, q * 9) * Math.pow(1 - q, 1.3));
  }
  for (const p of f.drift) {
    const q = (t - p.t0) / p.life, d = p.v * q * p.life * (0.5 + q), sw = Math.sin(t * 5 + p.ph) * 1.6;
    dot(x, soft(P.dust), p.x + wx * d + sw, p.y + wy * d, p.r * 2, 0.8 * Math.sin(Math.PI * Math.sqrt(q))); dot(x, soft(P.spark), p.x + wx * d + sw, p.y + wy * d, p.r, Math.sin(Math.PI * Math.sqrt(q)) * (0.6 + 0.4 * Math.sin(t * 20 + p.ph)));
  }
  for (const p of f.sparks) {
    const q = (t - p.t0) / p.life, e = 1 - (1 - q) * (1 - q);
    dot(x, soft(P.warm), p.x + p.dx * e, p.y + p.dy * e, p.r * 3 * (1 - q * 0.4), 0.8 * (1 - q)); dot(x, soft(P.spark), p.x + p.dx * e, p.y + p.dy * e, p.r * 1.5, 1 - q);
  }
  for (const p of f.fly) {
    const q = (t - p.t0) / p.life; if (q < 0) continue;
    const at = u => { const e = u * u * (1.6 - 0.6 * u), X = f.counter.x - p.x, Y = f.counter.y - p.y, n = Math.hypot(X, Y) || 1, b = Math.sin(e * Math.PI) * p.bend; return [p.x + X * e - Y / n * b, p.y + Y * e + X / n * b]; };
    for (let i = 3; i >= 0; i--) { const [a, b] = at(Math.max(0, q - i * 0.035)); dot(x, soft(P.warm), a, b, p.r * 2.6, 0.5 * (1 - i / 4)); if (!i) dot(x, soft(P.spark), a, b, p.r * 1.6, 1); }
  }
  x.globalAlpha = 1;
}
function drawCounter(x, f, li, size, text) {
  use(f.colour);
  const one = !f.T && f.got === f.target - 1, q = (t - f.leftAt) / P.pulseLast, k = one && !ui.still && q >= 0 && q < 1 ? 1 + 0.22 * Math.sin(q * Math.PI) : 1;
  x.save(); x.translate(f.w - 9, 9); x.scale(k, k);
  x.font = `${size}px monospace`; x.textAlign = 'right'; x.textBaseline = 'top'; x.fillStyle = rgba(one ? mix(P.leftDay, P.leftNight, li.dark) : mix(COL.ink, COL.hudNight, li.dark));
  x.fillText(text, 0, 0); x.restore();
}

/* ---------- the two views ---------- */
const cv = $('c'), ctx = cv.getContext('2d'), man = {x: 180, y: 380, want: null}, figCv = cv0(8);
let W = 0, H = 0, main = null, cells = [], light = lightLook(LOOK), feet = walker(), lights = {};
function build() {
  main = field(ui.style, ui.level, {w: F.w, h: F.h});
  main.counter = {x: F.w - 24, y: 17};
  for (let i = 0; i < RULES.spiceCount; i++) main.spice.push(piece(...place(main)));
  const cw = 120, ch = cellH();
  cells = PICK.flatMap(c => [1, 5, 10].map(lv => field(ui.style, lv, {w: cw, h: ch, colour: c, home: [[22, ch * 0.45], [24, ch * 0.82]], patchAt: [[80, ch * 0.62], [60, ch * 0.5], [100, ch * 0.5], [80, ch * 0.83]]})));
  cells.forEach(blow); cells.forEach(f => { f.patch.t0 = -9; f.puffs = []; });
  lights = {}; blowAt = t + 2.5;
}
const cellH = () => H / PICK.length / (W / 360);
let blowAt = 2.5;
function resize() {
  W = innerWidth; const top = Math.ceil($('bar').getBoundingClientRect().height); H = innerHeight - top;
  const d = Math.min(3, devicePixelRatio || 1); cv.width = W * d; cv.height = H * d; cv.style.top = top + 'px'; cv.style.height = H + 'px';
  K = d * W / 360; F = {w: 360, h: Math.round(H / (W / 360))}; man.y = Math.min(man.y, F.h - 90);
  for (const k of [...cache.keys()]) if (k.startsWith('ground')) cache.delete(k);
  build();
}
function update(dt) {
  t += dt;
  if (ui.view === 'compare') { cells.forEach(f => { step(f, dt); if (!f.patch) blow(f); }); return; }
  if (man.want) { const dx = man.want.x - man.x, dy = man.want.y - man.y, d = Math.hypot(dx, dy), s = Math.min(d, RULES.maxSpeed * dt * clamp(d / 40, 0.25, 1)); if (d > 1) { man.x += dx / d * s; man.y += dy / d * s; } }
  step(main, dt);
  for (const list of [main.spice, main.patch ? main.patch.pieces : []]) for (const p of [...list]) if (Math.hypot(p.x - man.x, p.y - man.y) < RULES.pickup) take(main, p, list);
  if (t > blowAt) { blowAt = Infinity; blow(main); }
}
function render() {
  if (ui.view === 'compare') {
    const k = cv.width / 360, ch = cellH();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#1a120b'; ctx.fillRect(0, 0, cv.width, cv.height);
    cells.forEach((f, i) => {
      const li = (lights[f.level] ||= lightLook(LOOK)).update({t, level: f.level}, ui.night, 0, ui.still);
      ctx.save(); ctx.setTransform(k, 0, 0, k, (i % 3) * 120 * k, Math.floor(i / 3) * ch * k);
      ctx.beginPath(); ctx.rect(0.7, 0.7, 118.6, ch - 1.4); ctx.clip();
      ctx.save(); ctx.translate(-130, -Math.min(200, F.h - ch - 4)); drawGround(ctx, f.level, li); ctx.restore();
      drawSpice(ctx, f, li); drawFlying(ctx, f, li);
      ctx.font = 'bold 10px monospace'; ctx.textBaseline = 'top'; ctx.fillStyle = rgba(mix(COL.ink, COL.hudNight, li.dark)); ctx.fillText(`${i % 3 ? 'L' + f.level : ({sparks: 'Violet+gold', heart: 'Gold heart'}[f.colour] || COLOURS[f.colour].name)}`, 6, 9);
      drawCounter(ctx, f, li, 12, `${f.got}/${f.target}`);
      ctx.restore();
    });
    return;
  }
  ctx.setTransform(K, 0, 0, K, 0, 0);
  const li = light.update({t, level: ui.level}, ui.night, 0, ui.still), g = gfx(ctx);
  drawGround(ctx, ui.level, li);
  const s = {t, w: F.w, h: F.h, level: ui.level, player: man, tuning: RULES, ride: null}, k = track(feet, s, LOOK, Math.random, ui.still);
  drawPrints(g, k, t, li, LOOK);
  drawSpice(ctx, main, li);
  drawPuffs(g, k, t, li, LOOK);
  if (!man.want || Math.hypot(man.want.x - man.x, man.want.y - man.y) < 1.5) k.sp *= 0.85;
  const n = Math.ceil(FIG_BOX * K), fx = figCv.getContext('2d'); figCv.width = figCv.height = n;
  paintFigure(fx, {cx: n / 2, cy: n / 2, unit: K, a: k.a, sp: k.sp, t, dark: li.dark, shadow: li.shadow, still: ui.still});
  ctx.drawImage(figCv, man.x - FIG_BOX / 2, man.y - FIG_BOX / 2, FIG_BOX, FIG_BOX);
  drawCounter(ctx, main, li, 13, `Level ${ui.level} · ${main.got}/${main.target}`);
  drawFlying(ctx, main, li);
}

/* ---------- the buttons ---------- */
const all = f => ui.view === 'compare' ? cells.forEach(f) : f(main);
const next = (a, v, d = 1) => a[(a.indexOf(v) + d + a.length) % a.length];
function sync() {
  const cmp = ui.view === 'compare';
  $('view').textContent = cmp ? 'Compare' : 'Play'; $('lv').textContent = cmp ? '1, 5, 10' : `Level ${ui.level}`; $('lv').disabled = cmp;
  $('style').textContent = STYLES[ui.style][0]; $('time').textContent = ui.night ? 'Night' : 'Day'; $('still').classList.toggle('on', ui.still);
  $('lab').textContent = COLOURS[ui.colour].name; $('sw').style.visibility = cmp ? 'hidden' : 'visible';
  $('info').textContent = cmp ? 'Columns: the sand of levels 1, 5 and 10. The dust button changes the shape.' : (ui.style === 'T' ? STYLES.T[1] : COLOURS[ui.colour].note + ' Drag to walk.');
  if (W && Math.ceil($('bar').getBoundingClientRect().height) !== parseInt(cv.style.top)) resize();
  const u = new URLSearchParams({variant: ui.style, colour: ui.colour, level: ui.level, view: ui.view, night: ui.night ? 1 : 0});
  try { history.replaceState(null, '', '?' + u); } catch { /* an embedded page may refuse it */ }
}
const on = (id, f) => $(id).addEventListener('click', () => { f(); sync(); });
const setStyle = s => { ui.style = main.style = s; main.T = s === 'T'; for (const k of ['puffs', 'sparks', 'fly', 'drift']) main[k] = []; };
on('view', () => { ui.view = ui.view === 'play' ? 'compare' : 'play'; });
on('lv', () => { ui.level = next([1, 5, 10], ui.level); build(); });
on('time', () => { ui.night = !ui.night; });
on('blow', () => { blowAt = Infinity; all(blow); });
on('fade', () => { blowAt = Infinity; all(f => { if (!f.patch || !f.patch.pieces.length) { blow(f); f.puffs = []; f.patch.t0 = t - 2; } f.patch.left = LOOK.patchFade; }); });
on('pick', () => all(f => { const n = ui.view === 'compare' ? (f.spice[0] ? [f.spice[0], f.spice] : null) : nearest(f, man.x, man.y); if (n) take(f, ...n); }));
on('left', () => all(f => { f.got = f.target - 1; f.leftAt = t; }));
on('run', () => { SEED = Math.floor(Math.random() * 1e9); build(); });
on('still', () => { ui.still = !ui.still; for (const f of [main, ...cells]) for (const k of ['puffs', 'sparks', 'fly', 'drift']) f[k] = []; });
on('style', () => { setStyle(next(SHAPES, ui.style)); cells.forEach(f => { f.style = ui.style; f.T = main.T; }); });
const cycle = d => { ui.colour = main.colour = next(PICK, ui.colour, d); sync(); };
$('prev').onclick = () => cycle(-1); $('fwd').onclick = () => cycle(1);
addEventListener('keydown', e => { if (ui.view === 'play' && e.key === 'ArrowLeft') cycle(-1); if (ui.view === 'play' && e.key === 'ArrowRight') cycle(1); });
const aim = e => { const r = cv.getBoundingClientRect(); man.want = {x: clamp((e.clientX - r.left) * 360 / W, 10, 350), y: clamp((e.clientY - r.top) * 360 / W, 10, F.h - 10)}; };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); aim(e); });
cv.addEventListener('pointermove', e => { if (man.want && (e.buttons || e.pointerType === 'touch')) aim(e); });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { man.want = null; });
addEventListener('resize', resize);

sync(); resize();
let last = performance.now(), auto = true;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (auto) { update(dt); render(); } requestAnimationFrame(loop); }
requestAnimationFrame(loop);
window.__proto = {ui, man, hold: () => { auto = false; }, step: (dt, n = 1) => { for (let i = 0; i < n; i++) update(dt); render(); }, main: () => main, cells: () => cells};
