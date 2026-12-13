# The phone screen

Type: prototype
Status: claimed (wayfinder-doomsday-village-10-phone-screen)
Blocked by: 01, 05, 15, 16

## Question

How do 10 locations, 24 villagers, the dawn report and a day's plan fit on a phone, in portrait and landscape, by touch alone? Build a throwaway prototype of the main screen (map, a location's people, choosing an action, the hours left, and the dawn planning step with its work orders and up to 3 pins, from [Time, actions and delegation](05-time-and-actions.md)) and get the author's verdict on the phone. The prototype is built in Phaser 4 (see [Phaser inside the engine](15-phaser-in-the-engine.md)) and also settles whether lists may scroll, and which parts use Phaser's own text and containers versus HTML elements inside the game.

From [End of a run](09-end-of-run.md): the layout of the reckoning shown before the engine's game-over screen (named villagers' fates, each household's living, dead and fled counts, final cooperation, the roles left).

## Prototype

Built 2026-12-13 in Phaser 4.3.0, all canvas, no HTML inside the game. Branch [`prototype/doomsday-phone-screen`](https://github.com/factor5/nova-archive/tree/prototype/doomsday-phone-screen), file `games/doomsday-book/prototype-phone-screen.html` (self-contained, never merged). Mock data on day 3; every word is a placeholder for [Plot moments and in-game text](12-plot-and-text.md).

- **A, Map and sheet**: the village map on top (or left in landscape), a sheet below with the dawn report, orders and pins at dawn, and the chosen place's people and actions in the day. Tap a place to look; walking is its own button.
- **B, Ledger**: no map; a scrolling list of the 10 places, sorted pins first, then news at dawn, then distance. A row opens in place; each action walks there by itself and shows the walk in its cost.
- **C, Clock and place**: an 8-hour bar on top that fills as time is spent; one place at a time with its people as tiles; a strip of place chips at the bottom; an action takes two taps, the first showing its hours on the bar. Dawn is a 3-step stepper (News, Orders, Pins).
- **The reckoning**: one layout for all three (the five by name, cooperation, roles left, each household as dots for living, dead and fled), then a stand-in for the engine screen.
- **Scrolling** is tried throughout: vertical lists in all three, a sideways chip strip in C.

**Round 2** (2026-12-13). The author chose layout A ("ok for now, and it will allow more visuals later"), allowed scrolling for now, and approved the reckoning ("looks ok"). On HTML panels they asked to see them, and gave a reference picture for colours and tone: a plague village under a storm sky, bare black trees, fog, covered carts and warm candlelit windows. The prototype now has two versions of layout A in a new palette (storm green-grey, cold fog, black trees, amber only for lit windows, "you" and the main button):
- **A, canvas panel**: as in round 1.
- **H, HTML panel**: the same map in Phaser, with the lower panel and the order picker as HTML over the canvas (native scrolling and text wrapping).
