/* The plague (README 4.3, 9.1): a villager in the Sick-house leaves the household route; quarantine stops the household's role,
   the Well and work; the course of illness follows tending by rule. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, T, SEEDS, dayOf, change, endDay, play} from './helpers.js';

/* A day-1 state whose only carrier is one Sick villager in a household of several, everyone else healthy and unmarked. */
function oneSick(seed) {
  const s = dayOf(seed);
  return change(s, c => {
    for (const v of c.people) if (v.state !== 'sick') Object.assign(v, {state: 'healthy', threshold: T.threshold[1]});
  });
}
const sickOf = s => s.people.find(v => v.state === 'sick');
const housemates = (s, v) => s.people.filter(x => x.home === v.home && x.id !== v.id);

test('the sick expose everyone at home', () => {
  const s = oneSick(SEEDS[0]), v = sickOf(s);
  const after = endDay(s).state;
  for (const m of housemates(s, v)) assert.equal(after.people[m.id].mark, 'home');
});

test('a villager in the Sick-house leaves the household route', () => {
  let s = oneSick(SEEDS[0]);
  const v = sickOf(s);
  s = change(s, c => { c.at = v.home; });
  s = play(s, {type: 'move', villager: v.id}).state;
  const after = endDay(s).state;
  for (const m of housemates(s, v)) assert.notEqual(after.people[m.id].mark, 'home');
  assert.equal(after.people[v.id].inSick, true);
});

test('a quarantined household goes nowhere: no Well, no work, and its role stops', () => {
  for (const seed of SEEDS.slice(0, 20)) {
    let s = dayOf(seed);
    s = change(s, c => { c.at = 'bakery'; });
    const q = play(s, {type: 'quarantine', household: 'bakery'}).state;
    assert.equal(S.roleWorks(q, 'joan'), false);
    assert.equal(S.want(q, 'east'), Math.floor(S.members(q, 'east').filter(S.alive).length * T.withoutJoan));
    const {events} = endDay(q);
    const wellFromBakery = events.some(e => e.type === 'fed' && e.household === 'bakery');
    assert.equal(wellFromBakery, false, 'a quarantined household fetches no rations');
    const after = endDay(q).state;
    for (const m of S.members(after, 'bakery')) assert.notEqual(m.mark, 'well');
    // a helper from a quarantined household cannot be ordered
    assert.equal(S.why(q, {type: 'order', kind: 'carry', target: 'east', from: 'bakery'}), 'hands');
  }
});

test('a named villager at work is never the one sent to the Well', () => {
  let wellMarks = 0;
  for (const seed of SEEDS) {
    const s = oneSick(seed);
    const working = S.NAMED.map(n => n.id).filter(id => S.roleWorks(s, id)).map(id => S.named(s, id).id);
    const after = endDay(s).state;
    wellMarks += after.people.filter(v => v.mark === 'well').length;
    for (const id of working) assert.notEqual(after.people[id].mark, 'well', `seed ${seed}`);
  }
  assert.ok(wellMarks > 0, 'the Well route was exercised');
});

test('Sick turns Critical after the untended dusks, and Critical untended dies', () => {
  let s = oneSick(SEEDS[1]);
  const v = sickOf(s);
  for (let i = 0; i < T.untended; i++) s = endDay(s).state;
  assert.equal(s.people[v.id].state, 'critical');
  s = endDay(s).state;
  assert.equal(s.people[v.id].state, 'dead');
});

test('a tended Sick villager recovers at that dusk, a tended Critical one goes back to Sick', () => {
  let s = oneSick(SEEDS[2]);
  const v = sickOf(s);
  s = change(s, c => { c.at = v.home; });
  const tended = endDay(play(s, {type: 'tend', villager: v.id}).state).state;
  assert.equal(tended.people[v.id].state, 'recovered');
  const crit = change(s, c => { c.people[v.id].state = 'critical'; });
  const eased = endDay(play(crit, {type: 'tend', villager: v.id}).state).state;
  assert.equal(eased.people[v.id].state, 'sick');
});

test('tending a Starving household\'s sick holds them but does not make them recover', () => {
  let s = oneSick(SEEDS[3]);
  const v = sickOf(s);
  // quarantined, so it gets no rations tonight and is still Starving when the plague moves (README 4.6)
  s = change(s, c => { c.at = v.home; c.households[v.home].hunger = 2; c.households[v.home].quarantined = true; c.people[v.id].stage = T.untended - 1; });
  const after = endDay(play(s, {type: 'tend', villager: v.id}).state).state;
  assert.equal(after.people[v.id].state, 'sick');
  assert.equal(after.people[v.id].stage, T.untended - 1, 'the untended dusks do not count up');
});

test('exposure reaching the hidden threshold makes a villager Incubating, and Incubating ends in Sick', () => {
  let s = oneSick(SEEDS[4]);
  const v = sickOf(s), m = housemates(s, v)[0];
  s = change(s, c => { c.people[m.id].threshold = T.threshold[0]; c.at = v.home; });
  s = play(s, {type: 'move', villager: v.id}).state;   // so the Sick villager does not die or keep exposing
  const after = endDay(change(s, c => { c.people[v.id].inSick = false; })).state;
  assert.equal(after.people[m.id].state, 'incubating');
  let t = after;
  for (let i = 0; i < T.incubating; i++) t = endDay(t).state;
  assert.equal(t.people[m.id].state, 'sick');
});

test('exposure and its mark clear after dusks with no contact', () => {
  let s = oneSick(SEEDS[5]);
  const v = sickOf(s), m = housemates(s, v)[0];
  s = endDay(s).state;
  assert.ok(s.people[m.id].mark);
  s = change(s, c => { c.people[v.id].state = 'recovered'; for (const x of c.people) if (x.state !== 'recovered' && x.id !== m.id) x.state = 'healthy'; });
  for (let i = 0; i < T.clearAfter; i++) s = endDay(s).state;
  assert.equal(s.people[m.id].mark, null);
  assert.equal(s.people[m.id].exposure, 0);
});

test('Examine catches incubation only on the last day before symptoms', () => {
  let s = oneSick(SEEDS[6]);
  const h = S.HOUSEHOLDS.find(x => x !== sickOf(s).home && S.members(s, x).length > 1);
  const m = S.members(s, h)[0];
  const early = change(s, c => { c.at = h; c.people[m.id].state = 'incubating'; c.people[m.id].stage = 0; });
  const last = change(early, c => { c.people[m.id].stage = T.incubating - 1; });
  if (T.incubating > 1) assert.deepEqual(play(early, {type: 'examine', household: h}).events[0].found, []);
  assert.deepEqual(play(last, {type: 'examine', household: h}).events[0].found, [m.id]);
});
