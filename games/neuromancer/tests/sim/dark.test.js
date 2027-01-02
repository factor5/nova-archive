/* Dark tiles, Black glass's special rule (README 12.12). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, SEEDS, LEVELS, change, play, toGrid, solution, only} from './helpers.js';
import {LOOK} from '../../tuning.js';
import {createMotion} from '../../scenes/motion.js';
import * as G from '../../sim/grid.js';

const GRIDS = 150, COUNT = 6;
const run = (difficulty = 'normal', seed = SEEDS[0]) => S.newRun(seed, {difficulty, board: 'glass'});
const darkOf = s => s.grid.cells.flatMap((c, i) => c.dark ? [i] : []);
const beside = (n, i) => G.DIRS.flatMap(([bit, dr, dc]) => { const r = Math.floor(i / n) + dr, c = i % n + dc; return r >= 0 && r < n && c >= 0 && c < n ? [[bit, r * n + c]] : []; });
/* A grid with one dark tile, the third of its path, whose path is right up to the first tile; one more turn or more bring the line beside it. */
function nearDark() {
  const s = change(toGrid(run(), S.tuning.specialFrom), c => {
    const {path, cells} = c.grid;
    for (const x of cells) Object.assign(x, {lock: false, dark: false});
    for (const i of path) cells[i].m = cells[i].sol;
    cells[path[1]].m = G.rot1(cells[path[1]].sol); cells[path[2]].dark = true;
    cells[path.at(-1)].m = G.rot1(cells[path.at(-1)].sol);   // not finished yet
    c.live = [...G.live(c.grid)];
  });
  return {s, second: s.grid.path[1], third: s.grid.path[2]};
}

test('dark tiles are free, some on the path and some off it, out of the line\'s sight, and hide nothing that burns', () => {
  let both = 0;
  for (const n of [4, 5, 6]) for (let seed = 1; seed <= GRIDS; seed++) {
    const o = {n, locked: 4, black: n > 4 ? 4 : 1, blocking: 3, shard: true}, g = G.makeGrid(G.gridSeed(seed, n), {...o, dark: COUNT}), at = `size ${n}, seed ${seed}`;
    const dark = g.cells.flatMap((c, i) => c.dark ? [i] : []);
    assert.ok(dark.length <= COUNT, at);
    if (dark.some(i => g.cells[i].path) && dark.some(i => !g.cells[i].path)) both++;
    assert.deepEqual(G.opens(g, G.live(g)), [], `${at}: one would open at once`);
    for (const i of dark) {
      const c = g.cells[i];
      assert.ok(!c.lock && !c.black && !c.shard && i !== g.path[0], `${at}: tile ${i}`);
      assert.ok(beside(n, i).every(([bit, j]) => !(c.m & bit) || !g.cells[j].black), `${at}: dark tile ${i} points at black ICE`);
      c.dark = false;
    }
    assert.deepEqual(g, G.makeGrid(G.gridSeed(seed, n), o), `${at}: the grid under them is another one`);
  }
  assert.ok(both > 0);
});

test('a dark tile opens when it is turned, and stays open', () => {
  const {s, third} = nearDark(), once = play(s, {type: 'turn', cell: third});
  assert.equal(once.state.grid.cells[third].m, G.rot1(s.grid.cells[third].m));
  assert.deepEqual(only(once.events, 'opened'), [{type: 'opened', cell: third}]);
  const more = play(once.state, {type: 'turn', cell: third});
  assert.deepEqual([more.state.grid.cells[third].dark, only(more.events, 'opened').length], [false, 0]);
});

test('a dark tile opens when the live line comes beside it, and stays open once the line has gone', () => {
  const {s, second, third} = nearDark(), turns = [];
  let on = s;
  while (!G.stands(on.grid.cells[second])) { const turn = {type: 'turn', cell: second}; turns.push(turn); on = S.step(on, turn).state; }
  const {state, events} = play(s, ...turns);
  assert.ok(state.live.includes(second));
  assert.deepEqual(only(events, 'opened'), [{type: 'opened', cell: third}]);
  assert.equal(play(state, {type: 'turn', cell: s.grid.path[0]}).state.grid.cells[third].dark, false);
});

test('frost passes dark tiles by', () => {
  const s = toGrid(run(), S.tuning.specialFrom), g = structuredClone(s.grid), [cell] = darkOf(s);
  for (const c of g.cells) c.lock = !c.dark && !c.black;
  assert.equal(G.frostPick(g, () => 0), null);
  g.cells[cell].dark = false;
  assert.equal(G.frostPick(g, () => 0).cell, cell);
});

test('only a board with the rule has them, from its first grid on, and the grids can be solved on every difficulty', () => {
  for (const difficulty of LEVELS) {
    const from = S.tuningOf(run(difficulty)).specialFrom;
    for (let g = 1; g <= from; g++) assert.equal(darkOf(toGrid(run(difficulty), g)).length > 0, g >= from, `${difficulty}, grid ${g}`);
    assert.equal(darkOf(toGrid(S.newRun(SEEDS[0], {difficulty, board: 'network'}), from)).length, 0, `${difficulty}, Network`);
  }
  const s = toGrid(run(), S.tuning.specialFrom);
  assert.equal(play(s, ...solution(s)).state.mode, 'live');
});

test('the drawing hides a dark tile whole, its couplings too, until it has opened', () => {
  const {s, second, third} = nearDark();
  for (const still of [false, true]) {
    const lit = change(s, c => { c.grid.cells[second].m = c.grid.cells[second].sol; }), m = createMotion(LOOK.turn.glass, still);
    const link = () => m.links.find(l => [l.a, l.b].sort().join() === [second, third].sort().join()).shut;
    m.start(lit);
    m.advance(1, lit);
    assert.deepEqual([m.tiles[third].dark, link()], [1, 0]);
    const open = change(lit, c => { c.grid.cells[third].dark = false; });
    for (let t = 0; t < 2; t += .05) m.advance(.05, open);
    assert.deepEqual([m.tiles[third].dark, link()], [0, 1]);
  }
});
