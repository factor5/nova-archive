/* Spice Run: the HUD's pictures (README 10.13, style B of the author's prototype: sand and soft light), painted once with Canvas 2D
   gradients into textures that hud.js shows as images, so everything is soft, with no outlines, and cheap to draw (as worm.js does).
   - hudTextures(): one texture of square cells of CELL CSS pixels, a shape in the middle of each (its name is the key), and the
     meter's dark strip in its own; stickTexture(): the joystick's ring and silent ring, once for each size of the joystick.
   Colours are in look.js (HUD), but for the buttons' pictures, which keep their own; the shapes' numbers are the drawing. */
import {COL, HUD, SPICE, looks, mix} from './look.js';
import {sm, fbm, stuff, painter} from './ledge.js';

const TAU = Math.PI * 2, RES = 2, COLS = 8;   // RES: texture pixels for each CSS pixel (the screen's are never more, game.js)
export const ATLAS = 'sr-hud', STRIP = 'sr-hud-strip', CELL = 64, BOX = CELL * RES;   // BOX: a cell in texture pixels
export const METER = {w: 164, h: 28, in: 9};   // the meter's strip, and how far inside its ends the bars begin
export const RIPPLE_R = 24;                    // the ripple's radius in its cell
const BAR_MAX = 16, BAR_REST = 3;              // a bar's height, full and at rest
const rgba = (c, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;

/* A bar standing u of the way (0 to 1): its cell, and how much to stretch that cell's height. */
export function barCell(u) {
  if (u <= 0) return ['rest', 1];
  const h = BAR_REST + (BAR_MAX - BAR_REST) * Math.min(1, u), n = Math.round(h);
  return [`bar-${n}`, h / n];
}

/* ---- shapes, each drawn round (0, 0) in CSS pixels ---- */

function radial(x, r, stops, r0 = 0, cx = 0, cy = 0, fx = cx, fy = cy) {
  const g = x.createRadialGradient(fx, fy, r0, cx, cy, r);
  for (const [at, c] of stops) g.addColorStop(at, c);
  return g;
}
const disc = (x, r, fill, cx = 0, cy = 0) => { x.fillStyle = fill; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
function linear(x, x0, y0, x1, y1, cols) {
  const g = x.createLinearGradient(x0, y0, x1, y1);
  cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c));
  return g;
}
/* A small soft light, an oval rx by ry. */
function light(x, cx, cy, rx, ry, c, a) {
  x.save(); x.translate(cx, cy); x.scale(rx, ry);
  disc(x, 1, radial(x, 1, [[0, rgba(c, a)], [0.45, rgba(c, a * 0.55)], [1, rgba(c, 0)]]));
  x.restore();
}
function pill(x, l, t, w, h) { x.beginPath(); x.roundRect(l, t, w, h, Math.min(w, h) / 2); x.fill(); }

/* A white glow filling the cell, tinted where it is drawn; mid: how far out it stays strong. */
const glowing = mid => x => disc(x, CELL / 2, radial(x, CELL / 2, [[0, rgba(0xffffff)], [mid, rgba(0xffffff, 0.55)], [1, rgba(0xffffff, 0)]]));

/* A sound-wave bar h high, white, in its own soft light. */
const bar = h => x => { x.shadowColor = rgba(0xffffff, 0.9); x.shadowBlur = 5 * RES; x.fillStyle = '#fff'; pill(x, -1.7, -h / 2, 3.4, h); };

/* The hearing mark: a fine notch down across the meter under a small worm's head, seen from above (hot: its mouth glowing). */
function notch(x) {
  x.fillStyle = rgba(HUD.smoke, 0.75); pill(x, -1.8, -12, 3.6, 23);
  x.fillStyle = linear(x, 0, -13, 0, 11, [rgba(HUD.rest), rgba(HUD.rest, 0.55)]); pill(x, -0.8, -11.5, 1.6, 22);
}
const head = hot => x => {
  const r = 8, y = r * 0.12, [lit, mid, dark] = HUD.head;
  light(x, 0.8, 1.4, r * 1.5, r * 1.5, HUD.smoke, 0.7);
  disc(x, r, radial(x, r, [[0, rgba(lit)], [0.6, rgba(mid)], [1, rgba(dark)]], r * 0.1, 0, 0, -r * 0.4, -r * 0.5));
  disc(x, r * 0.66, radial(x, r * 0.66, [[0, rgba(hot ? HUD.mawHot : HUD.maw[0])], [0.75, rgba(hot ? mix(HUD.maw[1], HUD.hot, 0.8) : HUD.maw[1])], [1, rgba(HUD.maw[1], 0.2)]], 0, 0, y), 0, y);
  x.fillStyle = rgba(COL.tooth, 0.95);
  for (let i = 0; i < 8; i++) {
    x.save(); x.translate(0, y); x.rotate(i / 8 * TAU + 0.2);
    x.beginPath(); x.moveTo(r * 0.64, r * 0.13); x.lineTo(r * 0.64, -r * 0.13); x.lineTo(r * 0.33, 0); x.fill();
    x.restore();
  }
};

/* The spice diamond beside the count; rose: with one left to gather. */
const gem = rose => x => {
  const r = 6.5, [dark, mid, lit] = SPICE[rose ? 'rich' : 'piece'], a = r * 0.42;
  light(x, 0, 0, r * 2.1, r * 2.1, rose ? HUD.gem : HUD.smoke, rose ? 0.95 : 0.45);
  x.fillStyle = linear(x, -r * 0.7, -r, r * 0.7, r, [rgba(lit), rgba(mid), rgba(dark)]);
  x.beginPath(); x.moveTo(0, -r); x.quadraticCurveTo(a, -a, r * 0.82, 0); x.quadraticCurveTo(a, a, 0, r); x.quadraticCurveTo(-a, a, -r * 0.82, 0); x.quadraticCurveTo(-a, -a, 0, -r); x.fill();
  light(x, -r * 0.22, -r * 0.3, r * 0.4, r * 0.4, 0xffffff, 0.8);
};

/* The level's ring of worn gold, carved like the frame and painted by its painter, open in the middle: [by day, at night]. */
function goldRing() {
  const m = stuff(1), W = 38 * RES, at = (x, y, o) => {
    const f = fbm(x * 0.6 + 3, y * 0.6), n = fbm(x * 0.13 + 5, y * 0.13), d = 17 - Math.hypot(x - 19, y - 19) + (fbm(x * 0.17, y * 0.17 + 4) - 0.5) * 1.3;
    const k = sm(1.8, 0.7, Math.abs(d - 2.6)), gold = k * (1 - 0.55 * sm(0.5, 0.72, f)), dull = 0.15 + 0.4 * sm(0.35, 0.75, n);
    o.a = sm(-0.5, 0.7, d) * k; o.dust = 0; o.flat = 0; o.shine = 0.7 * gold;
    o.h = 4.2 * sm(0, 5, d) + n * 3.4 + f * 0.7 + 1.6 * k;
    for (let i = 0; i < 6; i++) { const rock = m.rock[i] + (m.dark[i] - m.rock[i]) * dull; o.c[i] = rock + (m.gold[i] - rock) * gold; }
  };
  const p = painter({at, m, W, H: W, res: RES});
  while (p.step()) { /* every row */ }
  return [p.out.day, p.out.night].map(px => { const c = document.createElement('canvas'); c.width = c.height = W; c.getContext('2d').putImageData(new ImageData(px, W, W), 0, 0); return c; });
}

/* A ring of loose sand grains, lit and shaded, so it shows on the sand by day and at night; soft: over a soft ring of light and shade. */
function sandRing(x, R, {wide, grains, soft = false, size}) {
  const rnd = looks(7), spread = () => rnd() + rnd() + rnd() - 1.5;
  if (soft) for (const [off, c, a] of [[wide * 0.7, HUD.smoke, 0.34], [-wide * 0.5, HUD.ringLit, 0.5]]) {
    const half = wide * 1.7, r = R + off, out = r + half;
    disc(x, out, radial(x, out, [[(r - half) / out, rgba(c, 0)], [r / out, rgba(c, a)], [1, rgba(c, 0)]]));
  }
  for (let i = 0; i < grains; i++) {
    const a = rnd() * TAU, r = R + spread() * wide, px = Math.cos(a) * r, py = Math.sin(a) * r, s = size * (0.45 + 0.55 * rnd());
    disc(x, s, rgba(HUD.smoke, 0.45), px + 0.6, py + 0.7);
    disc(x, s, rgba(mix(HUD.grain[0], HUD.grain[1], rnd()), 0.95), px, py);
  }
}

/* A button's soft dark hollow. */
const hollow = r => x => disc(x, r * 1.04, radial(x, r * 1.04, [[0, rgba(HUD.smoke, 0.62)], [0.74, rgba(HUD.smoke, 0.5)], [1, rgba(HUD.smoke, 0)]], r * 0.3));

/* The buttons' pictures, by button id. */
const PICTURES = {
  water(x) {   // a flask
    x.translate(0, 1.5);
    x.fillStyle = linear(x, -7, 0, 7, 0, ['#9fd4ff', '#4794d8', '#1f4f86']);
    x.beginPath(); x.moveTo(-2.6, -9); x.lineTo(2.6, -9); x.quadraticCurveTo(2.4, -4.5, 6, -2); x.quadraticCurveTo(9, 8.5, 3, 9); x.lineTo(-3, 9); x.quadraticCurveTo(-9, 8.5, -6, -2); x.quadraticCurveTo(-2.4, -4.5, -2.6, -9); x.fill();
    x.fillStyle = '#c99a62'; pill(x, -3, -12.5, 6, 4.5);
    light(x, -2.8, 1.5, 2.2, 5, 0xffffff, 0.85);
  },
  device(x) {   // the iron stake with its steel cap
    x.translate(0, 0.8);
    const steel = ['#ffffff', '#d3dbea', '#7c869c'];
    for (const [l, t, w, h, r, cols] of [[-3, -5, 6, 15, [0, 0, 3, 3], ['#8d92a6', '#5c6074', '#2a2c38']], [-8, -11.5, 16, 6.5, 3, steel], [-4.6, -1, 9.2, 2.6, 1.3, steel]]) {
      x.fillStyle = linear(x, l, 0, l + w, 0, cols); x.beginPath(); x.roundRect(l, t, w, h, r); x.fill();
    }
  },
  ride(x) {   // the two crossed hooks that hold the worm (README 10.10)
    x.lineCap = 'round';
    for (const side of [-1, 1]) {
      x.save(); x.scale(side, 1); x.rotate(0.5);
      for (const [w, c, o] of [[3.4, '#5a6074', 0], [2.2, '#c2cadb', -0.3], [0.9, '#ffffff', -0.7]]) {
        x.lineWidth = w; x.strokeStyle = c;
        x.beginPath(); x.moveTo(o, 13); x.lineTo(o, -7); x.bezierCurveTo(o, -14, 9 + o, -14, 8.5 + o, -6.5); x.stroke();
      }
      x.lineWidth = 3.8; x.strokeStyle = '#b07a44'; x.beginPath(); x.moveTo(0, 13); x.lineTo(0, 6.5); x.stroke();
      x.restore();
    }
  },
  dismount(x) {   // a figure on the sand, an arrow down to it
    x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#f7f1e4';
    x.save(); x.translate(-4.5, 10); x.scale(1.25, 1.25);
    x.lineWidth = 2; x.beginPath(); x.moveTo(-2, 0); x.lineTo(-0.4, -5); x.lineTo(2, 0); x.stroke();
    x.lineWidth = 3; x.beginPath(); x.moveTo(-0.3, -5.4); x.lineTo(0, -8.6); x.stroke();
    disc(x, 1.9, '#f7f1e4', 0.3, -12);
    x.restore();
    x.fillStyle = linear(x, 0, 8.5, 0, 15.5, ['#f0d49a', 'rgba(190,140,80,0)']); x.beginPath(); x.ellipse(0, 13, 13, 3.4, 0, 0, TAU); x.fill();
    x.strokeStyle = rgba(HUD.gold); x.lineWidth = 2.2; x.beginPath(); x.moveTo(6, -9); x.lineTo(6, 5); x.moveTo(2.4, 1.6); x.lineTo(6, 5.4); x.lineTo(9.6, 1.6); x.stroke();
  },
};

/* The joystick's thumb: smooth and pale, its shade on the sand under it. */
const thumb = ([lit, mid, dark]) => x => {
  light(x, 1.5, 2.5, 24, 24, HUD.smoke, 0.45);
  disc(x, 18, radial(x, 18, [[0, rgba(lit, 0.75)], [0.7, rgba(mid, 0.5)], [1, rgba(dark, 0.3)]], 1, 0, 0, -6, -7));
};

/* ---- the textures ---- */

/* The HUD's textures, once per game; btnR: the buttons' radius. */
export function hudTextures(scene, btnR) {
  if (scene.textures.exists(ATLAS)) return;
  const [day, night] = goldRing(), ring = pic => x => x.drawImage(pic, -19, -19, 38, 38);
  const cells = {
    glow: glowing(0.45), 'glow-wide': glowing(0.6), 'glow-button': glowing(0.78),
    rest: x => { x.fillStyle = rgba(HUD.rest, 0.3); pill(x, -1.7, -BAR_REST / 2, 3.4, BAR_REST); },
    notch, head: head(false), 'head-hot': head(true), gem: gem(false), 'gem-left': gem(true), 'ring-day': ring(day), 'ring-night': ring(night),
    hollow: hollow(btnR), grains: x => sandRing(x, btnR - 1, {wide: 1.1, grains: Math.round(btnR * 6.5), size: 0.9}),
    'thumb-day': thumb(HUD.thumb[0]), 'thumb-night': thumb(HUD.thumb[1]),
    ripple: x => sandRing(x, RIPPLE_R, {wide: 1.6, grains: 0, soft: true}), ...PICTURES,
  };
  for (let h = BAR_REST; h <= BAR_MAX; h++) cells[`bar-${h}`] = bar(h);
  const names = Object.keys(cells), px = BOX;
  const tex = scene.textures.createCanvas(ATLAS, COLS * px, Math.ceil(names.length / COLS) * px), ctx = tex.getContext();
  names.forEach((name, i) => {
    const l = (i % COLS) * px, t = Math.floor(i / COLS) * px;
    ctx.save(); ctx.beginPath(); ctx.rect(l, t, px, px); ctx.clip(); ctx.translate(l + px / 2, t + px / 2); ctx.scale(RES, RES);
    cells[name](ctx);
    ctx.restore();
    tex.add(name, 0, l, t, px, px);
  });
  tex.refresh();
  own(scene, STRIP, METER.w + 20, METER.h + 20, x => {
    x.shadowColor = rgba(HUD.smoke, 0.75); x.shadowBlur = 9 * RES; x.fillStyle = rgba(HUD.smoke, 0.5);
    pill(x, 5 - METER.w / 2, -8, METER.w - 10, 16);
  });
}

/* The joystick's ring of sand at radius R (silent: the fine line of grains of the silent ring), once per size; returns its key. */
export function stickTexture(scene, R, silent) {
  const key = `sr-hud-stick-${silent ? 'silent-' : ''}${Math.round(R * 10)}`, look = silent ? {wide: 0.5, grains: 110, size: 1.1} : {wide: 2.2, grains: 420, soft: true, size: 1.5};
  if (!scene.textures.exists(key)) own(scene, key, 2 * R + 24, 2 * R + 24, x => sandRing(x, R, look));
  return key;
}

/* A picture w by h CSS pixels in a texture of its own. */
function own(scene, key, w, h, paint) {
  const tex = scene.textures.createCanvas(key, Math.ceil(w * RES), Math.ceil(h * RES)), ctx = tex.getContext();
  ctx.translate(tex.width / 2, tex.height / 2); ctx.scale(RES, RES);
  paint(ctx);
  tex.refresh();
}
export const OWN_SCALE = 1 / RES;   // an image of such a texture at its size in CSS pixels
