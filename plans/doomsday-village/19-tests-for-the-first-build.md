# Tests for the first build

Type: grilling
Status: resolved
Blocked by: 18

## Question

Which tests does the first build need (`games/README.md` 9.1, wiring and logic only, never tuning)? Which rules get Node simulation tests in `games/doomsday-book/tests/sim/` (for example: a refusal is known at once, quarantine stops a role, the net opens after day 8's dusk, the same seed and actions give the same run); which browser scenarios cover the shell and the screen (dawn to day to dusk to the next dawn, the HTML panel's actions reaching the simulation, the reckoning then the engine screen, reduced motion); and how the browser tests start a run on a given day through `window.__gameTest`. Replaces the map's fog patch on tests, now that the state model and the screen are known.

## Answer (2026-12-13)

The author accepted every recommendation in one round ("all yes"). Facts behind them: the old scenarios are GM-93 to GM-100, the highest id in use; the engine reads `window.__gameTest` once at page load, so a starting state must exist before the game opens; every browser scenario already runs with reduced motion (`tests/README.md`).

**Node simulation tests** (`games/doomsday-book/tests/sim/`, one file per rule area; rules and logic only):
- Actions and time: no action starts without the hours to finish it; spent hours stay spent; a disallowed action makes `step` throw, and `canDo` agrees with `step`.
- Plague: a villager in the Sick-house leaves the household route; quarantine stops the household's role, the Well and work.
- Resources: a refusal is known at once; half rations without Joan.
- Resilience: an unburied body costs cooperation per dusk; the least willing household flees at low cooperation.
- Dilemmas: each card at most once, and only on its condition.
- Dusk: the decided order.
- End of a run: the net opens after day 8's dusk; the run ends early only when the village is empty; the score counts Sick and Critical, never the fled.
- Run start: one visible Sick and 1 or 2 hidden Incubating, in other households.

**Invariants over many seeds.** About 50 fixed seeds played by a simple scripted player, checked after every step: villagers always add up to 24; the dead stay dead; `step` never changes the state it was given; the state round-trips through JSON unchanged; the same seed and actions give the same run.

**No numbers in tests.** A test reads what it needs from `sim/tuning.js` (for example "Tend's cost minus half an hour") and never states a tuning number, so a playtest change breaks nothing.

**Every word exists.** A Node test checks that `scenes/text.js` has wording for every action type, event type and end reason the simulation exports.

**Browser scenarios** (`doomsday-book.feature`, new ids from GM-101):
1. `@smoke` Fixed seed: dawn planning, Start the day, one panel action, End day, dusk, the next dawn.
2. A panel tap reaches the simulation: Tend lowers hours and medicine and marks the patient tended.
3. `@smoke` Start on day 8, End day: the reckoning, then the engine screen with the score as "Living"; the best score is kept.
4. A dilemma card shows in the dawn panel and the chosen answer reaches the simulation.
5. `@mobile` Turning the phone keeps the run, with the panel below the map in portrait and beside it in landscape.
6. Motion on, once: motion allowed and the test hook's speed high, dawn to the next dawn arrives (a transition that never ends would stall the day); plus a check that reduced motion skips the title cards.
7. One scenario taps a place on the Phaser map through a test hook that gives that place's screen point; every other scenario uses the panel's data attributes.
8. `@manual` Playtest on the phone.

**The engine's layer** is tested inside a Doomsday scenario (pause hides the panel, resume shows it). It moves to the shell's feature once a second game uses the layer. Turned down: a test-only game to cover it now.

**Starting on a given day.** A starting state is built by replaying actions with the real simulation (a seed, then "End day" seven times) before the page loads, then given small named changes ("medicine is 0"). Never a hand-written JSON state, which would drift as the state's shape changes.

**Old ids.** GM-93 to GM-100 join the retired list in `games/README.md` 9.1 in the build PR that removes them.
