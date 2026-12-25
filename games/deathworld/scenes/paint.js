/* Deadly Zone: everything the field shows, painted in code into canvases once per run (README section 5): soft gradients and natural
   shapes, no outlines. Plain canvas work, no Phaser; field.js turns the canvases into textures. All animals face right. */
import {ICON} from './icons.js';

export const PX = 4;   // canvas pixels per world unit for the small pictures; the ground and the leaves use the screen's own (k)

/* A small seeded generator for looks only, never the rules' streams. */
export function looks(seed) {
  let a = (seed ^ 0x9e3779b9) >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const rgba = ([r, g, b], a) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);

/* fn draws in world units with (0, 0) at the middle of a w × h box. */
const centred = (w, h, fn) => ({w: w * PX, h: h * PX, draw(c) { c.save(); c.scale(PX, PX); c.translate(w / 2, h / 2); fn(c); c.restore(); }});
function ball(c, x, y, rx, ry, stops, turn = 0) {
  c.save(); c.translate(x, y); c.rotate(turn); c.scale(rx, ry);
  const g = c.createRadialGradient(-0.25, -0.3, 0, 0, 0, 1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, Math.PI * 2); c.fill(); c.restore();
}
/* A lens from (0, 0) along +x: a leaf's shape. */
function lens(c, len, wide, bend = 0) {
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * 0.28, -wide + bend, len * 0.72, -wide * 0.72 + bend, len, bend); c.bezierCurveTo(len * 0.72, wide * 0.72 + bend, len * 0.28, wide + bend, 0, 0); c.fill();
}
/* One leaf from (0, 0) along +x, dark at its stem and lit towards its tip. */
function leaf(c, len, wide, dark, lit, a) {
  const g = c.createLinearGradient(0, -wide * 0.4, len, wide * 0.4);
  g.addColorStop(0, rgba(dark, a)); g.addColorStop(0.55, rgba(mix(dark, lit, 0.55), a)); g.addColorStop(1, rgba(lit, a));
  c.fillStyle = g; lens(c, len, wide);
}
/* A broad leaf seen close: the leaf, a shaded half (its fold) and soft veins that fade towards the rim. */
function broad(c, len, wide, dark, lit) {
  leaf(c, len, wide, dark, lit, 1);
  const half = c.createLinearGradient(0, 0, 0, wide);
  half.addColorStop(0, rgba(mix(dark, [0, 0, 0], 0.4), 0.6)); half.addColorStop(1, rgba(dark, 0));
  c.fillStyle = half; c.beginPath(); c.moveTo(0, 0); c.lineTo(len, 0); c.bezierCurveTo(len * 0.72, wide * 0.72, len * 0.28, wide, 0, 0); c.fill();
  const vein = c.createLinearGradient(0, 0, len, 0), pale = mix(lit, [220, 235, 170], 0.35);
  vein.addColorStop(0, rgba(pale, 0.5)); vein.addColorStop(1, rgba(pale, 0));
  c.fillStyle = vein; lens(c, len * 0.96, wide * 0.09);
  for (let i = 1; i < 6; i++) for (const s of [-1, 1]) {
    c.save(); c.translate(len * i * 0.14, 0); c.rotate(s * 0.75);
    const l = wide * (0.95 - Math.abs(i - 2.6) * 0.16), v = c.createLinearGradient(0, 0, l, 0);
    v.addColorStop(0, rgba(pale, 0.34)); v.addColorStop(1, rgba(pale, 0));
    c.fillStyle = v; lens(c, l, wide * 0.055); c.restore();
  }
}
/* A fern's frond along +x: a stem with pairs of leaflets that shrink towards its tip. */
function frond(c, r, len, dark, lit) {
  const n = 13;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const u = (i + 0.6) / n, l = len * 0.3 * Math.sin(Math.PI * Math.min(1, 0.22 + u * 0.78)) + len * 0.03;
    c.save(); c.translate(u * len, Math.sin(u * 1.6) * len * 0.07); c.rotate(s * (1.15 - u * 0.5) + 0.1);
    leaf(c, l, l * 0.2, mix(dark, lit, u * 0.3), mix(dark, lit, (s < 0 ? 1 : 0.6) * (0.75 + r() * 0.25)), 1); c.restore();
  }
  const g = c.createLinearGradient(0, 0, len, 0); g.addColorStop(0, rgba(mix(dark, lit, 0.7), 1)); g.addColorStop(1, rgba(lit, 0.5));
  c.fillStyle = g; lens(c, len, len * 0.02, len * 0.05);
}

/* Plants seen from above, each about 1 unit in radius, painted once at `px` pixels a unit and then stamped many times. */
const GREENS = [[[8, 22, 15], [52, 98, 58]], [[9, 20, 12], [84, 112, 52]], [[6, 20, 18], [38, 88, 72]], [[12, 20, 10], [104, 116, 50]]];
const around = (r, n, fn) => { for (let i = 0; i < n; i++) fn(i * 6.283 / n + (r() - 0.5) * 0.4, i); };
const PLANTS = {
  fern: (c, r, [dark, lit]) => around(r, 9, a => { c.save(); c.rotate(a); frond(c, r, 0.8 + r() * 0.2, dark, lit); c.restore(); }),
  broadleaf: (c, r, [dark, lit]) => {
    for (const [n, len, f] of [[8, 1, 0.55], [6, 0.74, 0.8], [4, 0.44, 1]]) around(r, n, a => {
      c.save(); c.rotate(a + len * 3); c.translate(0.05, 0); broad(c, len * (0.86 + r() * 0.14), len * 0.25, dark, mix(dark, lit, f * (0.8 + r() * 0.2))); c.restore(); });
  },
  palm: (c, r, [dark, lit]) => around(r, 11, (a, i) => {
    c.save(); c.rotate(a);
    for (let k = 0; k < 15; k++) for (const s of [-1, 1]) {
      const u = 0.1 + k / 15 * 0.86, l = 0.26 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.15)) + 0.03;
      c.save(); c.translate(u, u * u * 0.09); c.rotate(s * (0.95 - u * 0.45) + 0.1); leaf(c, l, 0.024, dark, mix(dark, lit, (s < 0 ? 1 : 0.55) * (i % 2 ? 0.75 : 1)), 1); c.restore();
    }
    c.restore(); }),
  /* a tree crown: many small leaves in clumps, shaded at the rim and below, lit from the upper left */
  crown: (c, r, [dark, lit]) => {
    ball(c, 0, 0, 0.9, 0.9, [[0, rgba(dark, 1)], [0.75, rgba(mix(dark, [0, 0, 0], 0.3), 0.95)], [1, rgba(dark, 0)]]);
    const clumps = Array.from({length: 13}, (_, i) => { const a = i * 2.4, d = 0.66 * Math.sqrt((i + 0.4) / 13); return [Math.cos(a) * d, Math.sin(a) * d, 0.24 + r() * 0.1]; }).sort((p, q) => q[0] + q[1] - p[0] - p[1]);
    for (const [x, y, s] of clumps) {
      ball(c, x + 0.05, y + 0.07, s * 1.15, s * 1.15, [[0, 'rgba(2,8,5,.7)'], [1, 'rgba(2,8,5,0)']]);
      for (let i = 0; i < 26; i++) {
        const a = r() * 6.283, d = s * (1 - i / 26) * (0.8 + r() * 0.3), u = Math.cos(a) * d, v = Math.sin(a) * d;
        const light = Math.max(0, Math.min(1, 0.5 - (x + y) * 0.35 - (u + v) / s * 0.3)) * (0.55 + 0.45 * i / 26);
        c.save(); c.translate(x + u, y + v); c.rotate(a + (r() - 0.5)); leaf(c, 0.13 + r() * 0.06, 0.042, dark, mix(dark, lit, light * 1.15), 1); c.restore();
      }
    }
  },
};
/* Every plant in every green: [{kind, img, r}], img a canvas with the plant in its middle. */
function nursery(r, unit, kinds) {
  return kinds.flatMap(kind => GREENS.map(green => {
    const img = document.createElement('canvas'), s = Math.ceil(unit * 2.2);
    img.width = img.height = s;
    const c = img.getContext('2d');
    c.translate(s / 2, s / 2); c.scale(unit, unit); PLANTS[kind](c, r, green);
    return {kind, img, half: s / 2 / unit};
  }));
}
/* Stamps a plant of radius size at (x, y); crowns keep their light side, the rest turn any way. */
function stamp(c, r, plant, x, y, size, alpha) {
  ball(c, x + size * 0.1, y + size * 0.14, size * 1.05, size * 1.05, [[0, `rgba(1,6,4,${0.75 * alpha})`], [0.6, `rgba(1,6,4,${0.5 * alpha})`], [1, 'rgba(1,6,4,0)']]);
  c.save(); c.translate(x, y); c.rotate(plant.kind === 'crown' ? (r() - 0.5) * 0.6 : r() * 6.283); c.scale(size, size); c.globalAlpha = alpha;
  c.drawImage(plant.img, -plant.half, -plant.half, plant.half * 2, plant.half * 2); c.restore();
}

/* The jungle floor, w × h world units round the city at k pixels a unit: trampled and warm near the walls, dense away from them. */
export const ground = (w, h, seed, k) => ({w: Math.ceil(w * k), h: Math.ceil(h * k), draw(c) {
  const r = looks(seed), far = Math.hypot(w, h) / 2, plants = nursery(r, 11 * k, ['fern', 'broadleaf']);
  c.save(); c.scale(k, k); c.translate(w / 2, h / 2);
  const g = c.createRadialGradient(0, 0, 24, 0, 0, far);
  g.addColorStop(0, '#54482e'); g.addColorStop(0.16, '#343a26'); g.addColorStop(0.42, '#182b1e'); g.addColorStop(1, '#0a150f');
  c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h);
  for (let i = 0; i < 190; i++) {   // moss, puddles of shade
    const x = (r() - 0.5) * w, y = (r() - 0.5) * h, s = 8 + r() * 32, d = r() < 0.5;
    ball(c, x, y, s, s * (0.5 + r() * 0.5), [[0, d ? 'rgba(4,9,6,.32)' : 'rgba(86,116,66,.17)'], [1, d ? 'rgba(4,9,6,0)' : 'rgba(86,116,66,0)']], r() * 3);
  }
  for (let i = 0; i < 1500; i++) {   // grass, fallen leaves and pebbles: the trampled ground is never flat
    const a = r() * 6.283, d = 40 + Math.sqrt(r()) * (far - 40), x = Math.cos(a) * d, y = Math.sin(a) * d, near = d < 95;
    if (r() < 0.14) { const s = 0.5 + r() * 1.1; ball(c, x, y, s, s * 0.8, [[0, near ? '#8d8062' : '#56604c'], [1, 'rgba(24,26,18,.2)']], r() * 3); continue; }
    c.save(); c.translate(x, y); c.rotate(r() * 6.283);
    leaf(c, 1.6 + r() * 3, 0.45 + r() * 0.5, [18, 28, 16], near ? mix([112, 98, 56], [74, 92, 48], r()) : mix([44, 74, 44], [70, 96, 52], r()), 0.55); c.restore();
  }
  for (let i = 0; i < 210; i++) {   // low plants, sparse near the walls
    const a = r() * 6.283, d = 66 + Math.pow(r(), 0.6) * (far - 66), f = Math.min(1, (d - 66) / 100);
    stamp(c, r, plants[Math.floor(r() * plants.length)], Math.cos(a) * d, Math.sin(a) * d, 4 + 7 * f * (0.5 + r()), 0.5 + 0.2 * f);
  }
  c.restore();
}});

/* The leaves over everything that comes: thick from `from` outwards, nothing inside it. */
export const canopy = (w, h, seed, from, k) => ({w: Math.ceil(w * k), h: Math.ceil(h * k), draw(c) {
  const r = looks(seed + 77), far = Math.hypot(w, h) / 2, all = nursery(r, 26 * k, ['crown', 'palm', 'broadleaf', 'fern']);
  const pick = kind => { const l = all.filter(p => p.kind === kind); return l[Math.floor(r() * l.length)]; };
  c.save(); c.scale(k, k); c.translate(w / 2, h / 2);
  const area = w * h / 1000, places = [];   // spread evenly: each plant keeps off the ones before it
  for (let i = 0; i < area * 9; i++) {
    const x = (r() - 0.5) * (w + 20), y = (r() - 0.5) * (h + 20), d = Math.hypot(x, y);
    if (d > from + 8 && places.every(p => Math.hypot(p.x - x, p.y - y) > 12)) places.push({x, y, d});
  }
  places.sort((p, q) => q.d - p.d);
  for (const {x, y, d} of places) {
    const f = Math.min(1, (d - from) / 90), roll = r(), kind = roll < 0.36 * f + 0.1 ? 'crown' : roll < 0.6 ? 'palm' : roll < 0.82 ? 'broadleaf' : 'fern';
    stamp(c, r, pick(kind), x, y, (kind === 'crown' ? 24 : kind === 'palm' ? 19 : 14) * (0.8 + r() * 0.5), 1);
  }
  const shade = c.createRadialGradient(0, 0, from, 0, 0, far);   // deeper away from the city's light
  shade.addColorStop(0, 'rgba(4,10,8,0)'); shade.addColorStop(1, 'rgba(3,8,8,.42)');
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = shade; c.fillRect(-w / 2, -h / 2, w, h);
  c.globalCompositeOperation = 'destination-in';   // fade in, so there is no edge to the leaves
  const g = c.createRadialGradient(0, 0, from, 0, 0, from + 34);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
  c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h);
  c.restore();
}});

/* The city inside its walls: four quarters of tiled houses, paved streets from the gates and a square in the middle, where people
   come out to fight. Each quarter's houses are [x, y, w, h], outwards from the centre. */
const QUARTERS = [
  [[27, 26.5, 9, 11], [16, 28, 10, 8], [7.5, 27, 5, 9], [28, 14.5, 7, 9.5], [27, 6.8, 9.5, 4.8], [17.5, 17, 11, 10], [7.6, 16.5, 5, 9], [17.5, 8, 7.5, 5]],
  [[25, 28, 14, 7], [12, 28, 9.5, 8], [28.5, 18, 7, 10], [28, 8, 8, 8], [19.5, 19.5, 7.5, 8], [10, 18.5, 9, 7], [18, 9, 8, 7]],
  [[28, 28, 8, 8], [18, 26, 9, 12], [8.5, 28.5, 7, 7], [28.5, 16, 7, 13], [27, 6.5, 10, 4.6], [18.5, 14.5, 9, 7], [8.2, 18.5, 6.5, 9.5], [16.5, 7.2, 6, 5]],
  [[28.5, 24, 7, 15], [19, 28.5, 9, 7], [8.8, 27.5, 7.6, 9], [28, 9.5, 8, 10], [18, 18.5, 11, 9], [7.8, 16.5, 5.4, 8.5], [18.5, 8.5, 8.5, 7]]];
export const HOUSES = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([sx, sy], q) => QUARTERS[q].map(([x, y, w, h]) => [x * sx, y * sy, w, h]));
const ROOFS = [[172, 96, 64], [150, 116, 84], [124, 104, 96], [186, 132, 82], [112, 92, 104], [142, 84, 66]];
function house(c, r, x, y, w, h) {
  ball(c, x + 1.3, y + 1.8, w * 0.72, h * 0.74, [[0, 'rgba(10,6,3,.75)'], [0.7, 'rgba(10,6,3,.45)'], [1, 'rgba(10,6,3,0)']]);
  c.save(); c.translate(x, y);
  if (h > w) { c.rotate(Math.PI / 2); [w, h] = [h, w]; }   // the ridge runs along the longer side
  const base = mix(ROOFS[Math.floor(r() * ROOFS.length)], [120, 100, 80], r() * 0.35);
  c.save(); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 0.9); c.clip();
  for (const s of [-1, 1]) {   // two slopes, one in the light; rows of tiles, each row shaded towards the next
    const k = s < 0 ? 1.18 : 0.62, rows = 4;
    for (let i = 0; i < rows; i++) {
      const y0 = s * h / 2 * i / rows, y1 = s * h / 2 * (i + 1) / rows, g = c.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, rgba(base.map(v => Math.min(255, v * k * 0.74)), 1)); g.addColorStop(1, rgba(base.map(v => Math.min(255, v * k * 1.08)), 1));
      c.fillStyle = g; c.fillRect(-w / 2, Math.min(y0, y1), w, h / 2 / rows + 0.05);
      for (let x0 = -w / 2 + (i % 2) * 0.55; x0 < w / 2; x0 += 1.1) { const q = r(); ball(c, x0 + 0.55, (y0 + y1) / 2, 0.55, h / 4 / rows * 1.1, [[0, q < 0.5 ? 'rgba(255,226,180,.16)' : 'rgba(20,10,6,.16)'], [1, 'rgba(0,0,0,0)']]); }
    }
  }
  ball(c, 0, 0, w * 0.52, 0.55, [[0, 'rgba(255,232,196,.75)'], [1, 'rgba(255,220,180,0)']]);   // the ridge
  c.restore();
  const cx = (r() < 0.5 ? -1 : 1) * w * 0.27, cy = -h * 0.2;   // a chimney
  ball(c, cx + 0.5, cy + 0.6, 1.3, 1.2, [[0, 'rgba(10,6,4,.7)'], [1, 'rgba(10,6,4,0)']]);
  ball(c, cx, cy, 0.95, 0.9, [[0, '#cdb79a'], [0.6, '#7c6552'], [1, '#43362d']]); ball(c, cx, cy, 0.45, 0.42, [[0, '#120c08'], [1, 'rgba(18,12,8,.3)']]);
  for (const s of [-1, 1]) if (r() < 0.6) {   // a lit window in the roof
    const wx = -cx * (0.4 + r() * 0.8), wy = s * h * 0.29;
    ball(c, wx, wy, 1.7, 1.5, [[0, 'rgba(255,196,104,.65)'], [1, 'rgba(255,170,80,0)']]);
    c.fillStyle = '#ffe3a0'; c.beginPath(); c.roundRect(wx - 0.62, wy - 0.5, 1.24, 1, 0.3); c.fill();
  }
  c.restore();
}
export const city = seed => centred(84, 84, c => {
  const r = looks(seed + 5);
  ball(c, 0, 0, 42, 42, [[0, 'rgba(255,196,120,.5)'], [0.7, 'rgba(196,120,60,.34)'], [1, 'rgba(120,70,30,0)']]);
  c.save(); c.beginPath(); c.roundRect(-34, -34, 68, 68, 7); c.clip();
  const g = c.createRadialGradient(0, 0, 3, 0, 0, 46);
  g.addColorStop(0, '#a08058'); g.addColorStop(0.5, '#6a5238'); g.addColorStop(1, '#362a1e');
  c.fillStyle = g; c.fillRect(-34, -34, 68, 68);
  for (let y = -33; y < 34; y += 1.25) for (let x = -33 + (Math.round(y / 1.25) & 1) * 0.8; x < 34; x += 1.6) {   // paving
    const q = r(); ball(c, x + (q - 0.5) * 0.4, y, 0.85, 0.62, [[0, `rgba(${196 + q * 40 | 0},${166 + q * 34 | 0},${124 + q * 24 | 0},${0.2 + q * 0.26})`], [1, 'rgba(40,28,18,.12)']]);
  }
  for (const [x, y, w, h] of HOUSES) house(c, r, x, y, w, h);
  for (const [x, y] of [[-10.5, -10.5], [10.5, 10.5], [-10.5, 10.5], [10.5, -10.5]]) {   // small trees at the square's corners
    ball(c, x + 0.6, y + 0.8, 2.6, 2.4, [[0, 'rgba(8,8,4,.6)'], [1, 'rgba(8,8,4,0)']]);
    for (let i = 0; i < 14; i++) { const a = i * 2.4, d = 1.5 * Math.sqrt(1 - i / 14); ball(c, x + Math.cos(a) * d, y + Math.sin(a) * d, 0.95, 0.85, [[0, rgba(mix([66, 92, 44], [150, 170, 84], i / 14), 1)], [1, 'rgba(26,42,20,.25)']]); }
  }
  ball(c, 0.5, 0.7, 4, 3.8, [[0, 'rgba(12,8,4,.7)'], [1, 'rgba(12,8,4,0)']]);   // the well in the square
  ball(c, 0, 0, 3, 3, [[0, '#e2cfa6'], [0.6, '#a08a68'], [1, '#54442f']]); ball(c, 0, 0, 1.9, 1.9, [[0, '#8fc4d8'], [0.6, '#2f5a70'], [1, '#152a36']]);
  c.restore();
});

/* A piece of wall lying along x, of rough stones in three rows, and what is left of it when it has gone. */
export const wallPiece = () => centred(19, 14, c => {
  const r = looks(11);
  ball(c, 0.4, 2.8, 9, 5, [[0, 'rgba(4,6,4,.75)'], [1, 'rgba(4,6,4,0)']]);
  const g = c.createLinearGradient(0, -4.2, 0, 4.2);
  g.addColorStop(0, '#a89878'); g.addColorStop(0.5, '#6e614c'); g.addColorStop(1, '#2f2920');
  c.fillStyle = g; c.beginPath(); c.roundRect(-7.6, -4.2, 15.2, 8.4, 2); c.fill();
  [-2.8, -0.1, 2.6].forEach((y, n) => { for (let x = -7.3; x < 7.2;) {   // blocks of different lengths, lit from above
    const w = Math.min(2 + r() * 2.4, 7.4 - x), k = [1.1, 0.86, 0.6][n] * (0.82 + r() * 0.3), s = c.createLinearGradient(0, y - 1.2, w * 0.2, y + 1.2);
    s.addColorStop(0, rgba([206 * k, 190 * k, 156 * k], 1)); s.addColorStop(1, rgba([118 * k, 104 * k, 84 * k], 1));
    c.fillStyle = s; c.beginPath(); c.roundRect(x + 0.12, y - 1.15, w - 0.24, 2.3, 0.7); c.fill();
    x += w;
  } });
});
export const rubble = () => centred(19, 14, c => {
  const r = looks(3);
  for (let i = 0; i < 16; i++) { const s = 0.7 + r() * 1.5; ball(c, (r() - 0.5) * 14, (r() - 0.5) * 8, s, s * 0.8, [[0, '#8a7c66'], [0.7, '#4a4135'], [1, 'rgba(40,34,28,0)']], r() * 3); }
});

const PLATE = [[0, '#f3ead2'], [0.45, '#b3a88e'], [1, '#5a5344']];
/* A small quick animal: a low, round back, six legs, pale eyes. */
export const swarm = (armoured, deaf) => centred(22, 18, c => {
  ball(c, 0, 1.5, 9, 6.5, [[0, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]);
  for (const s of [-1, 1]) for (const x of [-3.5, 0, 3.5]) ball(c, x * 1.2, s * 4.8, 3, 1.1, [[0, '#8d7b52'], [1, 'rgba(70,60,36,0)']], s * (1.1 - x * 0.1));
  ball(c, -1, 0, 6.6, 4.6, [[0, '#c0aa70'], [0.5, '#7b7044'], [1, '#33331f']]);
  ball(c, 5.2, 0, 3.2, 2.9, [[0, '#cbb67e'], [0.6, '#7d6f45'], [1, '#39361f']]);
  if (armoured) for (const x of [-4.4, -1.2, 2]) ball(c, x, 0, 2.7, 4.5, PLATE);
  if (deaf) for (const s of [-1, 1]) ball(c, 4.2, s * 2.7, 2.7, 1.9, [[0, '#fbdcc8'], [0.6, '#c88a78'], [1, 'rgba(120,60,50,.2)']], s * 0.5);
  for (const s of [-1, 1]) ball(c, 6.9, s * 1.3, 0.9, 0.9, [[0, '#fffbe0'], [1, '#e6dc8c']]);
});

/* A long, low hunter: tail, haunches, shoulders, a wide head. */
export const predator = (armoured, deaf) => centred(62, 38, c => {
  ball(c, -2, 3, 25, 11, [[0, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]);
  for (const [x, s] of [[-9, -1], [-9, 1], [8, -1], [8, 1]]) ball(c, x + 3, s * 9.5, 6, 2.5, [[0, '#8c7f9a'], [0.6, '#544a62'], [1, 'rgba(48,40,60,0)']], s * 0.6);
  const tail = c.createLinearGradient(-30, 0, -8, 0);
  tail.addColorStop(0, 'rgba(60,50,74,0)'); tail.addColorStop(1, '#5d5270');
  c.fillStyle = tail; c.beginPath(); c.moveTo(-30, 5); c.bezierCurveTo(-24, 6, -20, 2, -8, -5); c.lineTo(-8, 5); c.bezierCurveTo(-18, 7, -24, 9, -30, 5); c.fill();
  ball(c, -7, 0, 11, 7.6, [[0, '#9c8fb0'], [0.5, '#5c5070'], [1, '#262032']]);
  ball(c, 5, 0, 11.5, 8.6, [[0, '#aa9dbd'], [0.5, '#64587a'], [1, '#2a2338']]);
  ball(c, 17, 0, 8, 6.4, [[0, '#b8abc8'], [0.55, '#6c5f82'], [1, '#2c253a']]);
  for (let i = 0; i < 6; i++) ball(c, -13 + i * 5, 0, 1.8, 5 - Math.abs(i - 2.5) * 0.5, [[0, 'rgba(28,20,40,.55)'], [1, 'rgba(28,20,40,0)']]);
  if (armoured) for (const [x, w] of [[-13, 6], [-6, 7.4], [1.5, 8.4], [9, 7.6]]) ball(c, x, 0, 4.8, w, PLATE);
  if (deaf) for (const s of [-1, 1]) ball(c, 13.5, s * 5.2, 5, 3.2, [[0, '#fbdcc8'], [0.6, '#c88a78'], [1, 'rgba(120,60,50,.2)']], s * 0.4);
  for (const s of [-1, 1]) ball(c, 21, s * 2.8, 1.5, 1.2, [[0, '#fffbe0'], [1, '#f0c860']]);
});

/* One length of vine along x with its leaves, and the growing tip. Fireproof bark is grey and waxy. */
const VINE = {false: {dark: [22, 44, 20], lit: [132, 176, 72], stem: ['#8fb055', '#46652c', '#1a2c14']}, true: {dark: [48, 48, 50], lit: [196, 192, 184], stem: ['#e2ddd2', '#8c8880', '#3c3b3c']}};
export const vine = fireproof => centred(30, 30, c => {
  const V = VINE[!!fireproof];
  for (const [x, t] of [[-6, -1.1], [-2, 1], [4, -0.8], [7, 1.2]]) { c.save(); c.translate(x, 0); c.rotate(t); leaf(c, 11, 4.2, V.dark, V.lit, 1); c.restore(); }
  ball(c, 0, 0, 12, 3.4, [[0, V.stem[0]], [0.5, V.stem[1]], [1, V.stem[2]]]);
});
export const bud = fireproof => centred(30, 30, c => {
  const V = VINE[!!fireproof];
  for (const t of [-0.9, 0.9, -0.35, 0.35]) { c.save(); c.translate(-4, 0); c.rotate(t); leaf(c, 15, 4.6, V.dark, V.lit, 1); c.restore(); }
  ball(c, 1, 0, 5, 4, [[0, fireproof ? '#fff6e6' : '#f2dc8a'], [0.6, V.stem[1]], [1, V.stem[2]]]);
});

/* Soft light, white, tinted where it is used. */
export const glow = () => ({w: 256, h: 256, draw(c) {
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, a] of [[0, 1], [0.2, 0.72], [0.45, 0.32], [0.7, 0.1], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`);
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
}});
/* A pool of light: wide and even in the middle, fading softly to nothing where it ends. */
export const pool = () => ({w: 256, h: 256, draw(c) {
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, a] of [[0, 0.85], [0.35, 0.72], [0.6, 0.5], [0.78, 0.27], [0.9, 0.09], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`);
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
}});
/* The mood's small light: full nearly to its soft rim. */
export const mood = () => ({w: 64, h: 64, draw(c) {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, a] of [[0, 1], [0.45, 0.85], [0.75, 0.35], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`);
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
}});
/* A soft ring for the siren. */
export const ring = () => ({w: 256, h: 256, draw(c) {
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, a] of [[0, 0], [0.6, 0.02], [0.84, 0.55], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`);
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
}});
/* A streak of light along x, for a shot. */
export const streak = () => ({w: 128, h: 16, draw(c) {
  for (let y = 0; y < 16; y++) {
    const g = c.createLinearGradient(0, 0, 128, 0), a = Math.pow(1 - Math.abs(y - 7.5) / 8, 2);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, `rgba(255,255,255,${a * 0.6})`); g.addColorStop(1, `rgba(255,255,255,${a})`);
    c.fillStyle = g; c.fillRect(0, y, 128, 1);
  }
}});
/* The drone, flying right: a slim hull with swept wings, a tail and a bright lamp in its nose. */
export const drone = () => centred(34, 34, c => {
  ball(c, 9, 0, 7.5, 7.5, [[0, 'rgba(255,250,225,.75)'], [0.4, 'rgba(220,238,255,.3)'], [1, 'rgba(220,238,255,0)']]);
  const wing = (x, y, len, wide, turn, dark, lit) => { c.save(); c.translate(x, y); c.rotate(turn); leaf(c, len, wide, dark, lit, 1); c.restore(); };
  for (const s of [-1, 1]) {
    wing(3, s, 15.5, 2.9, s * 2.05, [70, 84, 98], [206, 220, 232]);
    wing(-7, s * 0.4, 7, 1.6, s * 2.3, [58, 70, 84], [170, 186, 200]);
  }
  ball(c, 0, 0, 10.5, 2.9, [[0, '#ffffff'], [0.45, '#c4d1dc'], [1, '#46525f']]);
  ball(c, 8.2, 0, 1.9, 1.5, [[0, '#ffffff'], [0.6, '#fff0c0'], [1, 'rgba(255,220,140,.3)']]);
});
/* One of the people out in the streets, facing right: shoulders, a head, a spear and a little lamplight round them. */
export const defender = () => centred(13, 13, c => {
  ball(c, 0, 0, 6.4, 6.4, [[0, 'rgba(255,206,130,.5)'], [1, 'rgba(255,190,110,0)']]);
  ball(c, -0.3, 0.5, 2.5, 2.8, [[0, 'rgba(8,5,3,.8)'], [1, 'rgba(8,5,3,0)']]);
  const g = c.createLinearGradient(-1, 0, 6, 0); g.addColorStop(0, '#6a4c30'); g.addColorStop(0.7, '#b99a6c'); g.addColorStop(0.78, '#f4f8ff'); g.addColorStop(1, '#d6e2ee');
  c.save(); c.translate(-0.6, 1.5); c.fillStyle = g; lens(c, 6.4, 0.42); c.restore();
  ball(c, -0.4, 0, 1.6, 2.5, [[0, '#7fc0ea'], [0.6, '#37698f'], [1, '#17324a']]);
  ball(c, 0.25, 0, 1.25, 1.2, [[0, '#ffe0b8'], [0.55, '#b98458'], [1, '#4c3120']]);
});
/* "-1", where one of the people died. */
export const minusOne = () => centred(18, 12, c => {
  ball(c, 0, 0, 8, 5.4, [[0, 'rgba(40,8,4,.8)'], [1, 'rgba(40,8,4,0)']]);
  c.fillStyle = '#ffd9c8'; c.font = '700 9px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('−1', 0, 0.4);
});
/* A wall meter's trough and its fill, lying along x. */
export const trough = () => centred(28, 7, c => { c.fillStyle = 'rgba(5,9,6,.86)'; c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 4; c.beginPath(); c.roundRect(-11.6, -1.3, 23.2, 2.6, 1.3); c.fill(); });
export const fill = () => centred(22, 3, c => { const g = c.createLinearGradient(0, -0.8, 0, 0.8); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#b4b4b4'); c.fillStyle = g; c.beginPath(); c.roundRect(-11, -0.8, 22, 1.6, 0.8); c.fill(); });
/* An order's icon on a soft dark disc. */
export const badge = name => centred(28, 28, c => {
  ball(c, 0, 0, 14, 14, [[0, 'rgba(16,12,8,.95)'], [0.7, 'rgba(16,12,8,.85)'], [1, 'rgba(16,12,8,0)']]);
  c.translate(-8, -8); c.scale(16 / 24, 16 / 24);
  const g = c.createLinearGradient(0, 0, 0, 24); g.addColorStop(0, '#fff0cf'); g.addColorStop(1, '#ffc273');
  c.fillStyle = g; c.fill(new Path2D(ICON[name]), 'evenodd');
});
