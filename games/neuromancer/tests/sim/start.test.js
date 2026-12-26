/* A fresh run, and what a seed fixes (README 4.3, 10.3). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, play, solve, solution, until, toCard, nextGrid, toGrid, gridWith, change, freeCell} from './helpers.js';
import {next} from '../../sim/rng.js';

test('a run starts in play on grid 1 with a full clock and nothing cracked', () => {
  const s = S.newRun(SEEDS[0]);
  assert.equal(s.mode, 'play');
  assert.equal(s.grid.number, 1);
  assert.equal(s.cores, 0);
  assert.equal(S.seconds(s.clock), T.clockStart);
  assert.equal(s.breakers, T.breakersStart);
  assert.equal(s.card, null);
  assert.equal(s.end, null);
});

test('a seed must be an integer', () => {
  for (const bad of [undefined, null, 1.5, '7', NaN]) assert.throws(() => S.newRun(bad));
});

test('the same seed gives the same grid, another seed another', () => {
  assert.deepEqual(S.newRun(SEEDS[0]), S.newRun(SEEDS[0]));
  assert.notDeepEqual(S.newRun(SEEDS[0]).grid, S.newRun(SEEDS[1]).grid);
});

test('grid g of a seed is the same whatever was played before it', () => {
  for (const seed of SEEDS.slice(0, 5)) {
    const s = S.newRun(seed), cell = freeCell(s);
    const fiddled = play(s, ...Array(4).fill({type: 'turn', cell}), {type: 'tick'}).state;
    // creeping ICE and the card lines draw from the run's stream: move it, and the grids must not notice
    fiddled.rng = (fiddled.rng + 12345) >>> 0;
    assert.deepEqual(toGrid(fiddled, 3).grid, toGrid(s, 3).grid);
  }
});

test('the card lines and creeping ICE share the run\'s stream, one draw each, and nothing else draws from it', () => {
  const s = S.newRun(SEEDS[0]), turned = play(s, ...solution(s)).state;
  assert.equal(turned.rng, s.rng);
  const [roll, after] = next(s.rng), card = toCard(s).state;
  assert.equal(card.card.line, Math.floor(roll * S.LINES));
  assert.equal(card.rng, after);
  assert.equal(until(card, x => x.mode === 'play').state.rng, after);
  const creep = change(gridWith('creep'), c => { c.clock = 1e6; });
  const free = creep.grid.cells.flatMap((c, i) => c.path || c.lock || c.black ? [] : [i]);
  const [pick, then] = next(creep.rng), r = until(creep, x => x.tick === creep.tick + creep.creeping);
  assert.equal(r.events.find(e => e.type === 'crept').cell, free[Math.floor(pick * free.length)]);
  assert.equal(r.state.rng, then);
});

test('the next grid starts after the card, its number one higher, unsolved and in play', () => {
  const s = nextGrid(S.newRun(SEEDS[0]));
  assert.equal(s.grid.number, 2);
  assert.equal(s.mode, 'play');
  assert.equal(solve(s).state.mode, 'live');
});
