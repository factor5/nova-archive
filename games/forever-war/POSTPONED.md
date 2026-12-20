# Long Tour: postponed ideas

Ideas the author put off rather than dropped. Each one waits for its **return trigger**. When a trigger comes, the agent lists the ideas waiting on it, and the author decides for each one: keep waiting, drop it, or start on it now. Nothing leaves this list without the author's answer, and nothing on it is built without one (`games/README.md`, "Postponed ideas").

Return triggers:

- **Next playtest**: looked at after any playtest of the game.
- **After playtest 2**: the scope rule moment (`games/README.md` 9.3).
- **When <ticket> is decided**: looked at when that decision is made.

Any option turned down "for later" during a Q&A or a wayfinder ticket is added here in the same commit. A dropped idea moves to **Dropped** with the date and the author's reason; it is never deleted.

## Waiting

| Idea | From | Why it waits | Return trigger |
|---|---|---|---|
| Read the movement keys by position (`e.code`), so WASD also works on keyboard layouts other than US English | [Joystick and keyboard under the engine's Phaser config](https://github.com/factor5/nova-archive/issues/138) | The Phaser port changes nothing about how the game plays: keys are read by name (`e.key`), as KAPLAY does today | Next playtest |
| Glow on shots (Phaser's richer drawing) | [How far the look may change in the port](https://github.com/factor5/nova-archive/issues/139) | The first Phaser build keeps today's look ("same look", author, 2026-12-19), so the playtest before release compares like with like | Next playtest |
| A burst when an enemy dies | [How far the look may change in the port](https://github.com/factor5/nova-archive/issues/139) | The first Phaser build keeps today's look ("same look", author, 2026-12-19), so the playtest before release compares like with like | Next playtest |
| Trails behind moving things (shots, enemies) | [How far the look may change in the port](https://github.com/factor5/nova-archive/issues/139) | The first Phaser build keeps today's look ("same look", author, 2026-12-19), so the playtest before release compares like with like | Next playtest |
| Enemy pressure: a shorter weapon range and enemies that come from all sides at once and close in | [Strikes Q&A](README.md#48-strikes-decided-and-built-2026-12-19) | The author chose strikes as the first way to make the player move (2026-12-19); the others come back after that playtest | Next playtest |
| Pickups: kills drop something the player flies over to collect | [Strikes Q&A](README.md#48-strikes-decided-and-built-2026-12-19) | The author chose strikes as the first way to make the player move (2026-12-19); the others come back after that playtest | Next playtest |
| A weapon tied to movement: fires, or fires better, only while the player moves (still aiming by itself) | [Strikes Q&A](README.md#48-strikes-decided-and-built-2026-12-19) | The author chose strikes as the first way to make the player move (2026-12-19); the others come back after that playtest | Next playtest |
| Score from play: what the player does in a tour adds to the years (kills, time out of strikes) | [Strikes Q&A](README.md#48-strikes-decided-and-built-2026-12-19) | The author chose strikes as the first way to make the player move (2026-12-19); the others come back after that playtest | Next playtest |
| Strikes that hurt enemies too, so the player can lure enemies into them | [Strikes Q&A](README.md#48-strikes-decided-and-built-2026-12-19) | The author chose strikes as the first way to make the player move (2026-12-19); the others come back after that playtest | Next playtest |
| Pictures of the ships on the Settings buttons, instead of their names only | [The player's ship Q&A](README.md#410-the-players-ship-decided-2026-12-19-to-2026-12-20), Q16 | The shared settings panel has text buttons only; a picture needs an engine change, bigger than the ship work (author, 2026-12-20) | When the settings panel discussion is decided (`../README.md` 4.8), or the author's playtest of the Ship row finds the names hard to tell apart |
| The gun visibly dead in a stasis tour: grey barrel, a small cross (visual idea 45) | [The player's ship Q&A](README.md#410-the-players-ship-decided-2026-12-19-to-2026-12-20), Q11 | The author kept the ship unchanged in stasis for the first ship build (2026-12-19) | Next playtest |

## Dropped

| Idea | From | Dropped | Reason |
|---|---|---|---|
