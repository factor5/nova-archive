/* Shared helpers for Deadly Zone's simulation tests (README section 7). States are made by the real simulation, then given small
   named changes. Tests read numbers from sim/tuning.js and never state one. */
import * as S from '../../sim/index.js';

export {S};
export const T = S.tuning;
export const SEEDS = Array.from({length: 12}, (_, i) => 1000 + i * 7919);

export const change = (s, fn) => { const c = structuredClone(s); fn(c); return c; };
export function play(s, ...actions) {
  const events = [];
  for (const a of actions) { const r = S.step(s, a); s = r.state; events.push(...r.events); }
  return {state: s, events};
}
/* Ticks until pred(state, events) holds, the run ends or the time runs out. */
export function until(s, pred, seconds = 120) {
  const events = [];
  for (let i = 0; i < seconds / S.TICK && !s.end && !pred(s, events); i++) { const r = S.step(s, {type: 'tick'}); s = r.state; events.push(...r.events); }
  return {state: s, events};
}
export const orders = (s, ...list) => play(s, ...list.map((order, gate) => ({type: 'order', gate, order}))).state;
export const all = (s, o) => orders(s, o, o, o, o);

/* A wave under way that holds only what is given: put(state) fills it, `late` keeps the wave from ending at once. */
export function field(seed, order, put, {late = true} = {}) {
  const s = play(all(S.newRun(seed), order), {type: 'start'}).state;
  return change(s, c => { c.coming = late ? [{kind: 'swarm', side: 2, at: 1e6, attacker: false, traits: [], i: 0, n: 1}] : []; put(c); });
}
export function creature(kind, gate, attacker, dist, o = {}) {
  const p = S.outside(gate, dist, 0);
  return {id: 900 + Math.round(dist) + gate * 200, kind, side: gate, gate, attacker, innocent: !attacker, traits: [], lane: 0, x: p.x, y: p.y, hp: T[kind].hp, fear: 0,
    mode: 'come', wait: 0, age: 0, ...o};
}
export const vine = (gate, attacker, reach, o = {}) => ({id: 800 + gate, kind: 'vines', gate, attacker, innocent: true, traits: [], lane: 0, reach, lost: 0, touched: false, age: 0, fear: 0, ...o});
/* A whole wave with every gate on one order, from a fresh run. */
export function wave(s, order) { return until(play(all(s, order), {type: 'start'}).state, x => x.phase === 'between'); }
