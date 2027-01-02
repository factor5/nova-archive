/* Crossing tiles, Network's special rule (README 12.13). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, SEEDS, LEVELS, TICK, change, play, toGrid, solution, unblocked} from './helpers.js';
import {LOOK} from '../../tuning.js';
import {createMotion} from '../../scenes/motion.js';
import * as G from '../../sim/grid.js';

const GRIDS = 150;
const run = (difficulty = 'normal', seed = SEEDS[0]) => S.newRun(seed, {difficulty, board: 'network'});
const crossingsOf = s => s.grid.cells.flatMap((c, i) => c.cross ? [i] : []);
const first = (seed = SEEDS[0]) => { const s = unblocked(toGrid(run('normal', seed), S.tuning.specialFrom)); return {s, cell: crossingsOf(s)[0]}; };
/* A grid of 3 x 3 with a crossing in its middle and nothing else but what `lines` opens: {cell: mask}. The entry is beside row `r0`. */
const around = (r0, lines) => ({n: 3, r0, r1: 1, path: [], cells: Array.from({length: 9}, (_, i) => ({m: i === 4 ? 15 : lines[i] ?? 0, sol: 0, black: false, lock: false, out: 0, dark: false, cross: i === 4}))});
const {N, E, S: SOUTH, W} = G;

test('every grid has one crossing, which the route runs through twice, never locked or beside black ICE; it can be solved and does not start so', () => {
  for (const n of [4, 5, 6]) for (let seed = 1; seed <= GRIDS; seed++) {
    const g = G.makeGrid(G.gridSeed(seed, n), {n, locked: 4, black: n > 4 ? 4 : 1, blocking: 3, shard: true, crossing: 1}), at = `size ${n}, seed ${seed}`, lv = G.live(g);
    const [x, ...more] = g.cells.flatMap((c, i) => c.cross ? [i] : []), c = g.cells[x];
    assert.ok(c && !more.length, `${at}: one crossing`);
    assert.ok(!c.lock && !c.shard && !c.black && G.stands(c), `${at}: a free tile that stands right`);
    assert.equal(g.path.filter(i => i === x).length, 2, `${at}: the route through it`);
    assert.equal(new Set(g.path).size, g.path.length - 1, `${at}: the route through another tile twice`);
    assert.deepEqual(G.beside(n, x).map(([, j]) => g.cells[j].black), [false, false, false, false], `${at}: inside the grid and not beside black ICE`);
    assert.ok(!G.solved(g, lv) && !G.touches(g, lv), `${at}: how it starts`);
    for (const i of g.path) g.cells[i].m = g.cells[i].sol;
    assert.ok(G.solved(g, G.live(g)), `${at}: the route does not reach the core`);
  }
});

test('the line runs straight over a crossing, and its two lanes never join', () => {
  const over = around(1, {3: E | W, 1: SOUTH, 7: N, 5: W});
  assert.deepEqual([...G.live(over)].sort(), [3, 4, 5], 'left to right only');
  const both = around(1, {3: E | W, 5: W | N, 2: SOUTH | W, 1: E | SOUTH, 7: N});
  assert.deepEqual([...G.live(both)].sort(), [1, 2, 3, 4, 5, 7], 'over it, round, and under its own bridge');
});

test('a crossing takes neither a tap nor a hold, and frost passes it by', () => {
  const {s, cell} = first();
  for (const type of ['turn', 'press']) assert.equal(S.canDo(s, {type, cell}), false, type);
  const g = structuredClone(s.grid);
  g.cells.forEach((c, i) => { c.lock = i !== cell && !c.black; });
  assert.equal(G.frostPick(g, () => 0), null);
});

test('only Network has them, from its first grid on, and the grids can be solved on every difficulty', () => {
  for (const difficulty of LEVELS) {
    const from = S.tuningOf(run(difficulty)).specialFrom;
    for (let g = 1; g <= from; g++) assert.equal(crossingsOf(toGrid(run(difficulty), g)).length, +(g >= from), `${difficulty}, grid ${g}`);
    assert.equal(crossingsOf(toGrid(S.newRun(SEEDS[0], {difficulty, board: 'station'}), from)).length, 0, `${difficulty}, Station`);
  }
  for (const seed of SEEDS) { const {s} = first(seed); assert.equal(play(s, ...solution(s)).state.mode, 'live', `seed ${seed}`); }
});

test('the light runs along each lane in its turn, and a finished line counts the crossing twice', () => {
  for (const still of [false, true]) for (const seed of SEEDS) {
    const {s, cell} = first(seed), {path, cells} = s.grid, m = createMotion(LOOK.turn.network, still), seen = [];
    const done = change(s, c => { for (const i of path) c.grid.cells[i].m = cells[i].sol; c.live = [...G.live(c.grid)]; });
    m.start(done);
    for (let i = 0; !m.arrived; i++) {
      assert.ok(i < 1e4, 'the light never arrives');
      m.advance(S.TICK, done);
      const lanes = m.tiles[cell].lanes.map(p => p >= 1).join();
      if (seen.at(-1) !== lanes) seen.push(lanes);
    }
    assert.equal(seen.at(-1), 'true,true');
    if (!still) assert.ok(seen.includes('true,false') || seen.includes('false,true'), `seed ${seed}: one lane lights before the other`);
    assert.ok([...m.light.values()].filter(o => o.cell === cell).length === 2);
    assert.ok(m.joined >= path.length, `seed ${seed}: ${m.joined} of ${path.length}`);
  }
});

test('a lane goes dark alone when the line before it is cut, while the other stays lit', () => {
  const {s, cell} = first(), {path, cells} = s.grid, m = createMotion(LOOK.turn.network, true), at = path.indexOf(cell);
  const done = change(s, c => { c.grid.cells.forEach((x, i) => { if (!x.path) x.m = 0; }); for (const i of path) c.grid.cells[i].m = cells[i].sol; c.live = [...G.live(c.grid)]; });
  m.start(done); m.advance(1, done);
  const next = S.step(done, {type: 'turn', cell: path[at + 1]});   // the first tile after it
  for (const e of next.events) m.event(e, next.state);
  m.advance(1, S.step(next.state, TICK).state);
  assert.deepEqual([...m.tiles[cell].lanes].sort(), [0, 1]);
  assert.equal(m.tiles[cell].lit, 1);
});
