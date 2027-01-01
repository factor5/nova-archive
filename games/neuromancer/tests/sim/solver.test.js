/* A solver that plays by the real rules (IDEAS.md 140): it presses and holds the locks in the way until they break and turns the path
   tiles, all in game time, so a grid that only looks solvable would stop it. Only black ICE waits (its arming is put off), as the
   solver does not look where its tiles point while they turn. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, SEEDS, LEVELS, TICK, play, until, change, blockers, solution, withBreakers} from './helpers.js';

const GRIDS = 9;   // far enough for every grid size

test('every grid can be cracked by breaking the locks in the way, on every difficulty and with every special rule', () => {
  let broken = 0;
  for (const board of [null, ...Object.keys(S.SPECIALS)]) for (const difficulty of LEVELS) for (const seed of SEEDS.slice(0, 5)) {
    let s = S.newRun(seed, {difficulty, board});
    while (s.grid.number <= GRIDS) {
      const at = `${board}, ${difficulty}, seed ${seed}, grid ${s.grid.number}`, locks = blockers(s);
      s = withBreakers(change(s, c => { c.arming = 1e9; c.clock = 1e9; }), locks.length);
      for (const cell of locks) s = until(play(s, {type: 'press', cell}, TICK).state, x => !x.held).state;
      assert.equal(s.breakers, 0, `${at}: one icebreaker for each`);
      broken += locks.length;
      s = play(s, ...solution(s)).state;
      assert.equal(s.mode, 'live', at);
      s = until(change(s, c => { c.clock = 60; }), x => x.mode === 'play').state;
    }
  }
  assert.ok(broken > 0, 'no lock stood in the way');
});
