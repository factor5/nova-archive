/* Linked tiles, Foundry's special rule (README 12.9). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, SEEDS, LEVELS, TICK, change, play, until, toCard, toGrid, types, only} from './helpers.js';
import * as G from '../../sim/grid.js';
import {PAIRS as PLATES} from '../../scenes/foundry/link.js';

const GRIDS = 150, PAIRS = 2;
const run = (seed = SEEDS[0], difficulty = 'normal') => S.newRun(seed, {difficulty, board: 'foundry'});
const pairOf = (grid, k) => grid.cells.flatMap((c, i) => c.link === k ? [i] : []);
/* A first linked grid, and its pair. */
const linked = () => { const s = toGrid(run(), S.tuning.specialFrom); return {s, pair: pairOf(s.grid, 1)}; };

test('a pair is two free tiles of the route away from black ICE, turned out of place, and the same turns put both right', () => {
  let pairs = 0;
  for (const n of [4, 5, 6]) for (let seed = 1; seed <= GRIDS; seed++) {
    const g = G.makeGrid(G.gridSeed(seed, n), {n, locked: 4, black: n > 4 ? 4 : 1, blocking: 3, shard: true, linked: PAIRS}), at = `size ${n}, seed ${seed}`, line = G.live(g);
    assert.ok(!G.solved(g, line) && !G.touches(g, line), `${at}: how it starts`);
    for (let k = 1; k <= PAIRS; k++) {
      const pair = pairOf(g, k);
      if (!pair.length) continue;   // no two tiles that fit
      pairs++;
      assert.equal(pair.length, 2, at);
      for (const i of pair) {
        const c = g.cells[i];
        assert.ok(c.path && !c.lock && !c.black && i !== g.path[0], `${at}: tile ${i}`);
        assert.ok(!G.DIRS.some(([, dr, dc]) => { const r = Math.floor(i / n) + dr, q = i % n + dc; return r >= 0 && r < n && q >= 0 && q < n && g.cells[r * n + q].black; }), `${at}: tile ${i} is beside black ICE`);
      }
      assert.ok(pair.some(i => g.cells[i].m !== g.cells[i].sol), `${at}: nothing to turn`);
      assert.ok([1, 2, 3].some(q => pair.every(i => G.rotN(g.cells[i].m, q) === g.cells[i].sol)), `${at}: no number of turns puts both right`);
    }
  }
  assert.ok(pairs > 0);
});

test('only a board with the rule has them, from its first grid on, on every difficulty', () => {
  for (const difficulty of LEVELS) {
    const from = S.tuningOf(run(SEEDS[0], difficulty)).specialFrom, has = s => s.grid.cells.some(c => c.link);
    for (let g = 1; g <= from; g++) {
      assert.equal(has(toGrid(run(SEEDS[0], difficulty), g)), g >= from, `${difficulty}, grid ${g}`);
      assert.ok(!has(toGrid(S.newRun(SEEDS[0], {difficulty, board: 'network'}), g)), `${difficulty}, grid ${g} of Network`);
    }
  }
  assert.equal(S.newRun(1, {board: 'constructor'}).special, null, 'an unknown board has none');
});

test('the grid card before the first ones names them, and no other card does', () => {
  const from = S.tuning.specialFrom;
  for (let g = 1; g <= from; g++) assert.equal(toCard(toGrid(run(), g)).state.card.news.includes('linked'), g === from - 1, `after grid ${g}`);
  assert.ok(!toCard(toGrid(S.newRun(SEEDS[0]), from - 1)).state.card.news.includes('linked'));
});

test('turning either tile turns both, and nothing else', () => {
  const {s, pair} = linked();
  for (const cell of pair) {
    const {state, events} = play(s, {type: 'turn', cell});
    assert.deepEqual(only(events, 'turned').map(e => e.cell), pair);
    state.grid.cells.forEach((c, i) => assert.equal(c.m, pair.includes(i) ? G.rot1(s.grid.cells[i].m) : s.grid.cells[i].m, `tile ${i}`));
  }
});

test('while one of them is locked neither turns, and once the lock is broken both do', () => {
  const {s, pair: [a, b]} = linked(), locked = change(s, c => { c.grid.cells[a].lock = true; });
  const {state, events} = play(locked, {type: 'turn', cell: b});
  assert.deepEqual([events, state.grid], [[{type: 'refused', cell: b}], locked.grid]);
  const open = until(play(locked, {type: 'press', cell: a}).state, x => !x.held).state;
  assert.equal(only(play(open, {type: 'turn', cell: b}).events, 'turned').length, 2);
});

test('turning one shakes frost off the other', () => {
  const {s, pair: [a, b]} = linked(), frosty = change(s, c => { c.frost = {cell: a, from: b === 0 ? 1 : 0, ticks: 0, of: 1e6}; });
  const {state, events} = play(frosty, {type: 'turn', cell: b});
  assert.deepEqual([state.frost, only(events, 'shaken')], [null, [{type: 'shaken', cell: a}]]);
  assert.ok(types(play(state, TICK).events).every(t => t !== 'crept'));
});

test('there is a plate to draw for every pair a grid can have', () => {
  for (const difficulty of LEVELS) for (const pairs of Object.values(S.tuningOf(run(1, difficulty)).linked)) assert.ok(pairs <= PLATES.length, difficulty);
});
