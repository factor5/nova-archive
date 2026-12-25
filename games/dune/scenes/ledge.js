/* Spice Run: the frame's pictures (README 10.11), a wind-worn rock ledge (style C of the author's prototype), painted pixel by pixel
   from a relief lit from the top left, as the rocks are. frame.js lays them out and shows them.
   - Each picture (a strip of the ledge, a corner star, the top bar, the bank of sand under it) is a function of a place: how high it
     is there, its colour, its shine, how solid it is, how much of the storm's dust can lie on it and how flat it is.
   - One pass paints four layers of the same relief: by day, at night, and the storm's dust over each. frame.js blends them as the
     shared light source (light.js) changes, so nothing is painted again within a level.
   - painter() paints row by row, so a picture can be painted in parts over several frames; it comes out the same however it is cut up.
   Colours are day and night together: six numbers, r g b by day, then r g b at night. No Phaser, page or canvas here. */
import {FRAME, DUSK} from './look.js';
import {C} from '../tuning.js';
import {inLight, sandPalette} from './light.js';

const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const sm = (a, b, x) => { const f = cl((x - a) / (b - a)); return f * f * (3 - 2 * f); };
const rgb = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const six = ([day, night]) => [...rgb(day), ...rgb(night)];
const mixIn = (c, to, f) => { if (f > 0) for (let i = 0; i < 6; i++) c[i] += (to[i] - c[i]) * f; };
const set = (c, from) => { for (let i = 0; i < 6; i++) c[i] = from[i]; };

const hash = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 9, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 7) * 0.15;

/* In CSS pixels: the border's width outside the field, how far in from the frame's outer edge anything is painted along the top, the
   bottom, the left and the right (the ledge's uneven edge and its soft shade on the field), a star's box, and the bank of sand under
   the bar (its height and the length of the tile that repeats along it). */
export const BORDER = 16, SIDE = {top: 32, bottom: 24, left: 28, right: 24}, STAR = 34, BANK = {h: 14, tile: 130};

/* How worn the frame is at a level (0 new to 1), between the stops of wear ([level, how worn], tuning.js); past the last it stays. */
export function wearAt(level, wear) {
  for (let i = 1; i < wear.length; i++) {
    const [l0, w0] = wear[i - 1], [l1, w1] = wear[i];
    if (level <= l1) return w0 + (w1 - w0) * cl((level - l0) / (l1 - l0));
  }
  return wear[wear.length - 1][1];
}

/* The stuff the frame is made of at a level: the look's colours, the level's own sand by day, and the field's sand as it lies under the
   ledge's edge by day and at night (ground). */
export function stuff(level) {
  const {base} = sandPalette(level), m = {};
  for (const k in FRAME) m[k] = six(FRAME[k]);
  m.sand = six([base, FRAME.sand[1]]);
  m.ground = six([base, inLight(base, DUSK[DUSK.length - 1])]).map(v => v * (1 - C.sandEdge));   // as dark as the field is at its edges (sand.js)
  return m;
}

/* The ledge round a w x h frame (its border included), worn by wear: five worn gold diamonds at the middle of each side, the middle one
   larger with a spice stone; sand along the bottom and in the corners, more with wear. */
export function ledgeAt(m, wear, w, h) {
  const B = BORDER, reach = Math.min(250, h * 0.4);
  const sandOn = (x, y) => {
    const dx = Math.min(x, w - x), low = Math.hypot(dx * 0.8, h - y), top = Math.hypot(dx, y);
    if (low > 100 && h - y > 40 && top > 60) return 0;
    const n = fbm(x * 0.09, y * 0.09) - 0.5;
    const worn = wear * Math.max(sm(30 + 48 * wear, 8, low + n * 40), 0.7 * sm(14 + 22 * wear, 6, top + n * 26), 0.55 * sm(9, 1, h - y + n * 20));
    return cl(Math.max(worn, 0.9 * sm(18, 4, h - y + n * 30 - 3), sm(62, 20, low + n * 50)));
  };
  // the ledge's soft shade on the field, deeper under its upper and left edges, so it stands above the sand
  const cast = (d, a, reach) => d > B - 3 + reach ? 0 : a * (1 - Math.max(0, d - B + 3) / reach) ** 2;
  return (x, y, o) => {
    const ex = Math.min(x, w - x), ey = Math.min(y, h - y), d = Math.min(ex, ey);
    const shade = 1 - (1 - cast(y, 0.6, 18)) * (1 - cast(x, 0.5, 14)) * (1 - cast(h - y, 0.35, 7)) * (1 - cast(w - x, 0.35, 7));
    o.a = shade; o.h = 0; o.dust = 0; o.shine = 0; o.flat = 1;
    set(o.c, m.shade);
    if (d > B + 7) return;
    const flat = ey < ex, s = flat ? x : y, side = flat ? (y < h / 2 ? 0 : 1) : (x < w / 2 ? 2 : 3);
    const n = fbm(x * 0.11, y * 0.11), f = fbm(x * 0.6, y * 0.6), c = o.c;
    const edge = B - 1 + (fbm(x * 0.06 + side * 9, y * 0.06) - 0.5) * 13 + (f - 0.5), rock = sm(edge + 0.9, edge - 0.9, d);
    // where the ledge is worn back from the field, the field's own sand goes on under it, so no straight line shows there
    const under = d < B;
    if (!under && rock <= 0) return;
    let hgt = 5 * sm(edge, edge - 6, d) + n * 4.5 + f * 0.5;
    set(c, m.rock); mixIn(c, m.dark, 0.5 * sm(0.35, 0.75, n));
    const u = s - (flat ? w : h) / 2, k0 = Math.abs(u) < 50 ? Math.round(u / 21) : 9;
    if (k0 < 9) {
      const k = Math.abs(u - k0 * 21) / (k0 ? 6.5 : 9) + Math.abs(d - 7.6) / (k0 ? 4.7 : 6), g = sm(1.05, 0.88, k), dull = 0.5 * sm(0.45, 0.7, f);
      if (g > 0) {
        hgt = hgt * (1 - g) + g * (5 + 2.4 * sm(1, 0.2, k));
        for (let i = 0; i < 6; i++) c[i] += (m.gold[i] + (m.rock[i] - m.gold[i]) * dull - c[i]) * g;
        o.shine = 0.55 * g;
        if (!k0) mixIn(c, m.spice, sm(0.42, 0.3, k));
      }
    }
    const lying = sandOn(x, y), lies = sm(0.12, 0.6, lying);
    if (lies > 0) {
      hgt = hgt * (1 - lies) + lies * (3 + 4 * lying + 1.2 * fbm(x * 0.07, y * 0.07));
      for (let i = 0; i < 6; i++) c[i] += (m.sand[i] + (m.dark[i] - m.sand[i]) * 0.12 * f - c[i]) * lies;
      o.shine *= 1 - lies;
    }
    if (rock < 1) {   // the uneven edge: the shaded sand, or the shade alone, shows past it
      for (let i = 0; i < 6; i++) {
        const back = under ? m.ground[i] * (1 - shade) + m.shade[i] * shade : m.shade[i] * shade;
        c[i] = (c[i] * rock + back * (1 - rock)) / (under ? 1 : rock + shade * (1 - rock));
      }
      hgt *= rock; o.shine *= rock;
    }
    o.a = under ? 1 : rock + shade * (1 - rock);
    o.h = hgt; o.flat = 1 - rock;
    // the storm's dust, thickest at the top, the storm's side
    if (y < reach * 1.5) o.dust = cl(sm(reach, reach * 0.08, y + (fbm(x * 0.05, y * 0.03) - 0.5) * reach * 0.76));
  };
}

/* A corner's small eight-point star of worn gold round a spice stone; corner 0 to 3: top left, top right, bottom left, bottom right. */
export function starAt(m, wear, corner) {
  const r0 = 11, c0 = STAR / 2, sq = (p, q) => Math.max(Math.abs(p), Math.abs(q));
  return (x, y, o) => {
    const X = x - c0, Y = y - c0, r = Math.hypot(X, Y), k = Math.min(sq(X, Y), sq((X + Y) * Math.SQRT1_2, (X - Y) * Math.SQRT1_2)) / (r0 * Math.SQRT1_2);
    o.a = sm(1.05, 0.96, k); o.h = 0;
    if (o.a <= 0) return;
    const f = fbm(x * 0.5 + corner * 7, y * 0.5), stone = r0 * 0.36, g = sm(stone, r0 * 0.3, r);
    o.h = 4.5 * sm(1.05, 0.5, k) + f + g * 2.4 * Math.sqrt(Math.max(0, 1 - (r / stone) ** 2)) - 1.2 * sm(1.6, 0.3, Math.abs(r - r0 * 0.4));
    set(o.c, m.gold); mixIn(o.c, m.rock, 0.2 + 0.6 * sm(0.45, 0.75, f) * (0.4 + 0.6 * wear)); mixIn(o.c, m.spice, g);
    o.shine = 0.6; o.dust = corner < 2 ? 0.8 : 0;
  };
}

/* The top bar: the same rock, darker, so its words stay easy to read. */
export const barAt = m => (x, y, o) => {
  const n = fbm(x * 0.05, y * 0.11);
  o.h = n * 6 + fbm(x * 0.5, y * 0.5) * 0.3; o.a = 1; o.shine = 0; o.dust = 0.75;
  set(o.c, m.rock); mixIn(o.c, m.dark, 0.45 + 0.45 * sm(0.35, 0.7, n));
};

/* The low bank of sand under the bar: one tile, whose ends meet. */
export const bankAt = m => (x, y, o) => {
  const a = x / BANK.tile * Math.PI * 2, top = 4.6 + 2 * Math.sin(a * 2) + Math.sin(a * 3 + 1);
  o.a = sm(top - 1, top + 1.4, y) * sm(13.8, 11, y); o.h = 0;
  if (o.a <= 0) return;
  const u = cl((y - top) / (12.5 - top));
  o.h = 3.4 * Math.sin(u * Math.PI * 0.75) + 1.4 * Math.sin(a * 2 - 1); o.shine = 0; o.dust = 0.55;
  set(o.c, m.sand); mixIn(o.c, m.dark, 0.12 + 0.35 * u);
};

/* Paints W x H pixels, res of them to a CSS pixel, of the picture at(x, y, o) whose top left corner is at (x0, y0): into day, night,
   dustDay and dustNight (RGBA bytes). m: the stuff it is made of (the dust's colours). step() paints one row and is false once all are. */
export function painter({at, m, W, H, res, x0 = 0, y0 = 0}) {
  const cell = () => ({h: 0, a: 0, shine: 0, dust: 0, flat: 0, c: new Float32Array(6)});
  const line = () => Array.from({length: W + 1}, cell);
  const out = {}; for (const k of ['day', 'night', 'dustDay', 'dustNight']) out[k] = new Uint8ClampedArray(W * H * 4);
  const layers = [[out.day, out.dustDay, 0, 32, [1, 0.88, 0.6]], [out.night, out.dustNight, 3, 34, [0.8, 0.9, 1.1]]];
  let j = 0, row = line(), next = line();
  const fill = (cells, y) => { for (let i = 0; i <= W; i++) at(x0 + (i + 0.5) / res, y0 + (y + 0.5) / res, cells[i]); };
  return {
    out,
    step() {
      if (j >= H) return false;
      if (!j) fill(row, 0);
      fill(next, j + 1);
      for (let i = 0; i < W; i++) {
        const o = row[i];
        if (o.a <= 0) continue;
        // the relief's slope, and the light on it from the top left
        const sx = -(row[i + 1].h - o.h) * res / 2, sy = -(next[i].h - o.h) * res / 2, l = 1 / Math.hypot(sx, sy, 1);
        // (flat: how much of it is the shade or the sand under the ledge, which its relief does not light)
        const relief = 0.42 + 0.9 * Math.max(0, (sx * -0.5 + sy * -0.58 + 0.64) * l), lit = relief + (1 - relief) * o.flat, glint = o.shine ? o.shine * Math.max(0, (sx * -0.28 + sy * -0.33 + 0.9) * l) ** 9 : 0;
        const p = (j * W + i) * 4, thin = 1 - 0.62 * o.dust, dark = 0.34 * o.dust, cover = 1 - thin * (1 - dark);
        for (const [pic, dust, n, shine, hue] of layers) {
          for (let q = 0; q < 3; q++) {
            pic[p + q] = o.c[n + q] * lit + glint * shine * hue[q];
            if (cover > 0) dust[p + q] = lit * (m.dust[n + q] * (1 - thin) * (1 - dark) + m.dustDeep[n + q] * dark) / cover;
          }
          pic[p + 3] = 255 * o.a;
          dust[p + 3] = 255 * o.a * cover;
        }
      }
      [row, next] = [next, row];
      return ++j < H;
    },
  };
}
