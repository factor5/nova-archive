# Long Tour: visual ideas

A list of visual ideas for Long Tour, drafted by the agent on 2026-12-19 after the author asked for "as many ideas as you can think of" (frame, settings menu, ship, armour, guns, enemies, shooting and death effects, trails, backgrounds that change with each level). The numbers stay fixed, so the author can pick ideas by number.

Nothing here is decided. Each idea the author picks goes through a spec Q&A first (decisions in `README.md`), then its own build PR (`../README.md`, "No code before decisions"). An idea the author puts off goes to `POSTPONED.md`; one they turn down moves to **Dropped** below with the reason.

An idea marked **DONE** is built and one marked **DECIDED** is decided but not built yet; `README.md` says how (the skies in 4.9, the ship in 4.10, the enemies in 4.11, the shots in 4.12, the frame in 4.13, enemy hits and deaths in 4.14, the HUD in 4.16). Size is the agent's rough guess: **S** small, **M** medium, **L** large. Reduced motion applies to everything that moves: it stays still, or shows its end state.

## Status

| Ideas | Status |
|---|---|
| L (71 to 78), backgrounds | Decided in the skies Q&A (2026-12-19, `README.md` 4.9). Build 1 (71, 73, 74, 78, and travel with idea 80) and build 2 (72, 75, 76, 77) built 2026-12-19; after the author's playtest, round 2 (a colourful sky, a big planet, the base's edge, fire, the red shift of 80) decided and built 2026-12-19; round 3 (soft skies: smooth shading, toned-down colours, soft bands, a prototype first) decided 2026-12-21, style B (photographic) picked from the prototype |
| D (24 to 29), player ship | Decided in the player's ship Q&A (2026-12-19 to 2026-12-20, `README.md` 4.10): all six, on ten ship designs from a prototype, and 45 (the dead gun in stasis: pointing forward, grey, no cross). Build 1 (the ten ships with Random per run, all six ideas and 45) built 2026-12-20; the Settings row and the banner name are next; round 2 (ships with depth: shading on the same ten outlines, light fixed to the ship, a prototype of three styles first) decided 2026-12-21, style B (photographic) picked from the prototype and built 2026-12-21 |
| H (46 to 53), enemies | Decided 2026-12-20 (`README.md` 4.11): all eight, on four enemy families from a prototype, one family per run at random from the seed; built 2026-12-20; round 2 (enemies with depth: a material per family with style B's depth, light fixed to each enemy, a prototype of subtle and strong per family first) decided 2026-12-22, strong picked for every family |
| F (35 to 37), shots | Decided 2026-12-21 (`README.md` 4.12): glow, muzzle flash, and colour and shape by the shot upgrades (37 widened by the author to all shot upgrades); from a prototype of three shot styles the author picked A (amber → gold → white-hot); built 2026-12-21 |
| A (1 to 9), frame | Decided 2026-12-21 (`README.md` 4.13): all nine, layout C from a prototype (a row under the top bar: lamps, counter, bar gauge); lamps replace the HUD's armour squares, the counter replaces the top bar's years; an engine hook first, then the build. **Built** 2026-12-21 |
| I (54 to 60), enemy hits and deaths | Decided 2026-12-21 (`README.md` 4.14): 55, 56, 57 and 60 taken; 54 folded into the shield's crack flash; 59 dropped; 58 postponed. From a prototype of three death styles the author picked B (soft burst); **Built** 2026-12-21 (55, 56, 57 and 60) |
| C (19 to 23), HUD | Decided 2026-12-22 (`README.md` 4.16): 19 covered by the frame's armour lamps; 20 a timer bar along the top, 21 upgrade icons with counts, 22 a sliding striped banner, 23 a heartbeat vignette at 1 armour; from a prototype of three styles the author picked B (stencil military) with smaller icons; built 2026-12-22 |
| The postponed ideas (below) | Their trigger, the next playtest, has come; the author's call is still open, except P2 and P3, taken out of waiting on 2026-12-21 (35, 55) |
| Everything else | Not picked yet |

## The postponed ideas
Listed in `POSTPONED.md` (P2 and P3 taken out on 2026-12-21; 58 added on 2026-12-21), waiting for the next playtest. Repeated here so the whole list is in one place; `POSTPONED.md` stays the record.

- P1. Read the movement keys by position (`e.code`), so WASD also works on keyboard layouts other than US English
- P2. Glow on shots (same as 35): taken out of waiting, **DECIDED** and built 2026-12-21 (`README.md` 4.12, now **DONE**); no longer in `POSTPONED.md`
- P3. A burst when an enemy dies (same as 55): taken out of waiting, **DECIDED** and built 2026-12-21 (`README.md` 4.14, now **DONE**); no longer in `POSTPONED.md`
- P4. Trails behind moving things, shots and enemies (same as 66 to 68)
- P5. Enemy pressure: a shorter weapon range and enemies that come from all sides at once and close in
- P6. Pickups: kills drop something the player flies over to collect
- P7. A weapon tied to movement: fires, or fires better, only while the player moves
- P8. Score from play: kills or time out of strikes add to the years
- P9. Strikes that hurt enemies too, so the player can lure enemies into them
- P10. Wrecks or scorch marks where enemies die (same as 58), postponed 2026-12-21 with group I (`README.md` 4.14)

## A. Frame around the play area (`frame.css`)
1. **DONE** **S** The top bar's hazard stripes slowly scroll, like a moving belt.
2. **DONE** **S** The collapsar spirals in the corners slowly rotate, and spin fast for a moment at each jump.
3. **DONE** **S** Small stencilled serial numbers and markings on the steel plate (made-up codes, no book names).
4. **DONE** **M** Lamps in the frame show the armour: one per point, and a lamp goes dark on a hit.
5. **DONE** **S** The frame's amber edge flashes red when the player is hit.
6. **DONE** **S** The frame tints violet in a stasis tour, so the rule shows outside the field too.
7. **DONE** **M** A "years at home" counter in the frame, like an old split-flap display, rolling over at each jump.
8. **DONE** **S** Scratches and wear on the steel that grow with each tour.
9. **DONE** **M** A tech-gap gauge in the frame: the player's tier against the enemy's.

## B. Menus and panels (start, pause, settings, game over)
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

## C. HUD
19. **DONE** (by the frame's lamps, 4.13) **S** Armour as shield pips or hex plates instead of text.
20. **DECIDED** **S** The tour timer as an emptying arc, or a thin bar along the top.
21. **DECIDED** **S** The upgrades taken, as small icons in a corner.
22. **DECIDED** **S** The tour banner ("Tour 3", "Stasis field") slides in with stencil text and stripes.
23. **DECIDED** **S** At 1 armour, a red edge vignette that beats slowly like a heartbeat.

## D. Player ship / fighting suit
24. **DONE** **M** A real silhouette instead of the disc: a top-down fighting suit or small ship with a clear nose.
25. **DONE** **S** It faces where it moves, or where the gun aims (a separate turret).
26. **DONE** **S** A small thruster flame that grows with the joystick's speed.
27. **DONE** **M** The suit changes with upgrades: extra barrels for spread, a bigger cannon for damage, fins for speed, thicker plates for armour.
28. **DONE** **S** A soft amber glow around the player, so it is always easy to find.
29. **DONE** **S** Small amber navigation lights at its tips.

## E. Armour
30. **M** Armour as plate segments around the suit; one breaks off with each hit.
31. **S** Plate fragments fly off on a hit.
32. **S** A hex-shield shimmer during the hurt grace, instead of plain blinking.
33. **S** Smoke or sparks from the suit at 1 armour.
34. **S** Taking +1 armour: a new plate locks on with a flash.

## F. Guns and shots
35. **DONE** **S** Glow on shots, and longer-looking shots (P2).
36. **DONE** **S** A muzzle flash at the gun on each shot.
37. **DONE** **S** Shot colour or shape follows the damage level: thin, then thicker, then a plasma bolt. Widened by the author: the colour follows all shot upgrades (fire rate, damage, pierce, spread).
38. **S** Piercing shots leave a short streak through each enemy they pass.
39. **S** A small spark where a shot hits, thrown back the way the shot came.
40. **S** Missed shots fade out at the end of their range instead of vanishing.
41. **S** Enemy shots look unlike the player's: red, pulsing, diamond-shaped.

## G. Blade and stasis
42. **S** The blade swing as a curved slash arc with a fading tail, instead of a ring.
43. **S** In stasis, everything less saturated and violet, and the stars stop twinkling.
44. **S** A slowly pulsing violet border on the field in stasis.
45. **DONE** **S** The gun visibly dead in stasis: grey barrel, a small cross.

## H. Enemies (the tech gap shown in how they look)
46. **DONE** **M** Enemies look more advanced as the years add up: simple shapes early, more parts, finer detail and brighter cores later.
47. **DONE** **S** One clear silhouette per trait: basic a triangle, fast a thin dart, shielded a hexagon, ranged a turret with a barrel, splitter two halves joined at a seam.
48. **DONE** **S** Shields as a hex bubble that cracks after the first hit.
49. **DONE** **S** The ranged enemy's barrel turns to aim, with a sight line during the warning.
50. **DONE** **S** The splitter's seam glows and widens as it takes damage. Built as a seam that glows and pulses, brighter at later marks; it never widens, as a splitter has one hit point (`README.md` 4.11).
51. **DONE** **S** Enemies arrive through a small warp ripple at the edge instead of just appearing.
52. **DONE** **S** A slight wobble, or blinking lights, so they look alive.
53. **DONE** **M** Enemy colour drifts with the years (teal, then cyan, then white-violet), so every jump visibly changes them.

## I. Enemy hits and deaths
54. **DONE** **S** Folded into the shield's crack flash (4.11), the only hit an enemy survives (`README.md` 4.14). A short white flash on an enemy when it is hit.
55. **DONE** **S** A death burst: fragments in the enemy's colour fly out and fade (P3).
56. **DONE** **S** A shockwave ring that grows and fades on death.
57. **DONE** **S** Deaths by type: the shielded one's bubble shatters, the splitter cracks open into its pieces.
58. **S** Wrecks or scorch marks that fade after a few seconds. Postponed 2026-12-21 (`POSTPONED.md`).
60. **DONE** **S** Hit-stop: a pause of a frame or two on a kill (none in tests or with reduced motion).

## J. Strikes
61. **S** The warning ring gets crosshair ticks and a targeting marker.
62. **S** A thin beam from off-screen into the strike as it goes live, like orbital fire.
63. **S** A flash and a ring of dust when it lands.
64. **S** A scorch mark that stays a few seconds after the strike.
65. **S** The aimed strike looks unlike the random ones (a second ring, a lock-on marker).

## K. Trails and motion (P4)
66. **S** A thruster trail behind the player, longer at speed.
67. **S** Short streaks behind shots.
68. **S** Faint trails behind fast enemies only, so they stand out.
69. **S** The knock-back after a contact shows as a short smear.
70. **S** Dust or particles kicked up around the player as it moves.

## L. Background: a new system each tour
71. **DONE** **M** Each tour has its own made-up star system from the run's seed: the star's colour (red dwarf, white, blue giant), a few planets, maybe rings or a moon.
72. **DONE** **M** A collapsar (black hole) in the background with a glowing accretion disc, larger the closer the tour is to its jump.
73. **DONE** **M** Nebula colours that change by tour, drawn as a few large soft shapes.
74. **DONE** **S** A layered starfield with slow parallax that moves a little with the player.
75. **DONE** **M** The background changes with the years: a calm system early, war wreckage, burning planets and debris rings later.
76. **DONE** **S** Distant flashes and tracers far in the background: the war going on elsewhere.
77. **DONE** **S** A planet's surface or a base's edge along one side of the field in some tours.
78. **DONE** **S** In stasis tours a still, violet background, the stars frozen as points.

## M. Jump and jump card
79. **M** A jump sequence: the stars stretch into streaks, a flash, and the new system appears behind the card.
80. **DONE** **S** Colour shifts on the jump, blue going in and red coming out: a nod to time dilation.
81. **S** "+N years at home" counts up quickly, the total counting up under it.
82. **S** The flavour line types out like a telex.
83. **S** The intel line flashes red with a "NEW" stamp.
84. **M** The card shows the new system's made-up code and a small map with the next collapsar.

## N. Upgrade cards
85. **S** An icon on each upgrade card (barrel, cannon, wing, plate, arrow through, fan).
86. **S** The cards flip in one after the other.
87. **S** The picked card flashes and flies into the HUD's upgrade row.
88. **S** Cards styled as ammo crates or supply tags, with stencil text.

## O. Screen-wide effects
89. **S** A small camera shake on strikes and kills (off with reduced motion, like the hit shake).
90. **S** A moment of colour split (chromatic aberration) on a hit.
91. **S** A vignette that darkens slightly through a tour and clears at the jump.
92. **M** Bloom or glow over the whole field (Phaser 4 effects); it may cost frames on a phone, so it needs a check there.

## P. Milestones
93. **S** Rank as a chevron badge that changes as the years pass (plot moment 4: rising by outliving everyone).
94. **S** A "century passed" stamp across the field each time the years cross a hundred.
95. **M** A far-future look at 1,000 years: background, enemies and frame shift into a new palette.

## Dropped

| Idea | Dropped | Reason |
|---|---|---|
| 59. **S** A small "+1" or a faint kill-counter flash | 2026-12-21 | Nothing counts kills (the score is years), so a "+1" would suggest kills score, which is the postponed "score from play"; decided with group I (`README.md` 4.14) |
