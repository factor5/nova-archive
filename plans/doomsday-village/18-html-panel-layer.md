# The HTML panel layer

Type: grilling
Status: resolved
Blocked by: 10

## Question

[The phone screen](10-phone-screen.md) puts the panel and the work-order picker in HTML over the Phaser map. How is that layer built so it keeps the house rules? Who owns the panel's element (the game, or a small engine-owned layer any game could use); how it sits under the engine's pause panel and game-over screen and hides on pause; how it follows the canvas on resize and rotation (the prototype positioned it from the camera zoom); where its code lives among the three layers (presentation beside `scenes/`, words still from `scenes/text.js`, actions still through `game.js` to `step`); whether layering check DI-17 and the `sim/` check need changes; and how browser tests reach its buttons. [Phaser inside the engine](15-phaser-in-the-engine.md) found Phaser's own `DOMElement` unfit and a plain DOM layer simpler.

## Answer (2026-12-13)

The author accepted every recommendation in one round ("all yes"). Facts behind them, from `games/engine/shell.js` and `shell.css`: the stage (`.gstage`) holds the canvas and the engine's panel (`#gPanel`), which shows start, pause, settings and game over and hides only in play; the engine acts on any click on a `data-g` element and reads Escape, P and M on the whole page; DI-17 checks imports only.

- **The engine owns the layer.** It adds one empty element to the stage, between the canvas and its own panel, passes it to `start` as `layer`, and removes it on close. Any game may fill it; the game never touches the shell's other elements. Turned down: the game making and inserting its own element.
- **Shown only in play.** On start, pause, settings and game over the layer is hidden and cannot be focused or tapped (the reverse of the engine panel's rule). Being under the engine panel, it never paints over the pause or game-over screen. The reckoning, a Phaser scene before game over, is unaffected.
- **The HTML decides the layout.** The game's CSS splits the layer into an empty map area and the panel: map on top in portrait, side by side in landscape. The map area lets taps through to the canvas; on every resize Phaser's camera fits the 360-unit world into that area's box. Turned down: placing the HTML from the camera zoom, as the prototype did.
- **Code in the presentation layer.** `scenes/panel.js` redraws the panel from the state after each step, keeping its scroll position; every word comes from `scenes/text.js`, escaped; a tap sends an action through the same callback as the Phaser scenes, then `game.js`, then `step`; the panel is inert while a step's events play, as the map is. Its styles go in the game's `frame.css`. It never uses `data-g`, which the engine reserves.
- **No check changes.** DI-17 needs none (the layer adds no imports); the `sim/` check already keeps the DOM out of the simulation; no new check limits `document` to `scenes/`.
- **Browser tests click by action.** Every panel button carries the action it sends as stable data attributes (`data-act="tend" data-villager="7"`), so a wording change after a playtest breaks no test. Taps on the Phaser map are left to [Tests for the first build](19-tests-for-the-first-build.md).

The engine README and `games/README.md` gain the `layer` in the contract with the build.
