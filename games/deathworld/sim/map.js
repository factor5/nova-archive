/* Wildward: the hand-made map (README section 3): plain data, and the line a path follows. No Phaser and no page (DI-19).
   Units are the world's: 360 wide and 560 tall, (0, 0) at the top left, the town at the bottom (south). A phone on its side
   shows the same map a quarter turn round; that is only the drawing's business. */

/* The places paths run between. kind: entry and exit lie on the map's edge, gate in the town's wall; a path stops at a dead end. */
const NODES = {
  north: {x: 122, y: 0, kind: 'entry'}, west: {x: 0, y: 212, kind: 'entry'}, east: {x: 360, y: 84, kind: 'entry'},
  southwest: {x: 0, y: 486, kind: 'exit'}, southeast: {x: 360, y: 436, kind: 'exit'},
  northGate: {x: 200, y: 449, kind: 'gate'}, westGate: {x: 141, y: 500, kind: 'gate'},
  hollow: {x: 26, y: 92, kind: 'deadEnd'}, gorge: {x: 328, y: 204, kind: 'deadEnd'},
  a: {x: 130, y: 66}, b: {x: 78, y: 140}, c: {x: 238, y: 98}, d: {x: 58, y: 226}, e: {x: 160, y: 182}, f: {x: 264, y: 182},
  g: {x: 72, y: 330}, h: {x: 166, y: 282}, i: {x: 272, y: 288}, j: {x: 62, y: 424}, k: {x: 296, y: 372}, l: {x: 206, y: 384},
};

/* from, to, and the points a path bends through on its way. */
const PATHS = [
  ['north', 'a', [120, 32]], ['west', 'd', [30, 214]], ['east', 'c', [300, 78]],
  ['a', 'b', [96, 98]], ['a', 'c', [186, 68]], ['b', 'hollow', [52, 108]], ['b', 'd', [58, 182]], ['b', 'e', [122, 152]],
  ['c', 'f', [264, 138]], ['e', 'f', [212, 194]], ['f', 'gorge', [298, 184]],
  ['d', 'g', [54, 280]], ['e', 'h', [154, 232]], ['f', 'i', [280, 236]],
  ['g', 'h', [122, 316]], ['h', 'i', [220, 272]], ['g', 'j', [56, 378]], ['h', 'l', [176, 336]], ['i', 'k', [296, 330]], ['k', 'l', [252, 366]],
  ['j', 'southwest', [38, 464]], ['j', 'westGate', [98, 474]], ['k', 'southeast', [324, 414]], ['l', 'northGate', [198, 418]],
].map(([from, to, ...via]) => ({from, to, via}));

/* The only places where a path crosses the river. */
const FORDS = [{x: 54, y: 262}, {x: 156, y: 232}, {x: 280, y: 239}];

export const MAP = {
  width: 360, height: 560, nodes: NODES, paths: PATHS,
  town: {x: 192, y: 496, rx: 52, ry: 46},
  /* Ovals: middle, half width and half height. The people can burn a forest (burnt) and add a meadow (planted): offers.js. */
  forest: [{x: 60, y: 184, rx: 46, ry: 27}, {x: 306, y: 84, rx: 40, ry: 30}, {x: 54, y: 378, rx: 42, ry: 26}, {x: 306, y: 506, rx: 44, ry: 34}],
  meadow: [{x: 194, y: 80, rx: 44, ry: 26}, {x: 108, y: 324, rx: 44, ry: 24}, {x: 312, y: 388, rx: 36, ry: 26}],
  rock: [{x: 174, y: 132, rx: 26, ry: 17}, {x: 216, y: 322, rx: 20, ry: 17}, {x: 130, y: 400, rx: 28, ry: 24}, {x: 18, y: 66, rx: 22, ry: 11}, {x: 10, y: 118, rx: 14, ry: 9}, {x: 344, y: 178, rx: 18, ry: 10}, {x: 348, y: 226, rx: 16, ry: 9}],
  /* Bands: the line down their middle and their whole width. */
  river: {line: [[-10, 262], [54, 262], [104, 246], [156, 232], [216, 238], [280, 240], [326, 258], [370, 262]], width: 22},
  soil: {line: [[370, 316], [300, 326], [246, 346], [210, 396], [200, 449], [176, 510], [164, 570]], width: 32},
  fords: FORDS,
  /* Where the Guardian lives (README section 31): round which junction, how far that place goes, where it lies when it was driven aside, and where it runs from the giant. */
  lair: {node: 'e', r: 42, aside: {x: 126, y: 200}, refuge: 'gorge'},
  /* The giant's walk (README section 34): from its way in over the middle bridge to a gate. */
  giant: {way: ['north', 'b', 'e', 'h', 'l', 'northGate']},
  /* Where Sam stands from his first wave on (README section 33): outside the town, beside a gate. */
  sam: {x: 168, y: 433},
  /* Where the barricade may stand (README section 29), by id: on a bridge or at the mouth of a dead end. */
  spots: {bridge1: FORDS[0], bridge2: FORDS[1], bridge3: FORDS[2], mouth1: {x: 54, y: 110}, mouth2: {x: 296, y: 184}},
};

/* A smooth line through the points (Catmull-Rom), `n` short steps between each pair. */
export function smooth(pts, n = 10) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([0, 1].map(d => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t * t + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t * t * t)));
    }
  }
  return [...out, pts[pts.length - 1]];
}

/* The line a path follows, from its first place to its last. */
export function pathLine(map, path) {
  const at = id => [map.nodes[id].x, map.nodes[id].y];
  return smooth([at(path.from), ...path.via, at(path.to)]);
}
