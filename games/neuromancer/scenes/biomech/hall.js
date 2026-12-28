/* Biomech's background: a hall of ribs and tubes that runs away into fog, with a spine overhead and lit openings in its sides. Worked
   out in three dimensions, once for each shape of play area (hall), small and out of focus, then coloured for how deep the run is
   (tinted). What drifts in it is drawn by index.js. In the hall x is right, y up, z away from the eye. */
import {TAU, canvasOf, clamp, frac, hash, lerp, noise, smin, sstep, tint, toByte} from '../kit.js';

const WIDE = 230;             // points across the picture as it is worked out
const BAY = 3.4;              // from one great rib to the next
const EYE = .27;              // how far down the picture the end of the hall is
const STEPS = 120, FAR = 60;  // how many steps a look into the hall takes at most, and how far it goes
const ROWS = 3;               // rows worked out before a generator yields

/* How far a point in the hall is from its nearest wall, rib or tube. */
function wallFrom(x, y, z) {
  const r = Math.hypot(x * .96, y), a = Math.atan2(y, x), sector = TAU / 18, off = frac(a / sector) * sector - sector / 2, rib = Math.hypot(fromRib(z), (r - 4.75) * .8) - .55 - .1 * Math.cos(a * 22);
  let d = 5.5 - r;
  d = smin(d, Math.hypot(off * r, r - 5.25) - .4 - .07 * Math.cos(z * 7 + Math.floor(a / sector) * 2), .25);   // the tubes along it
  d = smin(d, rib, .22);
  return smin(d, Math.hypot(x, y - 4.3) - .5 - .2 * Math.cos(z * 5.54), .5);   // the spine overhead
}
const fromRib = z => frac(z / BAY) * BAY - BAY / 2;
/* And from the middle of the nearest opening: there is one on each side of every second bay. */
const openingFrom = (x, y, z) => Math.hypot(Math.abs(x) - 5.1, y - .9, frac((z - BAY / 2) / (2 * BAY)) * 2 * BAY - BAY);

/* A picture of the whole play area. */
export function* hall(W, H) {
  const w = WIDE, h = Math.round(w * H / W), tall = H / W, view = tall > 1 ? .62 : .6 * W / H, small = canvasOf(w, h), g = small.getContext('2d'), im = g.createImageData(w, h);
  for (let j = 0, i = 0; j < h; j++) {
    for (let k = 0; k < w; k++, i += 4) {
      const c = look(((k + .5) / w - .5) * 2 * view, -((j + .5) / h - EYE) * 2 * view * tall);
      for (let q = 0; q < 3; q++) im.data[i + q] = toByte(c[q] * .62) + (hash(k, j, q) - .5) * 2;   // a grain, so faint light shows no steps
      im.data[i + 3] = 255;
    }
    if (j % ROWS === ROWS - 1) yield;
  }
  g.putImageData(im, 0, 0);
  // out of focus: copies laid over each other, a little apart
  const out = canvasOf(w * 2, h * 2), x = out.getContext('2d');
  x.imageSmoothingQuality = 'high';
  for (let k = 0; k < 11; k++) { const a = k * 2.4, d = 2.4 * Math.sqrt(k / 10); x.globalAlpha = 1 / (k + 1); x.drawImage(small, Math.cos(a) * d - 2, Math.sin(a) * d - 2, w * 2 + 4, h * 2 + 4); }
  return out;
}

/* What the eye sees along (vx, vy, 1): linear light, red, green and blue. */
function look(vx, vy) {
  const l = Math.hypot(vx, vy, 1), dx = vx / l, dy = vy / l, dz = 1 / l;
  let t = .2, haze = 0, hit = false;
  for (let q = 0; q < STEPS && t < FAR; q++) {
    const x = dx * t, y = dy * t, z = 1 + dz * t, d = wallFrom(x, y, z), m = openingFrom(x, y, z), step = Math.max(.03, Math.min(d * .7, .3 + m * .5));
    haze += step * .05 / (.35 + m * m) * Math.exp(-t * .035);   // the openings light the fog before them
    if (d < .012 + t * .002) { hit = true; break; }
    t += step;
  }
  const {light, own} = hit ? wallLight(dx * t, dy * t, 1 + dz * t, t) : {light: 0, own: 0};
  const clear = Math.exp(-t * .04), end = Math.exp(-(dx * dx + dy * dy) * 9), low = 1 - Math.exp(-Math.max(0, -dy) * t * .04);
  const fog = (1 - clear) ** 1.6 * (.05 + .42 * end) + low * .02 + haze * .75;
  return [(light * .42 + own * .3) * clear + fog * .56, (light * .33 + own * .52) * clear + fog * .72, (light * .33 + own * .85) * clear + fog * 1.05];
}
/* A point of the wall, t from the eye: light, what falls on it, and own, what comes out of an opening. */
function wallLight(x, y, z, t) {
  const e = .12, d = wallFrom(x, y, z);
  let nx = wallFrom(x + e, y, z) - d, ny = wallFrom(x, y + e, z) - d, nz = wallFrom(x, y, z + e) - d;
  const l = Math.hypot(nx, ny, nz) || 1;
  nx /= l; ny /= l; nz /= l;
  let light = .02 + .3 * Math.max(0, .35 + nz * .45 + ny * .25) * clamp(t / 14);
  const bay = Math.round((z - 1.5 * BAY) / (2 * BAY)) * 2 * BAY + 1.5 * BAY;   // the nearest openings
  for (const side of [-1, 1]) { const vx = side * 4.4 - x, vy = .9 - y, vz = bay - z, L2 = vx * vx + vy * vy + vz * vz; light += Math.max(0, (nx * vx + ny * vy + nz * vz) / Math.sqrt(L2) * .6 + .4) * 4.6 / (3 + L2); }
  // the great ribs stand out in the light; light on their edges alone would look drawn
  const open = clamp(wallFrom(x + nx * .8, y + ny * .8, z + nz * .8) * 1.35, .06, 1) ** 1.6, rib = sstep(.95, .1, Math.abs(fromRib(z)));
  light *= (.2 + 1.5 * rib * (.72 + .28 * Math.cos(Math.atan2(y, x) * 22))) * open * (.55 + .75 * noise(x * 1.3 + z, y * 1.3 + z * .5, 21));
  return {light, own: 1.1 * sstep(1.15, .5, openingFrom(x, y, z))};
}

/* The hall in the colour of how deep the run is, 0 to 1: cold blue fog at first, then violet. */
export const tinted = (picture, deep) => tint(picture, `hsl(${deep < .5 ? lerp(212, 238, deep * 2) : lerp(238, 272, deep * 2 - 1)},38%,50%)`, .55);
/* The same as the colour of light in the fog, for what drifts. */
export const fogOf = deep => { const u = clamp(deep * 2 - 1); return [lerp(90, 140, u), lerp(130, 96, u), 200].map(Math.round); };
