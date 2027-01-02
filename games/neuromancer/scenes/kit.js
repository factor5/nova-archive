/* Icebreaker: the kit a theme makes its pictures with (README 11.5), in code, once, on canvases that then go to Phaser as textures.
   A part is a height map with materials (makeMap), lit by the room (shade) or by its own wire (lamplight); paint makes a picture point
   by point. These are generators: they yield every few thousand points, so scenes/studio.js can spread the work over many frames; use
   them with yield*. Nothing touches the page before it is called, so Node can import the maths.
   A picture is {c: canvas, w, h}, w and h in cells. Lengths are in cells; x right, y down, height towards the eye. */
export const TAU = Math.PI * 2;
export const frac = v => (v % 1 + 1) % 1;   // the part after the point, also below 0
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const soft = (d, w) => Math.exp(-((d / w) ** 2));   // a soft line w wide, d from its middle
export const bell = v => v < 3 && v > -3 ? Math.exp(-v * v) : 0;   // the same round 0 with a width of 1, cut short to be quick
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* A steady random number, 0..1, for three whole numbers; and smooth noise from it. */
export function hash(i, j, s) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y);
  let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/* The same in octaves, each twice as fine and half as strong: clouds, coasts, gas. */
export function cloud(x, y, s, octaves = 5) {
  let v = 0;
  for (let i = 0, a = .5; i < octaves; i++, a /= 2) { v += a * noise(x, y, s + i); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; }
  return v;
}

/* Signed distances, negative inside: a rounded box, a hexagon, and the plain distance to a line from (ax, ay) to (bx, by). smin joins two
   into one soft shape, k wide where they meet. And the height of a part with a slanted edge: 0 outside, top once w in; swell: the same
   with a round, swollen edge. */
export const sdBox = (x, y, hw, hh, r = 0) => {
  const a = Math.abs(x) - hw + r, b = Math.abs(y) - hh + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r;
};
export const sdHex = (x, y, r, a = 0) => {
  const c = Math.cos(a), s = Math.sin(a), u = Math.abs(x * c + y * s), v = Math.abs(y * c - x * s);
  return Math.max(v, u * .866 + v * .5) - r;
};
export const sdSeg = (x, y, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
};
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
export const rise = (d, w, top) => top * clamp(-d / w);
export const swell = (d, w, top) => { const t = clamp(-d / w); return top * Math.sqrt(1 - (1 - t) * (1 - t)); };
/* The distance from a tile's middle line, for the four kinds as motion.js has them unturned; R rounds a bend's corner. */
export function wireD(kind, x, y, R) {
  if (kind === 'I') return Math.abs(x);
  if (kind === 'X') return Math.min(Math.abs(x), Math.abs(y));
  if (kind === 'T') return Math.min(Math.abs(x), x > 0 ? Math.abs(y) : Math.hypot(x, y));
  if (y <= -R) return Math.abs(x);
  if (x >= R) return Math.abs(y);
  return Math.abs(Math.hypot(x - R, y + R) - R);
}

export const canvasOf = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
};
/* For a map's point: its colour, how metallic and how rough. */
export const col = (o, r, g, b, metal, rough) => { o.r = r; o.g = g; o.b = b; o.m = metal; o.ro = rough; };

/* Light of its own, c in bytes, k strong. And how much of a point a part covers, its edge e away (below 0 inside), in a map of res points
   a cell: returns whether it does at all. A theme has its own cover, for the res of its parts. */
export const lampOn = (o, c, k = 1) => { o.er = c[0] / 255 * k; o.eg = c[1] / 255 * k; o.eb = c[2] / 255 * k; };
export const coverAt = usual => (o, e, res = usual) => { o.a = .5 - e * res; return o.a > 0; };

const POINTS = 6000;   // how many points are worked out before a generator yields
const rows = W => Math.max(1, Math.round(POINTS / W));

/* A map of w x h cells at res points a cell. fn(x, y, o) fills in one point: o.h height, o.a cover, o.r/g/b colour (linear, 0..1),
   o.m metal, o.ro roughness, o.p paint (over it, o.pr/pg/pb), o.w how worn, o.er/eg/eb light of its own (a lamp), o.pd distance from the
   wire. Paint then chips off raised edges down to bare steel, and dirt gathers in the corners (dirt: how much, 1 for an old machine). */
export function* makeMap(res, w, h, fn, {dirt = 1} = {}) {
  const W = Math.ceil(w * res), H = Math.ceil(h * res), N = W * H, F = (k = 1) => new Float32Array(N * k), every = rows(W);
  const m = {res, w, h, W, H, h_: F(), a: F(), c: F(3), m: F(), ro: F(), pd: F(), ao: F(), e: F(3)};
  const P = F(), pc = F(3), wear = F(), o = {};
  for (let j = 0, i = 0; j < H; j++) {
    for (let k = 0; k < W; k++, i++) {
      o.h = 0; o.a = 1; o.r = o.g = o.b = .3; o.m = 1; o.ro = .4; o.p = 0; o.w = 1; o.pr = o.pg = o.pb = o.er = o.eg = o.eb = 0; o.pd = 9;
      fn((k + .5 - W / 2) / res, (j + .5 - H / 2) / res, o);
      const t = i * 3;
      m.h_[i] = o.h; m.a[i] = clamp(o.a); m.m[i] = o.m; m.ro[i] = o.ro; m.pd[i] = o.pd; P[i] = o.p; wear[i] = o.w;
      m.c[t] = o.r; m.c[t + 1] = o.g; m.c[t + 2] = o.b; pc[t] = o.pr; pc[t + 1] = o.pg; pc[t + 2] = o.pb; m.e[t] = o.er; m.e[t + 1] = o.eg; m.e[t + 2] = o.eb;
    }
    if (j % every === 0) yield;
  }
  const near = yield* blurred(m.h_, W, H, Math.max(1, Math.round(res * .018))), far = yield* blurred(m.h_, W, H, Math.max(2, Math.round(res * .06)));
  const BARE = [.2, .205, .215], DIRT = [.028, .02, .015];
  for (let j = 0, i = 0; j < H; j++) {
    for (let k = 0; k < W; k++, i++) {
      if (!m.a[i]) continue;
      const x = k / res, y = j / res, t = i * 3, edge = clamp((m.h_[i] - near[i]) * 90), cav = clamp((far[i] - m.h_[i]) * 26), pit = clamp((near[i] - m.h_[i]) * 60);
      m.ao[i] = 1 - .72 * cav - .2 * pit;
      const n1 = noise(x * 6 + 3, y * 6 + 9, 11), n2 = noise(x * 19, y * 19, 12), n3 = noise(x * 47, y * 47, 13);
      if (P[i] > 0) {
        const chip = sstep(.66, .73, wear[i] * (.34 * n1 + .3 * n2 + .16 * n3 + .5 * edge)), p = P[i] * (1 - chip), bare = chip > .01, fade = .8 + .3 * n1;
        for (let q = 0; q < 3; q++) m.c[t + q] = lerp(bare ? BARE[q] : m.c[t + q], pc[t + q] * fade, p);
        m.m[i] = lerp(bare ? 1 : m.m[i], 0, p); m.ro[i] = lerp(m.ro[i], .5, p); m.h_[i] += .0035 * p;
      } else if (edge > .1) for (let q = 0; q < 3; q++) m.c[t + q] = Math.min(1, m.c[t + q] * (1 + .5 * edge));
      const d = clamp(dirt * ((cav * 1.1 + pit * .6) * (.45 + .8 * n2) + .3 * sstep(.62, .85, n1) * n2));
      for (let q = 0; q < 3; q++) m.c[t + q] = lerp(m.c[t + q], DIRT[q], d);
      m.m[i] *= 1 - d; m.ro[i] = lerp(m.ro[i], .85, d);
    }
    if (j % every === 0) yield;
  }
  return m;
}
/* The soft dark a part throws on what lies under it: its own outline, blurred; fade: over how many cells it goes out
   towards the picture's own sides, for a part that reaches them. */
export function* shadowOf(m, dark = .85, fade = 0) {
  const b = yield* blurred(m.a, m.W, m.H, Math.round(m.res * .035)), index = (v, size, most) => Math.min(most - 1, Math.floor((v + size / 2) * m.res));
  return yield* paint(m.res, m.w, m.h, (x, y) => [0, 2, 10, dark * (fade ? sstep(0, fade, Math.min(m.w / 2 - Math.abs(x), m.h / 2 - Math.abs(y))) : 1) * b[index(y, m.h, m.H) * m.W + index(x, m.w, m.W)]]);
}
/* For a tile that lies still while its line turns: make far(x, y), the distance from the line as motion.js has it unturned, the map's
   distance from the wire once that line lies q quarter turns round. Then lamplight() lights the tile by it. */
export function wireAt(m, q, far) {
  for (let j = 0, i = 0; j < m.H; j++) for (let k = 0; k < m.W; k++, i++) {
    let x = (k + .5) / m.res - m.w / 2, y = (j + .5) / m.res - m.h / 2;
    for (let r = 0; r < q; r++) [x, y] = [y, -x];
    m.pd[i] = far(x, y);
  }
}
/* Two passes of a box blur, r points to each side. */
export function* blurred(src, W, H, r) {
  let a = src;
  const k = 1 / (2 * r + 1);
  for (let pass = 0; pass < 2; pass++) {
    const b = new Float32Array(W * H), c = new Float32Array(W * H);
    for (let j = 0; j < H; j++) {
      const o = j * W; let sum = 0;
      for (let i = -r; i <= r; i++) sum += a[o + clamp(i, 0, W - 1)];
      for (let i = 0; i < W; i++) { b[o + i] = sum * k; sum += a[o + Math.min(W - 1, i + r + 1)] - a[o + Math.max(0, i - r)]; }
    }
    yield;
    for (let i = 0; i < W; i++) {
      let sum = 0;
      for (let j = -r; j <= r; j++) sum += b[clamp(j, 0, H - 1) * W + i];
      for (let j = 0; j < H; j++) { c[j * W + i] = sum * k; sum += b[Math.min(H - 1, j + r + 1) * W + i] - b[Math.max(0, j - r) * W + i]; }
    }
    yield;
    a = c;
  }
  return a;
}

/* Linear light to a byte, softly rolling off towards white. */
const CURVE = 16384, CURVE_TO = 8;
let curveOf = null;
export function toByte(v) {
  if (!curveOf) curveOf = Float32Array.from({length: CURVE + 1}, (_, i) => 255 * Math.pow(1 - Math.exp(-i / CURVE * CURVE_TO * 1.55), 1 / 2.2));
  return v <= 0 ? 0 : v < .02 ? 255 * Math.pow(1 - Math.exp(-v * 1.55), 1 / 2.2) : curveOf[Math.min(CURVE, Math.round(v / CURVE_TO * CURVE))];
}
const pictureOf = (W, H, w, h) => { const c = canvasOf(W, H), x = c.getContext('2d'), im = x.createImageData(W, H); return {d: im.data, done() { x.putImageData(im, 0, 0); return {c, w, h}; }}; };

/* The room's light on a map. The picture stays in the map's own frame; q says how many quarter turns it will be drawn at, so the light
   still falls from the top left of the screen. env(rx, ry, ro, out) is what a surface facing that way reflects. flat: lit from straight
   above, for a part that spins. */
export function* shade(m, env, {q = 0, sun = .92, amb = .2, flat = false} = {}) {
  const {W, H, res, h_: h} = m, pic = pictureOf(W, H, m.w, m.h), d = pic.d, out = [0, 0, 0], every = rows(W);
  const lx = flat ? 0 : -.46, ly = flat ? 0 : -.62, lz = flat ? 1 : .64;
  let mx = lx, my = ly;
  for (let k = 0; k < q; k++) [mx, my] = [my, -mx];   // the light, turned back into the map's frame
  const len = Math.hypot(mx, my) || 1, sx = mx / len, sy = my / len, slope = lz / (Math.hypot(lx, ly) || 1);
  for (let j = 0, i = 0; j < H; j++) {
    for (let k = 0; k < W; k++, i++) {
      if (!m.a[i]) continue;
      const h0 = h[i], dx = (h[k < W - 1 ? i + 1 : i] - h[k ? i - 1 : i]) * res / 2, dy = (h[j < H - 1 ? i + W : i] - h[j ? i - W : i]) * res / 2;
      const nz = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      let nx = -dx * nz, ny = -dy * nz, px = (k - W / 2) / res, py = (j - H / 2) / res, sh = 1;
      for (let r = 0; r < q; r++) { let t = nx; nx = -ny; ny = t; t = px; px = -py; py = t; }
      if (!flat) for (let s = 1; s <= 9; s++) {   // how much of the light the higher parts next to it take
        const dist = s * .014, a = Math.round(k + sx * dist * res), b = Math.round(j + sy * dist * res);
        if (a < 0 || b < 0 || a >= W || b >= H) break;
        const over = h[b * W + a] - h0 - dist * slope;
        if (over > 0) sh = Math.min(sh, 1 - clamp(over / .012));
      }
      const dif = Math.max(0, nx * lx + ny * ly + nz * lz) * sun * (.12 + .88 * sh) + amb * (.55 + .45 * nz) * m.ao[i], me = m.m[i], t = i * 3;
      env(2 * nz * nx + px * .3, 2 * nz * ny + py * .42, m.ro[i], out);
      const fr = .04 + .3 * (1 - nz) ** 3, occ = m.ao[i] * (.4 + .6 * sh);
      for (let r = 0; r < 3; r++) { const al = m.c[t + r]; d[i * 4 + r] = toByte(al * (1 - me) * dif + (me * al + (1 - me) * fr) * out[r] * occ + al * me * dif * .22 + m.e[t + r]); }
      d[i * 4 + 3] = m.a[i] * 255;
    }
    if (j % every === 0) yield;
  }
  return pic.done();
}
/* A map's picture under the same light for each quarter turn: `name:0` to `name:3`. */
export function* quarters(pics, name, m, env) { for (let q = 0; q < 4; q++) pics[`${name}:${q}`] = yield* shade(m, env, {q}); }

/* The same surface lit only by its own wire (or by a point, `at`), to be added on top as the light arrives. up: how high the light
   sits; reach: how far it carries; hot: the colour of the glowing wire itself, wide to each side. */
export function* lamplight(m, col, {at = null, up = .1, reach = .13, power = 1.6, hot = null, wide = .045} = {}) {
  const {W, H, res, h_: h, pd} = m, pic = pictureOf(W, H, m.w, m.h), d = pic.d, every = rows(W);
  for (let j = 0, i = 0; j < H; j++) {
    for (let k = 0; k < W; k++, i++) {
      if (!m.a[i]) continue;
      let vx, vy, dist;
      if (at) { vx = at[0] - (k - W / 2) / res; vy = at[1] - (j - H / 2) / res; dist = Math.hypot(vx, vy); }
      else {
        const s = 2, l = pd[k >= s ? i - s : i], r = pd[k < W - s ? i + s : i], u = pd[j >= s ? i - s * W : i], b = pd[j < H - s ? i + s * W : i], g = Math.hypot(r - l, b - u) || 1;
        dist = pd[i]; vx = -(r - l) / g * dist; vy = -(b - u) / g * dist;
      }
      const dx = (h[k < W - 1 ? i + 1 : i] - h[k ? i - 1 : i]) * res / 2, dy = (h[j < H - 1 ? i + W : i] - h[j ? i - W : i]) * res / 2, nz = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const vz = Math.max(.02, up + .1 - h[i]), L = Math.hypot(vx, vy, vz), nx = -dx * nz, ny = -dy * nz, nd = Math.max(0, (nx * vx + ny * vy + nz * vz) / L);
      const spec = Math.max(0, (2 * nz * nx * vx + 2 * nz * ny * vy + (2 * nz * nz - 1) * vz) / L) ** (4 + 22 * (1 - m.ro[i]));
      const fall = power / (1 + (dist / reach) ** 2), me = m.m[i], t = i * 3, glow = hot ? 1 - sstep(wide * .4, wide * 1.3, dist) : 0;
      for (let r = 0; r < 3; r++) {
        const al = m.c[t + r];
        d[i * 4 + r] = toByte((al * (1 - me) * nd * 1.5 + (me * al + (1 - me) * .05) * (spec * 2.6 + nd * .5)) * fall * m.ao[i] * col[r] + (hot ? glow * hot[r] : 0));
      }
      d[i * 4 + 3] = m.a[i] * 255;
    }
    if (j % every === 0) yield;
  }
  return pic.done();
}

/* A picture point by point, not lit: f(x, y) -> [r, g, b, a], 0..255 and 0..1. */
export function* paint(res, w, h, f) {
  const W = Math.ceil(w * res), H = Math.ceil(h * res), pic = pictureOf(W, H, w, h), d = pic.d, every = rows(W);
  for (let j = 0, i = 0; j < H; j++) {
    for (let k = 0; k < W; k++, i += 4) { const p = f((k + .5 - W / 2) / res, (j + .5 - H / 2) / res); d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = clamp(p[3]) * 255; }
    if (j % every === 0) yield;
  }
  return pic.done();
}

/* Words or signs as a mask to read in a map: 0..1 at (x, y), over w x h cells. */
export function stencil(w, h, draw, res = 260) {
  const c = canvasOf(w * res, h * res), x = c.getContext('2d', {willReadFrequently: true});
  x.scale(res, res); x.translate(w / 2, h / 2); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  draw(x);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  return (px, py) => { const i = Math.floor((px + w / 2) * res), j = Math.floor((py + h / 2) * res); return i < 0 || j < 0 || i >= c.width || j >= c.height ? 0 : d[(j * c.width + i) * 4 + 3] / 255; };
}

/* A copy of canvas p in another hue, a CSS colour laid on by `much`; what p leaves clear stays clear. by: 'color' takes its hue and how
   strong it is, 'hue' the hue alone. */
export function tint(p, colour, much, by = 'color') {
  const c = canvasOf(p.width, p.height), x = c.getContext('2d');
  x.drawImage(p, 0, 0);
  x.globalCompositeOperation = by; x.globalAlpha = much; x.fillStyle = colour; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-in'; x.globalAlpha = 1; x.drawImage(p, 0, 0);
  return c;
}

/* A picture's canvas drawn at x, y of g as w x h points, shrunk in halves first so that fine detail stays clean. */
export function shrinkInto(g, c, x, y, w, h) {
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  while (c.width > w * 2) {
    const t = canvasOf(c.width / 2, c.height / 2), q = t.getContext('2d');
    q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, t.width, t.height);
    c = t;
  }
  g.drawImage(c, x, y, w, h);
}

/* A canvas without a sharp edge anywhere: shrunk in halves until `blur` times smaller, and back up until `keep` times smaller. */
export function softened(c, blur, keep = 1) {
  const scaled = (from, w, h) => { const t = canvasOf(w, h), g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, t.width, t.height); return t; };
  let s = c;
  for (let k = 2; k <= blur; k *= 2) s = scaled(s, c.width / k, c.height / k);
  for (let k = blur / 2; k >= keep; k /= 2) s = scaled(s, c.width / k, c.height / k);
  return s;
}

/* A canvas put out of focus, twice as large: the mean of copies laid over each other, up to spread points apart. */
export function defocus(c, copies, spread) {
  const w = c.width * 2, h = c.height * 2, out = canvasOf(w, h), g = out.getContext('2d');
  g.imageSmoothingQuality = 'high';
  for (let k = 0; k < copies; k++) { const a = k * 2.4, d = spread * Math.sqrt(k / (copies - 1)); g.globalAlpha = 1 / (k + 1); g.drawImage(c, Math.cos(a) * d - 2, Math.sin(a) * d - 2, w + 4, h + 4); }
  return out;
}
/* A large, slow change of light to lay over a case and its w x h cells of tiles, so they do not all shine alike: the outline of the
   case's picture, filled. from, to: where the light changes, in cells from the middle; stops: [[0..1, a CSS colour], …]. */
export function wash(pic, w, h, from, to, stops) {
  const o = canvasOf(pic.c.width, pic.c.height), g = o.getContext('2d'), u = pic.c.width / pic.w;
  g.drawImage(pic.c, 0, 0);
  g.fillRect((pic.w - w) / 2 * u - 2, (pic.h - h) / 2 * u - 2, w * u + 4, h * u + 4);
  g.globalCompositeOperation = 'source-in'; g.translate(o.width / 2, o.height / 2); g.scale(u, u);
  const f = g.createLinearGradient(...from, ...to);
  for (const [at, colour] of stops) f.addColorStop(at, colour);
  g.fillStyle = f; g.fillRect(-pic.w / 2, -pic.h / 2, pic.w, pic.h);
  return {c: o, w: pic.w, h: pic.h};
}
