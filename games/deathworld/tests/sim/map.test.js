// The hand-made map keeps the rules of the spec (README section 3). Run: node --test games/deathworld/tests/sim/*.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP, pathLine, smooth} from '../../sim/map.js';
import {waysOf} from '../../sim/ways.js';

const ids = kind => Object.keys(MAP.nodes).filter(id => MAP.nodes[id].kind === kind);
const junctions = Object.keys(MAP.nodes).filter(id => !MAP.nodes[id].kind);
const lines = MAP.paths.map(p => ({...p, name: `${p.from}-${p.to}`, line: pathLine(MAP, p)}));
const touching = id => MAP.paths.filter(p => p.from === id || p.to === id);

/* Every place that can be reached from `start` over `paths`. A walk ends at a gate, an exit or a dead end, and never goes back
   out through an entry. */
function reach(start, paths = MAP.paths) {
  const seen = new Set([start]), next = [start];
  while (next.length) {
    const at = next.pop();
    if (at !== start && MAP.nodes[at].kind) continue;
    for (const p of paths) for (const [a, b] of [[p.from, p.to], [p.to, p.from]]) if (a === at && !seen.has(b)) { seen.add(b); next.push(b); }
  }
  return seen;
}
const some = (set, kind) => ids(kind).some(id => set.has(id));

function crossing([a, b], [c, d]) {
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const s1 = side(a, b, c), s2 = side(a, b, d), s3 = side(c, d, a), s4 = side(c, d, b);
  if (s1 * s2 >= 0 || s3 * s4 >= 0) return null;
  const t = s3 / (s3 - s4);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
const crossings = (one, two) => one.slice(1).flatMap((_, i) => two.slice(1).map((_, k) => crossing([one[i], one[i + 1]], [two[k], two[k + 1]])).filter(Boolean));
const inOval = ([x, y], o) => ((x - o.x) / o.rx) ** 2 + ((y - o.y) / o.ry) ** 2 < 1;

test('three ways in, about twelve junctions, two gates, one or two dead ends', () => {
  assert.equal(ids('entry').length, 3);
  assert.ok(Math.abs(junctions.length - 12) <= 2, `${junctions.length} junctions`);
  assert.equal(ids('gate').length, 2);
  assert.ok([1, 2].includes(ids('deadEnd').length));
});

test('paths meet at junctions; every other place is the end of one path', () => {
  for (const id of junctions) assert.ok(touching(id).length >= 3, `${id} joins ${touching(id).length} paths`);
  for (const id of ['entry', 'exit', 'gate', 'deadEnd'].flatMap(ids)) assert.equal(touching(id).length, 1, id);
});

test('ways in and out lie on the edge of the map, and no path leaves it', () => {
  for (const id of [...ids('entry'), ...ids('exit')]) {
    const {x, y} = MAP.nodes[id];
    assert.ok(x === 0 || x === MAP.width || y === 0 || y === MAP.height, id);
  }
  for (const {name, line} of lines) for (const [x, y] of line) assert.ok(x >= 0 && x <= MAP.width && y >= 0 && y <= MAP.height, name);
});

test('every way in has a route to the town and a route past it', () => {
  for (const id of ids('entry')) { const to = reach(id); assert.ok(some(to, 'gate'), `${id} to the town`); assert.ok(some(to, 'exit'), `${id} past the town`); }
});

test('no single closed path keeps the town safe, wherever they come from', () => {
  for (const id of ids('entry')) for (const shut of MAP.paths) {
    if (shut.from === id || shut.to === id) continue;   // its own first path: the barricade never stands there
    assert.ok(some(reach(id, MAP.paths.filter(p => p !== shut)), 'gate'), `from ${id} with ${shut.from}-${shut.to} shut`);
  }
});

test('paths cross only where they meet', () => {
  lines.forEach((p, i) => lines.slice(i + 1).forEach(q => assert.deepEqual(crossings(p.line, q.line), [], `${p.name} and ${q.name}`)));
});

test('paths cross the river at the fords and nowhere else', () => {
  const river = smooth(MAP.river.line), at = lines.flatMap(p => crossings(p.line, river));
  assert.equal(at.length, MAP.fords.length);
  for (const f of MAP.fords) assert.ok(at.some(([x, y]) => Math.hypot(x - f.x, y - f.y) < MAP.river.width / 2), `a path at the ford ${f.x}, ${f.y}`);
});

test('no path runs through rock or the town', () => {
  for (const {name, line} of lines) for (const p of line) {
    for (const r of MAP.rock) assert.ok(!inOval(p, r), `${name} through rock at ${r.x}, ${r.y}`);
    assert.ok(!inOval(p, {...MAP.town, rx: MAP.town.rx - 4, ry: MAP.town.ry - 4}), `${name} into the town`);
  }
});

test('both gates stand in the town wall, and dead ends are away from the town', () => {
  const off = id => Math.hypot((MAP.nodes[id].x - MAP.town.x) / MAP.town.rx, (MAP.nodes[id].y - MAP.town.y) / MAP.town.ry);
  for (const id of ids('gate')) assert.ok(Math.abs(off(id) - 1) < 0.1, `${id}: ${off(id)}`);
  for (const id of ids('deadEnd')) assert.ok(off(id) > 3, `${id}: ${off(id)}`);
});

test('the soft soil crosses the map from edge to edge and runs under a gate', () => {
  const soil = smooth(MAP.soil.line), outside = ([x, y]) => x < 0 || x > MAP.width || y < 0 || y > MAP.height;
  assert.ok(outside(soil[0]) && outside(soil.at(-1)));
  assert.ok(ids('gate').some(id => soil.some(([x, y]) => Math.hypot(x - MAP.nodes[id].x, y - MAP.nodes[id].y) < MAP.soil.width / 2)));
});

test('the barricade stands on a bridge or at the mouth of a dead end, and never shuts a way in', () => {
  const ways = waysOf(MAP), shut = Object.entries(MAP.spots).map(([id, p]) => {
    const at = ways.nearest(p), q = ways.point(at), path = MAP.paths[at.path];
    assert.ok(Math.hypot(q.x - p.x, q.y - p.y) < 6, id);
    assert.ok(MAP.fords.some(f => f.x === p.x && f.y === p.y) || MAP.nodes[path.to].kind === 'deadEnd', id);
    return path;
  });
  assert.equal(new Set(shut).size, shut.length);
  for (const id of ids('entry')) for (const p of shut) { const to = reach(id, MAP.paths.filter(q => q !== p)); assert.ok(some(to, 'gate') && some(to, 'exit'), `${id} with ${p.from}-${p.to} shut`); }
});

test('Sam stands outside the town, and on no path', () => {
  const {sam, town} = MAP;
  assert.ok(((sam.x - town.x) / town.rx) ** 2 + ((sam.y - town.y) / town.ry) ** 2 > 1);
  for (const {name, line} of lines) assert.ok(line.every(([x, y]) => Math.hypot(x - sam.x, y - sam.y) > 10), name);
});
