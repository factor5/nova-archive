/* Synapse's background: a network of nerve cells out of focus, in three depths that drift apart, and a dark cell in an orange web in the
   upper part of the view, or near its left edge on its side. The cells and their branches are grown once for each shape of play area (networkOf), painted and put out of focus
   (netPictures), then coloured for how deep the run is. What moves in it is drawn by index.js, along the branches' paths. */
import {TAU, canvasOf, clamp, hash, lerp, noise} from '../kit.js';

export const OVER = {w: 1.16, h: 1.1};   // each depth is this much larger than the play area, so it can drift
const DETAIL = 2;                        // a picture out of focus needs only every second point

/* {focus: [x, y, size] of the dark cell, far, mid, near}: each depth is {stamps, paths}, the discs [x, y, radius] that make it up
   and the ways along its branches, both in CSS pixels of the play area. The last shape asked for is kept. */
let last = null;
export function networkOf(W, H) {
  if (last && last.W === W && last.H === H) return last;
  const side = W > H, S = Math.min(W, H * .62), fx = side ? .13 : .5, fy = side ? .4 : .222;
  const cells = (...list) => list.map(([x, y, r, arms]) => [W * x, H * y, S * r, arms]);
  last = {
    W, H, focus: [W * fx, H * fy, S * (side ? .4 : .31)],
    far: grow(cells([.16, .12, .035, 6], [.84, .1, .03, 6], [.9, .36, .04, 6], [.08, .34, .034, 6], [.3, .62, .04, 6], [.75, .8, .04, 6], [.2, .92, .034, 5]), 3, S * .2),
    mid: grow(cells([fx, fy, .12, 7], [.93, .55, .05, 6], [.05, .8, .06, 6], [.6, .97, .05, 6]), 11, S * .3),
    near: grow(cells([-.06, .1, .13, 7], [1.07, .9, .16, 7], [-.05, .97, .11, 6]), 23, S * .34),
  };
  return last;
}
/* Cells [x, y, radius, how many arms] with branches that taper and fork. reach: how long an arm is. */
function grow(cells, seed, reach) {
  const stamps = [], paths = [];
  let count = 0;
  function branch(x, y, a, r, long, fork, path) {
    const id = ++count, steps = Math.ceil(long / Math.max(.6, r * .1)), bend = (hash(id, 1, seed) - .5) * 1.5;
    let way = a;
    for (let k = 0; k < steps; k++) {
      const f = k / steps, thick = Math.max(.9, r * (fork ? 1 - .45 * f : .42 + .58 * Math.exp(-f * 6) - .1 * f));
      way = a + bend * f + .5 * (noise(f * 3 + id * 7, 1, seed) - .5);
      x += Math.cos(way) * long / steps; y += Math.sin(way) * long / steps;
      stamps.push([x, y, thick]);
      if (k % 6 === 0) path.push([x, y]);
    }
    if (fork < 3) {
      const more = hash(id, 2, seed) < .3 ? 3 : 2;
      for (let m = 0; m < more; m++) branch(x, y, way + (m - (more - 1) / 2) * (.75 + .3 * hash(id, 3 + m, seed)), r * (fork ? .52 : .3), long * (.5 + .3 * hash(id, 6 + m, seed)), fork + 1, m ? path.slice(-1) : path);
    }
    if (path.length > 8) paths.push(path);
  }
  cells.forEach(([x, y, r, arms], c) => {
    const first = hash(c, 1, seed) * TAU;
    for (let k = 0; k < arms; k++) {
      const a = first + (k + .5 * hash(k, 9 + c, seed)) * TAU / arms;
      branch(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, a, r * .62, reach * (.8 + .5 * hash(k, 20 + c, seed)), 0, [[x, y]]);
    }
    stamps.push([x, y, r]);
  });
  return {stamps, paths};
}

/* The three depths as they are at first, {far, mid, near}: canvases DETAIL times smaller than what they cover. */
export function* netPictures(W, H) {
  const net = networkOf(W, H), out = {};
  yield;
  for (const [depth, blur, colours] of [['far', 8, ['#16407c', '#2a66b4', '#4a8edb', '#8cc0f4']], ['mid', 4, ['#081a3a', '#143c74', '#2f6cb2', '#6fabe6']], ['near', 16, ['#030a1a', '#061530', '#0d2850', '#1c4680']]]) {
    out[depth] = outOfFocus(yield* weave(W, H, net[depth].stamps, colours), blur);
    yield;
  }
  return out;
}
/* The discs of a depth, each lit from the top left: four layers, smaller, lighter and further up and left each time. */
function* weave(W, H, stamps, colours) {
  const c = canvasOf(W * OVER.w, H * OVER.h), g = c.getContext('2d');
  g.translate(W * (OVER.w - 1) / 2, H * (OVER.h - 1) / 2);
  for (const [k, [size, off]] of [[1, 0], [.78, .14], [.5, .3], [.24, .42]].entries()) {
    g.fillStyle = colours[k]; g.beginPath();
    for (const [x, y, r] of stamps) { const cx = x - r * off * .7, cy = y - r * off; g.moveTo(cx + r * size, cy); g.arc(cx, cy, r * size, 0, TAU); }
    g.fill();
    yield;
  }
  return c;
}
/* Shrunk in halves until `blur` times smaller, and back up to the size it is kept at: soft, without a sharp edge anywhere. */
function outOfFocus(c, blur) {
  const scaled = (from, w, h) => { const t = canvasOf(w, h), g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, t.width, t.height); return t; };
  let s = c;
  for (let k = 2; k <= blur; k *= 2) s = scaled(s, c.width / k, c.height / k);
  for (let k = blur / 2; k >= DETAIL; k /= 2) s = scaled(s, c.width / k, c.height / k);
  return s;
}

/* The colour of how deep the run is, 0 to 1: clear blue at first, then violet. */
const hueOf = deep => lerp(212, 268, deep);
/* A depth in that colour; light: how light the colour laid over it is, in per cent. What it leaves clear stays clear. */
export function coloured(picture, deep, light) {
  const c = canvasOf(picture.width, picture.height), g = c.getContext('2d');
  g.drawImage(picture, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = `hsla(${hueOf(deep)},75%,${light}%,${.62 * deep})`; g.fillRect(0, 0, c.width, c.height);
  return c;
}
/* What lies behind everything: water that is lightest where the cell in the middle is, with the far depth in it, so it is one picture less to draw. */
export function backdrop(far, deep) {
  const c = canvasOf(far.width, far.height), g = c.getContext('2d', {alpha: false}), edge = (1 - 1 / OVER.h) / 2, f = g.createLinearGradient(0, c.height * edge, 0, c.height * (1 - edge)), hue = hueOf(deep);
  for (const [at, full, light] of [[0, 72, 10], [.27, 76, 24], [.62, 74, 11], [1, 72, 6]]) f.addColorStop(at, `hsl(${hue},${full}%,${light}%)`);
  g.fillStyle = f; g.fillRect(0, 0, c.width, c.height);
  g.globalAlpha = .75; g.drawImage(coloured(far, deep, 46), 0, 0);
  return c;
}
/* The same as the colour of light in the water, for what drifts. */
export const fogOf = deep => { const u = clamp(deep * 2 - 1); return [lerp(40, 116, u), lerp(104, 62, u), lerp(220, 226, u)].map(Math.round); };
