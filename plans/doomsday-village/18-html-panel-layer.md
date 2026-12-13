# The HTML panel layer

Type: grilling
Status: claimed (wayfinder-doomsday-village-18-html-panel-layer)
Blocked by: 10

## Question

[The phone screen](10-phone-screen.md) puts the panel and the work-order picker in HTML over the Phaser map. How is that layer built so it keeps the house rules? Who owns the panel's element (the game, or a small engine-owned layer any game could use); how it sits under the engine's pause panel and game-over screen and hides on pause; how it follows the canvas on resize and rotation (the prototype positioned it from the camera zoom); where its code lives among the three layers (presentation beside `scenes/`, words still from `scenes/text.js`, actions still through `game.js` to `step`); whether layering check DI-17 and the `sim/` check need changes; and how browser tests reach its buttons. [Phaser inside the engine](15-phaser-in-the-engine.md) found Phaser's own `DOMElement` unfit and a plain DOM layer simpler.
