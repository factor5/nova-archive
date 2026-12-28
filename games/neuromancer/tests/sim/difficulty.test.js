/* Difficulty (README 6.1): which numbers a run plays by. What the numbers are is tuning, and not tested. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, SEEDS, LEVELS, solution, toCard, toGrid, change, play} from './helpers.js';

const ICE = {lock: ['lockFrom', c => c.lock], black: ['blackFrom', c => c.black]};

test('a run starts on its difficulty\'s clock and keeps the difficulty; without one, or with an unknown one, it is Normal', () => {
  for (const difficulty of LEVELS) {
    const s = S.newRun(SEEDS[0], {difficulty});
    assert.equal(s.difficulty, difficulty);
    assert.equal(S.seconds(s.clock), S.tuningOf(s).clockStart);
    assert.equal(toGrid(s, 2).difficulty, difficulty);
  }
  for (const difficulty of [undefined, 'brutal', 'toString']) assert.deepEqual(S.newRun(SEEDS[0], {difficulty}), S.newRun(SEEDS[0]));
  assert.equal(S.newRun(SEEDS[0]).difficulty, 'normal');
  assert.deepEqual(S.tuningOf(S.newRun(SEEDS[0])), S.tuning);
});

test('on every difficulty a cracked grid adds that difficulty\'s time, and each ICE type is named and comes on its own first grid', () => {
  for (const difficulty of LEVELS) {
    let s = change(S.newRun(SEEDS[0], {difficulty}), c => { c.clock = 60; });
    const T = S.tuningOf(s);
    assert.equal(S.seconds(toCard(s).state.card.added), T.timePer[s.grid.n], difficulty);
    for (const [ice, [from, has]] of Object.entries(ICE)) {
      s = toGrid(S.newRun(SEEDS[0], {difficulty}), T[from] - 1);
      assert.ok(!s.grid.cells.some(has), `${difficulty}: no ${ice} before its grid`);
      const card = toCard(s).state;
      assert.ok(card.card.news.includes(ice), `${difficulty}: ${ice} is named`);
      assert.ok(toGrid(card, T[from]).grid.cells.some(has), `${difficulty}: ${ice} on its grid`);
    }
  }
});

test('the same seed gives grids that can be solved on every difficulty', () => {
  for (const difficulty of LEVELS) for (const seed of SEEDS.slice(0, 5)) {
    const T = S.tuningOf(S.newRun(seed, {difficulty}));
    const s = toGrid(S.newRun(seed, {difficulty}), Math.max(T.blackFrom, T.creepFrom) + 1);
    assert.equal(play(s, ...solution(s)).state.mode, 'live', `${difficulty}, seed ${seed}`);
  }
});
