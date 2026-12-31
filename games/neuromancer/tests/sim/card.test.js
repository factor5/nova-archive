/* A cracked core and the grid card (README 3, 4.4, 4.5). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, FIRST, gridWith, solution, unblocked, play, solve, until, toCard, change, withClock, ticksFor, only} from './helpers.js';
import {rotN} from '../../sim/grid.js';

const cracked = s => { const r = until(solve(s).state, x => x.mode === 'card'); return {state: r.state, event: only(r.events, 'cracked')[0]}; };

test('cracking adds time to the clock and tells how much', () => {
  const s = withClock(S.newRun(SEEDS[0]), 1), {state, event} = cracked(s);
  assert.ok(event.added > 0);
  assert.equal(state.clock, s.clock + event.added);
  assert.equal(state.card.added, event.added);
});

test('the clock never holds more than its maximum, and the card tells what was really added', () => {
  const s = change(S.newRun(SEEDS[0]), c => { c.clock = ticksFor(T.clockMax) - 1; });
  const {state, event} = cracked(s);
  assert.equal(S.seconds(state.clock), T.clockMax);
  assert.equal(event.added, 1);
});

test('time over the limit fills icebreakers, one for each price of one, and what is left waits for the next core', () => {
  const at = (spare, breakers) => cracked(change(S.newRun(SEEDS[0]), c => { c.clock = ticksFor(T.clockMax); c.spare = spare; c.breakers = breakers; }));
  const price = ticksFor(T.breakerPrice), time = ticksFor(T.timePer[4]);
  const short = at(price - time - 1, 0), full = at(price - time + 2, 0), two = at(2 * price - time, 0);
  assert.deepEqual([short.state.breakers, short.event.gained, short.state.spare], [0, 0, price - 1]);
  assert.deepEqual([full.state.breakers, full.event.gained, full.state.spare], [1, 1, 2]);
  assert.deepEqual([two.state.breakers, two.event.gained, two.state.card.gained], [2, 2, 2]);
  const most = at(price - 1, T.breakersMax);
  assert.deepEqual([most.state.breakers, most.event.gained, most.state.spare], [T.breakersMax, 0, 0]);
  const room = cracked(change(S.newRun(SEEDS[0]), c => { c.clock = 1; }));
  assert.equal(room.state.spare, 0, 'no time over the limit, nothing filled');
});

test('a shard gives an icebreaker if the line runs through it when the core cracks, and only then', () => {
  const s = change(gridWith('shard'), c => { c.breakers = 0; c.clock = 60; c.arming = 1; });
  const shard = s.grid.cells.findIndex(c => c.shard);
  // the short route alone: a shard that the line does not reach
  const without = cracked(change(s, c => { c.grid.cells[shard].m = 0; }));
  assert.deepEqual([without.event.shard, without.event.gained, without.state.breakers], [false, 0, 0]);
  // its branch first, then the route
  const open = unblocked(s), turns = open.grid.cells.flatMap((c, i) => c.sol && !c.path ? spins(open, i) : []);
  const onBranch = play(open, ...turns).state;
  assert.equal(onBranch.breakers, 0, 'touching it is not enough');
  const line = play(onBranch, ...solution(onBranch)).state, end = () => until(line, x => x.mode === 'card');
  assert.ok(line.live.includes(shard));
  const {state, events} = end(), [event] = only(events, 'cracked');
  assert.deepEqual([event.shard, event.gained, state.breakers, state.card.shard], [true, 1, 1, true]);
  const full = until(change(line, c => { c.breakers = T.breakersMax; }), x => x.mode === 'card');
  assert.deepEqual([full.state.breakers, only(full.events, 'cracked')[0].gained], [T.breakersMax, 0]);
});
/* The turns that bring one tile to where it belongs. */
const spins = (s, cell) => { const {m, sol} = s.grid.cells[cell]; return Array([0, 1, 2, 3].find(q => rotN(m, q) === sol)).fill({type: 'turn', cell}); };

test('the card before the first grid with an ICE type or a shard names it, and no other card does', () => {
  let s = S.newRun(SEEDS[0]);
  const last = Math.max(...Object.values(FIRST));
  for (let g = 1; g <= last; g++) {
    const {state, event} = cracked(s), want = Object.keys(S.NEWS).filter(k => FIRST[k] === g + 1);
    assert.deepEqual(event.news, want, `the card after grid ${g}`);
    assert.deepEqual(state.card.news, want);
    s = until(state, x => x.mode === 'play').state;
  }
});

test('the card stops the clock and goes on by itself', () => {
  const s = toCard(S.newRun(SEEDS[0])).state;
  const {state, events} = until(s, x => x.mode === 'play');
  assert.equal(state.clock, s.clock);
  assert.equal(state.tick - s.tick, s.card.ticks);
  assert.deepEqual(events, [{type: 'gridStarted', number: 2}]);
  assert.equal(state.card.endedBy, 'time');
});

test('goOn is refused while the card has just appeared, then starts the next grid sooner', () => {
  const s = toCard(S.newRun(SEEDS[0])).state, go = {type: 'goOn'};
  assert.ok(!S.canDo(s, go));
  assert.throws(() => S.step(s, go));
  const ready = until(s, x => S.canDo(x, go)).state;
  assert.equal(ready.mode, 'card');
  const {state, events} = play(ready, go);
  assert.deepEqual(events, [{type: 'gridStarted', number: 2}]);
  assert.equal(state.mode, 'play');
  assert.equal(state.card.endedBy, 'tap');
});

test('goOn only works on the card', () => {
  const s = S.newRun(SEEDS[0]);
  assert.ok(!S.canDo(s, {type: 'goOn'}));
  assert.ok(!S.canDo(solve(s).state, {type: 'goOn'}));
});

test('flavour lines vary and stay in range', () => {
  const lines = SEEDS.map(seed => cracked(S.newRun(seed)).event.line);
  assert.ok(lines.every(l => Number.isInteger(l) && l >= 0 && l < S.LINES));
  assert.ok(new Set(lines).size > 1);
});
