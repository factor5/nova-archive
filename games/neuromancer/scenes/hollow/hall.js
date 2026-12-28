/* The Hollow theme's background: a flooded hall of pillars with a great round tunnel at its end, daylight from the left. It is worked out
   ray by ray, once for each shape of play area: the stone in one picture, what glows green in the water in another. The stone's light then
   goes from sea green over blue to violet with the depth of the run; the water stays green (README 11.3). What moves in the hall, mist,
   glints and far fungus, is drawn by index.js, which finds its place with hallView. */
import {bell, canvasOf, hash, lerp, noise, paint, sstep, tint, toByte} from '../kit.js';
import {warped, wrap} from './stone.js';

/* The hall, in its own measure: x right, y down, z away from the eye, which is at 0, 0, 0. */
export const FLOOR = .46, BACK = 4.6;           // the water, and the wall at the end
const WALL = 1.75, SPRING = -.3, VAULT = .72;   // the side walls, where the vault starts, and how high it is
const PILLARS = [0, 1, 2, 3].flatMap(k => [-1, 1].map(s => [s * .92, 1.35 + k * .95])), THICK = .17;
const LIGHTS = [[-1, -.75, 2.35, .95], [0, -.05, BACK - .35, .55], [1.3, -.7, 3.4, .35]];   // x, y, z, how strong
const MOST = 1000;                              // points along the picture's longer side: it is soft enough to be stretched

/* Where the hall is on the screen: at(x, y, z) is a point's place, S the size that everything in it goes by, Z how large one unit is, one unit away. */
export function hallView(W, H) {
  const side = W > H, S = Math.min(W, H * .62), x0 = W * (side ? .17 : .5), y0 = H * (side ? .42 : .27), Z = S * .72;
  return {S, Z, x0, y0, at: (x, y, z) => [x0 + x / z * Z, y0 + y / z * Z]};
}

/* A ray from the height oy in the direction X, Y, 1: the light it meets on stone, before the water. HIT: how far it went, and how green that
   place is from what grows near the water. */
const HIT = {z: 0, green: 0};
function stone(oy, X, Y) {
  let z = BACK, nx = 0, ny = 0, nz = -1, what = 'end', side = WALL / (Math.abs(X) + 1e-5);
  if (oy + Y * side < SPRING) {   // over the walls: the vault
    const c = oy - SPRING, A = X * X / WALL / WALL + Y * Y / VAULT / VAULT, B = c * Y / VAULT / VAULT, q = B * B - A * (c * c / VAULT / VAULT - 1);
    side = q > 0 ? (-B + Math.sqrt(q)) / A : 99;
  }
  if (side < z) {
    z = side; nz = 0;
    const y = oy + Y * z;
    if (y >= SPRING) { what = 'wall'; nx = -Math.sign(X); ny = 0; } else { what = 'vault'; nx = -X * z / WALL / WALL; ny = -(y - SPRING) / VAULT / VAULT; const l = Math.hypot(nx, ny); nx /= l; ny /= l; }
  }
  for (const [px, pz] of PILLARS) {
    const A = X * X + 1, B = -(X * px + pz), q = B * B - A * (px * px + pz * pz - THICK * THICK);
    if (q < 0) continue;
    const t = (-B - Math.sqrt(q)) / A;
    if (t > .2 && t < z) { z = t; what = 'pillar'; nx = (X * t - px) / THICK; nz = (t - pz) / THICK; ny = 0; }
  }
  const x = X * z, y = oy + Y * z, n = .6 * noise(x * 5 + z * 4 + 20, y * 5 + 20, 101) + .4 * noise(x * 17 + z * 15 + 20, y * 9 + 20, 102);
  let pale = .16 + .2 * n, glow = 0;   // how light the stone is, and light of its own
  if (what === 'end') {   // the tunnel: a round light behind rings
    const r = Math.hypot(x, y + .06), f = r / .5;
    if (f < .5) glow = .9 - .4 * f;
    else if (f < 1) { pale = .3; glow = (.16 + .5 * (1 - f)) * (.6 + .4 * Math.sin(Math.atan2(y + .06, x) + .6)) * (.6 + .4 * Math.cos(f * 34)); }
    else if (r < .6) pale *= 1.7;
  } else if (what === 'wall') {   // a lit window between every two pillars, and a ledge
    const q = wrap(z - 1.825, .95) - .475, e = z < 1.6 ? 1 : Math.max(Math.abs(q) - .085, y - .22, -y - .1 + Math.max(0, .06 - Math.sqrt(Math.max(0, .0072 - q * q))));
    if (e < 0) glow = .75; else pale *= 1 + 1.2 * sstep(.06, 0, e);
    if (Math.abs(y + .22) < .03) pale *= 1.7;
  } else if (what === 'vault') pale *= wrap(z - 1.26, .95) < .18 ? 1.6 : .8 + .4 * n;   // its ribs
  else pale *= wrap(y + 2, .36) < .012 ? .4 : 1.15;                                    // the pillars' joints
  let light = 0;
  for (const [lx, ly, lz, k] of LIGHTS) { const dx = lx - x, dy = ly - y, dz = lz - z, d2 = dx * dx + dy * dy + dz * dz + .3; light += k * Math.max(.05, (nx * dx + ny * dy + nz * dz) / Math.sqrt(d2)) / d2; }
  const far = Math.exp(-z * .16);
  HIT.z = z; HIT.green = .5 * pale * Math.exp(-(FLOOR - y) * 3.2);
  return (light * pale + glow) * far + .05 * (1 - far);
}
/* The same with the water: [the stone's light, the green]. */
function seen(X, Y) {
  const light = stone(0, X, Y), z = Y > 0 ? FLOOR / Y : 99;
  if (HIT.z < z) return [light, HIT.green];
  const x = X * z, wave = noise(x * 10 + 9, z * 26 + 9, 103) - .5, both = wave + .5 * (noise(x * 24 + 9, z * 60 + 9, 104) - .5), k = 1 / (1 + z * .25), crest = sstep(.12, .4, both);
  const mirrored = stone(2 * FLOOR, X + .05 * k * wave, -(Y + .09 * k * both));
  return [mirrored * .62 + .05 * crest, .05 + .16 * sstep(.3, .75, warped(x * 2.2 + 9, z * 2.2 + 9, 105)) + .1 * crest + .3 * HIT.green];
}

/* {stone, green}: two canvases of the whole play area. */
const RAYS = [[.15, .4], [.6, .15], [.85, .6], [.4, .85]];   // where in a point the rays go, so no edge shows steps
export function* hallPictures(W, H) {
  const {x0, y0, Z} = hallView(W, H), res = Math.min(1, MOST / Math.max(W, H)), greens = new Float32Array(Math.ceil(W * res) * Math.ceil(H * res));
  let i = 0, j = 0;
  const lit = yield* paint(res, W, H, (x, y) => {
    let l = 0, green = 0;
    for (const [a, b] of RAYS) { const s = seen((x + W / 2 - x0 + (a - .5) / res) / Z, (y + H / 2 - y0 + (b - .5) / res) / Z); l += Math.min(s[0], 1.4) / 4; green += s[1] / 4; }
    l = 1.05 * l ** 1.5; greens[i] = green;
    const grain = hash(i++, 1, 105) - .5;   // so the dark shows no steps
    return [toByte(l * .46) + grain, toByte(l * .86 + .002) + grain, toByte(l * .98 + .004) + grain, 1];
  });
  const green = yield* paint(res, W, H, () => { const g = greens[j++]; return [toByte(g * .02), toByte(g * .2), toByte(g * .03), 1]; });
  return {stone: lit.c, green: green.c};
}
/* The hall in this depth's daylight. depth: 0 at grid 1 to 1 at grid 13. */
export function deepened({stone, green}, depth) {
  const c = canvasOf(stone.width, stone.height), g = c.getContext('2d');
  g.drawImage(depth ? tint(stone, `hsl(${lerp(188, 268, depth)} 80% 50%)`, Math.min(1, depth * 1.6), 'hue') : stone, 0, 0);
  g.globalCompositeOperation = 'lighter'; g.drawImage(green, 0, 0);
  return c;
}
export const daylight = depth => [lerp(120, 170, depth), lerp(226, 140, depth), lerp(214, 255, depth)].map(Math.round);
/* A shaft of it, white, to be tinted. */
export function* shaft() {
  return yield* paint(100, 1, 2, (x, y) => { const v = (y + 1) / 2, w = .1 + .22 * v; return [255, 255, 255, .5 * bell((x + .1 - .2 * v) / w) * sstep(0, .1, v) * sstep(1, .6, v)]; });
}
