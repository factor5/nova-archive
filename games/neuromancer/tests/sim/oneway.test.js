/* One-way tiles, Neon city's special rule (README 12.11). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, SEEDS, LEVELS, change, play, toGrid, solution, only} from './helpers.js';
import {LOOK} from '../../tuning.js';
import {createMotion} from '../../scenes/motion.js';
import * as G from '../../sim/grid.js';

const GRIDS = 150, COUNT = 4;
const run = (difficulty = 'normal', seed = SEEDS[0]) => S.newRun(seed, {difficulty, board: 'neon'});
/* A grid with one-way tiles whose path is right from the entry up to its second tile, which is a one-way tile pointing `right` or back. */
function atArrow(right) {
  const s = change(toGrid(run(), S.tuning.specialFrom), c => {
    const {path, cells} = c.grid;
    c.frost = null;
    for (const x of cells) Object.assign(x, {lock: false, out: 0, outSol: 0});
    for (const i of path) cells[i].m = cells[i].sol;
    const a = cells[path[1]], next = G.DIRS.find(([, dr, dc]) => path[2] === path[1] + dr * c.grid.n + dc)[0];
    Object.assign(a, {outSol: next, out: right ? next : a.sol & ~next});
    cells[path.at(-1)].m = G.rot1(cells[path.at(-1)].sol);   // not finished yet
    c.live = [...G.live(c.grid)];
  });
  return {s, arrow: s.grid.path[1]};
}

test('one-way tiles are free straights and bends, some on the path and some off it, and the path runs along every arrow once it stands right', () => {
  let both = 0;
  for (const n of [4, 5, 6]) for (let seed = 1; seed <= GRIDS; seed++) {
    const g = G.makeGrid(G.gridSeed(seed, n), {n, locked: 4, black: n > 4 ? 4 : 1, blocking: 3, shard: true, oneWay: COUNT}), at = `size ${n}, seed ${seed}`, line = G.live(g);
    assert.ok(!G.solved(g, line) && !G.touches(g, line), `${at}: how it starts`);
    const arrows = g.cells.filter(c => c.out);
    assert.ok(arrows.length <= COUNT, at);
    if (arrows.some(c => c.path) && arrows.some(c => !c.path)) both++;   // a small grid full of locks may have no room
    for (const c of arrows) assert.ok(!c.lock && !c.black && !c.shard && c.out & c.m && G.DIRS.filter(([b]) => b & c.m).length === 2 && !!c.path === !!c.outSol, at);
    for (const i of g.path) {
      const c = g.cells[i];
      assert.ok([0, 1, 2, 3].some(q => G.stands({...c, m: G.rotN(c.m, q), out: G.rotN(c.out, q)})), `${at}: tile ${i} can never stand right`);
      Object.assign(c, {m: c.sol, out: c.outSol});
    }
    const done = G.live(g);
    assert.ok(g.path.every(i => done.has(i)) && G.solved(g, done), `${at}: not solved by its path`);
  }
  assert.ok(both > 0);
});

test('the line passes along an arrow and stops before one that points against it, without a loss', () => {
  const on = atArrow(true), off = atArrow(false);
  assert.ok(on.s.live.includes(on.arrow) && on.s.live.length > 2);
  assert.ok(off.s.live.includes(off.s.grid.path[0]) && !off.s.live.includes(off.arrow));
  const {state, events} = play(off.s, {type: 'turn', cell: off.arrow}, {type: 'turn', cell: off.arrow});
  assert.equal(only(events, 'ended').length, 0);
  assert.equal(state.grid.cells[off.arrow].out, G.rotN(off.s.grid.cells[off.arrow].out, 2), 'the arrow turns with its tile');
});

test('it also stops at the entry, where an arrow points out of the grid', () => {
  const {s} = atArrow(true), g = structuredClone(s.grid), entry = g.cells[g.path[0]];
  entry.out = G.W;
  assert.equal(G.live(g).size, 0);
});

test('only a board with the rule has them, from its first grid on, and the grids can be solved on every difficulty', () => {
  for (const difficulty of LEVELS) {
    const from = S.tuningOf(run(difficulty)).specialFrom;
    for (let g = 1; g <= from; g++) assert.equal(toGrid(run(difficulty), g).grid.cells.some(c => c.out), g >= from, `${difficulty}, grid ${g}`);
    assert.ok(!toGrid(S.newRun(SEEDS[0], {difficulty, board: 'network'}), from).grid.cells.some(c => c.out), `${difficulty}, Network`);
  }
  const s = toGrid(run(), S.tuning.specialFrom);
  assert.equal(play(s, ...solution(s)).state.mode, 'live');
});

test('the drawing knows the arrow, and where the light has come against one', () => {
  for (const right of [true, false]) {
    const {s, arrow} = atArrow(right), m = createMotion(LOOK.turn.neon, false), t = (m.start(s), m.tiles[arrow]);
    assert.equal(G.rotN(t.out, t.rot), s.grid.cells[arrow].out);
    assert.equal(t.against, right ? null : s.grid.path[0]);
    assert.equal(m.light.size, s.live.length, 'light on the whole live line, and on nothing else');
  }
});
