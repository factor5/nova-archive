/* The Weight of the Living: the rules (README section 4). Plain JavaScript, no Phaser, page, clock or unseeded randomness
   (repo check DI-19).

   newRun(seed) -> state             a fresh run; state is plain data (JSON round-trips it unchanged)
   step(state, action) -> {state, events}   never changes the state it is given; a disallowed action throws
   why(state, action) -> null | reason      why an action is not allowed (null: it is); canDo(state, action) is !why
   cost(state, action) -> {hours, medicine, rations, coop}   what an action would spend (hours in half-hours)

   Events and state carry ids and numbers, never words: the words are in scenes/text.js. */
import T from './tuning.js';
import {HOUSEHOLDS, NAMED, roster, kinPairs, edwinsWife, walkCost, walkPath} from './village.js';
import {stream} from './rng.js';

export {PLACES, ROADS, HOUSEHOLDS, NAMED, walkCost, walkPath, edwinsWife} from './village.js';
export {T as tuning};

export const ACTION_TYPES = ['startDay', 'answer', 'pin', 'unpin', 'order', 'cancelOrder', 'walk', 'examine', 'tend', 'move',
  'bury', 'deliver', 'quarantine', 'lift', 'cancelMass', 'endDay'];
export const EVENT_TYPES = [
  // the day
  'started', 'answered', 'chestGiven', 'chestRefused', 'pinned', 'unpinned', 'ordered', 'refused', 'orderCancelled', 'walked',
  'examined', 'tended', 'moved', 'buried', 'delivered', 'quarantined', 'lifted', 'massCancelled',
  // dusk, in its order (README 4.6)
  'helperBuried', 'helperCarried', 'orderFailed', 'edwinBuried', 'grain', 'fed', 'hunger', 'mass', 'fell', 'critical', 'eased',
  'recovered', 'died', 'coop', 'fled', 'dawn', 'end'];
export const END_REASONS = ['net', 'empty'];
export const CARDS = {bread: ['equal', 'sick', 'workers'], chest: ['ask', 'take', 'leave']};
export const REASONS = ['phase', 'card', 'hours', 'notHere', 'target', 'medicine', 'granary', 'tended', 'quarantined',
  'notQuarantined', 'pins', 'pinned', 'orders', 'hands', 'massOver', 'massCancelled', 'choice', 'same'];
export const HUNGER = ['fed', 'hungry', 'starving'];

const H = x => Math.round(x * 2);   // hours to half-hours
const clone = s => JSON.parse(JSON.stringify(s));

/* ------------------------------------------------------------------------------------------------ a fresh run */
export function newRun(seed) {
  const s = {
    seed: seed >>> 0, rng: seed >>> 0, day: 1, phase: 'dawn', end: null,
    hours: H(T.hours), at: 'sick', granary: T.granary, medicine: T.medicine, coop: T.coop.start,
    people: [], households: {}, orders: [], pins: [], cards: [], offered: {bread: false, chest: false}, chestRefused: false,
    sharing: null, massCancelled: false, news: {died: [], recovered: [], fell: [], critical: [], fled: [], marks: []},
  };
  const r = stream(s);
  for (const v of roster()) {
    s.people.push({...v, state: 'healthy', threshold: r.int(T.threshold[0], T.threshold[1]), exposure: 0, quiet: 0,
      mark: null, stage: 0, inSick: false, tended: false, fever: false, diedDay: 0, buried: false, griefDay: 0});
  }
  for (const h of HOUSEHOLDS) {
    s.households[h] = {hunger: 0, quarantined: false, willingness: r.int(T.willingness[0], T.willingness[1]), known: false,
      fed: false, fled: false};
  }
  // starting cases (README 4.4): one shown Sick, never a named villager; 1 or 2 hidden Incubating; each in another household
  const sickHomes = r.shuffle(HOUSEHOLDS.filter(h => s.people.some(v => v.home === h && !v.named))).slice(0, T.start.sick);
  for (const h of sickHomes) {
    const v = r.pick(s.people.filter(x => x.home === h && !x.named));
    v.state = 'sick';
    s.news.fell.push(v.id);
  }
  const n = r.int(T.start.incubating[0], T.start.incubating[1]);
  for (const h of r.shuffle(HOUSEHOLDS.filter(x => !sickHomes.includes(x))).slice(0, n)) {
    r.pick(s.people.filter(v => v.home === h)).state = 'incubating';
  }
  dawnCards(s);
  return s;
}

/* ------------------------------------------------------------------------------------------------ queries */
export const alive = v => v.state !== 'dead' && v.state !== 'fled';
export const ill = v => v.state === 'sick' || v.state === 'critical';
const carries = v => v.state === 'incubating' || ill(v);
export const living = s => s.people.filter(alive).length;
export const score = living;
export const placeOf = v => (v.inSick ? 'sick' : v.home);
export const members = (s, h) => s.people.filter(v => v.home === h);
/* How many of a household are in each state, plus its living. */
export function tally(s, h) {
  const out = {living: 0, healthy: 0, incubating: 0, sick: 0, critical: 0, recovered: 0, dead: 0, fled: 0};
  for (const v of members(s, h)) { out[v.state]++; if (alive(v)) out.living++; }
  return out;
}
/* Mass on day massDay is still to come (it can be cancelled until then). */
export const massAhead = s => s.day <= T.massDay && !s.massCancelled;
export const named = (s, id) => s.people.find(v => v.named === id);
export const body = v => v.state === 'dead' && !v.buried;

/* A named villager's role works today: alive, no symptoms, household not quarantined, not grieving (README 4.2). */
export function roleWorks(s, id) {
  const v = named(s, id);
  return !!v && alive(v) && !ill(v) && !s.households[v.home].quarantined && v.griefDay !== s.day;
}
export const maxOrders = s => (roleWorks(s, 'hugh') ? T.orders.withHugh : T.orders.without);

/* An able hand: an adult who is not Sick or Critical, not in a quarantined or Starving household, not a named villager. */
export function able(s, v) {
  const h = s.households[v.home];
  return v.adult && alive(v) && !ill(v) && !v.named && !v.inSick && !h.quarantined && h.hunger < 2;
}
export const ableHands = s => s.people.filter(v => able(s, v)).length;
const freeHelpers = (s, h) => members(s, h).filter(v => able(s, v) && !s.orders.some(o => o.helper === v.id));

/* Rations a household fetches tonight: one per living member, half (rounded down) while Joan cannot bake. */
export function want(s, h) {
  const n = members(s, h).filter(alive).length;
  return roleWorks(s, 'joan') ? n : Math.floor(n * T.withoutJoan);
}
const fullRations = (s, h) => members(s, h).filter(alive).length;
const fetching = s => HOUSEHOLDS.filter(h => !s.households[h].fled && !s.households[h].quarantined && !s.households[h].fed &&
  fullRations(s, h) > 0);

/* Where an action is done (README 4.5: each is done where its target is). */
function targetPlace(s, a) {
  if (a.household) return a.household;
  if (a.villager != null) return placeOf(s.people[a.villager]);
  return null;
}

/* ------------------------------------------------------------------------------------------------ what an action costs */
export function cost(s, a) {
  const c = {hours: 0, medicine: 0, rations: 0, coop: 0};
  switch (a.type) {
    case 'walk': c.hours = walkCost(s.at, a.to); break;
    case 'examine': c.hours = H(T.cost.examine); break;
    case 'tend': c.hours = H(T.cost.tend); c.medicine = 1; break;
    case 'move': c.hours = H(T.cost.move); break;
    case 'bury': c.hours = H(T.cost.bury); break;
    case 'deliver': c.hours = H(T.cost.deliver); c.rations = a.household ? fullRations(s, a.household) : 0;
      if (a.household && s.households[a.household].hunger > 0) c.coop = T.coop.deliverHungry; break;
    case 'quarantine': c.hours = H(T.cost.quarantine); c.coop = T.coop.quarantine; break;
    case 'cancelMass': c.hours = H(T.cost.cancelMass); c.coop = T.coop.cancelMass; break;
  }
  return c;
}

/* ------------------------------------------------------------------------------------------------ what is allowed */
export function why(s, a) {
  if (s.end) return 'phase';
  const hh = a.household && s.households[a.household];
  const v = a.villager != null ? s.people[a.villager] : null;
  if ((a.household && !hh) || (a.villager != null && !v)) return 'target';
  const inDay = ['walk', 'examine', 'tend', 'move', 'bury', 'deliver', 'quarantine', 'cancelMass', 'endDay'];
  if (inDay.includes(a.type) && s.phase !== 'day') return 'phase';
  const c = cost(s, a);
  const here = () => targetPlace(s, a) === s.at;
  switch (a.type) {
    case 'startDay': return s.phase !== 'dawn' ? 'phase' : s.cards.length ? 'card' : null;
    case 'answer': {
      if (s.phase !== 'dawn' || s.cards[0] !== a.card) return 'card';
      if (!CARDS[a.card] || !CARDS[a.card].includes(a.choice)) return 'choice';
      if (a.card === 'chest' && a.choice === 'ask' && (s.chestRefused || !alive(named(s, 'hugh')))) return 'choice';
      return null;
    }
    case 'pin': case 'unpin': {
      if (s.phase !== 'dawn') return 'phase';
      const ok = a.target && (a.target.kind === 'household' ? !!s.households[a.target.id] :
        a.target.kind === 'villager' && !!s.people[a.target.id]);
      if (!ok) return 'target';
      const has = s.pins.some(p => p.kind === a.target.kind && p.id === a.target.id);
      if (a.type === 'unpin') return has ? null : 'target';
      return has ? 'pinned' : s.pins.length >= T.pins ? 'pins' : null;
    }
    case 'order': {
      if (s.phase !== 'dawn' && s.phase !== 'day') return 'phase';
      if (s.orders.length >= maxOrders(s)) return 'orders';
      if (a.kind === 'bury') {
        const b = s.people[a.target];
        if (!b || !body(b) || s.orders.some(o => o.kind === 'bury' && o.target === a.target)) return 'target';
      } else if (a.kind === 'carry') {
        const t = s.households[a.target];
        if (!t || t.fled || !fullRations(s, a.target)) return 'target';
      } else return 'target';
      if (!s.households[a.from] || !freeHelpers(s, a.from).length) return 'hands';
      return null;
    }
    case 'cancelOrder': return (s.phase === 'dawn' || s.phase === 'day') && s.orders[a.index] ? null : 'target';
    case 'walk':
      if (!s.households[a.to] && !['well', 'sick'].includes(a.to)) return 'target';
      if (a.to === s.at) return 'same';
      return c.hours > s.hours ? 'hours' : null;
    case 'examine': if (!hh || hh.fled) return 'target'; break;
    case 'tend':
      if (!v || !ill(v)) return 'target';
      if (v.tended) return 'tended';
      if (s.medicine < 1) return 'medicine';
      break;
    case 'move': if (!v || !ill(v) || v.inSick) return 'target'; break;
    case 'bury': if (!v || !body(v)) return 'target'; break;
    case 'deliver':
      if (!hh || hh.fled || !c.rations) return 'target';
      if (hh.fed) return 'target';
      if (s.granary < c.rations) return 'granary';
      break;
    case 'quarantine': if (!hh || hh.fled) return 'target'; if (hh.quarantined) return 'quarantined'; break;
    case 'lift':
      if (s.phase !== 'dawn' && s.phase !== 'day') return 'phase';
      return !hh ? 'target' : hh.quarantined ? null : 'notQuarantined';
    case 'cancelMass':
      if (s.day > T.massDay) return 'massOver';
      if (s.massCancelled) return 'massCancelled';
      if (s.at !== 'church') return 'notHere';
      break;
    case 'endDay': return null;
    default: return 'target';
  }
  if (a.type !== 'cancelMass' && !here()) return 'notHere';
  return c.hours > s.hours ? 'hours' : null;
}
export const canDo = (s, a) => !why(s, a);

/* ------------------------------------------------------------------------------------------------ one step */
export function step(state, a) {
  const r = why(state, a);
  if (r) throw new Error(`not allowed: ${a.type} (${r})`);
  const s = clone(state), ev = [];
  const c = cost(s, a);
  s.hours -= c.hours;
  switch (a.type) {
    case 'startDay': s.phase = 'day'; ev.push({type: 'started', day: s.day}); break;
    case 'answer': answer(s, a, ev); break;
    case 'pin': s.pins.push({kind: a.target.kind, id: a.target.id}); ev.push({type: 'pinned', target: a.target}); break;
    case 'unpin': s.pins = s.pins.filter(p => !(p.kind === a.target.kind && p.id === a.target.id));
      ev.push({type: 'unpinned', target: a.target}); break;
    case 'order': {
      const h = s.households[a.from];
      if (s.coop < h.willingness) {   // a refusal is known at once, and so is that household's willingness (README 4.5)
        h.known = true;
        ev.push({type: 'refused', household: a.from, willingness: h.willingness, coop: s.coop});
        break;
      }
      const helper = freeHelpers(s, a.from)[0].id;
      s.orders.push({kind: a.kind, target: a.target, from: a.from, helper});
      ev.push({type: 'ordered', kind: a.kind, target: a.target, from: a.from});
      break;
    }
    case 'cancelOrder': ev.push({type: 'orderCancelled', ...s.orders[a.index]}); s.orders.splice(a.index, 1); break;
    case 'walk': ev.push({type: 'walked', from: s.at, to: a.to, path: walkPath(s.at, a.to), hours: c.hours}); s.at = a.to; break;
    case 'examine': {
      // catches anyone on their last Incubating day (README 4.3)
      const found = members(s, a.household).filter(v => v.state === 'incubating' && !v.inSick && v.stage >= T.incubating - 1);
      for (const v of found) v.fever = true;
      ev.push({type: 'examined', household: a.household, found: found.map(v => v.id)});
      break;
    }
    case 'tend': s.medicine -= 1; s.people[a.villager].tended = true; ev.push({type: 'tended', villager: a.villager}); break;
    case 'move': s.people[a.villager].inSick = true; ev.push({type: 'moved', villager: a.villager}); break;
    case 'bury': {
      s.people[a.villager].buried = true;
      s.orders = s.orders.filter(o => !(o.kind === 'bury' && o.target === a.villager));
      ev.push({type: 'buried', villager: a.villager});
      break;
    }
    case 'deliver': {
      const h = s.households[a.household];
      s.granary -= c.rations; h.fed = true;
      if (c.coop) changeCoop(s, c.coop);
      ev.push({type: 'delivered', household: a.household, rations: c.rations, coop: c.coop});
      break;
    }
    case 'quarantine': s.households[a.household].quarantined = true; changeCoop(s, c.coop);
      ev.push({type: 'quarantined', household: a.household, coop: c.coop}); break;
    case 'lift': s.households[a.household].quarantined = false; ev.push({type: 'lifted', household: a.household}); break;
    case 'cancelMass': s.massCancelled = true; changeCoop(s, c.coop); ev.push({type: 'massCancelled', coop: c.coop}); break;
    case 'endDay': dusk(s, ev); break;
  }
  return {state: s, events: ev};
}

const changeCoop = (s, d) => { s.coop = Math.max(0, Math.min(T.coop.max, s.coop + d)); };

function answer(s, a, ev) {
  if (a.card === 'bread') {
    s.sharing = a.choice;
    s.cards.shift();
    ev.push({type: 'answered', card: 'bread', choice: a.choice});
    return;
  }
  if (a.choice === 'ask') {
    const manor = s.households.manor;
    if (s.coop >= manor.willingness) {
      s.medicine += T.chest; s.cards.shift();
      ev.push({type: 'chestGiven', doses: T.chest});
    } else {   // he refuses: the card offers the other two options; the Manor's willingness is now known
      manor.known = true; s.chestRefused = true;
      ev.push({type: 'chestRefused', willingness: manor.willingness, coop: s.coop});
    }
    return;
  }
  if (a.choice === 'take') { s.medicine += T.chest; changeCoop(s, T.coop.takeChest); }
  s.cards.shift();
  ev.push({type: 'answered', card: 'chest', choice: a.choice, doses: a.choice === 'take' ? T.chest : 0,
    coop: a.choice === 'take' ? T.coop.takeChest : 0});
}

/* The cards due this dawn (README 4.9): each at most once per run, and only on its condition. */
function dawnCards(s) {
  if (!s.offered.bread) {
    const tonight = s.granary + (roleWorks(s, 'walter') ? T.farmGrain : 0);
    const need = fetching(s).reduce((n, h) => n + want(s, h), 0);
    if (tonight < need) { s.offered.bread = true; s.cards.push('bread'); }
  }
  if (!s.offered.chest && s.medicine <= 0) { s.offered.chest = true; s.cards.push('chest'); }
}

/* ------------------------------------------------------------------------------------------------ dusk (README 4.6) */
function dusk(s, ev) {
  const r = stream(s);
  const works = Object.fromEntries(NAMED.map(n => [n.id, roleWorks(s, n.id)]));   // roles as the day ends
  const visits = [];   // helpers at a place today: {v, place}

  // 1. work orders
  for (const o of s.orders) {
    const hp = s.people[o.helper];
    if (!alive(hp) || ill(hp) || s.households[hp.home].quarantined) {
      ev.push({type: 'orderFailed', kind: o.kind, from: o.from, target: o.target}); continue;
    }
    if (o.kind === 'bury') {
      const b = s.people[o.target];
      if (!body(b)) { ev.push({type: 'orderFailed', kind: o.kind, from: o.from, target: o.target}); continue; }
      b.buried = true; visits.push({v: hp.id, place: placeOf(b)});
      ev.push({type: 'helperBuried', from: o.from, villager: b.id});
    } else {
      const t = s.households[o.target], n = fullRations(s, o.target);
      if (t.fed || t.fled || !n || s.granary < n) { ev.push({type: 'orderFailed', kind: o.kind, from: o.from, target: o.target}); continue; }
      s.granary -= n; t.fed = true; visits.push({v: hp.id, place: o.target});
      ev.push({type: 'helperCarried', from: o.from, household: o.target, rations: n});
    }
  }

  // 2. roles: Edwin buries the oldest bodies first; the Farm adds grain
  if (works.edwin) {
    const bodies = s.people.filter(body).sort((a, b) => a.diedDay - b.diedDay || a.id - b.id).slice(0, T.burials);
    for (const b of bodies) { b.buried = true; ev.push({type: 'edwinBuried', villager: b.id}); }
  }
  if (works.walter) { s.granary += T.farmGrain; ev.push({type: 'grain', rations: T.farmGrain}); }

  // 3. food: households fetch through the Bakery, a short granary is shared by the sharing rule; hunger moves
  const got = share(s, works);
  const starved = [];
  for (const h of HOUSEHOLDS) {
    const hh = s.households[h], n = fullRations(s, h);
    if (hh.fled || !n) continue;
    const full = hh.fed || (got[h] || 0) >= n;
    if (!hh.fed && got[h] != null) ev.push({type: 'fed', household: h, rations: got[h], want: n});
    const before = hh.hunger;
    hh.hunger = full ? Math.max(0, before - 1) : Math.min(2, before + 1);
    if (hh.hunger !== before) ev.push({type: 'hunger', household: h, level: hh.hunger, from: before});
    if (hh.hunger === 2 && before < 2) starved.push(h);
  }

  // 4. the plague: exposure, then the course of illness using today's tending, then deaths
  const recoveredTended = plague(s, r, visits, ev);

  // 5. cooperation
  const coopBefore = s.coop, why = [];
  if (!works.osric) why.push(['osricIdle', T.coop.osricIdle]);
  for (const h of starved) why.push(['starving', T.coop.starving, h]);
  for (let i = 0; i < recoveredTended; i++) why.push(['recovered', T.coop.recovered]);
  if (s.people.some(v => body(v) && v.diedDay < s.day)) why.push(['neglect', T.coop.neglect]);
  for (const [reason, d, household] of why) { changeCoop(s, d); ev.push({type: 'coop', reason, delta: d, household: household || null}); }

  // 6. fleeing: at low cooperation the least willing household with no living named villager and no quarantine leaves
  const fled = [];
  if (s.coop <= T.fleeAt) {
    const can = HOUSEHOLDS.filter(h => !s.households[h].fled && !s.households[h].quarantined &&
      !members(s, h).some(v => v.named && alive(v)) && members(s, h).some(alive));
    can.sort((a, b) => s.households[b].willingness - s.households[a].willingness || HOUSEHOLDS.indexOf(a) - HOUSEHOLDS.indexOf(b));
    if (can.length) {
      const h = can[0], who = members(s, h).filter(alive);
      for (const v of who) { v.state = 'fled'; v.inSick = false; }
      s.households[h].fled = true; fled.push(h);
      ev.push({type: 'fled', household: h, villagers: who.map(v => v.id)});
    }
  }

  // 7. the end, or the next dawn
  const news = {died: [], recovered: [], fell: [], critical: [], fled, marks: []};
  for (const e of ev) {
    if (e.type === 'died') news.died.push(e.villager);
    if (e.type === 'recovered') news.recovered.push(e.villager);
    if (e.type === 'fell') news.fell.push(e.villager);
    if (e.type === 'critical') news.critical.push(e.villager);
  }
  news.marks = s.people.filter(v => v.mark && v.quiet === 0 && alive(v) && !ill(v)).map(v => v.id);
  s.news = news;
  s.orders = []; s.pins = [];
  for (const v of s.people) { v.tended = false; v.fever = false; }
  for (const h of HOUSEHOLDS) s.households[h].fed = false;
  const left = living(s);
  if (!left || s.day >= T.days) {
    s.phase = 'over';
    s.end = {reason: left ? 'net' : 'empty', score: left, day: s.day, coopBefore};
    ev.push({type: 'end', reason: s.end.reason, score: left});
    return;
  }
  s.day += 1; s.phase = 'dawn'; s.hours = H(T.hours); s.at = 'sick';
  dawnCards(s);
  ev.push({type: 'dawn', day: s.day, cards: s.cards.slice()});
}

/* Rations each fetching household gets tonight (README 4.6 step 3, 4.9 the sharing rule). */
function share(s, works) {
  const hs = HOUSEHOLDS.filter(h => !s.households[h].fled && !s.households[h].quarantined && !s.households[h].fed &&
    fullRations(s, h) > 0);
  const wantOf = h => (works.joan ? fullRations(s, h) : Math.floor(fullRations(s, h) * T.withoutJoan));
  const got = {};
  let left = s.granary;
  const fair = list => {   // the same fraction to every household in the list, rounded down
    const need = list.reduce((n, h) => n + wantOf(h), 0);
    const f = need ? Math.min(1, left / need) : 1;
    for (const h of list) { got[h] = Math.floor(wantOf(h) * f); }
    left -= list.reduce((n, h) => n + got[h], 0);
  };
  const total = hs.reduce((n, h) => n + wantOf(h), 0);
  if (total <= left || !s.sharing || s.sharing === 'equal') fair(hs);
  else {
    const first = s.sharing === 'sick' ? hs.filter(h => members(s, h).some(v => ill(v))) :
      hs.filter(h => NAMED.some(n => n.home === h));
    fair(first);
    fair(hs.filter(h => !first.includes(h)));
  }
  s.granary = left;
  return got;
}

/* Exposure along the five routes, then the course of illness, then deaths. Returns how many tended patients recovered. */
function plague(s, r, visits, ev) {
  const P = s.people, at = v => alive(v) && !v.inSick;   // at home in the village today
  const sources = new Map();   // villager id -> Map(source id -> route)
  const touch = (t, src, route) => {
    if (t.id === src.id || !alive(t) || t.inSick) return;
    if (!sources.has(t.id)) sources.set(t.id, new Map());
    const m = sources.get(t.id);
    if (!m.has(src.id)) m.set(src.id, route);
  };
  const out = h => !s.households[h].quarantined;

  // 1. household: the ill and incubating at home, and unburied bodies at home, expose everyone at home
  for (const h of HOUSEHOLDS) {
    const home = members(s, h).filter(at);
    for (const src of members(s, h)) {
      if (at(src) && carries(src)) for (const t of home) touch(t, src, 'home');
      if (body(src) && !src.inSick) for (const t of home) touch(t, src, 'body');
    }
  }
  // 2. crowded places: the Well (one adult from each household that is out, chosen by the seed) and helpers at a household
  const well = [];
  for (const h of HOUSEHOLDS) {
    if (!out(h) || s.households[h].fled) continue;
    // a named villager whose role works is at work, not at the Well (README 4.1)
    const can = members(s, h).filter(v => at(v) && v.adult && v.state !== 'critical' && !(v.named && roleWorks(s, v.named)));
    if (can.length) well.push(r.pick(can));
  }
  for (const a of well) for (const b of well) if (carries(b)) touch(a, b, 'well');
  for (const {v, place} of visits) {
    const hp = P[v];
    const there = place === 'sick' ? P.filter(x => alive(x) && x.inSick) : members(s, place).filter(at);
    for (const x of there) {
      if (carries(x)) touch(hp, x, 'helped');
      if (carries(hp)) touch(x, hp, 'helper');
    }
  }
  // 3. gatherings: Mass, for every household not quarantined
  if (s.day === T.massDay && !s.massCancelled) {
    const flock = P.filter(v => at(v) && out(v.home) && v.state !== 'critical');
    for (const a of flock) for (const b of flock) if (carries(b)) touch(a, b, 'mass');
    ev.push({type: 'mass', villagers: flock.length});
  }
  // 4. caregiving: kin in another household nurse the ill at home
  for (const [a, b] of kinPairs(P)) {
    for (const [nurse, patient] of [[P[a], P[b]], [P[b], P[a]]]) {
      if (at(nurse) && out(nurse.home) && nurse.state !== 'critical' && at(patient) && ill(patient)) touch(nurse, patient, 'nursed');
    }
  }
  // (5. unburied dead: counted with the household above)

  // apply exposure: healthy and incubating villagers gain it (so a mark never gives away who is incubating)
  const newly = new Set();
  for (const v of P) {
    if (!alive(v) || ill(v) || v.state === 'recovered') continue;
    const m = sources.get(v.id);
    if (m && m.size) {
      const per = s.households[v.home].hunger > 0 ? T.exposure.hungry : T.exposure.perContact;
      v.exposure += m.size * per; v.quiet = 0; v.mark = [...m.values()][0];
      if (v.state === 'healthy' && v.exposure >= v.threshold) { v.state = 'incubating'; v.stage = 0; newly.add(v.id); }
    } else if (v.exposure > 0 || v.mark) {
      v.quiet += 1;
      if (v.quiet >= T.clearAfter) { v.exposure = 0; v.mark = null; v.quiet = 0; }
    }
  }

  // the course of illness
  let recoveredTended = 0;
  const deaths = [];
  for (const v of P) {
    if (!alive(v) || newly.has(v.id)) continue;
    if (v.state === 'incubating') {
      v.stage += 1;
      if (v.stage >= T.incubating) {
        Object.assign(v, {state: 'sick', stage: 0, exposure: 0, mark: null, quiet: 0});
        ev.push({type: 'fell', villager: v.id});
      }
    } else if (v.state === 'sick') {
      if (v.tended) {
        if (s.households[v.home].hunger < 2) {   // tending does not make a Starving household's sick recover
          Object.assign(v, {state: 'recovered', stage: 0, inSick: false});
          recoveredTended += 1;
          ev.push({type: 'recovered', villager: v.id});
        }
      } else {
        v.stage += 1;
        if (v.stage >= T.untended) { v.state = 'critical'; v.stage = 0; ev.push({type: 'critical', villager: v.id}); }
      }
    } else if (v.state === 'critical') {
      if (v.tended) { v.state = 'sick'; v.stage = 0; ev.push({type: 'eased', villager: v.id}); }
      else deaths.push(v);
    }
  }
  for (const v of deaths) {
    Object.assign(v, {state: 'dead', diedDay: s.day, buried: false, exposure: 0, mark: null});
    ev.push({type: 'died', villager: v.id});
  }
  // grief: a named villager does not work the day after someone in their household or close kin dies
  const kin = kinPairs(P);
  for (const d of deaths) {
    for (const n of P.filter(x => x.named && alive(x) && x.id !== d.id)) {
      const close = n.home === d.home || kin.some(([a, b]) => (a === n.id && b === d.id) || (b === n.id && a === d.id));
      if (close) n.griefDay = s.day + 1;
    }
  }
  return recoveredTended;
}
