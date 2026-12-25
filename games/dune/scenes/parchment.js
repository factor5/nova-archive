/* Spice Run: the panels' pictures (README 10.12), weathered parchment, carved sandstone tiles, a wax seal, worn gold (style A of the
   author's prototype), painted pixel by pixel from a relief lit from the top left, as the frame is (ledge.js). panels.js lays them out.
   - Each picture is a function of a place (CSS pixels): its colour, how high it is there, how solid, how shiny.
   - A picture made to lie over another (over) has no light of its own where it is flat: its slopes only darken what is under it. So the
     bites, the fold and the drift are painted once, small, and laid on a sheet of any height.
   - painter() paints row by row, so a picture can be painted in parts over several frames; it comes out the same however it is cut up.
   The same light always, by day, at night and in a storm, so the text on the panels always reads the same. No Phaser, page or canvas here. */
import {cl, sm, noise, fbm} from './ledge.js';

const len = (x, y) => Math.sqrt(x * x + y * y);   // Math.hypot is many times slower, and this runs for every pixel
const put = (o, c) => { o.r = c[0]; o.g = c[1]; o.b = c[2]; };
const mix = (o, c, f) => { if (f > 0) { o.r += (c[0] - o.r) * f; o.g += (c[1] - o.g) * f; o.b += (c[2] - o.b) * f; } };
/* How far inside a rounded box a place is (negative outside). */
const box = (x, y, w, h, rad) => {
  const X = Math.abs(x - w / 2) - w / 2 + rad, Y = Math.abs(y - h / 2) - h / 2 + rad;
  return rad - len(Math.max(X, 0), Math.max(Y, 0)) - Math.min(Math.max(X, Y), 0);
};

/* In CSS pixels: how far the sheet reaches past the panel's box; a tile past its button; the seal's box; a diamond's; the plaque with
   what is round it; the wave's height; the fold's; the drift's reach above the sheet's foot and below it. */
export const PAST = 16, TILE_PAST = 4, SEAL = 72, GEM = {w: 24, h: 26}, PLAQUE = {w: 216, h: 40, past: 6}, WAVE = 16, FOLD = 28, DRIFT = {up: 250, down: 70};

/* The sheet behind a panel of w x h: soft worn edges, a spice stain at the bottom right. */
export const sheetAt = (w, h) => (X, Y, o) => {
  const x = X - PAST, y = Y - PAST, d = box(x + 5, y + 5, w + 10, h + 10, 9);
  if (d < -3) return;
  const f = fbm(X * 0.28, Y * 0.28), e = d > 40 ? d : d - (fbm(X * 0.055, Y * 0.055) - 0.25) * 11 - (f - 0.5) * 5;
  o.a = sm(-0.2, 1.1, e);
  if (o.a <= 0) return;
  const n = fbm(X * 0.03, Y * 0.03 + 5);
  o.h = 3.2 * sm(0, 7, e) - 1.6 * sm(5, 16, e) + n * 5 + f * 0.45;
  put(o, [242, 224, 184]); mix(o, [221, 190, 140], 0.75 * sm(0.38, 0.72, fbm(X * 0.012 + 4, Y * 0.012))); mix(o, [232, 208, 164], 0.5 * f);
  if (e < 150) mix(o, [168, 116, 64], 0.72 * Math.exp(-Math.max(0, e) / 11) + 0.22 * Math.exp(-Math.max(0, e) / 34));
  const far = len(x - w + 26, y - h + 30);
  if (far > 120) return;
  const t = far + (fbm(X * 0.05, Y * 0.05) - 0.5) * 52;
  mix(o, [184, 78, 44], 0.42 * sm(66, 8, t) + 0.2 * Math.exp(-(((t - 60) / 5) ** 2)));
  if (t < 80) mix(o, [160, 48, 40], 0.5 * sm(80, 20, t) * sm(0.76, 0.88, noise(X * 1.3, Y * 1.3)));
};

/* The faint fold across the middle, over the sheet: a lit side and a shaded one. */
export const foldAt = (x, y, o) => {
  const v = y - FOLD / 2 - (noise(x * 0.02, 2) - 0.5) * 5, lit = 0.28 * Math.exp(-(((v + 3) / 3) ** 2)) * sm(0.25, 0.6, noise(x * 0.1, 8)), low = 0.2 * Math.exp(-(((v - 1.5) / 2.6) ** 2));
  o.a = lit + low; put(o, [250, 238, 208]); mix(o, [120, 76, 40], low / (o.a || 1));
};

/* The worm's bites: [middle x, y, radius, teeth, how deep a tooth goes], from the sheet's corner: the large one from the panel's top
   right, the small one from the middle of its left edge. */
export const BITES = {
  top: {cx: 8, cy: -8, R: 46, teeth: 20, deep: 11}, side: {cx: -30, cy: 0, R: 32, teeth: 18, deep: 9},
};
/* The box a bite is painted in, around its middle. */
export const biteBox = b => 2 * (b.R + 42);
/* How far outside the bite a place is, and how deep in a tooth's mark beyond its rim. */
const bitten = ({cx, cy, R, teeth, deep}, x, y) => {
  const r = len(x, y), t = Math.atan2(y, x) * teeth / (2 * Math.PI), k = Math.abs(t - Math.round(t)) * 2;
  const e = r - (R + deep * (0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, k * 1.15))) ** 1.25) + (fbm((x + cx) * 0.25 + 40, (y + cy) * 0.25 + 40) - 0.5) * 3;
  const t2 = t + 0.5, k2 = Math.abs(t2 - Math.round(t2)) / teeth * 2 * Math.PI * (R + deep + 9);
  return [e, sm(1, 0.25, len(k2 / 3.2, (r - R - deep - 9) / 4.5))];
};
/* What a bite takes away (its solid part is cut out of the sheet), and what it leaves round it, over the sheet. */
export const cutAt = b => (X, Y, o) => { const c = biteBox(b) / 2; o.a = 1 - sm(-0.2, 1.1, bitten(b, X - c, Y - c)[0]); };
export const rimAt = b => (X, Y, o) => {
  const c = biteBox(b) / 2, [e, dent] = bitten(b, X - c, Y - c);
  const pale = 0.55 * sm(7, 0, e), brown = 0.4 * sm(2, 8, e) * sm(18, 8, e), mark = 0.85 * dent;
  o.a = 1 - (1 - pale) * (1 - brown) * (1 - mark);
  o.h = 3.2 * sm(0, 7, e) - 1.6 * sm(5, 16, e) + 1.6 * sm(16, 26, e) - 4 * dent;
  put(o, [246, 230, 196]); mix(o, [136, 82, 44], brown / (pale + brown || 1)); mix(o, [84, 42, 20], dent);
};

/* The storm's drift over the foot of a panel w wide, higher on the right; its picture starts DRIFT.up above the panel's foot. */
export const driftAt = w => (X, Y, o) => {
  const x = X - PAST, y = Y - DRIFT.up, u = x / w;
  const top = -34 - 150 * sm(0.45, 1.02, u) ** 1.3 - 58 * sm(0.4, -0.02, u) + (fbm(x * 0.02, 3) - 0.5) * 26, v = y - top;
  if (v < -5) return;
  const side = Math.min(x, w - x) + PAST - 14 * fbm(u * 3, Y * 0.045 + 20) - 10 * sm(26, 0, v);   // its sides trail off unevenly, more so at its crest
  o.a = sm(-5, 6, v) * sm(0, 9, side) * sm(62, 4, y + (fbm(X * 0.03, Y * 0.05) - 0.5) * 46 + 26 * Math.abs(u - 0.5));
  if (o.a <= 0) return;
  const n = fbm(X * 0.03, Y * 0.03 + 5), f = fbm(X * 0.28, Y * 0.28), rip = Math.sin((y - top * 0.55 + fbm(X * 0.025, Y * 0.025) * 26) * 0.55);
  put(o, [214, 168, 106]); mix(o, [150, 98, 54], 0.12 + 0.4 * sm(20, 190, v) + 0.16 * (n - 0.3)); mix(o, [240, 204, 146], 0.55 * sm(16, 1, v));
  o.h = 5 * sm(0, 26, v) + n * 10 + rip * 0.22 + f * 0.4;
};

/* A button's tile of w x h, raised or pressed in: tan sandstone, or deep rust (hot) for the main button and the chosen settings. */
const STONE = {plain: [[203, 163, 112], [170, 124, 78]], hot: [[166, 76, 32], [128, 52, 22]]};
export const tileAt = (w, h, hot, down) => (X, Y, o) => {
  const x = X - TILE_PAST, y = Y - TILE_PAST, U = X + (hot ? 340 : 0), [c0, c1] = STONE[hot ? 'hot' : 'plain'];
  const e = box(x, y, w, h, 10) - (fbm(U * 0.12, Y * 0.12) - 0.35) * 2.6;
  o.a = sm(0, 1.1, e);
  if (o.a <= 0) return;
  const n = fbm(U * 0.05, Y * 0.05), f = fbm(U * 0.4, Y * 0.4), g = noise(U * 1.1, Y * 1.1);
  o.h = (down ? -5 : 5.5) * sm(0, down ? 6 : 7, e) + n * 2.6 + f * 0.8 + g * 0.35;
  put(o, c0); mix(o, c1, 0.55 * sm(0.25, 0.75, fbm(U * 0.008, (Y + U * 0.05) * 0.07)) + 0.4 * sm(0.45, 0.8, n) + 0.3 * sm(0.6, 0.95, g));
  if (down) mix(o, [40, 16, 6], 0.34 * Math.exp(-Math.max(0, e + 5 * sm(-20, 20, x + y * 2 - h)) / 5));   // the hollow's shade, under its upper left edge
  else mix(o, [255, 226, 176], 0.16 * sm(8, 1, e));
};

/* The seal of spice orange wax with an eight-point star. */
const sq = (p, q) => Math.max(Math.abs(p), Math.abs(q));
export const sealAt = (x, y, o) => {
  const X = x - SEAL / 2 + 1, Y = y - SEAL / 2 + 2, r = len(X, Y), t = Math.atan2(Y, X), n = fbm(x * 0.1, y * 0.1);
  const e = 27 + 2.4 * Math.sin(t * 3 + 1) + 1.6 * Math.sin(t * 5 + 2) + (n - 0.5) * 4 - r;
  o.a = sm(0, 1.1, e);
  if (o.a <= 0) return;
  const k = Math.min(sq(X, Y), sq((X + Y) * Math.SQRT1_2, (X - Y) * Math.SQRT1_2)) / (18 * Math.SQRT1_2);
  o.h = 6 * sm(0, 7, e) - 5 * sm(22, 19, r) + 7 * sm(1.06, 0.5, k) - 3 * sm(4, 2, r) + n * 1.2; o.s = 0.34;
  put(o, [206, 92, 34]); mix(o, [150, 54, 20], 0.8 * sm(22, 19, r) * sm(0.92, 1.08, k) + 0.3 * sm(5, 0, e));
};

/* A diamond of the run record: worn gold round a spice stone, or an empty hollow. */
export const gemAt = on => (x, y, o) => {
  const k = Math.abs(x - 12) / 9 + Math.abs(y - 12.5) / 11 + (fbm(x * 0.4, y * 0.4) - 0.5) * 0.06;
  o.a = sm(1.04, 0.94, k);
  if (o.a <= 0) return;
  if (!on) { o.h = -3.4 * sm(1, 0.62, k); put(o, [196, 158, 108]); return; }
  o.h = 5 * sm(1, 0.3, k) + fbm(x * 0.4, y * 0.4); o.s = 0.45;
  put(o, [226, 168, 78]); mix(o, [150, 92, 40], 0.4 * sm(0.45, 0.75, fbm(x * 0.5, y * 0.5))); mix(o, [208, 82, 52], sm(0.46, 0.34, k));
};

/* The best score's cartouche: a worn gold plaque with scooped corners and a small bud at each end. */
export const plaqueAt = (X, Y, o) => {
  const {w, h, past} = PLAQUE, cx = Math.abs(X - past - w / 2), cy = Math.abs(Y - past - h / 2), f = fbm(X * 0.3, Y * 0.3), n = fbm(X * 0.05, Y * 0.05);
  const plaque = Math.min(w / 2 - 9 - cx, h / 2 - cy, len(cx - w / 2 + 9, cy - h / 2) - 9), bud = 8 - len(cx - w / 2 + 9, cy * 0.9), e = Math.max(plaque, bud) + (f - 0.5) * 0.7;
  o.a = sm(0, 1.1, e);
  if (o.a <= 0) return;
  o.h = 4.5 * sm(0, 4, e) - 3 * sm(4.5, 8, plaque) + n * 4 + f * 0.7; o.s = 0.3 * (1 - sm(4, 8, plaque)) + 0.05;
  put(o, [226, 172, 86]); mix(o, [176, 118, 52], 0.5 * sm(0.45, 0.75, n) + 0.25 * f); mix(o, [244, 206, 128], 0.4 * sm(6, 10, plaque));
};

/* The one soft dune wave between the shared settings and the game's own, w long. */
export const waveAt = w => (x, y, o) => {
  const u = x / w, v = y - 8 - 2.6 * Math.sin(u * 15 + 0.6) * (1 - 0.3 * Math.sin(u * 5));
  o.a = sm(0, 0.22, u) * sm(1, 0.78, u) * (v < 0 ? sm(-1.6, 0, v) : sm(5.5, 0, v)) * 0.85; put(o, [160, 98, 48]);
};

/* Paints W x H pixels, res of them to a CSS pixel, of the picture at(x, y, o) into out (RGBA bytes). step() paints one row and is
   false once all are. */
const FLAT = 0.42 + 0.9 * 0.64;   // the light on a flat place
export function painter({at, W, H, res, over = false}) {
  const line = () => Array.from({length: W + 1}, () => ({r: 0, g: 0, b: 0, h: 0, a: 0, s: 0}));
  const out = new Uint8ClampedArray(W * H * 4);
  let j = 0, row = line(), next = line();
  const fill = (cells, y) => { for (let i = 0; i <= W; i++) { const o = cells[i]; o.r = o.g = o.b = o.h = o.a = o.s = 0; at((i + 0.5) / res, (y + 0.5) / res, o); } };
  return {
    out,
    step() {
      if (j >= H) return false;
      if (!j) fill(row, 0);
      fill(next, j + 1);
      for (let i = 0; i < W; i++) {
        const o = row[i];
        if (o.a <= 0 && !over) continue;
        const sx = -(row[i + 1].h - o.h) * res / 2, sy = -(next[i].h - o.h) * res / 2, l = 1 / Math.sqrt(sx * sx + sy * sy + 1), p = (j * W + i) * 4;
        const lit = 0.42 + 0.9 * Math.max(0, (sx * -0.5 + sy * -0.58 + 0.64) * l);
        if (over) {   // shade over what lies under it: its own colour, then the dark of its slopes
          const light = cl(lit / FLAT), a = 1 - (1 - o.a) * light, k = a > 0 ? o.a * light / a : 0;
          out[p] = o.r * k; out[p + 1] = o.g * k; out[p + 2] = o.b * k; out[p + 3] = 255 * a;
          continue;
        }
        const glint = o.s ? 255 * o.s * Math.max(0, (sx * -0.28 + sy * -0.33 + 0.9) * l) ** 12 : 0;
        out[p] = o.r * lit + glint; out[p + 1] = o.g * lit + glint * 0.88; out[p + 2] = o.b * lit + glint * 0.6; out[p + 3] = 255 * o.a;
      }
      [row, next] = [next, row];
      return ++j < H;
    },
  };
}
