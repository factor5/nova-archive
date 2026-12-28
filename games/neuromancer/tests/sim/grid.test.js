/* The generated grids and creeping ICE's pick (README.md 4.3 and 4.5), straight on sim/grid.js. These were the browser scenarios
   GM-36 and GM-37 until 2026-12-26: the same checks on the same grids. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../../sim/grid.js';
import {rng} from '../../sim/rng.js';

const ICE = {locked: 4, black: 4};   // the most of each on any difficulty
const GRIDS = 150;

test('every generated grid can be solved by turning its path tiles, and starts neither solved nor touching black ICE', () => {
  for (const n of [4, 5, 6]) for (let seed = 1; seed <= GRIDS; seed++) {
    const at = `size ${n}, seed ${seed}`, g = G.makeGrid(G.gridSeed(seed, n * 100), {n, ...ICE});
    const start = G.live(g);
    assert.ok(!G.solved(g, start), `${at}: starts solved`);
    assert.ok(!G.touches(g, start), `${at}: starts touching black ICE`);
    for (const i of g.path) {
      const c = g.cells[i];
      assert.ok(!c.black, `${at}: black ICE on the path`);
      if (c.lock) assert.equal(c.m, c.sol, `${at}: a locked path tile the wrong way round`);
      assert.ok([0, 1, 2, 3].some(q => G.rotN(c.m, q) === c.sol), `${at}: a path tile that cannot be turned to its solution`);
      c.m = c.sol;
    }
    const line = G.live(g);
    assert.ok(G.solved(g, line), `${at}: not solved by its path`);
    assert.ok(!G.touches(g, line), `${at}: its solution touches black ICE`);
  }
});

test('creeping ICE never picks a path tile, black ICE or a locked tile, until nothing else is left', () => {
  for (let seed = 1; seed <= GRIDS; seed++) {
    const g = G.makeGrid(G.gridSeed(seed, 7), {n: 6, ...ICE}), R = rng(seed);
    let picks = 0;
    for (let i; (i = G.creepPick(g, R)) >= 0; picks++) {
      const c = g.cells[i];
      assert.ok(!c.path && !c.black && !c.lock, `seed ${seed}: picked tile ${i}`);
      c.lock = true;
    }
    assert.ok(picks > 0, `seed ${seed}: nothing picked`);
    assert.ok(g.cells.every(c => c.path || c.black || c.lock), `seed ${seed}: stopped early`);
  }
});
