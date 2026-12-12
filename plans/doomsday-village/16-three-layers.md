# The three layers

Type: grilling
Status: claimed (wayfinder-doomsday-village-16-three-layers)
Blocked by: 15

## Question

What exactly goes in each layer, and what is the contract between them? Settle the simulation's shape (the source suggests `GameState + GameAction -> new GameState + Events`, with Village, Villager, Location, Resources, DailyBudget), how the scenes read state and send actions, how events drive animation and sound, what infrastructure the game needs from the engine and host (save and load of a run, settings, seeds for tests via `window.__gameTest`), and what the repo check enforces. Also put to the author, from [Phaser inside the engine](15-phaser-in-the-engine.md): the engine owning the Phaser instance with a `renderer` field in `game.json`, Play again restarting scenes, and the official Phaser build versus a one-off custom build (409 KB versus 225 KB gzipped).
