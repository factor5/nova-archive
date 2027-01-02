/* Icebreaker: the rules (README sections 4 and 10). Plain JavaScript, no Phaser, page, clock, timer or unseeded randomness
   (repo check DI-19).

   newRun(seed, {difficulty, board}) -> state   a fresh run on grid 1 ('easy', 'normal' or 'hard'; anything else plays Normal), with the
                                            board's special rule, if it has one (SPECIALS); state is plain data (JSON round-trips it
                                            unchanged)
   step(state, action) -> {state, events}   never changes the state it is given; a disallowed action throws
   canDo(state, action) -> boolean          whether step would take the action
   tuningOf(state) -> rule numbers          the ones this run plays by, from its difficulty (tuning.js)

   Actions (README 10.4); a cell is an index into grid.cells, row by row:
     {type: 'tick'}            one fixed tick of TICK seconds
     {type: 'turn', cell}      in play, a tile that is neither locked, set, a crossing nor black ICE, while no tile is held.
                               Linked tiles turn together; while one of them is locked the turn is refused. A brittle tile
                               has grid.js's TURNS turns, then it is set
     {type: 'press', cell}     in play, a locked or set tile, while no tile is held: starts holding it; held long enough it spends an
                               icebreaker, or with none left tuning.breakerPrice seconds of the clock
     {type: 'release'}         while a tile is held: let go too early, which is refused
     {type: 'cancel'}          while a tile is held: let go without a refusal (slid off the tile, paused)
     {type: 'goOn'}            on the grid card, once it has shown for tuning.cardSkipAfter
   After the end (state.end) every action throws.

   Every timer in the state, and the time a crack adds, is a whole number of ticks (seconds(ticks) turns it into seconds); only a
   heartbeat counts in seconds. Events and state carry cells, keys and numbers, never words (README 10.2).

   Events:
     gridStarted {number}                   every grid but the first, which newRun starts with no event
     turned {cell}   wentLive               a tile turned, one event for each of a linked pair; the whole line joined the core, or both
     cracked {cores, added, gained, shard, news, line}   and the grid card shows: the time added, icebreakers gained, whether the line
                                            ran through a shard, the keys of what is new on the next grid, which flavour line (0 to
                                            LINES - 1)
     armed                                  black ICE is armed
     frosting {cell, from}                  frost starts to grow on a tile, from the locked one beside it
     shaken {cell}                          that frost is gone before it locked: its tile turned, or its source broke
     crept {cell}                           frost has locked its tile
     broke {cell, paid}                     a lock dissolved, paid for by one of PAYS
     set {cell}                             a brittle tile has used its last turn
     freed {cell, paid}                     a set tile turns again, paid for like a lock
     refused {cell}                         a hold let go too early, or with nothing left to pay with; or a linked tile tapped while
                                            the other is locked
     heartbeat {left}                       each second of the clock's last ones: the seconds left
     ended {by, cores}                      by one of ENDS */
import normal, {D} from './tuning.js';
import {stream} from './rng.js';
import {makeGrid, gridSeed, live, touches, solved, frostPick, turnsWith, turnCell, openedBy, isSet, needsHold, TURNS} from './grid.js';

export {normal as tuning};
const RULES = Object.fromEntries(Object.entries(D).map(([level, own]) => [level, {...normal, ...own}]));
export const tuningOf = s => RULES[s.difficulty];

const RATE = 60;                // ticks in a second
export const TICK = 1 / RATE;   // the simulation moves only in fixed ticks of this many seconds (README 10.3)
export const seconds = ticks => ticks / RATE;
export const ACTION_TYPES = ['tick', 'turn', 'press', 'release', 'cancel', 'goOn'];
export const EVENT_TYPES = ['gridStarted', 'turned', 'wentLive', 'cracked', 'armed', 'frosting', 'shaken', 'crept', 'broke', 'set', 'freed', 'refused', 'heartbeat', 'ended'];
export const MODES = ['play', 'live', 'card'];     // solving; the finished line shows; the grid card shows
export const NEWS = {lock: 'lockFrom', shard: 'shardFrom', black: 'blackFrom', frost: 'frostFrom'};   // what a grid card can name as new, and the rule number that says from which grid
export const SPECIALS = {foundry: 'linked', neon: 'oneWay', glass: 'dark', network: 'crossing', biomech: 'brittle', synapse: 'twoCores'};   // the boards with a special rule (README 12.9); a grid card names it as new too, from tuning.specialFrom on
export const PAYS = ['breaker', 'time'];           // what breaks a lock, or frees a set tile
export const ENDS = ['time', 'black'];             // out of time; burned by black ICE
export const LINES = 6;                            // grid card flavour lines; the card names one by index

const ticksFor = secs => Math.round(secs * RATE);

/* What grid number g of a run holds (README 4.3 and 4.5). */
function config(s, g) {
  const T = tuningOf(s);
  const more = (from, every, max) => g >= from ? Math.min(max, 1 + Math.floor((g - from) / every)) : 0;
  const n = g <= T.size4Until ? 4 : g <= T.size5Until ? 5 : 6;
  return {
    n, blocking: T.blocking[n],
    locked: more(T.lockFrom, T.lockEvery, T.lockMax),
    black: more(T.blackFrom, T.blackEvery, T.blackMax),
    frost: g >= T.frostFrom,
    shard: g >= T.shardFrom && (g - T.shardFrom) % T.shardEvery === 0,
    ...(s.special && g >= T.specialFrom ? {[s.special]: T[s.special][n]} : {}),   // how many of its special tiles: the option of makeGrid has the rule's name
    pathMax: T.pathMax,
  };
}

/* What would pay for breaking a lock, or freeing a set tile, now: one of PAYS, or null. The clock never pays with its last seconds. */
export const pays = s => s.breakers > 0 ? 'breaker' : s.clock > ticksFor(tuningOf(s).breakerPrice) ? 'time' : null;

/* How many tiles across grid number g of a run is, so the drawing can prepare the next one. */
export const sizeOf = (s, g) => config(s, g).n;

export function newRun(seed, {difficulty, board} = {}) {
  if (!Number.isInteger(seed)) throw new Error('newRun: seed must be an integer');
  if (!Object.hasOwn(RULES, difficulty)) difficulty = 'normal';
  const T = RULES[difficulty];
  const s = {
    difficulty,
    special: Object.hasOwn(SPECIALS, board) ? SPECIALS[board] : null,   // the board's special rule
    seed,                            // each grid has its own stream, made from this and its number (gridSeed)
    rng: seed >>> 0,                 // the run's stream: frost and the card lines share it
    tick: 0,
    mode: 'play', modeTicks: 0,      // modeTicks: how long this mode has lasted
    clock: ticksFor(T.clockStart),   // the poison: what is left
    lastBeat: null,                  // the second of the last heartbeat since the last crack, or null
    cores: 0,
    breakers: T.breakersStart,
    spare: 0,                        // time over the clock's limit, on its way to an icebreaker
    grid: null,                      // {number, n, r0, r1, r2, path, cells: [{m, sol, path, lock, black, shard, link, out, outSol, dark, cross, left}]} (grid.js); path holds a crossing twice
    live: [],                        // the cells of the live line
    arming: 0,                       // until black ICE is armed; 0 when it is, or when the grid has none
    thaw: 0,                         // until frost starts on its next tile, on a grid that has it
    frost: null,                     // the tile it grows on: {cell, from: the locked tile it comes from, ticks: for how long, of: how long it takes}
    held: null,                      // the tile being held: {cell, ticks}
    card: null,                      // the last grid card: {added, gained, shard, news, line, ticks, endedBy}; ticks: how long it stays;
                                     // endedBy: 'tap' or 'time', null while it shows
    end: null,                       // after the end: {by}
  };
  startGrid(s, 1);
  return s;
}

function why(s, a) {
  if (!a || typeof a !== 'object') return 'action';
  if (s.end) return 'ended';
  switch (a.type) {
    case 'tick': return null;
    case 'turn':
    case 'press': {
      if (s.mode !== 'play') return 'mode';
      if (s.held) return 'held';
      const c = Number.isInteger(a.cell) ? s.grid.cells[a.cell] : null;
      return !c || c.black || c.cross || needsHold(c) !== (a.type === 'press') ? 'cell' : null;
    }
    case 'release':
    case 'cancel': return s.held ? null : 'held';
    case 'goOn': return s.mode !== 'card' ? 'mode' : s.modeTicks < ticksFor(tuningOf(s).cardSkipAfter) ? 'early' : null;
    default: return 'type';
  }
}

export const canDo = (s, a) => !why(s, a);

export function step(state, action) {
  const reason = why(state, action);
  if (reason) throw new Error(`step: ${action && action.type} not allowed (${reason})`);
  const s = structuredClone(state), ev = [];
  switch (action.type) {
    case 'tick': tick(s, ev); break;
    case 'turn': turn(s, action.cell, ev); break;
    case 'press': s.held = {cell: action.cell, ticks: 0}; break;
    case 'release': ev.push({type: 'refused', cell: s.held.cell}); s.held = null; break;
    case 'cancel': s.held = null; break;
    case 'goOn': nextGrid(s, 'tap', ev); break;
  }
  return {state: s, events: ev};
}

/* ---- rules ---- */

function setMode(s, mode) { s.mode = mode; s.modeTicks = 0; }

function startGrid(s, number) {
  const T = tuningOf(s), conf = config(s, number);
  s.grid = {number, ...makeGrid(gridSeed(s.seed, number), conf)};
  s.live = [...live(s.grid)];
  s.arming = conf.black ? ticksFor(T.blackArm) : 0;
  s.thaw = ticksFor(T.frostRest); s.frost = null;
  setMode(s, 'play');
}

function nextGrid(s, endedBy, ev) {
  s.card.endedBy = endedBy;
  startGrid(s, s.grid.number + 1);
  ev.push({type: 'gridStarted', number: s.grid.number});
}

function end(s, by, ev) {
  s.end = {by}; s.held = null;
  ev.push({type: 'ended', by, cores: s.cores});
}

/* Armed black ICE that the live line touches ends the run. Returns whether it did. */
function burned(s, line, ev) {
  if (s.arming > 0 || !touches(s.grid, line)) return false;
  end(s, 'black', ev);
  return true;
}

function turn(s, cell, ev) {
  const {cells} = s.grid, turning = turnsWith(s.grid, cell);
  if (turning.some(i => cells[i].lock)) { ev.push({type: 'refused', cell}); return; }
  for (const i of turning) { turnCell(cells[i]); ev.push({type: 'turned', cell: i}); }
  for (const i of turning) if (cells[i].left && --cells[i].left === 0) ev.push({type: 'set', cell: i});
  if (s.frost && turning.includes(s.frost.cell)) shake(s, ev);
  const line = live(s.grid);
  s.live = [...line];
  for (const i of [...turning, ...openedBy(s.grid, line)]) cells[i].dark = false;
  if (burned(s, line, ev)) return;   // black ICE first, then a finished line
  if (solved(s.grid, line)) { s.frost = null; setMode(s, 'live'); ev.push({type: 'wentLive'}); }
}

function crack(s, ev) {
  const T = tuningOf(s), before = s.breakers, shard = s.live.some(i => s.grid.cells[i].shard);
  const time = ticksFor(T.timePer[s.grid.n]), added = Math.min(time, ticksFor(T.clockMax) - s.clock);
  s.cores++;
  s.clock += added; s.lastBeat = null;
  if (shard) s.breakers = Math.min(T.breakersMax, s.breakers + 1);
  s.spare += time - added;
  for (const price = ticksFor(T.breakerPrice); s.spare >= price && s.breakers < T.breakersMax; s.spare -= price) s.breakers++;
  if (s.breakers === T.breakersMax) s.spare = 0;   // there is no room to fill another
  const gained = s.breakers - before, next = s.grid.number + 1;
  const news = [...(s.special && T.specialFrom === next ? [s.special] : []), ...Object.keys(NEWS).filter(k => T[NEWS[k]] === next)];
  const line = Math.floor(stream(s)() * LINES);
  s.card = {added, gained, shard, news, line, ticks: ticksFor(T.cardSeconds + news.length * T.cardPerNews), endedBy: null};
  setMode(s, 'card');
  ev.push({type: 'cracked', cores: s.cores, added, gained, shard, news: [...news], line});
}

function tick(s, ev) {
  const T = tuningOf(s);
  s.tick++; s.modeTicks++;
  // the clock stops while the finished line and the grid card show
  if (s.mode === 'live') { if (s.modeTicks >= ticksFor(T.liveSeconds)) crack(s, ev); return; }
  if (s.mode === 'card') { if (s.modeTicks >= s.card.ticks) nextGrid(s, 'time', ev); return; }
  s.clock--;
  if (s.clock <= 0) { end(s, 'time', ev); return; }
  heartbeat(s, ev);
  if (s.arming > 0 && --s.arming === 0) {
    ev.push({type: 'armed'});
    if (burned(s, live(s.grid), ev)) return;
  }
  if (config(s, s.grid.number).frost) frost(s, ev);
  if (s.held) hold(s, ev);
}

function heartbeat(s, ev) {
  const left = Math.ceil(seconds(s.clock));
  if (s.clock > ticksFor(tuningOf(s).beatFrom) || (s.lastBeat !== null && left >= s.lastBeat)) return;
  s.lastBeat = left;
  ev.push({type: 'heartbeat', left});
}

/* How long frost takes to lock a tile on grid number g, in seconds: less and less deep in a run, down to a limit. */
function frostTime(T, g) {
  const faster = g > T.frostFasterAfter ? Math.ceil((g - T.frostFasterAfter) / T.frostFasterEvery) : 0;
  return Math.max(T.frostLeast, T.frostGrow - faster * T.frostFasterBy);
}
/* Frost grows on one tile at a time; then it rests. */
function frost(s, ev) {
  const T = tuningOf(s);
  if (!s.frost) {
    if (--s.thaw > 0) return;
    s.thaw = ticksFor(T.frostRest);
    const next = frostPick(s.grid, stream(s));
    if (!next) return;
    s.frost = {...next, ticks: 0, of: ticksFor(frostTime(T, s.grid.number))};
    ev.push({type: 'frosting', ...next});
  } else if (++s.frost.ticks >= s.frost.of) {
    const {cell} = s.frost;
    s.frost = null;
    s.grid.cells[cell].lock = true;
    ev.push({type: 'crept', cell});
  }
}
function shake(s, ev) { ev.push({type: 'shaken', cell: s.frost.cell}); s.frost = null; }

function hold(s, ev) {
  const {cell} = s.held;
  if (++s.held.ticks < ticksFor(tuningOf(s).holdBreak)) return;
  const paid = pays(s);
  s.held = null;
  if (!paid) { ev.push({type: 'refused', cell}); return; }
  if (paid === 'breaker') s.breakers--; else s.clock -= ticksFor(tuningOf(s).breakerPrice);
  const c = s.grid.cells[cell];
  if (isSet(c)) { c.left = TURNS; ev.push({type: 'freed', cell, paid}); return; }
  c.lock = false;
  ev.push({type: 'broke', cell, paid});
  if (s.frost && s.frost.from === cell) shake(s, ev);
}
