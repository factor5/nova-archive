/* Builds a starting state for a browser scenario by replaying the real simulation (README 9.3), never by hand:
     node games/doomsday-book/tests/start-state.mjs <seed> <days> [medicine=N]
   plays End day <days> times from a fresh run with that seed (answering any card with its first choice) and prints the state
   at that dawn as JSON. A named change (medicine=0) is made on the last day played, before its dusk, so whatever the change
   brings about at dawn (the steward's chest) comes from the rules. The steps pass the result as window.__gameTest.game.state. */
import * as S from '../sim/index.js';

const [seed, days, ...changes] = process.argv.slice(2);
const named = Object.fromEntries(changes.map(c => c.split('=')).map(([k, v]) => [k, +v]));
let s = S.newRun(+seed);
const answer = () => {
  while (s.cards.length) {
    const card = s.cards[0];
    s = S.step(s, {type: 'answer', card, choice: S.CARDS[card].find(c => S.canDo(s, {type: 'answer', card, choice: c}))}).state;
  }
};
for (let d = 0; d < +days; d++) {
  answer();
  s = S.step(s, {type: 'startDay'}).state;
  if (d === +days - 1 && 'medicine' in named) s = {...s, medicine: named.medicine};
  s = S.step(s, {type: 'endDay'}).state;
  if (s.end) throw new Error(`the run ended on day ${s.end.day}; pick another seed`);
}
process.stdout.write(JSON.stringify(s));
