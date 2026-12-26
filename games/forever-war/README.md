# Long Tour (*The Forever War*)

The second book game. This folder is its self-contained package. General rules and the process are in [`../README.md`](../README.md); the engine contract is in [`../engine/README.md`](../engine/README.md).

This README says what the game is **now**. How each part was decided and built (the author's words, the prototypes and picks, first-guess numbers, the choices each build made for the author to confirm, frame-cost probes) is in [`HISTORY.md`](HISTORY.md), under the same section numbers. Code comments cite these section numbers, so they stay fixed. A new Q&A writes its decisions here as before; once the feature is built, its build notes move to `HISTORY.md` and its section here keeps what the game does.

| Doc | What |
|---|---|
| `README.md` | The game as it is: design, looks, tuning map, playtest log, tests, sound, architecture |
| [`HISTORY.md`](HISTORY.md) | The decision record, round by round |
| [`IDEAS.md`](IDEAS.md) | Every idea, numbered, in parent groups (visual, gameplay, controls, sound): which are done, open, postponed (with return triggers) or dropped |
| [`GLOSSARY.md`](GLOSSARY.md) | The player-facing words |

## 1. Overview
| | |
|---|---|
| Book | *The Forever War*, Joe Haldeman (`the-forever-war--joe-haldeman`; Hugo 1976, Nebula 1975) |
| Game | Long Tour, top-down auto-fire shooter, endless score run in tours |
| Slug | `forever-war` |
| Status | released (passed the success test, 2026-11-29); playtest improvements continue |
| Identity and text | `game.json` |
| Rules | `sim/` (pure and seeded, no Phaser or page; `sim/tuning.js` holds the rule values) |
| Drawing and words | `scenes/`: `field.js` (the field and sky), `hud.js`, `card.js` (the HTML jump card and upgrade choice), `ships.js` (the ten ships, 4.10), `enemies.js` (four families, 4.11), `shots.js` (4.12), `deaths.js` (4.14), `bodies.js` (the sky's soft bodies, 4.9), `look.js` (colours and the looks generator), `pen.js` (the flat pen), `shading.js` and `enemyShading.js` (the shaded pens of the ships and enemies), `text.js` (every word) |
| Input | `input.js` (joystick and keys, shaped into the move value) |
| Glue | `game.js` (fixed ticks, actions and events, score and game over), `hitstop.js` (the kill's hit-stop clock) |
| Frame | `frame.css`, `frame.js` (the instrument row, 4.13) |
| Settings row | `shiprow.js` (the Ship stepper, 4.10) |
| Tuning | `sim/tuning.js` (rules), `tuning.js` (`C` for the joystick and looks, `S` for sound levels) (section 6) |
| Sound and vibration | `sounds.js` (section 9) |
| Tests | `tests/sim/*.test.js` (Node), `tests/forever-war.feature`, `tests/steps.js` (Playwright Test, project `game-forever-war`) (section 8) |
| Architecture | Phaser 4 in three layers (section 10), moved from KAPLAY on 2026-12-19 |

## 2. Plot moments (approved by the author, 2026-11-28)
Drafted from the Wikipedia plot section of *The Forever War* in our own words; no names, generic terms ("the enemy", "home").

**Source quality:** the plot section is complete for the whole arc (about 4,500 characters) and covers the ending, but it is thin on combat: it names three battles (the first, the second, the last) and spends most of its length on how society at home changes. Collapsars and time dilation are covered clearly.

| # | Moment | Use in the game |
|---|---|---|
| 1 | Highly educated recruits are drafted into an elite force to fight an alien species blamed for attacks on colony ships; the training is brutal and kills some of them. | Intro line |
| 2 | Troops travel through linked collapsars that cross light-years in an instant, but the near-lightspeed legs to and from them mean decades or centuries pass at home while the soldiers live through months. | The jump card, travel and the "Years" score |
| 3 | In the second battle the enemy has far better weapons, because more time has passed for them. | Core rule: each jump, the enemy's tech moves ahead |
| 4 | One soldier survives four subjective years while more than a thousand pass at home; he rises in rank simply by outliving everyone, and ends up leading troops whose language he barely understands. | Flavour lines on the jump card; rank as a milestone only if the game sticks |
| 5 | The last battle happens inside a stasis field that stops all energy weapons, so both sides fight with blades. | The stasis tour (4.5) |
| 6 | The war turns out to have started from a misunderstanding, the lost ships were accidents, and it ends after more than a thousand years. | Not now. Candidate "the war is over" ending only if the game sticks |

## 3. Text in the game
In `game.json` (`intro`, `help`, `tips`; the score is labelled "Years" via `scoreLabel`) and `scenes/text.js` (every word drawn in the game).

- **Intro** (start screen, from moments 1 to 3): "Drafted, trained and shipped out through the collapsars. Every jump costs the folks back home decades; the enemy uses those years better than we do."
- **How to play** (start screen): drag anywhere to move (keyboard: arrows or WASD); your weapon aims and fires by itself; keep out of the amber strike zones; survive each 45-second tour; after each jump, pick one upgrade (tap a card, or 1 or 2).
- **Tour banner** (4.16): "TOUR n" (tour 1 adds the ship, "TOUR 1 · DART"), or "STASIS FIELD" with "GUNS ARE DEAD. BLADES ONLY."
- **Travel line** (HUD, during travel, 4.9): one of eight lines in `scenes/text.js` (`TRAVEL`), for example "A dot ahead becomes a sun."
- **Jump card** (HTML over the canvas): "+N years at home", the total, one of eight flavour lines from moments 2 to 4 (for example "Your squad no longer speaks your language."), and an intel line for each enemy trait the jump unlocked ("Intel: they shoot back now.").
- **Game over:** one way of losing, "Killed in action". The heading names what killed you and picks the tip: *overrun* (basic), *run down* (fast), *shields held* (shielded), *shot down* (ranged), *swarmed* (splitter or its pieces), *caught in a strike* (4.8), *cut down* (anything in a stasis tour).

## 4. Design sheet

### 4.1 Goal and score
- Survive as many tours as possible. **Score: "Years"**, the time passed at home, added up over every jump. Best score kept locally, one for all ships.
- Endless; the run ends when you die. No ending screen for now (moment 6 is a later candidate).

### 4.2 Controls
- **Touch:** the floating joystick from Spice Run (drag anywhere; drag distance sets speed; the base follows the thumb). One thumb only.
- **Keyboard:** arrows or WASD to move (read by `e.key`; reading by position is postponed); keys 1 and 2 pick an upgrade.
- **Weapon:** aims at the nearest enemy in range and fires by itself. The player never aims.

### 4.3 Tours and jumps
- A run is a series of **tours**. Each tour: survive **45 s** while enemies come in from the edges and strikes land (4.8).
- After a tour: the **jump card** (HTML, "+N years at home", N random from 20 to 300, and a flavour line), then the **upgrade choice** (two cards, tap one or press 1/2), then 2.5 s of **travel** to the next tour's system (4.9). The tour clock, spawns and strikes do not run on the card, the choice or travel.
- A good run lasts **7 to 10 tours** (4.15).
- The card and the choice are part of the core loop, not levels or menus (`../README.md` 9.3).

### 4.4 Tech gap
- **Enemy tier** depends on the total years. Traits unlock as the years add up, in this order: **fast** (100), **shielded**, two hits (250), **ranged** fire (450), **splitting** into two pieces when killed (700). Enemies also come more often and move faster with the years.
- **Your tier** depends only on the upgrades you picked, one per tour. A run of long jumps raises the score fast and leaves you outgunned.
- **Upgrades** (two offered at random, pick one): fire rate, damage, move speed, +1 armour, piercing shots, one more shot (spread).
- **Spread:** one shot always flies straight at the target; the others fan out round it, `spreadAngle` apart; with an even count the odd one out swaps sides every volley (4.15).

### 4.5 Stasis tour
- From tour 3 on, a tour has a 1 in 4 chance of being a **stasis field**: guns do not work. You swing a blade automatically at short range (wider with spread); enemies come at you hand to hand. A third as many enemies come as in a rifle tour at the same years (`stasisSpawn` 3, 4.15). No strikes.
- Shown at the start of the tour by the violet banner, a violet field and sky, a violet frame (4.13) and the ship's dead gun (4.10).
- Stasis is rolled from its own random stream, so stasis tours are the same for a seed whatever happens in play.

### 4.6 Health and losing
- **3 armour points**, at most 5. Each hit takes one. No healing; only the +1 armour upgrade restores any.
- Touching an enemy costs one armour and knocks it back; a red enemy shot or a live strike costs one too. After a hit a hex shimmer shows over the ship (4.17) and it cannot be hit again for 1 s; a contact during it still knocks back.
- At 1 armour a red heartbeat vignette beats (4.16). Armour shows in the frame's lamps (4.13) and the ship's flank plates (4.17).
- Losing all armour ends the run: "Killed in action: …" (section 3).

### 4.7 World and art
- Same world rule as Spice Run: the shorter side of the play area is always 360 units, and positions scale with the screen when the phone turns.
- Gameplay reads first: the sky is colourful but under a dark veil (4.9); the teal-green hue is only the enemies'; amber is the player's shots and ship details; bright red only the enemies' shots and ranged warning.
- Everything is drawn in code, no image files. Depth comes from painted canvas textures in a "photographic" style (B) for the sky's bodies, the ships and the enemies.
- Every look is seeded through the looks generator (`scenes/look.js`), never the rules' streams: the same seed shows the same skies, ship (on Random) and enemy family.
- **Reduced motion:** anything that moves stays still or shows its end state; no screen shake, no hit-stop.

### 4.8 Strikes
Built 2026-12-19, looks redone 2026-12-20 and 2026-12-21 (soft billows, style C), counts changed by 4.15. Record: `HISTORY.md` 4.8.

- **Why:** standing still in the centre got through most tours. Strikes make standing still score clearly worse; they never kill by rule, only hits end a run.
- **Strike:** an enemy bombardment of a circle (radius 34). First a harmless **warning** (1.2 s), then **live** for 1 s: being inside (the ship's centre in the circle) costs one armour, with the usual 1 s grace, so at most one hit a strike. Enemies are not harmed.
- **Volleys:** each volley has one **aimed** strike, centred up to 90 from the player, plus **random** strikes anywhere: tours 1 to 3 have 1 strike, 4 to 6 have 2, 7 to 9 have 3, from tour 10 on 4 (the aimed one counts). The first volley comes 4 s into a tour, then every 8 s / (1 + years/1200), never closer than 3.5 s.
- **None in a stasis tour.**
- **Look (soft billows):** everything is soft tinted glows, never flat shapes or rings. The warning is a pulsing glow over the circle with four short arcs at its edge, faster and brighter as it nears going live. Live: a white flash, a faint heat glow, and nine fire puffs one after another cooling from white-hot to the strike's colour and into dark smoke that rises; the smoke outlasts the hit by about 0.3 s. Each strike has one of five muted colours (amber, burnt orange, pale gold, dusty rose, pale lilac), picked by the looks from its place; never the enemy teal or the shots' red. With reduced motion a still billow and a still warning.
- **Sound:** a warning tone when a volley shows, a thud as it goes live (section 9).
- **In the simulation:** `strikes` (`{x, y, ticks}`) and `strikeT` in the state; events `volleyShown` and `volleyLanded`; `hurt` and `died` with `by: 'strike'`; `isLive` counts whole ticks, so a strike's end never drifts against the hurt grace.

### 4.9 Skies and travel
Built 2026-12-19 (builds 1 and 2, round 2: a colourful sky) and 2026-12-21 (round 3: soft skies, style B). Record: `HISTORY.md` 4.9.

- **Rules for the background:** colourful but behind: rich colours under a dark veil, always darker than gameplay; never the enemy teal; amber, orange and red only muted (stars, fire). Looks only, never a rule. Each **tour** has its own **system** from the run's seed and the tour number (`system(seed, tour)` in `scenes/look.js`).
- **System (71):** one star (red dwarf, orange, yellow, white or blue giant) near an edge or corner, partly off-screen; 0 to 3 planets lit from the star's side, some with a ring or a moon; a big planet in about 1 system in 3, partly off-screen away from the star.
- **Nebulae (73):** none in some tours, else one or two soft clouds in blue, violet, magenta or deep blue.
- **Parallax (74):** three depths (far stars, nebulae and bodies, near stars) shift against the player's place on the field, a few world units at most, never enough to look like scrolling. The stars twinkle.
- **Collapsar (72):** the next collapsar, a dark hole with a glowing ring, in the corner farthest from the star (never the top left, behind the HUD), growing over the tour; full size on the card and the choice.
- **The sky ages (75):** three stages at the traits' years: calm, then drifting wreckage from 250 years, then from 700 burning planets (about 6 in 10) and scorched ones with debris rings. A tour's sky keeps the age it was fought at.
- **The distant war (76):** tiny pale flashes and tracers far off, more often as the years add up; none in a stasis tour, on the card, the choice or travel.
- **Edges (77):** a planet's edge (soft cloud bands, a glow of air) in about 1 tour in 5, or a base's edge (a steel band with masts and slow pale lights) in about 1 in 7; never both.
- **Stasis sky (78):** the tour's system drained to violet and frozen (no twinkle, parallax or drift), only while the stasis tour is fought.
- **Travel:** a rules mode after the upgrade choice (`travel`, 2.5 s, cannot be skipped). The soldier cannot move; the ship turns tail to the new star and brakes, its flame dying down. The last system fades out, the new star grows from a dot, the stars stream out and slow into place, and the blue shift fades (80). A travel line shows in the middle. With reduced motion the new sky fades in.
- **Red shift (80):** a red tint over the field fading over the jump card's first 1.2 s.
- **Round 2 (a colourful sky)** gave the rules above: the veil, vivid colours, the big planet, stronger nebulae and parallax, burning planets, the base's edge and the red shift.
- **Round 3 (soft skies, style B, photographic):** the star, planets, rings, moons, planet edge and collapsar are painted with smooth shading (`scenes/bodies.js`): limb darkening, a soft day-night blend, a thin atmosphere on the lit side, see-through rings shadowed by the planet, a white-hot star centre in a corona, the collapsar's ring a glowing band; colours toned 0.4 towards grey. The base's edge and the wreckage stay hard-edged. Each body is painted once per tour into a texture (`bake()` in `scenes/field.js`), the next system's while the upgrade choice shows.
- **No sound** for skies or travel.

### 4.10 The player's ship
Built 2026-12-20 (build 1, build 2, the Ship stepper) and 2026-12-21 (round 2: ships with depth, style B). Record: `HISTORY.md` 4.10.

- **Ten ships**, a ship never a suit: Dart, Delta, Wedge, Twin, Needle, Gunship, Swept, Crescent, Pod, Vector (`scenes/ships.js`). A run flies one ship. Looks only.
- **Which ship:** the Settings row **Ship**: **Random** (the default) or one of the ten. Random picks from the run's seed (`shipFor(seed)`). Applies from the next run. The tour 1 banner names the ship.
- **Ship stepper:** the row is a custom row the game draws (`shiprow.js`, `"row": "custom"` in `game.json`): a big picture of the chosen ship with its name, an arrow on each side (wrapping round), a dot per choice (Random a "?" plate); left and right arrow keys step.
- **Hit circle** radius 9; the drawing reaches to about 12.
- **Facing (25):** the nose turns the way the ship moves and keeps its heading when it stops (every run starts nose up); a turret aims at the weapon's target (`target(s)`), keeping its angle with none in range. Worked out in the drawing (`steer()`), not the simulation.
- **Thruster (26):** a flame growing with the move amount, longer with speed upgrades; none standing still; no flicker with reduced motion.
- **Upgrades on the ship (27):** spread adds barrels, damage thickens barrel and turret, pierce lengthens the barrel with a point, fire rate adds amber lights on the turret, speed adds rear fins. Up to 3 steps each. The flank plates show the armour points (4.17).
- **Glow (28)** in the ship's colour; **nav lights (29)** at the tips blinking in turn (both lit with reduced motion).
- **Dead gun in stasis (45):** the turret and barrels point forward, stop aiming and turn grey.
- **Hurt:** a hex shimmer over the ship during the hurt grace (4.17); its glow stays.
- **Round 2 (ships with depth, style B, photographic):** the same outlines and hues, toned 0.4 towards grey, painted with a metallic sheen, panel lines, a sharp highlight and lit rim, a glass canopy, lit barrels, dark nozzles and a white-hot additive flame; the light fixed from the nose side, so the hull is painted once per ship and upgrade steps into a texture and turned (`scenes/shading.js`, `paintHull`, `paintTurret`, `paintFlame` in `scenes/field.js`). The Settings picture paints the same parts.

### 4.11 The enemies' looks
Built 2026-12-20, round 2 (enemies with depth, strong) built 2026-12-22. Record: `HISTORY.md` 4.11.

- **Four families, one per run** from the seed (`familyFor(seed)`), never named and never a setting: **Hard geometry** (triangle, dart, hexagon, octagon turret, two halves at a seam), **Carapace** (living shells with mandibles and eyes; a dividing cell), **Drones** (rotors, a turning ring with shield nodes, a three-legged turret, clamped capsules), **Crystal** (faceted shards lit from inside). Each draws the five kinds and the splitter's piece. `__gameState()` reports `family`.
- **Hit circles** unchanged by the looks (basic 9, fast 7, shielded 10, ranged 9, splitter 11, piece 6).
- **Marks (46):** Mk I below 300 years, Mk II from 300, Mk III from 700, each adding parts, lines, lights and a brighter core. A ranged enemy is never Mk I, a splitter always Mk III.
- **Colour drift (53):** teal at 0 years, cyan at 500, white-violet from 1,000, painted in 50-year steps.
- **Shield (48):** an energy-film hex bubble with a honeycomb while it has both hit points; it cracks on the first hit with a flash and flicker.
- **Ranged (49):** the hull keeps its heading, the barrel turns to the player; during the warning a red dashed sight line and a red core and barrel tip. No warning in a stasis tour (it does not fire there).
- **Splitter (50):** the seam glows and pulses, brighter at later marks.
- **Warp-in (51):** a new enemy grows in through a small ripple (looks only: it can be shot from its first frame); a splitter's pieces show at once.
- **Alive (52):** wobble and drift, blinking lights, turning rotors and rings, beating wings and mandibles, a pulsing core. All still with reduced motion; new enemies show at full size.
- **Round 2 (enemies with depth, strong):** a material per family: polished metal (Geometry), glossy chitin (Carapace), matte paint and gunmetal (Drones), glass lit from inside (Crystal); colours toned 0.3 towards grey; light fixed from the nose side. Still layers are painted once per family, kind, mark, colour step and half into textures (`scenes/enemyShading.js`, `paintLayer`); turning parts at 24 angles a turn, Carapace's beating parts at 9 poses; lights and glows drawn live each frame.

### 4.12 Shot looks
Built 2026-12-21, style A. Record: `HISTORY.md` 4.12.

- **Colour by the shot upgrades (37):** one ramp by the count of fire rate, damage, pierce and spread upgrades taken: amber at 0, then gold, pale gold and white-hot, stopping after 6. Move speed and armour do not count. A brighter core line from 1 upgrade on.
- **Shape:** damage thickens the shot, a rounded plasma bolt at 3 steps; pierce lengthens it with a white tip.
- **Glow (35):** a soft glow in the shot's colour.
- **Muzzle flash (36):** a short flash at each barrel tip drawn on the ship, on each `fired`; none in a stasis tour or with reduced motion.
- Enemy shots unchanged. `scenes/shots.js` (`shotLook`, `drawShot`, `drawFlash`).

### 4.13 The frame's looks
Built 2026-12-21, layout C, on the engine's frame strip (`../engine/README.md`, "The frame's strip and marks"). Record: `HISTORY.md` 4.13.

- **Instrument row** under the top bar (on a phone on its side, a 36 px column right of the play area): **armour lamps** on the left (5 slots; a lost lamp goes dark, a slot beyond the most armour the run has had is an empty socket), a five-digit **split-flap years counter** in the middle (replacing the top bar's years; the best score stays in the bar), and a **tech-gap gauge** on the right: YOU (amber, a segment per upgrade) over FOE (teal, a segment per 150 years), 8 segments each, both dropping together once either passes 8.
- **Reactions:** the hazard stripes scroll like a belt and the corner spirals turn, only while playing; the spirals spin at a jump; the play area's edge flashes red on an armour hit; the frame tints violet in a stasis tour (until the next tour starts); stencilled serials on the steel; wear that grows from tour 2 to 6 and is clean each run.
- **Reduced motion:** no belt, turning or spin; the counter's digits change at once; the red edge shows without its glow.
- **Code:** `frame.js` fills the strip and sets the marks `hit`, `jump`, `stasis`, `tour` and `armour` (not used by `frame.css` yet); everything else is `frame.css`.

### 4.14 Enemy hits and deaths
Built 2026-12-21, style B (soft burst). Record: `HISTORY.md` 4.14.

- **A kill:** a white core flash, a soft puff in the enemy's colour, a ring that grows and fades, and four fragments in the family's look. Sized by the enemy's hit circle, a little brighter at later marks.
- **By type:** the shielded enemy's bubble shatters into hex shards; the splitter's two halves move to where its pieces appear, then the pieces take over.
- **Hit-stop (60):** a kill freezes the whole game for 2/60 s, none within 0.3 s of the last; none with reduced motion and none in tests (the `hitStop: false` test option).
- **Reduced motion:** only a 0.2 s fade.
- A surviving hit shows only the shield's crack (4.11). A jump clears the field without bursts; bursts already going finish under the jump card. Blade kills look the same.
- **Not taken:** idea 59 dropped, idea 58 postponed (`IDEAS.md`).
- `scenes/deaths.js` (`makeDeath`, `drawDeath`), `hitstop.js`.

### 4.15 Longer runs
Built 2026-12-21. Record: `HISTORY.md` 4.15.

- **Target:** a good run lasts 7 to 10 tours.
- **Even shot counts fixed:** one shot always flies straight at the target (4.4).
- **Stasis:** a third as many enemies as a rifle tour (4.5).
- **Strikes** by tour, capped at 4, volleys at least 3.5 s apart and speeding up half as fast (4.8).
- **Enemies unchanged:** if runs still end before tour 7 after the author's playtest, enemy growth is the next question.

### 4.16 The HUD's looks
Built 2026-12-22, style B (stencil military) with smaller icons. Record: `HISTORY.md` 4.16.

- **Text:** "TOUR n" in the top left (and "STASIS: BLADE" in a stasis tour), in the frame's bold stencil capitals with a dark outline.
- **Timer bar (20):** a thin bar along the top edge empties over the tour's 45 s, notched every 5 s: amber, violet in stasis, white for the last 5 s. Hidden outside a tour.
- **Upgrade icons (21):** small plates in the top right, one per upgrade type taken with a count from ×2 (fire rate, damage, pierce, spread, move speed; none for armour). The four shot icons are grey while a stasis tour is fought. They also show on the card, the choice and travel.
- **Banner (22):** "TOUR n" or "STASIS FIELD" slides in from the left over a band of hazard stripes (amber, or violet for stasis) and fades out after 2.5 s; with reduced motion it shows at once and does not fade.
- **Heartbeat (23):** at 1 armour a thin red band along the play area's edges (40 CSS px, fading inwards; thinner since the 2026-12-22 playtest, which found the old radial vignette distracting) beats a double thump once a second, on play time (stops on pause and in a hit-stop); a still faint red edge with reduced motion. No sound or vibration.
- `scenes/hud.js` draws it from `hudModel()`.

### 4.17 Armour on the ship
Built 2026-12-22, style A (hard metal). Record: `HISTORY.md` 4.17. Looks only: nothing here changes a rule.

- **Plates are the armour points (30):** the flank plates show the armour points left, as the frame's lamps do: one mirrored pair per point, up to 5 pairs from nose to tail, placed by hand per ship (`plates` in `scenes/ships.js`), so a run starts with 3 pairs. Pale metal edged in the ship's trim, with two rivets and a thin highlight. They no longer count the armour upgrades taken.
- **Which plate breaks:** the rearmost pair, so the plates empty from the tail towards the nose. A lost pair leaves a dark bolted mount; a spot beyond the most armour the run has had shows nothing.
- **Fragments (31):** on each armour hit the broken pair flies off: a white-to-amber flash, sharp shards and hot streaks on each flank. On the run's last hit the pair breaks off, but the game-over screen stops the field on that frame, so its pieces show just breaking off, behind the panel (`HISTORY.md` 4.17, choice 2).
- **Hex shimmer (32):** during the hurt grace a pale amber hex lattice flickers over the ship, a brighter band sweeping across it twice, in place of the old blink; the glow stays.
- **Sparks at 1 armour (33):** hot streaks spit now and then from a bare mount while armour is 1, whenever the ship is drawn (play and travel), the same in a stasis tour; they stop on pause. No smoke.
- **Lock-on (34):** after the +1 armour upgrade the new pair slides in from outside the flanks when travel starts, then clamps with a white flash and two bracket marks.
- **Settings picture:** the Ship stepper shows 3 plate pairs, the starting armour.
- **Reduced motion:** no fragments or sparks; a lost pair's mount and a new pair show at once; the shimmer is still.
- `scenes/armour.js` (the model and the drawing), drawn by `armourLooks()` in `scenes/field.js`; the plates and mounts are painted into the hull's texture (`paintHull`).

### 4.18 The joystick's looks (decided 2026-12-26, variant B picked from the prototype, not built yet)
Decided with the author on 2026-12-26, who asked for ideas after Spice Run's joystick of sand (`../dune/README.md` 10.13), then tried a prototype with three looks and each detail on or off: "I like the variant B, medium size, all other details ON." Looks only: the drag, the dead zone, the curve and the base following the thumb (4.2, 10.5) stay as they are. Until it is built, the joystick is two plain grey outlined circles.

- **Thruster (105, variant B):** the thumb is a bead of the ship's own blue-white flame, with a soft flame running back to the joystick's centre that grows longer and brighter with speed. The ring is barely there. Soft gradients only, no outlines or hard edges.
- **Landing rings (106):** two soft rings of light spread and fade where the thumb first touches.
- **Full speed glow (107):** the ring lights up on the side the thumb pushes towards when the thumb reaches the edge.
- **Violet in stasis (108):** in a stasis tour the joystick turns towards the stasis violet and its flicker freezes, as the sky does (4.9).
- **Letting go (109):** the flame dies back to the centre and fades, instead of vanishing at once.
- **Ship colour (110):** the thumb takes a faint tint from the ship's glow colour. On ships with an amber glow (the Dart) this leans towards the strikes' amber: look at it in the playtest.
- **Size:** Normal, today's `joyR` 90. No size setting in this build (111 stays open in `IDEAS.md`).
- **Not picked:** A, a collapsar (a ring of light round a dark well, a star as the thumb), and C, a gunmetal flight stick.
- **Reduced motion** (as in the prototype): no landing rings, no flicker, and letting go is a plain fade.
- **Long Tour's own code**, not shared with Spice Run: `scenes/hud.js` draws it from textures painted once, colours from `scenes/look.js`, numbers in `tuning.js`.
- **Tests** (wiring only, `../README.md` 9.1): for example, a landing starts the rings once per touch, a stasis tour turns it violet, and none of the motion shows with reduced motion. Nothing on sizes, colours or timings.
- **Build:** one pull request, all of the above. The author plays it.

**First guesses from the prototype** (CSS pixels and seconds; checked by the author's playtests, not by tests). The prototype was throwaway and its code is not kept, so its numbers are here. `amt` is the move amount (0 to 1), `m` the thumb's distance from the centre (at most `joyR`), `full` the full speed level (0 to 1). "Added" means additive blending; `mix(a, b, f)` and `toned` are those of `scenes/look.js`.
- **Colours:** main `SKY.thruster`, deep `SKY.flameDeep`; in stasis each is mixed 0.72 towards `C.stasisLine`.
- **The soft light** used throughout, radius 32 at scale 1: alpha 1 at the centre, 0.55 at 0.25 of the radius, 0.16 at 0.55, 0 at the edge.
- **A soft band** of width w round a radius: alpha falls off as `exp(-(d / w)^2)` at distance d from that radius, to nothing at 2.6 w.
- **Ring:** a band round `joyR`, w 7, main colour, alpha 0.17.
- **Full speed glow:** a band round `joyR`, w 9 inside and 8 outside, white-blue at its middle (main mixed 0.5 to white) to the main colour, alpha 0.8, kept by angle as `((1 + cos a) / 2)^9` from the push direction; added at alpha `full`. `full` goes to 1 from 0.97 of `joyR` and back below it, easing at 12 per second.
- **Centre:** a deep soft light, scale 0.55, alpha 0.4, added.
- **Flame:** a soft light every 4 px from the thumb to the centre, all added; u runs from 0 at the thumb to 1 at the tail. Place `m (1 - u flick)`; scale `(0.4 + 0.2 amt) (1 - u)^0.7 + 0.12`; alpha `(0.08 + 0.09 amt) (1 - 0.55 u)`; main colour for u below 0.45, then deep. For u below 0.6 a white one on top at half the scale, alpha `0.07 amt (1 - u / 0.6)`. Flicker: `flick = 1 - 0.07 (1 + sin(23 t) sin(9.7 t))`.
- **Thumb:** a deep soft light, scale `1.1 + 0.25 amt`, alpha `0.45 + 0.4 amt`, added; over it a bead of radius 17, white at the centre, main mixed 0.7 to white at 0.35 (alpha 0.9), main at 0.7 (alpha 0.4), clear at the edge, scale `0.9 + 0.2 amt`, alpha 0.92.
- **Ship colour:** on the thumb's light and bead only, their colours mixed 0.5 towards `toned(glowOf(ship), 0.15)`.
- **Landing rings:** over 0.7 s, the second starting at 0.25 of it; each a band round radius 56, w 8 inside and 5 outside, `SKY.collapsarHot` (white-blue at its middle), alpha 0.7; with its own progress f, scale `0.22 + (1 - (1 - f)^2)`, alpha `0.8 (1 - f)`, added.
- **Letting go:** over 0.26 s with progress p, the thumb's distance is `m (1 - p)^2` and everything's alpha is `1 - p`.

**For the build to settle:** what a joystick that lets go because the jump card appears does (the joystick is drawn only while a tour is fought), and a cheap way to draw the flame, about 23 added lights at full drag.

## 5. Decorative frame
`frame.css` and `frame.js`, loaded only when the game opens. CSS and inline SVG only.
- Palette: gunmetal grey, amber, off-white.
- Top bar: amber hazard stripes; the title in stencil capitals; the best score (the years are the frame's counter).
- Play area: a rivet-plate border over a faint starfield; a collapsar spiral in each corner.
- The instrument row and the frame's reactions to play: 4.13.
- Panels: steel plate with an amber rule. The jump card and the upgrade cards are styled here too (`.game-forever-war`).

## 6. Tuning
The rule values are in `sim/tuning.js` (world units and seconds); presentation values in `tuning.js` (`C`, sizes in world units unless they say CSS pixels) and sound levels in `S`. Colours are in `scenes/look.js`. Agreed in the first Q&A: tour length 45 s, jump 20 to 300 years, 3 armour points, stasis from tour 3 at 1 in 4. Everything else is a first guess, checked by the author's playtests, never by tests.

**Rules** (`sim/tuning.js`):

| Area | Values |
|---|---|
| Player | `speed` 120, `armour` 3 (max 5), `hurtGrace` 1 s, `knock` 34, hit circle 9 |
| Tours | `tourSeconds` 45, `graceSeconds` 1.5 (no spawns at the start of a tour), `cardSeconds` 2.6, `travelSeconds` 2.5, jump 20–300 years, stasis from tour 3 at 0.25 |
| Rifle | `fireEvery` 0.42 s, `range` 230, `shotSpeed` 330, `spreadAngle` 0.2 |
| Blade | `swingEvery` 0.6 s, `reach` 36 (+15% per spread upgrade) |
| Spawning | every 1.35 s / (1 + years/420), never below 0.32 s, three times as long apart in a stasis tour (`stasisSpawn` 3); enemy speed × (1 + years/2400) |
| Traits unlock at | fast 100 years, shielded 250, ranged 450, splitter 700 |
| Enemies | basic 36 u/s; fast 72; shielded 32, two hits; ranged 34, keeps 140 away, fires every 2.6 s (0.7 s warning); splitter 30, splits into two pieces at 52 |
| Upgrades | fire and swing rate ×0.8 interval, +1 damage, move ×1.15, +1 pierce, +1 shot |
| Strikes | `strike.r` 34, `warn` 1.2 s, `live` 1 s, first volley at 4 s, every 8 s / (1 + years/1200), never below 3.5 s; one more strike every 3 tours (`perTours`), at most 4 (`maxStrikes`); aimed scatter 90 |

**Looks** (`tuning.js` `C`; the first guesses behind each block are listed in `HISTORY.md` under its section):

| Block | What |
|---|---|
| `joyR`, `joyDead`, `joyCurve` | The joystick (CSS pixels): radius 90, dead zone 8, curve 1.2 |
| `swingShow`, `bannerSeconds`, `shakeSeconds`, `shakePx` | The blade's ring 0.18 s, the banner 2.5 s, the hurt shake 0.25 s and 10 px |
| `parallax`, `travelStream`, `travelFadeOut`, `nearStar` | Parallax depths and travel (4.9) |
| `sky` (with `sky.soft`) | Systems, the collapsar, wreckage, distant war, edges, the red shift; the soft bodies' shading (4.9) |
| `blast` | The strikes' soft billows (4.8) |
| `ship` (with `ship.shade`) | Facing, flame, upgrade parts, glow, nav lights; the ships' shading (4.10) |
| `enemy` (with `enemy.shade`) | Marks, drift, warp-in, alive motion; the materials, colour steps, painted angles and poses (4.11) |
| `shot` | The shot ramp, shapes, glow and muzzle flash (4.12) |
| `death` | The kill's burst and the hit-stop (4.14) |
| `hud` | The timer bar, text, icons, banner and heartbeat (4.16) |
| `armour` | The plates and mounts, fragments, shimmer, sparks and lock-on (4.17) |
| `frame` | The frame's reaction times and the gauge's steps (4.13); its sizes and speeds are in `frame.css` |

## 7. Playtest log
| Round | Feedback | Change | PR |
|---|---|---|---|
| — | (first build) | Rough playable build | #20 |
| — | Author: "I like it", improvements to come (2026-11-29) | Passed the success test; status `released` | Icebreaker build PR |
| — | (Phaser port, 2026-12-19) | Moved from KAPLAY to Phaser 4 in three layers, same rules, tuning, text, sounds and look; the author plays it next | Long Tour Phaser build PR |
| — | Author: "the long tour works" (Phaser build, 2026-12-19) | No change; the four postponed ideas (WASD by position, shot glow, kill burst, trails) keep waiting, the author's call | — |
| — | Author: "i can literally stay on the center of the screen without any movement and i can pass more of the levels" (2026-12-19; there before the Phaser port) | Strikes (4.8): volleys of warned, then live amber circles, one aimed near the player | Long Tour strikes PR |
| — | (skies build 1, 2026-12-19, from the visual ideas 71, 73, 74, 78 and the author's travel) | A system per tour, parallax, the stasis sky, and 2.5 s of travel after the upgrade choice (4.9); the author plays it next | Long Tour skies build 1 PR |
| — | Author on skies build 1: "no changes for now, i have some ideas, but lets see after the second build" (2026-12-19) | No change; build 1's five open choices stand until the author's ideas after build 2 | — |
| — | (skies build 2, 2026-12-19, from the visual ideas 72, 75, 76, 77) | The collapsar, the sky's three ages, the distant war and the planet edge (4.9); the author plays it next | Long Tour skies build 2 PR |
| — | Author on skies builds 1 and 2: "the result is not bad, but i need some improvements": "more colurful effects as a whole"; "the star systems are barely distinguishable mostly dark and faint colors of the planets"; "when there is a very close planet, it is mostly barely visible"; "the paralax is too minimal. it can be a bit stronger"; "i dont see which of the L group features are implemented" (2026-12-19) | Round 2 (4.9), from a Q&A and prototype variant A: a colourful sky under a dark veil, planets lit from the star, a big planet, stronger nebulae and parallax, a bigger collapsar, burning planets, planet and base edges, the red shift on the jump card. Before it, all of L (71 to 78) was drawn except fire, a base's edge and the red shift, but most of it was hidden by build 1's "It stays quiet" rule. The author plays it next | Long Tour skies round 2 PR |
| — | (the player's ship, build 1, 2026-12-20, from the visual ideas 24 to 29 and 45) | The disc becomes one of ten ships, picked per run from the seed: nose by movement, an aiming turret, a flame, upgrade parts, a glow, nav lights, the travel turn and the dead gun in stasis (4.10); the author plays it next | Long Tour ship build 1 PR |
| — | (the player's ship, build 2, 2026-12-20) | A Ship row in Settings (Random, the default, and the ten by name), and the tour 1 banner names the run's ship (4.10); the author plays it next | Long Tour ship build 2 PR |
| — | (Ship stepper, 2026-12-20, the settings panel's PR 4) | The Ship row becomes a stepper with a picture of each ship, arrows and a dot per choice (4.10); the author plays it next | Long Tour Ship stepper PR |
| — | Author: "for the long tour change the look of the enemy strikes. I want them to appear like circular blast, like something that explodes, with different colors, but not too colorfull" (2026-12-20) | Strikes drawn as blasts in five muted colours: flash, ragged fireball, hot heart, sparks, no round outline (4.8); rules unchanged; the author plays it next | Long Tour blast strikes PR |
| — | "It doesn't sit well on landscape mode. Better make it look one and the same like in the portrait mode" (2026-12-20, all games, after the new Settings panel) | Every panel (start, pause, game over, Settings) looks the same on a phone on its side as upright: Settings panes stacked with Done at the bottom, buttons in a column; a panel too tall scrolls; the ornament above a panel shows on its side too and the Ship picture keeps its upright size (`../README.md` 4.8) | Landscape panels PR (app version 83) |
| — | Author: "i need to change something in the stasis level in the long tour game. I is an interested idea, but it is too hard, especially after the 4-5 run where it it leads almost every time to game over." (2026-12-21) | Half as many enemies in a stasis tour (`stasisSpawn` 2, 4.5), chosen by the author from four options measured in the simulation: at 400 to 600 years a still or circling bot took 9 to 11 hits in a stasis tour against 1 to 9 in a rifle tour, and takes 3 to 4 now; a stronger blade or slower enemies made standing still safe. The nine postponed ideas keep waiting, the author's call; the author plays it next | #181 |
| — | (the frame, 2026-12-21, from the visual ideas 1 to 9, layout C from the prototype) | An instrument row under the top bar with the armour lamps, a split-flap years counter and a tech-gap gauge (a narrow column on a phone on its side); moving stripes, turning spirals that spin at a jump, serials, a red edge on a hit, a violet frame in a stasis tour, wear that grows over a run; the HUD's armour squares and the top bar's years removed (4.13); the author plays it next | Long Tour frame PR |
| — | (shot looks, 2026-12-21, from the visual ideas 35 to 37 and the author's idea, style A from the prototype) | Shots amber to white-hot by the shot upgrades taken, thicker with damage (a plasma bolt at 3), longer with a white tip with pierce, a soft glow, a muzzle flash at each barrel tip (4.12); the author plays it next | Long Tour shot looks PR |
| — | Author: "They look pretty unnatural, starting with circle, then changing background, then the flame like shape starts to grow to the same size, with clean stroke lines between layers instead of some smoot gradient." (2026-12-21, on the blast strikes); from the prototype: "i chose C" | Strikes drawn as soft billows, style C (4.8): a pulsing glow and four short arcs while warning, then a flash, a heat glow and nine soft fire puffs cooling into rising smoke, all soft tinted glows, the fire additive; colours and rules unchanged; the author plays it next | Long Tour strike billows PR |
| — | (enemy deaths, 2026-12-21, from the visual ideas 55, 56, 57 and 60, style B from the prototype) | A kill shows a soft burst: a white core flash, a soft puff in the enemy's colour, a ring, fragments in the family's look, the shield's bubble shattering, the splitter's halves moving to its pieces; a short hit-stop, none within 0.3 s of the last; with reduced motion only a fade (4.14); the author plays it next | Long Tour enemy deaths PR |
| — | Author: "for the long tour i need some improvements in the gameplay. The idea is to make the gameplay a bit longer without making the game too easy." Even shot counts "feel more like downgrade"; "the stasis level is still too hard. Maybe, reduce the enemies a bit more"; "cap the strikes max 3 or 4 and increase them more gradually" (2026-12-21) | Longer runs (4.15): one shot always flies straight at the target (with 2 or 4 shots none did, a bug); a third as many enemies in a stasis tour (`stasisSpawn` 3); strikes by tour, 1 in tours 1 to 3 up to 4 from tour 10; volleys at least 3.5 s apart, speeding up half as fast. Bots now die a tour later on the median; the author plays it next | Long Tour longer runs PR |
| — | (ships with depth, 2026-12-21, style B from the prototype) | The ten ships painted photographic: a metallic sheen, panel lines, a sharp highlight and lit rim, a glass canopy, lit barrels, dark nozzles and a white-hot flame, the colours toned down; the light fixed to the ship, the shapes and size unchanged, the glow smaller (4.10 round 2); the author plays it next | Long Tour ships with depth PR |
| — | (soft skies, 2026-12-21, style B from the prototype) | The star, planets, rings, moons, planet edge and collapsar painted with smooth shading, the colours toned down (4.9 round 3); the author plays it next | Long Tour soft skies PR |
| — | (enemies with depth, 2026-12-22, strong from the prototype) | A material per enemy family (metal, chitin, painted machinery, glass lit from inside), the colours toned down, the light fixed to each enemy (4.11 round 2); the author plays it next | Long Tour enemies with depth PR (#200) |
| — | (the HUD, 2026-12-22, from the visual ideas 19 to 23, style B from the prototype with smaller icons) | A timer bar along the top in place of the seconds (amber, violet in stasis, white for the last 5 s); upgrade icons with counts top right, the shot icons grey in stasis; a striped banner sliding in at a tour's start; a red heartbeat vignette at 1 armour; the text in stencil capitals (4.16); the author plays it next | Long Tour HUD PR |
| — | (armour on the ship, 2026-12-22, from the visual ideas 30 to 34, style A from the prototype) | The flank plates show the armour points, a pair per point; a hit breaks off the rearmost pair in shards and streaks, leaving a bolted mount; a hex shimmer in the hurt grace in place of the blink; sparks at 1 armour; a new pair locks on with a flash after +1 armour (4.17); the author plays it next | #205 |
| — | Author: "can you make the red effect when the player is on 1 armour thinner. Its a bit distracting now" (2026-12-22, after the armour build) | The heartbeat at 1 armour (4.16) is a red band of one width, 40 CSS px, along every edge, fading inwards, in place of the radial vignette that tinted most of an upright phone's play area; the beat, its strength and the edge line are unchanged. The eight postponed ideas waiting on the next playtest (58, 66 to 68, 96 to 101) keep waiting, the author's call; the author plays it next | #230 |

## 8. Game-specific tests
No tests on tuning values or on looks (`../README.md` 9.1).

**Node** (`tests/sim/*.test.js`, `node --test`, run by `tools/check.sh`; every state built by the real simulation, numbers read from `sim/tuning.js`, no statistical tests; `helpers.js` has `play`, `change`, `SEEDS`):

| File | Checks |
|---|---|
| `tours.test.js` | The order card, pick, travel, fight; the tour clock, spawns and strikes stopped in travel |
| `traits.test.js`, `stasis.test.js`, `combat.test.js`, `upgrades.test.js`, `end.test.js`, `world.test.js` | The rules by area (one shot always straight at the target, 4.15, in combat) |
| `strikes.test.js` | Warning then live, hurts only while live and inside, the grace, none in stasis, enemies unharmed, one aimed strike per volley and more by tour up to the cap |
| `invariants.test.js` | A seeded wander over 20 seeds: JSON round-trip and no change to the input (every 10th tick, and every pick and resize), same seed and actions give the same run, armour, years, tour, bounds, ids, mode |
| `text.test.js` | Every key the simulation names has words; every game-over heading has its tip |
| `input.test.js` | `input.js` logic |
| `skies.test.js` | The same system and travel line for a seed and tour, the sky's stages at the traits' years, the same distant war |
| `ships.test.js` | Random's ship the same for a seed and one of the ten; the Ship setting's keys match the ten |
| `enemies.test.js` | The family the same for a seed and one of the four |
| `shots.test.js` | The upgrades that colour the shots are the simulation's keys |
| `deaths.test.js` | The hit-stop's wiring: a kill holds back its time, none within the gap, none when off |
| `frame.test.js` | The gauge's counts |
| `hud.test.js` | Icons after their upgrades (none for armour), the shot icons grey in stasis, the heartbeat at 1 armour, the bar hidden outside a tour |
| `armour.test.js` | The plate pairs match the armour points, with mounts up to the most the run had; a hit breaks the rearmost pair; the new pair locks on when travel starts (at once with reduced motion); the sparks at 1 armour only |

**Browser** (`tests/forever-war.feature`, steps in `tests/steps.js`; "fast" and "very fast" both mean speed 30; `__gameState()` is the simulation state plus the run's `ship`, `family` and `seed`; the shared shell is covered by `tests/features/13-games.feature`, and GM-24 checks that Long Tour shows without the switch):
- GM-25: the keyboard moves the player.
- GM-26: dragging moves the player.
- GM-27: a full run (fixed seed, speed 30) passes the first tour, the jump adds 20 to 300 years, the frame's counter rolls to the score, the run ends with "Killed in action" and a tip, and the best score is kept.
- GM-28: tapping an upgrade card (`data-upgrade`) applies it and starts tour 2; the gauge follows the upgrades and the years.
- GM-29: with seed 6 (speed 30), tour 3 is a stasis field, the weapon is the blade and the screen is marked `stasis`.
- GM-30: turning the phone mid-run keeps the game going; on its side the frame's strip is a column right of the play area, within the frame rule.
- GM-31: a full run plays its key sounds, the strike sounds included, and vibrates.
- GM-113: Random is the default Ship, and the run flies the ship Random picks for its seed.
- GM-114: a ship picked in Settings during a pause is the ship of the next run; the panel fits upright and on its side.
- GM-119: every Ship choice in the stepper draws a picture.
- GM-121: a run reports its enemy family, the one its seed picks.
- GM-126: walking into a strike at normal speed until a hit puts out a lamp and marks the screen `hit`.
- GM-32 (manual): the playtest checklist on the phone.

Steps that must get through tours (GM-27, GM-28, GM-29, GM-31) dodge strikes: the test player steps away from any strike near it, frame by frame, and otherwise stands still. Hit-stop is off in every scenario (`hitStop: false`, `GAME_OPTS` in `tests/steps/games.js`).

## 9. Sound and vibration
Sound effects only, made in code on the engine's audio service; no sound files. Levels in `S` in `tuning.js`, balanced in the playtest.

| Moment | Sound | Vibration |
|---|---|---|
| Start screen | A low ship's hum | |
| Shot | Short sharp zap (at most one every 60 ms, so spread shots do not stack) | |
| Enemy hit / killed | Tick / burst | |
| Your armour hit (an enemy, a shot or a strike) | Dull thud | Short pulse |
| Blade swing (stasis) | Swish | |
| Enemy shot | Rising blip | |
| Jump | Rising whoosh | |
| Upgrade picked | Bright confirm | |
| Killed in action | Low crash, then silence | Long buzz |
| Strike volley shows (4.8) | Soft warning tone | |
| Strike goes live (4.8) | Low thud | |

Skies, travel, the frame and the HUD make no sound.

## 10. Architecture
Phaser 4 in the three layers of *The Weight of the Living* ([`../doomsday-book/README.md`](../doomsday-book/README.md) section 6, [ADR 0001](../../docs/adr/0001-phaser-and-three-layers.md)). Moved from KAPLAY on 2026-12-19, decided in the wayfinder map [Long Tour on Phaser](https://github.com/factor5/nova-archive/issues/129); the port's reasons, plan and tickets are in `HISTORY.md` section 10.

### 10.2 Layers and files
- **`sim/`:** pure and seeded, with no Phaser, page or engine, and no wall-clock or timer calls (DI-19). `newRun(seed, {w, h}) → state`, `step(state, action) → {state, events}`, `canDo(state, action)`; read-only queries such as `target(s)`, `isLive`. Rule numbers in `sim/tuning.js`. It exports the keys `scenes/text.js` covers (`EVENT_TYPES`, `KINDS`, `TRAITS`, `UPGRADES`, `LINES`, `OTHER_KILLERS`).
- **`scenes/`:** Phaser presentation. Scenes draw the state and play events, and never work out rules. Every player-facing word is in `scenes/text.js`.
- **`game.js`** (glue): the only file that knows all layers. It runs the tick accumulator, sends actions to `step`, hands each frame's events to the scenes, `frame.js` and `sounds.js`, and reports score and game over to the engine.
- **`input.js`**, **`frame.js`**, **`shiprow.js`**, **`hitstop.js`**, **`sounds.js`** (package root): input (10.5), the frame (4.13), the Ship row (4.10), the hit-stop clock (4.14), sounds driven by events.
- **`tuning.js`** (package root): presentation values only (`C`, `S`).

### 10.3 Time: fixed ticks
- The simulation moves only in fixed ticks of 1/60 s (`TICK`) and never gets a `dt`, so the same seed and actions give the same run.
- `game.js` adds the engine's `dt` to an accumulator each frame, runs as many ticks as fit and carries the remainder; the engine already caps `dt` at 0.1 s × speed.
- Pause, the test hook's `speed` and a kill's hit-stop change only how much `dt` reaches the accumulator, never the simulation.
- **"Same run"** means the same JavaScript engine; it is not promised across browsers, because the rules use `sin`, `cos`, `atan2` and `hypot`.

### 10.4 State, actions and events
- **Actions:** `{type: 'tick', move: {x, y, amount}}` (aiming, fire, the blade, spawning, strikes and the timers all run inside it); `{type: 'pick', card: 0|1}` (only in `pick` mode, otherwise `step` throws); `{type: 'resize', w, h}` (scales every position and clamps the player).
- **State** is plain data, copied on every tick (`step` never changes its input): `w, h` (shorter side 360); `mode` (`fight`, `card`, `pick`, `travel`; ticks run in all, but nothing moves outside `fight`); play time `tick`/`t` and the tour, card and travel times; `tour`, `stasis`, `years`; `player`; `upgrades`; the spawn, fire and swing timers, `spreadSide`, `swungAt`; `enemies` (with ids), `shots` (keeping the ids they hit), `enemyShots`, `strikes` and `strikeT`; `jump` and `offer`; two mulberry32 streams, `rng` and `stasisRng`; and after death `end: {by, stasis}`, after which every action throws and `canDo` is false.
- **No presentation randomness in the state:** stars, the shake and every look use the scenes' own seeded randomness.
- **Events** are one-off moments, past tense, carrying ids, keys and numbers, never words: `fired` `{shots, target}` (one per volley); `hit` and `killed` `{enemy, kind, x, y}` (a splitter's `killed` adds `pieces`); `hurt` `{by, armour}`; `swung`; `enemyFired`; `volleyShown` `{strikes}`; `volleyLanded`; `jumped` `{years, total, line, traits, offer}`; `picked` `{upgrade}`; `tourStarted` `{tour, stasis}`; `died` `{by, stasis, total}`. Anything that lasts (armour, the hurt shimmer, the blade's ring) is drawn from the state.
- **How the glue uses events:** it collects them from every tick of a frame, in order, and hands that one list on. `jumped` becomes `onScore(total)`, `died` becomes `onGameOver`; `hurt` drives the vibration and the shake (none with reduced motion); `killed` starts a hit-stop and a death (4.14); `hurt` breaks off a plate pair (4.17). The sim never says "blade": `died.stasis` makes the text say "cut down".

### 10.5 Input
- **Touch:** the canvas's own pointer events with pointer capture, positions in CSS pixels; Phaser input is not used. A second finger is ignored.
- **Keyboard:** the game's own `window` keydown and keyup listeners, read by `e.key` (arrows, WASD). Held keys clear on blur and when play stops. While a finger is on the joystick, the joystick wins. Keys 1 and 2 send `pick` only while the choice shows.
- **`input.js`** returns the shaped move (a unit direction `x, y` and `amount` 0 to 1, with the dead zone, curve and keyboard diagonals). The joystick lets go on the jump card, pause, when play stops and on blur (`letGo()`, `release()`), and is drawn on the HUD's camera, so it never shakes. `destroy()` removes every listener.

### 10.6 Drawing, HTML layer and look
- **The field** (`scenes/field.js`): the sky, strikes, enemies, shots, deaths and the ship, on Phaser `Graphics` plus images from pools: painted canvas textures for the sky's bodies, the ships and the enemies, and one shared soft glow texture (`lt-glow`), tinted, for glows. The stasis tint is a rectangle under the field; a camera filter would tint the enemies too.
- **The screen shake** is the game's own: it fades, uses the scenes' seeded randomness and follows the test speed (Phaser's `camera.shake` does none of these).
- **HUD and banner** (`scenes/hud.js`): Phaser, on a camera in CSS pixels (zoom = pixel ratio), text at the pixel ratio's resolution. They never shake.
- **Jump card and upgrade choice** (`scenes/card.js`): HTML in the engine's `layer`, real `<button>`s with `data-upgrade="<key>"`, styles in `frame.css` (`.game-forever-war`). The layer shows only in play; a pause hides it under the engine's panel.

### 10.7 Tests
Section 8. The browser steps read `mode` and `end`; the shared moving steps read the player's x from `player.x` (`playerX` in `tests/steps/games.js`); `CLOCKED` is `__gameState().t > 0`.
