/* Wildward: one run (README sections 1 and 2): the waves one after another, the people of the town and the player's tools. Each
   wave goes through prepare, wave and report; after the last report, or at once when nobody is left, the run is over. Only the
   player's calls and the steps change anything, so the same calls at the same steps always give the same run. No Phaser and no
   page (DI-19); every number comes in: waves (../tuning.js, WAVES), tune (CREATURES) and
   from, the wave it starts with (0 is the first). */
import {creatures} from './creatures.js';

export function startRun(map, waves, tune, from = 0) {
  const world = creatures(map, [], tune);
  /* at: the junction it stands at, or null; on: a light is switched on; blasts: left to the siren this wave. */
  const tools = [{id: 'light1', kind: 'light', at: null, on: true}, {id: 'light2', kind: 'light', at: null, on: true}, {id: 'siren', kind: 'siren', at: null, blasts: tune.siren.blasts}];
  const run = {world, tools, junctions: Object.keys(map.nodes).filter(id => !map.nodes[id].kind), phase: 'prepare', wave: from, people: tune.people, moves: 0, won: false, report: null};
  let first = 0, before = run.people;   // the wave's first record, and the people when it began
  const tool = id => tools.find(t => t.id === id);

  /* What a tool does to the creatures is the world's; a light in a new place is a new light to them. */
  function place(id, node) {
    const t = tool(id), moving = run.phase === 'wave';
    if (!run.junctions.includes(node) || tools.some(o => o.at === node) || !(run.phase === 'prepare' || (moving && run.moves > 0))) return false;
    if (moving) run.moves--;
    t.at = node;
    if (t.kind === 'light') {
      world.lights = world.lights.filter(l => l !== t.light);
      world.lights.push(t.light = {node, on: t.on});
    }
    return true;
  }
  function toggle(id) {
    const t = tool(id);
    if (!t.light || !['prepare', 'wave'].includes(run.phase)) return false;
    t.on = t.light.on = !t.on;
    return true;
  }
  function blast() {
    const t = tool('siren');
    if (run.phase !== 'wave' || !t.at || !t.blasts) return false;
    t.blasts--;
    world.blast(t.at);
    return true;
  }

  function start() {
    if (run.phase !== 'prepare') return false;
    run.phase = 'wave';
    run.moves = tune.moves;
    first = world.records.length;
    before = run.people;
    world.send(waves[run.wave]);
    return true;
  }
  function next() {
    if (run.phase !== 'report') return false;
    if (run.wave === waves.length - 1) { run.phase = 'over'; run.won = true; return true; }
    run.wave++;
    run.phase = 'prepare';
    tool('siren').blasts = tune.siren.blasts;
    world.rest();
    return true;
  }
  function step() {
    if (run.phase !== 'wave') return;
    world.step();
    const wave = world.records.slice(first);
    run.people = Math.max(0, before - wave.reduce((sum, r) => sum + r.took, 0));
    if (!run.people) run.phase = 'over';
    else if (world.over()) { run.phase = 'report'; run.report = {lost: before - run.people, creatures: wave}; }
  }

  return Object.assign(run, {place, toggle, blast, start, next, step});
}
