# Tests for the first build

Type: grilling
Status: claimed (wayfinder-doomsday-village-19-tests-for-the-first-build)
Blocked by: 18

## Question

Which tests does the first build need (`games/README.md` 9.1, wiring and logic only, never tuning)? Which rules get Node simulation tests in `games/doomsday-book/tests/sim/` (for example: a refusal is known at once, quarantine stops a role, the net opens after day 8's dusk, the same seed and actions give the same run); which browser scenarios cover the shell and the screen (dawn to day to dusk to the next dawn, the HTML panel's actions reaching the simulation, the reckoning then the engine screen, reduced motion); and how the browser tests start a run on a given day through `window.__gameTest`. Replaces the map's fog patch on tests, now that the state model and the screen are known.
