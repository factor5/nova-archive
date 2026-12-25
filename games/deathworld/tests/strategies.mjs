/* Deadly Zone: plays fixed strategies over many seeds and prints how each does (README section 7). Run by hand after a tuning
   change, never a test and never served:   node games/deathworld/tests/strategies.mjs [seeds]
   No fixed strategy should always win. "Careful" is a simple thinking player, to show that a run can be won by restraint:
   it reads only what a player can see (never anger). */
import * as S from '../sim/index.js';

const T = S.tuning;
const N = Number(process.argv[2]) || 60;
const all = (s, order) => s.gates.flatMap((g, i) => (g.next || g.order) === order ? [] : [{type: 'order', gate: i, order}]);
const worst = s => s.gates.reduce((b, g, i) => g.wall < s.gates[b].wall ? i : b, 0);
const fixed = order => ({plan: s => all(s, order), react: () => []});

/* For each gate: burn vines once they have touched the wall and no pale animal is in sight there, sirens for a red crowd while there is power, Guard otherwise; guns only
   where the wall is broken and Guard does nothing. */
function careful(s) {
  return s.gates.flatMap((g, i) => {
    const red = s.creatures.filter(c => c.gate === i && c.attacker && c.mode !== 'leave'), near = red.filter(c => S.seen(s, c));
    const pale = s.creatures.some(c => c.gate === i && !c.attacker && c.mode !== 'leave' && S.seen(s, c));
    const vine = !pale && s.vines.some(v => v.gate === i && v.touched), deaf = near.filter(c => c.traits.includes('deaf')).length;
    const want = near.length && s.power > 0 && deaf < near.length / 2 ? 'siren' : near.length && g.broken ? 'kill' : near.length ? 'guard' : vine && s.power > 0 ? 'burn' : 'guard';
    return (g.next || g.order) === want ? [] : [{type: 'order', gate: i, order: want}];
  });
}
/* The same, but guns free where nearly everything in sight is red: to see whether killing early pays (README 7). */
function bold(s) {
  const calm = careful(s).reduce((m, a) => ({...m, [a.gate]: a.order}), {});
  return s.gates.flatMap((g, i) => {
    const near = s.creatures.filter(c => c.mode !== 'leave' && S.seen(s, c) && Math.hypot(c.x - S.gateAt(i).x, c.y - S.gateAt(i).y) < T.range.lit);
    const pale = near.filter(c => !c.attacker).length, now = g.next || g.order;
    const want = near.length && pale === 0 ? 'kill' : calm[i] || (now === 'kill' ? 'guard' : now);
    return now === want ? [] : [{type: 'order', gate: i, order: want}];
  });
}
const STRATEGIES = {
  'Kill everywhere': fixed('kill'), 'Guard everywhere': fixed('guard'), 'Burn everywhere': fixed('burn'), 'Siren everywhere': fixed('siren'),
  'Kill, one light': {plan: s => [...all(s, 'kill'), ...[1, 2, 3].filter(i => s.gates[i].lit).map(gate => ({type: 'light', gate, on: false}))], react: () => []},
  'Siren two, Guard two': {plan: s => s.gates.flatMap((g, i) => g.order === (i % 2 ? 'guard' : 'siren') ? [] : [{type: 'order', gate: i, order: i % 2 ? 'guard' : 'siren'}]), react: () => []},
  'Kill 2 waves, then Guard': {plan: s => all(s, s.wave < 2 ? 'kill' : 'guard'), react: () => []},
  'Careful': {plan: s => all(s, 'guard'), react: careful},
  'Careful, kills red crowds': {plan: s => all(s, 'guard'), react: bold},
};

export function play(seed, {plan, react}) {
  let s = S.newRun(seed);
  const act = list => { for (const a of list) if (S.canDo(s, a)) s = S.step(s, a).state; };
  for (let n = 0; !s.end && n < 60 * 60 * 30; n++) {
    if (s.phase === 'between') { act([{type: 'repair', gate: worst(s)}, ...plan(s), {type: 'start'}]); }
    else if (n % 15 === 0) act(react(s));
    if (!s.end) s = S.step(s, {type: 'tick'}).state;
  }
  return s;
}

const pad = (v, n) => String(v).padStart(n);
console.log(`${'strategy'.padEnd(26)}   won  people  minutes  wave  anger by wave`);
for (const [name, st] of Object.entries(STRATEGIES)) {
  const runs = Array.from({length: N}, (_, i) => play(1000 + i * 7919, st)), avg = f => runs.reduce((a, r) => a + f(r), 0) / N;
  const anger = Array.from({length: S.WAVES}, (_, w) => { const l = runs.filter(r => r.history[w]); return l.length ? (l.reduce((a, r) => a + r.history[w].anger, 0) / l.length).toFixed(2) : '  - '; });
  console.log(name.padEnd(26), pad(Math.round(avg(r => r.end.won ? 100 : 0)) + '%', 5), pad(avg(r => r.people).toFixed(0), 7), pad((avg(r => r.t) / 60).toFixed(1), 8),
    pad(avg(r => r.history.length).toFixed(1), 5), ' ' + anger.join(' '));
}
