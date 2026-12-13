/* The fixed village (README 4.1): the same map, households and named villagers in every run. Plain data and a shortest-path
   helper; no rules. Map positions (x, y from 0 to 1) are for drawing only. */
import T from './tuning.js';

export const PLACES = [
  {id: 'well', x: 0.50, y: 0.50},
  {id: 'church', x: 0.32, y: 0.32},
  {id: 'bakery', x: 0.70, y: 0.34},
  {id: 'sick', x: 0.66, y: 0.66},
  {id: 'manor', x: 0.40, y: 0.10},
  {id: 'grave', x: 0.12, y: 0.48},
  {id: 'east', x: 0.90, y: 0.16},
  {id: 'west', x: 0.86, y: 0.88},
  {id: 'brook', x: 0.36, y: 0.86},
  {id: 'farm', x: 0.08, y: 0.10},
];
export const PLACE_IDS = PLACES.map(p => p.id);

// The Well stands on the green, with the Church, Bakery and Sick-house around it; the Farm is the one far road.
export const ROADS = [
  ['well', 'church', 'near'], ['well', 'bakery', 'near'], ['well', 'sick', 'near'], ['well', 'brook', 'near'],
  ['church', 'manor', 'near'], ['church', 'grave', 'near'], ['bakery', 'east', 'near'], ['sick', 'west', 'near'],
  ['grave', 'brook', 'near'], ['manor', 'farm', 'far'],
];

// Households, in a fixed order (ties in any rule go to the earlier one). Nobody lives at the Well or the Sick-house.
export const HOUSEHOLDS = ['manor', 'farm', 'bakery', 'grave', 'church', 'east', 'west', 'brook'];

// The five named villagers: each is the first adult of their household.
export const NAMED = [
  {id: 'osric', home: 'church', role: 'priest'},
  {id: 'hugh', home: 'manor', role: 'steward'},
  {id: 'joan', home: 'bakery', role: 'baker'},
  {id: 'walter', home: 'farm', role: 'farmer'},
  {id: 'edwin', home: 'grave', role: 'gravedigger'},
];

/* The 24 villagers in a fixed order: household by household, adults first. Returns [{id, home, adult, named}]. */
export function roster() {
  const out = [];
  for (const h of HOUSEHOLDS) {
    const [adults, children] = T.households[h];
    const named = NAMED.find(n => n.home === h);
    for (let i = 0; i < adults + children; i++) {
      out.push({id: out.length, home: h, adult: i < adults, named: i === 0 && named ? named.id : null});
    }
  }
  return out;
}

/* Close kin across households (README 4.1): Edwin's wife (the Gravedigger's house's second adult) is Joan's sister.
   Pairs of villager ids; kin nurse each other (route 4) and a death grieves the other's named villager. */
export const edwinsWife = people => people.filter(v => v.home === 'grave' && v.adult)[1];
export function kinPairs(people) {
  const joan = people.find(v => v.named === 'joan');
  const wife = edwinsWife(people);
  return joan && wife ? [[joan.id, wife.id]] : [];
}

/* Half-hours to walk from a to b by the shortest way. */
export function walkCost(a, b) {
  if (a === b) return 0;
  return dist(a)[b];
}

/* The places passed on the shortest way from a to b, both ends included (for drawing the walk). */
export function walkPath(a, b) {
  const {d, prev} = dijkstra(a);
  if (d[b] === Infinity) return [a];
  const out = [b];
  while (out[0] !== a) out.unshift(prev[out[0]]);
  return out;
}

const half = kind => Math.round(T.road[kind] * 2);
function dijkstra(a) {
  const d = {}, prev = {}, q = new Set(PLACE_IDS);
  for (const p of PLACE_IDS) d[p] = Infinity;
  d[a] = 0;
  while (q.size) {
    let u = null;
    for (const x of q) if (u === null || d[x] < d[u]) u = x;
    q.delete(u);
    for (const [p, r, kind] of ROADS) {
      const o = p === u ? r : r === u ? p : null;
      if (o && d[u] + half(kind) < d[o]) { d[o] = d[u] + half(kind); prev[o] = u; }
    }
  }
  return {d, prev};
}
const dist = a => dijkstra(a).d;
