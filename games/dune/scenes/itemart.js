/* Spice Run: the pictures of the flask, the water and the device (README 10.14, items.js), painted once per game with Canvas 2D into two
   textures: soft gradients, no outlines. What is white there is tinted as it is drawn. Colours are in look.js (ITEM); the shapes are the
   author's pick from the prototype (style B, worn and dusty). */
import {COL, ITEM, looks, mix} from './look.js';
import {vnoise} from './sand.js';

const WHITE = 0xffffff;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const f = clamp((x - a) / (b - a)); return f * f * (3 - 2 * f); };
const rgba = (c, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;

const BOX = 128, RING_BOX = 224, COLS = 8;   // a cell's pixels, a ring's, and the cells across a texture
export const ITEM_IMAGES = {atlas: 'sr-items', box: BOX}, RING_IMAGES = {atlas: 'sr-thumps', box: RING_BOX};   // for the world's pools (worm.js, imagePool)
export const CELL = 28, FOOT = 24, TALL = 17;   // a cell of the flask or the stake shows CELL units, the stake's foot FOOT down it; the stake is TALL to its cap
export const WET = 1.3;     // a puddle's cell reaches this many of its radii

/* The thump's ring in STEPS pictures, from radius R0 to R1, each showing SPAN units each way. */
const STEPS = 16, R0 = 7, R1 = 50;
export const SPAN = 60;
const radius = i => R0 + (R1 - R0) * i / (STEPS - 1);
/* The picture for a ring f of its way out (0 to 1), and the size it is shown at (from its middle to its edge). */
export function ringStep(f) {
  const step = Math.round(clamp(f) * (STEPS - 1));
  return {step, half: SPAN * (R0 + (R1 - R0) * clamp(f)) / radius(step)};
}

/* ---- painting ---- */

/* A gradient from x0, y0 to x1, y1 over cols, evenly spaced: colours, or [colour, alpha]. */
function blend(x, x0, y0, x1, y1, cols) {
  const g = x.createLinearGradient(x0, y0, x1, y1);
  cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), Array.isArray(c) ? rgba(...c) : rgba(c)));
  return g;
}
/* A soft oval spot. */
function spot(x, px, py, rx, ry, c, a) {
  const g = x.createRadialGradient(0, 0, 0, 0, 0, rx);
  for (const [at, f] of [[0, 1], [0.5, 0.45], [1, 0]]) g.addColorStop(at, rgba(c, a * f));
  x.save(); x.translate(px, py); x.scale(1, ry / rx);
  x.fillStyle = g; x.fillRect(-rx, -rx, 2 * rx, 2 * rx);
  x.restore();
}
function box(x, l, t, w, h, r, fill) { x.fillStyle = fill; x.beginPath(); x.roundRect(l, t, w, h, r); x.fill(); }

/* The flask on its side, its middle at 0, 0: dull blue glass under a little dust, a cork, a wide scuffed strap, its loose end on the sand. */
function paintFlask(x) {
  const turn = -1.05;
  x.lineCap = 'round';
  for (const [w, c, dy] of [[1.9, ITEM.strapEnd[0], 0.25], [1.18, ITEM.strapEnd[1], -0.12]]) {
    x.lineWidth = w; x.strokeStyle = rgba(c);
    x.beginPath(); x.moveTo(-5.5, -3 + dy); x.bezierCurveTo(-13, dy, -11, 6 + dy, -4, 7 + dy); x.stroke();
  }
  x.save(); x.rotate(turn); x.scale(0.84, 0.84);
  box(x, -2.6, -12.6, 5.2, 5, 1.3, blend(x, -2.6, 0, 2.6, 0, ITEM.cork));
  x.beginPath(); x.moveTo(-2.4, -9); x.lineTo(2.4, -9); x.quadraticCurveTo(2.3, -4.5, 6, -2); x.quadraticCurveTo(9, 8.5, 3, 9); x.lineTo(-3, 9);
  x.quadraticCurveTo(-9, 8.5, -6, -2); x.quadraticCurveTo(-2.3, -4.5, -2.4, -9); x.closePath();
  x.fillStyle = rgba(ITEM.glass); x.fill(); x.clip();
  x.rotate(-turn);   // the light stays at the top left, however it lies
  x.fillStyle = blend(x, -5, -8, 5, 8, ITEM.glassLight); x.fillRect(-15, -15, 30, 30);
  spot(x, 1, 4.6, 7, 2.2, ITEM.glassGlow, 0.25);   // light gathered low in the glass
  spot(x, -2.5, -3.6, 3.4, 0.9, WHITE, 0.5);
  x.rotate(turn); box(x, -10, 0.2, 20, 3.8, 0, blend(x, -8, 0, 8, 0, ITEM.strap));
  const R = looks(5);
  for (let i = 0; i < 9; i++) spot(x, R() * 14 - 7, 0.8 + R() * 2.6, 0.5 + R() * 1.6, 0.22, ITEM.scuff, 0.75);
  x.rotate(-turn);
  for (let i = 0; i < 16; i++) spot(x, R() * 18 - 9, R() * 14 - 6, 1.2 + R() * 2.4, 0.8 + R(), ITEM.dust, 0.3);
  x.restore();
}

/* The stake's shaft, its foot at 0, 0: rusty iron with a collar, dusty at the foot. */
function paintShaft(x) {
  box(x, -2.4, -TALL + 0.4, 4.8, TALL + 1, [0, 0, 1.6, 1.6], blend(x, -2.4, 0, 2.4, 0, ITEM.shaft));
  box(x, -3.4, -10.6, 6.8, 2, 0.9, blend(x, -3.4, 0, 3.4, 0, ITEM.collar));
  const R = looks(9);
  x.save(); x.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 12; i++) spot(x, R() * 5 - 2.5, -R() * TALL, 0.8 + R() * 1.4, 1 + R() * 1.6, ITEM.rust, 0.5);
  spot(x, 0, 0, 4.5, 5.5, ITEM.dust, 0.75);
  x.restore();
}

/* Its cap, with the thin rod it rides on: dull, dented steel with dust on it. */
function paintCap(x) {
  box(x, -1.1, -TALL - 1, 2.2, 9, 0.5, blend(x, -1.1, 0, 1.1, 0, ITEM.rod));
  x.fillStyle = blend(x, -6, -20, 6, -17, ITEM.cap);
  x.beginPath(); x.moveTo(-5.4, -20.6); x.quadraticCurveTo(-2, -21.4, 0.8, -20.7); x.quadraticCurveTo(3, -20, 5.6, -20.4);
  x.quadraticCurveTo(7, -19, 6.1, -16.6); x.quadraticCurveTo(0, -15.9, -6, -16.4); x.quadraticCurveTo(-7, -19, -5.4, -20.6); x.fill();
  const R = looks(3);
  x.save(); x.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 7; i++) spot(x, R() * 11 - 5.5, -20 + R() * 3, 0.6 + R() * 1.5, 0.3 + R() * 0.5, ITEM.dents[i % 2], 0.55);
  spot(x, 1.5, -20.6, 5.5, 1.3, ITEM.dust, 0.85);
  x.restore();
}

/* A canvas of a cell's size. */
function canvas() {
  const c = document.createElement('canvas');
  c.width = c.height = BOX;
  return {c, x: c.getContext('2d')};
}
/* A picture painted in units, its 0, 0 at the middle of the cell, y down it. */
function picture(paint, y) {
  const {c, x} = canvas(), k = BOX / CELL;
  x.setTransform(k, 0, 0, k, BOX / 2, y * k);
  paint(x);
  return c;
}
/* Its pale edge toward the light: its silhouette in moonlight, less the same moved to the lower right. */
function rim(p) {
  const {c, x} = canvas();
  x.drawImage(p, 0, 0);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = rgba(COL.moon); x.fillRect(0, 0, BOX, BOX);
  x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 0.5;
  for (const d of [2, 3.5, 5.5]) x.drawImage(p, d * 0.7, d);
  return c;
}

/* A cell painted pixel by pixel: f(u, v), -1 to 1 from its middle, gives [colour, alpha]. */
const pixels = f => (x, l, t, n) => {
  const d = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [c, a] = f((i + 0.5) / n * 2 - 1, (j + 0.5) / n * 2 - 1), o = (j * n + i) * 4;
    d.data[o] = c >> 16; d.data[o + 1] = (c >> 8) & 255; d.data[o + 2] = c & 255; d.data[o + 3] = 255 * clamp(a);
  }
  x.putImageData(d, l, t);
};
/* A white cell: f(r, u, v), r from its middle, gives the alpha. */
const white = f => pixels((u, v) => [WHITE, f(Math.hypot(u, v), u, v)]);

/* A texture of cells, n pixels each: cells: name to paint(x, left, top, n). */
function sheet(scene, key, n, cells) {
  const names = Object.keys(cells), tex = scene.textures.createCanvas(key, COLS * n, Math.ceil(names.length / COLS) * n), x = tex.getContext();
  names.forEach((name, i) => {
    const l = i % COLS * n, t = Math.floor(i / COLS) * n;
    cells[name](x, l, t, n);
    tex.add(name, 0, l, t, n, n);
  });
  tex.refresh();
}

/* How far out of a puddle a place is (1: its shore), uneven. */
const shore = (u, v, seed) => Math.hypot(u, v) * WET + 0.13 * (vnoise(u * 2.2 + 9, v * 2.2 + 9, seed) - 0.5) + 0.05 * (vnoise(u * 9 + 9, v * 9 + 9, seed) - 0.5);

function itemCells() {
  const cells = {
    glow: white(r => Math.pow(1 - Math.min(1, r * r), 2)),
    dot: white(r => smooth(1, 0.35, r)),
    thin: white(r => Math.exp(-Math.pow((r - 0.8) / 0.07, 2))),                              // a thin soft ring, at 0.8 of the cell's half
    soft: white(r => Math.exp(-Math.pow((r - 0.62) / 0.17, 2)) * smooth(1, 0.85, r)),        // a wide one: ripples and splashes
    glint: white((r, u, v) => Math.exp(-r * r * 60) + smooth(1, 0.2, r) * 0.7 * (Math.exp(-u * u * 900) + Math.exp(-v * v * 900)) * Math.exp(-r * 2.2)),
    damp: white((r, u, v) => smooth(1.12, 0.8, shore(u, v, 4))),
    edge: white((r, u, v) => { const d = shore(u, v, 4); return smooth(1.12, 0.88, d) * smooth(0.55, 0.92, d); }),
    water: pixels((u, v) => {
      const d = shore(u, v, 21), deep = smooth(1, 0.35, d), sky = clamp(0.5 - 0.55 * (u * 0.6 + v * 0.8) + 0.25 * (vnoise(u * 2 + 5, v * 5 + 5, 8) - 0.5));
      return [mix(mix(...ITEM.water, deep), COL.waterHi, sky * 0.5 * deep), smooth(1.01, 0.86, d) * (0.62 + 0.3 * deep)];
    }),
    sheen: white((r, u, v) => smooth(0.62, 0.1, Math.hypot(u + 0.2, (v + 0.25) * 1.5)) * smooth(0.5, 0.8, vnoise(u * 2.4 + 3, v * 9 + 3, 31))),
  };
  for (const [name, paint, y] of [['flask', paintFlask, CELL / 2], ['shaft', paintShaft, FOOT], ['cap', paintCap, FOOT]]) {
    const p = picture(paint, y);
    cells[name] = (x, l, t) => x.drawImage(p, l, t);
    cells[`${name}-rim`] = (x, l, t) => x.drawImage(rim(p), l, t);
  }
  return cells;
}

/* The thump's rings: three low swells of sand, one behind the other, uneven, each picture in two halves: what the light catches (toward the top
   left) and what lies in shade. How far out a pixel is, its unevenness and the way it faces are the same in every picture, so they are worked
   out once, and a picture skips what its swells do not reach. */
function ringCells() {
  const n = RING_BOX, all = n * n, out = new Float32Array(all), broken = new Float32Array(all), toward = new Float32Array(all);
  for (let o = 0; o < all; o++) {
    const x = ((o % n + 0.5) / n * 2 - 1) * SPAN, y = ((Math.floor(o / n) + 0.5) / n * 2 - 1) * SPAN, r = Math.hypot(x, y);
    out[o] = r + 2.4 * (vnoise(x / 15 + 20, y / 15 + 20, 6) - 0.5);
    broken[o] = 0.55 + 0.6 * vnoise(x / 6 + 40, y / 6 + 40, 12);
    toward[o] = (x * 0.6 + y * 0.8) / r;
  }
  const paint = R => {
    const lit = new ImageData(n, n), dark = new ImageData(n, n), swells = [[R, 1], [R - 5.6, 0.6], [R - 11.2, 0.32]].filter(([at]) => at >= 3);
    lit.data.fill(255); dark.data.fill(255);
    for (let o = 0; o < all; o++) {
      let h = 0, slope = 0;
      for (const [at, a] of swells) {
        const z = (out[o] - at) / 2.3;
        if (z > 3 || z < -3) continue;
        const e = a * Math.exp(-z * z);
        h += e; slope -= 2 * z * e;
      }
      const face = 0.75 * slope * toward[o];   // its side toward the light
      lit.data[o * 4 + 3] = h && 255 * clamp(broken[o] * (0.5 * h + Math.max(0, face)));
      dark.data[o * 4 + 3] = h && 255 * clamp(broken[o] * (0.12 * h + Math.max(0, -face)));
    }
    return {lit, dark};
  };
  const cells = {glow: () => {}};   // the cell a pool's images are made with
  for (let i = 0; i < STEPS; i++) for (const [half, d] of Object.entries(paint(radius(i)))) cells[`${half}-${i}`] = (x, l, t) => x.putImageData(d, l, t);
  return cells;
}

/* Both textures, once per game. */
export function itemTextures(scene) {
  if (scene.textures.exists(ITEM_IMAGES.atlas)) return;
  sheet(scene, ITEM_IMAGES.atlas, BOX, itemCells());
  sheet(scene, RING_IMAGES.atlas, RING_BOX, ringCells());
}
