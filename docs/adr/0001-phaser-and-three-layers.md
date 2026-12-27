# 1. Phaser 4 for the Doomsday Book game, in three layers

Date: 2026-12-12. Status: accepted (the author, in the [Doomsday village redesign](../../plans/doomsday-village/map.md) map).

## Context

The game engine (`games/engine/`) wraps KAPLAY 3001.0.19 (69 KB gzipped). It suits small canvas games with a few labels, and every game so far is one. The redesigned Doomsday Book game, *The Weight of the Living*, is a turn-based management game with a village map, 24 villagers, a dawn report, an action budget and resources: far more text, lists and panels. [The engine-fit research](../../plans/doomsday-village/research/engine-fit.md) found KAPLAY's text and layout too thin for that. The author judged that part of the trouble came from design rather than engine choice, and asked for a layered structure.

## Decision

- The Doomsday Book game uses **Phaser 4** (MIT, vendored as a plain ES module like KAPLAY). Dune, Forever War and Neuromancer stay on KAPLAY; moving them is a separate decision.
- **Update, 2026-12-19:** Forever War (*Long Tour*) moved to Phaser 4 in the same three layers, as a first step towards moving every game off KAPLAY (the author, in the wayfinder map [Long Tour on Phaser](https://github.com/factor5/nova-archive/issues/129); `games/forever-war/README.md` section 10). Dune and Neuromancer stay on KAPLAY for now.
- **Update, 2026-12-23:** Dune (*Spice Run*) moved to Phaser 4 in the same three layers, step two of moving every game off KAPLAY (the author, in the wayfinder map [Spice Run on Phaser](https://github.com/factor5/nova-archive/issues/207); `games/dune/README.md` section 12). Neuromancer stays on KAPLAY.
- **Update, 2026-12-26:** Neuromancer (*Icebreaker*), the last game on KAPLAY, will move to Phaser 4 in the same three layers, and KAPLAY then leaves the repo (decided with the author, not built yet; `games/neuromancer/README.md` section 10). The `renderer` field stays and becomes required, because the author may want another engine later for games closer to 3D (`games/engine/README.md`, "One renderer, room for another").
- **Update, 2026-12-26 (built):** *Icebreaker* runs on Phaser 4; no shipped game is on KAPLAY any more. KAPLAY itself goes in the next step, after the author's phone playtest.
- **Update, 2026-12-27:** KAPLAY has left the repo. Phaser is the only renderer, `renderer` is required in every `game.json`, and repo check DI-24 fails a game that names none or an unknown one.
- The game is split into **three layers**:
  - **Presentation** (Phaser): rendering, animation, input, cameras, audio.
  - **Domain and simulation**: rules, entities, turns. Plain JS that imports nothing from Phaser, the page or the engine, roughly `GameState + GameAction -> new GameState + Events`.
  - **Infrastructure**: save and load, settings, persistence, platform services (the engine shell and the host).
- A repo check keeps Phaser out of the simulation, and the simulation's rules are tested in Node (`node --test`), independently of any browser.
- The engine size limit (~250 KB) is raised for Phaser (1.56 MB minified, 411 KB gzipped for 4.3.0): it loads only when the game opens, and the service worker caches it.

## Consequences

- The simulation can be tested without a browser, and the renderer could be replaced later without rewriting the rules.
- The engine hosted two renderers until the other games had moved (2026-12-27); it now hosts one.
- The first open of a game downloads about 6 times more engine code than on KAPLAY.
- How Phaser fits the shell is worked out in [Phaser inside the engine](../../plans/doomsday-village/15-phaser-in-the-engine.md) before the build.
