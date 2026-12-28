/* Coolant's background: hoses that run into a burst of light in the upper part of the view, or near its left edge on its side, and more
   hoses behind them. Laid and lit once for each shape of play area (wallPictures): dark, as the room sees them, and once more as the burst
   lights them; then coloured for how deep the run is (deepened). index.js lets the second show round the burst and where a ripple of light passes, and hardly anywhere else. */
import {TAU, clamp, col, frac, hash, lampOn, lamplight, lerp, makeMap, shade, softened, tint} from '../kit.js';
import {chrome, env} from './parts.js';

const UNIT = 100;                // CSS pixels: the maps' lengths here are in these
const SHARP = 104, MOST = 1200;  // points a unit, and points along a picture's longer side at most
const BLUR = 4, DETAIL = 2;      // softened so much, as hard steps look drawn; then every second point is enough
const HOSES = 45, SMOOTH = 0, RIBBED = 1, CLEAR = 2, NONE = 9;
const BURST_LIGHT = [.16, .62, 1.9];

/* Where the light bursts out, x and y in CSS pixels, and S, the size that everything round it goes by. */
export function burstOf(W, H) {
  const side = W > H;
  return {x: W * (side ? .13 : .5), y: H * (side ? .42 : .235), S: Math.min(W, H * .62)};
}

/* {dark, bright}: canvases that each cover the play area. */
export function* wallPictures(W, H) {
  const {x, y, S} = burstOf(W, H), res = Math.min(SHARP, MOST / Math.max(W, H) * UNIT), w = W / UNIT, h = H / UNIT, cx = x / UNIT, cy = y / UNIT;
  const hoses = yield* laid(w, h, res, cx, cy, S / UNIT), m = yield* makeMap(res, w, h, wall(hoses, w, h, res, cx, cy, S / UNIT), {dirt: 0});
  const dark = softened((yield* shade(m, env, {sun: .5, amb: .1})).c, BLUR, DETAIL);
  yield;
  const lit = yield* lamplight(m, BURST_LIGHT, {at: [cx - w / 2, cy - h / 2], up: .7, reach: S * .0085, power: 1.9});
  return {dark, bright: softened(lit.c, BLUR, DETAIL)};
}

/* The hoses, each laid as balls along a curve that runs outwards from the burst and widens: how high the topmost one is at every point,
   and of which sort. */
function* laid(w, h, res, cx, cy, S) {
  const W = Math.ceil(w * res), H = Math.ceil(h * res), top = new Float32Array(W * H).fill(-9), sort = new Uint8Array(W * H).fill(NONE), far = Math.hypot(w, h);
  for (let k = 0; k < HOSES; k++) {
    const r = i => hash(k, i, 81), layer = k % 3, from = (k + .8 * r(1)) * TAU / HOSES, curl = (r(2) - .5) * 1.5, thin = [.06, .095, .13][layer] * (.75 + .6 * r(3)) * S / 3.8;
    const kind = r(4) < .42 ? RIBBED : r(4) < .62 ? CLEAR : SMOOTH, up = layer * .13 + .06 * r(5), sway = r(6) * TAU;
    let s = 0, px = 0, py = 0;
    for (let d = S * .1 * (.75 + .5 * r(7)); d < far;) {
      const f = d / far, a = from + curl * (1 - Math.exp(-f * 4)) + .16 * Math.sin(f * 11 + sway) * Math.min(1, f * 5), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
      const R = thin * (.42 + 2.5 * f), q = R * (kind === RIBBED ? 1 + .045 * Math.cos(s / (R * .8) * TAU) : 1);
      s += s ? Math.hypot(x - px, y - py) : 1e-6; px = x; py = y;
      ball(x, y, q, up * (.4 + f), kind);
      d += Math.max(.012, R * .13);
    }
    yield;
  }
  return {W, H, top, sort};

  function ball(x, y, r, up, kind) {
    const right = Math.min(W - 1, Math.ceil((x + r) * res)), bottom = Math.min(H - 1, Math.ceil((y + r) * res));
    for (let j = Math.max(0, Math.floor((y - r) * res)); j <= bottom; j++) for (let i = Math.max(0, Math.floor((x - r) * res)); i <= right; i++) {
      const dx = (i + .5) / res - x, dy = (j + .5) / res - y, c = r * r - dx * dx - dy * dy, n = j * W + i;
      if (c > 0 && up + Math.sqrt(c) > top[n]) { top[n] = up + Math.sqrt(c); sort[n] = kind; }
    }
  }
}

/* The same as a height map; where no hose lies, wide ones run across behind. */
const wall = ({W, H, top, sort}, w, h, res, cx, cy, S) => (x, y, o) => {
  const n = Math.min(H - 1, Math.floor((y + h / 2) * res)) * W + Math.min(W - 1, Math.floor((x + w / 2) * res)), near = Math.exp(-Math.hypot(x + w / 2 - cx, y + h / 2 - cy) / (S * .095));
  if (sort[n] === NONE) {
    const b = (y + .32 * Math.sin(x * .8 + 1) + .14 * Math.sin(x * 2.1)) / .46, k = Math.floor(b), u = 2 * frac(b) - 1;
    o.h = -.7 + .23 * Math.sqrt(Math.max(0, 1 - u * u)) + .05 * hash(k, 1, 83) + (hash(k, 2, 83) < .4 ? .008 * Math.cos(x * 60) : 0);
    chrome(o, .05, .34); lampOn(o, [16, 76, 220], .3 * near);
    return;
  }
  o.h = top[n];
  if (sort[n] === CLEAR) { col(o, .03, .09, .2, .7, .14); lampOn(o, [14, 66, 210], .03 + .2 * near); }
  else { chrome(o, sort[n] === RIBBED ? .05 : .06, .3); lampOn(o, [12, 60, 190], .1 * near); }
};

/* A picture in the colour of how deep the run is, 0 to 1: deep blue at first, then violet. */
export const deepened = (c, deep) => tint(c, `hsl(${lerp(214, 266, deep)},80%,50%)`, Math.min(1, deep * 1.6), 'hue');
/* The same as the colour of light in the air. */
export const airOf = deep => { const u = clamp(deep * 2 - 1); return [lerp(40, 120, u), lerp(120, 74, u), 255].map(Math.round); };
