# Spice Run: ideas

Every idea for Spice Run, built or not, in one place: the improvement ideas collected after the game passed the success test (until 2026-12-23 in `README.md` section 10), the ideas for later harder steps (until then in `levels-spec.md` 2.6), the ideas put off in Q&As and wayfinder tickets (until then in `POSTPONED.md`), the open candidates the docs named, and the visual ideas the agent drafted on 2026-12-23 after the move to Phaser. Ideas sit in parent groups (gameplay, controls, technical, visual), then in lettered groups. The numbers stay fixed, so the author can pick ideas by number and older docs that say "idea 4" still point at the right one; a new idea takes the next free number.

## How this list works
- **DONE:** built. `README.md` says how it works now (section 4, and `levels-spec.md` section 2 for each level) and `HISTORY.md` how it was decided and built.
- **PICKED:** the author has decided to build it; its section of `README.md` says how, and it is built in its own PR.
- **POSTPONED:** the author put it off rather than dropped it. It waits in the **Postponed** table below with where it came from, why it waits and its **return trigger**: *Next playtest* (looked at after any playtest) or *When <decision> is made*. When a trigger comes, the agent lists the ideas waiting on it and the author decides for each: keep waiting, drop it, or start on it now. Nothing leaves the table without the author's answer, and nothing on it is built without one (`../README.md`, "Postponed ideas"). Any option turned down "for later" in a Q&A or a wayfinder ticket is added here in the same commit.
- **NOT RECOMMENDED:** the agent advises against it; kept so it is not proposed again.
- **Unmarked:** not picked yet.
- **Dropped:** moves to the **Dropped** table with the date and the author's reason; never deleted.
- Every idea the author picks goes through a spec Q&A first, then its own build PR with a phone playtest and a row in the playtest log (`../README.md`, "No code before decisions").
- The main spec limits still apply: runs of 2 to 5 minutes, sound effects only, new text drawn from a plot moment and approved by the author (`README.md` section 2).
- Size is the agent's rough guess for ideas not built yet: **S** small, **M** medium, **L** large.

## Status

| Group | Status |
|---|---|
| **Gameplay** | |
| A (1, 10, 23), levels and the run | 1 and 10 built; 23 not taken up |
| B (3, 4, 6, 7, 8, 11, 12), new things in the levels | All built (levels 1 to 10) |
| C (13 to 19), harder steps for later levels | 13, 14 and 18 built (levels 5, 6 and 9); 15 to 17 and 19 not picked yet |
| D (2, 20), spice and score | 2 built (rich patches, level 8); 20 an open candidate |
| E (5), polish | Built; peak noise dropped |
| **Controls** | |
| F (9), noise | Not recommended |
| **Technical** | |
| G (21, 22), after the Phaser port | 21 postponed; 22 not picked yet |
| **Visual** | |
| H (26 to 34, 153), frame | 26, 27 in part, 31, 32, 33 and 153 built 2026-12-25 as a wind-worn rock ledge (style C of the prototype, `README.md` 10.11); 28, 29, 30 and 34 dropped |
| I (35 to 43), menus and panels | 35, 36, 38 to 40, 42 and 41 in part picked 2026-12-25 (`README.md` 10.12), with a shorter start screen and a How to play panel (those two built the same day); the material, weathered parchment, picked from the prototype; all built the same day; 37, 43 and 41's worm marks dropped |
| J (44 to 54), HUD | Picked 2026-12-25 (`README.md` 10.13), with 145: 44, 45, 48, 50, 51 and 53, and 46, 47, 52 and 54 in part; 49 dropped. Style B of the prototype (sand and soft light) with the sound-wave bars, and smaller buttons, picked the same day; all built 2026-12-26 |
| K (55 to 62, 149 to 151), the player | 55 to 60 built 2026-12-23 (`README.md` 10.5); 61 and 62 dropped; 149 to 151 built 2026-12-25 (`README.md` 10.10), 149 in place of 55 and 59 |
| L (63 to 75, 146 to 148), the worm | 63 to 69, 71, 73 and 74 built 2026-12-23 in style B (ridged) from the prototype (`README.md` 10.6); 70, 72 and 75 dropped; 146 to 148 built 2026-12-24 from the sand prototype (`README.md` 10.8) |
| M (76 to 83), sand and the world | Picked 2026-12-24 (`README.md` 10.7): 76 to 81 and 83, open flats (style C of the prototype); 82 dropped. 76, 77, 79, 80 and 83 built 2026-12-24 (build 1, the sand and the light source), 78 and 81 with the storm (build 3) |
| N (84 to 90), day, night and light | Picked 2026-12-24 (`README.md` 10.7): 84, 86 to 88; 85 not recommended; 89 moved to P and built with it, 90 to U. 86 built 2026-12-24 (build 1); 84, 87 and 88 with build 2 |
| O (91 to 97), the storm | All picked 2026-12-24 (`README.md` 10.7), layered dust (style A of the prototype); built 2026-12-24 (build 3) |
| P (98 to 104), spice and rich patches | All picked 2026-12-24, with 89 and 124 (`README.md` 10.9): loose dust in rose gold, picked from the prototype; built 2026-12-24 |
| Q (105 to 109), rocks | 105 to 107 picked 2026-12-24 with M, N and O (`README.md` 10.7), sandstone ledges (style B of the prototype); 108 and 109 not picked yet |
| R (110 to 115), water and the device | Picked 2026-12-26 (`README.md` 10.14), 113 in part; style B of the prototype (worn and dusty), with a soft ring round the device on its rock; all built 2026-12-26 |
| S (116 to 120), visions | Not picked yet |
| T (121 to 125), riding | 124 built 2026-12-24 with group P (`README.md` 10.9); 121 built 2026-12-25 as part of 151 (`README.md` 10.10); the others not picked yet |
| U (126 to 131), the vision card | Not picked yet |
| V (132 to 136), hits, deaths and game over | Not picked yet |
| W (137 to 141), screen-wide effects | Not picked yet |
| X (142 to 145), milestones and progress | 144 built with 79 and 80 (`README.md` 10.7); 145 built with the HUD (`README.md` 10.13); the others not picked yet |

The frame (group H, `README.md` 10.11) was built 2026-12-25 and waits for the author's phone playtest. The looks built before it (groups K to P, 105 to 107, 124) were played on the phone: "the game plays very well now" (the author, 2026-12-25). Each new level or feature starts with the author's Q&A. Open candidates: ripening spice (20), a harder step for a level after 10 (group C), and the visual ideas not picked yet (groups Q to X), taken a group at a time, each with a prototype of a few styles to pick from. The postponed ideas' trigger, the next playtest, came with that playtest, and the author keeps both waiting (2026-12-25): 21 until the next one, 152 until the visual groups are done.

## Gameplay

### A. Levels and the run
Levels (10) are the frame for the others: stages within one run rather than separate games from a menu, so a run still lasts 2 to 5 minutes and the score stays "spice collected". The vision card (1) makes the break between levels and carries the story. The level plan and its design are in [`levels-spec.md`](levels-spec.md).

10. **DONE** **Levels.** Each level ends after a set amount of spice, then the next starts harder or with something new: goals within a run, a sense of progress, and a place for new features. From the author.
1. **DONE** **Spice visions.** At spice milestones a short vision: a dotted line shows where the worm will head next for a few seconds, with one line of story text. A reward for scoring that gives the run stages. From Claude (plot moment 2). Built in two parts: the vision card between levels gives the story line; the worm-path vision is level 9 (author, 2026-12-03: every fifth spice, with slow motion, no story text; `levels-spec.md` 2.12).
23. **M** **Start from a level you have reached**, as a menu. Not taken up; starting at a chosen level exists only as a playtest setting (`README.md` section 11).

### B. New things in the levels
3. **DONE** **Something new for long runs.** A second worm, or a storm that comes in waves instead of a steady crawl. From Claude. Both built: the second worm (level 7), storm waves (level 8).
4. **DONE** **Ride the worm.** When the worm surfaces next to you while you are silent, a quick tap mounts it. You steer it for a few seconds, sweeping up spice, then it dives and you are on foot again. The big twist: the hunter turns into a reward. A worm stuck in a water puddle could be the moment to climb on. From Claude (plot moment 5). Built for level 10 (author, 2026-12-03: mount a worm stuck in the water, or a surfaced worm close by while silent, with a Ride button; 10 s ride with Dismount; steer and sweep spice; the storm still kills; `levels-spec.md` 2.13).
6. **DONE** **Water.** A flask on the sand, poured as a puddle that traps the worm for a moment. A defensive tool, limited to one per level so it does not remove the danger. From the author. Built (level 6).
7. **DONE** **The worm dives.** From time to time it goes under the sand, can change direction while hidden, then surfaces somewhere new, with a warning and only its sound and a small wave to give it away. From the author. Built (levels 3 and 4).
8. **DONE** **Night.** At night the worm is harder to see; you play by sound and by the noise meter. Its rings and sound stay clear, so danger never depends on sight alone. From the author. Built (level 2, and from level 4).
11. **DONE** **Rocks.** One to three patches of rock; the worm cannot go onto rock, so standing on it is safe. A refuge, not a fortress: no spice on rock, and the storm still comes. From the author. Built (every level).
12. **DONE** **A noise device.** Found among the rocks, one per level. Planted on the sand, it beats out a rhythm that draws the worms more strongly than your steps, so you can run freely; the worms circle it before one swallows it (until 2026-12-26 it beat for 8 s and the first worm to touch it swallowed it). The opposite of walking without rhythm (plot moment 4). From the author. Built (level 7).

### C. Harder steps for later levels
From level 5 difficulty rises in a different way each level, one step picked in that level's Q&A, the same step on Easy, Normal and Hard (author, 2026-12-01: "keep rising and decide for each next level"; `levels-spec.md` 2.6). Levels 7, 8 and 10 took no extra step.

13. **DONE** **A faster worm.** While it hunts, the worm is faster and speeds up faster. Built (level 5).
14. **DONE** **Sharper hearing.** The worm hears you at a lower noise. Built (level 6).
15. **S** **Sharper turning:** the worm turns faster, so a late sidestep throws it off less often.
16. **S** **More dives:** shorter time above the sand between dives, so it comes up somewhere unexpected more often.
17. **S** **A faster storm:** less time to pick a route, and spice pushes it back a little less.
18. **DONE** **Longer hunts.** A worm that loses you keeps searching where it last heard you before it roams. Built (level 9).
19. **S** **Scarcer spice:** fewer pieces on the sand at a time, or spread further apart.

### D. Spice and score
2. **DONE** **Spice that pays for risk.** Spice grows in value the longer it lies on the sand, or rare rich patches (3 to 5 together) appear far away or near the worm's path. Makes greed vs noise a decision on every pickup. From Claude. Rich patches built (level 8; author, 2026-12-01: fits the book, though spice blows are not on the plot page); the other half is idea 20.
20. **M** **Ripening spice:** spice grows in value the longer it lies on the sand (the half of idea 2 not taken up yet). An open candidate.

### E. Polish
5. **DONE** **Polish.** A warning before the worm surfaces; near-miss feedback (sound and vibration when it barely misses); a stats line on the game-over screen (time survived, peak noise, near misses). From Claude. Built: the surfacing warning (the ring), near misses and the stats line (`README.md` 10.4). Peak noise dropped (see Dropped).

## Controls

### F. Noise
9. **NOT RECOMMENDED** **Rhythm-based noise.** Noise depends on keeping an irregular step, as in the book, not just on speed. From Claude. It makes the touch control harder to judge, and that control took two playtest rounds to get right.

## Technical

### G. After the Phaser port
21. **POSTPONED** **S** **Rocks scaled when the phone turns.** Today a turn scales every position across and down but keeps each rock's size, and places nothing again, so spice or the player can land on a rock until the next step pushes them off (see Postponed).
22. **M** **Vision routes that stay right.** A vision's route goes wrong when you make new noise, the storm takes the device, you mount or dismount (both draw from the worms' random stream), or the second worm surfaces (it has no route). The port kept these limits and named fixing them as a new idea (`HISTORY.md` 12.3).

## Visual
Drafted by the agent on 2026-12-23, after the author asked for "as many ideas as possible" to improve the look now that the game is on Phaser, as Long Tour's look was. None is picked yet. They change only the look and the sounds that go with it, never a rule, and each keeps the game's art rules (`README.md` section 4, Art): danger shown by shape and motion, not only colour, and as clear at night as by day. Reduced motion applies to everything that moves: it stays still, or shows its end state. Anything drawn over the whole field (glows, blur, particles by the hundred) needs a frame-cost check on the phone. Words or marks on screen are made up or generic, with no names from the book.

### H. Frame around the play area (`frame.js`, `frame.css`)
Decided 2026-12-25 (`README.md` 10.11): the frame redrawn soft (153) before anything is added to it; as a wind-worn rock ledge (style C of the prototype). Built 2026-12-25.

26. **DONE** **S** The dune-wave edge under the top bar drifts slowly sideways, like wind moving sand.
27. **DONE** **S** The corner stars turn slowly, and spin once at each level cleared. Built in part: only the turn at each level cleared (the turning all the time is dropped).
31. **DONE** **S** The frame cools to blue-grey and silver at night, and back to gold by day. Reads the shared light source (`README.md` 10.7).
32. **DONE** **S** The frame's edge darkens and roughens on the storm's side as the storm comes close. Reads the shared light source (`README.md` 10.7). Built: it darkens and gathers dust at the top; the rock does not roughen.
33. **DONE** **M** Wear on the frame that grows level by level: scratches, chipped diamonds, sand caught in the corners. Kept subtle: mostly the sand in the corners. Built: the sand, and the corner stars' gold a little duller; no scratches or chipped diamonds.
153. **DONE** **M** The frame itself redrawn: soft carved stone with worn gold (picked from the prototype: a wind-worn rock ledge), lit from the top left like the rocks, with whole diamonds that fit the narrow border, instead of thin gold line drawing. Built (`README.md` 10.11).

### I. Menus and panels (start, pause, settings, game over)
The panel layout is the shared shell's (`engine/shell.js`) and the same for every game; these change only the look, through this game's `frame.css`. Decided 2026-12-25 (`README.md` 10.12), with optional engine hooks for How to play, the run record and the best score.

35. **DONE** **S** Panels as a weathered map or scroll: torn edges, a faint fold line, a stain of spice in a corner.
36. **DONE** **S** A wax-style seal stamped on the start panel, an eight-point star in spice orange.
38. **DONE** **S** Buttons as carved sandstone tiles that press in, with a gold rim on focus.
39. **DONE** **S** Settings rows separated by a thin dune-wave rule instead of plain lines.
40. **DONE** **S** Game over "Taken by the worm": the panel's edge torn by a ring of teeth marks; "Lost in the storm": the panel half buried in drifting sand.
41. **DONE in part** **M** A run record at game over: levels as a row of diamonds (filled for each cleared), the spice, the time, the near misses as small worm marks. Picked without the worm marks: the near misses stay in the line below (see Dropped).
42. **DONE** **S** The best score shown in a gold cartouche, with a glint when it is beaten.

### J. HUD
Decided 2026-12-25 (`README.md` 10.13): looks only, in sand and soft light (style B of the prototype).

44. **DONE** **M** The noise meter as a curved gauge or a row of sound-wave bars that grow and ripple with your steps, instead of a flat bar. Picked: the bars.
45. **DONE** **S** The hearing mark on the meter as a small worm-head icon, so it reads as "the worm hears from here".
46. **DONE in part** **S** The meter shakes slightly and glows hot while the worm hears you (none with reduced motion), alongside the LOUD label. Picked: the glow, not the shake.
47. **DONE in part** **S** The level's spice as a row of small spice diamonds that fill as you collect, beside or instead of "5/12". Picked: one diamond beside the number.
48. **DONE** **S** The level number in a small carved badge at the top right.
50. **DONE** **S** The joystick as a ring of sand with a smooth stone thumb, the silent ring as a fine dotted line of grains.
51. **DONE** **S** The joystick leaves a faint sand ripple where the thumb first lands.
52. **DONE in part** **S** The item buttons with a soft gold glow while usable, and grey cracks over them while dimmed on rock. Picked: a faint glow, not the cracks; the buttons also become smaller, with labels only the first time.
53. **DONE** **S** The Ride button pulses with the worm's own glow while the chance lasts, so the two read as one.
54. **DONE in part** **S** The status line under the meter slides in and out when it changes, instead of switching at once. Picked: a soft fade, not a slide.

### K. The player
55. **DONE** **M** A real top-down figure instead of the disc: a small hooded walker in a cloak, with a clear front. Built: a painted, slim hooded walker (`README.md` 10.5).
56. **DONE** **S** The figure faces where it walks.
57. **DONE** **S** Footprints left in the sand behind you that fade after a few seconds: close and neat while silent, far apart and scuffed while running.
58. **DONE** **S** A small puff of sand at each footstep while running, none while walking silently.
59. **DONE** **S** The cloak trails and flaps more at a run, hangs still when you stand.
60. **DONE** **S** A soft halo or shadow under the player, so you are always easy to find on the sand and at night. Built as the shadow alone, no halo (author, 2026-12-23).
149. **DONE** **M** The player as a walker in a stillsuit, seen from above at a slant, instead of the hooded walker and its cloak (55, 59). Decided 2026-12-25 (`README.md` 10.10).
150. **DONE** **S** The silent walk crouched low, so the figure shows that you are silent. Decided with 149.
151. **DONE** **M** Riding, the player stands on the worm's back and turns it with a hook line in each hand. Decided with 149.

### L. The worm
63. **DONE** **L** A real worm body instead of the ridge: a long segmented body rising from the sand, its segments following the head, thicker near the head and tapering behind. Built: a ridged body, style B (`README.md` 10.6).
64. **DONE** **M** A round mouth at its head with rings of teeth, opening wider while it hunts and closing while it roams.
65. **DONE** **S** Sand pouring off its back as it surfaces, and a churned furrow it leaves behind that fades (since 146 a short, faint trough).
66. **DONE** **S** The sand bulges ahead of a hunting worm, a bow wave that grows with its speed.
67. **DONE** **M** Surfacing as an eruption: a crater of sand opens, grains fly up, the body arches out (on the closing warning ring).
68. **DONE** **M** Diving as a sweep: the body arches and slides down head first, the sand closing over it.
69. **DONE** **S** Under the sand, the small wave becomes a moving hump of sand with grains trickling off it (still only every 1.6 s, as now).
71. **DONE** **S** A hunting worm's head darkens and its mouth glows a deep orange inside, so a hunt reads at a glance (with the rings, never instead of them).
73. **DONE** **S** The worm stuck in water: steam or spray rising from where its body meets the puddle, and the body coiling.
74. **DONE** **S** A worm swallowing the device: its mouth closes over it with a burst of steel sparks.
146. **DONE** **M** The worm sunk in the sand: its sides fade into the sand and only its back shows, a smooth body with faint ridges, small banks close to the sand's colour (none round the head), a short faint trough and no shadow. From the sand prototype, 2026-12-24 (`README.md` 10.8).
147. **DONE** **S** The worm in a pale, dusty yellow ochre by day instead of brown; moonlit blue-grey at night (`README.md` 10.8).
148. **DONE** **S** Now and then (rarely) one hump of the worm's back rises and rolls from the head to the tail (`README.md` 10.8).

### M. Sand and the world
Decided with N and O on 2026-12-24 (`README.md` 10.7): the sand is one soft texture per level, lit by one light source fixed at the top left, with one wind from the storm.

76. **DONE** **M** Real dunes: soft light and shadow sides across the field instead of lines, with crests that catch the light.
77. **DONE** **S** Wind ripples on the sand, fine wavy lines that drift slowly with the wind.
78. **DONE** **S** Sand grains blowing across the field in thin streams, more as the storm comes close and in a surge.
79. **DONE** **M** The sand's colour changes by level: pale gold, deep orange, red-brown (no ash grey, which would blur into the grey rocks; 144 folded in: redder and darker deeper in), so every level looks like a new stretch of desert. From the prototype: gentler, pale gold at level 1 to deep orange at level 10, no red-brown.
80. **DONE** **S** Small details on the sand: bleached bones, half-buried old machinery, dead plants, for variety (no use in play).
81. **DONE** **S** Dust devils: small whirls of sand that cross the field now and then (look only). Kept by the author against the agent's advice; always moving with the wind, never from a ring, by day only.
83. **DONE** **S** The field slopes darker toward the edges where the worms surface, as deep sand.

### N. Day, night and light
Decided with M and O on 2026-12-24 (`README.md` 10.7): night is a tint from the shared light source, and the light stays at the top left for the sun and the moon.

84. **DONE** **M** The sun's angle shown by long shadows from rocks, the worm and the player, falling one way by day.
85. **NOT RECOMMENDED** **S** Heat haze over the day sand: a gentle wavering near the bottom of the field. It distorts the field and costs frame time, as the dropped heat shimmer (75).
86. **DONE** **M** Night falls as a dusk: the sand turns orange, then violet, then night blue over the fade, instead of straight to blue.
87. **DONE** **S** Stars over the night sand, faint and still; one or two moons as pale discs in a corner. The view is top-down with no sky: built as faint glints on the night sand, no moons.
88. **DONE** **S** Moonlight: pale highlights on the dune crests and rock edges at night.
89. **DONE** **S** Spice glows softly at night, so it reads as the brightest thing on the sand. Moved to group P on 2026-12-24 (decided with 98).
90. **S** Dawn on the vision card after a night level: the card's backdrop warms from blue to gold. Moved to group U on 2026-12-24 (decided with 126).

### O. The storm
Decided with M and N on 2026-12-24 (`README.md` 10.7): 78, 93 and 96 are one grain system on the shared wind.

91. **DONE** **M** A deeper storm band: layers of dust moving at different speeds, darker at the back, lighter at the front.
92. **DONE** **S** Lightning flashes inside the storm now and then, brighter in a surge (no flashing with reduced motion, and never a fast strobe). The band only, with a soft distant thunder roll.
93. **DONE** **S** Grains thrown ahead of the storm's front, landing on the sand.
94. **DONE** **S** The sand darkens just ahead of the front, its shadow falling across the field.
95. **DONE** **S** The front pulls back with a visible gust when spice pushes it back.
96. **DONE** **M** In a surge the whole field tints dusty brown and grains streak across it; in a lull it clears.
97. **DONE** **S** Things the storm takes (spice, the flask, the device) are buried with a small swirl, instead of just vanishing.

### P. Spice and rich patches
Decided with 89 (group N) and 124 (group T) on 2026-12-24 (`README.md` 10.9): looks only; loose dust in rose gold, picked from the prototype and built the same day.

98. **DONE** **S** Spice as a cluster of small glowing grains instead of one disc, with a soft glow.
99. **DONE** **S** Spice glints now and then, a tiny star of light.
100. **DONE** **S** Spice rises as a small puff of orange dust when it appears.
101. **DONE** **S** Picking up spice: grains fly to the HUD's counter, and a short orange sparkle where it lay.
102. **DONE** **S** The spice target's last piece flashes brighter, so you know which one clears the level. Decided as a change of the HUD's counter when one is left to gather, since any piece on the sand clears the level.
103. **DONE** **S** Rich patches as a spice blow: a small eruption of orange dust as they appear, and a stain of orange on the sand around them.
104. **DONE** **S** Rich patch pieces drift a little and shimmer as they fade, instead of only fading.

### Q. Rocks
105 to 107 were taken with M, N and O on 2026-12-24 (`README.md` 10.7): rocks painted once per level, lit from the top left, a crisp shape with no drawn edge.

105. **DONE** **M** Rocks with depth: a lit top, a shadowed side, a shadow cast on the sand, so they stand up out of the sand.
106. **DONE** **S** Small stones and gravel scattered around each rock.
107. **DONE** **S** Sand drifted against the rocks on the storm's side.
108. **S** When you step onto rock, a faint safe-ring glows round its edge while a worm hunts you there.
109. **S** A worm circling a rock leaves a curved furrow round it.

### R. Water and the device
Decided 2026-12-26 (`README.md` 10.14): looks only, worn and dusty (style B of the prototype).

110. **DONE** **S** The flask with a cork and a strap, lying on its side, with a small glint.
111. **DONE** **S** Pouring: a splash of drops that land and spread into the puddle, instead of the puddle just appearing.
112. **DONE** **S** The puddle shrinks and its edge darkens as it dries, with small ripples on its surface.
113. **DONE in part** **S** The device as a tall stake with a ringed head, which hammers visibly on each thump. Picked: the tall stake and the hammering, not the ringed head.
114. **DONE** **S** Each thump throws up a small puff of sand round the device, beside the ring.
115. **DONE** **S** Sound rings from the device as rippling sand, like the worm's hunting rings, so the two read as the same kind of thing (noise in the sand).

### S. Visions
116. **M** A vision as a ghostly echo: each worm's route drawn as a faint ghost worm moving ahead along it, instead of only dots.
117. **S** The screen's colours drain toward sepia during a vision, with the haze; everything but the routes and the player.
118. **S** Fine glowing grains drift slowly upward during a vision.
119. **S** A ripple across the screen as a vision starts and as it ends.
120. **S** The route's dots pulse along the route, from the worm's head outward, so the direction is clear at a glance.

### T. Riding
121. **DONE** **S** You drawn sitting on the worm's head, holding on, with your cloak flying. Folded into 151 on 2026-12-25: standing on its back with hook lines, and no cloak (`README.md` 10.10).
122. **S** A great spray of sand thrown up on both sides of the ridden worm.
123. **S** Speed lines in the sand ahead of the ridden worm.
124. **DONE** **S** Spice swept up by the ride flies up in a stream to the counter.
125. **S** The ride's time left as a ring of gold that shrinks round the worm's head, beside the flicker at the end.

### U. The vision card (between levels)
Idea 90 (dawn on the vision card, group N) is decided with this group.

126. **M** A vision scene behind the card's words: a slow, drawn landscape for each vision line (the desert ahead, dawn over the storm, riders on worms, walkers without rhythm), simple shapes only.
127. **S** The card's words fade in one line after another.
128. **S** "Level n cleared" in a carved, gold serif like the frame's title.
129. **S** What comes next shown with a small icon (moon, wave, flask, device, two worms, storm, eye, rider).
130. **S** The card's bar as a line of spice diamonds that empty one by one.
131. **S** The spice total counts up quickly to the run's total.

### V. Hits, deaths and game over
132. **M** Taken by the worm: the worm's mouth closes over you, the sand caves in, and the screen goes dark from the edges.
133. **M** Lost in the storm: sand covers the screen from the top, the player fades into the dust.
134. **S** A near miss: the screen's edge flashes briefly, and the sand spray is bigger.
135. **S** A slow-motion moment at death (none in tests or with reduced motion).
136. **S** The game-over shake with sand falling across the screen.

### W. Screen-wide effects
137. **S** A soft vignette, darker toward the storm's side. Would read the shared light source (`README.md` 10.7).
138. **S** A gentle camera tilt or zoom toward a surfacing worm close by (none with reduced motion).
139. **S** A film-grain or sand-grain texture over the field, very faint.
140. **M** Light bloom on spice, the device's rings and the visions (Phaser 4 effects); a frame-cost check on the phone first.
141. **S** A heat-wave distortion along the field's bottom edge by day. The same case as 85, not recommended (2026-12-24); decided with group W.

### X. Milestones and progress
142. **S** Each level's new feature shown the first time it appears with a short highlight ring round it (the first flask, the first device, the first rich patch).
143. **S** A star-like flash and a chime-coloured ring at the player when a level is cleared, before the card.
144. **DONE** **M** Later levels look harsher: redder sand, more bones, a darker sky, so going deep feels like going further into the desert. Folded into 79 and 80 on 2026-12-24 (`README.md` 10.7); no sky in the top-down view.
145. **DONE** **S** A best-score moment during the run: a gold shimmer across the HUD when you pass your best. Picked with group J, on the spice count.

## Postponed

| Idea | From | Why it waits | Return trigger |
|---|---|---|---|
| 21. Rocks scaled when the phone turns | [Spice Run's simulation actions, state and events](https://github.com/factor5/nova-archive/issues/210), 2026-12-22 | The Phaser port keeps the game exactly as it is; fixing this is a change of behaviour | Next playtest |
| 152. A bigger worm, closer to the book's | The stillsuit prototype, which showed it at 150 % and 200 % (`README.md` 10.10), 2026-12-25 | "keep the worm size for now"; it changes the rules too: the catch distance, the room between rocks, the difficulty | When the visual groups (H to X) are done |

## Dropped

| Idea | From | Dropped | Reason |
|---|---|---|---|
| 24. One joystick shared by Spice Run and Long Tour, moved into the engine | [Spice Run on Phaser](https://github.com/factor5/nova-archive/issues/207) | 2026-12-22 | "This would tie games and i wont be able to tweak a single game without affecting the others." |
| 70. The hunting worm's rings as sound ripples in the sand | Worm look Q&A (`README.md` 10.6) | 2026-12-23 | The rings are the danger signal and must stay sharp, at night too (the agent's advice; the author: "yes") |
| 72. The second worm drawn darker and longer | Worm look Q&A (`README.md` 10.6) | 2026-12-23 | "it doesnt bring any value": its deeper rumble and growl and its rose route in visions already tell the two worms apart |
| 75. A heat shimmer round a surfaced worm | Worm look Q&A (`README.md` 10.6) | 2026-12-23 | It would distort the field and cost frame time (the agent's advice; the author: "yes") |
| 82. A far horizon at the top, behind the storm | Sand, light and storm Q&A (`README.md` 10.7) | 2026-12-24 | The view stays top-down, with no sky (the agent's advice; the author: "yes") |
| 61. What you carry shows on the figure (flask at the hip, device on the back) | Player look Q&A (`README.md` 10.5) | 2026-12-23 | "Dont show the flask and the device." |
| 62. A pulse of sound from your steps while a worm hunts you | Player look Q&A (`README.md` 10.5) | 2026-12-23 | The noise meter and the LOUD label already show that your noise carries, and more rings near you could be mistaken for the worm's (the agent's advice; the author: "all yes") |
| 25. Peak noise on the game-over stats line (part of idea 5) | Polish Q&A (`HISTORY.md` 10.4) | 2026-12-02 | Every run reaches full noise, so it would nearly always read 100% |
| 27 in part. The corner stars turning all the time | Frame Q&A (`README.md` 10.11) | 2026-12-25 | It would pull the eye from the worm (the agent's advice; the author: "all yes") |
| 28. Sand grains sliding along the gold inner rule | Frame Q&A (`README.md` 10.11) | 2026-12-25 | Grains already blow across the field (the agent's advice; the author: "all yes") |
| 30. The frame's gold edge flashing hot orange when a worm hears you | Frame Q&A (`README.md` 10.11) | 2026-12-25 | The LOUD label and the worm's rings already say it (the agent's advice; the author: "all yes") |
| 34. Made-up patterns cut into the rust between the diamonds | Frame Q&A (`README.md` 10.11) | 2026-12-25 | The border is about 10 px wide, where the carving would read as noise (the agent's advice; the author: "all yes") |
| 37. Dunes drifting behind the start panel, with a worm's ridge passing far off | Menus Q&A (`README.md` 10.12) | 2026-12-25 | On a phone the panel hides nearly all of it (the agent's advice; the author: "yes to all your recommendations") |
| 41 in part. Near misses as small worm marks | Menus Q&A (`README.md` 10.12) | 2026-12-25 | Many near misses would make a long row, and a number reads faster (the agent's advice; the author: "yes to all your recommendations") |
| 43. Panel text fading in line by line | Menus Q&A (`README.md` 10.12) | 2026-12-25 | The panels are seen every run, and waiting for text gets old (the agent's advice; the author: "yes to all your recommendations") |
| 29. The frame's diamonds light up as the level's spice target fills | Postponed in the frame Q&A (`README.md` 10.11), decided in the HUD Q&A (`README.md` 10.13) | 2026-12-25 | The frame is far from where you look, and the number reads fastest (the agent's advice; the author: "yes all") |
| 49. An arrow at the screen's edge to each hidden or off-screen worm | HUD Q&A (`README.md` 10.13) | 2026-12-25 | It gives away what night and diving hide, and sound already hints at the direction (the agent's advice; the author: "yes all") |
| 44 in part. The noise meter as a curved gauge | HUD Q&A (`README.md` 10.13) | 2026-12-25 | It takes more height and is harder to read at a glance (the agent's advice; the author: "yes all") |
| 46 in part. The meter shaking while the worm hears you | HUD Q&A (`README.md` 10.13) | 2026-12-25 | You are fleeing then, and a shaking meter is harder to read (the agent's advice; the author: "yes all") |
| 47 in part. The level's spice as a row of diamonds | HUD Q&A (`README.md` 10.13) | 2026-12-25 | With targets up to 20 they would be tiny on a phone (the agent's advice; the author: "yes all") |
| 52 in part. Cracks over the item buttons on rock | HUD Q&A (`README.md` 10.13) | 2026-12-25 | They would clutter the small drawing, and dimming already says it (the agent's advice; the author: "yes all") |
| 54 in part. The status line sliding in and out | HUD Q&A (`README.md` 10.13) | 2026-12-25 | A slide draws the eye from the worm; it fades instead (the agent's advice; the author: "yes all") |
| 113 in part. A ringed head on the device | Water and device Q&A (`README.md` 10.14) | 2026-12-26 | The flat steel cap matches the Plant button the author already picked, and suits hammering (the agent's advice; the author: "all yes") |
