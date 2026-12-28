/* Black glass's background: a floor of light that runs to a dark horizon, a ring standing on it, a few black slabs, and all of it again
   in the floor's gloss. Made once for each shape of play area (plain), then coloured for how deep the run is (tinted). What moves on it
   is drawn by index.js, which gets the lie of the floor from floorOf. Painted with the browser's 2D canvas; lengths are CSS pixels, z is
   the distance from the eye. */
import {canvasOf, clamp, hash, lerp, noise, paint, sstep} from '../kit.js';

const SHARP = 1.5, MOST = 1200;   // points a pixel, and points along a picture's longer side at most
export const LANE = .4;           // between two of the floor's lines
const FAR = 6.5;                  // how soon the lines fade with the distance

/* Where the floor lies: horizon, F (a point z away is F / z below the horizon), and the ring's middle and radius R. */
export function floorOf(W, H) {
  const side = W > H, horizon = H * .275, R = side ? H * .66 : Math.min(W * .25, H * .115);
  return {side, horizon, F: H * .55, R, cx: W / 2, cy: horizon - R * .62};
}
export const fades = z => Math.exp(-z / FAR);

/* {floor, slabs}: two pictures of the whole play area, the second to lay over what moves on the floor. */
export function* plain(W, H) {
  const at = floorOf(W, H), k = Math.min(SHARP, MOST / Math.max(W, H)), floor = (yield* light(W, H, at, k)).c;
  const slabs = canvasOf(W * k, H * k), mirror = canvasOf(W * k, H * k), x = slabs.getContext('2d'), m = mirror.getContext('2d');
  x.scale(k, k); m.scale(k, k);
  for (const s of SLABS) { slab(m, s, at, -1); slab(x, s, at, 1); yield; }
  // the slabs' reflections: soft, and gone a third of the way down
  const fade = m.createLinearGradient(0, at.horizon, 0, at.horizon + H * .3);
  fade.addColorStop(0, 'rgba(0,0,0,.6)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
  m.globalCompositeOperation = 'destination-in'; m.fillStyle = fade; m.fillRect(0, 0, W, H);
  const soft = canvasOf(W * .5, H * .7), g = soft.getContext('2d'), f = floor.getContext('2d');
  g.imageSmoothingQuality = f.imageSmoothingQuality = 'high';
  g.drawImage(mirror, 0, 0, soft.width, soft.height); f.drawImage(soft, 0, 0, floor.width, floor.height);
  return {floor, slabs};
}

/* The air, the ring and the floor's lines that run away from the eye. Those across it move, so they are not in the picture. */
function* light(W, H, {side, horizon, F, R, cx, cy}, res) {
  const line = (d, w) => Math.exp(-((d / w) ** 2));
  const ring = (x, y, soft) => {
    const d = Math.hypot(x - cx, y - cy) - R;
    return .85 * line(d, 1.3 + soft) + .3 * Math.exp(-Math.abs(d) / (7 + soft)) + .1 * Math.exp(-Math.abs(d) / 34) + (soft ? 0 : .13 * sstep(-1, -4, d) * sstep(-13, -6, d));
  };
  return yield* paint(res, W, H, (px, py) => {
    const x = px + W / 2, y = py + H / 2, dy = Math.max(.3, y - horizon);
    let l, white;   // how bright, and how far on its way to white
    if (y < horizon) {
      const up = (horizon - y) / H;
      l = .035 + .1 * Math.exp(-up * 15) * (.5 + .7 * noise(x / W * 3 + 5, up * 24, 31)) + .05 * noise(x / W * 2 + 3, up * 9, 32) * Math.exp(-up * 5) + ring(x, y, 0);
      white = .5 * line(Math.hypot(x - cx, y - cy) - R, 1.4);
    } else {
      const z = F / dy, u = (x - cx) * z / F / LANE, d = Math.abs(u - Math.round(u)) * LANE, wide = Math.max(.007, .75 * z / F), fog = fades(z);
      const wave = (1.5 * Math.sin(dy * .42) + .8 * Math.sin(dy * .97)) * clamp(dy / 40) * (side ? .6 : 1);   // the ring's image is not quite still
      l = .022 + .55 * fog * (line(d, wide) * Math.min(1, (.007 / wide) ** .55) + .24 * Math.exp(-d / .035)) + .06 * Math.exp(-dy / 26);
      l += .5 * ring(x + wave, horizon - dy * 1.05, 2 + dy * .05) * Math.exp(-dy / (R * 1.5)) + .1 * line(x - cx, R * (1.1 + dy / 260)) * Math.exp(-dy / 190);
      white = .25 * fog * line(d, wide);
    }
    l = clamp(l + (hash(x * res | 0, y * res | 0, 3) - .5) * .012);   // a grain, so faint light shows no steps
    return [255 * clamp(l * .45 + white * .35), 255 * clamp(l * .86 + white * .1), 255 * clamp(l * 1.1), 1];
  });
}

/* The black slabs, far to near: [x, z, half its width, height, depth]. */
const SLABS = [[-2.9, 11, .42, 3.6, 1.2], [2.6, 10, .34, 4.3, 1.1], [-1.9, 7, .24, 2.6, .8], [1.95, 6.6, .3, 2, .8], [-1.55, 4.6, .2, 2.05, .55], [1.5, 4.5, .15, 2.35, .5]];
/* One of them on g; up: 1, or -1 for its reflection. */
function slab(g, [wx, z, thin, high, deep], {side, horizon, F, cx}, up) {
  const at = (x, y, z) => [cx + F * x / z, horizon + F * (.55 - y * up) / z * .55], left = wx < 0, x = wx * (side ? 5.4 : 1), half = thin * (side ? 2 : 1), a = x - half, b = x + half;
  const inner = left ? b : a, outer = left ? a : b, low = high * .86;   // its top slants down to the outside
  const foot = at(0, 0, z)[1], top = at(0, high, z)[1], X = v => at(v, 0, z)[0];
  const fill = (points, from, to, stops) => {
    const c = g.createLinearGradient(...from, ...to);
    for (const [k, colour] of stops) c.addColorStop(k, colour);
    g.fillStyle = c; g.beginPath(); points.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill();
  };
  const front = [at(inner, 0, z), at(inner, high, z), at(outer, low, z), at(outer, 0, z)], flank = [at(inner, 0, z), at(inner, high, z), at(inner, high, z + deep), at(inner, 0, z + deep)];
  fill(front, [0, top], [0, foot], [[0, '#0a171d'], [.5, '#04090c'], [1, '#10272f']]);
  fill(front, [X(a), top], [X(b), top + (foot - top) * .5], [[.2, 'rgba(120,220,245,0)'], [.52, 'rgba(120,220,245,.16)'], [.56, 'rgba(120,220,245,.02)']]);   // the studio in its gloss
  fill(flank, [0, top], [0, foot], [[0, '#0b1d24'], [.55, '#123440'], [1, '#2f7f95']]);
  g.save(); g.globalCompositeOperation = 'lighter'; g.shadowColor = '#5ce0ff';   // light along its edges
  for (const [w, alpha, blur] of [[3, .1, 21], [1.1, .3, 9]]) {
    g.lineWidth = w; g.shadowBlur = blur; g.strokeStyle = `rgba(150,235,255,${alpha})`;
    g.beginPath(); front.slice(0, 3).forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke();
  }
  g.restore();
}

/* The floor and the slabs in the colour of how deep the run is, 0 to 1: blue at first, then violet. */
export function* tinted({floor, slabs}, deep) {
  const hue = deep < .5 ? lerp(200, 226, deep * 2) : lerp(226, 274, deep * 2 - 1), out = [];
  for (const p of [floor, slabs]) {
    const c = canvasOf(p.width, p.height), x = c.getContext('2d');
    x.drawImage(p, 0, 0);
    x.globalCompositeOperation = 'color'; x.globalAlpha = .82; x.fillStyle = `hsl(${hue},84%,56%)`; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'destination-in'; x.globalAlpha = 1; x.drawImage(p, 0, 0);
    out.push(c);
    yield;
  }
  return out;
}
/* The same as the colour of light in the air, for what moves. */
export const airOf = deep => deep < .5 ? [40, 130, 230] : [lerp(60, 140, deep * 2 - 1), lerp(110, 60, deep * 2 - 1), 235];

/* A line across the floor, for any size: white, brightest in the middle. */
export function* floorLine(pics) {
  const across = v => (.8 * Math.exp(-((v / .09) ** 2)) + .24 * Math.exp(-Math.abs(v) / .16)) * sstep(1, .6, Math.abs(v));
  pics.across = yield* paint(1, 256, 64, (x, y) => [255, 255, 255, across(y / 32) * (.3 + .7 * Math.exp(-((x / 128) ** 2) * 2.2))]);
}
