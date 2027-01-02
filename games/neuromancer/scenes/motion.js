/* Icebreaker: everything that moves on the grid for looks only, the same for every theme (README 11.5): the tiles' turns, the couplings
   between them, the path of the light along the live line, and when each moment is seen. No Phaser and no page, so Node tests it.
   The rules turn a tile at once; the drawing owes it a lift, its quarter turns and a drop. Quick taps add to what is owed, and the
   tile stays up until it has paid them all. The glue (game.js) feeds it the simulation's events and the seconds that pass in play, so it
   stops on a pause, and asks it two things the drawing decides: whether the light has reached the core, or both (`arrived`), and whether black
   ICE's strike has been seen (`struckOut`). The sounds follow it too (`landings`, `stones`, `joined`, `takeFewest`, `toCore`, `toLit`). It never changes the simulation's state.
   With reduced motion (still) tiles, couplings and light are where they belong at once. */
import {DIRS, coreCells, isSet, laneOf, meets, passes, rotN, sidesFrom} from '../sim/grid.js';
import {LOOK} from '../tuning.js';
import {clamp, hash} from './kit.js';

/* Every tile is one of four pictures, turned: a straight (north and south), a bend (north and east), a T (north, east and south); or a
   crossing tile (X), which never turns. */
export const CANON = {I: 5, L: 3, T: 7, X: 15};
const kindOf = m => Object.keys(CANON).find(k => [0, 1, 2, 3].some(q => rotN(CANON[k], q) === m)) || null;
const BACK = {1: 4, 2: 8, 4: 1, 8: 2};   // a side, and the side of the next tile it meets
const LONG_AGO = -99;

/* turn: the theme's {up, turn, down}, the seconds to lift a tile, to turn it a quarter and to drop it. */
export function createMotion(turn, still) {
  let now = 0, moments = [], fewest = Infinity;
  const m = {
    /* tiles[cell]: kind (I, L, T, X, or null for black ICE); look (0..1, picks its picture); rot, quarter turns made; part, how far it is
       into the next one; lift, 0 at rest to 1 up; owed, turns still to make; busy, off its place; lit, how bright its own line makes it; lanes, of a
       crossing tile, the same for each of its lanes, [left to right, top to bottom], and null for other tiles;
       lockAt and brokeAt, when it was locked and freed; frost, how far frost has grown on it, 0 to 1, and frostFrom, the cell it comes from;
       refusedAt, when a tap or a hold on it was refused; out, the side a one-way tile lets the light out by, as its picture has it unturned, or
       0; against, where the light comes to a one-way tile from the wrong side: the cell it comes from (-1 the entry point), or null; shutter, how far a dark
       tile's is shut: 1 shut to 0 open, and 0 for other tiles; set, how far a brittle tile has turned to stone, 0 to 1. */
    tiles: [],
    /* links: every place where two parts can join: cells a and b (-1 the entry point, -2 the core), x and y in cells from the grid's
       corner, across (the line runs left to right), shut (0 open to 1 closed). */
    links: [],
    /* The light, one entry for each tile it runs through, the ones before first: {cell, m: the sides it joins there, from: the side it comes in by,
       parent: the key of the entry before, or -1, p: how far across the tile it has run}. The key is the cell, but for a crossing tile's lane
       from top to bottom (laneOf in sim/grid.js). */
    light: new Map(),
    cores: [],     // each core: {cell: the tile beside it, lit: how far it has lit up, 0..1}; a second one only on a grid with two
    stirred: 0,    // goes up whenever a part leaves or takes its place, so what rests is drawn again only then
    landings: 0,   // goes up whenever a tile comes to rest after its turns
    stones: 0,     // goes up whenever a brittle tile starts to turn to stone
    get now() { return now; },
    get settled() { return m.tiles.every(t => !t.busy && !t.owed); },
    get arrived() { return m.cores.every(c => c.lit >= 1); },
    get struckOut() { return struckAt > LONG_AGO && now - struckAt >= LOOK.strikeSeconds; },
    get sinceStart() { return now - startedAt; },
    get sinceCrack() { return now - crackedAt; },
    get sinceArmed() { return now - armedAt; },
    get sinceStrike() { return struckAt > LONG_AGO ? now - struckAt : null; },   // null until black ICE strikes
    pointing: cell => rotN(CANON[m.tiles[cell].kind], m.tiles[cell].rot),        // the sides the drawn tile opens to
    start, event, advance,
    /* How many tiles the live line joins by now, a crossing once for each lane, as in the grid's path: a tile in the air, and all that hangs on it, has not joined yet. */
    get joined() {
      const cut = new Set();
      for (const [key, o] of m.light) if (away(o.cell) || cut.has(o.parent)) cut.add(key);   // the cells before come first
      return m.light.size - cut.size;
    },
    /* The fewest it joined since the last call: with reduced motion a tile lands before anyone sees it in the air. */
    takeFewest() { const n = Math.min(fewest, m.joined); fewest = Infinity; return n; },
    /* On a finished line, the seconds until every core is lit; null while a tile on the way there is in the air. */
    get toCore() {
      const left = m.cores.map(c => [m.toLit(c.cell), (1 - c.lit) * LOOK.coreSeconds]);
      return left.some(([run]) => run === null) ? null : Math.max(...left.map(([run, glow]) => run + glow));
    },
    /* The seconds until the light has run across a tile; null while it, or a tile on the way there, is in the air or off the line. */
    toLit(cell) {
      let left = 0;
      for (let i = cell; i >= 0; i = m.light.get(i).parent) {
        if (!m.light.has(i) || away(m.light.get(i).cell)) return null;
        left += 1 - m.light.get(i).p;
      }
      return left / LOOK.lightSpeed;
    },
    /* The moments since the last call, for the sparks: {type: landed | joined | crept | broke | snapped | freed | cracked | struck, cell or link}. snapped: a
       brittle tile has one turn less. crept: frost has locked
       the tile, or falls off it. */
    takeMoments() { const out = moments; moments = []; return out; },
  };
  let startedAt = 0, crackedAt = LONG_AGO, armedAt = LONG_AGO, struckAt = LONG_AGO, doomed = false;

  /* A grid starts: every part at rest, as the state has it. */
  function start(s) {
    const {cells, n, r0, number} = s.grid;
    startedAt = now; crackedAt = armedAt = struckAt = LONG_AGO; doomed = false; moments = []; fewest = Infinity; m.cores = coreCells(s.grid).map(cell => ({cell, lit: 0}));
    m.tiles = cells.map((c, i) => {
      const kind = c.black ? null : kindOf(c.m);
      let rot = 0;
      if (kind) while (rotN(CANON[kind], rot) !== c.m) rot++;
      if (kind === 'I' && hash(i, number, 5) < .5) rot += 2;   // a straight looks the same to the rules either way up
      return {kind, look: hash(i, number, 6), rot, part: 0, lift: 0, owed: 0, busy: false, lit: 0, lockAt: LONG_AGO, brokeAt: LONG_AGO, frost: 0, frostFrom: -1, refusedAt: LONG_AGO, lanes: c.cross ? [0, 0] : null, out: c.out && rotN(c.out, 4 - rot % 4), against: null, shutter: +c.dark, set: +isSet(c)};
    });
    m.links = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const i = r * n + c;
      if (c < n - 1) m.links.push({a: i, b: i + 1, x: c + 1, y: r + .5, across: true});
      if (r < n - 1) m.links.push({a: i, b: i + n, x: c + .5, y: r + 1, across: false});
    }
    m.links.push({a: -1, b: r0 * n, x: 0, y: r0 + .5, across: true}, ...m.cores.map(({cell}) => ({a: cell, b: -2, x: n, y: Math.floor(cell / n) + .5, across: true})));
    for (const l of m.links) l.shut = joined(l, cells) ? 1 : 0;
    m.light.clear(); relight(s); m.stirred++;
  }

  function event(e, s) {
    const t = m.tiles[e.cell];
    if (e.type === 'gridStarted') start(s);
    else if (e.type === 'turned') { t.owed++; if (s.grid.cells[e.cell].left !== null) moments.push({type: 'snapped', cell: e.cell}); relight(s); fewest = Math.min(fewest, m.joined); }
    else if (e.type === 'refused') t.refusedAt = now;
    else if (e.type === 'frosting') t.frostFrom = e.from;
    else if (e.type === 'shaken') moments.push({type: 'crept', cell: e.cell});
    else if (e.type === 'crept') { t.lockAt = now; t.frost = 1; moments.push(e); }
    else if (e.type === 'broke') { t.brokeAt = now; t.frost = 0; moments.push(e); }
    else if (e.type === 'freed') moments.push(e);
    else if (e.type === 'armed') armedAt = now;
    else if (e.type === 'cracked') { crackedAt = now; moments.push(e); }
    else if (e.type === 'ended' && e.by === 'black') doomed = true;   // it strikes once the tiles have landed and the light has reached it
  }

  function advance(dt, s) {
    now += dt;
    m.tiles.forEach((t, i) => { if (t.owed || t.busy) turnTile(t, i, dt); });
    frostOver(s, dt);
    m.tiles.forEach((t, i) => { if (t.shutter && !s.grid.cells[i].dark) t.shutter = still ? 0 : Math.max(0, t.shutter - dt / LOOK.openSeconds); });
    m.tiles.forEach((t, i) => { const stone = isSet(s.grid.cells[i]) && !away(i), step = still ? 1 : dt / LOOK.setSeconds; if (stone && t.set === 0) m.stones++; t.set = clamp(t.set + (stone ? step : -step)); });
    for (const l of m.links) couple(l, s.grid.cells, dt);
    runLight(s, dt);
    // black ICE strikes once every tile has landed and the light has run up to it
    if (doomed && struckAt === LONG_AGO && m.settled && [...m.light.values()].every(o => o.p >= 1)) { struckAt = now; moments.push({type: 'struck'}); }
  }

  /* Frost grows with the rules' time, and goes quickly once it is shaken off. */
  function frostOver({frost, grid}, dt) {
    m.tiles.forEach((t, i) => {
      if (grid.cells[i].lock) t.frost = 1;
      else if (frost && frost.cell === i) t.frost = frost.ticks / frost.of;
      else if (t.frost) t.frost = still ? 0 : Math.max(0, t.frost - dt / LOOK.shakeSeconds);
    });
  }

  function turnTile(t, cell, dt) {
    if (still) { t.rot += t.owed; t.owed = 0; m.stirred++; m.landings++; return; }
    if (!t.busy) { t.busy = true; m.stirred++; }
    for (let left = dt; left > 1e-6 && t.busy;) {
      if (t.owed && t.lift < 1) { const u = Math.min(left, (1 - t.lift) * turn.up); t.lift = Math.min(1, t.lift + u / turn.up + 1e-6); left -= u; }
      else if (t.owed) {
        const u = Math.min(left, (1 - t.part) * turn.turn); t.part += u / turn.turn; left -= u;
        if (t.part > .9999) { t.part = 0; t.rot++; t.owed--; }
      } else {
        const u = Math.min(left, t.lift * turn.down); t.lift -= u / turn.down; left -= u;
        if (t.lift < 1e-4) { t.lift = 0; t.busy = false; m.stirred++; m.landings++; moments.push({type: 'landed', cell}); }
      }
    }
  }

  /* ---- couplings: shut where two resting tiles point at each other, and neither is dark, as they would give it away ---- */
  const away = cell => { const t = m.tiles[cell]; return !!t && (t.busy || t.owed > 0); };
  function joined({a, b, across}, cells) {
    const open = (i, bit) => i < 0 || !!(cells[i].m & bit) && !cells[i].dark;
    return !away(a) && !away(b) && open(a, across ? 2 : 4) && open(b, across ? 8 : 1);
  }
  function couple(l, cells, dt) {
    const on = joined(l, cells), was = l.shut;
    l.shut = still ? +on : clamp(l.shut + (on ? dt / LOOK.coupleSeconds : -dt / LOOK.uncoupleSeconds));
    if (l.shut === was) return;
    m.stirred++;
    if (l.shut === 1) moments.push({type: 'joined', link: l});
  }

  /* ---- the light: it runs from the entry point tile by tile ---- */
  function relight(s) {
    const {n, r0, cells} = s.grid, live = new Set(s.live), old = new Map(m.light), todo = [];
    m.light.clear();
    for (const t of m.tiles) t.against = null;
    const add = (i, from, parent) => {
      const key = laneOf(s.grid, i, from), sides = sidesFrom(cells[i], from), was = old.get(key), same = was && was.m === sides && was.from === from && !m.tiles[i].owed;
      if (m.light.has(key)) return;
      m.light.set(key, {cell: i, m: sides, from, parent, p: same ? was.p : 0, over: 0}); todo.push(key);
    };
    if (live.has(r0 * n)) add(r0 * n, 8, -1);
    else if (cells[r0 * n].out === 8) m.tiles[r0 * n].against = -1;
    while (todo.length) {
      const key = todo.shift(), {cell: i, m: sides} = m.light.get(key);
      for (const [bit, dr, dc] of DIRS) {
        const r = Math.floor(i / n) + dr, c = i % n + dc, j = r * n + c;
        if (r < 0 || r >= n || c < 0 || c >= n || !(sides & bit) || !meets(cells[i], bit, cells[j])) continue;
        if (passes(cells[i], bit, cells[j])) add(j, BACK[bit], key);
        else if (cells[j].out === BACK[bit] && !live.has(j)) m.tiles[j].against = i;
      }
    }
  }
  function runLight(s, dt) {
    for (const o of m.light.values()) {   // the cells before come first, and hand on what is left of this step
      const before = m.light.get(o.parent), cut = before && before.p < 1;
      o.over = 0;
      if (away(o.cell) || cut) { if (m.tiles[o.cell].owed || cut) o.p = 0; continue; }
      if (o.p >= 1) continue;
      const to = still ? 1 : o.p + (before && before.over > 0 ? before.over : dt * LOOK.lightSpeed);
      o.p = Math.min(1, to); o.over = Math.max(0, to - 1);
    }
    const {n, cells} = s.grid;
    const fade = (was, key) => { const o = m.light.get(key), p = o ? o.p : 0; return still || p > was ? p : Math.max(p, was - dt * LOOK.darkSpeed); };
    m.tiles.forEach((t, i) => {
      if (t.lanes) t.lanes = [fade(t.lanes[0], laneOf(s.grid, i, 8)), fade(t.lanes[1], laneOf(s.grid, i, 1))];
      t.lit = t.lanes ? Math.max(...t.lanes) : fade(t.lit, i);
    });
    for (const c of m.cores) {
      const o = m.light.get(c.cell), there = !!o && o.p >= 1 && !!(cells[c.cell].m & 2);
      c.lit = still ? +there : clamp(c.lit + (there ? dt / LOOK.coreSeconds : -dt * LOOK.darkSpeed));
    }
  }
  return m;
}
