/* PROTOTYPE, throwaway (round 2, ROUND-2.md). Everything the themes share: the bake kit (height map -> lit picture), the real rules'
   glue, the tiles' mechanical motion, the live line's light, sparks, the switch. A theme never touches the rules.

   A theme is THEMES.<id> = {
     name, css           its frame (CSS on .th-<id>)
     bend                radius of a bent line's corner, in cells
     motion              {up, turn, down}: seconds to lift, to turn a quarter, to drop
     *bake(kit)          a generator: bakes its pictures into `this.pic`, one yield per step (the loading bar moves)
     *fit(view)          a generator: what depends on the screen or the grid's size, into `this.fitted`
     ground(g, view)     behind everything
     still(g, view)      what only changes when a tile leaves or lands or a coupling moves: chassis, resting tiles, couplings (kept in
                         one picture; everything round a tile that is `busy` belongs in live)
     live(g, view)       every frame: light, ICE, moving tiles, start and finish
     hud(g, view)
     landed(cell, view), joined, cracked, burned, crept, broke: moments, mostly sparks }
   Lengths in a baked picture are in cells; x right, y down, height towards the eye. */
const TAU = Math.PI * 2, T = TUNE, sec = SIM.seconds, {DIRS, rotN} = GRID, THEMES = {};
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`, $ = id => document.getElementById(id);
function hash(i, j, s) { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 982451653)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

/* ================= the bake kit ================= */
/* Signed distance to a rounded box, negative inside; and to a capsule. */
const sdBox = (x, y, hw, hh, r = 0) => { const a = Math.abs(x) - hw + r, b = Math.abs(y) - hh + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
const sdSeg = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };
const sdHex = (x, y, r, a = 0) => { const c = Math.cos(a), s = Math.sin(a), u = Math.abs(x * c + y * s), v = Math.abs(y * c - x * s); return Math.max(v, u * .866 + v * .5) - r; };
/* Height of a part with a slanted edge: 0 outside, `top` once `w` inside. */
const rise = (d, w, top) => top * clamp(-d / w);
/* Distance from a tile's middle line. Canonical tiles: 'I' north-south, 'L' north-east, 'T' north-east-south. */
function wireD(kind, x, y, R) {
  if (kind === 'I') return Math.abs(x);
  if (kind === 'T') return Math.min(Math.abs(x), x > 0 ? Math.abs(y) : Math.hypot(x, y));
  if (y <= -R) return Math.abs(x);
  if (x >= R) return Math.abs(y);
  return Math.abs(Math.hypot(x - R, y + R) - R);
}
/* A map of w x h cells at `res` pixels a cell. fn(x, y, o) fills in one point: o.h height, o.a cover, o.r/g/b colour (linear, 0..1),
   o.m metal, o.ro roughness, o.p paint (over it, o.pr/pg/pb), o.w how worn, o.er/eg/eb own light, o.pd distance from the wire.
   Paint then chips off raised edges down to bright steel, and dirt gathers in the corners. */
function makeMap(res, w, h, fn, {dirt = 1} = {}) {
  const W = Math.ceil(w * res), H = Math.ceil(h * res), N = W * H, F = () => new Float32Array(N);
  const m = {res, w, h, W, H, h_: F(), a: F(), c: new Float32Array(N * 3), m: F(), ro: F(), e: new Float32Array(N * 3), pd: F(), ao: F()};
  const P = F(), pc = new Float32Array(N * 3), wear = F(), o = {};
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i++) {
    o.h = 0; o.a = 1; o.r = o.g = o.b = .3; o.m = 1; o.ro = .4; o.p = 0; o.w = 1; o.er = o.eg = o.eb = 0; o.pd = 9;
    fn((k + .5 - W / 2) / res, (j + .5 - H / 2) / res, o);
    m.h_[i] = o.h; m.a[i] = clamp(o.a); m.m[i] = o.m; m.ro[i] = o.ro; m.pd[i] = o.pd; P[i] = o.p; wear[i] = o.w;
    const t = i * 3; m.c[t] = o.r; m.c[t + 1] = o.g; m.c[t + 2] = o.b; m.e[t] = o.er; m.e[t + 1] = o.eg; m.e[t + 2] = o.eb; pc[t] = o.pr; pc[t + 1] = o.pg; pc[t + 2] = o.pb;
  }
  const near = blurred(m.h_, W, H, Math.max(1, Math.round(res * .018))), far = blurred(m.h_, W, H, Math.max(2, Math.round(res * .06)));
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i++) {
    if (!m.a[i]) continue;
    const x = k / res, y = j / res, t = i * 3, edge = clamp((m.h_[i] - near[i]) * 90), cav = clamp((far[i] - m.h_[i]) * 26), pit = clamp((near[i] - m.h_[i]) * 60);
    m.ao[i] = 1 - .72 * cav - .2 * pit;
    const n1 = noise(x * 6 + 3, y * 6 + 9, 11), n2 = noise(x * 19, y * 19, 12), n3 = noise(x * 47, y * 47, 13);
    if (P[i] > 0) {
      const chip = sstep(.66, .73, wear[i] * (.34 * n1 + .3 * n2 + .16 * n3 + .5 * edge)), p = P[i] * (1 - chip), fade = .8 + .3 * n1;
      for (let q = 0; q < 3; q++) m.c[t + q] = lerp(chip > .01 ? [.2, .205, .215][q] : m.c[t + q], pc[t + q] * fade, p);
      m.m[i] = lerp(chip > .01 ? 1 : m.m[i], 0, p); m.ro[i] = lerp(m.ro[i], .5, p); m.h_[i] += .0035 * p;
    } else if (edge > .1) for (let q = 0; q < 3; q++) m.c[t + q] = Math.min(1, m.c[t + q] * (1 + .5 * edge));
    const d = clamp(dirt * (cav * 1.1 + pit * .6) * (.45 + .8 * n2) + dirt * .3 * sstep(.62, .85, n1) * n2);
    m.c[t] = lerp(m.c[t], .028, d); m.c[t + 1] = lerp(m.c[t + 1], .02, d); m.c[t + 2] = lerp(m.c[t + 2], .015, d); m.m[i] *= 1 - d; m.ro[i] = lerp(m.ro[i], .85, d);
  }
  return m;
}
function blurred(src, W, H, r) {
  let a = src;
  for (let pass = 0; pass < 2; pass++) {
    const b = new Float32Array(W * H), c = new Float32Array(W * H), k = 1 / (2 * r + 1);
    for (let j = 0; j < H; j++) { let sum = 0; const o = j * W; for (let i = -r; i <= r; i++) sum += a[o + clamp(i, 0, W - 1)]; for (let i = 0; i < W; i++) { b[o + i] = sum * k; sum += a[o + Math.min(W - 1, i + r + 1)] - a[o + Math.max(0, i - r)]; } }
    for (let i = 0; i < W; i++) { let sum = 0; for (let j = -r; j <= r; j++) sum += b[clamp(j, 0, H - 1) * W + i]; for (let j = 0; j < H; j++) { c[j * W + i] = sum * k; sum += b[Math.min(H - 1, j + r + 1) * W + i] - b[Math.max(0, j - r) * W + i]; } }
    a = c;
  }
  return a;
}
const toByte = v => 255 * Math.pow(clamp(1 - Math.exp(-v * 1.55)), 1 / 2.2);
/* The room's light on a map. The picture stays in the map's own frame; `q` says how many quarter turns it will be drawn at, so the
   light still falls from the top left of the screen. env(rx, ry, ro, out) is what a surface facing that way reflects. */
function shade(m, env, {q = 0, sun = .92, amb = .2, flat = false} = {}) {
  const {W, H, res, h_: h} = m, c = canvasOf(W, H), x = c.getContext('2d'), im = x.createImageData(W, H), d = im.data, out = [0, 0, 0];
  let lx = -.46, ly = -.62, lz = .64; if (flat) { lx = ly = 0; lz = 1; }
  let mx = lx, my = ly; for (let k = 0; k < q; k++) [mx, my] = [my, -mx];   // the light, turned back into the map's frame
  const len = Math.hypot(mx, my) || 1, sx = mx / len, sy = my / len, slope = lz / (Math.hypot(lx, ly) || 1);
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i++) {
    if (!m.a[i]) continue;
    const h0 = h[i], dx = (h[k < W - 1 ? i + 1 : i] - h[k ? i - 1 : i]) * res / 2, dy = (h[j < H - 1 ? i + W : i] - h[j ? i - W : i]) * res / 2;
    const nl = 1 / Math.sqrt(dx * dx + dy * dy + 1), lnx = -dx * nl, lny = -dy * nl;
    let nx = lnx, ny = lny, px = (k - W / 2) / res, py = (j - H / 2) / res;
    for (let r = 0; r < q; r++) { [nx, ny] = [-ny, nx]; [px, py] = [-py, px]; }
    let sh = 1;
    if (!flat) for (let s = 1; s <= 9; s++) {
      const dist = s * .014, a = Math.round(k + sx * dist * res), b = Math.round(j + sy * dist * res);
      if (a < 0 || b < 0 || a >= W || b >= H) break;
      const over = h[b * W + a] - h0 - dist * slope; if (over > 0) sh = Math.min(sh, 1 - clamp(over / .012));
    }
    const dif = Math.max(0, nx * lx + ny * ly + nl * lz) * sun * (.12 + .88 * sh) + amb * (.55 + .45 * nl) * m.ao[i], me = m.m[i], t = i * 3;
    env(2 * nl * nx + px * .3, 2 * nl * ny + py * .42, m.ro[i], out);
    const fr = .04 + .3 * (1 - nl) ** 3, occ = m.ao[i] * (.4 + .6 * sh);
    for (let r = 0; r < 3; r++) {
      const al = m.c[t + r];
      d[i * 4 + r] = toByte(al * (1 - me) * dif + (me * al + (1 - me) * fr) * out[r] * occ + al * me * dif * .22 + m.e[t + r]);
    }
    d[i * 4 + 3] = m.a[i] * 255;
  }
  x.putImageData(im, 0, 0);
  return {c, w: m.w, h: m.h};
}
/* The same surface lit only by its own wire (or by a point, `at`), to be added on top as the light arrives. */
function lamplight(m, col, {at = null, up = .1, reach = .13, power = 1.6, hot = null, wide = .045, below = 9} = {}) {
  const {W, H, res, h_: h, pd} = m, c = canvasOf(W, H), x = c.getContext('2d'), im = x.createImageData(W, H), d = im.data;
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i++) {
    if (!m.a[i]) continue;
    let vx, vy, dist;
    if (at) { vx = at[0] - (k - W / 2) / res; vy = at[1] - (j - H / 2) / res; dist = Math.hypot(vx, vy); }
    else { const s = 2, l = pd[k >= s ? i - s : i], r = pd[k < W - s ? i + s : i], u = pd[j >= s ? i - s * W : i], b = pd[j < H - s ? i + s * W : i]; dist = pd[i]; const g0 = Math.hypot(r - l, b - u) || 1; vx = -(r - l) / g0 * dist; vy = -(b - u) / g0 * dist; }
    const dx = (h[k < W - 1 ? i + 1 : i] - h[k ? i - 1 : i]) * res / 2, dy = (h[j < H - 1 ? i + W : i] - h[j ? i - W : i]) * res / 2, nz = 1 / Math.sqrt(dx * dx + dy * dy + 1);
    const vz = Math.max(.02, up + .1 - h[i]), L = Math.hypot(vx, vy, vz), nx = -dx * nz, ny = -dy * nz, nd = Math.max(0, (nx * vx + ny * vy + nz * vz) / L);
    const spec = Math.max(0, (2 * nz * nx * vx + 2 * nz * ny * vy + (2 * nz * nz - 1) * vz) / L) ** (4 + 22 * (1 - m.ro[i])), fall = power / (1 + (dist / reach) ** 2) * sstep(below, below * .6, dist), me = m.m[i], t = i * 3;
    const glow = hot ? 1 - sstep(wide * .4, wide * 1.3, dist) : 0;
    for (let r = 0; r < 3; r++) { const al = m.c[t + r]; d[i * 4 + r] = toByte((al * (1 - me) * nd * 1.5 + (me * al + (1 - me) * .05) * (spec * 2.6 + nd * .5)) * fall * m.ao[i] * col[r] + (hot ? glow * hot[r] : 0)); }
    d[i * 4 + 3] = m.a[i] * 255;
  }
  x.putImageData(im, 0, 0);
  return {c, w: m.w, h: m.h};
}
/* A picture point by point, not lit: f(x, y) -> [r, g, b, a], 0..255 and 0..1. */
function paint(res, w, h, f) {
  const W = Math.ceil(w * res), H = Math.ceil(h * res), c = canvasOf(W, H), x = c.getContext('2d'), im = x.createImageData(W, H);
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) { const p = f((k + .5 - W / 2) / res, (j + .5 - H / 2) / res); im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = clamp(p[3]) * 255; }
  x.putImageData(im, 0, 0);
  return {c, w, h};
}
/* Words or signs as a mask to read in a map: 0..1 at (x, y), over w x h cells. */
function stencil(w, h, draw, res = 260) {
  const c = canvasOf(w * res, h * res), x = c.getContext('2d', {willReadFrequently: true}); x.scale(res, res); x.translate(w / 2, h / 2); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; draw(x);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  return (px, py) => { const i = Math.floor((px + w / 2) * res), j = Math.floor((py + h / 2) * res); return i < 0 || j < 0 || i >= c.width || j >= c.height ? 0 : d[(j * c.width + i) * 4 + 3] / 255; };
}
/* A round soft glow, painted once per colour and stretched to size. */
const glows = new Map();
function glow(g, x, y, r, c, a = 1, ry = r) {
  if (a <= .003 || r <= 0) return;
  const k = c.join(); let p = glows.get(k);
  if (!p) { p = canvasOf(128, 128); const q = p.getContext('2d'), im = q.createImageData(128, 128); for (let j = 0, i = 0; j < 128; j++) for (let l = 0; l < 128; l++, i += 4) { const d = Math.hypot(l - 63.5, j - 63.5) / 63; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = d < 1 ? 255 * (1 - d * d) ** 2.4 + Math.random() - .5 : 0; } q.putImageData(im, 0, 0); glows.set(k, p); }
  g.globalAlpha = Math.min(1, a); g.drawImage(p, x - r, y - ry, 2 * r, 2 * ry); g.globalAlpha = 1;
}
/* A baked picture at the size it is shown, shrunk in halves so fine detail stays clean. */
const sized = new Map();
function sizedTo(p, px) {
  const k = p.id || (p.id = ++sizedTo.n), key = k + ':' + px; let c = sized.get(key);
  if (c) return c;
  const w = Math.max(1, Math.round(p.w * px)), h = Math.max(1, Math.round(p.h * px)); let s = p.c;
  while (s.width > w * 2) { const t = canvasOf(s.width / 2, s.height / 2), x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, t.width, t.height); s = t; }
  c = canvasOf(w, h); const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, w, h);
  sized.set(key, c); return c;
}
sizedTo.n = 0;
/* Draw a picture with its middle at (x, y) CSS pixels, at `cs` a cell. */
function put(g, p, x, y, cs, {a = 1, rot = 0, scale = 1, add = false} = {}) {
  if (a <= .003) return;
  const c = sizedTo(p, cs * D);
  g.save(); g.globalAlpha *= Math.min(1, a); if (add) g.globalCompositeOperation = 'lighter';
  if (!rot && scale === 1) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, Math.round(x * D - c.width / 2), Math.round(y * D - c.height / 2)); }
  else { g.translate(x, y); g.rotate(rot); g.scale(scale / D, scale / D); g.drawImage(c, -c.width / 2, -c.height / 2); }
  g.restore();
}

/* ================= the run: the glue of game.js, without the engine ================= */
const q = new URLSearchParams(location.search), IDS = Object.keys(THEME_LIST);
const ui = {v: IDS.includes(q.get('theme')) ? q.get('theme') : IDS[0], still: q.has('still') ? q.get('still') === '1' : matchMedia('(prefers-reduced-motion: reduce)').matches,
  pace: Number(q.get('pace')) || 1, line: q.get('line') || '', seed: Number(q.get('seed')) || 7};
const cv = $('gCanvas'), g = cv.getContext('2d', {alpha: false});
let W = 0, H = 0, D = 1, s, acc = 0, now = 0, words = '', theme = null, ready = false;
let armedAt = -9, crackedAt = -99, lostAt = -99, demo = [];
const act = a => { if (!SIM.canDo(s, a)) return false; const r = SIM.step(s, a); s = r.state; for (const e of r.events) heard(e); return true; };
function toGrid(n) {
  s = SIM.newRun(ui.seed);
  if (n > 1) {   // the rules start any grid from the card of the one before
    s.grid.number = n - 1; s.mode = 'card'; s.modeTicks = 1e6; s.breakers = T.breakersMax;
    s.card = {added: 0, gained: 0, news: [], line: 0, ticks: 1e9, endedBy: null}; act({type: 'goOn'});
  } else fresh();
}
function heard(e) {
  if (e.type === 'gridStarted') fresh();
  if (e.type === 'turned') { tiles[e.cell].owed++; relight(); }
  if (e.type === 'crept') { tiles[e.cell].lockAt = now; theme.crept?.(e.cell, view()); }
  if (e.type === 'broke') { tiles[e.cell].brokeAt = now; theme.broke?.(e.cell, view()); }
  if (e.type === 'armed') armedAt = now;
  if (e.type === 'cracked') { crackedAt = now; words = `CORE CRACKED  +${T.timePer[s.grid.n]} s`; label(); theme.cracked?.(view()); }
  if (e.type === 'ended') { lostAt = now; theme.burned?.(view()); }
}

/* ---------- the tiles' mechanical motion ----------
   The rules turn a tile at once; the picture owes it a lift, its quarter turns and a drop. Quick taps add to what is owed, and the
   tile stays up until it has paid them all. */
const KIND = {5: 'I', 10: 'I', 3: 'L', 6: 'L', 12: 'L', 9: 'L', 7: 'T', 14: 'T', 13: 'T', 11: 'T'}, CANON = {I: 5, L: 3, T: 7};
let tiles = [], links = [], stillDirty = true;
function fresh() {
  tiles = s.grid.cells.map((c, i) => {
    const kind = KIND[c.m]; let rot = 0; if (kind) { while (rotN(CANON[kind], rot) !== c.m) rot++; if (kind === 'I' && hash(i, s.grid.number, 5) < .5) rot += 2; }
    return {kind, v: hash(i, s.grid.number, 6), rot, part: 0, lift: 0, owed: 0, busy: false, at: -9, lit: 0, lockAt: -9, brokeAt: -9};
  });
  links = []; const {n, r0, r1} = s.grid;   // every place where two parts can join: x, y in cells, across: the line runs left to right
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const i = r * n + c; if (c < n - 1) links.push({a: i, b: i + 1, x: c + 1, y: r + .5, across: true}); if (r < n - 1) links.push({a: i, b: i + n, x: c + .5, y: r + 1, across: false}); }
  links.push({a: -1, b: r0 * n, x: 0, y: r0 + .5, across: true}, {a: r1 * n + n - 1, b: -2, x: n, y: r1 + .5, across: true});
  for (const l of links) l.shut = isJoined(l) ? 1 : 0;
  sparks.length = 0; demo = []; armedAt = lostAt = crackedAt = -99; coreGlow = 0; coreWas = false; lit.clear(); relight(); stillDirty = true; label();
}
const opens = (i, bit) => i < 0 || !!(s.grid.cells[i].m & bit);
const isJoined = l => (l.across ? opens(l.a, 2) && opens(l.b, 8) : opens(l.a, 4) && opens(l.b, 1)) && !(tiles[l.a]?.busy || tiles[l.b]?.busy || tiles[l.a]?.owed || tiles[l.b]?.owed);
function moveTiles(dt) {
  const M = theme.motion, k = dt / ui.pace;
  tiles.forEach((t, i) => {
    if (t.owed || t.busy) {
      const was = t.busy;
      if (ui.still) { t.rot += t.owed; t.owed = 0; t.busy = false; t.lift = t.part = 0; }
      else {
        t.busy = true; let left = k;
        while (left > 1e-6 && t.busy) {
          if (t.owed && t.lift < 1) { const u = Math.min(left, (1 - t.lift) * M.up); t.lift = Math.min(1, t.lift + u / M.up + 1e-6); left -= u; }
          else if (t.owed) { const u = Math.min(left, (1 - t.part) * M.turn); t.part += u / M.turn; left -= u; if (t.part > .9999) { t.part = 0; t.rot++; t.owed--; } }
          else { const u = Math.min(left, t.lift * M.down); t.lift -= u / M.down; left -= u; if (t.lift < 1e-4) { t.lift = 0; t.busy = false; t.at = now; theme.landed?.(i, view()); } }
        }
      }
      if (t.busy !== was || ui.still) stillDirty = true;   // only when it leaves or lands
    }
  });
  for (const l of links) { const on = isJoined(l), was = l.shut; l.shut = ui.still ? +on : clamp(l.shut + (on ? 1 / .15 : -1 / .083) * k); if (l.shut !== was) { stillDirty = true; if (l.shut === 1) theme.joined?.(l, view()); } }
}
/* The turn as seen, 0..1 of a quarter: slow out, fast, and a touch past the stop. */
const turning = u => { const t = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2; return t + .035 * Math.sin(clamp((u - .6) / .4) * Math.PI); };

/* ---------- the live line's light: it runs from the entry point tile by tile ---------- */
const lit = new Map(), BACK = {1: 4, 2: 8, 4: 1, 8: 2};   // cell -> {m, from: side it comes in by, parent, p: how far it has run}
let coreGlow = 0, coreWas = false;
function relight() {
  const {grid} = s, {n} = grid, live = new Set(s.live), old = new Map(lit), todo = []; lit.clear();
  const add = (i, from, parent) => { const m = grid.cells[i].m, was = old.get(i); lit.set(i, {m, from, parent, p: was && was.m === m && was.from === from && !tiles[i].owed ? was.p : 0}); todo.push(i); };
  if (live.has(grid.r0 * n)) add(grid.r0 * n, 8, -1);
  while (todo.length) {
    const i = todo.shift();
    for (const [bit, dr, dc] of DIRS) { const r = Math.floor(i / n) + dr, c = i % n + dc, j = r * n + c; if (grid.cells[i].m & bit && r >= 0 && r < n && c >= 0 && c < n && live.has(j) && !lit.has(j) && grid.cells[j].m & BACK[bit]) add(j, BACK[bit], i); }
  }
}
function runLight(dt) {
  const rate = 9 / ui.pace;
  for (const [i, o] of lit) {   // parents come first, and hand on what is left of this frame's step
    o.over = 0; const from = o.parent >= 0 ? lit.get(o.parent) : null;
    if (from && from.p < 1) o.p = 0;   // the line was cut before it
    if (o.p >= 1 || (from && from.p < 1) || tiles[i].busy || tiles[i].owed) { if (tiles[i].owed) o.p = 0; continue; }
    const to = ui.still ? 1 : o.p + (from && from.over > 0 ? from.over : dt * rate);
    o.p = Math.min(1, to); o.over = Math.max(0, to - 1);
  }
  tiles.forEach((t, i) => { const p = lit.get(i)?.p || 0; t.lit = ui.still ? p : p > t.lit ? p : Math.max(p, t.lit - dt * 7); });
  const k = s.grid.r1 * s.grid.n + s.grid.n - 1, there = lit.get(k)?.p >= 1 && s.grid.cells[k].m & 2;
  coreGlow = ui.still ? +!!there : clamp(coreGlow + (there ? 5 : -7) * dt);
}
/* The points of a line across a tile from side a to side b, round (0, 0), in cells. */
const SIDE = {1: [0, -.5], 2: [.5, 0], 4: [0, .5], 8: [-.5, 0]}, sides = m => [1, 2, 4, 8].filter(b => m & b), curves = new Map();
function curve(a, b, R) {
  const key = a + ',' + b + ',' + R; let out = curves.get(key); if (out) return out;
  const [ax, ay] = SIDE[a], [bx, by] = SIDE[b]; out = [];
  if (BACK[a] === b || R === 0) { for (let k = 0; k <= 6; k++) out.push([ax * (1 - k / 6), ay * (1 - k / 6)]); for (let k = 1; k <= 6; k++) out.push([bx * k / 6, by * k / 6]); }
  else { const A = [ax * 2, ay * 2], B = [bx * 2, by * 2], cx = (A[0] + B[0]) * R, cy = (A[1] + B[1]) * R; out.push([ax, ay], [A[0] * (.25 + R / 2), A[1] * (.25 + R / 2)]); for (let k = 0; k <= 8; k++) { const u = k / 8 * Math.PI / 2; out.push([cx - B[0] * R * Math.cos(u) - A[0] * R * Math.sin(u), cy - B[1] * R * Math.cos(u) - A[1] * R * Math.sin(u)]); } out.push([B[0] * (.25 + R / 2), B[1] * (.25 + R / 2)], [bx, by]); }
  curves.set(key, out); return out;
}
/* The live line as runs of points in CSS pixels, each as far as the light has come. */
function liveRuns({X, Y, cs}) {
  const runs = [];
  for (const [i, o] of lit) {
    if (o.p <= 0) continue;
    const outs = sides(o.m).filter(b => b !== o.from);
    for (const b of outs) {
      const pts = curve(o.from, b, outs.length > 1 ? 0 : theme.bend), end = o.p * (pts.length - 1), r = [];
      for (let k = 0; k <= Math.ceil(end); k++) { const f = Math.min(1, end - k + 1), p = pts[k], w = pts[Math.max(0, k - 1)]; r.push([X(i) + lerp(w[0], p[0], f) * cs, Y(i) + lerp(w[1], p[1], f) * cs]); }
      runs.push(r);
    }
  }
  return runs;
}

/* ---------- sparks ---------- */
const sparks = [];
function spray(x, y, count, {speed = 90, col = [255, 190, 110], life = .4, size = 1, dir = null, fan = TAU, fall = 260, seed = Math.random() * 1e9} = {}) {
  if (ui.still) return;
  for (let i = 0; i < count && sparks.length < 260; i++) { const a = (dir ?? 0) + (hash(i, 1, seed | 0) - .5) * fan, v = speed * (.3 + .9 * hash(i, 2, seed | 0)); sparks.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: life * (.5 + .8 * hash(i, 3, seed | 0)), col, size, fall}); }
}
function drawSparks(g, dt) {
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i]; p.t += dt; if (p.t > p.life) { sparks.splice(i, 1); continue; }
    p.vy += p.fall * dt; p.vx *= 1 - 2 * dt; p.vy *= 1 - 2 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    const a = 1 - p.t / p.life, l = .022; glow(g, p.x, p.y, 4.5 * p.size, p.col, .5 * a);
    g.strokeStyle = rgba(p.col.map(v => Math.round(lerp(v, 255, .6 * a))), a); g.lineWidth = .9 * p.size; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * l, p.y - p.vy * l); g.stroke();
  }
  g.restore();
}

/* ---------- a frame ---------- */
function layoutFor(w, h, n) {   // the game's own (game.js)
  const hud = 58, margin = 12, cs = Math.max(18, Math.min(76, (w - 2 * margin) / (n + 1.2), (h - hud - 2 * margin) / n));
  return {x0: (w - n * cs) / 2, y0: hud + Math.max(0, (h - hud - n * cs) / 2 - 4), cs};
}
let depth = 0;   // 0 to 1 over grids 1 to 13 (README section 11): only the background shows it
const deepOf = n => clamp((n - 1) / 12);
function view() {
  const l = layoutFor(W, H, s.grid.n), {n} = s.grid, {x0, y0, cs} = l;
  return {...l, n, W, H, D, s, tiles, links, lit, now, depth, coreGlow, still: ui.still, sinceCrack: now - crackedAt, sinceArmed: now - armedAt, sinceLost: now - lostAt, words,
    X: i => x0 + (i % n + .5) * cs, Y: i => y0 + (Math.floor(i / n) + .5) * cs,
    held: i => s.held && s.held.cell === i ? clamp(sec(s.held.ticks) / T.holdBreak) : 0};
}
const stillC = canvasOf(1, 1), stillG = stillC.getContext('2d');
let job = null, fitKey = '';
function refit() {
  const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1);
  if (w !== W || h !== H || d !== D) { W = w; H = h; D = d; cv.width = stillC.width = Math.round(W * D); cv.height = stillC.height = Math.round(H * D); }
  const key = [ui.v, W, H, D, s.grid.n].join();
  if (key !== fitKey) { fitKey = key; sized.clear(); ready = false; const th = theme = THEMES[ui.v]; job = (function* () { if (!th.pic) { th.pic = {}; yield* th.bake(); } th.fitted = {}; yield* th.fit(view()); })(); job.steps = 0; stillDirty = true; }
}
let bakeMs = 0;
function frame(dt) {
  refit();
  if (job) {   // bake a little, then let the screen breathe
    const t0 = performance.now(); let r; do { r = job.next(); job.steps++; } while (!r.done && performance.now() - t0 < 30); bakeMs += performance.now() - t0;
    if (r.done) { job = null; ready = true; window.__bakeMs = Math.round(bakeMs); bakeMs = 0; }
    else { g.setTransform(D, 0, 0, D, 0, 0); g.fillStyle = '#07090c'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a2028'; g.fillRect(W / 2 - 70, H / 2, 140, 4); g.fillStyle = '#c9d6e2'; g.fillRect(W / 2 - 70, H / 2, 140 * (1 - Math.exp(-job.steps / 12)), 4); return; }
  }
  if (demo.length && !tiles.some(t => t.busy || t.owed > 1)) demo.shift()();
  moveTiles(dt); runLight(dt);
  depth += (deepOf(s.grid.number) - depth) * (ui.still ? 1 : 1 - Math.exp(-dt * 2.2));
  const v = view(); g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  theme.ground(g, v);
  if (stillDirty) { stillDirty = false; stillG.setTransform(1, 0, 0, 1, 0, 0); stillG.clearRect(0, 0, stillC.width, stillC.height); stillG.setTransform(D, 0, 0, D, 0, 0); theme.still(stillG, v); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(stillC, 0, 0); g.setTransform(D, 0, 0, D, 0, 0);
  theme.live(g, v, dt); drawSparks(g, dt); theme.hud(g, v);
}

/* ---------- touch and the switch ---------- */
let holder = null;
const cellOf = e => { const b = cv.getBoundingClientRect(), {n} = s.grid, {x0, y0, cs} = layoutFor(W, H, n), c = Math.floor((e.clientX - b.left - x0) / cs), r = Math.floor((e.clientY - b.top - y0) / cs); return r >= 0 && r < n && c >= 0 && c < n ? r * n + c : -1; };
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); if (!ready) return;
  if (s.end) { if (now - lostAt > .7) toGrid(s.grid.number); return; }
  if (s.mode === 'card') { act({type: 'goOn'}); return; }
  const cell = cellOf(e); if (!act({type: 'turn', cell}) && act({type: 'press', cell})) { holder = e.pointerId; try { cv.setPointerCapture(holder); } catch (_) {} }
});
cv.addEventListener('pointermove', e => { if (e.pointerId === holder && s.held && cellOf(e) !== s.held.cell) act({type: 'cancel'}); });
cv.addEventListener('pointerup', e => { if (e.pointerId === holder) { holder = null; act({type: 'release'}); } });
cv.addEventListener('pointercancel', e => { if (e.pointerId === holder) { holder = null; act({type: 'cancel'}); } });
cv.addEventListener('contextmenu', e => e.preventDefault());
/* Finish the grid by itself, from the core back to the entry point, to look at the finished line. A tile's in-between turns are
   shown but not played, so the line never brushes black ICE on the way. */
function solve() {
  if (s.mode !== 'play' || s.end) return; s.held = null;
  demo = [...s.grid.path].reverse().filter(i => s.grid.cells[i].m !== s.grid.cells[i].sol && !s.grid.cells[i].lock).map(i => () => {
    if (s.mode !== 'play' || s.end) return; const c = s.grid.cells[i]; let k = 0; while (rotN(c.m, k) !== c.sol) k++;
    if (!k) return; c.m = rotN(c.sol, 3); tiles[i].owed += k - 1; act({type: 'turn', cell: i});
  });
}
function label() {
  $('name').textContent = THEMES[ui.v].name + ($('sw').classList.contains('min') ? '  ▴' : '  ▾'); $('num').textContent = 'Grid ' + s.grid.number; $('cores').textContent = s.cores;
  $('early').className = s.grid.number === 2 ? 'on' : ''; $('late').className = s.grid.number === 13 ? 'on' : '';
  $('still').textContent = ui.still ? 'Still' : 'Moving'; $('pace').textContent = `Turn ${Math.round(1000 * ui.pace * Object.values(THEMES[ui.v].motion).reduce((a, b) => a + b))} ms`;
  const L = THEMES[ui.v].lines, line = L && (L[ui.line] ? ui.line : Object.keys(L)[0]); $('lines').hidden = !L;   // a theme's own line colours; its first is the default
  if (L) $('lines').replaceChildren(...Object.entries(L).map(([id, l]) => { const b = document.createElement('button'); b.textContent = l.name; b.className = id === line ? 'on' : ''; b.addEventListener('click', () => { ui.line = id; label(); }); return b; }));
  $('root').className = 'game game-neuromancer th-' + ui.v; $('prev').hidden = $('next').hidden = IDS.length < 2;
  try { history.replaceState(null, '', `?theme=${ui.v}&grid=${s.grid.number}&seed=${ui.seed}${ui.pace !== 1 ? '&pace=' + ui.pace : ''}${ui.still ? '&still=1' : ''}${L ? '&line=' + line : ''}`); } catch (_) { /* a sandboxed viewer */ }
}
function begin() {
  const step = d => { ui.v = IDS[(IDS.indexOf(ui.v) + d + IDS.length) % IDS.length]; label(); }, on = (id, f) => $(id).addEventListener('click', () => { f(); label(); });
  on('prev', () => step(-1)); on('next', () => step(1)); on('name', () => $('sw').classList.toggle('min'));
  on('early', () => toGrid(2)); on('late', () => toGrid(13)); on('less', () => toGrid(Math.max(1, s.grid.number - 1))); on('more', () => toGrid(Math.min(20, s.grid.number + 1)));
  on('still', () => { ui.still = !ui.still; }); on('pace', () => { const P = [1, 1.2, .6, .8]; ui.pace = P[(P.findIndex(p => Math.abs(p - ui.pace) < .01) + 1) % P.length]; }); on('solve', solve); on('fresh', () => { ui.seed = 1 + Math.floor(Math.random() * 1e6); toGrid(s.grid.number); });
  addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
  theme = THEMES[ui.v]; const h = cv.clientHeight, l = layoutFor(cv.clientWidth, h, 6); $('sw').classList.toggle('min', l.y0 + 6 * l.cs > h - 150);   // a short screen: folded, clear of the grid
  toGrid(clamp(Number(q.get('grid')) || 13, 1, 20)); depth = deepOf(s.grid.number);
  let last = performance.now();
  requestAnimationFrame(function loop(t) {
    const dt = Math.min(.05, Math.max(0, (t - last) / 1000)); last = t; now += dt;
    if (ready && !s.end) {
      acc += dt;
      while (acc >= SIM.TICK && !s.end) {
        acc -= SIM.TICK; if (s.clock <= 2) s.clock = T.clockStart * 60;
        if (s.mode === 'live' && coreGlow < 1) continue;   // the finished line lights up all the way before the core cracks
        act({type: 'tick'}); if (s.mode === 'card' && s.modeTicks > 170) act({type: 'goOn'});
      }
    }
    frame(dt); requestAnimationFrame(loop);
  });
}
