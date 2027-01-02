/* Wildward: what the creatures want and do (README sections 4 and 6). A creature has a mood, a goal and patience. It chooses its
   goal in a fixed order (flee, its need, the way out), and only at a junction or when something happens to it: danger, prey or a
   light comes into sight or is lost, a siren sounds, food runs out, a gate breaks, its mood or its patience ends. Nothing is random: the same map, group and tuning
   always play out the same. No Phaser and no page (DI-19); every number comes in as `tune` (../tuning.js, CREATURES). */
import {waysOf} from './ways.js';
import {reaches} from './tools.js';
import {makeGuardian} from './guardian.js';
import {makeBurrowers} from './burrowers.js';
import {makeAnger} from './anger.js';
import {makeGiant} from './giant.js';
import {makePeace} from './peace.js';

export const TICK = 1 / 60;   // seconds; the simulation always moves in steps of this size

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const inside = (p, o) => ((p.x - o.x) / o.rx) ** 2 + ((p.y - o.y) / o.ry) ** 2 < 1;

/* The world of one run; it goes on from wave to wave. `send(group)` lets a group in; `lights` holds the lights that stand on the
   map, [{node, on}], a new object for each new place; `blast(node)` sounds the siren there; `trap`, {node, held: the species it holds or null}, is the trap that stands on the map (README section 30); `close(place)` closes the barricade there, `closed()` tells whether it is; `rest()` is the time between waves, `renew()` that between chapters, `guard(on)` lets the Guardian in or out (`guardian`, guardian.js, or null), `reshape(map)` changes the land and `mend()` makes the gates whole; `feels`: whether the town's noise makes animals angry, by `redWaves` (`anger`, anger.js).
   `giant` (giant.js) is null until it comes in; `lay()` puts the town's weapons down: `peace` (peace.js). `keep()` gives what is to be known to play a wave again from its start, and `back(kept)` goes back there.
   Every creature has a record of what it did: {id, species, count, from, caught, hurt: {gate: damage}, broke: [gates], took, end, shot: heads killed by a turret, shocked: how often by an electric gate, beaten: by the Guardian, drove: it has driven the Guardian aside, driven: how often a siren turned a Burrower back, rested: a herd that stood at a light, stayed: it never came, because of the turn}.
   group: [{species: 'grazers' | 'hunter' | 'burrower' | 'giant', from: a way in, at: seconds, count: heads in a herd}]. Burrowers are in `burrowers` (burrowers.js), all others in `creatures`.
   A creature's state is one of: travelling, drawn, eating, fleeing, attacking, leaving, waiting, sniffing (a Hunter at that trap); its goal's kind: meadow, light, exit,
   prey, trail (where prey was last seen), cry (the trap with a Grazer in it), gate, away. With no way to where it wants to go, it is waiting.
   The barricade (README section 29), `shut`, closes one place of a path for a while. A creature finds out when it comes to it; then it
   knows until the barricade opens, and looks for another way. `sign` is why it last changed its mind and when, {why: 'patience' | 'prey' |
   'siren' | 'shock', t}, or null. */
export function creatures(map, group, tune) {
  const ways = waysOf(map);
  const places = kind => Object.keys(map.nodes).filter(id => map.nodes[id].kind === kind).map(ways.ofNode);
  const exits = places('exit'), gates = places('gate');
  const meadows = map.meadow.map(m => ({x: m.x, y: m.y, place: ways.nearest(m), grass: 1}));   // grass: 1 is a full meadow, 0 an empty one
  const waiting = [];
  const world = {t: 0, feels: false, map, ways, meadows, creatures: [], log: [], records: [], lights: [], guardian: null, giant: null, peace: null, trap: null, shut: null, gates: Object.fromEntries(gates.map(g => [ways.nodeAt(g), {strength: 1, hit: -Infinity, struck: -Infinity, turret: false, aims: 0, shot: null, electric: false, charged: 0, shock: null}])), kills: 0};   // shut: {path, s, closes, opens}: the barricade, when it is closed and when it opens again; strength: 1 is whole, 0 broken; hit: when it was last damaged; struck: and from above the ground, where a turret can shoot; turret: whether it has one; aims: since when it aims; shot: its last, {x, y, t}; electric: whether it gives shocks; charged: when it can give the next; shock: its last, {x, y, t}; kills: by turrets in this wave
  function send(group) {
    const first = world.records.length;
    group.forEach(({species, from, count = 1, at}, i) => {
      world.records.push({id: first + i, species, count, from, caught: 0, hurt: {}, broke: [], took: 0, end: null});
      waiting.push({species, from, count, id: first + i, at: world.t + at});
    });
    waiting.sort((a, b) => a.at - b.at || a.id - b.id);
    const g = world.guardian;
    if (g) { g.id = world.records.length; world.records.push(g.record = {id: g.id, species: g.species, count: 1, from: null, caught: 0, hurt: {}, broke: [], took: 0, end: null}); }
  }
  const herds = () => world.creatures.filter(c => c.species === 'grazers' && !c.gone), hunters = () => world.creatures.filter(c => c.species === 'hunter' && !c.gone);
  let around = ways;   // the ways with the barricade closed
  const closed = () => !!world.shut && world.t >= world.shut.closes;
  /* A herd that has met the Guardian goes round its place, and so does a Hunter that it has beaten. */
  const doors = map.lair ? ways.waysOn(ways.ofNode(map.lair.node)).map(l => ({path: l.path, s: l.from + Math.sign(l.to - l.from)})) : [], clear = waysOf(map, doors);
  let clearAround = clear;   // with the barricade closed too
  const waysFor = c => c.wary ? (c.barred ? clearAround : clear) : c.barred ? around : ways, distance = (c, to) => waysFor(c).distance(c, to);
  const closest = (c, list) => list.reduce((best, p) => !best || distance(c, p) < distance(c, best) ? p : best, null);
  const hidden = c => map.forest.some(f => !f.burnt && inside(c, f));
  const happened = (c, what, more) => world.log.push({t: world.t, id: c.id, what, ...more});

  function arrive({species, from, count, id}) {
    if (species === 'burrower') return world.burrowers.arrive({species, id});
    if (species === 'giant') { world.giant = makeGiant(world, ways, map, tune, id, {happened, crush, tick: TICK}); return happened(world.giant, 'giant'); }
    const start = ways.ofNode(from), c = {
      id, species, count, ...start, ...ways.point(start), mood: 'calm', state: 'travelling', goal: null, legs: [],
      patience: tune[species].patience, upset: 0, startled: 0,   // seconds left of each; startled: by the siren or a shock
      record: world.records[id], sign: null, tired: false, barred: false, wary: false, beaten: false, shocked: false, fear: [],   // barred: it has come to the closed barricade; wary, beaten: see waysFor; fear: what it runs from, as last seen or heard
      // a herd: the meadows it has smelled, the lights it has seen and the one it follows, the Hunters it sees; it has turned round on this path
      smelled: new Set(), lights: new Set(), lure: null, seen: [], turned: false,
      prey: null, trail: null, fed: false, busy: 0, hears: false, dreads: false, sniff: tune.trap?.sniffs ?? 0,   // a Hunter: its herd, where it last saw one, a catch made, seconds left to eat it, whether the cries from the trap draw it, whether it runs from the giant, seconds left to spend there
    };
    c.was = {x: c.x, y: c.y};
    world.creatures.push(c);
    happened(c, 'in');
    choose(c);
  }

  function head(c, state, kind, place) {
    c.state = state;
    c.goal = {kind, place};
    if (distance(c, place) === Infinity) Object.assign(c, {state: 'waiting', goal: null, legs: []});
    else c.legs = waysFor(c).route(c, place);
  }
  const show = (c, why) => { c.sign = {why, t: world.t}; };
  function leave(c) {
    if (c.patience <= 0 && !c.fed && !c.tired && c.state !== 'leaving') { c.tired = true; show(c, 'patience'); }   // only once
    head(c, 'leaving', 'exit', closest(c, exits));
  }

  function choose(c) {
    if (c.species === 'grazers') {
      if (c.mood === 'alarmed') return flee(c);
      for (const m of meadows) if (dist(c, m) < tune.grazers.smell) c.smelled.add(m);   // once smelled, it knows the way there
      if (c.lure) return head(c, 'drawn', 'light', ways.ofNode(c.lure.node));   // there it stays for as long as the light is on
      const m = c.patience > 0 && closest(c, meadows.filter(m => m.grass > 0 && c.smelled.has(m) && distance(c, m.place) < Infinity).map(m => m.place));
      if (!m) return leave(c);
      head(c, 'drawn', 'meadow', m);
      if (!c.legs.length && c.goal) c.state = 'eating';
    } else {
      if (c.startled > 0) return flee(c);
      if (c.busy > 0) { c.state = 'eating'; c.goal = null; c.legs = []; return; }
      if (c.fed || c.patience <= 0) return leave(c);
      if (c.prey) return head(c, 'drawn', 'prey', {path: c.prey.path, s: c.prey.s});
      if (c.trail && distance(c, c.trail) > 0 && distance(c, c.trail) < Infinity) return head(c, 'drawn', 'trail', c.trail);
      c.trail = null;
      if (c.hears) {
        head(c, 'drawn', 'cry', ways.ofNode(world.trap.node));
        if (atTrap(c)) { c.state = 'sniffing'; c.legs = []; }   // beside it, not in it
        return;
      }
      head(c, 'travelling', 'gate', closest(c, gates));
      if (!c.legs.length && c.goal) c.state = 'attacking';
    }
  }

  /* Run where the next stretch of path takes it farthest from what it fears, for a herd a gate included; never into a dead end, nor
     back to a way in unless it is still on that way in's own path. At a gate it stays if that is better than going back, and at
     any place where paths meet if there is a Hunter on every one of them. A Hunter that backs off from the siren never runs to a
     gate; anywhere else it always runs, past the siren if every other way leads there. The closed barricade is no way for any that know it,
     and a herd between it and a Hunter stays where it is. */
  function flee(c) {
    const past = c.shocked && c.startled > 0, fear = past ? [c.heard] : c.fear;   // from a shock it runs even past a Hunter
    const node = ways.nodeAt(c), away = p => Math.min(...fear.map(f => dist(p, f)));
    let best = null, most = !past && c.species === 'grazers' && node && map.nodes[node].kind ? away(c) : -Infinity;
    for (const leg of ways.waysOn(c)) {
      const kind = map.nodes[leg.node].kind, forth = Math.sign(leg.to - leg.from);
      if (node && (kind === 'deadEnd' || kind === 'entry')) continue;
      if (kind === 'gate' && c.species === 'hunter') continue;
      if (waysFor(c).beyond({path: leg.path, s: leg.from}, leg.to)) continue;
      const ahead = f => f.path === leg.path && (f.s - leg.from) * forth > 0, blocked = fear.some(ahead);
      const cornered = c.barred && c.path === world.shut.path && fear.some(f => f !== c.heard && ahead(f));
      if (((node && blocked) || cornered) && c.species === 'grazers') continue;
      const there = ways.point({path: leg.path, s: leg.from + forth * Math.min(tune.grazers.look, Math.abs(leg.to - leg.from))});
      const score = away(there) - (blocked ? 1e4 : 0);
      if (score > most) { most = score; best = leg; }
    }
    c.state = 'fleeing';
    c.legs = best ? [best] : [];
    c.goal = {kind: 'away', place: best ? {path: best.path, s: best.to} : {path: c.path, s: c.s}};
  }

  /* What a herd sees: Hunters nearby. One it already fears it keeps seeing a little farther off, so that nothing flickers. */
  function lookOut(c) {
    const known = new Set(c.seen), {sight} = tune.grazers;
    const near = hunters().filter(h => dist(h, c) < sight * (known.has(h.id) ? tune.keep : 1)), g = world.guardian;
    if (g?.scares(c, known.has(g.id))) { near.push(g); if (!g.anger) goRound(c); }
    near.push(...burrowers.felt(c, known));
    if (world.giant?.scares(c, known.has(world.giant.id))) near.push(world.giant);
    c.seen = near.map(h => h.id);
    if (near.length) { c.fear = [...near.map(({x, y, path, s}) => ({x, y, path, s})), ...c.startled > 0 ? [c.heard] : []]; c.upset = Math.max(c.startled, tune.grazers.calms); }
    const met = near.some(h => {
      const leg = c.legs[0];
      return c.state === 'fleeing' && !c.turned && leg && h.path === c.path && (h.s - c.s) * (leg.to - c.s) > 0;
    });
    if (met) c.turned = true;
    return met || c.seen.some(id => !known.has(id));
  }

  /* The light a herd follows: the nearest of those that are on and that it has seen. True if that has changed. */
  function lookAtLights(c) {
    const was = c.lure;
    for (const l of world.lights) if (l.on && reaches(map, 'light', map.nodes[l.node], c, tune.light.reach)) c.lights.add(l);
    for (const l of c.lights) if (!l.on || !world.lights.includes(l)) c.lights.delete(l);
    const far = l => distance(c, ways.ofNode(l.node));
    c.lure = c.patience > 0 ? [...c.lights].filter(l => far(l) < Infinity).reduce((best, l) => !best || far(l) < far(best) ? l : best, null) : null;
    return c.lure !== was;
  }

  /* A Hunter near the giant runs from it, whatever it was doing, for as long as it is near. */
  function dread(c) {
    const near = !!world.giant?.scares(c, c.dreads), fresh = near && !(c.dreads && c.startled);
    c.dreads = near;
    if (near) c.startled = Math.max(c.startled, tune.giant.frightens);
    if (!fresh) return;
    const {x, y, path, s} = world.giant;
    Object.assign(c, {heard: {x, y, path, s}, fear: [{x, y, path, s}], shocked: false, prey: null, trail: null, busy: 0});
    choose(c);
  }
  /* The giant walks over the closed barricade or the trap, which is broken then; what the trap held is free, but not seen again. */
  function crush(what) {
    if (what === 'barricade') open();
    else { if (world.trap.held === 'guardian') world.guardian.flees(); world.trap = null; }
    world.log.push({t: world.t, what: 'crushed', tool: what});
  }

  /* The siren sounds at a junction: herds that hear it panic and run from it; every Hunter backs off, also from
     its meal or on its way out. Returns whether any animal heard it. */
  function blast(node) {
    const from = {...map.nodes[node], ...ways.ofNode(node)}, told = world.log.length, heard = world.creatures.filter(c => reaches(map, 'siren', from, c, tune.siren.reach));
    for (const c of heard) startle(c, from, 'siren');
    const roused = anger.send(from, tune.siren.reach);
    if (roused.length) world.log.push({t: world.t, what: 'roused', who: roused.map(c => c.species)});
    world.guardian?.hears(from);
    burrowers.hear(from);
    return heard.length > 0 || world.log.length > told;   // the Guardian and the Burrowers are in the log
  }
  /* It runs from there, whatever it was doing, for as long as from the siren. why: 'siren' or 'shock'. */
  function startle(c, from, why) {
    c.startled = c.upset = c.species === 'grazers' ? tune.siren.panics : tune.siren.backsOff;
    c.heard = from;
    c.shocked = why === 'shock';
    const felt = c.species === 'grazers' ? burrowers.felt(c, new Set()) : [];
    c.fear = [from, ...[...hunters().filter(h => c.seen.includes(h.id)), ...felt].map(({x, y, path, s}) => ({x, y, path, s}))];   // the Hunters a herd sees and the Burrowers it feels still count
    c.mood = 'alarmed';
    c.prey = c.trail = null;
    c.busy = 0;
    show(c, why);
    choose(c);
  }

  /* The barricade closes at a place of a path, after a moment, and opens again later. */
  function close({path, s}) {
    world.shut = {path, s, closes: world.t + tune.barricade.closes, opens: world.t + tune.barricade.closes + tune.barricade.lasts};
    around = waysOf(map, world.shut);
    clearAround = waysOf(map, [...doors, world.shut]);
  }
  function open() {
    world.shut = null;
    for (const c of world.creatures) if (c.barred) { c.barred = false; if (c.state === 'waiting') choose(c); }
  }
  /* The creatures behind a barricade at the mouth of a dead end, or null for one on a bridge. */
  function within() {
    const {path, s} = world.shut, end = map.nodes[ways.paths[path].to].kind === 'deadEnd';
    return end ? world.creatures.filter(c => c.path === path && c.s > s).map(c => c.species) : null;
  }
  /* The closed barricade stands between the two. */
  const apart = (a, b) => closed() && a.path === b.path && around.beyond(a, b.s);

  /* A herd is driven while a Hunter or the enraged Guardian follows it, the giant is near, the siren's fright lasts, or its own anger. */
  const driven = c => c.startled > 0 || anger.is(c) || world.giant?.scares(c) || world.guardian?.drives(c) || hunters().some(h => h.prey === c);

  /* At a gate: a Hunter attacks it, and a herd that is driven there pushes against it. Once it is broken they get in, which costs
     people. A herd that nothing drives leaves the gate alone, and turns back as soon as it sees no Hunter. */
  function atGate(c) {
    const id = ways.nodeAt(c), gate = world.gates[id], herd = c.species === 'grazers';
    if (!gate || c.legs.length || c.state !== (herd ? 'fleeing' : 'attacking')) return;
    if (herd && !driven(c)) { if (!c.seen.length) c.upset = 0; return; }
    if (herd && anger.is(c)) c.upset = Math.max(c.upset, 2 * TICK);   // it does not calm down here before its anger is over
    if (gate.strength > 0) {
      damage(c, id, TICK * anger.harms(c) * (herd ? tune.grazers.pushes * c.count : tune.hunter.hits));
      if (gate.strength > 0 && gate.electric && world.t >= gate.charged) return shock(c, id);
      if (gate.strength > 0) { if (gate.turret && world.t - gate.aims >= tune.turret.aims && !(herd && hunters().some(h => h.state === 'attacking' && !h.legs.length && ways.nodeAt(h) === id))) shoot(c, id); return; }
      c.record.broke.push(id);
      happened(c, 'broke', {gate: id});
    }
    c.gone = true;
    c.record.took = herd ? Math.ceil(tune.grazers.takes * c.count) : tune.hunter.takes;
    c.record.end = 'town';
    happened(c, 'town', {gate: id, took: c.record.took});
  }

  /* below: from under the ground. */
  function damage(c, id, most, below = false) {
    const gate = world.gates[id], harm = Math.min(gate.strength, most);
    if (!below) { if (world.t - gate.struck > 2 * TICK) gate.aims = world.t; gate.struck = world.t; }   // the turret aims once something is at the gate
    gate.strength -= harm;
    gate.hit = world.t;
    c.record.hurt[id] = (c.record.hurt[id] || 0) + harm;
  }
  /* The flash of an electric gate, which then has to charge again, and the shot of a turret. */
  function flash(c, id) {
    Object.assign(world.gates[id], {charged: world.t + tune.electric.charges, shock: {x: c.x, y: c.y, t: world.t}});
    c.record.shocked = (c.record.shocked ?? 0) + 1;
    happened(c, 'shock', {gate: id});
    anger.send(map.nodes[id]);
  }
  function fire(c, id) {
    Object.assign(world.gates[id], {aims: world.t, shot: {x: c.x, y: c.y, t: world.t}});
    c.record.shot = (c.record.shot ?? 0) + 1;
    anger.send(map.nodes[id]);
  }

  /* An electric gate throws back one creature or herd. */
  function shock(c, id) {
    flash(c, id);
    startle(c, {x: c.x, y: c.y, path: c.path, s: c.s}, 'shock');
  }

  /* The turret at a gate kills what does harm there: a Hunter first, or else one Grazer of a herd. */
  function shoot(c, id) {
    world.kills++;
    c.count--;
    happened(c, 'shot', {gate: id});
    if (!c.count) { c.gone = true; c.record.end = 'shot'; }
    fire(c, id);
  }

  /* What a Hunter sees: herds nearby that no forest hides. It stays on the one it follows for as long as it sees it. */
  function lookFor(c) {
    if (c.fed || c.patience <= 0 || c.startled > 0) { c.prey = c.trail = null; return false; }
    const seen = herds().filter(h => !hidden(h) && distance(c, h) < Infinity && dist(h, c) < tune.hunter.sight * (h === c.prey ? tune.keep : 1)), was = c.prey, follows = was || c.trail;
    c.prey = seen.includes(was) ? was : closest(c, seen);
    if (c.prey && !follows) show(c, 'prey');
    if (c.prey) { c.trail = {path: c.prey.path, s: c.prey.s}; c.upset = tune.hunter.calms; }
    if (c.state === 'attacking') c.upset = tune.hunter.calms;
    if (c.prey !== was) return true;
    if (!c.prey) return false;
    // the same herd, somewhere else: on the last path of the route only its end moves, else the Hunter looks for the way again
    const last = c.legs.at(-1);
    if (!last || last.path !== c.prey.path) return true;
    last.to = c.goal.place.s = c.prey.s;
    return false;
  }

  const atTrap = c => distance(c, ways.ofNode(world.trap.node)) <= tune.trap.near;
  /* A Hunter that hears a Grazer cry in the trap goes there, sniffs for a while, finds that it can't get in, and then no longer listens. */
  function listen(c) {
    const was = c.hears, {trap} = world;
    if (c.state === 'sniffing') c.sniff = Math.max(0, c.sniff - TICK);
    c.hears = trap?.held === 'grazers' && c.sniff > 0 && !c.fed && c.patience > 0 && !c.startled && distance(c, ways.ofNode(trap.node)) < Infinity && (c.goal?.kind === 'cry' || reaches(map, 'siren', map.nodes[trap.node], c, tune.trap.cries));
    if (c.hears && !was && !c.prey) show(c, 'prey');
    return c.hears !== was || (c.hears && c.goal?.kind === 'cry' && c.state !== 'sniffing' && atTrap(c));
  }
  /* The first animal that steps into the trap is held until the wave is over: a Hunter, or one Grazer of a herd. */
  function caught(c) {
    world.trap.held = c.species;
    happened(c, 'trapped');
    c.count--;
    c.record.trapped = 1;
    if (!c.count) { c.gone = true; c.record.end = 'trapped'; }
  }

  function move(c) {
    const own = tune[c.species], run = c.beaten || c.state === 'fleeing' || c.goal?.kind === 'prey' || c.goal?.kind === 'trail';
    let left = (run ? own.run : own.walk) * TICK;
    while (left > 0 && c.legs.length) {
      const leg = c.legs[0], d = leg.to - leg.from;
      c.path = leg.path;
      const way = Math.sign(d), stop = closed() && around.beyond({path: leg.path, s: leg.from}, leg.to) ? Math.max(0, (world.shut.s - leg.from) * way - tune.barricade.near) : Infinity;
      if (stop <= left) {   // it comes to the closed barricade, and looks for another way
        c.s = leg.from += way * stop;
        c.barred = true;
        choose(c);
        break;
      }
      if (Math.abs(d) > left) { c.s = leg.from += Math.sign(d) * left; break; }
      left -= Math.abs(d);
      c.s = leg.to;
      c.legs.shift();
      c.turned = false;
      const node = ways.nodeAt(c), kind = map.nodes[node]?.kind;
      if (node && world.trap?.node === node && !world.trap.held && !world.peace) { caught(c); if (c.gone) break; }
      if (kind === 'exit') { c.gone = true; c.record.end = 'out'; happened(c, 'out'); break; }
      choose(c);
    }
    Object.assign(c, ways.point(c));
  }

  /* From now on it goes round the Guardian's place, unless it stands in the middle of that, or there is no way round. */
  function goRound(c) {
    c.wary = true;
    c.wary = exits.some(e => distance(c, e) < Infinity);
  }
  /* The Guardian has beaten a Hunter: it runs off the map. */
  function beaten(c) {
    Object.assign(c, {beaten: true, fed: true, busy: 0, startled: 0, prey: null, trail: null, });
    goRound(c);
    c.record.beaten = 1;
    choose(c);
  }
  function guard(on) {
    if (!on) world.guardian = null;
    else world.guardian ??= makeGuardian(world, ways, () => map, tune, {beaten, happened, damage, flash, fire, busy: () => waiting.length + world.creatures.length + burrowers.all.length > 0, tick: TICK});
  }

  function step() {
    world.t += TICK;
    if (world.shut && world.t >= world.shut.opens) { open(); world.log.push({t: world.t, what: 'opened'}); }
    if (world.shut && !world.shut.told && closed()) { world.shut.told = true; world.log.push({t: world.t, what: 'closed', inside: within()}); }
    while (waiting.length && waiting[0].at <= world.t) arrive(waiting.shift());
    for (const c of world.creatures) {
      c.was = {x: c.x, y: c.y};
      if (world.peace) { if (!peace.holds(c)) move(c); continue; }
      if (c.species === 'hunter') dread(c);
      let news = c.species === 'grazers' ? [lookOut(c), lookAtLights(c) && c.mood === 'calm'].some(Boolean) : [lookFor(c), listen(c)].some(Boolean);
      const {mood, patience, busy, startled} = c;
      c.mood = c.upset > 0 ? 'alarmed' : 'calm';
      c.upset = Math.max(0, c.upset - TICK);
      c.patience = Math.max(0, c.patience - TICK);
      c.busy = Math.max(0, c.busy - TICK);
      c.startled = Math.max(0, c.startled - TICK);
      if (c.species === 'grazers' && c.state === 'eating') {
        const m = meadows.find(m => m.place === c.goal.place);
        m.grass = Math.max(0, m.grass - TICK / tune.grazers.eats);
      }
      if (c.goal?.kind === 'meadow' && !meadows.find(m => m.place === c.goal.place).grass) news = true;
      if (news || c.mood !== mood || (patience > 0 && !c.patience) || (busy > 0 && !c.busy) || (startled > 0 && !c.startled && c.species === 'hunter') || (c.state === 'fleeing' && !c.legs.length)) choose(c);
      move(c);
      if (c.goal?.kind === 'light' && !c.legs.length) c.record.rested = true;
      if (!c.gone) atGate(c);
    }
    world.guardian?.step();
    burrowers.step();
    if (world.giant) { world.giant.step(); if (world.giant.gone) { world.giant.record.end = 'out'; world.giant = null; } }
    if (!world.peace) for (const h of hunters()) if (!h.fed && h.patience > 0 && !h.startled) {
      const herd = herds().find(g => dist(g, h) < tune.hunter.reach && !apart(g, h));
      if (!herd) continue;
      herd.count--;
      herd.record.caught++;
      h.record.caught++;
      happened(h, 'catch');
      if (!herd.count) { herd.gone = true; herd.record.end = 'caught'; }
      Object.assign(h, {fed: true, busy: tune.hunter.eats, prey: null, trail: null});
      choose(h);
    }
    if (world.creatures.some(c => c.gone)) world.creatures = world.creatures.filter(c => !c.gone);
  }

  /* Between two waves the meadows regrow a little and half of the damage to each gate is mended. */
  function rest() {
    open();
    world.guardian?.rest();
    for (const m of meadows) m.grass = Math.min(1, m.grass + tune.regrows);
    for (const g of Object.values(world.gates)) Object.assign(g, {strength: g.strength + (1 - g.strength) / 2, hit: -Infinity, struck: -Infinity});
  }

  /* The same paths, but with other meadows or a burnt forest; only between waves. A meadow that was there keeps its grass. */
  function reshape(to) {
    if (to === map) return;
    world.map = map = to;
    const old = meadows.splice(0);
    for (const m of map.meadow) meadows.push(old.find(o => o.x === m.x && o.y === m.y) ?? {x: m.x, y: m.y, place: ways.nearest(m), grass: 1});
  }
  const mend = () => { for (const g of Object.values(world.gates)) g.strength = 1; };

  const burrowers = world.burrowers = makeBurrowers(world, map, tune, {happened, damage, harms: c => anger.harms(c), calmed: c => peace.reached(c), tick: TICK}), anger = world.anger = makeAnger(world, () => map, tune, () => [...world.creatures, ...burrowers.all, ...world.giant ? [world.giant] : []]), peace = makePeace(world, tune, {leave, tick: TICK});
  send(group);
  /* Nothing is on the map or on its way any more. */
  function empty() {
    open();
    waiting.length = world.creatures.length = burrowers.all.length = world.redWaves.length = 0;
    world.giant = world.peace = null;
  }
  /* The town's weapons go down. What has not come in yet stays away, only the giant still comes, and at once. */
  function lay() {
    open();
    world.peace = {x: map.town.x, y: map.town.y, t: world.t};
    const big = waiting.filter(c => c.species === 'giant');
    for (const c of waiting) if (c.species !== 'giant') world.records[c.id].stayed = true;
    waiting.length = 0;
    big.forEach(arrive);
    world.guardian?.calms();
  }
  const keep = () => ({t: world.t, records: world.records.length, log: world.log.length, grass: meadows.map(m => m.grass), gates: Object.fromEntries(Object.entries(world.gates).map(([id, g]) => [id, {...g}])), hurt: world.guardian?.hurt});
  function back({t, records, log, grass, gates, hurt}) {
    empty();
    world.t = t;
    world.records.length = records;
    world.log.length = log;
    meadows.forEach((m, i) => { m.grass = grass[i]; });
    for (const [id, g] of Object.entries(gates)) Object.assign(world.gates[id], g);
    if (world.guardian) { world.guardian.rest(); world.guardian.hurt = hurt; }
  }

  /* Before a chapter: no light, and all meadows and gates are as on the first day. */
  function renew() {
    empty();
    guard(false);
    world.lights = [];
    for (const m of meadows) m.grass = 1;
    for (const g of Object.values(world.gates)) Object.assign(g, {strength: 1, hit: -Infinity, struck: -Infinity});
  }
  return Object.assign(world, {step, send, guard, blast, close, closed, rest, renew, reshape, mend, clear: empty, lay, keep, back, over: () => !waiting.length && !world.giant && !world.creatures.length && !burrowers.all.length && !(world.guardian?.anger > 0)});
}
