# Icebreaker look prototype: round 2 brief

Throwaway, on `prototype/icebreaker-look` only. Round 1 (`../prototype-look.html`, commit "look prototype round 1") showed today's look beside A light in the dark, B inside the ice, C a city of data.

## The author's verdict on round 1 (2026-12-27)
- A and B: not liked. "A bit childish, low detail, drawings."
- C: "more promising but still drawn in low quality, and the tiles are still loose".
- The neon-lit wires are liked, but look odd on these tiles: loose "like a wooden domino", not like something mechanical that would conduct electricity.
- The book is cyberpunk: the look should be more "electro, robo, machine, industrial", with contrasting colours.
- Tiles should turn like mechanical parts: for example go up, rotate, go down and click into place on each turn.
- **Three different themes the player can change in the settings** (new: section 11 of the README had one style to pick). Each has its own tiles, connections, ICE, black ICE, frame, colours, background, start and finish, and its own effects for turning, connecting tiles and the finished path.

## The author's three pictures (illustrative only, nothing is to be copied)
1. A painted cyberpunk city at night: deep blue and violet haze, layers of towers with lit windows, magenta and cyan neon signs.
2. A film cover: glossy black machines with thin glowing edges, cyan against orange, a glowing floor grid running to a dark horizon.
3. An industrial robot hall: gunmetal and worn yellow paint, pipes, cables, a caged lift, cold white tube lamps.

## Proposed themes (the agent's; working names, not approved)
| | 1 Neon city | 2 Black glass | 3 Foundry |
|---|---|---|---|
| Tiles | dark alloy modules with chips, vents and small lamps | round glossy rotors in a fixed black bezel | heavy steel plates with bolts and worn yellow paint |
| Connections | glass neon tubes in metal collars | angular light channels | copper bars on insulators |
| Live line | magenta | amber on a cyan-lit world | blue-white electric arc |
| Turning | a piston lifts the module, turns it, drops it with a spark | the rotor unlocks, spins and locks with a ring of light | corner clamps open, the plate lifts, turns, drops with a clunk, clamps close |
| Locked ICE | cryo glass with a lattice | a cage of hard light | a hazard-striped steel clamp with frost |
| Black ICE (always red) | a spiked sentinel with a red eye | a black faceted pyramid with red edges | a spinning saw with a red hub |
| Start, finish | jack socket, data vault | light ring, turning beacon | generator, reactor |
| Background | layered night skyline | glowing floor to a dark horizon | the machine hall |

## How to get the quality
- Bake each part as a small picture from a height map: bevels, reflections, contact shadows, brushed metal, wear. No flat fills and no drawn outlines.
- A second baked layer per tile: the same metal lit by its own live line, faded in as the light arrives, so the wire really lights the machine round it.
- Tiles sit in one solid chassis with sockets and contacts under them, so nothing looks loose. A small coupling closes where two tiles join.
- Rules, grid size and grid place stay as they are. A turn takes 70 ms today; a lift, turn and click needs about 250 ms (first guess). It is a look only: the rules turn the tile at once, and quick taps queue up.

## Proposed split, one session each
Files: `engine.js` (rules glue, switch, baking, tile motion, light, particles) and one `theme-<name>.js` per theme, joined by `build.mjs` into the single page. A session reads this brief, the engine and at most one theme.
1. Engine and **Foundry**, complete. The author judges the quality and the mechanical turn before anything else is made.
2. **Neon city**, with the author's corrections from 1.
3. **Black glass**.
4. Corrections across all three; then the verdict goes into README section 11 (three themes, a setting) in its own docs PR, before any build.
