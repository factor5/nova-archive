# Icebreaker look prototype: round 4, the last two themes

Throwaway, on `prototype/icebreaker-look` only. The plan is README 11.8 on `main` (decided 2026-12-28): Network, then Station. What holds in every theme is README 11.3.

**Status:** Network is built and approved, with the Spectrum line. Station is next, not started.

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

## Next: Station
**Task:** `theme-station.js` and `theme-station.css` (id `station`), added to the ids in `build.mjs`, last in the order. Then screenshots and the page to the author, the verdict into this file, commit, push. After that the verdicts on both themes go into README 11.8 in one docs pull request.

**Open, to propose and let the author judge:** the line's colour, how a tile turns, locked ICE, black ICE, the entry point, the core, the name and the words on the case. The tiles are modules of the station that turn to connect.

**Taken by the other themes:**
- Lines: blue-white arc, magenta, amber, yellow-green, orange, white-blue, crimson, poison green, and now several cool colours at once.
- Locked ICE: clamp, block, cage, bone shells, gel sheath, corner crystals, capsule, dead fungus, cipher rings.
- Black ICE: saw, spiked eye, pyramid, eye behind claws, dead cell, pump, hunter cell, toadstool, hole of fungus, block of cubes.

Start with "start the Station prototype, README section 11.8". Read this file, `engine.js` and `theme-network.js` (the newest pattern).
