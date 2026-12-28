# Icebreaker look prototype: round 4, the last two themes

Throwaway, on `prototype/icebreaker-look` only. The plan is README 11.8 on `main` (decided 2026-12-28): Network, then Station. What holds in every theme is README 11.3.

**Status:** Network is built and approved, with the Spectrum line. Station is built and approved, with the Lamplight line. Round 4 is complete.

## Network as built (2026-12-28)
**The author's verdict (2026-12-28):** "approved, go with Spectrum". No corrections were asked for, and nothing was said about the agent's other choices below one by one (the name "Network", "BACKBONE" on the case, the clock, the keys), nor about smoothness on the phone. Turquoise and Gold stay in the switch here only; the build takes Spectrum alone.

- **Files:** `theme-network.js`, `theme-network.css`, the id in `build.mjs` (first in the switch, as it is to be the default). `engine.js` and `page2.src.html` got one more row in the switch, for a theme that has `lines`: the choice of the line's colour (`?line=spectrum|turquoise|gold`). The other themes are unchanged.
- **Tiles:** wafers of circuits with cut corners, in two kinds: a processor's floor plan that shimmers in several colours, or fine tracks over a field of contacts.
- **Line:** a ribbon of five glass fibres, clamped at the edges; a T has a small hub. Live, each fibre has its own colour and speed, and short packets of data run along it to the core. The circuits beside it light up in its colour.
- **Turning (625 ms: 150 up, 295 round, 180 down):** the wafer comes apart in three layers (carrier, circuits, fibres), held together by threads of light. They turn one after another, fibres first, and close again from below; light is pressed out at the edge and the circuits start up. The socket under it is a field of gold pins.
- **Locked ICE:** three frosted cipher rings; the line shows through them. Held, the rings turn until their notches stand in one line, then they spring open.
- **Black ICE:** sixteen black cubes over a red light. They shift like a broken picture, more as it arms, and burst over the neighbours when it strikes.
- **Start, finish:** a network port with gold contacts and two blinking lamps; a quantum computer's gold plates and cable loops seen from below, with orbits of light. The cracked core throws its orbits open and wakes every wafer, outwards.
- **Background:** one huge processor on a board of tracks, sharp in the middle and soft before and behind, with data running to and from it and small orange lamps. Blue to violet with the run's depth.
- **Case:** a switch in a rack, with rows of small ports whose lamps blink and bundles of fibre down the sides.
- **Agent's choices to judge:** the line's colour (three to try; the agent prefers Spectrum, as no other theme has a line of several colours, while Gold is close to Black glass's amber); "BACKBONE" on the case; the clock as a row of cells, amber when low (white with the gold line); ICE breakers shown as keys; the name "Network".
- **Kept apart from its nearest neighbours:** Neon city has rounded modules, one glass tube and a city; Black glass has round rotors, one prism and an empty floor.
- **Learned:** few wide diagonal tracks on a tile look drawn; many fine ones over a field of contacts do not. White cores in five thin fibres wash the colours out: keep white for the packets. Pale ice hides the line: draw the line again, faintly, over the ice.
- **Checked** in headless Chromium, not on a phone: `shot.cjs check network` passes, and nothing moves with reduced motion. Pictures ready in about 0.8 s, against 0.8 for Black glass, 0.9 for Coolant and 1.4 for Synapse in the same run. A frame with four wafers turning took 18.5 ms, against 17.2, 19.8 and 20.8; at rest all four keep the browser's 60 frames a second.
- **For the build in Phaser:** the fibres' colours are one gradient laid over the whole grid, and the packets are cut from the line by its true length (`along`); both need another way there (colour by point, `evenly` in `line.js`).

## Station as built (2026-12-28)
**The author's verdict (2026-12-28):** "approved, go with Lamplight". No corrections were asked for, and nothing was said about the agent's other choices below one by one (the name "Station", "HIGH ORBIT" on the case, the clock, the stars), nor about the 3.1 s of preparation or smoothness on the phone. Aurora and Sunrise stay in the switch here only; the build takes Lamplight alone.

- **Files:** `theme-station.js`, `theme-station.css`, the id in `build.mjs` (last in the switch). `engine.js` and `page2.src.html`: the row of line colours is now made from the theme's own `lines` (`?line=lamplight|aurora|sunrise` here); its first colour is the default. `shot.cjs` stops at the first page error instead of waiting a minute. The other themes are unchanged.
- **Tiles:** modules with scooped-out corners, berthed in an open truss with a brass node at every crossing, in two kinds: blue solar cells, or pale living quarters with windows, a hatch and gold foil. A few windows are lit at rest.
- **Line:** a glazed corridor with brass docking rings; a T has a round node with a window of six panes. Live, its lamps come on, cars of white light run along it to the bridge, and the windows beside it light up.
- **Turning (625 ms: 170 up, 285 round, 170 down):** the collars let go with a puff of air, the module floats up off its berth, jets in its four corners spin it and then brake it, it docks, gas is pressed out and the seal lights up all round. The collars slide out of both modules and meet.
- **Locked ICE:** seven six-sided plates of ice; the line shows through. Held, they lift off and shake one after another, then drift apart.
- **Black ICE:** a small black hole in a wrung-out berth, with a tilted disc of red-hot matter. It turns faster and draws in sparks as it arms, and swells over its neighbours in the dark when it strikes.
- **Start, finish:** a moored shuttle; a domed bridge with three rings of windows and a turning beam. The line lights the decks one by one; at the crack the beam sweeps the grid and every module wakes, outwards.
- **Background:** a station of our own shape, a ring with its last quarter still bare ribs and welders at work on it, over a slowly turning planet at sunrise, with ships coming and going. Sky and planet go from blue to violet with the run's depth; the station and the sun keep their colours.
- **Agent's choices to judge:** the line's colour (three to try; the agent prefers Lamplight, as no other theme has a warm white line, though it is the nearest to Black glass's amber); "HIGH ORBIT" on the case; the clock as a smooth pale blue bar, orange when low (yellow with Aurora and Sunrise); ICE breakers shown as four-pointed stars; the name "Station".
- **Learned:** many thin ribs over a dark window make a corridor look like a railway track: few ribs, and glass that is not black. Small offset plates look like brickwork: few large ones with faint seams. Light under a part's ribs is not enough, the part itself must glow (`path` drawn again over the ribs), or the floor outshines the line. The far station is a small ray marcher (`starbase`), which gives real light and shadow for one picture.
- **Checked** in headless Chromium, not on a phone: `shot.cjs check` passes for station, network and foundry, and nothing moves with reduced motion. Pictures ready in about 3.1 s, against 0.8 for Network and 3.1 for Hollow, so with Hollow the longest wait. A frame drawn in software took 16.5 ms at rest and 23.7 with four modules turning, against 10.9 and 21.8 for Network in the same run.
- **For the build in Phaser:** the disc of the black hole is a turning picture squashed flat and cut in two halves (behind and before the hole); the planet is one large picture turned about a point far below the screen.

## Next
Both themes are approved and no corrections are open. The verdicts on both and what is still open go into README 11.8 in one docs pull request on `main`, before any build. How ten themes fit the Theme row is still open there.
