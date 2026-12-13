/* Shared helpers for the simulation tests (README 9.1). States are always made by the real simulation, then given small named
   changes; never hand-written. Tests read numbers from sim/tuning.js and never state one. */
import * as S from '../../sim/index.js';

export {S};
export const T = S.tuning;
export const SEEDS = Array.from({length: 50}, (_, i) => 1000 + i * 7919);
export const PLENTY = 1e6;   // more rations than any run could eat

/* Apply actions in order, returning the last state and all events. */
export function play(s, ...actions) {
  const events = [];
  for (const a of actions) { const r = S.step(s, a); s = r.state; events.push(...r.events); }
  return {state: s, events};
}

/* Answer any dilemma card with its first allowed choice. */
export function clearCards(s) {
  while (s.cards.length) {
    const card = s.cards[0];
    const choice = S.CARDS[card].find(c => S.canDo(s, {type: 'answer', card, choice: c}));
    s = S.step(s, {type: 'answer', card, choice}).state;
  }
  return s;
}

/* A fresh run, in the day of day 1. */
export const dayOf = seed => S.step(clearCards(S.newRun(seed)), {type: 'startDay'}).state;

/* End the day: from dawn or day, answering cards, until the next dawn. Returns {state, events} of the endDay step. */
export function endDay(s) {
  s = clearCards(s);
  if (s.phase === 'dawn') s = S.step(s, {type: 'startDay'}).state;
  return S.step(s, {type: 'endDay'});
}

/* A copy of a state with a named change applied by fn(copy). */
export function change(s, fn) { const c = JSON.parse(JSON.stringify(s)); fn(c); return c; }

/* Half-hours of an action's cost in tuning. */
export const half = h => Math.round(h * 2);

/* Every action shape the panel could send, with every target. */
export function allActions(s) {
  const out = [{type: 'startDay'}, {type: 'endDay'}, {type: 'cancelMass'}];
  for (const p of S.PLACES) out.push({type: 'walk', to: p.id});
  for (const h of S.HOUSEHOLDS) {
    for (const type of ['examine', 'deliver', 'quarantine', 'lift']) out.push({type, household: h});
    out.push({type: 'pin', target: {kind: 'household', id: h}});
    for (const from of S.HOUSEHOLDS) out.push({type: 'order', kind: 'carry', target: h, from});
  }
  for (const v of s.people) {
    for (const type of ['tend', 'move', 'bury']) out.push({type, villager: v.id});
    for (const from of S.HOUSEHOLDS) out.push({type: 'order', kind: 'bury', target: v.id, from});
  }
  for (const [card, choices] of Object.entries(S.CARDS)) for (const choice of choices) out.push({type: 'answer', card, choice});
  out.push({type: 'cancelOrder', index: 0});
  return out;
}
