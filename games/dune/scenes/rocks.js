/* Spice Run: the rocks (README 10.7, ideas 105 to 107), sandstone ledges (style B of the author's prototype), each painted once at
   the level's start with the one light source (light.js), into three canvases the world shows as images:
   - the rock: small stones and gravel round it (106), sand drifted against its storm side (107, in the level's sand colours), a side
     wall toward the lower right with soft layers in the stone, and a lit top face with a stone texture; the silhouette stays crisp,
     with a clear change from sand to stone, and no drawn outline;
   - its shadow (105): the silhouette in black, blurred, which the world lays to the lower right, longer by day, shorter, softer and
     fainter at night (light.js shadow);
   - its moonlit rim (88): the pale top-left edge of the silhouette, which the world lays over it as night falls.
   The world tints the rock and its shadow with the light, as it tints the sand. rockOutline() is pure; paintRock() needs a Canvas 2D
   context. */
import {COL, looks, mix} from './look.js';

const TAU = Math.PI * 2;
const rgba = (c, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
const tone = (c, d) => {   // a colour d lighter (or darker) in every channel
  const f = v => Math.max(0, Math.min(255, v + d));
  return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255);
};

/* A rock's canvas, in units: its radius r times this on each side (room for the side wall, the gravel, the drift and the blur). */
export const ROCK_BOX = 4;

/* A seed for one rock's look from the run's seed, apart from the sand's and the worms' looks. */
const rockSeed = (seed, level, i) => (seed ^ Math.imul(level + 1, 0x9E3779B1) ^ Math.imul(i + 1, 0x85EBCA77)) >>> 0;

/* A rock's silhouette, relative to its middle: an irregular outline of 8 to 10 corners inside r, small enough that the top face
   and its side wall together (paintRock moves both half the wall's height up and left) cover about the rock's radius r, where you
   are safe, no more. The same rock of the same run always gets the same outline. */
export function rockOutline(seed, level, i, r) {
  const R = looks(rockSeed(seed, level, i)), rnd = (a, b) => a + R() * (b - a), m = 8 + Math.floor(R() * 3), a0 = R() * TAU;
  return Array.from({length: m}, (_, k) => {
    const a = a0 + k / m * TAU + rnd(-0.2, 0.2), f = rnd(0.88, 1.06) * 0.8;
    return {x: Math.cos(a) * r * f, y: Math.sin(a) * r * f};
  });
}

/* The outline traced with its corners rounded (rr units), moved by dx, dy: crisp, but never sharp-cornered. */
function trace(x, pts, rr, dx = 0, dy = 0) {
  const n = pts.length;
  x.beginPath();
  x.moveTo((pts[n - 1].x + pts[0].x) / 2 + dx, (pts[n - 1].y + pts[0].y) / 2 + dy);
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; x.arcTo(a.x + dx, a.y + dy, b.x + dx, b.y + dy, rr); }
  x.closePath();
}

/* Paint rock o ({x, y, r}, the i-th of the level) into three cleared canvases of ROCK_BOX * r units a side, k pixels a unit, its
   middle at their middle: img (the rock), shadow and rim. pal: the level's sand in day colours (light.js sandPalette); night:
   whether the level is played at night (the shadow's blur is softer then); L: the look values (tuning.js). */
export function paintRock({img, shadow, rim}, o, {seed, level, i, k, pal, night, L}) {
  const r = o.r, c0 = r * ROCK_BOX / 2, pts = rockOutline(seed, level, i, r), R = looks(rockSeed(seed, level, i) + 3);
  // the side wall's height, and the top face moved up and left by half of it so the rock as seen stays centred on o
  const hgt = r * 0.32, ox = -hgt * 0.45 / 2, oy = -hgt / 2;
  const rnd = (a, b) => a + R() * (b - a), shape = (x, dx, dy) => trace(x, pts, 6, dx + ox, dy + oy);
  for (const x of [img, shadow, rim]) { x.setTransform(k, 0, 0, k, k * c0, k * c0); x.lineJoin = 'round'; }
  // gravel round it (106): small stones, each softly shaded, with a tiny shadow to the lower right
  for (let n = 0; n < 18; n++) {
    const a = rnd(0, TAU), d = r * (0.95 + Math.pow(R(), 1.6) * 0.8), px = Math.cos(a) * d, py = Math.sin(a) * d, pr = rnd(0.9, 2.4), tn = rnd(-14, 14);
    img.fillStyle = rgba(COL.figShadow, 0.16); img.beginPath(); img.ellipse(px + pr * 0.5, py + pr * 0.6, pr, pr * 0.8, 0, 0, TAU); img.fill();
    const g = img.createRadialGradient(px - pr * 0.4, py - pr * 0.4, 0, px, py, pr);
    g.addColorStop(0, rgba(tone(COL.stoneLit, tn))); g.addColorStop(1, rgba(tone(COL.stone, tn - 20)));
    img.fillStyle = g; img.beginPath(); img.arc(px, py, pr, 0, TAU); img.fill();
  }
  // sand drifted against its storm side, the top (107): a soft pile, lit on its top left
  const dg = img.createRadialGradient(-r * 0.25, -r * 0.92, 0, 0, -r * 0.78, r * 0.85);
  dg.addColorStop(0, rgba(pal.lit, 0.9)); dg.addColorStop(0.55, rgba(pal.base, 0.55)); dg.addColorStop(1, rgba(pal.base, 0));
  img.fillStyle = dg; img.beginPath(); img.ellipse(0, -r * 0.78, r, r * 0.5, 0, 0, TAU); img.fill();
  // the side wall: the silhouette stacked toward the lower right, darker toward the sand, with soft layers in the stone
  for (let s = hgt; s > 0; s -= 0.25) {
    const band = 0.5 + 0.5 * Math.sin(s * 0.9), t = s / hgt;
    img.fillStyle = rgba(mix(mix(COL.stoneDark, COL.stone, 0.4 + 0.07 * band), COL.stoneDeep, 0.3 * (1 - t)));
    shape(img, s * 0.45, s); img.fill();
  }
  // the top face: lit from the top left, with a fine stone texture
  img.save(); shape(img, 0, 0); img.clip();
  const g = img.createLinearGradient(-r, -r, r * 0.8, r * 0.8);
  g.addColorStop(0, rgba(COL.stoneLit)); g.addColorStop(1, rgba(mix(COL.stone, COL.stoneLit, 0.25)));
  img.fillStyle = g; img.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
  for (let n = 0; n < 46; n++) {   // soft flecks, lighter and darker, never hard spots
    const px = (R() - 0.5) * 2 * r, py = (R() - 0.5) * 2 * r, pr = 1 + R() * 3, c = R() < 0.5 ? COL.stoneLit : COL.stoneDeep;
    const f = img.createRadialGradient(px, py, 0, px, py, pr);
    f.addColorStop(0, rgba(c, c === COL.stoneLit ? 0.22 : 0.16)); f.addColorStop(1, rgba(c, 0));
    img.fillStyle = f; img.fillRect(px - pr, py - pr, 2 * pr, 2 * pr);
  }
  img.restore();
  // the shadow: the silhouette from the foot of its wall, in black, blurred (drawn far off the canvas so only its shadow lands,
  // which blurs on every browser); softer on a night level
  const far = r * ROCK_BOX * 2;
  shadow.save();
  shadow.shadowColor = '#000'; shadow.shadowBlur = r * L.rockBlur * (night ? L.shadowSoft : 1) * k; shadow.shadowOffsetX = far * k;
  shadow.fillStyle = '#000'; shape(shadow, r * 0.14 - far, r * 0.3); shadow.fill();
  shadow.restore();
  // the moonlit rim: the silhouette in moonlight, less itself moved toward the lower right, so only its top-left edge stays,
  // fading inward
  rim.fillStyle = rgba(COL.moon); shape(rim, 0, 0); rim.fill();
  rim.globalCompositeOperation = 'destination-out'; rim.globalAlpha = 0.42;
  const step = Math.max(1, r / 30);
  for (const d of [1, 1.8, 2.7, 3.8]) { shape(rim, d * 0.8 * step, d * step); rim.fill(); }
  rim.globalCompositeOperation = 'source-over'; rim.globalAlpha = 1;
}
