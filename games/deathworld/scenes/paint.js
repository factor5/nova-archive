/* Deadly Zone: everything the field shows, painted in code into canvases once per run (README section 5): soft gradients and natural
   shapes, no outlines. Plain canvas work, no Phaser; field.js turns the canvases into textures. All animals face right. */
import {ICON} from './icons.js';

export const PX = 2;   // canvas pixels per world unit for the small pictures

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
/* One leaf from (0, 0) along +x, dark at its stem and lit towards its tip. */
function leaf(c, len, wide, dark, lit, a) {
  const g = c.createLinearGradient(0, -wide * 0.4, len, wide * 0.4);
  g.addColorStop(0, rgba(dark, a)); g.addColorStop(0.55, rgba(mix(dark, lit, 0.55), a)); g.addColorStop(1, rgba(lit, a));
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * 0.3, -wide, len * 0.75, -wide * 0.7, len, 0); c.bezierCurveTo(len * 0.75, wide * 0.7, len * 0.3, wide, 0, 0); c.fill();
}
function fern(c, r, x, y, size, dark, lit, a) {
  const n = 6 + Math.floor(r() * 4), turn = r() * 6.28;
  for (let i = 0; i < n; i++) {
    c.save(); c.translate(x, y); c.rotate(turn + i * 6.28 / n + (r() - 0.5) * 0.5);
    leaf(c, size * (0.7 + r() * 0.5), size * (0.16 + r() * 0.1), dark, mix(dark, lit, 0.5 + r() * 0.5), a);
    c.restore();
  }
}

/* The jungle floor, w × h world units round the city: trampled and warm near the walls, dark and dense away from them. */
export const ground = (w, h, seed) => ({w: Math.ceil(w), h: Math.ceil(h), draw(c) {
  const r = looks(seed), far = Math.hypot(w, h) / 2;
  c.save(); c.translate(w / 2, h / 2);
  const g = c.createRadialGradient(0, 0, 30, 0, 0, far);
  g.addColorStop(0, '#4a4028'); g.addColorStop(0.22, '#2b3322'); g.addColorStop(0.48, '#13241a'); g.addColorStop(1, '#070f0b');
  c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h);
  for (let i = 0; i < 130; i++) {   // moss, puddles of shade
    const x = (r() - 0.5) * w, y = (r() - 0.5) * h, s = 14 + r() * 36, d = r() < 0.55;
    ball(c, x, y, s, s * (0.5 + r() * 0.5), [[0, d ? 'rgba(4,9,6,.34)' : 'rgba(74,104,62,.16)'], [1, d ? 'rgba(4,9,6,0)' : 'rgba(74,104,62,0)']], r() * 3);
  }
  for (let i = 0; i < 260; i++) {
    const a = r() * 6.28, d = 84 + Math.sqrt(r()) * (far - 84), f = Math.min(1, (d - 84) / 90);
    fern(c, r, Math.cos(a) * d, Math.sin(a) * d, 7 + 13 * f * (0.5 + r()), [9, 20, 14], mix([58, 84, 50], [34, 70, 52], r()), 0.35 + 0.3 * f);
  }
  c.restore();
}});

/* The leaves over everything that comes: thick from `from` outwards, nothing inside it. */
export const canopy = (w, h, seed, from) => ({w: Math.ceil(w), h: Math.ceil(h), draw(c) {
  const r = looks(seed + 77), far = Math.hypot(w, h) / 2;
  c.save(); c.translate(w / 2, h / 2);
  const list = Array.from({length: 230}, () => ({a: r() * 6.28, d: from + 26 + Math.pow(r(), 0.8) * (far - from)})).sort((p, q) => q.d - p.d);
  for (const {a, d} of list) {
    const x = Math.cos(a) * d, y = Math.sin(a) * d, s = 20 + r() * 22;
    ball(c, x, y, s * 1.2, s * 1.2, [[0, 'rgba(2,7,5,.6)'], [1, 'rgba(2,7,5,0)']]);
    fern(c, r, x, y, s, [6, 15, 11], mix([30, 62, 44], [62, 88, 48], r() * r()), 0.92);
  }
  c.globalCompositeOperation = 'destination-in';   // fade in, so there is no edge to the leaves
  const g = c.createRadialGradient(0, 0, from, 0, 0, from + 60);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
  c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h);
  c.restore();
}});

/* The city inside its walls: warm ground and close-packed roofs. */
export const HOUSES = [[-30, -28, 20, 15], [-7, -31, 17, 13], [15, -29, 15, 18], [33, -26, 13, 16], [-33, -8, 14, 18], [31, -3, 17, 19], [-32, 14, 17, 15], [-31, 32, 18, 13], [-9, 31, 18, 15], [12, 32, 16, 14], [32, 22, 14, 22], [-13, -11, 14, 14], [14, 12, 15, 15], [-13, 12, 14, 13], [13, -9, 14, 13]];
export const city = seed => centred(124, 124, c => {
  const r = looks(seed + 5);
  ball(c, 0, 0, 62, 62, [[0, 'rgba(255,196,120,.55)'], [0.6, 'rgba(196,120,60,.36)'], [1, 'rgba(120,70,30,0)']]);
  const g = c.createRadialGradient(0, 0, 4, 0, 0, 66);
  g.addColorStop(0, '#8a6238'); g.addColorStop(1, '#33281c');
  c.fillStyle = g; c.beginPath(); c.roundRect(-47, -47, 94, 94, 12); c.fill();
  for (const [x, y, w, h] of HOUSES) {
    ball(c, x + 3, y + 4, w * 0.75, h * 0.75, [[0, 'rgba(12,7,3,.6)'], [1, 'rgba(12,7,3,0)']]);
    const k = 0.75 + r() * 0.5, roof = c.createLinearGradient(x - w / 2, y - h / 2, x + w / 2, y + h / 2);
    roof.addColorStop(0, rgba([150 * k, 122 * k, 92 * k], 1)); roof.addColorStop(0.5, rgba([92 * k, 74 * k, 60 * k], 1)); roof.addColorStop(1, rgba([48 * k, 40 * k, 36 * k], 1));
    c.fillStyle = roof; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 4); c.fill();
  }
  ball(c, 0, 0, 10, 10, [[0, '#f2d9a8'], [0.5, '#9a7a52'], [1, '#4a3a2a']]);
});

/* A piece of wall lying along x, and what is left of it when it has gone. */
export const wallPiece = () => centred(24, 18, c => {
  ball(c, 0, 4, 12, 7, [[0, 'rgba(4,6,4,.7)'], [1, 'rgba(4,6,4,0)']]);
  const g = c.createLinearGradient(0, -6, 0, 6);
  g.addColorStop(0, '#d2c3a4'); g.addColorStop(0.45, '#8f826c'); g.addColorStop(1, '#40392f');
  c.fillStyle = g; c.beginPath(); c.roundRect(-10.5, -6, 21, 12, 4.5); c.fill();
  ball(c, -3, -2, 6, 2.4, [[0, 'rgba(255,244,214,.4)'], [1, 'rgba(255,244,214,0)']]);
});
export const rubble = () => centred(24, 18, c => {
  const r = looks(3);
  for (let i = 0; i < 9; i++) { const s = 1.6 + r() * 2.6; ball(c, (r() - 0.5) * 18, (r() - 0.5) * 9, s, s * 0.8, [[0, '#8a7c66'], [0.7, '#4a4135'], [1, 'rgba(40,34,28,0)']], r() * 3); }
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
export const drone = () => centred(24, 24, c => {
  for (const x of [-6, 6]) for (const y of [-6, 6]) ball(c, x, y, 5, 5, [[0, 'rgba(236,246,255,.75)'], [0.7, 'rgba(180,205,226,.4)'], [1, 'rgba(180,205,226,0)']]);
  ball(c, 0, 0, 5.4, 5.4, [[0, '#ffffff'], [0.5, '#b8c6d2'], [1, '#4c5966']]);
});
/* An order's icon on a soft dark disc. */
export const badge = name => centred(28, 28, c => {
  ball(c, 0, 0, 14, 14, [[0, 'rgba(16,12,8,.95)'], [0.7, 'rgba(16,12,8,.85)'], [1, 'rgba(16,12,8,0)']]);
  c.translate(-8, -8); c.scale(16 / 24, 16 / 24);
  const g = c.createLinearGradient(0, 0, 0, 24); g.addColorStop(0, '#fff0cf'); g.addColorStop(1, '#ffc273');
  c.fillStyle = g; c.fill(new Path2D(ICON[name]), 'evenodd');
});
