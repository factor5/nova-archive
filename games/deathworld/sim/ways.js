/* Wildward: how far and which way along the paths (README section 6). A place is {path, s}: a path's number and how far along
   it, in map units. Paths are as map.js lists them; a route is a list of legs {path, from, to}. `shut`, if given, is a place that
   nothing can pass, or a list of them: what has no way to it then is Infinity far. No Phaser and no page (DI-19). */
import {pathLine} from './map.js';

export function waysOf(map, shut = null) {
  const paths = map.paths.map(p => {
    const line = pathLine(map, p), at = [0];
    for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    return {from: p.from, to: p.to, line, at, length: at.at(-1)};
  });
  const ids = Object.keys(map.nodes), bars = [shut ?? []].flat();

  /* For every two nodes the shortest way: how long it is, and the path it starts with. */
  const far = {}, first = {};
  for (const a of ids) { far[a] = {}; first[a] = {}; for (const b of ids) far[a][b] = a === b ? 0 : Infinity; }
  paths.forEach((p, i) => { if (!bars.some(b => b.path === i)) for (const [a, b] of [[p.from, p.to], [p.to, p.from]]) if (p.length < far[a][b]) { far[a][b] = p.length; first[a][b] = i; } });
  for (const k of ids) for (const a of ids) for (const b of ids) if (far[a][k] + far[k][b] < far[a][b]) { far[a][b] = far[a][k] + far[k][b]; first[a][b] = first[a][k]; }

  const ends = ({path, s}) => [{node: paths[path].from, s: 0, d: s}, {node: paths[path].to, s: paths[path].length, d: paths[path].length - s}];

  const beyond = ({path, s}, to) => bars.some(b => path === b.path && (s < b.s) !== (to < b.s));   // the shut place lies between the place and s = to of its path

  const nodeAt = place => ends(place).find(e => e.d === 0)?.node;

  function point({path, s}) {
    const {line, at} = paths[path];
    let i = 1;
    while (i < at.length - 1 && at[i] < s) i++;
    const f = Math.max(0, Math.min(1, (s - at[i - 1]) / (at[i] - at[i - 1])));
    return {x: line[i - 1][0] + (line[i][0] - line[i - 1][0]) * f, y: line[i - 1][1] + (line[i][1] - line[i - 1][1]) * f};
  }

  /* The shortest way between two places: straight along their path, or out through one end and in through another. */
  function shortest(a, b) {
    let best = {length: a.path === b.path && !beyond(a, b.s) ? Math.abs(a.s - b.s) : Infinity};
    for (const out of ends(a)) for (const into of ends(b)) {
      if (beyond(a, out.s) || beyond(b, into.s)) continue;
      const length = out.d + far[out.node][into.node] + into.d;
      if (length < best.length) best = {length, out, into};
    }
    return best;
  }

  function route(a, b) {
    const {out, into} = shortest(a, b), legs = [];
    if (!out) legs.push({path: a.path, from: a.s, to: b.s});
    else {
      legs.push({path: a.path, from: a.s, to: out.s});
      for (let n = out.node; n !== into.node;) {
        const path = first[n][into.node], p = paths[path], forth = p.from === n;
        legs.push({path, from: forth ? 0 : p.length, to: forth ? p.length : 0});
        n = forth ? p.to : p.from;
      }
      legs.push({path: b.path, from: into.s, to: b.s});
    }
    return legs.filter(l => l.from !== l.to);
  }

  const ofNode = id => { const path = paths.findIndex(p => p.from === id || p.to === id); return {path, s: paths[path].from === id ? 0 : paths[path].length}; };

  return {
    paths, point, route, ofNode, beyond,
    nodeAt,   // the node a place is at, if it is at one
    distance: (a, b) => shortest(a, b).length,
    /* The legs that leave a place, one for each way it can go: every path of a node, or both directions of a path. */
    waysOn(place) {
      const node = nodeAt(place);
      if (!node) return ends(place).map(e => ({path: place.path, from: place.s, to: e.s, node: e.node}));
      return paths.flatMap((p, path) => p.from === node ? [{path, from: 0, to: p.length, node: p.to}] : p.to === node ? [{path, from: p.length, to: 0, node: p.from}] : []);
    },
    /* The place on any path that is nearest to a point of the map. */
    nearest({x, y}) {
      let best = null, d = Infinity;
      paths.forEach((p, path) => p.line.forEach((q, i) => { const e = Math.hypot(q[0] - x, q[1] - y); if (e < d) { d = e; best = {path, s: p.at[i]}; } }));
      return best;
    },
    /* The points a route runs through, for drawing. */
    trace: legs => legs.flatMap(({path, from, to}) => {
      const {line, at} = paths[path], inside = line.filter((_, i) => at[i] > Math.min(from, to) && at[i] < Math.max(from, to)).map(([x, y]) => ({x, y}));
      return [point({path, s: from}), ...(to < from ? inside.reverse() : inside), point({path, s: to})];
    }),
  };
}
