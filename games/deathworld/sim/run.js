/* Wildward: one run (README sections 1, 2 and 20): the waves one after another, the people of the town and the player's tools. Each
   wave goes through prepare, wave and report; after the last report, or at once when nobody is left, the run is over. After the
   report of a wave that ends a chapter it waits in the phase chapter until enter() starts the next one. Only the player's calls
   and the steps change anything, so the same calls at the same steps always give the same run. No Phaser and no page (DI-19);
   every number comes in: waves (../tuning.js, CHAPTERS), tune (CREATURES), tools (TOOLS: from is the first wave with that tool),
   from, the wave it starts with (0 is the first), ends(wave), whether a chapter ends there, and town (sim/offers.js), what the
   people have picked, or null for a run without offers; guardian: the first wave with the Guardian; feelings: the first in which the town's noise makes animals angry.
   In a wave with the giant (README section 34) the turn is offered once a gate breaks, and lay() puts the weapons down. If the player waits until only a few
   are left, those flee in their ship, phase fled, and back() goes back to the moment of the offer: the wave is played again from its start with the same calls. */
import {creatures} from './creatures.js';
import {seen} from './sam.js';

/* The wave's groups, in the order in which they come (README section 22): a creature without `group` is in the first. */
export const groups = wave => [...new Set(wave.map(c => c.group ?? 0))].sort((a, b) => a - b).map(g => wave.filter(c => (c.group ?? 0) === g));
const comes = group => Math.min(...group.map(c => c.at));

const ALL = [{id: 'light1', kind: 'light', from: 0}, {id: 'light2', kind: 'light', from: 0}, {id: 'siren', kind: 'siren', from: 0}, {id: 'barricade', kind: 'barricade', from: 0}, {id: 'trap', kind: 'trap', from: 0}, {id: 'siren2', kind: 'siren', from: 0}];

export function startRun(map, waves, tune, {from = 0, tools: kit = ALL, ends = () => false, town = null, guardian = Infinity, feelings = Infinity} = {}) {
  const world = creatures(map, [], tune);
  /* given: the player has it by now; at: the junction, dead end or spot (README section 29) it stands at, or null; on: a light is switched on; blasts: left to the siren this wave; used: the barricade closes, is closed or has been, or the trap has caught something; held: its species; back: the wave in which it can be placed again. */
  const tools = kit.map(({id, kind}) => ({id, kind, given: false, at: null, used: false, held: null, back: 0}));
  const named = (...kinds) => Object.keys(map.nodes).filter(id => kinds.includes(map.nodes[id].kind)), {ways} = world;
  /* The barricade's spots: where each is on its path and on the map, and which way the path runs there. */
  const spots = Object.fromEntries(Object.entries(map.spots ?? {}).map(([id, near]) => {
    const at = ways.nearest(near), [a, b] = [-4, 4].map(d => ways.point({path: at.path, s: at.s + d}));
    return [id, {...at, ...ways.point(at), turn: Math.atan2(b.y - a.y, b.x - a.x)}];
  }));
  const run = {world, tools, junctions: named(undefined), deadEnds: named('deadEnd'), spots, phase: 'prepare', wave: from, people: tune.people, moves: 0, won: false, report: null, group: 0, soon: false, creatures: [], offer: null, town, turn: null, down: null};   // turn: when the weapons could first be put down, or null; down: when they were; creatures: all of the wave; offer: two ids, while the town has not picked one; group: the latest of the wave's groups that has come; soon: the next one is about to
  let first = 0, before = run.people, began = 0, comesAt = [], blew = false, had = run.people, steps = 0, calls = [], saved = null, few = 0;   // the wave's first record, the people (one more than all losses if nobody would be left at the turn) and the time when it began, when each of its groups comes, whether an animal has heard a siren in it; had: the people when it began; steps, calls: how many steps it has had, and what the player did at which, [step, name, ...]; saved: what it began with; few: how many are left when they flee
  const tool = id => tools.find(t => t.id === id);
  /* Where a tool may stand: the barricade on its spots, a light also in a dead end. */
  const places = ({kind}) => kind === 'barricade' ? Object.keys(spots) : kind === 'light' ? [...run.junctions, ...run.deadEnds] : run.junctions;
  /* Whether the player can still place or move it in this wave. */
  const ready = t => t.given && !t.used && run.wave >= t.back && run.down === null;
  const did = (...call) => { if (run.phase === 'wave') calls.push([steps, ...call]); return true; };

  /* What a tool does to the creatures is the world's; a light in a new place is a new light to them. */
  function place(id, node) {
    const t = tool(id), moving = run.phase === 'wave';
    if (!ready(t) || !places(t).includes(node) || tools.some(o => o.at === node) || !(run.phase === 'prepare' || (moving && run.moves > 0))) return false;
    if (moving) run.moves--;
    t.at = node;
    if (t.kind === 'light') {
      world.lights = world.lights.filter(l => l !== t.light);
      world.lights.push(t.light = {node, on: t.on});
    }
    if (t.kind === 'trap') world.trap = {node, held: null};
    return did('place', id, node);
  }
  function toggle(id) {
    const t = tool(id);
    if (!t.light || run.down !== null || !['prepare', 'wave'].includes(run.phase)) return false;
    t.on = t.light.on = !t.on;
    return did('toggle', id);
  }
  function blast(id = 'siren') {
    const t = tool(id);
    if (run.phase !== 'wave' || run.down !== null || !t?.at || !t.blasts) return false;
    t.blasts--;
    blew = world.blast(t.at) || blew;
    return did('blast', id);
  }

  function use(t) { t.used = true; t.back = run.wave + tune[t.kind].back; }
  function close() {
    const t = tool('barricade');
    if (run.phase !== 'wave' || run.down !== null || !t?.at || t.used) return false;
    use(t);
    world.close(spots[t.at]);
    return did('close');
  }

  function prepare(wave) {
    run.wave = wave;
    run.phase = 'prepare';
    run.group = 0;
    run.soon = false;
    run.turn = run.down = null;
    world.guard(wave >= guardian);
    world.feels = wave >= feelings;
    tools.forEach((t, i) => { t.given = kit[i].from <= wave; if (t.used) { if (t.held) world.trap = null; Object.assign(t, {used: false, held: null, at: null}); } });
    supply();
  }
  /* What the town's picks change in the wave that is prepared. */
  function supply() {
    run.offer = town?.offer(run.wave) ?? null;
    run.creatures = town ? town.creatures(run.wave, waves[run.wave]) : waves[run.wave];
    for (const t of tools) if (t.kind === 'siren') t.blasts = tune.siren.blasts + (t === tool('siren') ? town?.blasts(run.wave) ?? 0 : 0);   // an offer's second horn is on the first siren
    for (const [id, gate] of Object.entries(world.gates)) Object.assign(gate, {turret: town?.turret(run.wave) === id, electric: town?.electric(run.wave) === id, charged: 0});
    world.reshape(town?.land(run.wave, map) ?? map);
  }
  function pick(id) {
    if (!run.offer?.includes(id)) return false;
    town.pick(run.wave, id);
    if (id === 'mend') world.mend();
    supply();
    return true;
  }
  /* A chapter starts: whole gates, full meadows, and every tool is back in the player's hands. then: the town as it was. */
  function enter(wave, people, then = town) {
    run.town = town = then;
    run.people = people;
    for (const t of tools) { Object.assign(t, {at: null, used: false, held: null, back: 0}); if (t.kind === 'light') { t.on = true; t.light = null; } }
    world.trap = null;
    world.renew();
    prepare(wave);
  }
  function start() {
    if (run.phase !== 'prepare' || run.offer) return false;
    saved = world.keep();
    saved.tools = tools.map(({at, on, used, held, back, blasts}) => ({at, on, used, held, back, blasts}));
    saved.lit = world.lights.map(l => tools.findIndex(t => t.light === l));
    go();
    return true;
  }
  function go() {
    run.phase = 'wave';
    run.group = 0;
    run.turn = run.down = null;
    steps = 0;
    calls = [];
    world.kills = 0;
    world.redWaves.length = 0;
    run.moves = tune.moves + (town?.moves(run.wave) ?? 0);
    first = world.records.length;
    before = had = run.people;
    began = world.t;
    blew = false;
    comesAt = groups(run.creatures).map(g => began + comes(g));
    world.send(run.creatures);
  }
  const offered = () => run.phase === 'wave' && run.turn !== null && run.down === null;   // the button is there
  /* The weapons go down: nothing that the town has does anything any more, and nobody is lost from now on. */
  function lay() {
    if (!offered() || world.t - run.turn < tune.calm.late) return false;
    run.down = world.t;
    run.moves = 0;
    run.soon = false;
    for (const t of tools) if (t.light) { t.dims = t.on; t.on = t.light.on = false; }   // dims: it was on, for drawing
    world.lay();
    return true;
  }
  /* From the ship back to the moment when the turn was offered. */
  function back() {
    if (run.phase !== 'fled') return false;
    const again = calls;
    world.back(saved);
    tools.forEach((t, i) => { Object.assign(t, saved.tools[i]); if (t.kind === 'light') t.light = null; });
    world.lights = saved.lit.map(i => (tools[i].light = {node: tools[i].at, on: tools[i].on}));
    const trap = tool('trap');
    world.trap = trap?.at ? {node: trap.at, held: trap.held} : null;
    run.people = had;
    go();
    for (let i = 0; run.turn === null; step()) for (; i < again.length && again[i][0] === steps; i++) { const [, name, ...args] = again[i]; run[name](...args); }
    return true;
  }
  function next() {
    if (run.phase !== 'report') return false;
    if (run.wave === waves.length - 1) { run.phase = 'over'; run.won = true; return true; }
    if (ends(run.wave)) { run.phase = 'chapter'; return true; }
    world.rest();
    prepare(run.wave + 1);
    return true;
  }
  /* The wave after this one, as the harm done so far would have it, or undefined. */
  const after = () => town && waves[run.wave + 1] ? town.creatures(run.wave + 1, waves[run.wave + 1]) : waves[run.wave + 1];
  /* What of the wave has not come in yet, by group; before the wave, all of it. */
  const expected = () => groups(run.creatures).map(g => run.phase === 'prepare' ? g : run.phase === 'wave' && run.down === null ? g.filter(c => began + c.at > world.t) : []);
  /* What Sam saw (sam.js) in the wave with these records. */
  const witnessed = wave => seen({
    turn: run.down !== null,
    shot: wave.some(r => r.shot && r.species !== 'guardian'), siren: blew, cries: wave.some(r => r.species === 'grazers' && r.trapped),
    raged: world.log.some(l => l.what === 'enraged' && l.t >= began), rested: wave.some(r => r.rested && r.end === 'out'),
  });
  function step() {
    if (run.phase !== 'wave') return;
    steps++;
    world.step();
    for (const t of tools) if (t.kind === 'trap' && t.at) {
      if (!world.trap) { use(t); t.at = t.held = null; }   // the giant has walked over it
      else if (!t.used && world.trap.held) { t.held = world.trap.held; use(t); }
    }
    const barricade = tool('barricade');
    if (barricade?.used && !world.shut) barricade.at = null;   // open again, and gone
    const left = (comesAt[run.group + 1] ?? Infinity) - world.t;
    if (run.down === null) {
      if (left <= 0) { run.group++; run.moves += tune.more; }
      run.soon = left > 0 && left <= tune.warns;
    }
    const wave = world.records.slice(first).filter(r => !r.stayed && (r.species !== 'guardian' || r.beat || r.trapped || r.took || Object.keys(r.hurt).length));   // the Guardian only if it did something
    const lost = wave.reduce((sum, r) => sum + r.took, 0);
    if (run.turn === null && run.creatures.some(c => c.species === 'giant') && Object.values(world.gates).some(g => g.strength <= 0)) {
      run.turn = world.t;
      before = Math.max(before, lost + 1);   // somebody is always there to put them down
      few = Math.min(tune.flee, Math.floor((before - lost) / 2));
    }
    run.people = Math.max(0, before - lost);
    town?.killed(run.wave, world.kills);
    if (run.turn !== null && run.down === null && run.people <= few) { run.phase = 'fled'; world.clear(); }
    else if (!run.people) run.phase = 'over';
    else if (world.over()) { run.phase = 'report'; run.report = {lost: had - run.people, creatures: wave, seen: witnessed(wave)}; }
  }

  enter(from, tune.people);
  return Object.assign(run, {places, ready, place, pick, toggle, blast, close, offered, lay, back, enter, start, next, step, expected, after});
}
