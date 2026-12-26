/* Spice Run: the rules (README sections 4 and 12). Plain JavaScript, no Phaser, page, clock, timer or unseeded randomness
   (repo check DI-19). A port of the KAPLAY game's rules onto fixed ticks; the rules are unchanged.

   newRun(seed, {w, h}, {difficulty, level, tuning}) -> state   a fresh run at the start of `level`; state is plain data
   step(state, action) -> {state, events}                        never changes the state it is given; a disallowed action throws
   canDo(state, action) -> boolean                               whether step would take the action

   Actions (README 12.4):
     {type: 'tick', move: {x, y, amount}}   one fixed tick of TICK seconds; move is the shaped input (input.js): a unit direction
                                            and the share of full speed, 0 to 1
     {type: 'pour'}                         pour the water you carry (not on rock)
     {type: 'plant'}                        plant the device you carry (not on rock)
     {type: 'mount'}                        climb onto the worm that rideable(state) names (level 10 on)
     {type: 'dismount'}                     get off the worm you ride
     {type: 'goOn'}                         go on from the vision card, once it has shown for cardSkipAfter
     {type: 'resize', w, h}                 the play area in world units (shorter side tuning.side), as the KAPLAY game: positions
                                            scale across and down separately; rock sizes are not scaled and nothing is placed again
   After death (state.end) every action throws.

   Modes (README 12.4): 'play', or 'card' between levels, where ticks only count the card's time; it ends by itself or on goOn.
   Visions (README 12.3) are a rule here: every tick is TICK of real time, the vision's own clock and the card's timer move a full
   tick, everything else moves TICK * timeScale(state).

   Two random streams: `rng` for the rules (where worms surface, rocks, spice, flask, device, patch) and `wrng`, the worms' own
   (where a roaming worm heads, how long it stays up or under, its laps round the device), so a copy of the worms follows the turns they really take.
   Events and state carry worm indexes and positions, never words or distances: the words are in scenes/text.js. */
import T, {D} from './tuning.js';
import {stream} from './rng.js';

export {T as tuning, D};

export const TICK = 1 / 60;   // the simulation moves only in fixed ticks of this many seconds (README 12.3)
export const ACTION_TYPES = ['tick', 'pour', 'plant', 'mount', 'dismount', 'goOn', 'resize'];
export const EVENT_TYPES = ['spicePicked', 'patchPicked', 'patchAppeared',
  'wormHunts', 'wormDived', 'wormRising', 'wormSurfaced', 'wormStuck', 'nearMiss',
  'flaskTaken', 'poured', 'deviceTaken', 'planted', 'deviceBeat', 'deviceSwallowed', 'deviceEnded',
  'stormGathers', 'stormSurges', 'visionStarted',
  'mounted', 'rideWarned', 'dismounted', 'levelCleared', 'levelStarted', 'died'];
export const DEATHS = ['worm', 'storm'];             // what `died` and `end` name in `by`
export const DEVICE_ENDS = ['swallowed', 'storm'];   // what `deviceEnded` names in `by`
export const RIDE_ENDS = ['button', 'time'];        // what `dismounted` names in `by`
export const CARD_ENDS = ['tap', 'time'];          // what `levelStarted` names in `by`: a goOn, or the card's time ran out
export const MODES = ['play', 'card'];

const WORM_SALT = 0x5bd1e995;   // the worms' stream starts from the seed with this mixed in, as in the KAPLAY game
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ang = a => Math.atan2(Math.sin(a), Math.cos(a));
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const area = (w, h) => isNum(w) && isNum(h) && w > 0 && h > 0;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* ---- what each level brings (levels-spec.md section 2); rocks lie on the sand in every level ---- */
export const night = s => s.level === 2 || s.level >= 4;
export const dives = s => s.level >= 3;          // the worm dives while it roams
export const divesHunting = s => s.level >= 4;   // ... and while it hunts
export const faster = s => s.level >= 5;         // the hunting worm is faster (wormFaster)
export const sharper = s => s.level >= 6;        // the worm hears you sooner (hearSharper)
export const hasWater = s => s.level >= 6;
export const hasTwo = s => s.level >= 7;
export const hasDevice = s => s.level >= 7;
export const hasWaves = s => s.level >= 8;
export const hasPatch = s => s.level >= 8;
export const hasVisions = s => s.level >= 9;
export const huntsLonger = s => s.level >= 9;
export const hasRide = s => s.level >= 10;
/* Whether level n brings something new, which the vision card before it names (levels-spec.md section 3): levels 2 to 10. */
export const bringsNews = n => n >= 2 && n <= 10;

/* ---- read-only queries (README 12.4): derived values, never stored in the state ---- */
/* Spice to collect in this level; the last target repeats. */
export const target = s => s.tuning.targets[Math.min(s.level, s.tuning.targets.length) - 1];
/* How much harder than level 1's start: a step per level, rising over the level's first minute, never above maxDiff. */
export const diff = s => Math.min(s.tuning.maxDiff,
  1 + s.tuning.levelStep * (s.level - 1) + s.tuning.levelRamp * Math.min(1, s.levelT / s.tuning.levelRampSeconds));
/* The noise above which a worm hears you. */
export const hearAt = s => s.tuning.hearAt * (sharper(s) ? s.tuning.hearSharper : 1);
/* The rock at (x, y), within pad of its edge, or undefined. */
export const rockAt = (s, x, y, pad = 0) => s.rocks.find(o => Math.hypot(x - o.x, y - o.y) < o.r + pad);
/* Whether you stand on rock, where no worm can come. */
export const onRock = s => !!rockAt(s, s.player.x, s.player.y);
/* How close a hunting worm's head must pass for a near miss. */
export const nearRange = s => (s.tuning.wormR + s.tuning.playerR) * s.tuning.nearMiss;
/* The storm's wave: 'steady' up to level 7; from level 8 'lull', 'warn' (the wind rises) and 'surge'. */
const lullLast = C => C.stormCycle - C.stormSurgeLast;
export const wavePhase = s => !hasWaves(s) ? 'steady'
  : s.wave < lullLast(s.tuning) - s.tuning.stormWarn ? 'lull' : s.wave < lullLast(s.tuning) ? 'warn' : 'surge';
/* Seconds to the next turn of the storm: to the surge in a lull or its warning, to the next lull in a surge; 0 when steady. */
export const waveLeft = s => { const p = wavePhase(s); return p === 'steady' ? 0 : p === 'surge' ? s.tuning.stormCycle - s.wave
  : lullLast(s.tuning) - s.wave; };
/* Visions (levels-spec.md 2.12): how far into the slow motion at t seconds of a vision, 0 to 1, eased in and back out. */
const depthAt = (C, t) => {
  const e = Math.min(1, t / C.visionEase, (C.visionLast - t) / C.visionEase);
  return e <= 0 ? 0 : e * e * (3 - 2 * e);
};
export const visionDepth = s => s.vision ? depthAt(s.tuning, s.vision.t) : 0;
/* The speed of time: 1, slowing to visionSlow at a vision's deepest. */
const scaleAt = (C, t) => 1 - (1 - C.visionSlow) * depthAt(C, t);
export const timeScale = s => s.vision ? scaleAt(s.tuning, s.vision.t) : 1;
/* Riding (levels-spec.md 2.13, level 10 on): the index of the worm you can climb onto now, or -1: one stuck at a puddle, or any
   surfaced worm while you are silent (your noise has died away to nothing), its head within mountRange of you. */
export const rideable = s => {
  if (!hasRide(s) || s.ride || s.mode !== 'play' || s.end) return -1;
  const silent = s.noise <= 0;
  return s.worms.findIndex(w => (w.stuck > 0 || silent) && w.dive === 'up' && dist(w, s.player) < s.tuning.mountRange);
};
export const canRide = s => rideable(s) >= 0;
/* How far outside a rock's edge a worm's head stays. */
export const keepOff = C => C.wormR * 0.7;
/* The highest a roaming worm heads for: a little below the storm's front. */
export const roamTop = s => Math.max(s.storm, 0) + 40;
const canUse = s => s.mode === 'play' && !s.end && !s.ride && !onRock(s);

/* ---- starting a run ---- */
export function newRun(seed, {w, h} = {}, {difficulty, level = 1, tuning = {}} = {}) {
  if (!Number.isInteger(seed)) throw new Error('newRun: seed must be an integer');
  if (!area(w, h)) throw new Error('newRun: w and h must be positive numbers');
  if (!Object.hasOwn(D, difficulty)) difficulty = 'normal';   // as the KAPLAY game: anything else plays Normal
  if (!Number.isInteger(level) || level < 1) throw new Error('newRun: level must be a whole number from 1');
  for (const k of Object.keys(tuning)) if (!Object.hasOwn(T, k)) throw new Error(`newRun: unknown tuning key ${k}`);
  const C = structuredClone({...T, ...D[difficulty], ...tuning});
  const s = {
    w, h, tuning: C, difficulty,
    rng: seed >>> 0, wrng: (seed ^ WORM_SALT) >>> 0,
    mode: 'play', end: null,         // after death: {by}
    card: null,                      // in 'card': {t: seconds it has shown, last: seconds it lasts}
    tick: 0,                         // ticks run
    t: 0, levelT: 0,                 // the run's time and the time in this level, in game seconds
    level, levelSpice: 0, score: 0,  // the score is the run's spice
    player: {x: w / 2, y: h * 0.62}, noise: 0,
    storm: C.stormStart, wave: 0,    // the storm's front (y, it comes in from the top); the time into its cycle (level 8 on)
    rocks: [],                       // {x, y, r}
    spice: [], respawn: [],          // spice {x, y}; seconds until each taken spice comes back
    worms: [],                       // worms[0] from the start of every level, worms[1] from worm2At in level 7 on
    flask: null, carried: false, puddle: null,           // flask {x, y}; puddle {x, y, t: seconds before it dries up}
    device: null, carriedDevice: false, beacon: null,    // device {x, y}; beacon, the planted device
                                     // {x, y, beat: seconds to its next thump, thumps: so far, circle: the way the worms go round it, {x, y, r}, eater: the worm that has done its laps, or null}
    patchT: null, patch: null,       // when this level's patch is due (level time); patch {pieces: [{x, y}], t: seconds before untaken pieces go}
    nearMisses: 0,
    vision: null,                    // {t: seconds it has shown, paths: per worm its route, [{x, y, under}] a tick apart, null for the ridden worm}
    ride: null,                      // {worm: index, t: seconds left, warned: whether rideWarned has come}
  };
  startLevel(s);
  return s;
}

/* A level starts: the storm at its start, a silent player where they stand, the worm at an edge away from you, rocks, spice,
   and the level's flask, device and patch. */
function startLevel(s) {
  const C = s.tuning, r = stream(s, 'rng');
  s.levelSpice = 0; s.levelT = 0;
  s.storm = C.stormStart; s.wave = 0; s.noise = 0;
  s.worms = [wormStart(s, r)];
  placeRocks(s, r);
  s.spice = []; s.respawn = [];
  for (let i = 0; i < C.spiceCount; i++) placeSpice(s, r);
  s.carried = false; s.puddle = null; placeFlask(s, r);
  s.carriedDevice = false; s.beacon = null; placeDevice(s, r);
  s.patch = null; s.patchT = hasPatch(s) ? r.range(C.patchAt[0], C.patchAt[1]) : null;
}

/* A worm surfaces at a random point on the left, right or bottom edge (the storm holds the top), well away from you and, for the
   second worm, from the first: it tries for that much room, else takes the point with the most. The second worm (levels-spec.md
   2.10) is a little slower (worm2Slow). */
function wormStart(s, r, second = false) {
  const C = s.tuning, P = s.player, W = s.w, H = s.h;
  const far = second ? Math.max(C.wormStartAway, Math.min(W, H) * 0.6) : C.wormStartAway;
  let best = null;
  for (let i = 0; i < (second ? 24 : 12); i++) {
    const side = Math.floor(r.float() * 3);
    const p = side === 0 ? {x: 0, y: r.range(H * 0.35, H)} : side === 1 ? {x: W, y: r.range(H * 0.35, H)} : {x: r.range(0, W), y: H};
    p.d = dist(p, P);
    if (second) for (const o of s.worms) p.d = Math.min(p.d, dist(p, o));
    if (!best || p.d > best.d) best = p;
    if (p.d >= far) break;
  }
  const tx = r.range(W * 0.2, W * 0.8), ty = r.range(H * 0.45, H * 0.85);
  return {
    x: best.x, y: best.y, sx: best.x, sy: best.y,   // where it is, and where it surfaced
    dir: Math.atan2(ty - best.y, tx - best.x), speed: C.wormRoam,
    state: 'roam', tx, ty,           // 'roam' or 'hunt', and where it heads (while hunting: where it last heard you)
    orbit: 0,                        // circling a rock: the way round (1 or -1), 0 when not
    dive: 'up', diveT: r.range(C.diveEvery[0], C.diveEvery[1]),   // 'up', 'sink', 'under' or 'rise', and the time left in it
    rx: 0, ry: 0, underAt: 0,        // where it rises (the warning ring), and the run time it last went under
    stuck: 0,                        // seconds still stuck at a puddle
    laps: null,                      // at the beating device: {turn: the way round (1 or -1), left: radians still to go before it eats it}
    search: 0,                       // seconds it still searches where it heard you (level 9 on)
    nearArmed: true, nearBest: null, // near misses: whether this pass can count one, and its closest distance so far
    second, slow: second ? C.worm2Slow : 1,
  };
}

/* Somewhere new for a roaming worm to head for, off the rocks, drawn from r (the worms' stream). */
function roamTo(s, w, r) {
  const C = s.tuning;
  for (let i = 0; i < 20; i++) {
    w.tx = r.range(20, s.w - 20); w.ty = r.range(roamTop(s), s.h - 20);
    if (!rockAt(s, w.tx, w.ty, keepOff(C) + 16)) return;
  }
}

/* Rocks (levels-spec.md 2.5): one to three, never in the storm, never where the worm surfaces, never under the player, with room for
   the worm to pass between them and the edges. Placed before the spice, which avoids them. Their outlines are the scenes'. */
function placeRocks(s, r) {
  const C = s.tuning, P = s.player, worm = s.worms[0];
  s.rocks = [];
  const n = 1 + Math.floor(r.float() * 3);
  for (let tries = 0; s.rocks.length < n && tries < 80; tries++) {
    const rr = r.range(C.rockMin, C.rockMax), x = r.range(rr + 30, s.w - rr - 30), y = r.range(Math.max(s.h * 0.3, rr + 60), s.h - rr - 30);
    if (Math.hypot(x - P.x, y - P.y) < rr + C.playerR + 30 || Math.hypot(x - worm.x, y - worm.y) < rr + C.wormR + 50) continue;
    if (s.rocks.some(o => Math.hypot(x - o.x, y - o.y) < rr + o.r + 2 * C.wormR + 20)) continue;
    s.rocks.push({x, y, r: rr});
  }
  if (rockAt(s, worm.tx, worm.ty, keepOff(C) + 16)) roamTo(s, worm, stream(s, 'wrng'));
}

function placeSpice(s, r) {
  const C = s.tuning, P = s.player, top = Math.max(s.storm, 0) + 50;
  for (let i = 0; i < 40; i++) {
    const p = {x: r.range(20, s.w - 20), y: r.range(top, s.h - 20)};
    if (rockAt(s, p.x, p.y, C.spiceR + 4)) continue;   // no spice on rock
    if (i >= 20 || dist(p, P) > 60) { s.spice.push(p); return; }
  }
  s.spice.push({x: r.range(20, s.w - 20), y: r.range(top, s.h - 20)});
}

/* The flask (levels-spec.md 2.9): one per level from level 6, on sand, away from you, the storm and where the worm surfaced. */
function placeFlask(s, r) {
  const C = s.tuning, worm = s.worms[0];
  s.flask = null;
  if (!hasWater(s)) return;
  for (let i = 0; i < 40; i++) {
    const f = {x: r.range(30, s.w - 30), y: r.range(Math.max(s.storm, 0) + 70, s.h - 30)};
    // far enough from rock that picking it up never leaves you on rock, where you cannot pour it
    if (rockAt(s, f.x, f.y, C.pickup + C.playerR + 6) || dist(f, worm) < 60) continue;
    if (i >= 30 || dist(f, s.player) > 90) { s.flask = f; return; }
  }
}

/* The device (levels-spec.md 2.9): one per level from level 7, lying on a rock (on sand if the level has no rock). */
function placeDevice(s, r) {
  s.device = null;
  if (!hasDevice(s)) return;
  if (s.rocks.length) {
    const o = s.rocks[Math.floor(r.float() * s.rocks.length)], a = r.float() * 6.28;
    s.device = {x: o.x + Math.cos(a) * o.r * 0.35, y: o.y + Math.sin(a) * o.r * 0.35};
    return;
  }
  s.device = {x: r.range(30, s.w - 30), y: r.range(Math.max(s.storm, 0) + 70, s.h - 30)};
}

/* The rich patch (levels-spec.md 2.10): patchMin to patchMax pieces close together, at least half the shorter side from you, never in
   or near the storm, on rock or near a worm's head; among the places that fit, the one nearest where the first worm is heading, so
   taking it is a risk. False if no place fits right now (it is tried again a second later). */
function placePatch(s, r, ev) {
  const C = s.tuning, P = s.player;
  const n = C.patchMin + Math.floor(r.float() * (C.patchMax - C.patchMin + 1)), sp = C.patchSpread, m = sp + C.richR + 6;
  const top = Math.max(s.storm, 0) + C.patchFront + sp;
  if (top > s.h - m) return false;
  const w = s.worms[0], far = Math.hypot(w.tx - w.x, w.ty - w.y) > 40;
  const aim = far ? {x: w.tx, y: w.ty} : {x: w.x + Math.cos(w.dir) * 120, y: w.y + Math.sin(w.dir) * 120};
  let best = null;
  for (let i = 0; i < 40; i++) {
    const c = {x: r.range(m, s.w - m), y: r.range(top, s.h - m)};
    if (dist(c, P) < Math.min(s.w, s.h) / 2) continue;
    if (s.worms.some(o => dist(c, o) < C.patchWorm + sp)) continue;
    const pieces = [];
    for (let j = 0; j < 60 && pieces.length < n; j++) {
      const a = r.float() * 6.28, d = sp * Math.sqrt(r.float()), q = {x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d};
      if (rockAt(s, q.x, q.y, C.richR + 4) || pieces.some(o => dist(q, o) < C.richR * 2.4)) continue;
      pieces.push(q);
    }
    if (pieces.length < n) continue;
    const d = dist(c, aim);
    if (!best || d < best.d) best = {d, c, pieces};
  }
  if (!best) return false;
  s.patch = {pieces: best.pieces, t: C.patchLast};
  ev.push({type: 'patchAppeared', x: best.c.x, y: best.c.y});
  return true;
}

/* ---- actions ---- */
function why(s, a) {
  if (!a || typeof a !== 'object') return 'action';
  if (s.end) return 'ended';
  if (a.type === 'tick') {
    const m = a.move;
    return m && isNum(m.x) && isNum(m.y) && isNum(m.amount) ? null : 'move';
  }
  if (a.type === 'pour') return !s.carried ? 'nothing to pour' : canUse(s) ? null : 'not now';
  if (a.type === 'plant') return !s.carriedDevice ? 'nothing to plant' : canUse(s) ? null : 'not now';
  if (a.type === 'mount') return canRide(s) ? null : 'no worm to ride';
  if (a.type === 'dismount') return s.ride ? null : 'not riding';
  if (a.type === 'goOn') return s.mode === 'card' && s.card.t >= s.tuning.cardSkipAfter ? null : 'no card to leave';
  if (a.type === 'resize') return area(a.w, a.h) ? null : 'area';
  return 'type';
}

export const canDo = (s, a) => !why(s, a);

export function step(state, action) {
  const reason = why(state, action);
  if (reason) throw new Error(`step: ${action && action.type} not allowed (${reason})`);
  const s = structuredClone(state), ev = [];
  if (action.type === 'tick') tick(s, action.move, ev);
  else if (action.type === 'pour') pour(s, ev);
  else if (action.type === 'plant') plant(s, ev);
  else if (action.type === 'mount') mount(s, ev);
  else if (action.type === 'dismount') dismount(s, 'button', ev);
  else if (action.type === 'goOn') nextLevel(s, 'tap', ev);
  else resize(s, action.w, action.h);
  return {state: s, events: ev};
}

function pour(s, ev) {
  const P = s.player;
  s.carried = false; s.puddle = {x: P.x, y: P.y, t: s.tuning.puddleLast};
  ev.push({type: 'poured', x: P.x, y: P.y});
}

/* Planting the device: both worms go for it and ignore your noise until one has eaten it. */
function plant(s, ev) {
  const P = s.player;
  s.carriedDevice = false; s.beacon = {x: P.x, y: P.y, beat: 0, thumps: 0, circle: circleRound(s, P), eater: null};
  ev.push({type: 'planted', x: P.x, y: P.y});
}

/* The circle the worms take round the device at p: about deviceCircle in radius and round p, moved and resized where an edge or a rock is
   in the way, so a whole lap always has room: every rock is either outside it or, planted right beside one, inside it with the device.
   Of the circles near p, the one that costs least: far worse if it does not fit, then if it runs over the device, then by how far it
   is from the circle wanted. */
function circleRound(s, p) {
  const C = s.tuning, k = keepOff(C) + 1, want = C.deviceCircle, clear = C.wormR + C.deviceR;
  let best = null;
  const weigh = (x, y, r) => {
    const off = Math.hypot(x - p.x, y - p.y);
    let over = Math.max(0, r - x, r - y, x + r - s.w, y + r - s.h);
    for (const o of s.rocks) {
      const d = Math.hypot(x - o.x, y - o.y), z = o.r + k;
      over += Math.max(0, Math.min(r + z - d, d + z - r));   // how far it is from passing outside the rock, or round it
    }
    const cost = over * 100 + Math.max(0, clear - (r - off)) * 3 + Math.abs(r - want) + off / 2;
    if (!best || cost < best.cost) best = {cost, x, y, r};
  };
  for (let dx = -64; dx <= 64; dx += 8) for (let dy = -64; dy <= 64; dy += 8) for (let r = C.deviceCircleMin; r <= Math.max(72, want); r += 4) weigh(p.x + dx, p.y + dy, r);
  weigh(p.x, p.y, want);
  return {x: best.x, y: best.y, r: best.r};
}

/* Rocks keep their size when the phone turns, so one can come to lie over the device, where no worm could eat it: it moves to the rock's
   edge, on the side toward the middle of the field if there is no room where it is. */
function offRocks(s, p) {
  const m = s.tuning.playerR;
  for (let i = 0; i < 4; i++) {
    const o = rockAt(s, p.x, p.y);
    if (!o) return;
    const a = i ? Math.atan2(s.h / 2 - o.y, s.w / 2 - o.x) : Math.atan2(p.y - o.y, p.x - o.x);
    p.x = clamp(o.x + Math.cos(a) * (o.r + 1), m, s.w - m); p.y = clamp(o.y + Math.sin(a) * (o.r + 1), m, s.h - m);
  }
}

/* On a resize (turning the phone) everything keeps its place relative to the screen, so the storm cannot jump onto you. */
function resize(s, w, h) {
  const C = s.tuning, sx = w / s.w, sy = h / s.h;
  s.w = w; s.h = h;
  const fit = (o, r) => { o.x = clamp(o.x * sx, r, w - r); o.y = clamp(o.y * sy, r, h - r); };
  fit(s.player, C.playerR);
  for (const p of s.spice) fit(p, 20);
  if (s.flask) fit(s.flask, 20);
  if (s.puddle) fit(s.puddle, 0);
  if (s.beacon) fit(s.beacon, 0);
  if (s.device) { s.device.x *= sx; s.device.y *= sy; }
  if (s.patch) for (const q of s.patch.pieces) fit(q, 10);
  for (const o of s.rocks) { o.x *= sx; o.y *= sy; }
  if (s.beacon) { offRocks(s, s.beacon); s.beacon.circle = circleRound(s, s.beacon); }
  for (const wm of s.worms) { fit(wm, 0); wm.tx *= sx; wm.ty *= sy; wm.rx *= sx; wm.ry *= sy; }
  if (s.vision) for (const path of s.vision.paths) if (path) for (const q of path) { q.x *= sx; q.y *= sy; }
  if (s.storm > 0) s.storm *= sy;
}

/* The device is swallowed or lost to the storm: the worms lose its beat, even in the middle of a lap, and roam until they hear you again. */
function deviceGone(s, by, ev) {
  const b = s.beacon;
  s.beacon = null;
  loseBeat(s, s.worms, stream(s, 'wrng'));
  ev.push({type: 'deviceEnded', by, x: b.x, y: b.y});
}

function loseBeat(s, worms, r) {
  for (const w of worms) { w.laps = null; if (!w.stuck) { w.state = 'roam'; w.search = 0; roamTo(s, w, r); } }
}

/* Worm i is held up at the device (caught by the puddle, or ridden): its laps start afresh, and another may eat it first. */
function leaveCircle(w, i, beacon) {
  w.laps = null;
  if (beacon && beacon.eater === i) beacon.eater = null;
}

function die(s, by, ev) {
  s.end = {by}; s.vision = null; s.ride = null;
  ev.push({type: 'died', by});
}

/* ---- riding the worm (levels-spec.md 2.13, level 10 on) ---- */

/* You ride on its head: it stops being stuck, roams, and the other worm loses you (unless the device draws it). */
function mount(s, ev) {
  const C = s.tuning, P = s.player, i = rideable(s), w = s.worms[i];
  s.ride = {worm: i, t: C.rideLast, warned: false};
  w.stuck = 0; w.state = 'roam'; w.search = 0; w.speed = C.rideSpeed * C.rideIdle; w.orbit = 0;
  leaveCircle(w, i, s.beacon);
  P.x = clamp(w.x, C.playerR, s.w - C.playerR); P.y = clamp(w.y, C.playerR, s.h - C.playerR); s.noise = 0;
  const wr = stream(s, 'wrng');
  s.worms.forEach((o, j) => {
    if (j !== i && !o.stuck && !s.beacon && o.state === 'hunt') { o.state = 'roam'; o.search = 0; roamTo(s, o, wr); }
  });
  ev.push({type: 'mounted', worm: i, x: w.x, y: w.y});
}

/* By the button or when the ride's time is up: it dives and drops you where you are, in silence, and heads for the place, of a few,
   furthest from you, roaming, having lost you. */
function dismount(s, by, ev) {
  const C = s.tuning, P = s.player, i = s.ride.worm, w = s.worms[i], wr = stream(s, 'wrng');
  s.ride = null; s.noise = 0;
  w.dive = 'sink'; w.diveT = C.diveSink; w.state = 'roam'; w.search = 0;
  let best = null;
  for (let k = 0; k < 8; k++) { roamTo(s, w, wr); const d = Math.hypot(w.tx - P.x, w.ty - P.y); if (!best || d > best.d) best = {d, x: w.tx, y: w.ty}; }
  w.tx = best.x; w.ty = best.y;
  ev.push({type: 'dismounted', worm: i, by, x: P.x, y: P.y});
}

/* The joystick steers the ridden worm: it never stops (rideIdle with the joystick let go), cannot go onto rock, and carries you. */
function rideStep(s, move, dt, ev) {
  const C = s.tuning, P = s.player, w = s.worms[s.ride.worm], amount = clamp(move.amount, 0, 1);
  if (amount > 0) { const turn = C.rideTurn * dt; w.dir += clamp(ang(Math.atan2(move.y, move.x) - w.dir), -turn, turn); }
  const want = C.rideSpeed * (C.rideIdle + (1 - C.rideIdle) * amount);
  w.speed = want > w.speed ? Math.min(want, w.speed + C.rideAccel * dt) : Math.max(want, w.speed - C.rideAccel * dt);
  w.x = clamp(w.x + Math.cos(w.dir) * w.speed * dt, C.playerR, s.w - C.playerR);
  w.y = clamp(w.y + Math.sin(w.dir) * w.speed * dt, C.playerR, s.h - C.playerR);
  offRock(s, w);
  P.x = clamp(w.x, C.playerR, s.w - C.playerR); P.y = clamp(w.y, C.playerR, s.h - C.playerR);
  s.noise = 0;
  s.ride.t -= dt;
  if (!s.ride.warned && s.ride.t <= C.rideWarn) { s.ride.warned = true; ev.push({type: 'rideWarned', worm: s.ride.worm}); }
}

/* ---- levels and the vision card (levels-spec.md 2.1 to 2.3) ---- */

/* The level's target is reached: the card shows (longer if the next level brings something new); it ends a ride and a vision. */
function clearLevel(s, ev) {
  const C = s.tuning;
  s.vision = null; s.ride = null;
  s.mode = 'card'; s.card = {t: 0, last: C.cardSeconds + (bringsNews(s.level + 1) ? C.cardPerNews : 0)};
  ev.push({type: 'levelCleared', level: s.level});
}

/* The next level: the storm back at its start, the worm resurfaces at an edge away from you, new rocks and spice; you stay where
   you are, in silence. Nothing unused carries over. */
function nextLevel(s, by, ev) {
  s.mode = 'play'; s.card = null; s.level++;
  startLevel(s);
  ev.push({type: 'levelStarted', level: s.level, by});
}

/* ---- visions (levels-spec.md 2.12, level 9 on) ---- */

/* The worms' routes over the next visionAhead seconds of game time, as if they heard nothing new: copies of the worms and of the
   worms' stream go through the worms' own step, with the device and the puddle as they are, and no player, storm or spice. Each
   predicted tick takes the step the real tick will take (the slow motion's curve and the level's rising difficulty are known), so
   with nothing new happening a route is exactly where the worms go. The ridden worm goes where you steer it: no route. */
function predict(s) {
  const C = s.tuning, r = stream({wrng: s.wrng}, 'wrng'), worms = structuredClone(s.worms), riding = s.ride ? s.ride.worm : -1;
  const env = {
    noise: 0, beacon: structuredClone(s.beacon), puddle: s.puddle && {x: s.puddle.x, y: s.puddle.y}, r, emit() {},
    trap() { env.puddle = null; },
    swallow() { env.beacon = null; loseBeat(s, worms, r); },
  };
  const at = w => ({x: w.x, y: w.y, under: w.dive !== 'up'});
  const paths = worms.map((w, i) => i === riding ? null : [at(w)]);
  let vt = 0, ahead = 0, levelT = s.levelT;
  while (ahead < C.visionAhead - 1e-9) {
    vt += TICK;
    const dt = TICK * (vt < C.visionLast ? scaleAt(C, vt) : 1);
    ahead += dt; levelT += dt;
    const d = diff({level: s.level, levelT, tuning: C});
    worms.forEach((w, i) => { if (i !== riding) { wormStep(s, i, w, dt, d, env); paths[i].push(at(w)); } });
  }
  return paths;
}

function startVision(s, ev) {
  s.vision = {t: 0, paths: predict(s)};
  ev.push({type: 'visionStarted'});
}

/* ---- the worms ---- */

/* Going round something: how far from straight out a worm heads, one way round (1 or -1), leaning in when too far out and out when too
   close (out: how much too far). */
const goRound = (way, out) => way * (Math.PI / 2 + clamp(out / 12, -0.6, 0.6));

/* Rocks in the worm's way (levels-spec.md 2.5). head: the way to where it is going, toT: how far that is, onT: the rock that place is
   on, if any. Near that rock it circles it (one way round, the shorter way first) until it hears you elsewhere or gives up;
   otherwise it heads past the edge of the nearest rock in its way. */
function steer(s, w, head, toT, onT) {
  const C = s.tuning, k = keepOff(C);
  if (onT) {
    const d = Math.hypot(w.x - onT.x, w.y - onT.y), ring = onT.r + k + 6;
    if (d < ring + C.rockLook * 0.5) {
      const a = Math.atan2(w.y - onT.y, w.x - onT.x);
      if (!w.orbit) w.orbit = ang(Math.atan2(w.ty - onT.y, w.tx - onT.x) - a) >= 0 ? 1 : -1;
      return a + goRound(w.orbit, d - ring);
    }
  }
  w.orbit = 0;
  let best = null;
  for (const o of s.rocks) {
    if (o === onT) continue;
    const dx = o.x - w.x, dy = o.y - w.y, d = Math.hypot(dx, dy), z = o.r + k + 10;
    if (d > z + C.rockLook || d - z > toT) continue;
    const toR = Math.atan2(dy, dx), off = ang(head - toR), half = Math.asin(Math.min(1, z / d));
    if (Math.abs(off) > Math.PI / 2 || Math.abs(off) >= half) continue;   // behind it, or the way past is clear
    if (!best || d < best.d) best = {d, toR, off, half};
  }
  return best ? best.toR + (best.off >= 0 ? 1 : -1) * best.half : head;
}

/* Diving (levels-spec.md 2.7). Under the sand it moves, hears and steers round rocks, but cannot take you. It comes up when its time
   is over (in level 3, if it heard you while under, once it is near where it heard you), never close to you: first a ring on the sand
   marks the place for surfaceWarn while it holds still, and if you step into the ring it stays under. At the beating device (laps) it
   comes up as soon as you are far enough off, and does not dive again until the device is gone. */
function diveStep(s, i, w, dt, env) {
  const C = s.tuning;
  if (!dives(s) || w.stuck > 0) return;
  if (w.dive === 'up' && w.laps) return;
  w.diveT -= dt;
  const away = dist(w, s.player);
  if (w.dive === 'up') {
    if (w.diveT > 0) return;
    // in level 3 it does not dive while it hunts: it waits, and dives a little after it gives up
    if (w.state === 'hunt' && !divesHunting(s)) { w.diveT = 2; return; }
    w.dive = 'sink'; w.diveT = C.diveSink;
    env.emit({type: 'wormDived', worm: i, x: w.x, y: w.y});
    if (w.state === 'roam') roamTo(s, w, env.r);   // hidden, it may change direction
  } else if (w.dive === 'sink') {
    if (w.diveT <= 0) { w.dive = 'under'; w.diveT = env.r.range(C.diveFor[0], C.diveFor[1]); w.underAt = s.t; }
  } else if (w.dive === 'under') {
    const near = !divesHunting(s) && w.state === 'hunt' && Math.hypot(w.tx - w.x, w.ty - w.y) < C.surfaceNear;
    if ((w.diveT <= 0 || near || w.laps) && away >= C.surfaceAway) {
      w.dive = 'rise'; w.diveT = C.surfaceWarn; w.rx = w.x; w.ry = w.y;
      env.emit({type: 'wormRising', worm: i, x: w.x, y: w.y});
    }
  } else if (w.dive === 'rise' && w.diveT <= 0) {
    if (away < C.wormR + C.playerR + 12) { w.dive = 'under'; w.diveT = 0.8; w.underAt = s.t; }   // you stepped into the ring: it stays under a moment longer
    else { w.dive = 'up'; w.diveT = env.r.range(C.diveEvery[0], C.diveEvery[1]); env.emit({type: 'wormSurfaced', worm: i, x: w.x, y: w.y}); }
  }
}

/* A worm at the beating device (levels-spec.md 2.9): near its circle it starts to circle, the way it is already heading, for a number of
   laps of its own. The first to have done its laps is the one that eats it; another goes on circling until the device is gone. */
function circleStep(s, i, w, env) {
  const C = s.tuning, b = env.beacon, g = b.circle;
  if (!w.laps) {
    if (dist(w, g) > g.r * C.circleFrom) return;
    const [few, many] = C.deviceLaps, n = few + Math.floor(env.r.float() * (many - few + 1));
    w.laps = {turn: Math.sin(w.dir - Math.atan2(w.y - g.y, w.x - g.x)) >= 0 ? 1 : -1, left: n * 2 * Math.PI};
  }
  if (w.laps.left <= 0 && b.eater === null) b.eater = i;
}

/* One worm's step: it hears noise, hunts the last place it heard you, roams when it loses you, dives, steers round rocks, and can be
   caught by the puddle. True if it takes you. env: what it hears and meets this tick ({noise, beacon, puddle, r: the worms' stream,
   emit(event), trap(i), swallow(i)}), so the same step can later play copies of the worms forward for a vision. */
function wormStep(s, i, w, dt, d, env) {
  const C = s.tuning, P = s.player, {noise, beacon} = env, heardAt = hearAt(s);
  // stuck at a puddle (levels-spec.md 2.9) it neither hears nor moves; then it roams on, having lost you
  if (w.stuck > 0) { w.stuck -= dt; w.search = 0; if (w.stuck <= 0) { w.stuck = 0; w.state = 'roam'; roamTo(s, w, env.r); } }
  // while the device beats (levels-spec.md 2.9) it goes for the device and does not hear you
  else if (beacon) { w.state = 'hunt'; w.search = 0; w.tx = beacon.x; w.ty = beacon.y; circleStep(s, i, w, env); }
  else if (!s.ride && noise > heardAt) {
    if (w.state !== 'hunt') env.emit({type: 'wormHunts', worm: i, x: P.x, y: P.y});
    w.state = 'hunt'; w.search = 0; w.tx = P.x; w.ty = P.y;
  }
  const toT = Math.hypot(w.tx - w.x, w.ty - w.y);
  // where it heard you may be on rock: then it counts as there once it is as close as the rock lets it get
  const onT = rockAt(s, w.tx, w.ty, keepOff(C));
  const reach = onT ? onT.r + keepOff(C) - Math.hypot(w.tx - onT.x, w.ty - onT.y) + 16 : 12;
  // longer hunts (levels-spec.md 2.6, level 9 on): having reached where it heard you, it keeps searching there for searchLonger,
  // still hunting (hearing you again sets search back to 0 above), then roams
  if (w.search > 0) {
    w.search -= dt;
    if (w.search <= 0) { w.search = 0; w.state = 'roam'; roamTo(s, w, env.r); }
  } else if (toT < reach && !beacon && (w.state === 'roam' || noise <= heardAt)) {
    if (w.state === 'hunt' && huntsLonger(s)) w.search = C.searchLonger;
    else { w.state = 'roam'; roamTo(s, w, env.r); }
  }
  diveStep(s, i, w, dt, env);
  // searching on the sand it circles close round the place, as round a small rock of radius searchR; on rock, round the rock
  const round = w.search > 0 && !onT ? {x: w.tx, y: w.ty, r: Math.max(1, C.searchR - keepOff(C) - 6)} : onT;
  // at the device it goes round the circle, leaning in when too far out and out when too close, then in to eat it; it turns as tightly
  // as that takes, however fast it is
  const g = w.laps && beacon.circle, eats = !!g && beacon.eater === i, a0 = g ? Math.atan2(w.y - g.y, w.x - g.x) : 0;
  let head;
  if (g && !eats) { w.orbit = 0; head = a0 + goRound(w.laps.turn, dist(w, g) - g.r); }
  else head = steer(s, w, Math.atan2(w.ty - w.y, w.tx - w.x), toT, round);
  const tight = g ? w.speed / (eats ? (C.wormR + C.deviceR) * 0.9 : g.r / 2) : 0;
  const turn = Math.max(C.wormTurn * Math.sqrt(d), tight) * dt;
  w.dir += clamp(ang(head - w.dir), -turn, turn);
  const fast = faster(s) ? C.wormFaster : 1;
  const heard = beacon ? 0 : noise;   // drawn by the device, your noise does not speed it up
  const want = (w.state === 'hunt' ? (C.wormHunt + C.wormHuntLoud * heard) * fast : C.wormRoam) * d * w.slow * (g ? C.circleSpeed : 1);
  w.speed = want > w.speed ? Math.min(want, w.speed + C.wormAccel * fast * d * w.slow * dt) : Math.max(want, w.speed - C.wormBrake * dt);
  if (w.dive === 'rise' || w.stuck > 0) w.speed = 0;   // it holds still under the warning ring, and while stuck at a puddle
  w.x = clamp(w.x + Math.cos(w.dir) * w.speed * dt, 0, s.w);
  w.y = clamp(w.y + Math.sin(w.dir) * w.speed * dt, 0, s.h);
  offRock(s, w);
  if (g && w.dive === 'up') w.laps.left -= w.laps.turn * ang(Math.atan2(w.y - g.y, w.x - g.x) - a0);   // only laps you can see count
  // a surfaced worm whose head reaches the puddle is stuck there, and the puddle is used up
  const pd = env.puddle;
  if (pd && w.dive === 'up' && !w.stuck && Math.hypot(w.x - pd.x, w.y - pd.y) < C.puddleR + C.wormR * 0.5) {
    w.stuck = C.wormStuck; w.speed = 0; leaveCircle(w, i, env.beacon); env.trap(i);
  }
  // having done its laps, it swallows the device once its head reaches it
  if (env.beacon && env.beacon.eater === i && w.dive === 'up' && !w.stuck && Math.hypot(w.x - env.beacon.x, w.y - env.beacon.y) < C.wormR + C.deviceR) env.swallow(i);
  // while you ride a worm (level 10 on) the other cannot take you
  return !s.ride && w.dive === 'up' && !w.stuck && dist(w, P) < C.wormR + C.playerR && !onRock(s);
}

/* The worm cannot go onto rock: if its turn was too wide, it slides along the edge. */
function offRock(s, w) {
  for (const o of s.rocks) {
    const dx = w.x - o.x, dy = w.y - o.y, dd = Math.hypot(dx, dy), z = o.r + keepOff(s.tuning);
    if (dd < z) { const a = dd ? Math.atan2(dy, dx) : w.dir + Math.PI; w.x = o.x + Math.cos(a) * z; w.y = o.y + Math.sin(a) * z; }
  }
}

/* Near misses (README 10.4): a surfaced, hunting worm whose head comes within nearRange of you while you are off rock, and then moves
   away again without taking you. One per pass: the worm must go back beyond nearRearm times the range first. */
function nearStep(s, i, w, ev) {
  const C = s.tuning, d = dist(w, s.player), near = nearRange(s);
  if (d > near * C.nearRearm) { w.nearArmed = true; w.nearBest = null; return; }
  if (!w.nearArmed || d >= near || w.dive !== 'up' || w.stuck > 0 || w.state !== 'hunt' || onRock(s)) return;
  if (w.nearBest === null || d < w.nearBest) { w.nearBest = d; return; }
  if (d > w.nearBest + C.nearPast) {
    w.nearArmed = false; s.nearMisses++;
    ev.push({type: 'nearMiss', worm: i, x: w.x, y: w.y, dir: w.dir});
  }
}

/* ---- a tick ---- */
function tick(s, move, ev) {
  const C = s.tuning, P = s.player, r = stream(s, 'rng');
  s.tick++;
  // the vision card: only its own time counts, a full tick; it ends by itself
  if (s.mode === 'card') { s.card.t += TICK; if (s.card.t >= s.card.last) nextLevel(s, 'time', ev); return; }
  // a vision runs in real time and slows everything else
  if (s.vision) { s.vision.t += TICK; if (s.vision.t >= C.visionLast) s.vision = null; }
  const dt = TICK * timeScale(s);
  s.t += dt; s.levelT += dt;
  const d = diff(s);

  if (s.ride) rideStep(s, move, dt, ev);   // riding, the joystick steers the worm and you ride on its head, silent
  else {
    // you: noise follows speed; slow walking is silent
    const amount = clamp(move.amount, 0, 1), sp = C.maxSpeed * amount;
    P.x = clamp(P.x + move.x * sp * dt, C.playerR, s.w - C.playerR);
    P.y = clamp(P.y + move.y * sp * dt, C.playerR, s.h - C.playerR);
    const loud = Math.pow(clamp((amount - C.quietBelow) / (1 - C.quietBelow), 0, 1), 1.2);
    s.noise = loud > s.noise ? Math.min(loud, s.noise + C.noiseUp * dt) : Math.max(loud, s.noise - C.noiseDown * dt);
  }

  // the second worm (levels-spec.md 2.10) surfaces worm2At seconds into the level
  if (hasTwo(s) && s.worms.length < 2 && s.levelT >= C.worm2At) {
    const w = wormStart(s, r, true);
    s.worms.push(w);
    ev.push({type: 'wormSurfaced', worm: 1, x: w.x, y: w.y});
  }

  // the worms: each hears and moves on its own; the first to reach the puddle, or to eat the device, uses it up for the others
  const env = {
    noise: s.noise, beacon: s.beacon, puddle: s.puddle, r: stream(s, 'wrng'), emit: e => ev.push(e),
    trap(i) { const p = s.puddle; s.puddle = null; env.puddle = null; ev.push({type: 'wormStuck', worm: i, x: p.x, y: p.y}); },
    swallow(i) { const b = s.beacon; ev.push({type: 'deviceSwallowed', worm: i, x: b.x, y: b.y}); deviceGone(s, 'swallowed', ev); env.beacon = null; },
  };
  const riding = s.ride ? s.ride.worm : -1;
  for (let i = 0; i < s.worms.length; i++) if (i !== riding && wormStep(s, i, s.worms[i], dt, d, env)) return die(s, 'worm', ev);
  if (!s.ride) s.worms.forEach((w, i) => nearStep(s, i, w, ev));

  // water (levels-spec.md 2.9): pick up the flask by walking over it; the storm takes it, and the puddle dries up
  if (s.flask && s.flask.y < s.storm) s.flask = null;
  if (s.flask && dist(s.flask, P) < C.pickup) { ev.push({type: 'flaskTaken', x: s.flask.x, y: s.flask.y}); s.flask = null; s.carried = true; }
  if (s.puddle) { s.puddle.t -= dt; if (s.puddle.t <= 0 || s.puddle.y < s.storm) s.puddle = null; }
  // the device (levels-spec.md 2.9): pick it up by walking over it; once planted it thumps every deviceEvery until a worm eats it
  if (s.device && s.device.y < s.storm) s.device = null;
  if (s.device && dist(s.device, P) < C.pickup) { ev.push({type: 'deviceTaken', x: s.device.x, y: s.device.y}); s.device = null; s.carriedDevice = true; }
  if (s.beacon) {
    const b = s.beacon;
    b.beat -= dt;
    if (b.y < s.storm) deviceGone(s, 'storm', ev);
    else if (b.beat <= 0) { b.beat += C.deviceEvery; b.thumps++; ev.push({type: 'deviceBeat', x: b.x, y: b.y}); }
  }

  // the storm closes in from the top; from level 8 in waves (levels-spec.md 2.10): a slow lull, a warning, then a short surge
  let surge = 1;
  if (hasWaves(s)) {
    const was = wavePhase(s);
    s.wave = (s.wave + dt) % C.stormCycle;
    const ph = wavePhase(s);
    if (ph !== was && ph === 'warn') ev.push({type: 'stormGathers', y: s.storm});
    if (ph !== was && ph === 'surge') ev.push({type: 'stormSurges', y: s.storm});
    surge = ph === 'surge' ? C.stormSurge : C.stormLull;
  }
  s.storm += C.stormSpeed * d * surge * dt;
  if (P.y - C.playerR < s.storm) return die(s, 'storm', ev);
  if (s.ride && s.ride.t <= 0) dismount(s, 'time', ev);

  // spice: each pushes the storm back, never past its start, and comes back somewhere else after respawn; the storm takes spice too.
  // Reaching the level's target clears it (the card); from level 9 every visionEvery-th spice of a level brings a vision.
  // Riding, the worm's wide head sweeps up spice within rideSweep; on foot you pick it up within pickup.
  const reach = s.ride ? C.rideSweep : C.pickup;
  const take = (p, type) => {
    s.score++; s.levelSpice++;
    ev.push({type, x: p.x, y: p.y});
    s.storm = Math.max(C.stormStart, s.storm - C.stormPush);
    if (s.levelSpice >= target(s)) { clearLevel(s, ev); return true; }
    if (hasVisions(s) && s.levelSpice % C.visionEvery === 0) startVision(s, ev);
    return false;
  };
  for (let i = s.spice.length - 1; i >= 0; i--) {
    const p = s.spice[i];
    if (p.y < s.storm) { s.spice.splice(i, 1); s.respawn.push(C.respawn); continue; }
    if (dist(p, P) < reach) { s.spice.splice(i, 1); s.respawn.push(C.respawn); if (take(p, 'spicePicked')) return; }
  }
  // the rich patch (levels-spec.md 2.10): appears when due; each piece is one spice and is not replaced; untaken pieces are gone
  // after patchLast, and the storm takes any it reaches
  if (s.patchT !== null && s.levelT >= s.patchT) s.patchT = placePatch(s, r, ev) ? null : s.levelT + 1;
  if (s.patch) {
    const pc = s.patch.pieces;
    s.patch.t -= dt;
    for (let i = pc.length - 1; i >= 0; i--) {
      const q = pc[i];
      if (q.y < s.storm) { pc.splice(i, 1); continue; }
      if (dist(q, P) < reach) { pc.splice(i, 1); if (take(q, 'patchPicked')) return; }
    }
    if (s.patch.t <= 0 || !pc.length) s.patch = null;
  }
  s.respawn = s.respawn.map(x => x - dt);
  while (s.respawn.length && s.respawn[0] <= 0) { s.respawn.shift(); placeSpice(s, r); }
}
