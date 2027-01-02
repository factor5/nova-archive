/* What moves on the grid for looks only (README 11.5), logic only and no tuning values: the rules turn a tile at once and the drawing
   follows, but it always ends up pointing the way the rules say. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, SEEDS, gridWith, nextGrid, change, solution, besideBlack} from './helpers.js';
import {rng} from '../../sim/rng.js';
import {createMotion} from '../../scenes/motion.js';

const TURN = {up: 0.2, turn: 0.3, down: 0.1}, FRAME = 1 / 60;   // made up: the seconds a tile takes to lift, turn a quarter and drop

/* A run and its drawing, moving together as in game.js; the clock is full, so the taps never run out of time. */
function table(s, still = false) {
  const m = createMotion(TURN, still);
  s = change(s, c => { c.clock = 1e9; });
  m.start(s);
  return {
    m, get s() { return s; },
    act(a) { if (!S.canDo(s, a)) return; const r = S.step(s, a); s = r.state; for (const e of r.events) m.event(e, s); },
    frames(n) { for (let i = 0; i < n; i++) m.advance(FRAME, s); },
    settle() { for (let i = 0; !m.settled; i++) { assert.ok(i < 1e4, 'the tiles never settle'); m.advance(FRAME, s); } },
  };
}
const pointsRight = ({m, s}, note) => s.grid.cells.forEach((c, i) => { if (!c.black) assert.equal(m.pointing(i), c.m, `${note}, cell ${i}`); });

test('a grid starts with every tile drawn the way it points', () => {
  for (const seed of SEEDS) pointsRight(table(gridWith('frost', seed)), `seed ${seed}`);
});

test('after any quick taps, on many tiles at once, the drawing ends up as the rules say', () => {
  for (const seed of SEEDS) {
    const t = table(gridWith('lock', seed)), me = rng(seed), n = t.s.grid.cells.length;
    for (let k = 0; k < 60; k++) {
      const cell = Math.floor(me() * n);
      for (let taps = Math.floor(me() * 6); taps > 0; taps--) { t.act({type: 'turn', cell}); t.frames(Math.floor(me() * 9)); }
    }
    t.settle();
    pointsRight(t, `seed ${seed}`);
  }
});

test('a tapped tile is on its way until it has made every turn it owes, and the others stay put', () => {
  const t = table(S.newRun(SEEDS[0])), cell = t.s.grid.path.find(i => !t.s.grid.cells[i].lock);
  t.act({type: 'turn', cell}); t.act({type: 'turn', cell});
  t.frames(1);
  assert.ok(!t.m.settled);
  assert.deepEqual(t.m.tiles.flatMap((tile, i) => (tile.busy ? [i] : [])), [cell]);
  t.settle();
  pointsRight(t, 'two taps');
});

test('with reduced motion a tile stands as the rules have it at once', () => {
  const t = table(S.newRun(SEEDS[0]), true), cell = t.s.grid.path.find(i => !t.s.grid.cells[i].lock);
  t.act({type: 'turn', cell});
  t.frames(1);
  assert.ok(t.m.settled);
  pointsRight(t, 'reduced motion');
});

test('a new grid starts still, whatever was turning', () => {
  const t = table(S.newRun(SEEDS[0]));
  t.act({type: 'turn', cell: t.s.grid.path[0]});
  t.frames(2);
  const s = nextGrid(t.s);
  t.m.event({type: 'gridStarted', number: s.grid.number}, s);
  assert.ok(t.m.settled);
  pointsRight({m: t.m, s}, 'the next grid');
});

test('the core waits until the light has run the whole line', () => {
  const t = table(S.newRun(SEEDS[0])), {n, r1} = t.s.grid, last = r1 * n + n - 1;
  for (const turn of solution(t.s)) t.act(turn);
  assert.equal(t.s.mode, 'live');
  assert.ok(!t.m.arrived);
  for (let i = 0; !t.m.arrived; i++) {
    assert.ok(i < 1e4, 'the light never arrives');
    if (t.m.light.get(last).p < 1) assert.equal(t.m.cores[0].lit, 0);
    t.frames(1);
  }
});

test('black ICE strikes only once the tiles have landed and the light has reached it', () => {
  const {state, entry} = besideBlack(S.newRun(SEEDS[0])), t = table(state);
  t.act({type: 'turn', cell: entry});
  assert.equal(t.s.end.by, 'black');
  for (let i = 0; t.m.sinceStrike === null; i++) { assert.ok(i < 1e4, 'it never strikes'); t.frames(1); }
  assert.ok(t.m.settled);
  assert.ok([...t.m.light.values()].every(l => l.p >= 1));
  assert.deepEqual(t.m.takeMoments().map(e => e.type).filter(k => k === 'struck'), ['struck']);
});

/* What the sounds follow (sounds.js). */
for (const still of [false, true]) test(`a tile joins the line as it lands, and the light's way to the core counts down to nothing (reduced motion: ${still})`, () => {
  const t = table(S.newRun(SEEDS[0]), still), turns = solution(t.s);
  for (const turn of turns.slice(0, -1)) t.act(turn);
  t.settle();
  const before = t.m.joined, landings = t.m.landings;
  t.m.takeFewest();
  t.act(turns.at(-1));
  assert.equal(t.s.mode, 'live');
  assert.ok(t.m.joined <= before, 'still in the air');
  assert.deepEqual([t.m.toCore, t.m.toLit(turns.at(-1).cell)], [null, null]);
  t.settle();
  assert.equal(t.m.landings, landings + 1);
  assert.equal(t.m.joined, t.s.live.length);
  assert.ok(t.m.takeFewest() < t.m.joined, 'it was seen in the air');
  for (let left = t.m.toCore; !t.m.arrived; left = t.m.toCore) { t.frames(1); assert.ok(t.m.toCore < left, `${t.m.toCore} after ${left}`); }
  assert.deepEqual([t.m.toCore, t.m.toLit(turns.at(-1).cell)], [0, 0]);
});

test('the light takes the tiles of a line one after another, and never one that is off it', () => {
  const t = table(S.newRun(SEEDS[0])), {path} = t.s.grid;
  for (const turn of solution(t.s)) t.act(turn);
  while (t.m.toCore === null) t.frames(1);
  const times = path.map(cell => t.m.toLit(cell));
  assert.ok(times.every((x, i) => !i || x >= times[i - 1]) && times.at(-1) <= t.m.toCore, String(times));
  assert.equal(t.m.toLit(t.s.grid.cells.findIndex((c, i) => !t.s.live.includes(i))), null);
});

test('frost is drawn as far as the rules have it, from the locked tile, and goes when it is shaken off', () => {
  for (const still of [false, true]) {
    const t = table(change(gridWith('frost'), c => { c.grid.cells.forEach(x => { x.black = false; x.m ||= 5; }); }), still);
    const grow = share => { for (let i = 0; !(t.s.frost && t.s.frost.ticks >= share * t.s.frost.of); i++) { assert.ok(i < 1e4, 'no frost'); t.act({type: 'tick'}); t.frames(1); } };
    grow(.5);
    const {cell, from, ticks, of} = t.s.frost, tile = t.m.tiles[cell];
    assert.deepEqual([tile.frost, tile.frostFrom], [ticks / of, from]);
    t.act({type: 'turn', cell});
    for (let i = 0; tile.frost; i++) { assert.ok(i < 1e4, 'it never goes'); t.frames(1); }
    grow(1 - 1 / of);
    const next = t.s.frost.cell;
    t.act({type: 'tick'}); t.frames(1);
    assert.equal(t.m.tiles[next].frost, 1);
  }
});
