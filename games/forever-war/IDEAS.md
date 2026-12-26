# Long Tour: ideas

Every idea for Long Tour that is not built yet, and those that are, in one place: the visual ideas list the agent drafted on 2026-12-19 after the author asked for "as many ideas as you can think of", the ideas put off in Q&As and playtests (until 2026-12-22 in `POSTPONED.md`), and the open candidates named in `README.md`. Ideas sit in parent groups (visual, gameplay, controls, sound), then in lettered groups. The numbers and letters stay fixed, so the author can pick ideas by number; a new idea takes the next free number.

## How this list works
- **DONE:** built. `README.md` says how it works now (the strikes in 4.8, the skies in 4.9, the ship in 4.10, the enemies in 4.11, the shots in 4.12, the frame in 4.13, enemy hits and deaths in 4.14, the HUD in 4.16, armour on the ship in 4.17) and `HISTORY.md` how it was decided.
- **POSTPONED:** the author put it off rather than dropped it. It waits in the **Postponed** table below with where it came from, why it waits and its **return trigger**: *Next playtest* (looked at after any playtest), *After playtest 2* (the scope rule, `../README.md` 9.3) or *When <decision> is made*. When a trigger comes, the agent lists the ideas waiting on it and the author decides for each: keep waiting, drop it, or start on it now. Nothing leaves the table without the author's answer, and nothing on it is built without one (`../README.md`, "Postponed ideas"). Any option turned down "for later" in a Q&A or a wayfinder ticket is added here in the same commit.
- **DECIDED:** decided in a Q&A, not built yet; `README.md` says how.
- **Unmarked:** not picked yet.
- **Dropped:** moves to the **Dropped** table with the date and the author's reason; never deleted.
- Every idea the author picks goes through a spec Q&A first, then its own build PR (`../README.md`, "No code before decisions").
- Size is the agent's rough guess: **S** small, **M** medium, **L** large. Reduced motion applies to everything that moves: it stays still, or shows its end state.

## Status

| Group | Status |
|---|---|
| **Visual** | |
| A (1 to 9), frame | All built 2026-12-21, layout C (4.13) |
| B (10 to 18), menus and panels | Not picked yet |
| C (19 to 23), HUD | All built 2026-12-22, style B (4.16); 19 by the frame's armour lamps |
| D (24 to 29), player ship | All built 2026-12-20, with 45; depth (style B) 2026-12-21 (4.10) |
| E (30 to 34), armour | All built 2026-12-22, style A (4.17): the plates are the armour points |
| F (35 to 41), guns and shots | 35 to 37 built 2026-12-21, style A (4.12); 38 to 41 not picked yet |
| G (42 to 45), blade and stasis | 45 built with the ship (4.10); 42 to 44 not picked yet |
| H (46 to 53), enemies | All built 2026-12-20; depth (strong) 2026-12-22 (4.11) |
| I (54 to 60), enemy hits and deaths | 55, 56, 57, 60 built 2026-12-21, style B (4.14); 54 folded into the shield's crack; 58 postponed; 59 dropped |
| J (61 to 65), strikes | Not picked yet (the strikes' look was redone from the author's playtest notes instead, 4.8) |
| K (66 to 70), trails and motion | 66 to 68 postponed (trails); 69 and 70 not picked yet |
| L (71 to 78), backgrounds | All built 2026-12-19; round 2 (colourful) 2026-12-19, round 3 (soft, style B) 2026-12-21 (4.9) |
| M (79 to 84), jump and jump card | 80 built with the skies (4.9); the rest not picked yet |
| N (85 to 88), upgrade cards | Not picked yet |
| O (89 to 92), screen-wide effects | Not picked yet |
| P (93 to 95), milestones | Not picked yet |
| **Gameplay** | |
| Q (97 to 100), making the player move | All postponed (strikes came first, 4.8) |
| R (101 to 103), score and the long run | 101 postponed; 102 and 103 open candidates |
| **Controls** | |
| S (96), keyboard | Postponed |
| U (105 to 111), joystick | 105 to 110 decided 2026-12-26, variant B (4.18), not built yet; 111 open |
| **Sound** | |
| T (104), sound | Open candidate |

The postponed ideas' trigger, the next playtest, has come; the author's call on each is still open.

## Visual

### A. Frame around the play area (`frame.css`)
1. **DONE** **S** The top bar's hazard stripes slowly scroll, like a moving belt.
2. **DONE** **S** The collapsar spirals in the corners slowly rotate, and spin fast for a moment at each jump.
3. **DONE** **S** Small stencilled serial numbers and markings on the steel plate (made-up codes, no book names).
4. **DONE** **M** Lamps in the frame show the armour: one per point, and a lamp goes dark on a hit.
5. **DONE** **S** The frame's amber edge flashes red when the player is hit.
6. **DONE** **S** The frame tints violet in a stasis tour, so the rule shows outside the field too.
7. **DONE** **M** A "years at home" counter in the frame, like an old split-flap display, rolling over at each jump.
8. **DONE** **S** Scratches and wear on the steel that grow with each tour.
9. **DONE** **M** A tech-gap gauge in the frame: the player's tier against the enemy's.

### B. Menus and panels (start, pause, settings, game over)
The panel layout is the shared shell's (`engine/shell.js`) and the same for every game; these change only the look, through this game's `frame.css`.

10. **S** Panels styled as a stencilled military form: a form header, a classification stamp, a made-up case number.
11. **M** Settings rows as hardware: toggle switches with metal caps for sound and vibration, rotary knobs or slider plates for the options.
12. **S** Buttons as pressed metal plates with an amber backlight that lights on tap.
13. **S** Scan lines and a faint flicker on the panels, like a CRT terminal.
14. **S** Panel text types itself out letter by letter.
15. **M** The start screen: a slowly turning collapsar with stars falling into it, behind the panel.
16. **S** Game over: a "KIA" stamp at an angle across the panel, the cause written as if by hand.
17. **M** A service-record card at game over: tours served, years passed, kills, upgrades as patches, the rank reached.
18. **S** The best score shown as a framed medal or ribbon.

### C. HUD
19. **DONE** (by the frame's lamps, 4.13) **S** Armour as shield pips or hex plates instead of text.
20. **DONE** **S** The tour timer as an emptying arc, or a thin bar along the top.
21. **DONE** **S** The upgrades taken, as small icons in a corner.
22. **DONE** **S** The tour banner ("Tour 3", "Stasis field") slides in with stencil text and stripes.
23. **DONE** **S** At 1 armour, a red edge vignette that beats slowly like a heartbeat.

### D. Player ship / fighting suit
24. **DONE** **M** A real silhouette instead of the disc: a top-down fighting suit or small ship with a clear nose.
25. **DONE** **S** It faces where it moves, or where the gun aims (a separate turret).
26. **DONE** **S** A small thruster flame that grows with the joystick's speed.
27. **DONE** **M** The suit changes with upgrades: extra barrels for spread, a bigger cannon for damage, fins for speed, thicker plates for armour. The plates show the armour points since 4.17 (30).
28. **DONE** **S** A soft amber glow around the player, so it is always easy to find.
29. **DONE** **S** Small amber navigation lights at its tips.

### E. Armour
30. **DONE** **M** Armour as plate segments around the suit; one breaks off with each hit.
31. **DONE** **S** Plate fragments fly off on a hit.
32. **DONE** **S** A hex-shield shimmer during the hurt grace, instead of plain blinking.
33. **DONE** **S** Smoke or sparks from the suit at 1 armour. Sparks only (4.17).
34. **DONE** **S** Taking +1 armour: a new plate locks on with a flash.

### F. Guns and shots
35. **DONE** **S** Glow on shots, and longer-looking shots.
36. **DONE** **S** A muzzle flash at the gun on each shot.
37. **DONE** **S** Shot colour or shape follows the damage level: thin, then thicker, then a plasma bolt. Widened by the author: the colour follows all shot upgrades (fire rate, damage, pierce, spread).
38. **S** Piercing shots leave a short streak through each enemy they pass.
39. **S** A small spark where a shot hits, thrown back the way the shot came.
40. **S** Missed shots fade out at the end of their range instead of vanishing.
41. **S** Enemy shots look unlike the player's: red, pulsing, diamond-shaped.

### G. Blade and stasis
42. **S** The blade swing as a curved slash arc with a fading tail, instead of a ring.
43. **S** In stasis, everything less saturated and violet, and the stars stop twinkling.
44. **S** A slowly pulsing violet border on the field in stasis.
45. **DONE** **S** The gun visibly dead in stasis: grey barrel, a small cross.

### H. Enemies (the tech gap shown in how they look)
46. **DONE** **M** Enemies look more advanced as the years add up: simple shapes early, more parts, finer detail and brighter cores later.
47. **DONE** **S** One clear silhouette per trait: basic a triangle, fast a thin dart, shielded a hexagon, ranged a turret with a barrel, splitter two halves joined at a seam.
48. **DONE** **S** Shields as a hex bubble that cracks after the first hit.
49. **DONE** **S** The ranged enemy's barrel turns to aim, with a sight line during the warning.
50. **DONE** **S** The splitter's seam glows and widens as it takes damage. Built as a seam that glows and pulses, brighter at later marks; it never widens, as a splitter has one hit point (`README.md` 4.11).
51. **DONE** **S** Enemies arrive through a small warp ripple at the edge instead of just appearing.
52. **DONE** **S** A slight wobble, or blinking lights, so they look alive.
53. **DONE** **M** Enemy colour drifts with the years (teal, then cyan, then white-violet), so every jump visibly changes them.

### I. Enemy hits and deaths
54. **DONE** **S** A short white flash on an enemy when it is hit. Folded into the shield's crack flash (4.11), the only hit an enemy survives (`README.md` 4.14).
55. **DONE** **S** A death burst: fragments in the enemy's colour fly out and fade.
56. **DONE** **S** A shockwave ring that grows and fades on death.
57. **DONE** **S** Deaths by type: the shielded one's bubble shatters, the splitter cracks open into its pieces.
58. **POSTPONED** **S** Wrecks or scorch marks that fade after a few seconds. Postponed 2026-12-21 (see Postponed).
60. **DONE** **S** Hit-stop: a pause of a frame or two on a kill (none in tests or with reduced motion).

### J. Strikes
61. **S** The warning ring gets crosshair ticks and a targeting marker.
62. **S** A thin beam from off-screen into the strike as it goes live, like orbital fire.
63. **S** A flash and a ring of dust when it lands.
64. **S** A scorch mark that stays a few seconds after the strike.
65. **S** The aimed strike looks unlike the random ones (a second ring, a lock-on marker).

### K. Trails and motion
Postponed together as "trails behind moving things" (see Postponed).

66. **POSTPONED** **S** A thruster trail behind the player, longer at speed.
67. **POSTPONED** **S** Short streaks behind shots.
68. **POSTPONED** **S** Faint trails behind fast enemies only, so they stand out.
69. **S** The knock-back after a contact shows as a short smear.
70. **S** Dust or particles kicked up around the player as it moves.

### L. Background: a new system each tour
71. **DONE** **M** Each tour has its own made-up star system from the run's seed: the star's colour (red dwarf, white, blue giant), a few planets, maybe rings or a moon.
72. **DONE** **M** A collapsar (black hole) in the background with a glowing accretion disc, larger the closer the tour is to its jump.
73. **DONE** **M** Nebula colours that change by tour, drawn as a few large soft shapes.
74. **DONE** **S** A layered starfield with slow parallax that moves a little with the player.
75. **DONE** **M** The background changes with the years: a calm system early, war wreckage, burning planets and debris rings later.
76. **DONE** **S** Distant flashes and tracers far in the background: the war going on elsewhere.
77. **DONE** **S** A planet's surface or a base's edge along one side of the field in some tours.
78. **DONE** **S** In stasis tours a still, violet background, the stars frozen as points.

### M. Jump and jump card
79. **M** A jump sequence: the stars stretch into streaks, a flash, and the new system appears behind the card.
80. **DONE** **S** Colour shifts on the jump, blue going in and red coming out: a nod to time dilation.
81. **S** "+N years at home" counts up quickly, the total counting up under it.
82. **S** The flavour line types out like a telex.
83. **S** The intel line flashes red with a "NEW" stamp.
84. **M** The card shows the new system's made-up code and a small map with the next collapsar.

### N. Upgrade cards
85. **S** An icon on each upgrade card (barrel, cannon, wing, plate, arrow through, fan).
86. **S** The cards flip in one after the other.
87. **S** The picked card flashes and flies into the HUD's upgrade row.
88. **S** Cards styled as ammo crates or supply tags, with stencil text.

### O. Screen-wide effects
89. **S** A small camera shake on strikes and kills (off with reduced motion, like the hit shake).
90. **S** A moment of colour split (chromatic aberration) on a hit.
91. **S** A vignette that darkens slightly through a tour and clears at the jump.
92. **M** Bloom or glow over the whole field (Phaser 4 effects); it may cost frames on a phone, so it needs a check there.

### P. Milestones
93. **S** Rank as a chevron badge that changes as the years pass (plot moment 4: rising by outliving everyone).
94. **S** A "century passed" stamp across the field each time the years cross a hundred.
95. **M** A far-future look at 1,000 years: background, enemies and frame shift into a new palette.

## Gameplay

### Q. Making the player move
The other ways, besides strikes, to make standing still score worse (strikes Q&A, 2026-12-19, `README.md` 4.8).

97. **POSTPONED** **M** Enemy pressure: a shorter weapon range and enemies that come from all sides at once and close in.
98. **POSTPONED** **M** Pickups: kills drop something the player flies over to collect.
99. **POSTPONED** **M** A weapon tied to movement: fires, or fires better, only while the player moves (still aiming by itself).
100. **POSTPONED** **S** Strikes that hurt enemies too, so the player can lure enemies into them.

### R. Score and the long run
101. **POSTPONED** **M** Score from play: what the player does in a tour adds to the years (kills, time out of strikes).
102. **M** Enemy growth: if runs still end before tour 7 after the author's playtest of the longer runs, how fast the enemy grows is the next question (`README.md` 4.15).
103. **L** A "the war is over" ending after more than a thousand years (plot moment 6), only if the game sticks (`README.md` 2).

## Controls

### S. Keyboard
96. **POSTPONED** **S** Read the movement keys by position (`e.code`), so WASD also works on keyboard layouts other than US English.

### U. Joystick
105. **DECIDED** **M** The joystick as a thruster: a bead of the ship's flame for the thumb, a soft flame back to the centre that grows with speed, a barely visible ring.
106. **DECIDED** **S** Soft rings of light where the thumb first lands.
107. **DECIDED** **S** The ring lights up at full speed, on the side pushed towards.
108. **DECIDED** **S** The joystick turns violet and its flicker freezes in a stasis tour.
109. **DECIDED** **S** Letting go: the flame dies back to the centre instead of vanishing.
110. **DECIDED** **S** The thumb takes a faint tint from the ship.
111. **S** A Joystick size setting (Small, Normal, Large), as in Spice Run. The author picked Normal for the build of 105 to 110.

## Sound

### T. Sound
104. **M** Sound for the skies and travel: "its own story later" (author, 2026-12-19, `HISTORY.md` 4.9).

## Postponed

| Idea | From | Why it waits | Return trigger |
|---|---|---|---|
| 58. Wrecks or scorch marks where enemies die | [Enemy hits and deaths Q&A](HISTORY.md#414-enemy-hits-and-deaths-decided-2026-12-21-style-b-picked-from-the-prototype) | Field clutter beside the strikes' smoke; the deaths' burst and ring come first (2026-12-21) | Next playtest |
| 66 to 68. Trails behind moving things (shots, enemies) | [How far the look may change in the port](https://github.com/factor5/nova-archive/issues/139) | The first Phaser build keeps today's look ("same look", author, 2026-12-19), so the playtest before release compares like with like | Next playtest |
| 96. Read the movement keys by position (`e.code`) | [Joystick and keyboard under the engine's Phaser config](https://github.com/factor5/nova-archive/issues/138) | The Phaser port changes nothing about how the game plays: keys are read by name (`e.key`), as KAPLAY did | Next playtest |
| 97. Enemy pressure | [Strikes Q&A](HISTORY.md#48-strikes-decided-and-built-2026-12-19) | The author chose strikes as the first way to make the player move (2026-12-19); the others come back after that playtest | Next playtest |
| 98. Pickups | [Strikes Q&A](HISTORY.md#48-strikes-decided-and-built-2026-12-19) | The author chose strikes as the first way to make the player move (2026-12-19); the others come back after that playtest | Next playtest |
| 99. A weapon tied to movement | [Strikes Q&A](HISTORY.md#48-strikes-decided-and-built-2026-12-19) | The author chose strikes as the first way to make the player move (2026-12-19); the others come back after that playtest | Next playtest |
| 100. Strikes that hurt enemies too | [Strikes Q&A](HISTORY.md#48-strikes-decided-and-built-2026-12-19) | The author chose strikes as the first way to make the player move (2026-12-19); the others come back after that playtest | Next playtest |
| 101. Score from play | [Strikes Q&A](HISTORY.md#48-strikes-decided-and-built-2026-12-19) | The author chose strikes as the first way to make the player move (2026-12-19); the others come back after that playtest | Next playtest |

## Dropped

| Idea | From | Dropped | Reason |
|---|---|---|---|
| 59. **S** A small "+1" or a faint kill-counter flash | Visual ideas | 2026-12-21 | Nothing counts kills (the score is years), so a "+1" would suggest kills score, which is the postponed "score from play"; decided with group I (`README.md` 4.14) |
