/* Plague's background: dark plasma with blood cells that drift at three depths, code too far off to read, and a giant virus in the upper
   part of the view, or near its left edge on its side. The giant and what drifts are made once (giant, drifters), the plasma for each shape
   of play area (plasmaPicture); all but the giant are then coloured for how deep the run is (deepened). index.js moves them. */
import {TAU, bell, canvasOf, clamp, col, hash, lamplight, lampOn, lerp, makeMap, noise, paint, shade, softened, sstep, swell, tint} from '../kit.js';
import {FONT, env, virus} from './parts.js';

/* Where the giant is, x and y in CSS pixels, and S, the size that everything round it goes by. */
export function giantOf(W, H) {
  const side = W > H;
  return {x: W * (side ? .13 : .5), y: H * (side ? .42 : .228), S: Math.min(W, H * .62)};
}
export const OVER = {w: 1.12, h: 1.08};   // the plasma's picture is this much larger than the play area, as it drifts

/* ---- the giant ---- */
const RES = 260;
const CLUBS = Array.from({length: 58}, (_, k) => { const z = 1 - (k + .5) / 58 * 1.42, a = k * 2.39996 + .5 * hash(k, 1, 77), r = Math.sqrt(Math.max(0, 1 - z * z)); return [Math.cos(a) * r, Math.sin(a) * r, z]; });
const SHAPE = {R: .285, L: .13, stem: .013, knob: .034, res: RES};
function skin(o, what, r, x, y) {   // kept dull: the brightest red is the line's
  const k = what > .9 ? 1 : 0, l = .03 + .04 * noise(x * 16 + 9, y * 16 + 9, 42) + .06 * k;
  col(o, l * 1.5, l * .2, l * .75, .2, k ? .24 : .3); lampOn(o, k ? [190, 14, 40] : [130, 4, 26], k ? .1 : .03 + .12 * what + .16 * sstep(.7, 1, r));
}
export function* giant(pics) {
  const map = (spikes, ball) => makeMap(RES, 1, 1, virus(spikes, {...SHAPE, ball}, skin), {dirt: 0}), light = {sun: .5, amb: .08};
  // the ball and its clubs are lit apart, or the clubs' shadows cut it in stripes
  pics.giant = yield* shade(yield* map([], true), env, light);
  pics.giant.c.getContext('2d').drawImage((yield* shade(yield* map(CLUBS, false), env, light)).c, 0, 0);
  // the same alight, for when the core cracks
  pics.rage = yield* lamplight(yield* map(CLUBS, true), [1.7, .12, .2], {at: [0, 0], up: .1, reach: .5, power: 1.3});
  const g = pics.rage.c.getContext('2d'), f = g.createRadialGradient(RES / 2, RES / 2, 0, RES / 2, RES / 2, RES * .3);
  for (const [at, colour] of [[0, 'rgba(255,90,70,.7)'], [.6, 'rgba(255,20,40,.42)'], [1, 'rgba(200,0,30,0)']]) f.addColorStop(at, colour);
  g.globalCompositeOperation = 'lighter'; g.fillStyle = f; g.fillRect(0, 0, RES, RES);
}

/* ---- what drifts ---- */
const FLOAT = 150;   // points across a blood cell's picture
export const DRIFTERS = ['mid:0', 'mid:1', 'near:0', 'near:1', 'code'];
function bloodCell(kind) {   // 0 dished, 1 with a nucleus
  return (x, y, o) => {
    const r = Math.hypot(x, y * (kind ? 1 : 1.25)) + .012 * Math.cos(Math.atan2(y, x) * 3), e = r - .42;
    o.a = .5 - e * 40;   // a soft edge
    if (o.a <= 0) return;
    if (!kind) { o.h = .16 * bell((r - .27) / .17); col(o, .035, .05, .17 + .05 * noise(x * 6 + 9, y * 6 + 9, 51), .2, .34); lampOn(o, [40, 70, 220], .06 + .08 * sstep(-.1, 0, e)); return; }
    const c = Math.hypot(x - .1, y + .05) - .16, l = c < 0 ? .12 : .045;
    o.h = swell(e, .3, .2) + swell(c, .16, .08); col(o, l * .4, l * .6, l * 1.8, .2, .3); lampOn(o, [40, 80, 220], .05 + .22 * sstep(-.09, 0, e) + (c < 0 ? .08 : 0));
  };
}
/* pics.drift: the blood cells sharp, for the plasma, and canvases of DRIFTERS, each so far out of focus as it is near. No .c, so packParts
   leaves them out. */
export function* drifters(pics) {
  const cells = [], out = {};
  for (const kind of [0, 1]) {
    const c = (yield* shade(yield* makeMap(FLOAT, 1, 1, bloodCell(kind), {dirt: 0}), env)).c;
    const within = (size, blur, keep) => { const pad = canvasOf(size, size), at = (size - FLOAT) / 2; pad.getContext('2d').drawImage(c, at, at); return softened(pad, blur, keep); };   // room round it for the blur
    cells.push(c); out['mid:' + kind] = within(192, 4, 1); out['near:' + kind] = within(304, 16, 4);
    yield;
  }
  out.code = softened(code(), 8, 2);
  pics.drift = {cells, out};
}
function code() {
  const W = 150, H = 320, c = canvasOf(W * 2, H * 2), g = c.getContext('2d');
  g.scale(2, 2); g.font = `600 11px ${FONT}`; g.fillStyle = '#7fa8ff';
  for (let k = 0; k < 20; k++) for (let j = 0, u = 6 + 14 * Math.floor(4 * hash(k, 1, 97)); j < 7 && u < W - 10; j++) {
    const long = 8 + 30 * hash(k, j + 2, 97), text = Array.from({length: Math.ceil(long / 6.6)}, (_, i) => '01{}<>;=/+ACGT'[Math.floor(hash(k * 9 + j, i, 98) * 14)]).join('');
    g.globalAlpha = .25 + .75 * hash(k, j + 20, 97); g.fillText(text, u, 13 + k * 16);
    u += long + 8;
  }
  return c;
}

/* ---- the plasma: clouds, brighter round the giant, with blood cells far off in them ---- */
const SHARP = 200;   // points along S
export function* plasmaPicture(W, H, {cells}) {
  const {x: fx, y: fy, S} = giantOf(W, H), w = W * OVER.w / S, h = H * OVER.h / S;
  const cloud = (x, y) => {   // noise bent by noise
    const a = noise(x * 2.1 + 5, y * 2.1 + 5, 91), b = noise(x * 2.1 + 40, y * 2.1 + 9, 92);
    return .5 * noise(x * 2.6 + 2.2 * a, y * 2.6 + 2.2 * b, 93) + .3 * noise(x * 6 + 3 * b, y * 6 + 3 * a, 94) + .2 * noise(x * 13 + 4 * a, y * 13 + 4 * b, 95);
  };
  const {c} = yield* paint(SHARP, w, h, (x, y) => {
    const d = Math.hypot(x + (.5 - fx / W) * w, y + (.5 - fy / H) * h), l = clamp((cloud(x + 4, y + 4) - .28) * 1.9) ** 1.5 * (.3 + .9 * Math.exp(-d * d * 3)) + .16 * Math.exp(-d * d * 5);
    return [2 + 26 * l, 4 + 66 * l, 14 + 196 * l, 1];
  });
  const g = c.getContext('2d'), FAR = 22;
  for (let k = 0; k < FAR; k++) {
    const h = i => hash(k, i, 96), r = SHARP * (.1 + .13 * h(1));
    g.save(); g.translate(h(2) * c.width, (k + h(3)) / FAR * c.height); g.rotate(h(4) * TAU); g.scale(1, .55 + .45 * h(5));
    g.globalAlpha = .3 + .3 * h(6); g.drawImage(cells[k % 3 ? 0 : 1], -r, -r, 2 * r, 2 * r); g.restore();
  }
  return softened(c, 8);
}

/* A picture in the colour of how deep the run is, 0 to 1: blue at first, then violet. */
export const deepened = (c, deep) => tint(c, `hsl(${lerp(216, 268, deep)},80%,50%)`, Math.min(1, deep * 1.6), 'hue');
