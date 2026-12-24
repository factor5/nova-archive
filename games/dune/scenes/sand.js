/* Spice Run: the sand (README 10.7, group M), painted once per level with gradients into a canvas (the world shows it as an image and
   tints it with the light, scenes/light.js), in place of a flat colour and dune lines: open flats, low swells lit from the top left
   with lit and shaded sides, patches of lighter and darker sand (76, style C of the author's prototype), darker toward the edges
   where worms surface (83), a fine grain, and the small details (80): bones, half-buried machinery and dry plants, faint and soft,
   placed at random from the run's seed as the rocks are, never shaped or coloured like spice, the flask, the device or rock. The
   wind's ripples (77) are a separate tile (rippleTile) the world moves with the wind, never drawn lines. The moonlight (88, 87) is
   a layer of its own, painted with the sand (paintSand's moon): pale light on the swells' lit crests and faint, still glints, which
   the world lays over the sand as night falls.
   sandDetails() and sandGlints() are pure; the painters need a Canvas 2D context (document only to make scratch canvases). */
import {COL, looks, mix} from './look.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const f = clamp((x - a) / (b - a)); return f * f * (3 - 2 * f); };
const rgba = (c, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;

/* Value noise and its sum over octaves, from a seed: smooth, so the sand has no hard steps (spice's dust uses it too). */
function hash(i, j, s) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function vnoise(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s, o) {
  let t = 0, a = 0.5, f = 1, n = 0;
  for (let k = 0; k < o; k++) { t += a * vnoise(x * f, y * f, s + k * 17); n += a; a *= 0.5; f *= 2; }
  return t / n;
}

/* A seed for the level's sand from the run's seed, apart from the rocks' and the worms' looks. */
const levelSeed = (seed, level, salt) => (seed ^ Math.imul(level + 1, 0x27D4EB2F) ^ salt) >>> 0;

/* The level's details on a w x h field: [{x, y, kind ('bones', 'machine' or 'plant'), a (turn), s (size), seed}], never on or
   right next to a rock. The same run's seed, level, rocks and field always give the same details; a few more deeper in, and more
   of them bones. L: the look values (tuning.js). */
export function sandDetails(seed, level, rocks, w, h, L) {
  const R = looks(levelSeed(seed, level, 0x5bd1e995)), rnd = (a, b) => a + R() * (b - a), out = [];
  const [lo, hi] = L.sandDetails, n = lo + Math.floor(R() * (hi - lo + 1)) + Math.floor(level / 4);
  for (let tries = 0; out.length < n && tries < 300; tries++) {
    const x = rnd(20, w - 20), y = rnd(30, h - 20), u = R(), a = rnd(0, TAU), s = rnd(0.8, 1.3), ds = Math.floor(R() * 1e9);
    if (rocks.some(o => Math.hypot(o.x - x, o.y - y) < o.r + 22)) continue;
    out.push({x, y, kind: u < 0.25 + 0.015 * level ? 'bones' : u < 0.6 ? 'machine' : 'plant', a, s, seed: ds});
  }
  return out;
}

/* The level's glints on the night sand (87), in place of stars: [{x, y, s (size)}], never on a rock. The same run's seed, level,
   rocks and field always give the same glints. L: the look values (tuning.js). */
export function sandGlints(seed, level, rocks, w, h, L) {
  const R = looks(levelSeed(seed, level, 0x1b873593)), out = [];
  for (let tries = 0; out.length < L.glints && tries < L.glints * 4; tries++) {
    const x = 4 + R() * (w - 8), y = 4 + R() * (h - 8), sz = 0.6 + R() * 0.7;
    if (!rocks.some(o => Math.hypot(o.x - x, o.y - y) < o.r + 4)) out.push({x, y, s: sz});
  }
  return out;
}

/* A scratch canvas of w x h pixels. */
function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
}

// the light at the top left, a little above the sand: what lights the swells' slopes
const SUN = (() => { const v = [-0.55, -0.7, 0.45], n = Math.hypot(...v); return v.map(c => c / n); })();

/* Paint the level's sand into ctx (a canvas of (w + 2m) * k by (h + 2m) * k pixels: the w x h field and a margin m round it, k
   pixels a unit), in its day colours pal (light.js sandPalette); the light's tint is the world's. details: sandDetails(). moon: a
   second canvas of the same size for the moonlight, see-through but for the crests that catch it and the glints (sandGlints()). */
export function paintSand(ctx, {w, h, m, k, pal, seed, level, details, moon, glints, L}) {
  const s0 = levelSeed(seed, level, 0x68e31da4), cell = 2, gw = Math.ceil((w + 2 * m) / cell) + 3, gh = Math.ceil((h + 2 * m) / cell) + 3;
  // the swells: a gentle height field; the patches: broad lighter and darker areas
  const height = (x, y) => 7 * fbm(x / 170, y / 170, s0, 3) + 1.6 * fbm(x / 26, y / 26, s0 + 4, 2);
  const Hf = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) Hf[j * gw + i] = height((i - 1) * cell - m, (j - 1) * cell - m);
  const small = canvas(gw - 2, gh - 2), sx = small.getContext('2d'), im = sx.createImageData(gw - 2, gh - 2), cm = moon ? sx.createImageData(gw - 2, gh - 2) : null;
  const c3 = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255], B = c3(pal.base), Li = c3(pal.lit), Sh = c3(pal.shade);
  const lerp = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  for (let j = 1; j < gh - 1; j++) for (let i = 1; i < gw - 1; i++) {
    const dx = (Hf[j * gw + i + 1] - Hf[j * gw + i - 1]) / (2 * cell), dy = (Hf[(j + 1) * gw + i] - Hf[(j - 1) * gw + i]) / (2 * cell);
    const d = (-dx * SUN[0] - dy * SUN[1] + SUN[2]) / Math.hypot(dx, dy, 1), v = clamp(0.5 + (d - SUN[2]) * L.sandRelief, 0.12, 1);
    const X = (i - 1) * cell - m, Y = (j - 1) * cell - m, p = fbm(X / 70, Y / 70, s0 + 11, 3);
    let col = v < 0.5 ? lerp(Sh, B, v / 0.5) : lerp(B, Li, (v - 0.5) / 0.5);
    col = p > 0.5 ? lerp(col, Li, (p - 0.5) * 0.9) : lerp(col, Sh, (0.5 - p) * 0.7);
    // darker toward the left, right and bottom edges, where worms surface (83)
    const edge = 1 - L.sandEdge * smooth(L.sandEdgeIn, 0, Math.min(X, w - X, h - Y));
    const o = ((j - 1) * (gw - 2) + (i - 1)) * 4;
    im.data[o] = col[0] * edge; im.data[o + 1] = col[1] * edge; im.data[o + 2] = col[2] * edge; im.data[o + 3] = 255;
    // the moonlight on the crests: the most lit slopes, fading in softly (88)
    if (cm) {
      cm.data[o] = (COL.moon >> 16) & 255; cm.data[o + 1] = (COL.moon >> 8) & 255; cm.data[o + 2] = COL.moon & 255;
      cm.data[o + 3] = 255 * L.moonCrestA * smooth(L.moonCrest, 1, v);
    }
  }
  if (moon) paintMoon(moon, cm, glints, {w, h, m, k, cell, gw, gh}, L);
  sx.putImageData(im, 0, 0);
  ctx.save();
  ctx.setTransform(k, 0, 0, k, k * m, k * m);   // world units from here, the field's top left at 0, 0
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, -m - cell / 2, -m - cell / 2, (gw - 2) * cell, (gh - 2) * cell);
  // a fine grain at the texture's own pixels
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = L.sandGrain;
  ctx.fillStyle = ctx.createPattern(grainTile(), 'repeat');
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
  paintDetails(ctx, details, pal, {w, h, m, k});
}

/* The moonlight's layer: the crests' light (cm, one value a cell of the sand's grid) scaled up smooth, then the glints, each a
   small soft point of cool light. */
function paintMoon(ctx, cm, glints, {w, h, m, k, cell, gw, gh}, L) {
  const small = canvas(gw - 2, gh - 2);
  small.getContext('2d').putImageData(cm, 0, 0);
  ctx.save();
  ctx.setTransform(k, 0, 0, k, k * m, k * m);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, -m - cell / 2, -m - cell / 2, (gw - 2) * cell, (gh - 2) * cell);
  for (const p of glints) {
    const r = 2.6 * p.s, g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, rgba(COL.glint, L.glintA)); g.addColorStop(0.3, rgba(COL.moon, L.glintA / 3)); g.addColorStop(1, rgba(COL.moon, 0));
    ctx.fillStyle = g; ctx.fillRect(p.x - r, p.y - r, 2 * r, 2 * r);
  }
  ctx.restore();
}

let grain = null;
/* Fine grain: a tile of grey noise, laid over the sand (overlay). */
function grainTile() {
  if (grain) return grain;
  const c = canvas(128, 128), x = c.getContext('2d'), d = x.createImageData(128, 128), R = looks(7);
  for (let i = 0; i < d.data.length; i += 4) { const v = 104 + R() * 48; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0);
  return (grain = c);
}

/* The details (80), painted at a third of the sand's resolution and scaled up, so they lie soft in it: bones a little paler than
   the sand, the machinery (a rusty block half under drifted sand) and the plants (thin curved stems from one root, leaning one
   way) darker. */
function paintDetails(ctx, details, pal, {w, h, m, k}) {
  const q = Math.max(0.5, k / 3.2), c = canvas((w + 2 * m) * q, (h + 2 * m) * q), x = c.getContext('2d');
  x.setTransform(q, 0, 0, q, q * m, q * m);
  x.lineCap = x.lineJoin = 'round';
  const bone = rgba(mix(pal.lit, COL.bone, 0.4), 0.3), stem = rgba(mix(pal.shade, COL.stem, 0.5), 0.5);
  for (const d of details) {
    const R = looks(d.seed), rnd = (a, b) => a + R() * (b - a);
    x.save(); x.translate(d.x, d.y); x.rotate(d.a); x.scale(d.s, d.s);
    if (d.kind === 'bones') {
      x.strokeStyle = bone; x.fillStyle = bone; x.lineWidth = 2;
      x.beginPath(); x.moveTo(-12, 0); x.quadraticCurveTo(0, -2, 12, 0); x.stroke();
      for (let r = -2; r <= 2; r++) for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(r * 4, -0.5); x.quadraticCurveTo(r * 4 + 2, sg * 5, r * 4 - 1, sg * rnd(7, 9)); x.stroke(); }
      x.beginPath(); x.ellipse(15, 0, 3.5, 2.6, 0, 0, TAU); x.fill();
    } else if (d.kind === 'machine') {
      const g = x.createLinearGradient(-8, -6, 8, 6); g.addColorStop(0, rgba(COL.rust, 0.5)); g.addColorStop(1, rgba(COL.rustShade, 0.5));
      x.fillStyle = g; x.beginPath(); x.rect(-9, -5, 18, 10); x.fill();
      x.fillStyle = rgba(COL.bolt, 0.45); x.beginPath(); x.arc(4, -1, 2.5, 0, TAU); x.fill();
      // sand drifted over one end
      const s = x.createRadialGradient(-6, 4, 0, -6, 4, 12); s.addColorStop(0, rgba(pal.lit, 0.95)); s.addColorStop(0.6, rgba(pal.base, 0.6)); s.addColorStop(1, rgba(pal.base, 0));
      x.fillStyle = s; x.fillRect(-20, -10, 30, 25);
    } else {
      x.strokeStyle = stem; x.lineWidth = 1.1;
      const lean = rnd(-0.6, 0.6);
      for (let r = 0; r < 7; r++) {
        const a = -Math.PI / 2 + lean + (r - 3) * 0.32 + rnd(-0.1, 0.1), l = rnd(4, 7.5);
        x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(Math.cos(a) * l * 0.5, Math.sin(a) * l * 0.5, Math.cos(a + lean * 0.6) * l, Math.sin(a + lean * 0.6) * l); x.stroke();
      }
    }
    x.restore();
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(c, 0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

/* The wind's ripples (77): a tile of soft ripple shading, its crests a little lighter (lit) and its troughs a little darker
   (shade), see-through elsewhere, k pixels a unit; RIPPLE gives its size in units as painted, and the scale the world lays it
   over the sand at (half: fine ripples, as in the prototype), moving it with the wind. */
export const RIPPLE = {w: 120, h: 48, scale: 0.5};
export function paintRipples(ctx, k, pal, L) {
  const W = ctx.canvas.width, H = ctx.canvas.height, d = ctx.createImageData(W, H), lit = pal.lit, sh = pal.shade;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const X = i / k, Y = j / k, warp = 0.55 * Math.sin(TAU * X / RIPPLE.w) + 0.3 * Math.sin(TAU * 2 * X / RIPPLE.w + 1.3);
    const ph = TAU * (Y / 8 + warp), v = (Math.sin(ph) + 0.35 * Math.sin(2 * ph + 0.6)) / 1.35, c = v > 0 ? lit : sh, o = (j * W + i) * 4;
    d.data[o] = (c >> 16) & 255; d.data[o + 1] = (c >> 8) & 255; d.data[o + 2] = c & 255; d.data[o + 3] = Math.round(255 * L.sandRipples * Math.abs(v));
  }
  ctx.putImageData(d, 0, 0);
}
