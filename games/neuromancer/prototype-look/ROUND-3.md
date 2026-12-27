# Icebreaker look prototype: round 3 brief, five more themes

Throwaway, on `prototype/icebreaker-look` only. Round 2 (`ROUND-2.md`) made Foundry, Neon city and Black glass, all approved. The author wants more themes "to increase the chance for playability", and gave five ideas with two pictures each (2026-12-27). One theme per session, each judged before the next.

**Status:** the ideas and pictures are the author's; the order and the two greens are approved (2026-12-27); names and the rest of the table are the agent's proposal, to be judged theme by theme. Biomech is built and approved (session 1). Synapse is built and approved (session 2). Coolant is built and approved (session 3). Plague is built and liked (session 4). A turn now takes 625 ms in every theme (end of this file). Sewer, the last, is built; the author found its mushrooms and pipes stamped on, so Hollow, a second take, was built beside it, and the author keeps both (end of this file). Round 3 is complete, with nine themes in all.

## The author's ideas, in their words, and what the pictures show
The pictures are illustrative only: nothing is copied, and they are not in the repo (other people's work, some with stock watermarks).
1. **"bio mechanical, rotation should not be mechanical here, but some mixture organic-mechanic looking"**
   - Giant jellyfish-like growths at dusk: grey ribbed caps, hanging tendrils, inside them a honeycomb sac glowing yellow-green; a translucent organic tower with small gold lights; a dark ship with orange engines; violet-grey haze.
   - A wall of bone-like, segmented tubes and ribs, brown-grey and worn, round openings filled with blue mist, a ribbed figure in the middle; cold blue fog, floating dust.
2. **"neuron network, synapces, rotation is more like morphing"**
   - A dark faceted cell wrapped in an orange web of cells, thin steel-blue branches, orange sparks, blurred depth.
   - Blue round cell bodies woven from fine threads, tapering bundles between them, orange lights at the joints, deep blue blur behind.
3. **"virus, rotation like mini glowing viruses shifting and infecting nearest cells, spreading the plague"**
   - A round virus with club-shaped spikes, glowing red-orange, red smoke on blue-black.
   - A dark virus with long crimson spikes; a red network on the left, mint-green lines of code and circuits on the right.
4. **"liquid cooling, wiring, deep blue, transparent, rotation by going deep, fading, rotation, going up, connecting"**
   - Glossy dark pipes and hoses in deep blue, a white-blue burst of energy with rippling rings.
   - A glowing cyan brain in a glass sphere, held by black chrome hoses, ribbed tubes and cables; small cyan lamps.
5. **"sewers with tubes, wires, growing fungus, fluorescent/poisonous green/yellow, connection can be like fungus web, rotation can cause torn in the connection"**
   - A dark tunnel with a shaft of pale light, hanging vines, a glowing green stream, moss, floating spores.
   - A brick sewer with big riveted pipes pouring green water, a horned beast's head as a spout, mist, wet stone.

## Proposal
| | 1 Biomech | 2 Synapse | 3 Plague | 4 Coolant | 5 Sewer |
|---|---|---|---|---|---|
| Tiles | ribbed bone and cartilage plates grown into a metal frame | dark cell bodies in a soft membrane | living cells in a dish, with a nucleus | glass tanks with coils under dark liquid | wet brick and rusted pipe with moss |
| Line | segmented tubes, like a spine | tapering bundles of nerve | a vein through the cell | clear hoses in chrome fittings | threads of fungus over a cracked pipe |
| Live line | yellow-green fluid | orange pulses on a blue world | crimson infection | white-blue liquid with bubbles | poison green, spores rising |
| Turning (375 ms) | muscles pull the plate round, it breathes out as it settles | the nerve draws in, flows to its new shape, reaches out | the line breaks into small viruses that swarm to the new sides; neighbours shiver | sinks into the liquid, fades, turns, rises, couples | the web tears, the pipe turns, threads grow back |
| Locked ICE | a shell of bone plates | a sheath of frozen gel | a hard capsule | frozen coolant | a crust of hardened fungus |
| Black ICE (red, but not in Plague) | a red eye among ribs | a dead cell with red claws | a hunter cell, black with cold mint-white light | a red pump with blades | a red-gilled toadstool |
| Start, finish | a heart; a sac that lights up | an eye; a brain | a syringe; the nucleus | a pump; a core in a glass sphere | a drain spout; a glowing giant mushroom |
| Background | ribbed hall in fog, tendrils swaying | blurred network with drifting sparks | dark plasma, cells drifting, faint code | wall of hoses with slow ripples | tunnel with a shaft of light and a slow green stream |

**Order:** Biomech, Synapse, Coolant, Plague, Sewer. Biomech first, because soft, grown shapes are the biggest unknown for the baking kit, and three later themes need them too. It also keeps the two green themes apart.

## Fixed, from round 2
Rules, grid size and place; a turn of 375 ms (625 ms since session 4); the live line the brightest, unlit lines dim but readable; the run's depth (blue to violet) only in the background; reduced motion stands still; soft gradients, nothing that looks drawn. "What tuning Foundry taught", the "Learned" lines and the tools in `ROUND-2.md` still hold. Infecting neighbours and tearing the web are looks only: they never change a neighbour or the rules.

## The author's decisions (2026-12-27)
1. **Black ICE need not be red in every theme:** "i dont think we should stick with this rule. It may apply for most, but not to all". So Plague may be red, as in its pictures. The agent's proposal from that: the player's line is the crimson virus, and black ICE is the immune system, black with cold mint-white light. Whatever its colour, black ICE must be told from the line and from locked ICE at a glance, by shape too.
2. **Two green themes:** agreed. Biomech yellow-green on bone and violet-grey, Sewer a deeper poison green on wet brick.
3. **Order:** agreed. Biomech, Synapse, Coolant, Plague, Sewer.

## The task of session 1: Biomech
`theme-biomech.js` and `theme-biomech.css` (id `biomech`, name "Biomech"), added to the ids in `build.mjs`. Read this file, `ROUND-2.md`, `engine.js` and `theme-glass.js` (the newest pattern). Start with "start session 1 of the Icebreaker look, round 3, on prototype/icebreaker-look"; no PR. Then screenshots and the page to the author, the verdict into this file, commit, push.

## Watch for
- Nerves, webs and fungus threads easily look like drawn lines: use tapering, shaded strands with soft light, few and thick enough for a tile about 47 px wide on a phone.
- In Plague the words for black ICE (`hud`) and its glow follow its own colour, not red.
- A morph or a swarm still has to show clearly which way the tile now points when it settles.
- `engine.js` turns a tile as one stiff picture. Synapse and Plague need their own drawing while a tile is `busy`, inside the theme.
- `build.mjs` lists the theme ids by hand: add each new one.

## Session 1 as built (2026-12-27): Biomech
**The author's verdict (2026-12-27):** "awesome". No corrections were asked for, and nothing was said about the turn, the contrast of the spines or the agent's choices below one by one.

- **Files:** `theme-biomech.js`, `theme-biomech.css`, the id in `build.mjs`, and `snap.cjs` (a new tool, below). The engine and the other three themes are unchanged.
- **Plates:** swollen, soft-edged bone in two kinds: ribs that leave the line and bend with it, or cartilage with openings where blue mist slowly brightens and fades. Red-brown tendons hold each plate to bone knuckles in a thin metal frame.
- **Line:** a spine. Pale vertebrae with a clear skin between them; live, the yellow-green fluid shows through, and each beat of the heart sends a swelling of pale light along it. A ring of cartilage grows where two spines join.
- **Turning (375 ms: 100 up, 195 round, 80 down):** the plate is wrung round, its middle first and its rim after, drawn in by its tendons, which let go and take the next hold. It settles with a breath out and a puff of mist. The twist is 28 round slices of the same picture, inside the theme (`plate`), so the engine needed no change.
- **Locked ICE:** four shells of pale bone and a frosted skin. They leave a cross free, so the line under them stays readable whichever way it points. They strain while held and break away.
- **Black ICE:** a wet red eye behind eight claws. It looks towards the plate being turned; the claws open as it arms, close to a slit, and fly open when it kills.
- **Start, finish:** a beating heart; a honeycomb sac that fills with light. The cracked grid sends spores over the case and a breath through all plates, one after another.
- **Background:** a ribbed hall in fog with three jellyfish-like growths, drifting, with swaying tendrils and dust; blue to violet with the run's depth. Their honeycombs stay dull green until the core cracks.
- **Agent's choices to judge:** "WINTERMUTE" on the case; serif letters; the clock bar in misty blue, orange when low, as yellow-green belongs to the line and red to black ICE.
- **Learned:** plates must be much darker than the spines (.13 against .74), or the ribs swallow the line. Light on the edges of far ribs looks drawn: shade the rib itself instead. Cosine ribs look softer than half circles with a dark gap.
- **Checked** in headless Chromium, not on a phone: `shot.cjs check biomech` passes; about 2 to 5 s of baking on the first open. A frame costs about the same as Black glass (17 and 18 ms, drawn in software); each plate being turned adds about 4 ms. If quick turns stutter on the author's phone, use fewer slices (`N` in `plate`).
- **Tool:** `OUT=folder THEME=biomech node snap.cjs 'name|query|script|condition|x,y,w,h'` freezes the frame when the condition holds, e.g. `'turn|grid=2&seed=3|ui.pace=5;act({type:"turn",cell:5})|tiles[5].part>.45'`. A single `|` cannot be used inside a part.

## Handover to session 2: Synapse
**Task:** `theme-synapse.js` and `theme-synapse.css` (id `synapse`, name "Synapse"), from column 2 of the proposal, added to the ids in `build.mjs`. Start with "start session 2 of the Icebreaker look, round 3, on prototype/icebreaker-look"; no PR. Then screenshots and the page to the author, the verdict into this file, commit, push.

**Read:** this file, `ROUND-2.md`, `engine.js`, `theme-biomech.js` (the newest pattern, with soft grown shapes).

**Must differ from Biomech:** it has the other soft, living look. Synapse is a blue world of dark cells and thin tapering nerve with orange pulses, not bone. Its turn is a morph (the nerve draws in, flows to its new shape, reaches out), not a twist. Neon city and Biomech both have a red eye as black ICE, so Synapse keeps its dead cell with red claws and no eye there. Its start is an eye in the proposal: make it clearly not red.

## Session 2 as built (2026-12-27): Synapse
**The author's verdict (2026-12-27):** "approved". No corrections were asked for, and nothing was said about the agent's choices below one by one, nor about smoothness on the phone.

- **Files:** `theme-synapse.js`, `theme-synapse.css`, the id in `build.mjs`. The engine and the other four themes are unchanged.
- **Cells:** dark blue, wet and soft-edged, in two kinds: wound from threads like yarn, or facets held in a web. They stay in place; only the neuron on them turns.
- **Line:** a neuron on each cell, its arms tapering from the body and swelling again at the tip, with short thin twigs on the free sides. A small bulb closes where two tips meet. Live, it glows orange from inside, warms its cell, and bright impulses run along it from the eye to the brain.
- **Turning (375 ms: 100 in, 185 round, 90 out):** the arms draw in, flow to their new sides (roots first, tips after) and reach out again; each tip lights blue as it takes hold. It is 13 baked shapes for each kind of tile, inside the theme (`neuron`, `morph`).
- **Locked ICE:** a sheath of frozen gel; it cracks while held and bursts into nine pieces.
- **Black ICE:** a dead black cell, split open and glowing red, with six hooked red claws. No eye. The claws flex, stretch as it arms and lash out when it kills.
- **Start, finish:** a blue eye that watches the cell being turned, and blinks; a brain that lights up. When the grid cracks, every neuron fires in a wave outwards from the brain.
- **Background:** a network out of focus in three depths, drifting apart, with sparks running down the branches; in the middle a dark cell in an orange web that blazes at the crack. Blue to violet with the run's depth.
- **Agent's choices to judge:** "SIMSTIM" on the case; the low clock turns white, as orange belongs to the line; the orange web in the background, kept dull until the crack.
- **Learned:** blue tissue needs very little red in its colour and in the room's light, or it looks like grey stone. Orange added on blue goes grey: lay a dark brown picture over the cell first (`P.dusk`). Glowing cracks along noise look like a line drawing: use a few wide ones that taper. A `//` comment inside these long lines swallows the rest of the line.
- **Checked** in headless Chromium, not on a phone: `shot.cjs check synapse` passes; about 2.5 to 5.5 s of baking on the first open, the longer times with several pages baking at once. A resting frame costs about 27 ms drawn in software, against 15 for Black glass and 17 for Biomech, because of the layered background; with four cells turning it is 34, against 42 for Biomech. If it stutters on the author's phone, start with the nearest background layer (`layer(2, 1)`).

## Handover to session 3: Coolant
**Task:** `theme-coolant.js` and `theme-coolant.css` (id `coolant`, name "Coolant"), from column 4 of the proposal (the order is not the table's), added to the ids in `build.mjs`. Start with "start session 3 of the Icebreaker look, round 3, on prototype/icebreaker-look"; no PR. Then screenshots and the page to the author, the verdict into this file, commit, push.

**Read:** this file, `ROUND-2.md`, `engine.js`, `theme-synapse.js` (the newest pattern: a turn drawn inside the theme, a layered background). `theme-glass.js` for glossy black and glass.

**The author's words for the turn:** "rotation by going deep, fading, rotation, going up, connecting". So the part sinks into the liquid, fades, turns down there, rises and couples; it must still be clear which way it points when it is up again. 375 ms in all.

**Must differ from the others:**
- Synapse is the other deep blue theme, and soft. Coolant is hard and wet: glass tanks, black chrome, ribbed hoses, clear liquid. No tissue, threads or nerves.
- Live line white-blue liquid with bubbles. Foundry's live line is a blue-white arc, so here it is flow that shows: moving liquid and bubbles, not flicker and sparks. In a blue world it has to win by brightness, so the rest stays dark.
- Neon city's lines are glass tubes in metal collars: make these clear hoses, visibly empty or dull when not live, in chrome fittings.
- Locked ICE is frozen coolant. Synapse's is a sheath of frozen gel and Neon city's a block of cryo glass, so find another shape for it (for example frost and icicles grown over the hose).
- Black ICE: a red pump with blades. Foundry's is a flat round saw with a red hub, so show a housing with an impeller in it.
- Start a pump, finish a core in a glass sphere. The start must not look like black ICE's pump: no red and no blades there.
- Background: a wall of hoses with slow ripples, blue to violet with the run's depth.

**Watch for:** black on black reads only by reflections (few strong lights in `env`, colours under .03); added light goes white fast; Synapse's layered background made its resting frame the dearest so far, so put still layers into one picture.

## Session 3 as built (2026-12-27): Coolant
**The author's verdict (2026-12-27):** "approved". No corrections were asked for, and nothing was said about the agent's choices below one by one, nor about smoothness on the phone.

- **Files:** `theme-coolant.js`, `theme-coolant.css`, the id in `build.mjs`. The engine and the other five themes are unchanged.
- **Tanks:** black chrome rims with a coil on the floor under dark liquid, in two kinds (a spiral, a radiator). They stay in place; only the hose in them moves.
- **Line:** clear hose with a wire wound in its wall, in chrome hex nuts; three hoses meet in a round manifold with a window. A sleeve slides shut where two nuts meet. Live, white-blue liquid visibly runs in from the pump, lights the coil under it, and carries bubbles and darker swirls.
- **Turning (375 ms: 115 down, 155 round, 105 up):** the hose sinks, gets smaller, soft and blue under the liquid's skin, turns down there with rings and bubbles, comes up and couples, each end lit for a moment. A faint shape stays visible, so the eye can follow it.
- **Locked ICE:** rime, and sharp crystals grown in from the four corners; the cross in the middle stays free, so the line under it is readable. It cracks while held, and the crystals break away one by one.
- **Black ICE:** a pump with a snail-shell housing, its five-bladed impeller black against red light. It races as it arms, and floods red when it kills.
- **Start, finish:** a glass barrel with a piston that presses the liquid out; a six-sided core in a glass sphere, asleep until the line arrives. When the grid cracks, a wave runs through every tank.
- **Background:** hoses running into a burst of light, more hoses behind them; slow ripples of light run outwards over them. Blue to violet with the run's depth.
- **Agent's choices to judge:** "ONO-SENDAI" on the case; the low clock is amber, as nothing else in this theme is; ICE breakers shown as drops.
- **Learned:** hard height steps in a background look drawn: bake it, then soften it by 4. Ripples are cheap as one lit picture seen through a round gradient (`sweep` in `ground`). Ice needs a ridge along each crystal; flat tops look like leaves or card.
- **Checked** in headless Chromium, not on a phone: `shot.cjs check coolant` passes; about 1.5 to 2 s of baking on the first open, up to about 5 s with several pages baking at once. A resting frame costs 17 ms drawn in software, against 15 for Black glass and 20 for Synapse in the same run; with four hoses turning it is 28, against 17 and 26. If quick turns stutter on the author's phone, draw fewer bubbles in `sunk`.

## Handover to session 4: Plague
**Task:** `theme-plague.js` and `theme-plague.css` (id `plague`, name "Plague"), from column 3 of the proposal, added to the ids in `build.mjs`. Start with "start session 4 of the Icebreaker look, round 3, on prototype/icebreaker-look"; no PR. Then screenshots and the page to the author, the verdict into this file, commit, push.

**Read:** this file, `ROUND-2.md`, `engine.js`, `theme-synapse.js` (soft cells, and a turn drawn inside the theme from baked shapes). `theme-coolant.js` for the ripples in the background (`sweep` in `ground`) and the liquid that fills the line (`filling`).

**The author's words:** "virus, rotation like mini glowing viruses shifting and infecting nearest cells, spreading the plague". So the line breaks into small glowing viruses that swarm to the new sides and join up again, while the neighbours shiver. 375 ms in all. It is a look only: it never changes a neighbour or the rules, and it must be clear which way the tile points when it settles.

**Colours (the author's decision 1 above):** the line is the crimson infection. Black ICE is the immune system: a hunter cell, black with cold mint-white light, not red. Its glow, its sparks and its words in `hud` ("BLACK ICE ARMING", "BURNED BY BLACK ICE") follow that colour; every theme so far has them red, so do not copy them over.

**Must differ from the others:**
- Synapse also has soft dark cells, with an orange line. Plague's are living, see-through cells in a dish, each with a nucleus; the line is a vein through them, with no nerves, yarn or web.
- Biomech is the other organic one, bone and yellow-green. No ribs or plates here.
- Locked ICE is a hard capsule. Taken already: a frozen sheath (Synapse), corner crystals (Coolant), a cage (Black glass), a block (Neon city), bone shells (Biomech), a clamp (Foundry).
- Black ICE must be told from locked ICE at a glance by shape as well, as both may be pale: a dark body with reaching arms against a smooth closed capsule.
- Start a syringe, finish the nucleus. Coolant's start is a glass barrel with a piston, so make the syringe clearly its own: lying down, with a needle into the first cell.
- Background: dark plasma with cells drifting and faint code, blue to violet with the run's depth, so the crimson stays the line's.

**Watch for:**
- Crimson is darker to the eye than orange, magenta or white-blue, and the line must still be the brightest thing: a hot pale core, and cells kept dark. Added red light turns pink on pale or blue parts; lay a dark red picture first (`P.dusk` in Synapse).
- Code in the background easily looks drawn, and must not be readable enough to distract: few signs, blurred and faint.
- Swarming viruses: few and large enough for a tile about 47 px wide on a phone, from one baked picture. Four tiles turning is the dearest moment in Coolant (28 ms a frame), so count what is drawn for each busy tile.
- The low clock needs a colour that is neither crimson nor mint.

## Session 4 as built (2026-12-27): Plague
**The author's verdict (2026-12-27):** "i like it". No corrections were asked for but the speed of the turn, below.

- **Files:** `theme-plague.js`, `theme-plague.css`, the id in `build.mjs`. The engine and the other six themes are unchanged.
- **Cells:** see-through and stained violet, like a slide under a microscope, in two kinds: a double membrane, small bodies in clear plasma, a nucleus in a corner the vein leaves free. They stay in place; only the vein in them moves.
- **Line:** a hollow vein with pale walls; a swollen ring closes where two meet. Live, it is crimson with a hot pale core, viruses swim along it from the syringe to the nucleus, and the infected cell turns dark red, with its nucleus alight and buds on its wall.
- **Turning (375 ms: 100 up, 185 round, 90 down):** the vein pinches off into beads, each bead becomes a glowing virus, they swarm round to the new sides, and join up as beads and then a vein; each end flares as it takes hold. One virus leaps into each neighbour, which flushes red and shivers for half a second. Black ICE is not infected.
- **Locked ICE:** a hard, smooth capsule in two halves, a milky lid pushed over a clear cup along the diagonal. Held, light breaks through between them; then they fly apart.
- **Black ICE:** a black hunter cell with eight arms that feel about, and a cold mint light in its three-lobed nucleus. Its glow, sparks and words are mint. It stretches as it arms and lashes out over its neighbours when it kills.
- **Start, finish:** a syringe lying down, its needle in the first cell, its plunger moving; a nucleus with pores and its thread wound up inside, which the line sets alight. When the grid cracks, viruses burst from it and the plague takes every cell, outwards.
- **Background:** dark plasma with drifting blood cells and a giant virus with club-shaped spikes, dull red until the core cracks; faint code, too blurred to read. The plasma goes from blue to violet with the run's depth.
- **Agent's choices to judge:** "KUANG MK 11" on the case (the virus program in the book), with two biohazard signs; the low clock is sulphur yellow; ICE breakers shown as pale viruses; the giant virus is red, though the brief kept crimson for the line, so it is kept dull; wells of culture beside the rows; lab letters.
- **Learned:** light surfaces turn milky fast here, so the room's own light must be very low (`base` in `env`). An idle vein with an even colour reads as bone; it needs a dark hollow and pale walls. Long shadows of the spikes cut the giant's ball into stripes, so the ball and the spikes are lit apart. A thin seam across the capsule reads as a "no entry" sign; a broad band does not.
- **Checked** in headless Chromium, not on a phone: `shot.cjs check plague` passes; about 2.5 to 3.5 s of baking on the first open, up to about 8 s with several pages baking at once. A resting frame costs 23 ms drawn in software, against 24 for Black glass and Coolant and 22 for Synapse in the same run; with four cells turning it is 30, against 38 for Coolant. If quick turns stutter on the author's phone, start with the neighbours' shiver (`shiver` in `live`).

## A turn takes 625 ms (the author's decision, 2026-12-27)
After Plague the author found 375 ms too fast to enjoy the effects and 1000 ms too slow. They then played all the themes with 375, 500, 625 and 750 ms: "i think the 625ms is ok. It gives time to enjoy the effect. It looks very nice. These effects of rotation, connection, completion, etc. are addictive. Keep them up at the finest detail."

- **Every theme now takes 625 ms;** each keeps its own split of up, round and down. This replaces the 375 ms in `ROUND-2.md` and in the notes of the sessions above.
- The live line's light (9 tiles a second, was 15) and the couplings slow down with it, as they did when the author judged it. The switch still offers 750, 375 and 500 ms.
- **The bar for every effect** (turning, joining, the finished line, the cracked core): the finest detail. They are what makes the game addictive to the author, so they are not where to save work or drawing time.
- **For the build:** quick taps queue up, so four quick taps now take 1.3 to 1.8 s to settle, depending on the theme. Check on the phone, on a late grid, that this does not cost the player the clock.

## Handover to session 5: Sewer
**Task:** `theme-sewer.js` and `theme-sewer.css` (id `sewer`, name "Sewer"), from column 5 of the proposal, added to the ids in `build.mjs`. Start with "start session 5 of the Icebreaker look, round 3, on prototype/icebreaker-look"; no PR. Then screenshots and the page to the author, the verdict into this file, commit, push.

**Read:** this file, `ROUND-2.md`, `engine.js`, `theme-plague.js` (the newest pattern: a part that comes apart and joins up again), `theme-biomech.js` (the other green theme, to stay clear of).

**The author's words:** "sewers with tubes, wires, growing fungus, fluorescent/poisonous green/yellow, connection can be like fungus web, rotation can cause torn in the connection". So the web tears, the pipe turns, the threads grow back, in 625 ms.

**Must differ from the others:**
- Biomech is yellow-green on bone and violet-grey. Here a deeper poison green on wet brick, rust and moss.
- Coolant has clear hoses in chrome, Plague a soft vein. Here a cracked, rusty pipe with threads of fungus over it, and the light comes from the fungus.
- Locked ICE is a crust of hardened fungus. Taken: clamp, block, cage, bone shells, gel sheath, corner crystals, two-part capsule.
- Black ICE is a red-gilled toadstool; Plague's is mint, so red is free again.
- Start a drain spout, finish a glowing giant mushroom. Background a tunnel with a shaft of pale light and a slow green stream, blue to violet with the run's depth.

**Watch for:** threads easily look drawn, so few, thick, tapering and shaded; an even brick pattern behind the lines swallows them, so keep it dark and low; the low clock needs a colour that is neither green nor red.

## Session 5 as built (2026-12-27): Sewer
**The author's verdict (2026-12-27):** the mushrooms "doesn't fit like this", they look "like stamped on top of the brick wall", and "the same is somehow for the pipes too". Sewer is kept as it is; a second take is a theme of its own (Hollow, below), and the author then kept both.

- **Files:** `theme-sewer.js`, `theme-sewer.css`, the id in `build.mjs`. The engine and the other seven themes are unchanged.
- **Tiles:** dark, wet brick in two kinds (laid across, laid upright), with moss in the joints and puddles. The brick stays in place; the pipe on it turns.
- **Line:** a rusted pipe split open along its top, fungus living in the split, and a web of thin threads climbing out over the brick. Where two pipes meet, threads weave a sleeve round the joint. Live, the split fills with poison green, clots of light creep along it from the drain, the web glows, spores rise, and a small mushroom comes up beside each live pipe.
- **Turning (625 ms: 175 up, 280 round, 170 down):** the web strains and lights up as the pipe is pulled off the brick, then tears. Rags trail from the pipe while it turns, and what stays on the brick shrivels. Coming down, the threads grow back, and the web flashes once as it takes hold. The sleeves at the joints tear in two halves and reach for each other again.
- **Locked ICE:** hard, pale bracket fungus in two tiers from each corner over a thin dry crust; the line shows through the middle. It cracks and works loose while held, then the shelves break off and fall.
- **Black ICE:** a near-black toadstool with two small ones, seen a little from below, its gills burning red. It swells and shakes as it arms and throws red spores when it kills.
- **Start, finish:** a barred cast-iron drain that pours into the first pipe; a giant mushroom, dull until the line lights it from inside. When the grid cracks, it throws a cloud of spores, mushrooms come up all along the line, and every other web wakes, outwards.
- **Background:** a round brick tunnel with a shaft of daylight, hanging vines that sway, dust in the light, fungus on the walls and a slow green stream. Blue to violet with the run's depth; the stream stays green.
- **Agent's choices to judge:** "NINSEI" on the case (the street in Chiba's Night City); the clock bar is daylight blue-white, amber when low; ICE breakers shown as valve wheels; mushrooms shown from the side although the grid is seen from above, so that they read as mushrooms at a glance; heavy letters.
- **Learned:** thick threads that fork at a narrow angle read as twigs; thin ones that fork wide, with a faint film between them, read as fungus. A pale web drowns the resting pipe, so it is kept dimmer than the rust. Moss and rust from plain noise come out in square patches; bend the noise with more noise first (`wn`). A tear is only seen if the torn ends glow.
- **Checked** in headless Chromium, not on a phone: `shot.cjs check sewer` passes; about 2 to 3 s of baking on the first open, up to about 6 s with several pages baking at once. A resting frame costs about 25 ms drawn in software, against 20 to 25 for Plague in the same runs; with four pipes turning it is 32 to 35, against 27 to 28. If it stutters on the author's phone, start with the vines (`ground`).

## Session 5, second take (2026-12-27): Hollow
**The author's verdict (2026-12-27):** "keep both", so Hollow and Sewer both stay. No corrections were asked for, and nothing was said about the agent's choices below one by one, nor about smoothness on the phone. **Asked for:** "make the tiles for the black ice like hollow with growing fungus inside, and some patches here and there", with three pictures (illustrative only, nothing copied, not in the repo): ghost fungus in layered fans, tan at the lip and glowing green between the gills, on gravel and on a tree; a flooded green hall with pillars and a round tunnel.

- **Files:** `theme-hollow.js`, `theme-hollow.css` (id `hollow`), the id in `build.mjs`. The engine, Sewer and the other themes are unchanged.
- **Tiles:** slabs of old brick or cast concrete. Pipe, broken-out bed, silt, moss, threads and fungus are one height map, lit together, so the pipe lies in the wall and not on it. Patches of ghost fungus grow in the free corners of about seven slabs in ten.
- **Line:** the split of the pipe glows and lights its slab; the patches beside it light up from deep in the gills.
- **Turning (625 ms, the same split as Sewer):** the whole slab is pulled up, threads at its edges stretch and tear, it turns over a hole lit green from below, and drops back.
- **Black ICE:** a hole broken into the wall, with red-glowing fungus growing up inside. It swells over the edge as it arms and bursts out when it kills.
- **Locked ICE:** the same fungus long dead, bleached and hard, over the four corners; it cracks while held and breaks off in four pieces.
- **Start, finish:** a barred drain mouth set in the wall; a great clump in a hole of its own, asleep until the line lights it. When the grid cracks, every patch and thread wakes, outwards from it.
- **Background:** a flooded hall of pillars with a round tunnel of light at its end, mist and drifting glints. The daylight goes from sea green over blue to violet with the run's depth; the water stays green.
- **Agent's choices to judge:** black ICE glows red although the pictures are green, so it cannot be taken for the line; "CHIBA CITY" on the case; clock bar, valve wheels and letters as in Sewer.
- **Learned:** what looks stamped on is a separate picture with its own shadow. Bake it into the same height map, sink it, and let moss and silt cross its edge. Fans that all point outwards make a flower; ghost fungus needs rows that all stand up, one before the other. Clumps added to the pillars and along the finished line looked like stickers again and were taken out.
- **Checked** in headless Chromium, not on a phone: `shot.cjs check hollow` passes; about 5 to 6 s of baking on the first open, twice Sewer's, up to 14 s with several pages baking at once (most of it slabs in four lights, and the hall). A frame costs about the same as Sewer's; the runs varied too much to say more (25 to 43 ms at rest, 23 to 52 with four slabs turning, drawn in software).

**Next:** all nine themes are built and no corrections are open. The choice of themes and the setting go into README section 11 in its own docs PR, before any build.
