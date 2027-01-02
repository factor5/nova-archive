/* Two cores, Synapse's special rule (README 12.15). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, SEEDS, change, play, toGrid, types} from './helpers.js';
import {createMotion} from '../../scenes/motion.js';
import * as G from '../../sim/grid.js';

const GRIDS = 150;
/* A first grid with two cores, every other tile blank and the way to both as it belongs, but for the tile beside core number k, which stands a quarter turn off. */
function oneOff(k) {
  const s = toGrid(S.newRun(SEEDS[0], {difficulty: 'normal', board: 'synapse'}), S.tuning.specialFrom), cell = G.coreCells(s.grid)[k];
  return {cell, s: change(s, c => {
    for (const x of c.grid.cells) { x.lock = false; x.m = x.path ? x.sol : 0; }
    const x = c.grid.cells[cell];
    while (G.rot1(x.m) !== x.sol) x.m = G.rot1(x.m);
    c.live = [...G.live(c.grid)];
  })};
}

test('a grid with two cores has them rows apart, and the line that stands right splits and reaches both', () => {
  for (const n of [4, 5, 6]) for (let seed = 1; seed <= GRIDS; seed++) {
    const g = G.makeGrid(G.gridSeed(seed, n), {n, locked: 4, black: n > 4 ? 4 : 1, blocking: 3, shard: true, twoCores: 1}), at = `size ${n}, seed ${seed}`;
    assert.ok(g.r2 !== null && Math.abs(g.r1 - g.r2) >= 2, `${at}: rows ${g.r1} and ${g.r2}`);
    assert.ok(!G.solved(g, G.live(g)), `${at}: starts solved`);
    assert.equal(new Set(g.path).size, g.path.length, `${at}: a tile twice on the way`);
    assert.ok(g.cells.every((c, i) => c.path === g.path.includes(i) && !(c.path && c.black) && c.m !== 15 && c.sol !== 15), at);
    for (const c of g.cells) c.m = c.sol;   // the others blank: a loose one beside the shard may lead to black ICE until it is turned
    const line = G.live(g);
    assert.ok(G.solved(g, line) && !G.touches(g, line), `${at}: not solved by its path`);
    assert.ok(G.solved({...g, r2: null}, line) && G.solved({...g, r1: g.r2, r2: null}, line), at);
  }
});

test('one core is not enough, whichever it is; the line has to reach both at once', () => {
  for (const k of [0, 1]) {
    const {s, cell} = oneOff(k), [near, far] = [1 - k, k].map(i => G.coreCells(s.grid)[i]);
    assert.ok(s.live.includes(near) && s.mode === 'play', `core ${1 - k} is not reached`);
    const r = play(s, {type: 'turn', cell});
    assert.deepEqual(types(r.events), ['turned', 'wentLive']);
    assert.ok([near, far].every(i => r.state.live.includes(i)));
  }
});

test('each core is lit by its own line, and the light has arrived once both are', () => {
  const {s, cell} = oneOff(1), m = createMotion({up: .1, turn: .1, down: .1}, false), lit = () => m.cores.map(c => c.lit);
  m.start(s);
  assert.deepEqual(m.cores.map(c => c.cell), G.coreCells(s.grid));
  for (let i = 0; i < 600 && lit()[0] < 1; i++) m.advance(1 / 60, s);
  assert.deepEqual(lit(), [1, 0]);
  assert.ok(!m.arrived && m.toCore === null);
  const done = play(s, {type: 'turn', cell});
  for (const e of done.events) m.event(e, done.state);
  for (let i = 0; i < 600 && !m.arrived; i++) m.advance(1 / 60, done.state);
  assert.deepEqual([lit(), m.toCore], [[1, 1], 0]);
});
