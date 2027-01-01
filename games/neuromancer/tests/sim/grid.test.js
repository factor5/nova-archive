/* The generated grids and frost's pick (README.md 4.3 and 4.5), straight on sim/grid.js. These were the browser scenarios
   GM-36 and GM-37 until 2026-12-26: the same checks on the same grids. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../../sim/grid.js';
import {rng} from '../../sim/rng.js';

const ICE = {locked: 4, black: 4, blocking: 3, shard: true};   // the most of each on any difficulty
const GRIDS = 150;

const sides = (g, i) => G.DIRS.flatMap(([bit, dr, dc]) => {
  const r = Math.floor(i / g.n) + dr, c = i % g.n + dc;
  return r >= 0 && r < g.n && c >= 0 && c < g.n ? [{bit, back: {1: 4, 2: 8, 4: 1, 8: 2}[bit], cell: g.cells[r * g.n + c]}] : [];
});
/* The free tiles beside a shard turn away from it, so that they lead the line nowhere. */
const turnAway = (g, shard) => { for (const {back, cell} of sides(g, shard)) if (!cell.sol && !cell.lock) for (let q = 0; q < 4 && cell.m & back; q++) cell.m = G.rot1(cell.m); };
const pointsAtBlack = (g, i) => sides(g, i).some(({bit, cell}) => g.cells[i].m & bit && cell.black);

test('every generated grid can be solved by breaking the locks in the way and turning its path tiles, and starts neither solved nor touching black ICE', () => {
  for (const n of [4, 5, 6]) for (let seed = 1; seed <= GRIDS; seed++) {
    const at = `size ${n}, seed ${seed}`, g = G.makeGrid(G.gridSeed(seed, n * 100), {n, ...ICE});
    const start = G.live(g);
    assert.ok(!G.solved(g, start), `${at}: starts solved`);
    assert.ok(!G.touches(g, start), `${at}: starts touching black ICE`);
    let blocking = 0;
    for (const i of g.path) {
      const c = g.cells[i];
      assert.ok(!c.black, `${at}: black ICE on the path`);
      if (c.lock && c.m !== c.sol) { blocking++; assert.ok(!pointsAtBlack(g, i), `${at}: a lock in the way points at black ICE`); }
      assert.ok([0, 1, 2, 3].some(q => G.rotN(c.m, q) === c.sol), `${at}: a path tile that cannot be turned to its solution`);
      c.m = c.sol;
    }
    for (const c of g.cells) if (c.sol) c.m = c.sol;   // a shard's branch too: it leaves the path at a T
    const shard = g.cells.findIndex(c => c.shard);
    if (shard >= 0) turnAway(g, shard);
    assert.ok(blocking >= 1 && blocking <= ICE.blocking, `${at}: ${blocking} locks in the way`);
    const line = G.live(g);
    assert.ok(G.solved(g, line), `${at}: not solved by its path`);
    assert.ok(!G.touches(g, line), `${at}: its solution touches black ICE`);
  }
});

test('without blocking locks, a locked path tile stands the right way round', () => {
  for (let seed = 1; seed <= GRIDS; seed++) {
    const g = G.makeGrid(G.gridSeed(seed, 5), {n: 5, locked: 4, black: 2});
    assert.ok(g.path.every(i => !g.cells[i].lock || g.cells[i].m === g.cells[i].sol), `seed ${seed}`);
    assert.ok(!g.cells.some(c => c.shard), `seed ${seed}: a shard nobody asked for`);
  }
});

test('the line can always run through the shard to the core without touching black ICE, turning only tiles that are not locked', () => {
  let shards = 0;
  for (const n of [5, 6]) for (let seed = 1; seed <= GRIDS; seed++) {
    const at = `size ${n}, seed ${seed}`, g = G.makeGrid(G.gridSeed(seed, n), {n, ...ICE}), shard = g.cells.findIndex(c => c.shard);
    if (shard < 0) continue;   // no room for one
    shards++;
    assert.ok(!g.cells[shard].path && !g.cells[shard].lock && !g.cells[shard].black, `${at}: where it sits`);
    assert.equal(g.cells.filter(c => c.shard).length, 1, at);
    for (const c of g.cells) if (c.sol) { assert.ok(c.path || !c.lock, `${at}: its branch is locked`); c.m = c.sol; }
    turnAway(g, shard);
    const line = G.live(g);
    assert.ok(line.has(shard) && G.solved(g, line) && !G.touches(g, line), at);
  }
  assert.ok(shards > 0, 'no grid has one');
});

test('frost picks a tile beside a locked one, never black ICE or a locked tile, until nothing more can be reached', () => {
  for (let seed = 1; seed <= GRIDS; seed++) {
    const g = G.makeGrid(G.gridSeed(seed, 7), {n: 6, ...ICE}), R = rng(seed);
    let picks = 0;
    for (let next; (next = G.frostPick(g, R)); picks++) {
      const c = g.cells[next.cell];
      assert.ok(!c.black && !c.lock && g.cells[next.from].lock, `seed ${seed}: picked tile ${next.cell}`);
      assert.ok(sides(g, next.cell).some(x => x.cell === g.cells[next.from]), `seed ${seed}: ${next.from} is not beside ${next.cell}`);
      c.lock = true;
    }
    assert.ok(picks > 0, `seed ${seed}: nothing picked`);
  }
  assert.equal(G.frostPick(G.makeGrid(1, {n: 4}), rng(1)), null, 'no locked tile, no frost');
});
