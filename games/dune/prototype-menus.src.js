/* PROTOTYPE, throwaway. Question (README 10.12): which material for Spice Run's panels, weathered parchment (A) or dark smooth stone (B)?
   Both on the start, pause, Settings and How to play panels and the two endings, beside today's look, in the real frame.
   Built into the one-file prototype-menus.html by prototype-menus.build.sh. */
import {rockFrame} from './frame.js';
import {STEPPER} from './scenes/text.js';
const G = __GAME__, IMG = {day: '__DAY__', worm: '__WORM__', storm: '__STORM__'};
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const $ = q => document.querySelector(q);

// ------------------------------------------------------------ painting: a relief lit from the top left, as the frame and the rocks
const T = new Float32Array(65536);
{ let a = 91; for (let i = 0; i < 65536; i++) { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); T[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296; } }
const N = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const p = (a, b) => T[((b & 255) << 8) | (a & 255)], a = p(i, j), b = p(i + 1, j), c = p(i, j + 1), d = p(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const F = (x, y) => N(x, y) * 0.55 + N(x * 2.1 + 9, y * 2.1) * 0.3 + N(x * 4.3, y * 4.3 + 7) * 0.15;
const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, sm = (a, b, x) => { const f = cl((x - a) / (b - a)); return f * f * (3 - 2 * f); };
const mix = (o, c, f) => { if (f > 0) { o.r += (c[0] - o.r) * f; o.g += (c[1] - o.g) * f; o.b += (c[2] - o.b) * f; } };
const put = (o, c) => { o.r = c[0]; o.g = c[1]; o.b = c[2]; };
const RES = Math.min(2, Math.max(1, devicePixelRatio || 1));

/* A w x h (CSS pixels) canvas of at(x, y, o); shadow: [blur, dy, strength]. */
function paint(w, h, at, shadow) {
  const r = RES, W = Math.round(w * r), H = Math.round(h * r), c = document.createElement('canvas'), x = (c.width = W, c.height = H, c.getContext('2d'));
  const im = x.createImageData(W, H), D = im.data, line = () => Array.from({length: W + 1}, () => ({h: 0, a: 0, r: 0, g: 0, b: 0, s: 0}));
  let row = line(), next = line();
  const fill = (l, j) => { for (let i = 0; i <= W; i++) { const o = l[i]; o.s = o.h = 0; o.a = 0; at((i + .5) / r, (j + .5) / r, o); } };
  fill(row, 0);
  for (let j = 0; j < H; j++) {
    fill(next, j + 1);
    for (let i = 0; i < W; i++) {
      const o = row[i]; if (o.a <= 0) continue;
      const sx = -(row[i + 1].h - o.h) * r / 2, sy = -(next[i].h - o.h) * r / 2, l = 1 / Math.hypot(sx, sy, 1);
      const lit = .42 + .9 * Math.max(0, (sx * -.5 + sy * -.58 + .64) * l), gl = o.s ? 255 * o.s * Math.max(0, (sx * -.28 + sy * -.33 + .9) * l) ** 12 : 0, p = (j * W + i) * 4;
      D[p] = o.r * lit + gl; D[p + 1] = o.g * lit + gl * .88; D[p + 2] = o.b * lit + gl * .6; D[p + 3] = 255 * o.a;
    }
    [row, next] = [next, row];
  }
  x.putImageData(im, 0, 0);
  if (shadow) {
    const d = document.createElement('canvas'); d.width = W; d.height = H;
    const y = d.getContext('2d'); y.shadowColor = `rgba(20,8,2,${shadow[2]})`; y.shadowBlur = shadow[0] * r; y.shadowOffsetY = shadow[1] * r; y.shadowOffsetX = shadow[1] * r * .5; y.drawImage(c, 0, 0);
    d.style.cssText = `width:${w}px;height:${h}px`; return d;
  }
  c.style.cssText = `width:${w}px;height:${h}px`; return c;
}
/* How far inside a rounded box a place is (negative outside). */
const box = (x, y, w, h, rad) => { const X = Math.abs(x - w / 2) - w / 2 + rad, Y = Math.abs(y - h / 2) - h / 2 + rad; return rad - Math.hypot(Math.max(X, 0), Math.max(Y, 0)) - Math.min(Math.max(X, Y), 0); };

// ------------------------------------------------------------ the panel's sheet
const M = 16;   // painted round the panel's box
/* A ring of teeth: how far a place is outside the bite, and near a tooth mark of the inner ring. */
const bite = (cx, cy, R, teeth, deep) => (x, y) => {
  const X = x - cx, Y = y - cy, r = Math.hypot(X, Y); if (r > R + 48) return [99, 0];
  const t = Math.atan2(Y, X) * teeth / (2 * Math.PI), k = Math.abs(t - Math.round(t)) * 2;   // 0 at a tooth's middle
  const e = r - (R + deep * (.5 + .5 * Math.cos(Math.PI * Math.min(1, k * 1.15))) ** 1.25) + (F(x * .25, y * .25) - .5) * 3;
  const t2 = t + .5, k2 = Math.abs(t2 - Math.round(t2)) / teeth * 2 * Math.PI * (R + deep + 9);
  return [e, sm(1, .25, Math.hypot(k2 / 3.2, (r - R - deep - 9) / 4.5))];
};
function sheet(kind, w, h, end) {
  const stone = kind === 'B', bites = end === 'worm' ? [bite(w + 8, -8, 46, 20, 11), bite(-30, h * .47, 32, 18, 9)] : [];
  const drift = end === 'storm' ? x => { const u = x / w; return h - 34 - 150 * sm(.45, 1.02, u) ** 1.3 - 58 * sm(.4, -.02, u) + (F(x * .02, 3) - .5) * 26; } : null;
  const SAND = [214, 168, 106], DEEP = [150, 98, 54];
  return paint(w + 2 * M, h + 2 * M + (drift ? 70 : 0), (X, Y, o) => {
    const x = X - M, y = Y - M;
    const n = F(X * .03, Y * .03 + 5), f = F(X * .28, Y * .28), d = box(x + 5, y + 5, w + 10, h + 10, stone ? 16 : 9);
    let e = d - (stone ? (n - .3) * 7 + (f - .5) * 2 : (F(X * .055, Y * .055) - .25) * 11 + (f - .5) * 5), torn = 99, dent = 0;
    for (const b of bites) { const [q, k] = b(x, y); torn = Math.min(torn, q); dent = Math.max(dent, k); }
    e = Math.min(e, torn);
    o.a = sm(-.2, 1.1, e);
    const top = drift ? drift(x) : 1e9;
    if (o.a > 0) {
      if (stone) {
        const g = N(X * .9, Y * .9);
        o.h = 9 * sm(0, 13, e) + n * 7 + f * .35 + g * .2;
        put(o, [82, 62, 50]); mix(o, [52, 37, 31], sm(.3, .7, n)); mix(o, [112, 86, 66], .35 * sm(7, 0, e));
        // sand lying in the lower corners and along the foot
        const low = Math.hypot(Math.min(x, w - x) * .8, h - y), s = .75 * sm(46, 6, low + (F(X * .08, Y * .08) - .5) * 60) + .5 * sm(9, 0, h - y + (n - .5) * 22);
        mix(o, [168, 126, 82], cl(s) * .7); o.h += s * 2;
        o.s = .05;
        if (torn < 14) { mix(o, [138, 108, 86], .8 * sm(9, 0, torn + f * 5)); o.h += (F(X * .5, Y * .5) - .5) * 5 * sm(12, 2, torn); }
      } else {
        const fold = y - h * .5 - (N(X * .02, 2) - .5) * 5, wear = F(X * .012 + 4, Y * .012);
        o.h = 3.2 * sm(0, 7, e) - 1.6 * sm(5, 16, e) + n * 5 + f * .45 - 1.5 * Math.exp(-((fold / 2.6) ** 2));
        put(o, [242, 224, 184]); mix(o, [221, 190, 140], .75 * sm(.38, .72, wear)); mix(o, [232, 208, 164], .5 * f);
        mix(o, [168, 116, 64], .72 * Math.exp(-Math.max(0, e) / 11) + .22 * Math.exp(-Math.max(0, e) / 34));
        mix(o, [250, 238, 208], .35 * Math.exp(-(((fold + 3) / 3) ** 2)) * sm(.3, .6, N(X * .1, 8)));
        // the spice stain, bottom right
        const t = Math.hypot(x - w + 26, y - h + 30) + (F(X * .05, Y * .05) - .5) * 52;
        mix(o, [184, 78, 44], .42 * sm(66, 8, t) + .2 * Math.exp(-(((t - 60) / 5) ** 2)));
        if (t < 80 && N(X * 1.3, Y * 1.3) > .82) mix(o, [160, 48, 40], .5 * sm(80, 20, t));
        if (torn < 16) { mix(o, [246, 230, 196], .55 * sm(7, 0, torn)); mix(o, [136, 82, 44], .4 * sm(2, 8, torn) * sm(18, 8, torn)); }
      }
      if (dent > 0) { o.h -= 4 * dent; mix(o, stone ? [24, 15, 12] : [84, 42, 20], .85 * dent); }
      if (drift) mix(o, [40, 20, 10], .5 * Math.exp(-Math.max(0, top - y) / 9));   // the drift's soft shade on the sheet
    }
    if (y > top - 5) {   // blown sand over the panel's foot, thinning out to the sides and below
      const u = y - top, a = sm(-5, 6, u) * sm(-M, -M + 9, x) * sm(w + M, w + M - 9, x) * sm(h + 62, h + 4, y + (F(X * .03, Y * .05) - .5) * 46 + 26 * Math.abs(x / w - .5));
      const rip = Math.sin((y - top * .55 + (F(X * .025, Y * .025)) * 26) * .55);
      const c = {r: 0, g: 0, b: 0}; put(c, SAND); mix(c, DEEP, .12 + .4 * sm(20, 190, u) + .16 * (n - .3)); mix(c, [240, 204, 146], .55 * sm(16, 1, u));
      const H = 5 * sm(0, 26, u) + n * 10 + rip * .22 + f * .4;
      if (o.a > 0) { mix(o, [c.r, c.g, c.b], a); o.h = o.h * (1 - a) + H * a; o.s *= 1 - a; } else { put(o, [c.r, c.g, c.b]); o.h = H; }
      o.a = Math.max(o.a, a);
    }
  }, [9, 4, .6]);
}

// ------------------------------------------------------------ small pieces
const TILE = {   // [stone, darker band, chosen or main, its band]
  A: {plain: [[203, 163, 112], [170, 124, 78]], hot: [[166, 76, 32], [128, 52, 22]]},
  B: {plain: [[122, 94, 72], [96, 71, 54]], hot: [[224, 154, 78], [192, 114, 50]]}};
const tiles = new Map();
/* A carved sandstone tile, raised or pressed in. */
function tile(kind, hue, w, h, down) {
  const key = [kind, hue, w, h, down].join();
  if (!tiles.has(key)) {
    const [c0, c1] = TILE[kind][hue], m = 4, off = w * 3 + (hue === 'hot' ? 40 : 0);
    tiles.set(key, paint(w + 2 * m, h + 2 * m, (X, Y, o) => {
      const x = X - m, y = Y - m, n = F((X + off) * .05, Y * .05), f = F((X + off) * .4, Y * .4), e = box(x, y, w, h, 10) - (F((X + off) * .12, Y * .12) - .35) * 2.6;
      o.a = sm(0, 1.1, e); if (!o.a) return;
      const g = N((X + off) * 1.1, Y * 1.1);
      o.h = (down ? -5 : 5.5) * sm(0, down ? 6 : 7, e) + n * 2.6 + f * .8 + g * .35;
      put(o, c0); mix(o, c1, .55 * sm(.25, .75, F((X + off) * .008, (Y + (X + off) * .05) * .07)) + .4 * sm(.45, .8, n) + .3 * sm(.6, .95, g));
      if (down) mix(o, [40, 16, 6], .34 * Math.exp(-Math.max(0, e + (x + y * 2 < h ? 0 : 5)) / 5));
      else mix(o, [255, 226, 176], .16 * sm(8, 1, e));
    }, down ? null : [3, 2, .5]));
  }
  const src = tiles.get(key), c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); c.className = 'pt ' + (down ? 'dn' : 'up'); return c;
}
const sq = (p, q) => Math.max(Math.abs(p), Math.abs(q)), star = (X, Y, r) => Math.min(sq(X, Y), sq((X + Y) * Math.SQRT1_2, (X - Y) * Math.SQRT1_2)) / (r * Math.SQRT1_2);
const seal = () => paint(72, 72, (x, y, o) => {
  const X = x - 35, Y = y - 34, r = Math.hypot(X, Y), t = Math.atan2(Y, X), R = 27 + 2.4 * Math.sin(t * 3 + 1) + 1.6 * Math.sin(t * 5 + 2) + (F(x * .1, y * .1) - .5) * 4, e = R - r;
  o.a = sm(0, 1.1, e); if (!o.a) return;
  const k = star(X, Y, 18);
  o.h = 6 * sm(0, 7, e) - 5 * sm(22, 19, r) + 7 * sm(1.06, .5, k) - 3 * sm(4, 2, r) + F(x * .1, y * .1) * 1.2;
  put(o, [206, 92, 34]); mix(o, [150, 54, 20], .8 * sm(22, 19, r) * sm(.92, 1.08, k) + .3 * sm(5, 0, e)); o.s = .34;
}, [4, 3, .55]);
const gem = (kind, on) => paint(24, 26, (x, y, o) => {
  const k = Math.abs(x - 12) / 9 + Math.abs(y - 12.5) / 11 + (F(x * .4, y * .4) - .5) * .06; o.a = sm(1.04, .94, k); if (!o.a) return;
  if (on) { o.h = 5 * sm(1, .3, k) + F(x * .4, y * .4); put(o, [226, 168, 78]); mix(o, [150, 92, 40], .4 * sm(.45, .75, F(x * .5, y * .5))); mix(o, [208, 82, 52], sm(.46, .34, k)); o.s = .45; }
  else { o.h = -3.4 * sm(1, .62, k); put(o, kind === 'B' ? [44, 31, 26] : [196, 158, 108]); }
}, on ? [2, 1.5, .5] : null);
const cartouche = (w, h) => paint(w + 12, h + 12, (X, Y, o) => {
  const x = X - 6, y = Y - 6, cx = Math.abs(x - w / 2), cy = Math.abs(y - h / 2), f = F(X * .3, Y * .3), n = F(X * .05, Y * .05);
  // a plaque with scooped corners and a small bud at each end
  const plaque = Math.min(Math.min(w / 2 - 9 - cx, h / 2 - cy), Math.hypot(cx - w / 2 + 9, cy - h / 2) - 9), bud = 8 - Math.hypot(cx - w / 2 + 9, cy * .9), e = Math.max(plaque, bud) + (f - .5) * .7;
  o.a = sm(0, 1.1, e); if (!o.a) return;
  o.h = 4.5 * sm(0, 4, e) - 3 * sm(4.5, 8, plaque) + n * 4 + f * .7;
  put(o, [226, 172, 86]); mix(o, [176, 118, 52], .5 * sm(.45, .75, n) + .25 * f); mix(o, [244, 206, 128], .4 * sm(6, 10, plaque)); o.s = .3 * (1 - sm(4, 8, plaque)) + .05;
}, [4, 2, .5]);
const wave = (kind, w) => paint(w, 16, (x, y, o) => {
  const u = x / w, mid = 8 + 2.6 * Math.sin(u * 15 + .6) * (1 - .3 * Math.sin(u * 5)), v = y - mid;
  o.a = sm(0, .22, u) * sm(1, .78, u) * (v < 0 ? sm(-1.6, 0, v) : sm(5.5, 0, v)) * .85; put(o, kind === 'B' ? [206, 158, 100] : [160, 98, 48]);
});

// ------------------------------------------------------------ the screens (the engine's own markup, engine/shell.js)
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), lines = l => l.map(t => `<p>${esc(t)}</p>`).join('');
const btn = (g, t, cls = ' ghost') => `<button type="button" class="gbtn${cls}" data-g="${g}">${t}</button>`;
const cfg = {sound: true, vibrate: true, difficulty: 'normal', joystick: 'normal', ring: true, buttons: 'left', mark: 'auto'};
const row = (id, name, opts) => `<div class="gset" role="group" aria-label="${name}"><span class="gsetl">${name}</span><span class="gseg">${opts.map(([v, l]) =>
  `<button type="button" class="gbtn${cfg[id] === v ? '' : ' ghost'}" data-g="set" data-k="${id}" data-v='${JSON.stringify(v)}' aria-pressed="${cfg[id] === v}">${l}</button>`).join('')}</span></div>`;
const ONOFF = [[true, 'On'], [false, 'Off']];
const OVER = {worm: {t: 'Taken by the worm', score: 57, level: 5, d: 'Reached level 5 · 3:42 · 6 near misses', best: 57, isNew: true},
  storm: {t: 'Lost in the storm', score: 148, level: 8, d: 'Reached level 8 · 6:15 · 11 near misses', best: 203, isNew: false}};
const over = k => () => {
  const o = OVER[k], neu = V !== '0';
  return `<h2>${o.t}</h2><p class="gbig">Spice: <b>${o.score}</b></p>` + (neu
    ? `<div class="pcart" data-g="glint"><span>${o.isNew ? `New best: ${o.best}` : `Best (Normal): ${o.best}`}</span></div><div class="pgems" role="img" aria-label="${o.level - 1} levels cleared"></div><p class="gdetail">${o.d}</p>`
    : `<p class="gdetail">${o.d}</p><p>${o.isNew ? 'New best score!' : `Best (Normal): ${o.best}`}</p>`) +
    `<p class="gtip">${esc(G.tips[o.t])}</p><div class="gacts">${btn('again', 'Play again', ' big')}${btn('settings', 'Settings')}${btn('back', 'Back to book')}</div>`;
};
const SCREENS = {
  start: ['Start', 'day', () => `<h2>${G.title}</h2><p class="gintro">${esc(G.intro)}</p>${lines(G.help)}<p class="gdiff">Difficulty: Normal</p>
    <div class="gacts">${btn('go', 'Start', ' big')}${btn('howto', 'How to play')}${btn('settings', 'Settings')}${btn('back', 'Back to book')}</div>`],
  pause: ['Pause', 'day', () => `<h2>Paused</h2><div class="gacts">${btn('resume', 'Resume', ' big')}${btn('restart', 'Restart', '')}${btn('howto', 'How to play')}${btn('settings', 'Settings')}${btn('back', 'Back to book')}</div>`],
  settings: ['Settings', 'day', () => `<h2>Settings</h2><div class="gsets"><div class="gpane gshared">${row('sound', 'Sound', ONOFF)}${row('vibrate', 'Vibration', ONOFF)}${row('difficulty', 'Difficulty', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']])}</div><div class="gpane ggame">${
    G.settings.filter(s => !s.row).map(s => row(s.id, s.label, s.options)).join('')}<div class="gset gcustom" role="group" aria-label="Start at level"><span class="gsetl">Start at level</span><div class="gcrow"><div class="dsr"><button type="button" class="gbtn ghost dsr-arr" aria-label="${STEPPER.prev}">&#9664;</button><b class="dsr-val">4</b><button type="button" class="gbtn ghost dsr-arr" aria-label="${STEPPER.next}">&#9654;</button></div></div></div></div></div>
    <div class="gacts">${btn('done', 'Done', ' big')}</div>`],
  howto: ['How to', 'day', () => `<h2>How to play</h2>${lines(G.help)}${lines(G.helpMore)}<div class="gacts">${btn('done', 'Done', ' big')}</div>`],
  worm: ['Worm', 'worm', over('worm')], storm: ['Storm', 'storm', over('storm')]};
const VARS = {0: "Today's look", A: 'A: Weathered parchment', B: 'B: Dark smooth stone'}, VK = ['0', 'A', 'B'];

const q = new URLSearchParams(location.search);
let V = VARS[q.get('variant')] ? q.get('variant') : 'A', S = SCREENS[q.get('screen')] ? q.get('screen') : 'start', from = 'start';
const root = $('#gameRoot'), panel = $('#gPanel'), stage = $('.gstage'), light = {day: [1, 0, -20], worm: [5, 1, 20], storm: [8, 1, 260]};
let glintRun = 0;
function dress(b) {   // a button gets its tiles, raised and pressed in
  b.querySelectorAll('.pt').forEach(c => c.remove());
  const hot = b.classList.contains('big') || b.getAttribute('aria-pressed') === 'true', w = b.offsetWidth, h = b.offsetHeight;
  b.classList.toggle('hot', hot); b.append(tile(V, hot ? 'hot' : 'plain', w, h, false), tile(V, hot ? 'hot' : 'plain', w, h, true));
}
function glint(c, base) {
  const me = ++glintRun, x = c.getContext('2d'), t0 = performance.now() + 350, W = c.width, H = c.height;
  const step = t => {
    if (me !== glintRun || !c.isConnected) return;
    const f = (t - t0) / 900; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.drawImage(base, 0, 0);
    if (f > 0 && f < 1) { const p = (f * 1.5 - .25) * W, g = x.createLinearGradient(p - W * .14, 0, p + W * .14, H * .5); g.addColorStop(0, 'rgba(255,250,225,0)'); g.addColorStop(.5, 'rgba(255,250,225,.85)'); g.addColorStop(1, 'rgba(255,250,225,0)'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, W, H); }
    if (f < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
let replay = () => {};
function look() {   // paint everything for the panel as it lies now
  stage.querySelectorAll('.psheet,.pseal').forEach(c => c.remove());
  if (V === '0') return;
  const w = panel.offsetWidth, h = panel.offsetHeight, l = (stage.clientWidth - w) / 2, t = (stage.clientHeight - h) / 2;
  const c = sheet(V, w, h, S === 'worm' || S === 'storm' ? S : ''); c.className = 'psheet'; c.style.left = l - M + 'px'; c.style.top = t - M + 'px'; panel.before(c);
  if (S === 'start') { const s = seal(); s.className = 'pseal'; s.style.left = l + w / 2 - 36 + 'px'; s.style.top = t - 24 + 'px'; panel.after(s); }
  panel.querySelectorAll('.gbtn').forEach(dress);
  const gems = panel.querySelector('.pgems');
  if (gems) gems.replaceChildren(...Array.from({length: 10}, (_, i) => gem(V, i < OVER[S].level - 1)));
  const cart = panel.querySelector('.pcart');
  if (cart) { cart.querySelectorAll('canvas').forEach(x => x.remove()); const base = cartouche(cart.offsetWidth, cart.offsetHeight), k = document.createElement('canvas'); k.width = base.width; k.height = base.height; k.style.cssText = base.style.cssText; k.getContext('2d').drawImage(base, 0, 0); cart.prepend(k); replay = () => { if (OVER[S].isNew && !still) glint(k, base); }; replay(); }
  const g = panel.querySelector('.ggame'); if (g) { g.querySelector('.pwave')?.remove(); const v = wave(V, g.offsetWidth); v.classList.add('pwave'); g.prepend(v); }
}
function show() {
  root.className = root.className.replace(/ ?sk\S*/g, '') + (V === '0' ? '' : ` sk sk${V}`);
  panel.dataset.s = S; panel.innerHTML = SCREENS[S][2](); panel.scrollTop = 0; $('#field').src = IMG[SCREENS[S][1]];
  $('#pv').textContent = VARS[V]; $('#ps').innerHTML = Object.entries(SCREENS).map(([k, s]) => `<button data-s="${k}" aria-pressed="${k === S}">${s[0]}</button>`).join('');
  try { history.replaceState(null, '', `?variant=${V}&screen=${S}`); } catch (e) { /* a sandboxed frame */ }
  look();
}
const turn = d => { V = VK[(VK.indexOf(V) + d + 3) % 3]; show(); };
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-g],.gtitle'); if (!b) return;
  if (b.id === 'pl') turn(-1); else if (b.id === 'pr' || b.id === 'pv') turn(1); else if (b.id === 'px') $('#proto').hidden = true;
  else if (b.matches('.gtitle')) $('#proto').hidden = false;
  else if (b.dataset.s) { S = b.dataset.s; show(); }
  else if (b.dataset.g === 'settings' || b.dataset.g === 'howto') { from = S; S = b.dataset.g; show(); }
  else if (b.dataset.g === 'done') { S = from; show(); }
  else if (b.dataset.g === 'glint') replay();
  else if (b.dataset.g === 'set') { cfg[b.dataset.k] = JSON.parse(b.dataset.v); for (const x of b.parentNode.children) { const on = x === b; x.classList.toggle('ghost', !on); x.setAttribute('aria-pressed', on); if (V !== '0') dress(x); } }
});
document.addEventListener('touchstart', () => {}, {passive: true});   // iOS: lets :active show
addEventListener('keydown', e => { if (e.key === 'ArrowLeft') turn(-1); if (e.key === 'ArrowRight') turn(1); });
let sizeT; addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(look, 150); });
show();
const frame = rockFrame(root, {reducedMotion: still});
(function tick() { const [level, dark, y] = light[SCREENS[S][1]]; frame.follow({mode: 'play', level}, {dark, shade: {y}}); requestAnimationFrame(tick); })();
