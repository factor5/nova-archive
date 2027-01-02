/* Wildward: the map, painted in code for each size of the screen and each look (README sections 7 and 17): the ground, then the paths, then
   what stands on it. Plain canvas work in the map's own units, no Phaser; map.js (this folder) turns the canvas into a texture,
   and the key cuts its pictures out of the same canvas. */
import {pathLine, smooth} from '../sim/map.js';
import {PATH_WIDE, landAt} from '../tuning.js';
import {bridge, town} from './built.js';

let C = landAt(0);   // the colours of the land being painted

/* A small seeded generator for looks only: the same map always looks the same. */
function looks(a) {
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const TAU = Math.PI * 2;
const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
const css = ([r, g, b], a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
function dot(c, x, y, r, colour, ry = r) { c.fillStyle = colour; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, TAU); c.fill(); }
function stroke(c, line, width, colour) {
  c.strokeStyle = colour; c.lineWidth = width; c.lineCap = c.lineJoin = 'round';
  c.beginPath(); line.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
}
const near = (line, x, y) => line.reduce((d, p) => Math.min(d, Math.hypot(p[0] - x, p[1] - y)), Infinity);
/* An uneven oval; `by` grows it by so many units. */
function patch(c, r, o, by, colour) {
  const n = 14, at = Array.from({length: n}, (_, i) => { const a = i / n * TAU, f = 0.94 + r() * 0.12; return [o.x + Math.cos(a) * (o.rx + by) * f, o.y + Math.sin(a) * (o.ry + by) * f]; });
  c.fillStyle = colour; c.beginPath();
  at.forEach((p, i) => { const q = at[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (!i) { const z = at[n - 1]; c.moveTo((z[0] + p[0]) / 2, (z[1] + p[1]) / 2); } c.quadraticCurveTo(p[0], p[1], m[0], m[1]); });
  c.fill();
}
/* `n` random spots inside an oval. */
const spots = (r, o, n, fn) => { for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()); fn(o.x + Math.cos(a) * o.rx * d, o.y + Math.sin(a) * o.ry * d); } };

function tree(c, r, x, y, s) {
  const lit = mix(C.leaf, C.leafLit, r());
  dot(c, x + s * 0.3, y + s * 0.4, s, 'rgba(8,16,8,.45)');
  dot(c, x, y, s, css(mix(lit, [0, 0, 0], 0.45)));
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r(); dot(c, x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.42, css(mix(lit, [0, 0, 0], 0.22 + 0.16 * Math.sin(a)))); }
  dot(c, x - s * 0.2, y - s * 0.25, s * 0.5, css(lit));
}
/* What a fire leaves of a tree. */
function stump(c, r, x, y, s) {
  dot(c, x + s * 0.2, y + s * 0.3, s * 0.6, 'rgba(6,6,8,.5)');
  if (r() < 0.45) stroke(c, [[x, y], [x + (r() - 0.5) * s, y - s * (1 + r())]], s * 0.28, 'rgb(24,20,22)');   // a trunk that still stands
  dot(c, x, y, s * 0.36, 'rgb(20,17,19)'); dot(c, x - s * 0.06, y - s * 0.08, s * 0.2, r() < 0.2 ? 'rgb(176,74,34)' : 'rgb(74,66,66)');
}
function boulder(c, r, x, y, s) {
  const n = 7, at = Array.from({length: n}, (_, i) => { const a = i / n * TAU + r() * 0.5, d = s * (0.8 + r() * 0.3); return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85]; });
  const top = [x - s * 0.15, y - s * 0.25];
  dot(c, x + s * 0.25, y + s * 0.35, s, 'rgba(10,10,12,.5)', s * 0.8);
  at.forEach((p, i) => {
    const q = at[(i + 1) % n], light = 0.5 - 0.5 * Math.sin(Math.atan2((p[1] + q[1]) / 2 - y, (p[0] + q[0]) / 2 - x) + 0.6);
    c.fillStyle = c.strokeStyle = css(mix(C.rockDark, C.rockLit, light)); c.lineWidth = 0.4;
    c.beginPath(); c.moveTo(...top); c.lineTo(...p); c.lineTo(...q); c.closePath(); c.fill(); c.stroke();
  });
}
/* A sign at the map's edge: an arrow along the path, into the map or out of it. */
function sign(c, line, out) {
  const [p, q] = out ? [line.at(-6), line.at(-1)] : [line[0], line[5]], a = Math.atan2(q[1] - p[1], q[0] - p[0]);
  const from = out ? line.at(-1) : line[0], s = out ? -1 : 1, x = from[0] + Math.cos(a) * 15 * s, y = from[1] + Math.sin(a) * 15 * s;
  dot(c, x, y, 12.5, 'rgba(12,14,10,.85)');
  c.save(); c.translate(x, y); c.rotate(a);
  c.fillStyle = css(out ? C.out : C.in); c.beginPath(); c.moveTo(9.5, 0); c.lineTo(0, -8); c.lineTo(0, -3.2); c.lineTo(-8.5, -3.2); c.lineTo(-8.5, 3.2); c.lineTo(0, 3.2); c.lineTo(0, 8); c.closePath(); c.fill();
  c.restore();
}

/* The whole map on a new canvas, `px` canvas pixels to a unit, in a look (lookAt, ../tuning.js). Nothing but the colours
   and what people have built changes from wave to wave: every tree and rock stays where it was. */
export function paintMap(map, px, look) {
  C = landAt(look.land);
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d'), r = looks(map.width * 7 + map.height);
  canvas.width = Math.round(map.width * px); canvas.height = Math.round(map.height * px);
  c.scale(canvas.width / map.width, canvas.height / map.height);
  const lines = map.paths.map(p => ({p, line: pathLine(map, p)})), way = lines.flatMap(l => l.line);
  const river = smooth(map.river.line), soil = smooth(map.soil.line), all = {x: map.width / 2, y: map.height / 2, rx: map.width * 0.75, ry: map.height * 0.75};

  // open ground
  c.fillStyle = css(C.ground); c.fillRect(0, 0, map.width, map.height);
  spots(r, all, 240, (x, y) => dot(c, x, y, 10 + r() * 22, css(r() < 0.5 ? C.groundLit : C.groundDark, 0.1), 7 + r() * 12));
  spots(r, all, 1500, (x, y) => stroke(c, [[x, y], [x + r() * 2 - 1, y - 1.5 - r() * 2]], 0.6, css(r() < 0.5 ? C.groundLit : C.groundDark, 0.6)));

  // soft soil: turned earth with small mounds
  stroke(c, soil, map.soil.width + 5, css(C.soil, 0.35)); stroke(c, soil, map.soil.width, css(C.soil));
  soil.forEach(([x, y]) => { for (let i = 0; i < 3; i++) { const u = x + (r() - 0.5) * map.soil.width * 0.8, v = y + (r() - 0.5) * map.soil.width * 0.8; dot(c, u, v, 2.6, css(C.soilDark), 1.7); dot(c, u - 0.4, v - 0.7, 1.9, css(C.soilLit), 1); } });

  // meadows: bright grass and flowers
  const meadow = (m, r) => {
    patch(c, r, m, 4, css(C.meadow, 0.4)); patch(c, r, m, 0, css(C.meadow));
    spots(r, m, 170, (x, y) => stroke(c, [[x, y], [x + r() * 2 - 1, y - 3]], 0.8, css(C.meadowLit, 0.8)));
    spots(r, m, 46, (x, y) => dot(c, x, y, 1.1 + r() * 0.5, css(C.flowers[r() * C.flowers.length | 0])));
  };
  // what the people have changed has a generator of its own, so that everything else stays where it was
  const own = looks(7);
  map.meadow.forEach(m => meadow(m, m.planted ? own : r));
  for (const f of map.forest) { const under = f.burnt ? [38, 33, 34] : C.under; patch(c, r, f, 5, css(under, 0.45)); patch(c, r, f, 0, css(under, f.burnt ? 0.85 : 1)); }
  for (const o of map.rock) patch(c, r, o, 2, css(C.rockDark, 0.6));

  // the river
  stroke(c, river, map.river.width + 5, css(C.bank)); stroke(c, river, map.river.width, css(C.water)); stroke(c, river, map.river.width * 0.5, css(C.waterLit, 0.25));
  river.forEach(([x, y]) => { const u = x + r() * 6, v = y + (r() - 0.5) * map.river.width * 0.7; stroke(c, [[u, v], [u + 5, v + 0.5]], 0.8, css(C.foam, 0.45)); });

  // the paths: all edges first, so that junctions stay open; then signs of use
  const ends = Object.values(map.nodes);
  for (const [grow, colour] of [[4, css(C.pathEdge)], [0, css(C.path)]]) {
    for (const {line} of lines) stroke(c, line, PATH_WIDE + grow, colour);
    for (const n of ends) if (!n.kind || n.kind === 'deadEnd') dot(c, n.x, n.y, (n.kind ? PATH_WIDE * 1.15 : PATH_WIDE * 0.85) + grow / 2, colour);
  }
  for (const [x, y] of way) for (let i = 0; i < 2; i++) dot(c, x + (r() - 0.5) * PATH_WIDE * 0.8, y + (r() - 0.5) * PATH_WIDE * 0.8, 0.5 + r() * 0.5, css(r() < 0.5 ? C.pathEdge : C.pathLit, 0.6));

  // the bridges, each along its path
  for (const f of map.fords) {
    const {line} = lines.reduce((a, b) => near(a.line, f.x, f.y) <= near(b.line, f.x, f.y) ? a : b);
    const i = line.findIndex(p => Math.hypot(p[0] - f.x, p[1] - f.y) === near(line, f.x, f.y)), p = line[Math.max(0, i - 1)], q = line[Math.min(line.length - 1, i + 1)];
    c.save(); c.translate(f.x, f.y); c.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
    bridge(c, map.river.width, look.age);
    if (look.gone) { c.fillStyle = 'rgba(8,8,13,.84)'; c.fillRect(-map.river.width / 2 - 9, -14, map.river.width + 18, 28); }
    c.restore();
  }

  // what stands on the ground, from north to south, never on a path
  const things = [];
  for (const o of map.rock) spots(r, o, Math.round(o.rx * o.ry / 14) + 6, (x, y) => things.push({x, y, s: 5 + r() * 4, room: 3, draw: boulder}));
  for (const f of map.forest) spots(r, f, Math.round(f.rx * f.ry / 13), (x, y) => things.push({x, y, s: 5 + r() * 2.6, room: 1.5, draw: tree, burnt: f.burnt}));
  for (const t of things.sort((a, b) => a.y - b.y)) if (near(way, t.x, t.y) > PATH_WIDE / 2 + t.s + t.room - 1 && near(river, t.x, t.y) > map.river.width / 2 + t.s) {
    if (t.burnt) { for (let i = 0; i < 8; i++) r(); stump(c, own, t.x, t.y, t.s); }   // as often as tree() calls it
    else t.draw(c, r, t.x, t.y, t.s);
  }
  // a dead end is closed off by boulders on the far side of its clearing
  for (const {p, line} of lines) if (map.nodes[p.to].kind === 'deadEnd') {
    const n = map.nodes[p.to], from = line.at(-6), a = Math.atan2(n.y - from[1], n.x - from[0]);
    for (const k of [-1.7, -1.15, -0.6, 0, 0.6, 1.15, 1.7]) boulder(c, r, n.x + Math.cos(a + k) * PATH_WIDE * 1.75, n.y + Math.sin(a + k) * PATH_WIDE * 1.75, 6);
  }

  town(c, map, look);
  for (const {p, line} of lines) { if (map.nodes[p.from].kind === 'entry') sign(c, line, false); if (map.nodes[p.to].kind === 'exit') sign(c, line, true); }
  return canvas;
}
