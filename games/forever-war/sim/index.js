/* Long Tour: the rules (README sections 4 and 10). Plain JavaScript, no Phaser, page, clock, timer or unseeded randomness
   (repo check DI-19).

   newRun(seed, {w, h}) -> state            a fresh run in tour 1; state is plain data (JSON round-trips it unchanged)
   step(state, action) -> {state, events}   never changes the state it is given; a disallowed action throws
   canDo(state, action) -> boolean          whether step would take the action

   Actions (README 10.4):
     {type: 'tick', move: {x, y, amount}}   one fixed tick of TICK seconds; move is the shaped input (input.js)
     {type: 'pick', card: 0|1}               only while the upgrade choice shows (mode 'pick'); it starts travel (mode 'travel'),
                                             and the next tour starts when travel ends
     {type: 'resize', w, h}                  the play area in world units (shorter side tuning.side): scales every position
   After death (state.end) every action throws.

   Events and state carry ids, keys and numbers, never words: the words are in scenes/text.js. A run starts in tour 1 with no
   event; tourStarted marks every later tour. */
import T from './tuning.js';
import {stream} from './rng.js';

export {T as tuning};

export const TICK = 1 / 60;   // the simulation moves only in fixed ticks of this many seconds (README 10.3)
export const ACTION_TYPES = ['tick', 'pick', 'resize'];
export const EVENT_TYPES = ['fired', 'hit', 'killed', 'hurt', 'swung', 'enemyFired', 'volleyShown', 'volleyLanded', 'jumped', 'picked',
  'tourStarted', 'died'];
export const OTHER_KILLERS = ['strike'];   // what else can kill you besides an enemy kind (README 4.8)
export const MODES = ['fight', 'card', 'pick', 'travel'];
export const TRAITS = ['fast', 'shielded', 'ranged', 'splitter'];   // in the order they unlock
export const KINDS = ['basic', ...TRAITS, 'piece'];                 // a piece is what a splitter leaves behind
export const UPGRADES = ['fire', 'damage', 'speed', 'armour', 'pierce', 'spread'];
export const LINES = 8;   // jump card flavour lines; the card names one by index (words in scenes/text.js)

const STASIS_SALT = 0x5f3759df;   // stasis tours come from their own stream, so they are the same for a seed whatever happens in play
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const area = (w, h) => isNum(w) && isNum(h) && w > 0 && h > 0;

export function newRun(seed, {w, h} = {}) {
  if (!Number.isInteger(seed)) throw new Error('newRun: seed must be an integer');
  if (!area(w, h)) throw new Error('newRun: w and h must be positive numbers');
  return {
    w, h,
    rng: seed >>> 0, stasisRng: (seed ^ STASIS_SALT) >>> 0,
    mode: 'fight',
    tick: 0, t: 0,                 // play time: ticks, and ticks / 60 in seconds
    tourTick: 0, tourT: 0,         // time in this tour
    cardTick: 0, cardT: 0,         // time the jump card has shown
    travelTick: 0, travelT: 0,     // time travelling to the next tour's system (README 4.9)
    tour: 1, stasis: false, years: 0,
    player: {x: w / 2, y: h / 2, armour: T.armour, hurtT: 0},
    upgrades: Object.fromEntries(UPGRADES.map(u => [u, 0])),
    spawnT: T.graceSeconds, fireT: 0, swingT: 0,
    spreadSide: 1,                 // the side of the odd one out with an even shot count; swaps every volley (README 4.15)
    swungAt: null,                 // play time of the last blade swing (the scenes draw its ring from it)
    nextId: 1,
    enemies: [],                   // {id, kind, x, y, r, speed, hp, maxHp, fireT, side}
    shots: [],                     // {x, y, vx, vy, pierce, hit: [enemy ids]}
    enemyShots: [],                // {x, y, vx, vy}
    strikes: [],                   // {x, y, ticks}: its age in whole ticks; warning, then live (isLive), then gone (README 4.8)
    strikeT: T.strike.first,       // seconds to the next volley
    jump: null,                    // the last jump card: {years, line, traits}
    offer: [],                     // the two upgrade keys on offer after a jump
    end: null,                     // after death: {by, stasis}
  };
}

function why(s, a) {
  if (!a || typeof a !== 'object') return 'action';
  if (s.end) return 'ended';
  if (a.type === 'tick') {
    const m = a.move;
    return m && isNum(m.x) && isNum(m.y) && isNum(m.amount) ? null : 'move';
  }
  if (a.type === 'pick') return s.mode !== 'pick' ? 'mode' : a.card === 0 || a.card === 1 ? null : 'card';
  if (a.type === 'resize') return area(a.w, a.h) ? null : 'area';
  return 'type';
}

export const canDo = (s, a) => !why(s, a);

export function step(state, action) {
  const reason = why(state, action);
  if (reason) throw new Error(`step: ${action && action.type} not allowed (${reason})`);
  const s = structuredClone(state), ev = [];
  if (action.type === 'tick') tick(s, action.move, ev);
  else if (action.type === 'pick') choose(s, action.card, ev);
  else resize(s, action.w, action.h);
  return {state: s, events: ev};
}

/* ---- rules ---- */

export const unlocked = years => TRAITS.filter(tr => years >= T.unlock[tr]);
export const reach = s => T.reach * (1 + T.reachPerSpread * s.upgrades.spread);
export const playerSpeed = s => T.speed * Math.pow(T.up.speed, s.upgrades.speed);
/* What the rifle aims at now: the nearest enemy in range, or null. The scenes turn the ship's turret to it (README 4.10). */
export const target = s => nearest(s, T.range);

function resize(s, w, h) {
  const sx = w / s.w, sy = h / s.h;
  for (const o of [s.player, ...s.enemies, ...s.shots, ...s.enemyShots, ...s.strikes]) { o.x *= sx; o.y *= sy; }
  s.w = w; s.h = h;
  s.player.x = clamp(s.player.x, T.playerR, w - T.playerR);
  s.player.y = clamp(s.player.y, T.playerR, h - T.playerR);
}

function spawn(s, r, kind, x, y) {
  const d = T[kind], m = 1 + s.years / T.speedYears;
  const fireT = kind === 'ranged' ? T.ranged.every * (0.5 + r.float()) : 0;
  const e = {id: s.nextId++, kind, x, y, r: d.r, speed: d.speed * m, hp: d.hp, maxHp: d.hp, fireT, side: r.float() < 0.5 ? -1 : 1};
  s.enemies.push(e);
  return e;
}

function spawnEdge(s, r) {
  const kinds = ['basic', ...unlocked(s.years)];
  let sum = 0;
  for (const k of kinds) sum += T.weight[k];
  let roll = r.float() * sum, kind = 'basic';
  for (const k of kinds) { roll -= T.weight[k]; if (roll <= 0) { kind = k; break; } }
  const pad = T[kind].r + 4, side = Math.floor(r.float() * 4);
  const x = side === 0 ? -pad : side === 1 ? s.w + pad : r.float() * s.w;
  const y = side === 2 ? -pad : side === 3 ? s.h + pad : r.float() * s.h;
  spawn(s, r, kind, x, y);
}

/* An armour hit; none during the grace after the last one. */
function hurt(s, by, ev) {
  const p = s.player;
  if (p.hurtT > 0) return;
  p.armour--; p.hurtT = T.hurtGrace;
  ev.push({type: 'hurt', by, armour: p.armour});
  if (p.armour <= 0) {
    s.end = {by, stasis: s.stasis};
    ev.push({type: 'died', by, stasis: s.stasis, total: s.years});
  }
}

function damage(s, r, e, d, ev) {
  e.hp -= d;
  if (e.hp > 0) { ev.push({type: 'hit', enemy: e.id, kind: e.kind, x: e.x, y: e.y}); return; }
  s.enemies.splice(s.enemies.indexOf(e), 1);
  const killed = {type: 'killed', enemy: e.id, kind: e.kind, x: e.x, y: e.y};
  if (e.kind === 'splitter') {
    const n = T.splitter.scatter, pieces = [];
    for (let i = 0; i < T.splitter.pieces; i++) {
      const x = e.x + (r.float() * 2 - 1) * n, y = e.y + (r.float() * 2 - 1) * n;
      pieces.push(spawn(s, r, 'piece', x, y).id);
    }
    killed.pieces = pieces;
  }
  ev.push(killed);
}

/* The nearest enemy on the field within maxD of the player's edge (an enemy still coming in from outside doesn't count). */
function nearest(s, maxD) {
  const p = s.player;
  let best = null, bd = maxD;
  for (const e of s.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y) - e.r;
    if (d < bd && e.x > -2 && e.x < s.w + 2 && e.y > -2 && e.y < s.h + 2) { bd = d; best = e; }
  }
  return best;
}

function endTour(s, r, ev) {
  const add = Math.round(T.jumpMin + r.float() * (T.jumpMax - T.jumpMin));
  const before = s.years;
  s.years += add;
  const traits = TRAITS.filter(tr => before < T.unlock[tr] && s.years >= T.unlock[tr]);
  const line = Math.floor(r.float() * LINES);
  s.enemies = []; s.shots = []; s.enemyShots = []; s.strikes = []; s.swungAt = null;
  const pool = UPGRADES.filter(u => u !== 'armour' || s.player.armour < T.armourMax);
  const a = pool.splice(Math.floor(r.float() * pool.length), 1)[0], b = pool[Math.floor(r.float() * pool.length)];
  s.offer = [a, b];
  s.jump = {years: add, line, traits};
  s.mode = 'card'; s.cardTick = 0; s.cardT = 0;
  ev.push({type: 'jumped', years: add, total: s.years, line, traits, offer: s.offer.slice()});
}

function choose(s, card, ev) {
  const u = s.offer[card];
  s.upgrades[u]++;
  if (u === 'armour') s.player.armour = Math.min(T.armourMax, s.player.armour + 1);
  ev.push({type: 'picked', upgrade: u});
  const roll = stream(s, 'stasisRng').float();   // one roll per tour, so the stream stays aligned with the tour number
  s.tour++;   // travel is already to the next tour: its number and stasis are known while the ship travels (README 4.9)
  s.stasis = s.tour >= T.stasisFrom && roll < T.stasisChance;
  s.mode = 'travel'; s.travelTick = 0; s.travelT = 0;
}

/* Travel ends: the tour starts with a fresh timer and a grace before spawns. */
function startTour(s, ev) {
  s.mode = 'fight'; s.tourTick = 0; s.tourT = 0; s.spawnT = T.graceSeconds; s.fireT = 0; s.swingT = 0;
  s.strikeT = T.strike.first;
  ev.push({type: 'tourStarted', tour: s.tour, stasis: s.stasis});
}

/* A strike's warning and live time in whole ticks, so its end never drifts a tick against the hurt grace (README 4.8). */
const WARN_TICKS = Math.round(T.strike.warn / TICK), END_TICKS = WARN_TICKS + Math.round(T.strike.live / TICK);
export const isLive = k => k.ticks >= WARN_TICKS;
export const strikeAge = k => k.ticks * TICK;   // seconds since the strike showed (the scenes draw the warning from it)

/* A volley: one strike aimed near the player, plus one random strike for every perTours tours passed, maxStrikes in all (README 4.15). */
function volley(s, r, ev) {
  const K = T.strike, p = s.player;
  const a = r.float() * Math.PI * 2, d = K.scatter * Math.sqrt(r.float());   // evenly over the disc round the player
  const at = [{x: clamp(p.x + Math.cos(a) * d, 0, s.w), y: clamp(p.y + Math.sin(a) * d, 0, s.h)}];
  const total = Math.min(K.maxStrikes, 1 + Math.floor((s.tour - 1) / K.perTours));
  for (let i = 1; i < total; i++) at.push({x: r.float() * s.w, y: r.float() * s.h});
  for (const k of at) s.strikes.push({x: k.x, y: k.y, ticks: 0});
  ev.push({type: 'volleyShown', strikes: at.length});
}

/* Strikes age, go live after the warning and go after their live time; a live strike costs the player an armour point. */
function strikes(s, r, ev) {
  const K = T.strike, p = s.player, dt = TICK;
  s.strikeT -= dt;
  if (s.strikeT <= 0) { volley(s, r, ev); s.strikeT = Math.max(K.min, K.every / (1 + s.years / K.fasterYears)); }
  let landed = false, inside = false;
  for (let i = s.strikes.length - 1; i >= 0; i--) {
    const k = s.strikes[i];
    k.ticks++;
    if (k.ticks >= END_TICKS) { s.strikes.splice(i, 1); continue; }
    if (!isLive(k)) continue;
    if (k.ticks === WARN_TICKS) landed = true;
    if (Math.hypot(k.x - p.x, k.y - p.y) < K.r) inside = true;
  }
  if (landed) ev.push({type: 'volleyLanded'});
  if (inside) hurt(s, 'strike', ev);
}

function tick(s, move, ev) {
  const dt = TICK, r = stream(s), p = s.player;
  s.tick++; s.t = s.tick * TICK;
  if (s.mode === 'card') {
    s.cardTick++; s.cardT = s.cardTick * TICK;
    if (s.cardT >= T.cardSeconds) s.mode = 'pick';
    return;
  }
  if (s.mode === 'pick') return;
  if (s.mode === 'travel') {   // nothing moves and no clock but play time runs; it cannot be skipped
    s.travelTick++; s.travelT = s.travelTick * TICK;
    if (s.travelT >= T.travelSeconds) startTour(s, ev);
    return;
  }
  s.tourTick++; s.tourT = s.tourTick * TICK;
  p.hurtT = Math.max(0, p.hurtT - dt);

  // the player
  const sp = playerSpeed(s) * clamp(move.amount, 0, 1);
  p.x = clamp(p.x + move.x * sp * dt, T.playerR, s.w - T.playerR);
  p.y = clamp(p.y + move.y * sp * dt, T.playerR, s.h - T.playerR);

  // spawning: more of them as the years add up
  s.spawnT -= dt;
  if (s.spawnT <= 0) {   // a stasis tour spawns stasisSpawn times more slowly: the blade only reaches enemies at close quarters
    spawnEdge(s, r);
    s.spawnT = Math.max(T.spawnMin, T.spawnEvery / (1 + s.years / T.spawnYears)) * (s.stasis ? T.stasisSpawn : 1);
  }

  // enemies close in; ranged ones hold their distance, circle round you and fire (not in a stasis field)
  for (const e of s.enemies) {
    const dx = p.x - e.x, dy = p.y - e.y, dist = Math.hypot(dx, dy) || 1;
    let vx = dx / dist, vy = dy / dist;
    if (e.kind === 'ranged' && !s.stasis) {
      if (dist < T.ranged.keep) { vx = -dy / dist * e.side * 0.8 - dx / dist * 0.3; vy = dx / dist * e.side * 0.8 - dy / dist * 0.3; }
      e.fireT -= dt;
      if (e.fireT <= 0) {
        e.fireT = T.ranged.every;
        s.enemyShots.push({x: e.x, y: e.y, vx: dx / dist * T.ranged.shot, vy: dy / dist * T.ranged.shot});
        ev.push({type: 'enemyFired', enemy: e.id, x: e.x, y: e.y});
      }
    }
    e.x += vx * e.speed * dt; e.y += vy * e.speed * dt;
    if (dist < e.r + T.playerR) {   // contact: an armour hit, and the enemy is knocked back
      hurt(s, e.kind, ev);
      if (s.end) return;
      e.x -= dx / dist * T.knock; e.y -= dy / dist * T.knock;
    }
  }
  for (let i = s.enemyShots.length - 1; i >= 0; i--) {
    const b = s.enemyShots[i];
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (Math.hypot(b.x - p.x, b.y - p.y) < T.playerR + T.ranged.shotR) {
      s.enemyShots.splice(i, 1); hurt(s, 'ranged', ev);
      if (s.end) return;
      continue;
    }
    if (b.x < -20 || b.x > s.w + 20 || b.y < -20 || b.y > s.h + 20) s.enemyShots.splice(i, 1);
  }

  // strikes: none in a stasis field (it stops energy weapons)
  if (!s.stasis) {
    strikes(s, r, ev);
    if (s.end) return;
  }

  // your weapon: the blade in a stasis field, the rifle otherwise; both aim and fire by themselves
  const dmg = 1 + s.upgrades.damage * T.up.damage, rate = Math.pow(T.up.fire, s.upgrades.fire);
  if (s.stasis) {
    s.swingT -= dt;
    const rr = reach(s);
    if (s.swingT <= 0 && nearest(s, rr)) {
      s.swingT = T.swingEvery * rate; s.swungAt = s.t;
      ev.push({type: 'swung'});
      for (const e of [...s.enemies]) if (Math.hypot(e.x - p.x, e.y - p.y) - e.r < rr) damage(s, r, e, dmg, ev);
    }
  } else {
    s.fireT -= dt;
    const target = s.fireT <= 0 && nearest(s, T.range);
    if (target) {
      s.fireT = T.fireEvery * rate;
      const base = Math.atan2(target.y - p.y, target.x - p.x), n = 1 + s.upgrades.spread * T.up.spread;
      for (let i = 0; i < n; i++) {   // the first straight at the target, the others fanned out round it (README 4.15)
        const a = base + Math.ceil(i / 2) * (i % 2 ? s.spreadSide : -s.spreadSide) * T.spreadAngle;
        s.shots.push({x: p.x, y: p.y, vx: Math.cos(a) * T.shotSpeed, vy: Math.sin(a) * T.shotSpeed,
          pierce: s.upgrades.pierce * T.up.pierce, hit: []});
      }
      s.spreadSide = -s.spreadSide;
      ev.push({type: 'fired', shots: n, target: target.id});
    } else if (s.fireT < 0) s.fireT = 0;
  }
  for (let i = s.shots.length - 1; i >= 0; i--) {
    const b = s.shots[i];
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < -10 || b.x > s.w + 10 || b.y < -10 || b.y > s.h + 10) { s.shots.splice(i, 1); continue; }
    for (const e of [...s.enemies]) {
      if (b.hit.includes(e.id) || Math.hypot(e.x - b.x, e.y - b.y) > e.r + T.shotR) continue;
      b.hit.push(e.id); damage(s, r, e, dmg, ev);
      if (b.pierce-- <= 0) { s.shots.splice(i, 1); break; }
    }
  }

  if (s.tourT >= T.tourSeconds) endTour(s, r, ev);
}
