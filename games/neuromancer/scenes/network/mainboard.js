/* Network's background: one huge processor on a board of tracks that runs out of focus before and behind it. The board is a plane seen at a
   slant (boardOf: where everything on it lies), painted once for each shape of play area (boardPicture), then coloured for how deep the
   run is, blue at grid 1 to violet at grid 13 (README 11.3). What moves on it is drawn by index.js, along the same tracks. */
import {TAU, canvasOf, clamp, hash, lerp, softened, tint} from '../kit.js';

const DETAIL = 1.5;        // points a CSS pixel: most of it is out of focus
const LID = .72, UP = .1;  // the processor's lid as a share of its carrier, and how high each of the two stands

/* Lengths on the board are in halves of the processor's side, u to the right and v towards you.
   {at(u, v) -> [x, y, scale] on the screen, S: such a length at scale 1, middle: [x, y] of the processor, tracks: [four points [u, v], …],
   from the processor outwards, all: the same with those out of view, ends: the lamps at the ends of the tracks in view, lid: {x, y, rx, ry}, the oval on the processor}.
   The last shape asked for is kept. */
let last = null;
export function boardOf(W, H) {
  if (last && last.W === W && last.H === H) return last;
  const horizon = -.1 * H, near = .325 * H, S = Math.min(W * .235, H * .2);
  const at = (u, v) => { const z = Math.max(.12, 1 - .17 * v); return [W / 2 + u * S / z, horizon + near / z, 1 / z]; };
  const all = [...bundles(), ...strays()], [a, , , d] = corners(at, LID).map(p => lifted(p, 2 * UP * S));
  last = {
    W, H, at, S, middle: [W / 2, horizon + near],
    all, tracks: all.filter(P => { const [x, y] = at(...P[1]); return x > -30 && x < W + 30 && y > -10 && y < H; }),
    ends: all.map(P => P[3]).filter(p => { const [x, y] = at(...p); return x > -9 && x < W + 9 && y > 0 && y < H; }),
    lid: {x: W / 2, y: (a[1] + d[1]) / 2, rx: S * .5, ry: (d[1] - a[1]) * .35},
  };
  return last;
}
const corners = (at, r) => [at(-r, -r), at(r, -r), at(r, r), at(-r, r)];
const lifted = ([x, y, z], up) => [x, y - up * z, z];

/* The tracks that leave the processor on its four sides: straight out, fanned at 45 degrees, straight on; every fifth one ends early. */
function bundles() {
  const out = [], turned = [(p, q) => [p, q], (p, q) => [q, p], (p, q) => [p, -q], (p, q) => [-q, p]];
  for (const [side, count, wide, fan] of [[0, 28, .92, 1.5], [1, 22, .9, 2.4], [2, 28, .92, 3.4], [3, 22, .9, 2.4]]) {
    for (let i = 0; i < count; i++) {
      const s = (i / (count - 1) * 2 - 1) * wide, far = Math.abs(s), a = 1.18 + .55 * (1 - far), b = far * fan + .12 * hash(i, side, 61), to = s + Math.sign(s) * b;
      const end = i % 5 === 2 ? a + b + .3 + 2.2 * hash(i, side, 62) : a + b + 7;
      out.push([[s, 1], [s, a], [to, a + b], [to, end]].map(([p, q]) => turned[side](p, q)));
    }
  }
  return out;
}
/* Small bundles elsewhere on the board. */
function strays() {
  const out = [];
  for (let k = 0; k < 26; k++) {
    const u = (hash(k, 1, 63) - .5) * 9, v = -9 + 12 * hash(k, 2, 63), way = u > 0 ? 1 : -1, count = 3 + Math.floor(4 * hash(k, 3, 63)), long = 1 + 1.4 * hash(k, 4, 63);
    if (Math.abs(u) < 2.4 && v > -3) continue;
    for (let j = 0; j < count; j++) { const p = u + way * j * .11, l = v + long - j * .046; out.push([[p, v], [p, l], [p + way * .8, l + .8], [p + way * .8, l + 3 + hash(k, j, 64)]]); }
  }
  return out;
}

/* The board as it is at first, sharp round the processor and soft towards the horizon and towards you: a canvas. */
export function* boardPicture(W, H) {
  const board = boardOf(W, H), {at, S, middle: [mx, my]} = board, c = canvasOf(W * DETAIL, H * DETAIL), g = c.getContext('2d');
  g.scale(DETAIL, DETAIL);
  const sky = g.createLinearGradient(0, 0, 0, H);
  for (const [p, colour] of [[0, '#0d2348'], [.12, '#081630'], [.4, '#040b1c'], [1, '#02050f']]) sky.addColorStop(p, colour);
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'lighter'; spot(g, mx, my, S * 3.1, H * .24, [30, 90, 210], .5); g.globalCompositeOperation = 'source-over';
  // a track: its shadow, a soft bed, and a thin light along its middle
  for (const [i, P] of board.all.entries()) {
    for (const [wide, colour, down] of [[.04, 'rgba(0,2,10,.5)', 1.6], [.036, 'rgba(24,74,160,.2)', 0], [.022, 'rgba(44,112,205,.32)', 0], [.008, 'rgba(140,200,255,.26)', -.3]]) track(g, board, P, wide * S, colour, down);
    if (i % 12 === 0) yield;
  }
  g.globalCompositeOperation = 'lighter';
  for (const p of board.ends) { const [x, y, z] = at(...p); spot(g, x, y, .1 * S * z, .06 * S * z, [70, 150, 235], .9); }
  g.globalCompositeOperation = 'source-over';
  yield;
  for (let k = 0; k < 46; k++) {   // small parts lying about
    const u = (hash(k, 1, 65) - .5) * 8, v = -7 + 11 * hash(k, 2, 65), w = .1 + .22 * hash(k, 3, 65), h = .14 + .3 * hash(k, 4, 65);
    if (Math.abs(u) >= 1.5 || Math.abs(v) >= 1.7) slab(g, mx, [at(u - w, v - h), at(u + w, v - h), at(u + w, v + h), at(u - w, v + h)], (.05 + .1 * hash(k, 5, 65)) * S, ['#17345f', '#0a1a36', '#050c1c']);
  }
  slab(g, mx, corners(at, 1), UP * S, ['#1d3c74', '#0b1c3e', '#030814']);
  slab(g, mx, corners(at, LID).map(p => lifted(p, UP * S)), UP * S, ['#3a5f9c', '#0f2550', '#061029']);
  yield;
  const soft = softened(c, 4), far = softened(c, 8);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(within(soft, [[0, 1], [.09, .9], [.17, 0], [.36, 0], [.6, .9], [1, 1]]), 0, 0, c.width, c.height);
  yield;
  g.drawImage(within(far, [[0, 1], [.05, .7], [.11, 0], [.72, 0], [1, .9]]), 0, 0, c.width, c.height);
  const dusk = g.createRadialGradient(mx * DETAIL, my * DETAIL, S * DETAIL, mx * DETAIL, my * DETAIL, Math.max(W, H * .8) * DETAIL);
  dusk.addColorStop(0, 'rgba(0,0,0,0)'); dusk.addColorStop(1, 'rgba(0,1,8,.62)');
  g.fillStyle = dusk; g.fillRect(0, 0, c.width, c.height);
  return c;
}
/* A soft oval of light on a canvas. */
function spot(g, x, y, rx, ry, [r, gr, b], a) {
  const f = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (let k = 0; k <= 8; k++) f.addColorStop(k / 8, `rgba(${r},${gr},${b},${a * (1 - (k / 8) ** 2) ** 2.4})`);
  g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = f; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
}
/* A track in short pieces, each as wide as it looks from there; down: how far below its place, in pixels. */
function track(g, {at, H}, P, wide, colour, down) {
  g.strokeStyle = colour; g.lineCap = 'butt';
  for (let i = 1; i < P.length; i++) {
    const [p, q] = [P[i - 1], P[i]], N = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / .7)), on = k => at(lerp(p[0], q[0], k / N), lerp(p[1], q[1], k / N));
    for (let k = 0; k < N; k++) {
      const [ax, ay, az] = on(k), [bx, by, bz] = on(k + 1.04);
      if (Math.max(ay, by) < -20 || Math.min(ay, by) > H + 20) continue;
      g.lineWidth = Math.max(.35, wide * (az + bz) / 2);
      g.beginPath(); g.moveTo(ax, ay + down * az); g.lineTo(bx, by + down * bz); g.stroke();
    }
  }
}
/* A block standing on the four corners q, `up` high: its near side, the side that faces the middle mx, and its top. */
function slab(g, mx, q, up, [light, dark, side]) {
  const t = q.map(p => lifted(p, up)), top = g.createLinearGradient(t[0][0], t[0][1], t[2][0], t[2][1]);
  const face = (list, fill) => { g.fillStyle = fill; g.beginPath(); list.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  top.addColorStop(0, light); top.addColorStop(.6, dark);
  g.shadowColor = '#000'; g.shadowBlur = up * 2 * DETAIL;
  face([t[3], t[2], q[2], q[3]], side);
  g.shadowBlur = 0;
  face(q[0][0] < mx ? [t[1], t[2], q[2], q[1]] : [t[0], t[3], q[3], q[0]], side);
  face(t, top);
}
/* Only as much of a canvas as `stops` say from its top to its bottom, [[0..1, how much], …]. */
function within(c, stops) {
  const g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, c.height);
  for (const [p, a] of stops) f.addColorStop(p, `rgba(0,0,0,${a})`);
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = f; g.fillRect(0, 0, c.width, c.height);
  return c;
}

/* depth: 0 at grid 1 to 1 at grid 13. The board in that depth's colour, and the colour of the light in its air. */
export const deepened = (c, depth) => tint(c, `hsl(${lerp(212, 268, depth)},78%,56%)`, .8);
export const airOf = depth => [lerp(50, 136, depth), lerp(140, 92, depth), 255].map(Math.round);
/* A point a share u of the way along a track, no farther than six lengths out: [x, y, scale]. */
export function onTrack({at}, P, u) {
  const L = [0, 1, 2].map(i => Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]));
  let l = clamp(u) * Math.min(6, L[0] + L[1] + L[2]), i = 0;
  while (i < 2 && l > L[i]) l -= L[i++];
  const q = Math.min(1, l / L[i]);
  return at(lerp(P[i][0], P[i + 1][0], q), lerp(P[i][1], P[i + 1][1], q));
}
