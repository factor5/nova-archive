/* Deadly Zone: the rules (README section 4). Plain JavaScript, no Phaser, page, clock, timer or unseeded randomness (repo check
   DI-19). The city's centre is (0, 0); x grows right, y grows down.

   newRun(seed) -> state                  a fresh run, before its first wave; state is plain data (JSON round-trips it unchanged)
   step(state, action) -> {state, events} never changes the state it is given; a disallowed action throws
   canDo(state, action) -> boolean        whether step would take the action
   seen(state, creature or vine) -> boolean   whether its mood shows: near a lit gate or under the drone

   Actions:
     {type: 'tick'}                       one fixed tick of TICK seconds; between waves only the drone moves
     {type: 'order', gate, order}         any time; at once between waves, after tuning.orderDelay during one
     {type: 'light', gate, on}            any time; never the last light. Without power, switching one on moves the last light there
     {type: 'drone', x, y}                any time: send the nearest drone there
     {type: 'repair', gate}               between waves, one gate
     {type: 'start'}                      between waves
   After the end (state.end) every action throws.

   People fight by themselves in the city (defend), so no action concerns them.

   Events and state carry ids, keys and numbers, never words: the words are in scenes/text.js. */
import T from './tuning.js';
import {stream} from './rng.js';

export {T as tuning};

export const TICK = 1 / 30;
export const ORDERS = ['kill', 'guard', 'burn', 'siren'];
export const KINDS = ['swarm', 'predator', 'vines'];
export const POWERED = ['burn', 'siren'];   // the orders that need power
export const TRAITS = ['armoured', 'fireproof', 'deaf'];
export const CAUSE = {armoured: 'guns', fireproof: 'fire', deaf: 'sirens'};   // what brings each trait
export const WAVES = T.waves.length;
export const WALL = 38;      // from the centre to a wall
export const HALF = 33;      // half a wall's length
/* The four gates, clockwise from the top: which way each looks. */
export const GATES = [{x: 0, y: -1}, {x: 1, y: 0}, {x: 0, y: 1}, {x: -1, y: 0}];
export const gateAt = g => ({x: GATES[g].x * WALL, y: GATES[g].y * WALL});
export const EVENT_TYPES = ['ordered', 'orderReady', 'lit', 'dark', 'powerOut', 'fired', 'burnt', 'siren', 'killed', 'cutBack', 'provoked', 'scared',
  'cracked', 'broke', 'lost', 'repaired', 'waveStarted', 'waveEnded', 'ended'];

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const angleTo = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
/* Of n things, whether the i-th is one of the share f, spread evenly: a fixed rule, no chance. */
const oneOf = (i, f) => Math.floor((i + 1) * f + 1e-9) > Math.floor(i * f + 1e-9);

/* ---- a run ---- */
export function newRun(seed) {
  if (!Number.isInteger(seed)) throw new Error('newRun: seed must be an integer');
  // the seed's one job: the sides each wave comes from, all drawn here, so nothing the player does can change them
  const r = stream({rng: seed >>> 0});
  const sides = T.waves.map(() => { const l = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = r.int(0, i); [l[i], l[j]] = [l[j], l[i]]; } return l; });
  const s = {
    phase: 'between', wave: 0,       // wave: the one being fought or, between waves, the next one; from 0
    tick: 0, t: 0, waveT: 0,
    people: T.people,
    defenders: [], outT: 0,          // the people out fighting (README 4.10), and the seconds until the next may come out
    power: T.power.full,
    gates: GATES.map(() => ({order: 'kill', next: null, swapT: 0, lit: true, cut: false, wall: T.wall, broken: false, gunT: 0, heat: 0})),
    creatures: [], vines: [], coming: [],
    nextId: 1,
    anger: T.anger.start,
    adapt: Object.fromEntries(TRAITS.map(t => [t, 0])),
    used: {guns: 0, fire: 0, sirens: 0},                // seconds of use this wave
    count: {needless: 0, selfDefence: 0, lost: 0},      // this wave
    repaired: false, report: null, history: [],
    drones: Array.from({length: T.drone.count}, (_, i) => {
      const a = -Math.PI / 4 + i * 2 * Math.PI / T.drone.count;
      return {a, x: Math.cos(a) * T.drone.r, y: Math.sin(a) * T.drone.r, to: null, hold: 0};
    }),
    sides, end: null,
  };
  s.coming = compose(s);
  return s;
}

/* What the next wave holds, from anger, adaptation and what the player did (README 4.8): [{kind, side, at, attacker, traits, i, n}]. */
function compose(s) {
  const w = T.waves[s.wave], more = 1 + T.angerMore * s.anger, share = clamp(T.attackers.base + T.attackers.anger * s.anger);
  const sides = s.sides[s.wave].slice(0, w.sides), list = [];
  const traits = (i, names) => names.filter(t => oneOf(i, s.adapt[t]));
  const groups = Math.round(w.swarms * more), preds = Math.round(w.predators * more), vines = Math.round(w.vines * more);
  let n = 0;
  for (let g = 0; g < groups; g++) {
    for (let i = 0; i < T.groupSize; i++, n++)
      list.push({kind: 'swarm', side: sides[g % sides.length], at: g * T.stagger + i * T.arrive.inGroup, attacker: oneOf(n, share), traits: traits(n, ['armoured', 'deaf']), i, n: T.groupSize});
  }
  // predators come behind the swarms, on the same sides
  for (let i = 0; i < preds; i++)
    list.push({kind: 'predator', side: sides[i % sides.length], at: T.arrive.predatorsFrom + i * T.stagger * T.arrive.predators, attacker: oneOf(i, share), traits: traits(i, ['armoured', 'deaf']), i, n: preds});
  for (let i = 0; i < vines; i++)
    list.push({kind: 'vines', side: sides[(sides.length - 1 - i % sides.length + sides.length) % sides.length], at: i * T.stagger * T.arrive.vines, attacker: oneOf(i, share), traits: traits(i, ['fireproof']), i, n: vines});
  return list.sort((a, b) => a.at - b.at);
}

/* The icons before a wave: which creatures come from which side, never how many. */
export const forecast = s => GATES.map((_, side) => KINDS.filter(k => s.phase === 'between' && s.coming.some(c => c.side === side && c.kind === k)));

/* ---- actions ---- */
const isGate = g => Number.isInteger(g) && g >= 0 && g < 4;
const lights = s => s.gates.filter(g => g.lit).length;

export function canDo(s, a) {
  if (s.end || !a) return false;
  switch (a.type) {
    case 'tick': return true;
    case 'order': return isGate(a.gate) && ORDERS.includes(a.order);
    case 'light': return isGate(a.gate) && typeof a.on === 'boolean' && (a.on || !s.gates[a.gate].lit || lights(s) > 1);
    case 'drone': return Number.isFinite(a.x) && Number.isFinite(a.y);
    case 'repair': return s.phase === 'between' && isGate(a.gate) && !s.repaired && s.gates[a.gate].wall < T.wall;
    case 'start': return s.phase === 'between';
    default: return false;
  }
}

/* A copy deep enough that nothing in the old state is ever written. */
const copy = s => ({...s, gates: s.gates.map(g => ({...g})), creatures: s.creatures.map(c => ({...c})), vines: s.vines.map(v => ({...v})),
  adapt: {...s.adapt}, used: {...s.used}, count: {...s.count}, drones: s.drones.map(d => ({...d})), defenders: s.defenders.map(d => ({...d}))});

export function step(state, a) {
  if (!canDo(state, a)) throw new Error('step: not allowed now: ' + JSON.stringify(a));
  const s = copy(state), ev = [];
  if (a.type === 'tick') tick(s, ev);
  else if (a.type === 'order') order(s, ev, a.gate, a.order);
  else if (a.type === 'light') light(s, ev, a.gate, a.on);
  else if (a.type === 'drone') send(s, a.x, a.y);
  else if (a.type === 'repair') { Object.assign(s.gates[a.gate], {wall: T.wall, broken: false}); s.repaired = true; ev.push({type: 'repaired', gate: a.gate}); }
  else if (a.type === 'start') {
    Object.assign(s, {phase: 'wave', waveT: 0, power: T.power.full, used: {guns: 0, fire: 0, sirens: 0}, count: {needless: 0, selfDefence: 0, lost: 0}});
    ev.push({type: 'waveStarted', wave: s.wave});
  }
  return {state: s, events: ev};
}

function order(s, ev, i, o) {
  const g = s.gates[i];
  if (s.phase === 'between' || o === g.order) Object.assign(g, {order: o, next: null, swapT: 0});
  else if (o !== g.next) Object.assign(g, {next: o, swapT: T.orderDelay});
  ev.push({type: 'ordered', gate: i, order: o});
}

function light(s, ev, i, on) {
  if (s.gates[i].lit === on) return;
  if (on && s.phase === 'wave' && s.power <= 0) for (const g of s.gates) { g.cut = g.cut || g.lit; g.lit = false; }   // no power: the last light moves
  s.gates[i].lit = on;
  ev.push({type: on ? 'lit' : 'dark', gate: i});
}

/* ---- the drone: it only shows moods (README 4.5) ---- */
function send(s, x, y) {
  const far = Math.hypot(x, y), k = far > T.spawnR ? T.spawnR / far : 1;
  let best = null, bd = Infinity;
  for (const d of s.drones) { const q = Math.hypot(d.x - x, d.y - y); if (q < bd) { bd = q; best = d; } }
  if (best) { best.to = {x: x * k, y: y * k}; best.hold = T.drone.hold; }
}
function fly(s) {
  for (const d of s.drones) {
    if (d.to) {
      const near = Math.hypot(d.x - d.to.x, d.y - d.to.y) <= T.drone.loop + 1;   // there: it circles the place, then goes back
      d.a = near ? d.a + T.drone.loopTurn * TICK : Math.atan2(d.y - d.to.y, d.x - d.to.x);
      toward(d, d.to.x + Math.cos(d.a) * T.drone.loop, d.to.y + Math.sin(d.a) * T.drone.loop, T.drone.speed);
      if (near && (d.hold -= TICK) <= 0) { d.to = null; d.a = Math.atan2(d.y, d.x); }
    } else {
      d.a += T.drone.turn * TICK;
      toward(d, Math.cos(d.a) * T.drone.r, Math.sin(d.a) * T.drone.r, T.drone.speed);
    }
  }
}
export function seen(s, c) {
  const p = placeOf(c);
  return s.drones.some(d => Math.hypot(d.x - p.x, d.y - p.y) <= T.drone.light)
    || s.gates.some((g, i) => g.lit && Math.hypot(gateAt(i).x - p.x, gateAt(i).y - p.y) <= T.gateLight);
}

/* ---- creatures ---- */
/* Moves c towards (x, y); true once there. */
function toward(c, x, y, speed) {
  const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy), m = speed * TICK;
  if (d <= m) { c.x = x; c.y = y; return true; }
  c.x += dx / d * m; c.y += dy / d * m;
  return false;
}
/* A place d outside gate g's wall, off to one side by lane (-1 to 1 of the wall's half length). */
export const outside = (g, d, lane) => ({x: GATES[g].x * (WALL + d) - GATES[g].y * lane * HALF, y: GATES[g].y * (WALL + d) + GATES[g].x * lane * HALF});
/* Where a vine starts (reach 0) and where it has grown to. */
export const vineAt = (v, reach) => outside(v.gate, (T.vines.from - WALL) * (1 - reach), v.lane);
export const tip = v => vineAt(v, v.reach);
const placeOf = c => c.kind === 'vines' ? tip(c) : c;

const LANES = [0.05, -0.55, 0.6, -0.2, 0.35, -0.8, 0.82];   // where along the wall the i-th arrival goes
function arrive(s, p) {
  const lane = LANES[(p.i + s.nextId) % LANES.length], base = {id: s.nextId++, kind: p.kind, attacker: p.attacker, traits: p.traits, lane, fear: 0, age: 0};
  // innocent: killing it now would be needless: a passer-by until it reaches the wall, any vine until it touches one
  if (p.kind === 'vines') { s.vines.push({...base, innocent: true, gate: p.side, reach: T.vines.start, lost: 0, touched: false}); return; }
  const at = Math.atan2(GATES[p.side].y, GATES[p.side].x) + lane * 0.42;
  s.creatures.push({...base, innocent: !p.attacker, side: p.side, gate: p.side, x: Math.cos(at) * T.spawnR, y: Math.sin(at) * T.spawnR,
    hp: T[p.kind].hp, mode: 'come', wait: 0});
}

/* Swarms go to the light nearest the side they came from; the side itself first, then its neighbours, then the far one. */
function lightFor(s, side, id) {
  const near = [0, id % 2 ? 1 : 3, id % 2 ? 3 : 1, 2];
  for (const o of near) if (s.gates[(side + o) % 4].lit) return (side + o) % 4;
  return side;
}
/* Predators follow the swarms: the gate most swarm animals make for, or their own side when there are none. */
function preyGate(s, own) {
  const n = [0, 0, 0, 0];
  for (const c of s.creatures) if (c.kind === 'swarm' && c.mode !== 'leave') n[c.gate]++;
  const top = Math.max(...n);
  return top === 0 || n[own] === top ? own : n.indexOf(top);
}

function moveCreature(s, c, ev) {
  const K = T[c.kind];
  if (c.mode === 'leave') {
    const d = Math.hypot(c.x, c.y) || 1;
    c.x += c.x / d * K.speed * T.leaveSpeed * TICK; c.y += c.y / d * K.speed * T.leaveSpeed * TICK;
    if (d > T.spawnR) c.gone = true;
    return;
  }
  if (c.mode === 'inside') { prowl(s, c, ev); return; }
  if ((c.age += TICK) > T.patience.longest) { c.mode = 'leave'; return; }
  const g = s.gates[c.gate];
  if (c.mode === 'attack') {
    if (g.broken) { c.mode = 'inside'; return; }
    hurtWall(s, c.gate, c, ev);
    if ((c.wait += tires(g)) > T.patience.attacker) c.mode = 'leave';
    return;
  }
  // on the way: the gate may still change with the lights and the prey
  c.gate = c.kind === 'swarm' ? lightFor(s, c.side, c.id) : preyGate(s, c.side);
  const stop = c.attacker ? K.r : T.hover, spot = outside(c.gate, stop, c.lane);
  // a passer-by drifts: slower, and it stops now and then
  const speed = c.attacker ? K.speed : K.drift * (1 + T.wander.stop * Math.sin(s.waveT * T.wander.pace + c.id * 2.1));
  const a = Math.atan2(c.y, c.x), off = angleTo(a, Math.atan2(spot.y, spot.x));
  if (Math.abs(off) > 0.7) {   // round the city, not through it
    const n = a + Math.sign(off) * 0.25;
    toward(c, Math.cos(n) * T.orbitR, Math.sin(n) * T.orbitR, Math.max(speed, K.drift));
    return;
  }
  if (toward(c, spot.x, spot.y, speed)) {
    if (c.attacker) { c.mode = 'attack'; c.innocent = false; c.wait = 0; return; }
  }
  if (!c.attacker && Math.hypot(c.x - spot.x, c.y - spot.y) < T.wander.near) {
    // a calm predator attacks only if its prey is already at the wall
    if (c.kind === 'predator' && s.creatures.some(o => o.kind === 'swarm' && o.gate === c.gate && (o.mode === 'attack' || o.mode === 'inside'))) { provoke(c, ev); c.innocent = false; return; }   // its prey turned it, not the city
    if ((c.wait += TICK) > T.patience.passer) c.mode = 'leave';
  }
}

function moveVine(s, v, ev) {
  const g = s.gates[v.gate], K = T.vines;
  const inside = g.broken && v.reach >= 1;   // it stays until people or fire get it
  if (!inside && (v.age += TICK) > T.patience.longest) v.wither = true;
  if (v.wither) { v.reach -= K.wither * TICK; if (v.reach <= 0) v.gone = true; return; }
  const most = !v.attacker ? K.calmReach : g.broken ? K.inside : 1;
  if (v.reach < most) v.reach = Math.min(most, v.reach + (K.grow + K.heat * g.heat) * TICK);
  if (v.reach >= 1) {
    if (!v.touched) { v.touched = true; v.innocent = false; v.wait = 0; }
    if (g.broken) bite(s, v, ev); else hurtWall(s, v.gate, v, ev);
  }
  if (v.reach >= most && !inside) { v.wait = (v.wait || 0) + tires(g); if (v.wait > (v.attacker ? T.patience.attacker : T.patience.passer)) v.wither = true; }
}

/* One tick of a creature's work on gate i's wall; Guard keeps a share of it off, and tires it sooner (README 4.3). */
const tires = g => TICK * (g.order === 'guard' ? T.guardTires : 1);
function hurtWall(s, i, c, ev) {
  const g = s.gates[i], was = g.wall / T.wall, d = T[c.kind].damage * TICK * (g.order === 'guard' ? 1 - works('guard', c.kind, c.traits) : 1);
  g.wall = Math.max(0, g.wall - d);
  for (const c of T.crack) if (was > c && g.wall / T.wall <= c) ev.push({type: 'cracked', gate: i});
  if (g.wall === 0 && !g.broken) { g.broken = true; ev.push({type: 'broke', gate: i}); }
}

function provoke(c, ev) {
  if (c.attacker || c.wither) return;
  c.attacker = true; c.wait = 0;
  if (c.mode === 'leave') c.mode = 'come';
  ev.push({type: 'provoked', id: c.id});
}

/* ---- the fight in the city (README 4.10) ---- */
const intruders = s => [...s.creatures.filter(c => !c.gone && c.mode === 'inside'), ...s.vines.filter(v => !v.gone && !v.wither && v.reach >= 1 && s.gates[v.gate].broken)];
const closest = (list, p) => list.reduce((b, c) => { const q = placeOf(c), d = Math.hypot(q.x - p.x, q.y - p.y); return d < b.d ? {c, d} : b; }, {c: null, d: Infinity});

/* A creature wounds the nearest defender within its reach. */
function bite(s, c, ev) {
  const K = T[c.kind], {c: man, d} = closest(s.defenders.filter(m => m.hp > 0), placeOf(c));
  if (!man || d > T.defender.reach + (K.r || 0)) return man;
  man.hp -= K.bite * TICK;
  if (man.hp <= 0) { s.people--; s.count.lost++; ev.push({type: 'lost', x: man.x, y: man.y}); }
  return null;
}
/* An animal inside makes for the nearest defender, or for the square when nobody is out yet. */
function prowl(s, c, ev) {
  const man = bite(s, c, ev);
  if (man) toward(c, man.x, man.y, T[c.kind].speed);
  else if (!s.defenders.length) toward(c, c.lane * T.prowl, -c.lane * T.prowl, T[c.kind].drift);
}
/* People come out one after another while something is inside, fight the nearest of it, and go in again when it is over. */
function defend(s, ev) {
  const D = T.defender;
  s.defenders = s.defenders.filter(m => m.hp > 0);
  s.outT = Math.max(0, s.outT - TICK);
  const foes = intruders(s);
  if (foes.length && s.outT === 0 && s.defenders.length < Math.min(D.most, s.people)) {
    const id = s.nextId++, a = id * 2.4;   // they come out all round the square
    s.defenders.push({id, x: Math.cos(a) * D.out, y: Math.sin(a) * D.out, hp: D.hp, foe: null});
    s.outT = D.every;
  }
  for (const m of s.defenders) {
    const {c, d} = closest(foes.filter(f => !f.gone && !f.wither), m);
    m.foe = c ? c.id : null;
    if (!c) { if (toward(m, 0, 0, D.speed)) m.hp = 0; continue; }   // home again
    if (d > D.reach + (T[c.kind].r || 0) * D.body) { const p = placeOf(c); toward(m, p.x, p.y, D.speed); continue; }
    const f = works('fight', c.kind, c.traits) * TICK;
    if (c.kind !== 'vines') wound(s, c, D.damage * f, ev);
    else if ((c.reach -= D.cut * f) < 1) { c.wither = true; ev.push({type: 'cutBack', id: c.id, x: m.x, y: m.y}); }   // out of the city: it lets go
  }
  s.defenders = s.defenders.filter(m => m.hp > 0);
}

/* ---- the gates' orders ---- */
/* How well an order (or `fight`) works on a kind of creature with these traits: the table in tuning.js. */
export const works = (order, kind, traits) => traits.reduce((v, t) => v * (T.trait[t][order] ?? 1), T.effect[order][kind]);

function reachFrom(i, c) { const g = gateAt(i), p = placeOf(c); return Math.hypot(p.x - g.x, p.y - g.y); }
/* The nearest of a list to gate i among those that pass, within range (a vine set alight burns on beyond the flame). */
function nearest(i, list, range, pass) {
  let best = null, bd = Infinity;
  for (const c of list) { if (c.gone || !pass(c)) continue; const d = reachFrom(i, c); if ((d <= range || c.alight) && d < bd) { bd = d; best = c; } }
  return best;
}
const warm = g => { g.heat = Math.min(1, g.heat + (T.heatUp + T.heatFade) * TICK); };   // it cools in the same tick

function kill(s, c, ev) {
  c.gone = true;
  const {kind, innocent: needless} = c, p = placeOf(c);
  s.count[needless ? 'needless' : 'selfDefence']++;
  s.anger = clamp(s.anger + (needless ? T[kind].anger : T.anger.selfDefence), T.anger.min, T.anger.max);
  ev.push({type: 'killed', id: c.id, kind, needless, x: p.x, y: p.y});
  for (const o of s.creatures) if (!o.gone && !o.attacker && Math.hypot(o.x - p.x, o.y - p.y) < T.provokeR) provoke(o, ev);
}
/* Shortens a vine by a share of its length; it dies when cut back to `dies`, or after losing `tough` in all. */
function cut(s, v, share, ev) { v.reach -= share; v.lost += share; if (v.reach <= T.vines.dies || v.lost >= T.vines.tough) kill(s, v, ev); }
function wound(s, c, damage, ev) { c.hp -= damage; if (c.hp <= 1e-9) kill(s, c, ev); }

function work(s, i, ev) {
  const g = s.gates[i];
  if (g.next) { g.swapT -= TICK; if (g.swapT <= 0) { g.order = g.next; g.next = null; g.swapT = 0; ev.push({type: 'orderReady', gate: i, order: g.order}); } }
  g.heat = Math.max(0, g.heat - T.heatFade * TICK);
  g.gunT = Math.max(0, g.gunT - TICK);
  if (g.order === 'guard') return;   // it only holds the wall: hurtWall
  if (g.order === 'kill') shoot(s, i, g, ev);
  else if (s.power <= 0) return;
  else if (g.order === 'burn') flame(s, i, g, ev);
  else sound(s, i, ev);
}

/* The guns: whatever comes to this gate, never what goes to another; vines when no animal is in reach. */
function shoot(s, i, g, ev) {
  const range = g.lit ? T.range.lit : T.range.dark, mine = c => c.gate === i;
  const best = nearest(i, s.creatures, range, mine) || nearest(i, s.vines, range, mine);
  if (!best) return;
  warm(g); s.used.guns += TICK;
  if (g.gunT > 0) return;
  g.gunT = T.gun.every;
  const p = placeOf(best), f = works(g.order, best.kind, best.traits);
  ev.push({type: 'fired', gate: i, x: p.x, y: p.y});
  provoke(best, ev);
  if (best.kind === 'vines') cut(s, best, T.gun.vineCut * f, ev); else wound(s, best, T.gun.damage * f, ev);
}

/* The nearest thing that fire hurts. */
function flame(s, i, g, ev) {
  const best = nearest(i, [...s.vines, ...s.creatures], T.range.burn, c => c.gate === i && works('burn', c.kind, c.traits) > 0);
  if (!best) return;
  warm(g); s.used.fire += TICK; s.power -= T.power.burn * TICK;
  const p = placeOf(best), f = works('burn', best.kind, best.traits);
  ev.push({type: 'burnt', gate: i, x: p.x, y: p.y});
  provoke(best, ev);
  if (best.kind === 'vines') { best.alight = true; cut(s, best, T.burn.rate * f * TICK, ev); } else wound(s, best, T.burn.damage * f * TICK, ev);
}

/* The siren: everything that can hear it, passers-by too; scaring never raises anger. */
function sound(s, i, ev) {
  let heard = false;
  for (const c of [...s.creatures, ...s.vines]) {
    const f = works('siren', c.kind, c.traits);
    if (f <= 0 || c.gone || c.mode === 'leave' || c.wither || reachFrom(i, c) > T.range.siren) continue;
    heard = true;
    c.fear += T.siren.rate * f * TICK;
    if (c.fear >= T[c.kind].fear) { if (c.kind === 'vines') c.wither = true; else c.mode = 'leave'; c.attacker = false; ev.push({type: 'scared', id: c.id}); }
  }
  if (heard) { s.used.sirens += TICK; s.power -= T.power.siren * TICK; ev.push({type: 'siren', gate: i}); }
}

/* ---- time ---- */
function tick(s, ev) {
  s.tick++; s.t = s.tick * TICK;
  fly(s);
  defend(s, ev);
  if (s.phase !== 'wave') return;
  s.waveT += TICK;

  const due = s.coming.filter(p => p.at <= s.waveT);
  if (due.length) { s.coming = s.coming.filter(p => p.at > s.waveT); for (const p of due) arrive(s, p); }

  if (s.power > 0) {
    s.power -= lights(s) * T.power.light * TICK;
    for (let i = 0; i < 4; i++) work(s, i, ev);
    if (s.power <= 0) {
      s.power = 0;
      const keep = s.gates.findIndex(g => g.lit);
      s.gates.forEach((g, i) => { g.cut = g.lit && i !== keep; g.lit = i === keep; });   // cut: comes back with the power
      ev.push({type: 'powerOut', gate: keep});
    }
  } else for (let i = 0; i < 4; i++) work(s, i, ev);

  for (const c of s.creatures) if (!c.gone) moveCreature(s, c, ev);
  for (const v of s.vines) if (!v.gone) moveVine(s, v, ev);
  s.creatures = s.creatures.filter(c => !c.gone);
  s.vines = s.vines.filter(v => !v.gone);

  if (s.people === 0) endWave(s, ev);
  else if (!s.coming.length && !s.creatures.length && !s.vines.length) endWave(s, ev);
}

/* After a wave: anger falls if nothing was killed needlessly, traits grow or fade, and the next wave is made from the result. */
function endWave(s, ev) {
  if (s.count.needless === 0) s.anger = clamp(s.anger - T.anger.calm, T.anger.min, T.anger.max);
  const adapted = {};
  for (const t of TRAITS) {
    const K = T.adapt[t], use = s.used[CAUSE[t]], was = s.adapt[t];
    s.adapt[t] = use < K.unused ? Math.max(0, was - K.fade) : Math.min(T.adapt.max, was + Math.min(K.most, use * K.gain));
    if (s.adapt[t] || was) adapted[t] = s.adapt[t] > was ? 'grows' : s.adapt[t] === was ? 'stays' : s.adapt[t] > 0 ? 'fades' : 'gone';
  }
  s.report = {wave: s.wave, lost: s.count.lost, adapted};
  s.history = [...s.history, {wave: s.wave, anger: s.anger, ...s.count}];
  Object.assign(s, {creatures: [], vines: [], coming: [], repaired: false, phase: 'between', power: T.power.full});
  for (const g of s.gates) { if (g.next) g.order = g.next; Object.assign(g, {wall: g.wall + (T.wall - g.wall) * T.mend, broken: false, lit: g.lit || g.cut, cut: false, next: null, swapT: 0, heat: 0, gunT: 0}); }
  ev.push({type: 'waveEnded', wave: s.wave, lost: s.count.lost});
  if (s.people === 0 || s.wave === WAVES - 1) {
    s.end = {won: s.people > 0, people: s.people};
    ev.push({type: 'ended', ...s.end});
    return;
  }
  s.wave++;
  s.coming = compose(s);
}
