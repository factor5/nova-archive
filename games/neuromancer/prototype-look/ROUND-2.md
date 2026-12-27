# Icebreaker look prototype: round 2 brief

**Changed later:** a turn takes 625 ms in every theme, not 375 ms (`ROUND-3.md`, 2026-12-27).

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

## Session 1 as built (2026-12-27): the engine and Foundry
**The author's verdict (2026-12-27):** "This is just awesome now. Keep the 375ms turn time. The moving effects on the background looks cool too." So for sessions 2 and 3: this quality is the bar, a turn takes 375 ms in every theme unless the author says otherwise, and each theme's background gets its own slow movement (Foundry: drifting haze, a welder far down the hall). No corrections to Foundry were asked for.

Page: `../prototype-look-2.html` (`node games/neuromancer/prototype-look/build.mjs`); round 1's page is unchanged.
- **Files:** `engine.js` (its head comment is the contract of a theme), `theme-foundry.js`, `theme-foundry.css` (the frame), `page2.src.html`. The build picks up `theme-neon.js` and `theme-glass.js` (with `.css`) when they exist, and the switch then shows its arrows.
- **Baking:** each part is a height map with materials (`makeMap`), then lit (`shade`): paint chips off raised edges, dirt gathers in corners. A plate has four pictures, one per quarter turn, so the light always falls from the top left; while it turns, two are mixed. `lamplight` is the second layer, the same steel lit by its own line.
- **Turning:** 105 ms up, 180 ms round, 90 ms down: 375 ms, the author's pick (first built at 250 ms; the switch also offers 250 ms and 1 s). Quick taps keep the tile in the air until it has made all its turns. The power is cut as soon as the tile is tapped, and comes back when it has landed.
- **The hall** is marched in 3D once per screen size, small and out of focus; the depth of the run tints it from blue to violet.
- **Different from the game, to decide at the build:** the core cracks only once the light has reached the reactor (the rules' 0.5 s starts then).
- **Measured in headless Chromium, not on a phone:** about 4 s of baking on the first open, about 0.4 s when the grid's size changes. The build would need the pictures made ahead or kept.

## Handover to session 2: Neon city
**Task:** `theme-neon.js` and `theme-neon.css` (id `neon`, name "Neon city"), complete, from column 1 of the table above, playable beside Foundry in the switch. Start with "start session 2 of the Icebreaker look, round 2, on prototype/icebreaker-look"; the work stays on this branch, no PR. Then: screenshots and the page to the author, the verdict into this file, commit, push.

**Read:** this file, `engine.js`, `theme-foundry.js` (the bar for quality and the pattern to follow), `theme-foundry.css`. Not needed: round 1's `page.src.html`, the game's `scenes/`.

**Fixed for every theme:** rules, grid size and place; a turn of 375 ms in total, split as suits the theme; black ICE is red and nothing else is; the live line is the brightest thing, unlit lines dim but readable; the run's depth changes only the background (blue to violet); reduced motion stands still. **Must differ from Foundry,** not only in colour: shapes of tiles and lines, how a tile turns, ICE, start and finish, frame, background and its slow movement, sparks and the finished line.

**What tuning Foundry taught:**
- Steel in the small parts (clamps, bolts, couplings) must be dark (colour about .12 to .24). The first version had them bright, and they drowned the lines. Bare chips in the paint too.
- Added light turns white fast. The wire's own glow (`hot`) and the wide strokes stay weak, so the line's colour and detail show; for magenta this matters more, as it turns pink, then white. A red light added on grey steel looks pink: darken the part with a dark red picture first (`P.dusk`).
- The background needs dark walls and a few bright lamps, not an even light. Its point of interest goes above the grid (about 27% down the screen), as the grid covers the middle and the switch the bottom.
- Words on a tile must keep clear of the line and the corners, or they are cut.
- The tile's `spill` picture (light on its neighbours) stays under .5.
- `still` is painted again only when a tile leaves or lands or a coupling moves; whatever moves with a busy tile is drawn in `live`.
- Two themes baked in one visit add up (about 4 s each here); each is baked when first shown.

**Tools:** `node build.mjs`, then `node shot.cjs OUT_DIR 'late|theme=neon&grid=13||3000' 'turning|theme=neon&grid=6&seed=3|for(const c of [7,12])act({type:"turn",cell:c});ui.pace=30|1300' 'finished|theme=neon&grid=9&seed=5|solve()|6500'`, `SIDE=1` for a phone on its side, and `node shot.cjs check neon`. Also look at a close-up crop, a 4×4 grid (`grid=2`) and the end by black ICE.

**Open, for the build and not for a prototype session:** the time to bake on a phone (not measured), sounds for each theme, the core waiting for the light, smoothness on the author's phone (they reported no trouble).

## Session 2 as built (2026-12-27): Neon city
**The author's verdict (2026-12-27):** "approved". No corrections were asked for.

- **Files:** `theme-neon.js`, `theme-neon.css`. The engine and Foundry are unchanged; only the folded switch got wider for a phone on its side, to fit its arrows.
- **Modules:** small rounded blocks in two kinds, a circuit board with chips and gold tracks, and violet alloy with vents or a fan; each has a small blinking lamp. Bends are full quarter circles (Foundry's are tight corners).
- **Line:** frosted glass tubes in metal collars, closed by a gold sleeve where two join. Live, the gas strikes with a short stutter, turns magenta and lights the module; pulses run along it to the vault.
- **Turning (375 ms: 120 up, 150 round, 105 down):** the module rises off its well far enough to show its side, with the well's cyan ring lit below it, and lands with cyan sparks.
- **Locked ICE:** a block of cryo glass; it cracks while held and flies apart in pieces. **Black ICE:** a spiked sentinel whose red eye follows the tile being turned; its spikes reach out as it arms.
- **Start, finish:** a jack socket; a data vault whose two leaves slide open. The cracked grid sends cyan and magenta squares of light over the case, and the city's signs flare.
- **Background:** three depths of towers over water, drifting apart slowly, with air traffic, two searchlights and haze; blue to violet with the run's depth. The magenta and cyan signs stay when the rest is tinted.
- **Different from the table above:** no visible piston under the lifted module (from straight above, the module hides it).
- **Learned:** paint the live colour over the glass first and add only a weak glow on top; added light alone turned the pale tube white. Dark metal needs a dark room with few strong lights (`env`), or it looks milky.
- **Measured in headless Chromium, not on a phone:** 2 to 6 s of baking on the first open, depending on how many pages baked at once.

## Handover to session 3: Black glass
**Task:** `theme-glass.js` and `theme-glass.css` (id `glass`, name "Black glass"), complete, from column 2 of the table above, playable beside the other two in the switch (`build.mjs` picks the files up by name). Start with "start session 3 of the Icebreaker look, round 2, on prototype/icebreaker-look"; the work stays on this branch, no PR. Then: screenshots and the page to the author, the verdict into this file, commit, push.

**Read:** this file, `engine.js`, `theme-neon.js` (the newer pattern: the live line painted over the part, metal put back in front of it, a layered background), `theme-neon.css`. Look at screenshots of both finished themes for the bar; `theme-foundry.js` only if something is missing.

**Fixed for every theme:** the list in the handover to session 2 still holds (rules, grid, 375 ms, black ICE alone is red, the live line brightest, the depth of the run only in the background, reduced motion stands still).

**Must differ from both,** not only in colour:
- Tiles: round glossy rotors in a fixed black bezel. Foundry has chamfered plates, Neon city rounded square blocks.
- Line: angular light channels, amber when live, on a cyan-lit world. Foundry has round copper bars with tight bends, Neon city glass tubes with quarter circles. `bend` only rounds a corner (0 is a square one); a cut corner needs its own distance function and its own points in place of `wireD` and `curve`, inside the theme or as a small addition to the engine.
- Turning: the rotor unlocks, spins and locks with a ring of light. It stays in its bezel, so the lift can be a small sink or rise; the other two already leave the grid.
- Locked ICE: a cage of hard light. Black ICE: a black faceted pyramid with red edges (Foundry a round saw, Neon city a round sentinel).
- Start: a light ring. Finish: a turning beacon.
- Background: a glowing floor grid to a dark horizon, with its own slow movement (not haze and a welder, not towers and air traffic). Point of interest about 27% down the screen.

**Watch for, from both sessions:**
- Black on black: the parts must read by their reflections and thin lit edges, so `env` needs a dark room with few strong lights; an even light turns it milky.
- The author's taste is soft gradients, no lines that look drawn. "Hard light", facets and the floor grid need a soft falloff; Neon city's first ice lattice looked drawn until it became shaded facets.
- Amber is also the colour of the low clock in Neon city and of small lamps: here keep it for the live line. Cyan parts stay dimmer than the line.
- Paint the live colour over the channel first, then add a weak glow; added light alone goes white.
- A locked tile's line must stay readable under the cage.
- Light effects for the cracked grid blow out quickly: check a shot about .45 s after the crack.

**Tools:** `node build.mjs`, `node shot.cjs check glass` (and `neon`, `foundry` if the engine changes), and the shots listed in the handover to session 2 with `theme=glass`. To freeze a moment, wrap the frame in a shot's script: `const F=frame;frame=d=>{F(d);if(crackedAt>0&&now-crackedAt>.45)frame=()=>{}};solve()`. Other useful conditions: `tiles[14].part>.45` (mid turn), `s.held&&view().held(s.held.cell)>.6` (a lock half broken), `lostAt>0&&now-lostAt>.35` (burned). A script may not hold `|`, as it separates the parts of a shot.

**After session 3:** session 4 makes corrections across all three, then the verdict goes into README section 11 in its own docs PR, before any build.

## Session 3 as built (2026-12-27): Black glass
**The author's verdict (2026-12-27):** "approved". No corrections were asked for.

- **Files:** `theme-glass.js`, `theme-glass.css`. The engine and the other two themes are unchanged.
- **Rotors:** round, in one black slab with studs between them, in two kinds: turbine blades or stepped lens rings under the glass. The reflection on the glass is a picture of its own (`P.gloss`) that stays still while the rotor turns under it.
- **Line:** a prism in a channel with cut corners (`lineD` and `way`, inside the theme; the engine's `wireD` and `curve` are not used). Live, it is amber, and the ring lamp of each live rotor beats as the current passes. A line that joins nothing stops at the rotor's rim.
- **Turning (375 ms: 75 unlock, 215 round, 85 lock):** four latches open, the rotor sinks a little, two lights race round the socket; locked, a cyan ring flashes and runs outwards.
- **Locked ICE:** a cage of hard light in eight panes and a lid; it turns white and flickers while held, then its panes scatter. **Black ICE:** a black pyramid in two tiers with red edges, turning slowly, faster and higher as it arms. Baked at six angles, so its facets catch the light as it turns.
- **Start, finish:** a ring of amber light; a lens beacon, pale cyan while it waits, amber when the line arrives. The cracked grid sends its beam over the case and a wave of cyan rings through the other rotors.
- **Background:** a floor grid coming slowly nearer, lights running along its lines, a standing ring with a light going round it, black slabs; blue to violet with the run's depth.
- **Different from the other two:** the low clock turns white, as amber belongs to the line.
- **Learned:** colours under .03 are what reads as black glass here; the first version at .05 to .08 looked like grey steel. Lines crossing in one spot (cage, pyramid) look like a drawn web: fewer edges and shaded facets.
- **Checked** in headless Chromium, not on a phone: `shot.cjs check` passes for all three themes; about 2 to 3 s of baking on the first open.

**Next, session 4:** all three themes are approved and no corrections are open. Ask the author whether they want any across the three; then the verdict goes into README section 11 (three themes, a setting) in its own docs PR, before any build. Start with "start session 4 of the Icebreaker look, round 2, on prototype/icebreaker-look".
