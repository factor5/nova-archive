# The phone screen

Type: prototype
Status: resolved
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

**Round 3** (2026-12-13). The author chose the HTML panel ("the new looks closer to my vision") and asked for the phases of each turn to follow the time of day (dawn, day, dusk) in the same misty, dark tone with amber, trying animated transitions. The prototype now has only layout A with the HTML panel:
- **The sky follows the clock**: cold blue-grey dawn with thick mist and a low amber horizon; an overcast day that warms as hours are spent; an amber dusk; a near-black night where the lit windows glow brightest. Fog and clouds drift slowly, and window glows flicker a little.
- **A dusk phase**: End day → a "Dusk" card; the panel lists the evening's order line by line (placeholder lines); the sky sinks to night; "Sleep until dawn" → a "Dawn" card and the next day's report.
- **Transitions**: title cards (Day, Dusk, Dawn, The net opens) fade in over drifting mist; the sky blends between phases; "you" walks along the roads; the panel's edge picks up the horizon colour. All motion is skipped when the phone asks for reduced motion.
- Look and sound decisions found here also feed [Look, frame and sound](13-look-and-sound.md).

**Round 4** (2026-12-13). With a second reference picture (a dark, thatched village at dusk with torches along the road, candles at carved posts, the dead lying in the open and crows over the trees), the author asked for a lighter day, a pyre and a few torches at dusk, and crows: flocks flying across now and then, and one or two in a tree that change with each phase. The prototype now has:
- **A lighter day**: a pale storm grey-blue sky with lighter clouds and thicker light fog; it still warms toward evening.
- **Fire**: a pyre on the open ground east of the Well, with flames, a ground glow and rising sparks, and four torches along the roads. Their poles stand all day; they are lit from dusk through the night and smoulder faintly at dawn.
- **Crows**: a flock of 3 to 6 crosses the sky every 13 seconds, flapping, alternating direction; one or two crows sit in the bare trees, on a different branch and in different numbers at dawn, day, dusk and night, and now and then turn their heads.

## Answer

2026-12-13, over four prototype rounds on the author's phone. The author: "yes, resolve the phone screen ticket".

- **Layout A, map and panel.** The village map on top in portrait (left in landscape) and a panel below it (right). Chosen over the Ledger (B) and the Clock and place (C): "layout A is ok for now, and it will allow more visuals later". At dawn the panel holds the dawn report (a line finds its place on the map), the work orders and the pins; in the day it shows the chosen place: its household, its people and their actions, with walking as its own button. Pins are made from a place picked on the map.
- **The panel is HTML.** The map, the header and the reckoning stay in Phaser; the panel and the work-order picker are HTML over the canvas, for the phone's own scrolling and text that wraps and sizes itself. Chosen over an all-canvas panel. This changes the earlier advice of no HTML in the game ([Phaser inside the engine](15-phaser-in-the-engine.md), [The three layers](16-three-layers.md)): how that layer is built is [The HTML panel layer](18-html-panel-layer.md).
- **Lists may scroll**, "for now".
- **The reckoning** as prototyped ("looks ok"): the living as a large number, the five named villagers' fates, cooperation as a bar, the roles left, each household as dots for living, dead and fled, then the engine's screen.
- **The look starts from the prototype**, set by two reference pictures from the author (a storm-dark plague village with candlelit windows; a thatched village at dusk with torches and crows). Misty and dark with amber light:
  - the sky follows the turn: a cold, misty dawn; a pale storm-grey day that warms as hours are spent; an amber dusk; a near-black night where lit windows glow brightest. Fog and clouds drift; window glows flicker.
  - fire from dusk: a pyre with sparks, and torches along the roads, smouldering at dawn.
  - crows: a flock crosses now and then; one or two sit in the bare trees, changing with each phase.
  - transitions: title cards (Day, Dusk, Dawn, The net opens) over drifting mist, the sky blending between phases, the historian walking along the roads. All motion stops when the phone asks for reduced motion.
  These carry into [Look, frame and sound](13-look-and-sound.md), which settles the rest (villagers' states, deaths, sound, the frame).
- **Dusk is a screen of its own**: after End day the panel lists the evening's events in the order of the dusk, the sky sinks to night, and "Sleep until dawn" starts the next day. Its words belong to [Plot moments and in-game text](12-plot-and-text.md).

**Not decided here:** where a dilemma card shows at dawn ([The two dilemmas](08-two-dilemmas.md)); the prototype did not draw one, so the build places it in the dawn panel above the report unless the author says otherwise at the first playtest.

**Primary source:** the prototype on the branch `prototype/doomsday-phone-screen` (rounds 1 to 4), never merged; the build is written fresh with `/implement`.
