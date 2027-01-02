/* Brittle tiles, Biomech's special rule (README 12.14). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, SEEDS, LEVELS, change, only, play, solution, ticksFor, toGrid, types, until, withBreakers} from './helpers.js';
import {LOOK} from '../../tuning.js';
import {createMotion} from '../../scenes/motion.js';
import * as G from '../../sim/grid.js';

const GRIDS = 150, COUNT = 4;
const run = (difficulty = 'normal', seed = SEEDS[0]) => S.newRun(seed, {difficulty, board: 'biomech'});
const brittleOf = s => s.grid.cells.flatMap((c, i) => c.left === null ? [] : [i]);
/* A first grid with brittle tiles and no black ICE, and one of them; the entry's tile lets no line in, so nothing is finished by chance. */
function first(breakers = 1) {
  const s = withBreakers(change(toGrid(run(), S.tuning.specialFrom), c => { const {cells, path} = c.grid; cells[path[0]].m = 0; c.live = []; }), breakers);
  return {s, cell: brittleOf(s)[0]};
}
const turns = (cell, n) => Array.from({length: n}, () => ({type: 'turn', cell}));
const setOne = breakers => { const {s, cell} = first(breakers); return {...play(s, ...turns(cell, G.TURNS)), cell}; };

test('brittle tiles are free, some on the path and some off it, never its ends, on the same grid as without them; none needs more turns than it has', () => {
  let both = 0;
  for (const n of [4, 5, 6]) for (let seed = 1; seed <= GRIDS; seed++) {
    const o = {n, locked: 4, black: n > 4 ? 4 : 1, blocking: 3, shard: true}, g = G.makeGrid(G.gridSeed(seed, n), {...o, brittle: COUNT}), at = `size ${n}, seed ${seed}`;
    const brittle = g.cells.flatMap((c, i) => c.left === null ? [] : [i]);
    assert.ok(brittle.length <= COUNT, at);
    if (brittle.some(i => g.cells[i].path) && brittle.some(i => !g.cells[i].path)) both++;
    for (const i of brittle) {
      const c = g.cells[i];
      assert.ok(!c.lock && !c.black && !c.shard && i !== g.path[0] && i !== g.path.at(-1), `${at}: tile ${i}`);
      if (c.sol) assert.ok(Array.from({length: c.left + 1}, (_, q) => G.rotN(c.m, q)).includes(c.sol), `${at}: tile ${i} cannot be put right`);
      c.left = null;
    }
    assert.deepEqual(g, G.makeGrid(G.gridSeed(seed, n), o), `${at}: the grid under them is another one`);
  }
  assert.ok(both > 0);
});

test('a brittle tile sets with its last turn, and then only a hold is taken', () => {
  const {s, cell} = first(), before = play(s, ...turns(cell, G.TURNS - 1)), last = play(before.state, ...turns(cell, 1));
  assert.ok(S.canDo(before.state, {type: 'turn', cell}) && !S.canDo(before.state, {type: 'press', cell}));
  assert.deepEqual(types(before.events), types(before.events).filter(t => t === 'turned'));
  assert.deepEqual(last.events, [{type: 'turned', cell}, {type: 'set', cell}]);
  assert.ok(!S.canDo(last.state, {type: 'turn', cell}) && S.canDo(last.state, {type: 'press', cell}));
});

test('held long enough a set tile comes free for an icebreaker, or for time with none left, and has all its turns again', () => {
  for (const breakers of [1, 0]) {
    const {state, cell} = setOne(breakers), r = until(play(state, {type: 'press', cell}).state, x => !x.held), paid = breakers ? 'breaker' : 'time';
    assert.deepEqual(only(r.events, 'freed'), [{type: 'freed', cell, paid}]);
    assert.ok(!types(r.events).includes('broke'));
    assert.deepEqual([r.state.breakers, r.state.grid.cells[cell].left, r.state.grid.cells[cell].m], [0, G.TURNS, state.grid.cells[cell].m]);
    assert.ok(breakers || state.clock - r.state.clock > ticksFor(S.tuning.breakerPrice) - 1);
    assert.ok(S.canDo(r.state, {type: 'turn', cell}));
  }
  const {state, cell} = setOne(1), early = play(state, {type: 'press', cell}, {type: 'release'});
  assert.deepEqual(types(early.events), ['refused']);
  assert.equal(early.state.grid.cells[cell].left, 0);
});

test('frost passes brittle tiles by', () => {
  const {s, cell} = first(), g = structuredClone(s.grid);
  g.cells.forEach((c, i) => { c.lock = i !== cell && !c.black; });
  assert.equal(G.frostPick(g, () => 0), null);
  g.cells[cell].left = null;
  assert.equal(G.frostPick(g, () => 0).cell, cell);
});

test('only Biomech has them, from its first grid on, and the grids can be solved without freeing one', () => {
  for (const difficulty of LEVELS) {
    const from = S.tuningOf(run(difficulty)).specialFrom;
    for (let g = 1; g <= from; g++) assert.equal(brittleOf(toGrid(run(difficulty), g)).length > 0, g >= from, `${difficulty}, grid ${g}`);
    assert.equal(brittleOf(toGrid(S.newRun(SEEDS[0], {difficulty, board: 'station'}), from)).length, 0, `${difficulty}, Station`);
  }
  for (const seed of SEEDS) { const s = toGrid(run('normal', seed), S.tuning.specialFrom); assert.equal(play(s, ...solution(s)).state.mode, 'live', `seed ${seed}`); }
});

test('the drawing turns a tile to stone once it has landed, and back once it is free', () => {
  for (const still of [false, true]) {
    const {s, cell} = first(), m = createMotion(LOOK.turn.biomech, still);
    m.start(s);
    const {state, events} = play(s, ...turns(cell, G.TURNS));
    for (const e of events) m.event(e, state);
    if (!still) { m.advance(S.TICK, state); assert.ok(m.tiles[cell].busy && m.tiles[cell].set === 0 && m.stones === 0, 'still in the air'); }
    for (let i = 0; i < 1e4 && m.tiles[cell].set < 1; i++) m.advance(S.TICK, state);
    assert.deepEqual([m.tiles[cell].set, m.tiles[cell].busy, m.stones], [1, false, 1]);
    assert.equal(m.takeMoments().filter(e => e.type === 'snapped').length, G.TURNS);
    const free = change(state, c => { c.grid.cells[cell].left = G.TURNS; });
    for (let i = 0; i < 1e4 && m.tiles[cell].set > 0; i++) m.advance(S.TICK, free);
    assert.equal(m.tiles[cell].set, 0);
  }
});
