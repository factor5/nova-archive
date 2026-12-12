# The three layers

Type: grilling
Status: resolved
Blocked by: 15

## Question

What exactly goes in each layer, and what is the contract between them? Settle the simulation's shape (the source suggests `GameState + GameAction -> new GameState + Events`, with Village, Villager, Location, Resources, DailyBudget), how the scenes read state and send actions, how events drive animation and sound, what infrastructure the game needs from the engine and host (save and load of a run, settings, seeds for tests via `window.__gameTest`), and what the repo check enforces. Also put to the author, from [Phaser inside the engine](15-phaser-in-the-engine.md): the engine owning the Phaser instance with a `renderer` field in `game.json`, Play again restarting scenes, and the official Phaser build versus a one-off custom build (409 KB versus 225 KB gzipped).

## Answer (2026-12-12)

The author accepted every recommendation over two rounds ("all yes" to each).

**Engine and Phaser**
- The engine owns Phaser. A game opts in with `"renderer": "phaser"` in `game.json`; games without it stay on KAPLAY. The engine creates the Phaser game (sizing for high-density screens, camera zoom to the 360-unit world, `noAudio`) and calls `start(game, {Phaser, seed, settings, audio, onScore, onGameOver, test, …})`; the game adds its own scenes, as KAPLAY games get `k` today.
- Play again keeps the one Phaser instance and restarts its scenes with a fresh simulation state; closing the game destroys Phaser once.
- The official Phaser build (409 KB gzipped) for the first build; a custom build (225 KB) is revisited once the screens and the modules in use settle.
- Vendored as `games/engine/vendor/phaser-4.3.0.mjs` (4.3.0 is the first to remove its window listeners on destroy); an upgrade is its own PR.
- Pause stops all Phaser scenes from updating; resume restarts them. The test hook's `speed` multiplies Phaser's clock (tweens and timers). Neither touches the simulation.

**Domain and simulation (`sim/`)**
- One pure function, `step(state, action) → {state, events}`, plus `newRun(seed, settings) → state`. State is plain data (objects, arrays, numbers, strings; no classes, no functions); every step returns a new state.
- Randomness: the simulation's own seeded generator, its position kept in the state, started from the engine's run seed; never `Math.random`. The same seed and actions always give the same run.
- Pure query helpers exported from `sim/` (such as `canDo(state, action)`, `cost(state, action)`) let scenes preview without repeating a rule.
- An action the rules don't allow makes `step` throw: the scenes check `canDo` first, so it is a bug.
- No words: events and state carry ids and numbers (`{type: "died", villager: 7}`), never sentences. Tuning numbers live in `sim/tuning.js`.

**Presentation (`scenes/`)**
- Scenes never work out rules: they draw the current state, play a step's events in order (animation, sound, vibration) and turn taps into actions. Animation time exists only here; the simulation has no clock.
- All player-facing text lives in `scenes/text.js`; its wording belongs to [Plot moments and in-game text](12-plot-and-text.md).
- Taps are ignored while a step's events play. Whether a tap should skip the playback is a playtest question for the author.

**Glue (`game.js`)**
- The only file that knows all three layers: it holds the current state, sends actions to `step`, hands events to the scenes, and reports score and game over to the engine.

**Infrastructure**
- The first build uses only what the engine gives every game: settings, sound and vibration preferences, best score, the test hook. Save and resume stays in the map's fog until a day's length is known; plain-data state keeps it cheap to add.
- Test hook: `window.__gameState()` returns the simulation state as is, plus the phase; `window.__gameTest.game.state` starts a run from a given state (a browser test can begin on day 6).

**Checks and tests**
- Repo check on `sim/`: imports only from `sim/`; no `window`, `document`, `Math.random` or `Date.now`. The layering check (DI-17) is fixed to catch double-quoted imports too.
- Simulation tests in `games/doomsday-book/tests/sim/*.test.js`, run with `node --test` (Node from `.nvmrc`); `tools/check.sh` (fast and full) and CI run them whenever anything under `games/doomsday-book/` changes. Rules and logic only, never tuning values.
