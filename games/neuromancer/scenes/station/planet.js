/* Station's background, the planet and the sky (README 11.8): stars over a planet at sunrise. The ground turns slowly under what stands
   still: the night on its near side and the thin air along its rim. The pictures are made once for each shape of play area, then coloured
   for how deep the run is, blue at grid 1 to violet at grid 13 (README 11.3). Lengths are CSS pixels. */
import {canvasOf, clamp, cloud, hash, lerp, noise, soft, sstep, tint, toByte} from '../kit.js';
import {WARM} from './parts.js';

const OVER = 20;       // how much higher the ground's picture is than its rim
const SWING = .055;    // how far the ground turns to each side, in radians
const MOST = 2040;     // points across and down in a picture, at most: each pair or single one is a sheet of its own (index.js), so a texture any phone takes

/* Where everything stands in a play area of W x H: the planet's middle and radius, the sun on its rim, the station. */
let known = null;
export function skyOf(W, H) {
  if (known && known.W === W && known.H === H) return known;
  const wide = W > H * 1.2, R = 1.25 * Math.max(H, W * .8), top = H * (wide ? .42 : .245), cx = W * .46, cy = top + R, sunAt = Math.asin(clamp((W * .85 - cx) / R));
  const margin = SWING * R + 6, deeper = SWING * W + 6;   // what turns into view at the sides and at the bottom
  known = {
    W, H, R, top, cx, cy, sunAt, sun: {x: cx + Math.sin(sunAt) * R, y: cy - Math.cos(sunAt) * R},
    margin, ground: {w: W + 2 * margin, h: H - top + OVER + deeper, x: W / 2, y: (top + H + deeper - OVER) / 2},   // the ground's picture and its middle
    base: wide ? {x: W * .16, y: H * .4, u: Math.min(W * .125, H * .3)} : {x: W * .45, y: H * .178, u: Math.min(W * .33, H * .14)},   // the station, u pixels to its unit
  };
  return known;
}

/* A canvas filled point by point: f(x, y) -> [r, g, b, a], bytes and 0..1, or nothing; a little grain, so faint light shows no steps. */
function* filled(w, h, k, f) {
  const c = canvasOf(w * k, h * k), g = c.getContext('2d'), im = g.createImageData(c.width, c.height), d = im.data, every = Math.max(1, Math.round(6000 / c.width));
  for (let j = 0, i = 0; j < c.height; j++) {
    if (j % every === 0) yield;
    for (let n = 0; n < c.width; n++, i += 4) { const p = f((n + .5) / k, (j + .5) / k); if (p) { d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255 * p[3] + hash(n, j, 3) - .5; } }
  }
  g.putImageData(im, 0, 0);
  return c;
}
/* A soft oval of light on a canvas. */
function spot(g, x, y, rx, ry, [r, gr, b], a) {
  if (a <= .003) return;
  const f = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (let k = 0; k <= 6; k++) f.addColorStop(k / 6, `rgba(${r},${gr},${b},${Math.min(1, a) * (1 - (k / 6) ** 2) ** 2.4})`);
  g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = f; g.fillRect(-1, -1, 2, 2); g.restore();
}

/* The ground, day and clouds, brighter towards its rim. */
const groundOf = ({cx, cy, R, top, margin}) => (px, py) => {
  const X = px - margin - cx, Y = cy - (top - OVER + py), r = Math.hypot(X, Y) / R;
  if (r > 1.002) return null;
  const f = Math.atan2(X, Y) * 7, th = Math.acos(Math.min(1, r)) * 5.4, wx = cloud(f * 1.4, th * 1.4, 71, 3) - .5, wy = cloud(f * 1.4 + 9, th * 1.4 + 4, 74, 3) - .5;
  const land = sstep(.5, .54, cloud(f * 1.15 + 3 + wx * .7, th * 1.15 + 1.3 + wy * .7, 77)), dry = noise(f * 5, th * 5, 96), rim = clamp((r - .8) / .2), day = .32 + .68 * rim;
  const white = clamp(sstep(.46, .78, cloud(f * 2.1 + wx * 3.2 + 5, th * 3 + wy * 3.2, 83, 6)) + sstep(.4, .8, cloud(f * 5 + wx * 4, th * 7, 91, 4)) * .25) * .85;
  const lit = (sea, soil, cloudy, haze) => toByte((lerp(lerp(sea, soil, land), cloudy, white) * day + haze * rim * rim) * .72);
  return [lit(.012, .09 + .07 * dry, .56, .02), lit(.06, .095 + .035 * dry, .64, .07), lit(.2, .06, .76, .19), clamp((1.0005 - r) * R)];
};
/* The air along the rim, warm and bright near the sun. */
const airOf = ({W, cx, cy, R, sunAt}) => (x, y) => {
  const X = x - cx, Y = cy - y, q = Math.hypot(X, Y) - R;
  if (q > 90 || q < -140) return null;
  const near = soft((Math.atan2(X, Y) - sunAt) * R, W * .42), glow = q > 0 ? Math.exp(-q / 9) * .75 + Math.exp(-q / 28) * .22 : Math.exp(q / 34) * .55 * clamp((140 + q) / 60);
  const a = (.42 + .58 * near) * glow + soft(q - 1, 1.5) * (.25 + .7 * near), warm = near * near * Math.exp(-Math.abs(q) / 7);
  return [lerp(70, 255, warm), lerp(150, 224, warm), lerp(255, 196, warm), clamp(a) * clamp((90 - q) / 30)];
};
/* The night over the near side, and the dark the air's own light lies on: so the air is only light, and one depth's can fade into the next. */
const nightOf = (sky, air) => (x, y) => {
  const {W, H, cx, cy, R, sun} = sky, q = R - Math.hypot(x - cx, cy - y), over = air(x, y), a = over ? over[3] : 0;
  const n = q < -2 ? 0 : clamp(q + 1) * clamp(.66 * sstep(0, H * .45, q) + .34 * sstep(W * .25, -W * .6, x - sun.x)), all = 1 - (1 - n) * (1 - a), k = all ? n * (1 - a) / all : 0;
  return [0, 2 * k, 10 * k, all];
};

/* Everything that depends only on the play area's shape: {sky, land, towns, air, night}, canvases. */
export function* skyPictures(W, H) {
  const at = skyOf(W, H), {top, cx, cy, R, ground, margin} = at, most = Math.min(1, MOST / 2 / Math.max(W, H)), fine = 2 * most, air = airOf(at);
  const land = yield* filled(ground.w, ground.h, Math.min(1, MOST / Math.max(ground.w, ground.h)), groundOf(at));
  const pictures = {land, air: yield* filled(W, H, 1.5 * most, air), night: yield* filled(W, H, 1.5 * most, nightOf(at, air)), towns: canvasOf(land.width, land.height), sky: canvasOf(W * fine, H * fine)};

  const s = pictures.sky.getContext('2d'), dusk = s.createLinearGradient(0, 0, 0, top + 40);
  s.scale(fine, fine); dusk.addColorStop(0, '#040a1c'); dusk.addColorStop(1, '#0b1c3e'); s.fillStyle = dusk; s.fillRect(0, 0, W, H); s.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 26; k++) {   // a band of faint clouds of stars
    const x = hash(k, 1, 101) * W * 1.2 - W * .1, y = (top + 30) * hash(k, 2, 101) - x * .12 + 20;
    spot(s, x, y, 40 + 70 * hash(k, 3, 101), 26 + 40 * hash(k, 4, 101), [40, 70, 150], .1);
  }
  for (let k = 0; k < 230 * W / 390; k++) {
    const x = hash(k, 1, 103) * W, y = hash(k, 2, 103) * (top + 40), b = hash(k, 3, 103) ** 3, r = 1 + 1.5 * b;
    spot(s, x, y, r, r, [200, 220, 255], .25 + .7 * b); if (b > .7) spot(s, x, y, 6, 6, [130, 180, 255], .3);
  }
  yield;
  const t = pictures.towns.getContext('2d');
  t.scale(land.width / ground.w, land.width / ground.w); t.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 420; k++) {   // lights of towns, eight to a town, on the night side
    const f = -.42 + .84 * hash(k >> 3, 1, 105) + (hash(k, 2, 105) - .5) * .05, r = R - 40 - H * .8 * hash(k >> 3, 3, 105) - (hash(k, 4, 105) - .5) * 26, x = cx + Math.sin(f) * r, y = cy - Math.cos(f) * r, size = 1.7 * (.7 + 1.1 * hash(k, 5, 105) ** 3);
    spot(t, x + margin, y - top + OVER, size, size, WARM, .55 * sstep(W * .9, W * .2, x) * sstep(20, 90, R - r));
  }
  return pictures;
}

/* depth: 0 at grid 1 to 1 at grid 13. The sky, the ground with its towns, and the air in that depth's colour. */
const hueOf = depth => `hsl(${lerp(214, 268, depth)} 70% 55%)`;
export const deepened = {
  sky: ({sky}, depth) => tint(sky, hueOf(depth), .3 + .6 * depth),
  ground({land, towns}, depth) {
    const c = tint(land, hueOf(depth), .12 + .72 * depth), g = c.getContext('2d');
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 2; k++) g.drawImage(towns, 0, 0);
    return c;
  },
  air: ({air}, depth) => tint(air, hueOf(depth), .85 * depth),
};
/* How far the ground has turned after t seconds, in radians: there and back, within the ground there is. */
export const turnedBy = t => SWING * Math.sin(t / 45);
export const steady = turnedBy(8);   // with reduced motion
