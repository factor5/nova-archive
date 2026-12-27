/* Foundry's background: a machine hall running away into the haze, with tube lamps, pipes, cranes and robot arms. It is marched in 3D
   once for each shape of play area, small, as it is out of focus. Lengths here are metres: x right, y up, z into the hall. */
import {canvasOf, clamp, hash, noise, sstep, toByte} from '../kit.js';

/* ---- the hall as distances: to the nearest surface, and which one that is ---- */
const FLOOR = 1, WALL = 2, STEEL = 3, PIPE = 4, RED_PIPE = 5, YELLOW = 6;
const PAINT = {[FLOOR]: [.13, .13, .135], [WALL]: [.12, .135, .15], [STEEL]: [.17, .185, .2], [PIPE]: [.2, .22, .24], [RED_PIPE]: [.5, .13, .05], [YELLOW]: [.85, .47, .05]};
const BAY = 7;   // the hall repeats every so many metres
const rod = (x, y, z, a, b, r) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - r;
};
const box = (x, y, z, a, b, c) => {
  const u = Math.abs(x) - a, v = Math.abs(y) - b, w = Math.abs(z) - c;
  return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(Math.max(u, v, w), 0);
};
let hit = 0;   // what surface() found nearest
function surface(x, y, z) {
  const X = Math.abs(x), bay = Math.floor(z / BAY), zr = z - bay * BAY - BAY / 2;
  let d = y; hit = FLOOR;
  const see = (v, id) => { if (v < d) { d = v; hit = id; } };
  see(12 - y, WALL); see(7.6 - X, WALL);
  see(Math.max(box(X - 6.7, y - 6, zr, .42, 6, .5), -box(X - 6.7, y - 6, Math.abs(zr) - .4, .3, 7, .3)), STEEL);   // I-beam columns
  see(box(x, y - 10.4, zr, 7, .5, .22), STEEL); see(box(X - 3.6, y - 9.7, 0, .16, .4, 99), STEEL);                 // roof beams, crane rails
  see(Math.hypot(X - 6.9, y - 4.6) - .34, PIPE); see(Math.hypot(X - 6.6, y - 5.5) - .18, RED_PIPE); see(Math.hypot(X - 5.6, y - 9) - .5, PIPE);
  see(box(X - 5.6, y - .7, Math.abs(zr) - 2.2, .8, .7, .8), STEEL);                                                // crates
  if (X > 1 && X < 6 && y < 6) {   // robot arms along both sides, each bent its own way
    const w = hash(bay, x > 0 ? 1 : -1, 3) * 1.2 - .6, elbow = [3.5, 4 + w, .2 + w], hand = [2.1, 3.1 + w, -.7];
    see(rod(X, y, zr, [4.5, 0, 0], [4.5, .9, 0], .62), STEEL); see(rod(X, y, zr, [4.5, 1, 0], elbow, .34), YELLOW);
    see(rod(X, y, zr, elbow, hand, .24), YELLOW); see(rod(X, y, zr, hand, [1.9, 2.3 + w, -.8], .13), STEEL);
  }
  if (bay === 3) see(box(x + 1.2, y - 8.9, zr, 1.5, .55, .9), YELLOW);   // the crane
  return d;
}
const lamp = (x, y, z) => { const zr = z - Math.floor(z / BAY) * BAY - BAY / 2; return Math.hypot(Math.abs(x) - 2.3, y - 9.3, Math.max(0, Math.abs(zr) - 2.3)); };

/* One ray from (ox, oy, oz) along (dx, dy, dz), at most `far` metres and `steps` steps: its light in out[0..2], and if it met the floor,
   out[3] is 1 and out[4], out[5] where. */
function march(ox, oy, oz, dx, dy, dz, far, steps, out) {
  let t = .05, haze = 0, id = 0, tube = 0;
  for (let k = 0; k < steps && t < far; k++) {
    const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t, l = lamp(x, y, z), d = surface(x, y, z);
    if (l < .11 + t * .002) { tube = 3.2 * Math.exp(-t * .02); break; }
    const st = Math.max(.03, Math.min(d * .92, .25 + l * .6));
    haze += st * .016 / (.05 + l * l) * Math.exp(-t * .022);
    if (d < .012 + t * .0012) { id = hit; break; }
    t += st;
  }
  const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t;
  let r = 0, g = 0, b = 0;
  if (id) {
    const e = .02, d0 = surface(x, y, z);
    let nx = surface(x + e, y, z) - d0, ny = surface(x, y + e, z) - d0, nz = surface(x, y, z + e) - d0, light = .035;
    const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    for (const s of [-1, 1]) { const vx = s * 2.3 - x, vy = 9.3 - y, L = Math.hypot(vx, vy); light += Math.max(0, (nx * vx + ny * vy) / L * .85 + .12) * 5.2 / (3 + L * L * .8); }
    const open = clamp(surface(x + nx * .5, y + ny * .5, z + nz * .5) * 1.7, .15, 1), grime = .55 + .96 * noise(x * .9 + z * .5, y * .9 + z * .3, 21) * noise(z * 2.1, (x + y) * 2.1, 22);
    const stripe = id === FLOOR && Math.abs(Math.abs(x) - 1.55) < .1;   // painted along the floor
    [r, g, b] = (stripe ? [.8, .46, .05] : PAINT[id]).map(c => c * light * open * grime);
  }
  haze += tube;
  const f = Math.exp(-t * .03), q = .1 * (1 - f);
  out[0] = r * 1.5 * f + q * .3 + haze * .8; out[1] = g * 1.5 * f + q * .42 + haze * .96; out[2] = b * 1.5 * f + q * .56 + haze * 1.12;
  out[3] = id === FLOOR ? 1 : 0; out[4] = x; out[5] = z;
}

/* The hall for a play area W x H, as a canvas; it vanishes 27% down the screen, above the grid. */
const ACROSS = 240;
export function* hall(W, H) {
  const w = ACROSS, h = Math.round(w * H / W), c = canvasOf(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), o = [], m = [], wide = H > W ? .68 : .6 * W / H;
  for (let j = 0, i = 0; j < h; j++) {
    for (let k = 0; k < w; k++, i += 4) {
      let dx = ((k + .5) / w - .5) * 2 * wide, dy = -((j + .5) / h - .27) * 2 * wide * H / W, dz = 1;
      const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      march(0, 4.3, 1, dx, dy, dz, 90, 110, o);
      if (o[3]) {   // the wet floor mirrors the hall
        const wave = (noise(o[4] * 2.5, o[5] * 1.2, 31) - .5) * .05, wet = .22 + .5 * sstep(.4, .7, noise(o[4] * .5 + 7, o[5] * .25, 32));
        march(o[4], .03, o[5], dx + wave, -dy, dz, 50, 46, m);
        for (let r = 0; r < 3; r++) o[r] += m[r] * wet * (.35 + .65 * (1 + dy) ** 3);
      }
      for (let r = 0; r < 3; r++) im.data[i + r] = toByte(o[r] * .62) + (hash(k, j, r) - .5) * 2;
      im.data[i + 3] = 255;
    }
    if (j % 2) yield;
  }
  x.putImageData(im, 0, 0);
  // out of focus: the mean of a small ring of shifted copies
  const soft = canvasOf(w * 2, h * 2), g = soft.getContext('2d');
  g.imageSmoothingQuality = 'high';
  for (let k = 0; k < 13; k++) { const a = k * 2.4, d = 1.75 * Math.sqrt(k / 12); g.globalAlpha = 1 / (k + 1); g.drawImage(c, Math.cos(a) * d - 2, Math.sin(a) * d - 2, w * 2 + 4, h * 2 + 4); }
  return soft;
}

/* The hall in the colour of how deep the run is, 0 to 1: cold blue at first, then violet. */
export function tinted(hall, deep) {
  const c = canvasOf(hall.width, hall.height), x = c.getContext('2d'), hue = deep < .5 ? 206 + 60 * deep : 236 + 64 * (deep - .5);
  x.drawImage(hall, 0, 0);
  x.globalCompositeOperation = 'color'; x.globalAlpha = .34; x.fillStyle = `hsl(${hue},45%,50%)`; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'soft-light'; x.globalAlpha = .42; x.fillStyle = `hsl(${hue},75%,30%)`; x.fillRect(0, 0, c.width, c.height);
  return c;
}
