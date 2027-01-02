/* Invariants (README 10.7), played by a scripted player over many seeds and checked after every action (the JSON round-trip and
   the no-change check every DEEP-th tick, to keep the suite quick). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, SEEDS, LEVELS, TICK, play, until, toEnd, solve, change, gridWith, lockedCell} from './helpers.js';
import {TURNS, isSet, live, openedBy, rotN, solved, stands, touches} from '../../sim/grid.js';
import {rng} from '../../sim/rng.js';

const DEEP = 20, BOARDS = ['station', ...Object.keys(S.SPECIALS)];

/* A seeded player on one of the difficulties, quick or slow (some must hear the heartbeat): it mostly turns the next wrong path tile and sometimes any tile, presses locked tiles (the odd
   seeds let go or slide off some of them), and taps some cards away. */
function playRun(seed, step) {
  let s = S.newRun(seed, {difficulty: LEVELS[seed % LEVELS.length], board: BOARDS[seed % BOARDS.length]});
  const T = S.tuningOf(s), grids = Math.max(T.lockFrom, T.blackFrom, T.frostFrom) + 2;   // far enough for every ICE type
  const me = rng(seed ^ 0x9e3779b9), log = [], pace = 20 * (1 + seed % 6);
  const pick = () => {
    if (s.held) return seed % 2 && me() < 0.1 ? {type: me() < 0.5 ? 'release' : 'cancel'} : TICK;
    if (s.mode === 'card') return me() < 0.02 ? {type: 'goOn'} : TICK;
    if (s.tick % pace || me() < 0.4) return TICK;
    const {path, cells} = s.grid, next = path.find(i => !stands(cells[i]));
    const cell = me() < 0.8 && next !== undefined ? next : Math.floor(me() * cells.length);
    return {type: cells[cell].lock || isSet(cells[cell]) ? 'press' : 'turn', cell};
  };
  while (!s.end && s.grid.number <= grids) {
    const want = pick(), a = S.canDo(s, want) ? want : TICK;
    s = step(s, a);
    log.push(a);
  }
  return {log, last: s};
}

test('invariants hold after every action', () => {
  for (const seed of SEEDS) playRun(seed, (prev, a) => {
    const deep = prev.tick % DEEP === 0, before = deep && JSON.stringify(prev);
    const {state: s, events} = S.step(prev, a);
    if (deep) {
      assert.equal(JSON.stringify(prev), before, 'step changed the state it was given');
      assert.deepEqual(JSON.parse(JSON.stringify(s)), s, 'JSON round-trip');
    }
    const T = S.tuningOf(s);
    for (const e of events) assert.ok(S.EVENT_TYPES.includes(e.type), e.type);
    assert.ok(S.MODES.includes(s.mode), s.mode);
    assert.ok(s.clock >= 0 && S.seconds(s.clock) <= T.clockMax, 'clock in range');
    assert.ok(s.breakers >= 0 && s.breakers <= T.breakersMax, 'icebreakers in range');
    assert.ok(s.grid.number - s.cores === (s.mode === 'card' ? 0 : 1), 'one core for each grid behind');
    const line = live(s.grid);
    assert.deepEqual(new Set(s.live), line, 'the live line is up to date');
    if (s.mode === 'play' && !s.end) {
      assert.ok(!solved(s.grid, line), 'a finished line is never left in play');
      assert.ok(s.arming > 0 || !touches(s.grid, line), 'armed black ICE is never survived');
    }
    if (s.held) assert.ok(s.mode === 'play' && !s.end && (s.grid.cells[s.held.cell].lock || isSet(s.grid.cells[s.held.cell])), 'only a locked or set tile in play is held');
    if (s.frost) assert.ok(s.mode === 'play' && !s.grid.cells[s.frost.cell].lock && s.grid.cells[s.frost.from].lock, 'frost grows from a locked tile onto a free one');
    if (!s.end) assert.deepEqual(openedBy(s.grid, line), [], 'no tile beside the live line is dark');
    for (const c of s.grid.cells) assert.ok(!(c.dark && (c.lock || c.black || c.shard)), 'locks, black ICE and shards are never hidden');
    for (const c of s.grid.cells) assert.ok(c.left === null || (c.left >= 0 && c.left <= TURNS && !c.lock), 'a brittle tile has turns in range and never freezes');
    for (const c of s.grid.cells) if (c.link) {
      const [a, b] = s.grid.cells.filter(x => x.link === c.link);
      assert.ok([0, 1, 2, 3].some(q => [a, b].every(x => rotN(x.m, q) === x.sol)), 'a linked pair can always be put right');
    }
    if (s.end) assert.ok(S.ENDS.includes(s.end.by), s.end.by);
    return s;
  });
});

test('every event the simulation names happens, each on a state made for it', () => {
  const s = S.newRun(SEEDS[0]), lock = change(gridWith('lock'), c => { c.breakers = 1; });
  const held = play(lock, {type: 'press', cell: lockedCell(lock)}).state;
  const line = solve(s), frost = until(change(gridWith('frost'), c => { c.clock = 1e6; }), x => x.frost);
  const brittle = change(s, c => { const x = c.grid.cells[c.grid.path[0]]; x.m = 0; x.left = 1; c.breakers = 1; }), cell = s.grid.path[0];   // no line gets in
  const set = play(brittle, {type: 'turn', cell});
  const seen = [set, until(play(set.state, {type: 'press', cell}).state, x => !x.held), line, until(line.state, x => x.grid.number === 2), toEnd(s), play(held, {type: 'release'}), until(held, x => !x.held),
    until(gridWith('black'), x => x.arming === 0), frost, until(frost.state, x => !x.frost), play(frost.state, {type: 'turn', cell: frost.state.frost.cell})];
  assert.deepEqual([...new Set(seen.flatMap(r => r.events.map(e => e.type)))].sort(), [...S.EVENT_TYPES].sort());
});

test('the same seed and actions give the same run', () => {
  for (const seed of SEEDS.slice(0, 5)) {
    const {log, last} = playRun(seed, (s, a) => S.step(s, a).state);
    assert.deepEqual(log.reduce((s, a) => S.step(s, a).state, S.newRun(seed, {difficulty: last.difficulty, board: BOARDS[seed % BOARDS.length]})), last);
  }
});

test('an unknown or missing action throws', () => {
  const s = S.newRun(SEEDS[0]);
  for (const a of [undefined, null, 'tick', {}, {type: 'resize'}]) { assert.ok(!S.canDo(s, a)); assert.throws(() => S.step(s, a)); }
});
