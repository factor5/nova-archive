# Icebreaker: ideas

Every idea for Icebreaker, built or not, in one place: the ideas the agent drafted on 2026-12-27, after the author asked to have the game "modernized visually and as a gameplay" now that it is on Phaser, and the ideas put off in Q&As (until then in `POSTPONED.md`). Ideas sit in parent groups (gameplay, controls, visual, sound, technical), then in lettered groups. The numbers stay fixed, so the author can pick ideas by number; a new idea takes the next free number.

**In discussion since 2026-12-31:** a combination of ideas from groups A to E, with a campaign over all ten themes, now called boards (`README.md` section 12). The always-on rules are picked (12.2); the special rules and the campaign's other ideas keep their status until their Q&A.

## How this list works
- **DONE:** built. `README.md` says how it works now.
- **PICKED:** the author has decided to build it; its section of `README.md` says how, and it is built in its own PR.
- **IN PART:** some of it is built; the idea says what is and what is not. The rest is not picked yet.
- **POSTPONED:** the author put it off rather than dropped it. It waits in the **Postponed** table below with where it came from, why it waits and its **return trigger**: *Next playtest* (looked at after any playtest) or *When <decision> is made*. When a trigger comes, the agent lists the ideas waiting on it and the author decides for each: keep waiting, drop it, or start on it now. Nothing leaves the table without the author's answer, and nothing on it is built without one (`../README.md`, "Postponed ideas"). Any option turned down "for later" in a Q&A or a wayfinder ticket is added here in the same commit.
- **NOT RECOMMENDED:** the agent advises against it; kept so it is not proposed again.
- **Unmarked:** not picked yet.
- **Dropped:** moves to the **Dropped** table with the date and the author's reason; never deleted.
- Every idea the author picks goes through a spec Q&A first, then its own build PR with a phone playtest and a row in the playtest log (`../README.md`, "No code before decisions"). A visual group gets a prototype of a few styles to pick from first.
- The main spec limits still apply: runs of 2 to 5 minutes, sound effects only, new text drawn from an approved plot moment and approved by the author (`README.md` section 2), no names from the book, nothing taken from the 1988 video game.
- Size is the agent's rough guess: **S** small, **M** medium, **L** large.

## What the game is like today
Read from the code, from screenshots at phone size, and from 2,000 generated grids of each size and stage (2026-12-27). These are facts about the rules and the picture; how it feels is for the author to say. The themes (group I) have since changed the last three points: the picture is no longer flat, moving backgrounds fill the empty room (the cells are no larger), and the title is cut off only in Station on the narrowest phones.

- **Icebreakers are never needed** (until 2026-12-31, `README.md` 12.4)**.** A locked tile on the built route is always locked the right way round, and more than half of the locked tiles are not on that route at all. Every grid can be cracked without breaking a lock.
- **Creeping ICE never blocked the built route** (until frost took its place, `README.md` 12.6). It only locked tiles that route does not use, so the last ICE to unlock does little harm, and even hints at where the route is not.
- **Black ICE is often out of the way.** On grids 5 to 8 it is not beside the built route in more than 4 grids out of 10.
- **The game stops growing at grid 13.** Size stops at grid 7, locked ICE at grid 12 and black ICE at grid 13; after that every grid is of the same kind.
- **Fast play is not rewarded** (until 2026-12-31, `README.md` 12.4)**.** The clock holds 99 s at most, so a quick player's bonus is mostly thrown away (the card can say "+3 s" instead of "+18 s"), and the score counts only cores.
- **Every grid asks the same question:** one entry, one core, any line that joins them. A 6×6 grid takes about 21 taps on its route.
- **The picture is flat.** Every line is the same bright cyan whether it matters or not, tiles are thin-edged boxes, and black ICE is a red square with a cross.
- **The screen is mostly empty.** Upright, the grid takes about a third of the play area's height, and the cells are smallest exactly when the grids get hard.
- **The title is cut off** on a phone while playing ("ICEBREA…").

## Where the agent would start
A proposal only; the author picks.

1. **Make the ICE matter** (1, 2, 4, with 30 and 48): small rule changes that give icebreakers, locks and frost a real job. The biggest gain for the least work.
2. **DONE** (as themes). **The new look's direction** (group I), as a prototype of three styles on one real grid, then the lines and tiles (J), the core (K) and the ICE (L) in the picked style.
3. **A reason to take risks** (19, 26 to 28): something to be greedy about on each grid, and a score that shows good play.
4. **A run with a shape** (35, 36, 38): systems, a choice of target and programs. The largest step, best decided after the first three have been played.

## Status

| Group | Status |
|---|---|
| **Gameplay** | |
| A (1 to 7), making the ICE matter | 1 built 2026-12-31, 2 and 3 picked (`README.md` 12.2); 4 dropped; the rest not picked yet |
| B (8 to 18), new ICE and new tiles | Not picked yet |
| C (19 to 24), goals within a grid | 19 built 2026-12-31 (`README.md` 12.2); the rest not picked yet |
| D (25 to 34), clock, risk and score | 28 and 33 built 2026-12-31, 30 picked (`README.md` 12.2); the rest not picked yet |
| E (35 to 44), the shape of a run | 44 built 2026-12-28; 38, 40 and 41 postponed; the rest not picked yet |
| F (45 to 50), help and learning | 47 built in part; 45 postponed; the rest not picked yet |
| **Controls** | |
| G (51 to 57), touch and keys | 55 built with the themes; 57 not recommended; the rest not picked yet |
| H (58 to 60), room on the screen | 60 not recommended; the rest not picked yet |
| **Visual** | |
| I (61 to 68), the look's direction | 61, 65 and 66 built 2026-12-27 and 2026-12-28 as ten themes and a setting (`README.md` section 11), with an icon for each (148); 144 and 146 postponed; 62 to 64 dropped; 67 and 68 not recommended |
| J (69 to 79), lines and tiles | With the themes: 69 to 71, 73, 75, 76 and 78 built; 72 and 77 in part; 74 and 79 not picked yet |
| K (80 to 86), entry point and core | With the themes: 80, 81 and 83 built; 82 in part; 84 to 86 not picked yet |
| L (87 to 98), ICE and icebreakers | With the themes: 87, 89, 91 to 93 and 98 built; 88, 90, 95 and 96 in part; 94 and 97 not picked yet |
| M (99 to 107), the poison and the HUD | With the themes: 99, 100, 104 and 106 in part; the rest not picked yet |
| N (108 to 114), the grid card and the way to the next grid | Not picked yet |
| O (115 to 123), frame, menus and game over | With the themes: 115 built; 118 and 119 in part; the rest not picked yet |
| P (124 to 130), screen-wide effects | With the themes: 126 built; 129 in part; the rest not picked yet |
| **Sound** | |
| Q (131 to 138), sound and vibration | 145 (a set per theme) built 2026-12-29 (`README.md` 9.1, 9.2), and with it 133, 134, 137 and 138, 131 in another form and the first half of 135; 132 and the rest of 135 postponed; 136 not picked yet |
| **Technical** | |
| R (139 to 143), under the hood | 139 built with the themes; 140 built with 1, 2026-12-31; 147 postponed; the rest not picked yet |

## Gameplay

### A. Making the ICE matter
The ICE that is already in the game, given a real job. Each keeps the rule that a grid can always be cracked, but "always" may now cost something.

1. **DONE** **M** **Locks that are in the way.** Some locked tiles on the route are locked the wrong way round, so you must spend an icebreaker or find a way round. A grid never needs more icebreakers than you hold, or else has a second route without them.
2. **DONE** (`README.md` 12.6) **M** **Creeping ICE that can hurt you.** Frost starts to grow on a tile and takes a few seconds to lock it; turning the tile in that time shakes it off. It may pick any tile, also one you need, because you can always answer it.
3. **DONE** (`README.md` 12.6) **M** **Creeping ICE that spreads.** It grows from a locked tile to the ones beside it instead of appearing anywhere, so you can see where it is going, and breaking its source stops it.
5. **M** **The slow icebreaker** (plot moment 3). You plant it on a tile and go on working while it eats outward, dissolving the ICE beside it one cell at a time over several seconds. Planting it early and in the right place is the skill.
6. **S** **Icebreakers worth keeping.** Each one still held when a core cracks pays a little time or score, so using one always costs something.
7. **S** **Icebreakers you earn.** Given for a quick or clean crack, or picked up on the grid (19), instead of one every 5 cores. Partly built as 19, which took the place of the one every 5 cores.

### B. New ICE and new tiles
Each would unlock later in a run, or belong to one system (35). One at a time, each with its own playtest.

8. **M** **The trace.** Once your line is live a few tiles deep, a hunter starts from the entry point and runs along it towards your line's end. Reach the core first, or turn a tile behind you to cut it off. Pressure that comes from your own line.
9. **M** **Sleeping black ICE.** Harmless until your live line passes beside it; then it arms, and you have a moment to finish or move away.
10. **M** **Walking black ICE.** It moves one cell every few seconds, showing where it will step next.
11. **S** **One-way tiles.** An arrow on the line: the signal passes in one direction only.
12. **M** **Crossing tiles.** Two lines that pass over each other without touching, so a route can cross itself.
13. **S** **Linked tiles.** Two tiles with the same mark turn together.
14. **S** **Brittle tiles.** Each turn cracks them a little; after three turns they stick where they are. Think before you tap.
15. **S** **Dark tiles.** Their line stays hidden until your live line is next to them, or until you turn them once.
16. **S** **Restless tiles.** They turn by themselves every few seconds, on a steady beat you can learn.
17. **M** **Gates and keys.** A closed gate opens once your live line touches its key somewhere else on the grid, so a branch is needed as well as a route.
18. **M** **A false core.** Two cores show and one is a decoy that costs time; a small difference in how it moves gives it away.

### C. Goals within a grid
19. **DONE** **M** **Data shards.** One or two tiles hold something extra (score, time, an icebreaker), off the shortest way. Take the detour or crack the core now? The simplest way to make every grid a decision.
20. **M** **Two cores,** both joined to one entry with a branching line.
21. **M** **Two entry points** in two colours, each with its own core, and lines that must not touch.
22. **S** **Light the whole grid.** A large bonus if every tile is live when the core cracks. Rare, and only for those who want it.
23. **M** **Choose your core.** A near one that pays little, and a guarded one that pays well, on the same grid.
24. **L** **Layers.** A cracked core opens a deeper grid inside it: the line you built stays and leads into the next one, and only the last layer counts as a core.

### D. Clock, risk and score
25. **M** **A score beyond cores.** Points for each core by its size and ICE, plus the bonuses below, with cores still shown. It would start the best score again.
26. **S** **Clean crack.** A bonus for cracking a grid in few taps, shown on the card ("clean").
27. **S** **Streaks.** Cores cracked quickly one after another raise a multiplier; a slow grid lets it drop.
28. **DONE** **S** **No time thrown away.** Time over the 99 s limit turns into score, or fills a new icebreaker.
29. **S** **A bonus that shrinks** a little with every grid, so a good run still ends (the lever named in `README.md` section 6).
30. **DONE** (faster frost, `README.md` 12.6) **S** **Keep growing after grid 13:** more ICE, new pairs of ICE types, or quicker creeping, instead of the same kind of grid for ever.
31. **S** **Black ICE that wounds first.** The first touch burns away an icebreaker or a good part of the clock; only touching it with nothing left ends the run. Perhaps on Easy only (44).
32. **M** **Jack out.** Every few grids you may leave with what you have, or go on for a higher multiplier and risk losing part of it. Changes what losing means.
33. **DONE** **S** **Buy with blood.** Give up 15 s of the clock for one icebreaker, any time.
34. **S** **Fast poison, slow poison.** The clock runs faster while your line is live and near black ICE, or slower for a moment after each clean crack.

### E. The shape of a run
35. **L** **Systems.** A run moves through systems of 4 or 5 grids: a small one, a corporation, a bank, the orbital home. Each has its own colour, one ICE type it is known for, and a harder last grid.
36. **M** **Choose the next target.** The grid card offers two grids: an easy one and a guarded one that pays more, each with small signs of its ICE.
37. **M** **A guardian grid** at the end of each system: a larger core with its own rule, such as two locks that must both be live, or ICE that answers every few taps.
38. **POSTPONED** **L** **Upgrades.** After a system, pick one of three programs for the rest of the run (39).
39. **M** **What the programs could do:** turn tiles both ways; two seconds more before frost locks; see the next grid's ICE; the first black ICE touch forgiven; one tile already right on every grid; a larger clock; shards worth double. Comes with 38.
40. **POSTPONED** **L** **An ending where the two AIs merge** (plot moment 5). After the last system, one final grid with two networks to join into one. Then the run is won, or goes on without an end.
41. **POSTPONED** **L** **Hand-made grids.** A few set pieces, best used as guardian grids (37) or as an ICE type's first grid (48).
42. **M** **Grid of the day.** One seed for everyone per date, with its own best score kept on the device.
43. **S** **No clock.** A quiet way to play: black ICE still ends the run, but the poison waits. Its own best score, or none.
44. **DONE** **M** **Easy, Normal and Hard,** through the shared setting (`../README.md` 4.8): clock, ICE and how long black ICE arms. Built 2026-12-28 (`README.md` 6.1), with a best score for each.

### F. Help and learning
45. **POSTPONED** **M** **A hint helper** (plot moment 2): the recorded mind of the dead hacker. Ask it and one tile on the route turns itself right, at the price of time or an icebreaker.
46. **S** **Show the way at the end.** At game over, the route you were missing glows on the last grid, with your own line beside it.
47. **IN PART** **S** **Show what burned you.** When black ICE ends the run, hold the picture for a second with the touching tile and the ICE lit, before the panel comes. Built: the game-over screen waits about a second while the black ICE strikes. Not built: marking the tile that touched it.
48. **S** **New ICE arrives alone.** The first grid with a new type is a little easier and built round it, so you learn it by meeting it.
49. **S** **The black ICE tip in the game's own words.** It says the cell is "about to go live", but live is the word for your line; black ICE is "armed" ([`GLOSSARY.md`](GLOSSARY.md)).
50. **S** **A How to play panel** with small pictures of each ICE type, and a shorter start screen (the engine's hook, built for Spice Run).

## Controls

### G. Touch and keys
51. **S** **Turn the other way.** A short swipe across a tile turns it that way, so three taps become one swipe. Taps work as before.
52. **S** **Tap the side.** Another way to do 51: the left half of a tile turns it left, the right half turns it right. Easy to get wrong on small cells.
53. **S** **Taps while holding.** Other tiles can be turned with a second finger while one is held; today those taps are ignored.
54. **S** **A more forgiving tap.** A tap just outside the grid's edge counts for the nearest tile.
55. **DONE** **S** **The hold you can see.** The ring that fills while you hold is drawn larger than the finger; today's thin bar is under it. Built with the themes: a ring round the tile, wider than the tile itself.
56. **S** **Keys on a computer.** Arrows move a marker, Space turns, holding Space breaks a lock.
57. **NOT RECOMMENDED** **L** **Draw the line with a finger,** the tiles turning to follow it. It takes away the puzzle: what is left is only seeing the way.

### H. Room on the screen
58. **M** **Tall grids.** Upright, grids grow in height rather than width (5×6, 5×7, 5×8), so they use the empty room and the cells stay as large as on a 5×5 grid. On its side the same grid lies down.
59. **S** **Bigger tiles on small grids.** 4×4 grids may use larger cells than today's limit of 76 px where the screen has the room.
60. **NOT RECOMMENDED** **M** **Larger grids with zoom or scrolling.** Moving the view costs time against the clock, and a drag would be mistaken for a tap.

## Visual
They change only the look, never a rule. Danger is shown by shape and motion as well as colour. Glow and depth come from soft gradients painted once into textures, with no hard outlines or thin drawn strokes. Reduced motion applies to everything that moves: it stays still, or shows its end state. Anything over the whole screen is checked on the phone for its frame rate.

### I. The look's direction
Decided on 2026-12-27 (`README.md` section 11), first in a Q&A and then over three rounds of prototypes: themes the player chooses from in the settings, instead of one style (nine prototypes, of which eight are built). On 2026-12-28 the author added the last two, a computer network, the new default, and a space station (`README.md` 11.8). Groups J to P are not picked one by one; where a theme already shows one of their ideas, the theme decides.

61. **DONE** (as themes) **L** **A new look:** soft glow on the lines, a pulse running to the core, richer ICE. The parent of groups I to P; its parts are the ideas below. Built 2026-12-27 and 2026-12-28: ten themes and the Theme setting (`README.md` 11.4 to 11.8).
65. **DONE** **M** **Depth behind the grid.** Large soft shapes drift slowly far below, instead of plain black, and move a little as the grid changes. Built: each theme has its own moving background; it changes colour with the grid (66) but does not shift.
66. **DONE** **M** **A colour for each stage.** The background's colours move a small step every grid, from cold blue to deep violet, so grid 10 does not look like grid 2. Lines and ICE keep their colours, and there is no red gold end, where black ICE would get lost. Built in every theme; violet from about grid 13.
67. **NOT RECOMMENDED** **S** **More old-screen effects** (stronger scanlines, a curved screen, flicker). They look dated and make thin lines harder to read. Today's faint scanlines go as well, with the new look (decided 2026-12-27).
68. **NOT RECOMMENDED** **L** **The grid tilted in perspective.** It looks good in a picture, but the far cells become smaller and harder to tap.
148. **DONE** **S** **An icon for each theme** on its button in Settings, in place of the strip of colours. From the author, 2026-12-28; built the same day (`README.md` 11.9).

### J. Lines and tiles
69. **DONE** **M** **Lines as soft light:** a bright middle that fades out into a glow, instead of a flat bar. Built in every theme, each with its own kind of line.
70. **DONE** **S** **Real curves.** A bend is one smooth curve, a T-junction flows together, and the round knob in the middle of every tile goes. Built: bends are curves (cut corners in Black glass), and the knob on every tile is gone; some themes keep a hub on a T-junction.
71. **DONE** **S** **Quiet until live.** Lines that are not joined are dim and cool; only the live line shines. The one change that would make the grid easiest to read. Built, as a rule for every theme (`README.md` 11.3).
72. **IN PART** **M** **Light that travels.** When a tile joins, the light runs on through it tile by tile, and it drains away when you cut the line. Built: the light runs tile by tile, and the core waits for it. Not built: the draining; a cut line fades all at once.
73. **DONE** **S** **A pulse along the live line,** soft beads of light moving from the entry point towards its end, so the direction is always clear. Built in every theme but Foundry, whose arc flickers instead.
74. **S** **The open end calls.** A small warm glow where the live line stops, so your eye finds the next tile.
75. **DONE** **S** **Tiles of dark glass:** soft edges, a faint shine at the top, a shadow below, no outline. Built as each theme's own tiles, with depth, light and shadow; glass only where the theme is.
76. **DONE** **S** **A turn with weight:** the tile lifts a little, swings past the end and settles, in the same time as now. Built: every theme has its own turn, in 625 ms instead of the old 70 (`README.md` 11.3). No swing past the end.
77. **IN PART** **S** **A press you can see.** The tile dips and lights under the finger at once. Built: the tile starts to move at the tap. Not built: a light under the finger.
78. **DONE** **S** **A click of light** when two lines meet, a tiny spark at the seam. Built: sparks, drops or spores where a live line joins.
79. **S** **Used tiles rest.** Tiles on the finished line stay lit while the rest of the grid fades, so the way you made is the picture.

### K. Entry point and core
80. **DONE** **S** **The entry point as a socket:** a soft ring of light where you jack in, breathing slowly, instead of a triangle. Built as each theme's own entry point (a network port, a generator, a heart, a syringe).
81. **DONE** **M** **The core as a jewel:** a many-sided body with light turning inside it, instead of an empty diamond. Built as each theme's own core instead of a jewel (a quantum computer, a reactor, a brain, a domed bridge).
82. **IN PART** **S** **The core wakes up.** It turns faster and brighter as your line comes nearer. Built: the core sleeps, and wakes when the line reaches it. Not built: waking little by little as the line comes nearer.
83. **DONE** **M** **Cracking the core.** A pulse runs the whole line, the core fills with light, cracks and bursts into shards. The best moment of the game deserves the most work. Built: the light runs the whole line, then the core lights up and bursts, each theme in its own way.
84. **S** **The shards fly** to the score and to the clock, so you see what you earned.
85. **S** **Cores by worth.** A better guarded core (23, 36) is larger and has more facets.
86. **S** **A trophy row.** A tiny jewel for each core cracked in this run, on the card or at game over.

### L. ICE and icebreakers
87. **DONE** **M** **Locked ICE as real ice:** a clear block over the tile with frost in its corners and small cracks inside, the line still readable through it. Built as each theme's own lock, not always ice (a clamp with frost, cipher rings, shells of bone).
88. **IN PART** **S** **Cracks that spread while you hold,** from your finger outward, until the block bursts. Built: the lock strains, cracks or opens while held, by the theme. Not built: cracks that spread from the finger.
89. **DONE** **S** **The break:** chunks of ice slide off and melt, a cold mist, and the tile underneath is free. Built: the lock flies apart in pieces, by the theme; no melting or mist.
90. **IN PART** **S** **No icebreaker left:** the ice only gives a dull flash and stays whole, so a refusal can be seen as well as heard. Built: the hold's ring has another colour when there is no icebreaker. Not built: the dull flash as it is refused.
91. **DONE** **M** **Creeping ICE that grows:** frost feathers in from a tile's edge, instead of a white flash and a finished lock. Needed for 2 and 3. Built as a look: the lock grows or closes over the tile in up to a second. Since 2027-01-01 the slow growth you can answer (2) takes its place.
92. **DONE** **M** **Black ICE as black glass:** a dark, sharp body with a red light moving deep inside, instead of a red square with a cross. Its spiked shape says danger without the colour. Built as each theme's own black ICE (a saw, a pyramid, a black hole); its light is mint in Plague, red elsewhere.
93. **DONE** **S** **Arming you can read:** the red light gathers and the spikes push out as it arms, then it stays still and open. Built in every theme; once armed it keeps moving instead of staying still.
94. **S** **Its reach shows.** The edges it can burn from glow faint red, and brighter when your live line is one tile away.
95. **IN PART** **M** **Burned:** the red runs back along your line to the entry point, tile by tile, and the grid goes dark behind it. Built: the black ICE strikes and the line's light dies before the game-over screen. Not built: the red running back along the line.
96. **IN PART** **S** **Icebreakers as small shards of light** in the HUD; one flies to the tile when it is used. Built: small lit icebreakers in the HUD, in the theme's style. Not built: one flying to the tile.
97. **S** **The icebreaker looks alive:** a small thing of many bright parts that eats into the ice (for 5, plot moment 3).
98. **DONE** **S** **Every ICE type has its own shape:** straight-edged locks, feathered frost, spiked black ICE, so they differ at a glance and without colour. Built, as a rule for every theme (`README.md` 11.3).

### M. The poison and the HUD
99. **IN PART** **M** **The clock as blood.** A soft vein or vial across the top that empties, with a darker stain spreading through it as the poison works, instead of a cyan bar. Built: the clock is a bar in the theme's own material (a lamp, fluid, a fuse of light). Not built: the spreading stain.
100. **IN PART** **S** **It beats.** A slow swell along the vein, faster as the time runs out. Built: the bar pulses in the last 10 seconds, at one pace. Not built: the slow swell before that, and the quickening.
101. **S** **The last 10 seconds close in.** The edges of the screen darken and pulse with the heartbeat, never over the grid's middle.
102. **S** **Time gained pours in.** The clock fills up with a warm glow instead of jumping.
103. **S** **Sick colours.** The glow of the whole grid turns a little green and dull as the clock gets low, and clears when you crack a core.
104. **IN PART** **S** **One clear row.** Time large and easy to read, the grid's number small, icebreakers bigger than today. Built: one framed row with the time, the grid's number and the icebreakers. The time is only a little larger than the number.
105. **S** **What this grid holds:** small signs for its ICE types beside the grid's number.
106. **IN PART** **S** **The whole title.** On a phone the top bar has no room for "ICEBREAKER" while playing: smaller letters, or the score without its "Best". Built: smaller, closer letters on narrow phones. In Station it is still cut short at 360 px (`README.md` 11.7).
107. **S** **Passing your best:** a soft gold shimmer over the score the moment you beat it.

### N. The grid card and the way to the next grid
108. **M** **Through the core.** The view dives into the cracked core and the next grid opens out of its light, instead of a dark card over a frozen grid.
109. **S** **The next grid builds itself:** tiles arrive in a soft wave from the entry point. The clock waits until it is done.
110. **S** **A lighter card.** The words stand beside or below the finished line, which keeps glowing, instead of a dark cover over everything.
111. **S** **A picture of the new ICE** next to its line, moving as it does on the grid.
112. **S** **A shorter card when there is nothing new:** only the time gained, over the way to the next grid; the full card only for new ICE or a story line.
113. **S** **Numbers that count:** the time and score count up quickly.
114. **M** **A story that goes somewhere.** The card lines come in an order that slowly tells who your employer is (plot moment 4), instead of at random. New lines need the author's approval.

### O. Frame, menus and game over
115. **DONE** **M** **The frame redrawn soft:** dark glass with light inside its edge, instead of thin cyan lines and circuit corners. Built as each theme's own frame (`README.md` section 5).
116. **S** **The frame answers the grid:** a wave of light when a core cracks, a cold edge when frost comes, red while black ICE arms.
117. **S** **The frame gathers frost** as the run goes deeper.
118. **IN PART** **S** **Panels as frosted glass** with soft edges and the grid's glow behind them. Built: panels in each theme's own material. Not built: the grid's glow showing through.
119. **IN PART** **S** **Buttons with light in them** that press in, instead of flat cyan blocks. Built: buttons with light and depth in each theme's style. Not built: pressing in.
120. **M** **Two different ends.** Out of time: the light drains from the grid and the panel is dull green. Burned: the panel is cracked black glass with red under it.
121. **S** **The run's record at game over:** the cores as a row of small jewels, with the longest streak and the time played (the engine's hook, built for Spice Run).
122. **S** **The best score as a lit jewel** that flashes when it is beaten.
123. **S** **The last grid stays visible** above the game-over panel, for 46 and 47.

### P. Screen-wide effects
124. **M** **Glow over the whole picture** (Phaser 4 effects). Checked on the phone first; glow painted into textures (69) may be enough.
125. **S** **A held breath:** two or three frozen frames as the core cracks (none in tests or with reduced motion).
126. **DONE** **S** **A soft ring** that spreads through the tiles from the cracked core. Built in every theme, as a ring or as a wave that runs from tile to tile.
127. **S** **A small shake** when black ICE burns you (none with reduced motion).
128. **S** **Colours splitting** for a moment as you are burned, and only then.
129. **IN PART** **S** **Dust of light:** a few faint specks drifting over the grid, drawn towards your live line. Built only where a theme has it (dust in Biomech, spores in Hollow), and not drawn towards the line.
130. **S** **A shadow at the edges** that keeps the eye on the grid.

## Sound
Sound effects only, no music.

### Q. Sound and vibration
131. **DONE** in another form (`README.md` 9.1): each join sounds fuller and heavier, not a note higher, as a scale sounds playful. **S** **Turns that climb.** Each tile that joins the live line sounds one step higher, so a good stretch builds up like a scale. The sound of getting it right.
132. **POSTPONED** **S** **A line that hums.** A quiet tone under the game that grows fuller as the live line gets longer.
133. **DONE** (`README.md` 9.1: a soft click and a deep thunk, with small differences each time) **S** **A softer click** for the turn, with small differences each time, since it is heard hundreds of times in a run.
134. **DONE** (`README.md` 9.1, each theme in its own material) **S** **Ice that sounds like ice:** creaks while you hold, a real crack when it breaks, a faint crackle where frost grows.
135. **DONE** the growl as it arms (`README.md` 9.1); **POSTPONED** the louder growl when the line is near. **S** **Black ICE you can hear:** a low growl as it arms, louder when your line is one tile away.
136. **M** **The core's crack in three parts,** matched to 83: the pulse runs, the core rings, the shards fall.
137. **DONE** the tick as a tile locks in (`README.md` 9.1); a join's tick is stronger too, as in the samples, for the author to confirm (`README.md` 9.2). **S** **A light tick in the hand** for every turn, and a stronger one when a tile joins the live line. Behind the vibration setting.
138. **DONE** (`README.md` 9.1) **S** **The heartbeat quickens** through the last 10 seconds instead of keeping one pace.
145. **DONE** (`README.md` 9.1, decided 2026-12-28, built 2026-12-29) **L** **Sound effects and vibration of its own for each theme.** From the themes build Q&A, 2026-12-27; postponed until the author had played the built themes.

## Technical

### R. Under the hood
139. **DONE** **M** **Tiles painted once.** Lines, tiles and ICE as textures instead of shapes drawn anew every frame. Glow, frost and soft edges need it, so it comes with the first visual group. Built 2026-12-27: each theme's pictures are made once and kept as textures (`README.md` 11.5).
140. **DONE** **M** **A solver in the tests** that plays by the real rules, including locks and icebreakers. It must come with 1, where a grid is no longer solvable simply because of how it was built.
141. **M** **Better grids.** The generator throws away dull ones: black ICE far from every route, routes that hug the edge, a much shorter way than the one it built.
142. **S** **Start at grid N,** a playtest setting as in Spice Run, so the author can try grid 8 without playing the first seven.
143. **S** **More in the tuning tables:** which ICE comes when, as one list by grid number, so a new type or a new order is a change of values.

## Postponed
Asked after the Foundry playtest (2026-12-28) about 38, 40, 41, 45 and 147, the author said "later": all five keep waiting for the next playtest.

| Idea | From | Why it waits | Return trigger |
|---|---|---|---|
| 45. A hint helper: the recorded mind of the dead master hacker advises on a grid (plot moment 2) | Spec Q&A, 2026-11-29 | Scope rule: only if the game sticks | Next playtest (the first on Phaser) |
| 40. An ending where the two AIs merge (plot moment 5) | Spec Q&A, 2026-11-29 | Scope rule; the run is endless today | Next playtest (the first on Phaser) |
| 38. Upgrades | Spec Q&A, 2026-11-29 | Scope rule | Next playtest (the first on Phaser) |
| 41. Hand-made levels | Spec Q&A, 2026-11-29 | Scope rule; every grid is generated | Next playtest (the first on Phaser) |
| 144. A simple story that leads from theme to theme: completing one reveals the next part of the story and the next theme, and revealed themes can then be chosen and replayed one by one. With a new opening theme as the default, and perhaps ten themes in all (both planned on 2026-12-28 without the story: `README.md` 11.8) | Themes build Q&A, 2026-12-27 (the author's idea) | Needs its own Q&A (what completing a theme means in an endless run, and the story); the themes come first | Once the author has played the built themes |
| 132. A line that hums: a quiet tone that grows fuller as the live line gets longer | Sound Q&A, 2026-12-28 | Close to the drone the author found "too loud and distracting" in Deadly Zone; the new sounds are silent between the moments | Next playtest with the themes' own sounds |
| 135, second half. Black ICE growls louder when your line is one tile away | Sound Q&A, 2026-12-28 | It gives the player a new hint, which affects the difficulty | Next playtest with the themes' own sounds |
| 146. The Sewer theme, or a new theme in its place | Themes build Q&A, 2026-12-27 | The author may replace it; its prototype stays on `prototype/icebreaker-look` | When 144 is decided |
| 147. Keep a theme's pictures on the device (0.4 to 1.1 MB each), so later opens are quick | Themes build Q&A, 2026-12-27 | Making them behind the start screen may be enough | Next playtest (Foundry), if the wait on first open bothers the author |

## Dropped

| Idea | From | Dropped | Reason |
|---|---|---|---|
| 62. Style A, light in the dark: tubes of soft light on near-black glass | Ideas list, 2026-12-27 | 2026-12-27 | Prototype round 1: "A bit childish, low detail, drawings" |
| 63. Style B, inside the ice: the grid in a block of cold, clear ice | Ideas list, 2026-12-27 | 2026-12-27 | Prototype round 1: the same verdict as 62 |
| 64. Style C, a city of data: tiles as low blocks of light seen from above | Ideas list, 2026-12-27 | 2026-12-27 | Prototype round 1: "more promising but still drawn in low quality, and the tiles are still loose"; the nine themes took its place |
| 4. Icebreakers break black ICE too, by press and hold | Ideas list, 2026-12-27 | 2026-12-31 | The author saw no reason to want it; black ICE stays the one thing to fear (`README.md` 12.2) |
