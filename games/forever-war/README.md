# Long Tour (*The Forever War*)

The second book game. This folder is its self-contained package. General rules and the process are in [`../README.md`](../README.md); the engine contract is in [`../engine/README.md`](../engine/README.md). Decisions were settled in a Q&A with the author on 2026-11-28.

## 1. Overview
| | |
|---|---|
| Book | *The Forever War*, Joe Haldeman (`the-forever-war--joe-haldeman`; Hugo 1976, Nebula 1975) |
| Game | Long Tour, top-down auto-fire shooter, endless score run in tours |
| Slug | `forever-war` |
| Status | released (passed the success test, 2026-11-29); playtest improvements continue |
| Identity and text | `game.json` |
| Rules | `sim/` (pure and seeded, no Phaser or page; `sim/tuning.js` holds the rule values) |
| Drawing and words | `scenes/` (Phaser scenes for the field and the HUD, the HTML jump card, `ships.js` for the player's ten ships (4.10), `enemies.js` for the enemies' four families (4.11), `shots.js` for the player's shots and muzzle flash (4.12), `pen.js` the pen both draw with, `text.js` for every word) |
| Input | `input.js` (joystick and keys, shaped into the move value) |
| Glue | `game.js` (fixed ticks, actions and events, score and game over) |
| Tuning | `sim/tuning.js` (rules), `tuning.js` (`C` for the joystick and looks, `S` for sound levels) |
| Sound and vibration | `sounds.js` (section 9) |
| Frame | `frame.css` |
| Tests | `tests/sim/*.test.js` (Node), `tests/forever-war.feature`, `tests/steps.js` (Playwright Test, project `game-forever-war`) (section 8) |
| Visual ideas | `VISUAL-IDEAS.md` (numbered list from 2026-12-19; decided ideas are marked there and described in 4.9 to 4.13) |
| Architecture | Phaser 4 in three layers (section 10), moved from KAPLAY on 2026-12-19 |

## 2. Plot moments (approved by the author, 2026-11-28)
Drafted from the Wikipedia plot section of *The Forever War* in our own words; no names, generic terms ("the enemy", "home").

**Source quality:** the plot section is complete for the whole arc (about 4,500 characters) and covers the ending, but it is thin on combat: it names three battles (the first, the second, the last) and spends most of its length on how society at home changes. Collapsars and time dilation are covered clearly.

| # | Moment | Use in the game |
|---|---|---|
| 1 | Highly educated recruits are drafted into an elite force to fight an alien species blamed for attacks on colony ships; the training is brutal and kills some of them. | Intro line |
| 2 | Troops travel through linked collapsars that cross light-years in an instant, but the near-lightspeed legs to and from them mean decades or centuries pass at home while the soldiers live through months. | The jump card and the "Years" score |
| 3 | In the second battle the enemy has far better weapons, because more time has passed for them. | Core rule: each jump, the enemy's tech moves ahead |
| 4 | One soldier survives four subjective years while more than a thousand pass at home; he rises in rank simply by outliving everyone, and ends up leading troops whose language he barely understands. | Flavour lines on the jump card; rank as a milestone only if the game sticks |
| 5 | The last battle happens inside a stasis field that stops all energy weapons, so both sides fight with blades. | The stasis tour (4.5) |
| 6 | The war turns out to have started from a misunderstanding, the lost ships were accidents, and it ends after more than a thousand years. | Not now. Candidate "the war is over" ending only if the game sticks |

## 3. Text in the game
In `game.json` (`intro`, `help`, `tips`; the score is labelled "Years" via `scoreLabel`).

- **Intro** (start screen, from moments 1 to 3): "Drafted, trained and shipped out through the collapsars. Every jump costs the folks back home decades; the enemy uses those years better than we do."
- **How to play** (start screen): drag anywhere to move (keyboard: arrows or WASD); your weapon aims and fires by itself; keep out of the amber strike zones; survive each tour; after each jump, pick one upgrade.
- **Travel line** (HUD, while the ship travels to the next tour, 4.9): one of eight lines in `scenes/text.js` (`TRAVEL`), for example "A dot ahead becomes a sun."
- **Jump card** (HTML over the canvas): "+N years at home", the total, one of eight flavour lines from moments 2 to 4 (in `scenes/text.js`, for example "Your squad no longer speaks your language."), and an intel line for each enemy trait that the jump unlocked ("Intel: they shoot back now.").
- **Tips** (game-over screen): one way of losing, "Killed in action". The heading names what killed you and picks the tip: *overrun* (basic), *run down* (fast), *shields held* (shielded), *shot down* (ranged), *swarmed* (splitter or its pieces), *cut down* (anything in a stasis tour). *Caught in a strike* (4.8), tip "Strikes land where you stand. Keep moving."

## 4. Design sheet

### 4.1 Goal and score
- Survive as many tours as possible. **Score: "Years"**, the time passed at home, added up over every jump. Best score kept locally.
- Endless; the run ends when you die. No ending screen for now (moment 6 is a later candidate).

### 4.2 Controls
- **Touch:** the floating joystick from Spice Run (drag anywhere; drag distance sets speed; the base follows the thumb). One thumb only.
- **Keyboard:** arrows or WASD to move; keys 1 and 2 pick an upgrade.
- **Weapon:** aims at the nearest enemy and fires by itself. The player never aims.

### 4.3 Tours and jumps
- A run is a series of **tours**. Each tour: survive **45 s** while enemies come in from the edges.
- After a tour, a **jump card** shows over the field (HTML): "+N years at home" (N random, **20 to 300**) and a flavour line. Then an **upgrade choice**: two cards, tap one (or 1/2). Then 2.5 s of **travel** to the next tour's system (4.9).
- About 4 to 6 tours per run, so 3 to 5 minutes.
- The card and the choice are part of the core loop, not levels or menus (section 9.3 of the main spec).

### 4.4 Tech gap
- **Enemy tier** depends on the total years passed. Traits unlock as the years add up, in this order: **more** enemies, **faster**, **shielded** (two hits), **ranged** fire, **splitting** into two when killed.
- **Your tier** depends only on the upgrades you picked, one per tour. A run of long jumps raises the score fast and leaves you outgunned.
- **Upgrades** (two offered at random, pick one): fire rate, damage, move speed, +1 armour, piercing shots, wider spread.

### 4.5 Stasis tour
- From tour 3 on, a tour has a 1 in 4 chance of being a **stasis field**: guns do not work. You swing a blade automatically at short range; enemies come at you hand to hand. Half as many enemies come as in a rifle tour at the same years (`stasisSpawn`; author's playtest, 2026-12-21: too hard from about tour 4).
- Shown clearly at the start of the tour (a field tint and a label), so the rule is understandable without explanation.
- Easy to cut if it does not play well.

### 4.6 Health and losing
- **3 armour points.** Each hit takes one. No healing; only the +1 armour upgrade restores any.
- Touching an enemy costs one armour and knocks it back; a red enemy shot costs one too. After a hit you blink and cannot be hit again for 1 s.
- Losing all armour ends the run: "Killed in action: …" (section 3).

### 4.7 World and art
- Same world rule as Spice Run: the shorter side of the play area is always 360 units, and positions scale with the screen when the phone turns.
- Shapes drawn in code on a cold palette; enemy traits shown by shape and motion as well as colour (for example a ring for shields, a pulsing core before a ranged shot). Decided and built 2026-12-20: four enemy families, one per run, with stages and a colour drift by the years (4.11).
- No screen shake with reduced motion.

### 4.8 Strikes (decided and built 2026-12-19)
Decided in a Q&A with the author on 2026-12-19, after the playtest note that standing still in the centre gets through most tours (there before the Phaser port too). The aim: standing still scores clearly worse. Nothing kills the player by rule; only hits end a run. Of the ways to make the player move (enemy pressure, pickups, hazards, a movement-tied weapon) the author chose hazards first; the others wait in `POSTPONED.md`.

- **Strike:** an enemy bombardment of a circle on the field. It first shows as a harmless **warning** (a soft glow that pulses, with four short arcs at its edge), then goes **live** for a moment (fire, see "Look as soft billows"; 1 s, see the numbers below). The warm colours stand out against the cold palette. With reduced motion the warning shows still, at full strength.
- **Look as blasts** (author, 2026-12-20: "I want them to appear like circular blast, like something that explodes, with different colors, but not too colorfull"): a live strike is drawn as an explosion that fills its circle: a white flash, a ragged flickering fireball with a white-hot heart that cools, and sparks thrown out; it starts small and expands to the strike's full circle in about a third of a second (the author, same day: "also maybe make them aopear smaller and expand"; it hurts in the full circle from the start). No round outline, glow or shock ring around it (author, same day, on the first screenshots: "these on the screenshots doesn't look right. Remove the circles around"). Each strike has one of five muted colours (amber, burnt orange, pale gold, dusty rose, pale lilac), picked from its place by the looks (never the rules' streams), and its warning ring is in the same colour. Never the enemy teal or the enemy shots' bright red. With reduced motion, a still fireball. Numbers in `C.blast` in `tuning.js`. (Replaced 2026-12-21 in how a strike is drawn by "Look as soft billows" below; its colours stay.)
- **Hit:** being inside a live strike costs one armour point, with the same 1 s grace as any other hit (4.6).
- **Volleys:** strikes come in volleys. Each volley has one **aimed** strike, centred at a random point near where the player stands when it shows (so it covers a player who stands still only part of the time), plus **random** strikes anywhere on the field, including on the player. A volley has no random strikes at first; they are added as the years add up.
- **When:** from tour 1, the first volley a few seconds into a tour (after the enemies start), then volleys more often as the years add up.
- **Not in stasis tours:** a stasis field stops energy weapons, so no strikes there.
- **Enemies** are not harmed by strikes.
- **Unchanged:** the weapon still aims and fires by itself; the score is still the years.
- **Words:** help line and the game-over heading and tip in section 3; "strike" and "volley" in `GLOSSARY.md`.
- **Sound:** section 9.
- **Tests:** Node simulation tests for the rules: a strike warns, then goes live; it hurts only while live and only inside it; the hurt grace applies; no strikes in stasis tours; enemies unharmed; one aimed strike per volley and random strikes as the years add up; the strike death has its heading and tip (`text.test.js`). GM-31 also checks the strike sounds. No tests on strike numbers (sizes, times, counts).
- **Check before the playtest:** a one-off run of a bot that never moves, over 20 seeds, reporting how many tours it survives. Not an automated test; the author's playtest decides.
- **First-guess numbers** (in `sim/tuning.js`): radius 34; warning 1.2 s, live 1 s; first volley 4 s into a tour; a volley every 8 s at 0 years, more often as the years add up, never more often than every 2.5 s (about 6 in tour 1); one random strike per 250 years, at most 4; the aimed strike's centre up to 90 from the player.
- **Changed with the build** (author, 2026-12-19): the numbers first agreed (live 2 s, a volley every 6 s, scatter 50) killed a player who never moves in tour 1 on all 20 seeds of the bot check, against the aim that standing still should score worse, not die on a clock. With live 1 s (no more than one hit a strike, as the hurt grace is 1 s), scatter 90 and a volley every 8 s, that bot dies in tour 3 on the median (1 to 8); a bot that only steps out of strikes dies in tour 4 on the median, as a bot that never moved did before strikes.
- **Built** in its own pull request, with the author's note as a playtest log row. In the simulation: `strikes` (`{x, y, age}`) and `strikeT` in the state, the events `volleyShown` and `volleyLanded`, `hurt` and `died` with `by: 'strike'`, and `OTHER_KILLERS` for the words; a strike's age counts whole ticks (`isLive`), so its end never drifts against the hurt grace; a strike hits when the player's centre is inside its circle.
- **Look as soft billows (decided 2026-12-21, style C picked from the prototype, built 2026-12-21):** the author's playtest note (2026-12-21): "They look pretty unnatural, starting with circle, then changing background, then the flame like shape starts to grow to the same size, with clean stroke lines between layers instead of some smoot gradient." A throwaway prototype on the branch `prototype/long-tour-strikes` (`games/forever-war/prototype-strikes.html`, never merged) showed today's look and three soft styles: **A** soft fireball, **B** shock ring, **C** billow. **The author picked C** (2026-12-21): "i chose C". It replaces "Look as blasts" above in how a strike is drawn; its colours stay (five muted colours, one per strike from its place, never the enemy teal or red), and no rule changes: the warning's and the live time, the radius and the hit stay as they are (`sim/tuning.js`).
  - **Everything soft:** every part is a soft round glow (one radial gradient texture, white at the middle to clear at the edge, drawn tinted), never a flat shape with a hard edge or a stroked ring. The ground under a strike is never darkened as a whole.
  - **Warning:** a soft glow over the strike's circle (radius 1.1 × its radius) in its colour that pulses, faster and brighter as it nears going live (alpha about 0.1 rising to 0.3), and four short arcs on the circle's edge at the diagonals (each about 0.44 rad long, 2 wide, alpha 0.3 rising to 0.8), so the edge of the danger still reads. No full ring and no band filling inwards.
  - **Live:** a white flash over the circle (radius 1.2 ×) fading in 0.1 s; a faint heat glow over the circle (1.15 ×, alpha 0.25) fading over the live second; and 9 fire puffs going off one after another, 0.035 s apart: the first at the centre, the others 0.3 to 0.7 of the radius out, each lasting 0.7 to 1.2 s, growing to 0.55 to 0.75 of the radius over the first 30 % of its life and a further 30 % by its end. Each puff cools from white-hot to the strike's colour and on to dark smoke, and fades out; the fire is drawn additive (it brightens what is under it), and under each puff a dark smoke glow 1.25 × its size, in the strike's colour darkened towards space, swells and fades while rising 14 units by the puff's end.
  - **The smoke outlasts the hit:** the last puffs fade up to about 0.3 s after the strike stops being live. Looks only: the strike hurts for its live second, as today.
  - **Reduced motion:** a still billow while the strike is live (six puffs round the middle and a white-hot heart), no pulse, no flash, no rising smoke; the warning's glow and arcs show still, at full strength.
  - **Gone:** the outline ring and the band filling in, the darkened disc, the three flat ragged layers and the sparks.
  - **First guesses** (in the prototype's numbers above, world units and seconds; checked by the author's playtests, not by tests); the build puts them in `tuning.js` (`blast`, replacing today's) and keeps the colours in `scenes/look.js`.
  - **Tests:** none new: looks only, and no tests on looks or sizes (`../README.md` 9.1); GM-31 still checks the strike sounds.
  - **Build:** one pull request. The prototype draws with canvas gradients; the build draws each glow as a tinted image of one shared soft texture (the field's `lt-glow` or its own), the fire with additive blending, from a pool kept for the strikes, as the field's pool of 24 serves the sky. A volley can show several strikes at once, each with up to 9 puffs and their smoke, so the build checks that the frame cost stays near today's (the skies' round 2 once halved the frame rate and timed out GM-29 and GM-31 in CI). The author's note goes in the playtest log with the build.
  - **Built** (2026-12-21): `strikes()` in `scenes/field.js` draws every part as a tinted image of the field's `lt-glow`, from a pool of 160 of its own between the sky and the field's Graphics (so enemies and shots show over the strikes), in two passes (the smoke and the warning's glow, then the additive fire, heat and flash), so the blending changes twice a frame however many strikes there are; the fire fills the pool from the top and the smoke from the bottom, so a full pool drops smoke before fire. The four arcs are a few straight steps each, cheaper to stroke than a path, with round dots for ends. One difference from the prototype: every strike's smoke is drawn before any strike's fire, so where strikes overlap, one's smoke no longer dims another's fire. The rules clone their state every tick, so the field knows a strike by the tick it showed on and its place in its volley, and keeps its colour, place and age while its last puffs fade after it has left the rules' state; a tour's end clears them. Frame cost, checked with a one-off probe in headless Chromium with the CPU slowed 6 and 12 times: a volley of five every 2.5 s (the rules' fastest) took 25.5 to 29.4 ms a frame at 6 times (43.0 at 12), against 24.5 to 27.3 (42.2) with the old drawing, about 5 to 10 % more; ten strikes at once, half of them live, 36 to 40 and 55 to 59 ms against 30 and 51.

### 4.9 Skies and travel (decided 2026-12-19, builds 1 and 2 built 2026-12-19, round 2 decided and built 2026-12-19)
Decided in a Q&A with the author on 2026-12-19, from the visual ideas list (group L, ideas 71 to 78, "I like all of them") and the author's own addition: in the book the jump through the collapsar is instant, but the ship then travels through normal space to the destination system, and the author wants that leg shown for 2 or 3 seconds after the jump. Two builds, each in its own PR, with a playtest between them. Every number below is a first guess in a tuning file, checked by the author's playtests, not by tests.

**Rules for the whole background:**
- It stays quiet: dim and low contrast, nothing brighter than today's stars, and it never uses amber or red (strikes and enemy shots) or the enemy teal. Gameplay reads first.
- Each **tour** has its own **system**, from the run's seed and the tour number through the looks generator (`scenes/look.js`), never the rules' streams: the same seed always shows the same skies.
- Looks only: nothing in the background changes a rule.

**Build 1: a system per tour, and travel**
- **System (71):** one star, a red dwarf, orange, yellow, white or blue giant, near an edge or a corner and partly off-screen, never behind the centre; 0 to 3 planets, some with a ring or a moon.
- **Nebulae (73):** none in some tours; in others one or two large, soft, very faint clouds in cold colours (blue, violet, grey-green).
- **Parallax (74):** three depths: far stars (barely move), nebulae and planets, near stars (move most). They shift a few world units at most against the player's movement, never enough to look like the field scrolls. None with reduced motion. The stars keep twinkling.
- **Stasis sky (78):** the tour's system, drained to violet and frozen (no twinkling, no parallax); the drifting stasis lines stay as the clear signal.
- **Travel (the author's addition):** a new step in the rules, after the upgrade choice and before the tour starts, so the order is jump card, upgrade choice, travel, tour. The tour clock, spawns and strikes do not run during it. It lasts 2.5 s, cannot be skipped, and the soldier cannot move: the ship stays where it was, drawn with its thruster facing the way of travel; the HUD stays.
- **What travel shows:** the next system's star starts as a dot and grows into its place, the stars stream outwards slowly and come to a stop, and the light's blue shift fades back to normal as the ship slows (idea 80). Travel is how the new sky arrives. With reduced motion there is no streaming: the new sky fades in over the same time.
- **Travel line:** one line at random during travel, in `scenes/text.js` (approved by the author): "Decelerating from the collapsar.", "Months of ship's time to the system.", "Braking at nine-tenths of light.", "Home grows older while we brake.", "A dot ahead becomes a sun.", "Ship's clock: weeks. Home's clock: years.", "Coasting in on the last of the burn.", "Every metre of braking costs them a season."
- **Sound:** none changed. Sound for skies and travel is its own story later (author).

**Build 1 as built** (its own pull request; numbers in `sim/tuning.js` and `tuning.js`, section 6):
- **Simulation:** a new mode `travel` (`travelTick`, `travelT`). The pick raises the tour number and rolls stasis at once, so travel already belongs to the next tour; `tourStarted` comes when travel ends, after `travelSeconds`. No new event; travel plays no sound.
- **Systems:** `system(seed, tour)` in `scenes/look.js` gives the star (one of five kinds), the planets, the nebulae and the travel line's index; the colours are in `SKY` there. Positions are fractions of the play area, so a system keeps its place when the phone turns.
- **Field** (`scenes/field.js`): the sky under everything else, in three depths (far stars, then nebulae, the star and planets, then near stars by size). While the card and the choice show, the last tour's system stays; in travel it fades out over the first part (`travelFadeOut`), the new star grows from a dot, and the stars start part of the way towards it (`travelStream`) with a streak and slow into place. The ship's thruster points at the new star, so it brakes, and dies down as it slows.
- **Stasis sky:** drained and frozen only while the stasis tour is fought, with the stasis tint.
- **HUD:** the travel line in the middle, where the tour banner shows.
- **Choices the spec left open, made by the agent for the author's playtest to confirm or change:** (1) during travel to a stasis tour the sky keeps its normal colours, and on the card and the choice after a stasis tour that tour's system shows undrained, twinkling and shifting again; (2) the last tour's system fades out over the first part of travel (`travelFadeOut`), or over all of it with reduced motion; (3) the thruster points at the new star (braking) and dies down as the ship slows; (4) the jump card hides during travel; (5) parallax follows the player's place on the field (its offset from the centre), not its speed.
- **Numbers:** the sky's sizes, counts and chances are in `tuning.js` (`C.sky`, `nearStar`; the ship's flame is in `ship`, 4.10); its colours in `scenes/look.js` (`SKY`) and its alphas in `scenes/field.js`.

**Build 2: the story layer** (after the author has played build 1)
- **Collapsar (72):** during a tour the ship is heading for the next collapsar: a dark disc with a pale blue-white ring of glowing matter (not orange) in a corner, growing slowly over the tour. Frozen in a stasis tour.
- **The sky ages (75):** three stages at the enemy traits' years: calm below 250 years, drifting wreckage from 250, scorched dark planets and debris rings from 700. No fire.
- **The distant war (76):** tiny pale flashes and thin tracer lines far off, white and pale blue only; rare in tour 1, more often as the years add up; none in a stasis tour.
- **Planet edge (77):** the curved edge of a dark planet along one side of the field in about 1 tour in 4, at most an eighth of the short side. A base's edge waits in `POSTPONED.md`.

**Build 2 as built** (its own pull request, after the author played build 1 with no changes; numbers in `tuning.js` `C.sky`, section 6):
- **Systems:** `system(seed, tour)` also gives the collapsar's corner, the wreckage and the planet edge, drawn after build 1's parts so a seed keeps its build 1 skies. `stage(years)` in `scenes/look.js` gives the sky's age from the traits' years in `sim/tuning.js` (`unlock.shielded`, `unlock.splitter`), so the stages move if those do. `war(seed, tour, slot)` gives the distant war: the tour's time is cut into slots, each with at most one far-off flash or tracer, so the same seed shows the same war.
- **Field** (`scenes/field.js`): the collapsar sits with the star and planets; the wreckage drifts on its own clock (stopped in a stasis tour and with reduced motion); the distant war draws on the far depth; the planet edge is the nearest part of the sky, over the stars and under the field. Colours in `SKY`.
- **Choices the spec left open, made by the agent for the author's playtest to confirm or change:** (1) the collapsar sits in the corner farthest from the star, but never the top left, behind the HUD; it is shown at full size on the card and the choice (the ship is there), and the next one starts small when travel ends; (2) in a stasis tour it stays at its start size; (3) the stages add up: from 700 years the wreckage still drifts as the planets scorch; scorched planets get a broken ring of debris specks; (4) the distant war is about 1 in 12 half-seconds in tour 1, more often by `1 + years/300`, at most 6 in 10; none with reduced motion, and none on the jump card, the choice or travel; (5) the planet edge is never on the star's side nor a side the collapsar's corner touches, and shifts with the near depth; (6) a tour's sky keeps the age of the years it was fought at, so on the card and the choice it does not age with the jump's years, and the next system shows its own age from travel on.

**Tests** (section 8, with each build): Node tests that the order is card, pick, travel, fight; that the tour clock, spawns and strikes do not run during travel; and that the same seed and tour give the same system. Browser steps that go through tours wait for the fight to start, never a fixed time. No tests on sizes, counts or durations, and none on how things look.

**Round 2: a colourful sky** (decided 2026-12-19 in a Q&A after the author played builds 1 and 2, section 7; built in one pull request). The author chose prototype variant A from three sky versions on the throwaway branch `prototype/long-tour-skies` (`games/forever-war/prototype-skies.html`, never merged), which stays as the record of this round. It replaces the rules above where they differ:
- **New background rule (replaces "It stays quiet"):** colourful but behind. The sky uses rich colours under a dark veil, so it always stays darker than gameplay; gameplay is drawn as before.
- **Colours kept for gameplay:** the teal-green hue is never in the sky. Amber, orange and red appear only muted and darker (stars, fire), never at the strikes' full amber or the enemy shots' bright red.
- **Systems (71):** vivid star and planet colours, planets lit from the star's side, planets of radius 5 to 13. One big planet (radius 38 to 62) in about 1 system in 3, partly off-screen on the side away from the star, on the near depth.
- **Nebulae (73):** about 4 times stronger soft clouds, in blue, violet, magenta and deep blue.
- **Parallax (74):** about 3 times, at most 3, 10 and 20 world units; still never enough to look like the field scrolls.
- **Collapsar (72):** radius 10 growing to 30 over the tour, with a brighter ring and a glow.
- **The sky ages (75), replaces "No fire":** from 250 years bigger wreckage with a lit edge; from 700 years about 6 planets in 10 burn (muted orange cracks on the night side and a faint glow), the rest are scorched, and all get debris rings.
- **Distant war (76):** about twice as often and bigger flashes and tracers.
- **Edges (77):** a planet edge (a lit, banded surface with a pale line of air) in about 1 tour in 5, and a base's edge (a steel band with masts and slow pale blue and white lights, never amber) in about 1 in 7; never both. The base's edge leaves `POSTPONED.md`.
- **Stasis sky (78):** as before, drained to violet and frozen, now over the stronger sky.
- **Red shift (80):** a red tint over the field that fades over the jump card's first 1.2 s; travel's blue stays as it is.
- **Unchanged:** with reduced motion no parallax, no drift, no distant war, and the base's lights do not blink; the same seed gives the same skies; looks only, never a rule; no tests on looks or numbers; every number in tuning, checked by the author's playtests.

**Round 2 as built** (its own pull request; numbers in `tuning.js` `C.sky` and `parallax`, section 6; colours in `scenes/look.js` `SKY`):
- **Colours and sizes from the prototype:** variant A's palette, star sizes (radius 16 to 56), the stars' brighter twinkle, planet, moon, wreckage, collapsar, distant war and edge numbers carried over as the first guesses; the veil is variant A's 0.32 of the space colour.
- **Systems:** `system(seed, tour)` also gives each planet a `burn` roll, the edge a `kind` (`planet` or `base`), a colour and a base's lights, and a `big` planet; the sky changes for every seed, as the edge chances and sizes changed.
- **Field** (`scenes/field.js`), drawn to cost about what build 2 did, as the first round 2 build halved the frame rate and timed out GM-29 and GM-31 in CI: the nebulae are drawn once per system with real radial gradients into a canvas texture shown as an image (`nebulae()`); every other glow (stars, the collapsar, fire, flashes) is one shared gradient texture, tinted (`glow()`); the veil is not a layer but each sky colour darkened towards space as it is drawn (`veiled`, the same pixels); a planet's edge draws only the arc on the field. Planets are a dark disc with a lit half towards the star and a highlight. The sky is on its own Graphics, under the field's; glows sit under it, so a body covers its glow's middle. The stasis tint, travel's blue and the red shift go over the veiled sky, so they show as strongly as before. The red shift is drawn by the field, under the HTML jump card.
- **Choices the spec left open, made by the agent for the author's playtest to confirm or change:** (1) the red shift also shows with reduced motion, as travel's blue does (a fade, not motion); (2) the big planet is drawn after the small ones, with a pale rim on its lit side; (3) a planet or a base's edge may sit along the top, behind the HUD, as build 2's planet edge could; (4) the base's lights hold still in a stasis tour too.

### 4.10 The player's ship (decided 2026-12-19 to 2026-12-20, builds 1 and 2 built 2026-12-20)
Decided in a Q&A with the author on 2026-12-19 and 2026-12-20, from the visual ideas list (group D, ideas 24 to 29, "all six") and a throwaway prototype of ten ship designs on the branch `prototype/long-tour-ship` (`games/forever-war/prototype-ship.html`, never merged), which stays as the record of this round. The author: "i like all of them. Make all of them present in the game". Looks only: nothing here changes a rule. Every size is a first guess in a tuning file, checked by the author's playtests, not by tests.

- **A ship, never a suit:** the disc becomes a small ship, in fights and in travel. The author: "the suit is for ground battles in the book, the game is not about that".
- **Ten ships:** the prototype's ten designs, with their shapes and colours: Dart, Delta, Wedge (the stealth wedge), Twin (twin hull), Needle (needle and ring), Gunship (heavy gunship), Swept (forward-swept), Crescent, Pod (pod and prow), Vector (vector lines). A run flies one ship for the whole run.
- **Hit circle unchanged:** radius 9, as today; the drawing may reach a little past it (to about 12).
- **Facing (25):** the nose turns the way the ship moves and keeps its last heading when it stops; a small turret aims at the weapon's target. The heading and the turret's angle are worked out in the drawing, not in the simulation.
- **Thruster (26):** a flame that grows with the move amount (the joystick's drag), none when standing still, and a little longer with speed upgrades. In travel the ship turns tail to the new star, braking, and its flame dies down as it slows (this replaces build 1's thruster drawn from the disc). With reduced motion the flame does not flicker; only its length changes.
- **Upgrades on the ship (27):** spread adds barrels, damage thickens the barrel and the turret, pierce lengthens the barrel with a point, fire rate adds small amber lights on the turret, speed adds fins at the rear, armour adds plates on the flanks. Each shows up to 3 steps, then stops growing. The prototype's sizes are the first guesses.
- **Glow (28):** a soft glow in each ship's colour (amber or pale blue), so the ship is always easy to find.
- **Nav lights (29):** small lights at the tips, blinking in turn; with reduced motion they hold still (the agent's choice, confirmed by the author).
- **Colours:** each ship's own, from the prototype; never the enemy teal, and the strikes' amber and the enemy shots' red only as small details.
- **Stasis tour, the dead gun (45):** the turret and its barrels point forward along the nose, stop aiming and turn grey; no cross (author, 2026-12-20, moved from `POSTPONED.md` into the first build). Otherwise the ship looks as anywhere else, and the swing ring stays as today.
- **Hurt:** the ship blinks during the hurt grace, as the disc does.
- **Which ship (Settings):** a "Ship" row in Settings: **Random** (the default) and the ten ships by name, text only. Random picks a new ship for each run from the run's seed, through the looks generator, so the same seed always flies the same ship. A ship the player picks stays until they change it. Like every game option, it applies from the next run (`../README.md` 4.8). Pictures of the ships on the settings buttons wait in `POSTPONED.md`. (Replaced 2026-12-20 by the Ship stepper below: the row shows a picture of each ship.)
- **Ship stepper** (decided 2026-12-20 on the map [Game settings panel](https://github.com/factor5/nova-archive/issues/162), the last of its four build PRs, `../README.md` 4.8): the Ship row becomes a custom row the game draws and controls: one big picture of the chosen ship with its name, an arrow on each side, a dot per choice below (Random shown as a "?" plate). Each ship is drawn into a small canvas from the same designs in `scenes/ships.js`, through a canvas version of their pen, so the ships stay designed in one place. The choices' text labels stay as the controls' accessible names. GM-114 stays the main Ship scenario; GM-119 checks that every choice draws a picture. That PR removes the ship-pictures row from `POSTPONED.md`.
- **Ship stepper built** (2026-12-20): `game.json` marks the Ship setting `"row": "custom"`; `game.js` exports `rows = {ship}` from `shiprow.js`, which draws the stepper; `scenes/ships.js` adds a canvas version of the pen's Graphics calls and `drawShipPicture()`, which draws a ship nose up, still and with no upgrades (and Random's "?" plate, the prototype's), from the same designs as the field. The stepper's look is in `frame.css` (`.lts-*`), the picture 76 px across, upright and on its side alike (on its side it was 54 px, as in the prototype, until panels became the same as upright on 2026-12-20). GM-119 steps through every choice with Next ship and checks each picture is not blank.
- **Choices the stepper's spec left open, made by the agent for the author's playtest to confirm or change:** (1) the arrows wrap round (Next on Vector goes to Random); (2) the dots are buttons too, each named by its choice's label, so a tap on a dot picks that ship (GM-114's "I set Ship to Needle" taps one); a dot's tap area is 16 by 18 px, under the 44 px of a text row's choice, as eleven of those do not fit the row upright; they are left out of the Tab order (the arrows and the left and right arrow keys step), so the row has two Tab stops; (3) the left and right arrow keys step while focus is in the row; (4) the picture has no glow and shows the ship with both nav lights lit; (5) the arrows are named "Previous ship" and "Next ship", and the name under the picture is read out when it changes; (6) the picture is drawn again when its size changes (turning the phone).
- **Its name:** the tour 1 banner names the ship ("TOUR 1 · DART"), so a player on Random can find it in Settings later.
- **Best score:** one for all ships; a ship changes only the look.
- **Tests:** a Node test that Random gives the same ship for the same seed and only ever one of the ten; a browser scenario that a ship picked in Settings is the ship of the next run, and one that Random is the default. No tests on how the ships look or on their sizes.
- **Build:** two pull requests. First the ten ships with Random per run, the facing, flame, upgrade parts, glow, nav lights, the travel turn and the dead gun in stasis; the author plays it. Then the Settings row and the banner name. The settings panel itself may change first (`../README.md` 4.8, "Planned: the settings panel"); the second pull request uses whichever panel is there then.
- **Build 1** (built 2026-12-20): `scenes/ships.js` holds the ten designs (shapes and colours from the prototype), Random (`shipFor(seed)`, through the looks generator with its own salt) and the drawing; the field draws the run's ship where the disc was, and works out the heading, the turret's angle and the flame from frame to frame (`steer()`). The turret aims at `target(s)`, a read-only query on the simulation for what the rifle aims at now. The ship's glow is the field's shared glow texture, tinted, over the field and under the ship. Sizes are in `tuning.js` (`ship`), the grey of the dead gun in `scenes/look.js` (`deadGun`). Build 1's thruster drawn from the disc in travel is gone.
- **Build 2** (built 2026-12-20): `game.json` lists the Ship setting (`ship`: `random`, the default, then the ten ships' keys with their names); `game.js` flies the chosen ship, or Random's when it is `random`; the tour 1 banner adds the ship's name in capitals (`scenes/text.js`, `HUD.banner`). The settings panel is the shared one of `../README.md` 4.8: eleven names did not fit one line of buttons, so the engine now wraps a row whose labels are long (`.gset.gwrap`, `../engine/README.md`): three to a line on an upright phone, six in landscape with the label beside them. This engine change is the agent's, made before the planned settings-panel Q&A (`../README.md` 4.8), for the author to confirm, change or move to its own pull request. (Replaced 2026-12-20 by the panel layout of `../README.md` 4.8: the Ship row's names wrap onto more lines in the game pane, until the Ship stepper.)
- **Choices build 2 left open, made by the agent for the author's playtest to confirm or change:** (1) the Ship choices in the order of the prototype after Random; (2) the banner reads "TOUR 1 · DART" in one line, at the banner's size; (3) replaced by the panel layout (2026-12-20): a row's choices wrap onto more lines only when they do not fit its line.
- **Choices the spec left open, made by the agent for the author's playtest to confirm or change:** (1) in the hurt blink only the ship blinks and its glow stays, as in the prototype, so the ship is always easy to find; (2) with reduced motion both nav lights stay lit; (3) the armour plates count the armour upgrades picked, not the armour points left; (4) with no target in range the turret keeps its last angle; (5) the dead gun's amber fire-rate lights turn grey with it; (6) every run starts nose up; (7) the ship is not drawn on the jump card and the choice, as the disc was not; (8) the gunship's hazard stripes are kept inside its hull by hand, as Phaser's Graphics cannot clip, and the vector ship's bloom is a wide faint line under its outline.

### 4.11 The enemies' looks (decided and built 2026-12-20)
Decided by the author on 2026-12-20 from the visual ideas list (group H, ideas 46 to 53: the tech gap shown in how they look) and a throwaway prototype of four design families on the branch `prototype/long-tour-enemies` (`games/forever-war/prototype-enemies.html`, never merged), which stays as the record of this round. The author: "i like all the families. Can you put them all in the game. Chose random family for each new game. The rest look good." Looks only: nothing here changes a rule, a hit circle or a number in `sim/tuning.js`. Every size is a first guess, checked by the author's playtests, not by tests.

- **Four families, one per run:** the prototype's four, with their shapes: **Hard geometry** (basic a triangle, fast a thin dart, shielded a hexagon, ranged an octagon turret with a barrel, splitter two halves at a seam), **Carapace** (living shells with mandibles and glowing eyes; the splitter a dividing cell), **Drones** (rotors, a turning ring with shield nodes, a three-legged turret, two capsules clamped together) and **Crystal** (see-through faceted shards lit from inside; today's diamond becomes the basic shard; the splitter cracked along a zigzag). Each draws all five types and the splitter's piece. A new run picks one at random from the run's seed through the looks generator (its own salt), so the same seed always meets the same family; the whole run keeps it.
- **Hit circles unchanged:** basic 9, fast 7, shielded 10, ranged 9, splitter 11, piece 6 (`sim/tuning.js`); the drawings stay close to them, as in the prototype.
- **Stages (46):** every type has three stages, Mk I, Mk II and Mk III, by the run's total years: Mk I below 300, Mk II from 300, Mk III from 700. Each stage adds parts, inner lines, lights and a brighter core, as in the prototype.
- **Colour drift (53):** the enemies' colours drift with the total years: today's teal at 0, cyan at 500, white-violet from 1,000, blended in between. Never the ship's or the strikes' amber; red only for the ranged warning and the enemy shots, which stay as today.
- **Shield (48):** a hex bubble with a faint honeycomb around the shielded enemy while it has both hit points; after the first hit it cracks: two broken edges, cracks from the hit, a flash for a moment and a flicker.
- **Ranged (49):** its hull keeps the heading it came in on, and its barrel turns towards the player; during the warning a red dashed sight line runs to the player and the core and the barrel's tip glow red.
- **Splitter's seam (50):** the seam glows and pulses, brighter at later stages. It has one hit point, so it does not widen with damage.
- **Warp-in (51):** a new enemy appears through a small ripple of two rings in its colour and grows to full size in about half a second.
- **Alive (52):** a slight wobble and drift, blinking lights, turning rotors and rings, beating wings and mandibles, a pulsing core.
- **Reduced motion:** no wobble, ripple, spin, beat or blink: the lights stay lit and new enemies show at full size.

Choices the author's words left open, made by the agent for the author's playtest to confirm or change:
1. The stage follows the run's total years, as in the prototype, so a splitter (from 700 years) is always Mk III and a ranged enemy (from 450) never Mk I.
2. The warp-in is looks only: the enemy is there, moving and can be shot from its first frame, as today; only its drawing grows in.
3. The family is not named anywhere (not in the banner, not in Settings) and is not a Settings choice: "random family for each new game".
4. In a stasis tour the enemies look as anywhere else; the ranged enemy does not fire there today, so it shows no warning.
5. Today's death look stays (group I is not picked); the prototype's kill ring is not part of this.
6. The ranged barrel turns at 3 rad/s, the drift and stage numbers above are in `tuning.js` (`enemy`), the families' colours in `scenes/look.js`.

- **Tests:** a Node test that a seed always gives the same family and only ever one of the four; a browser scenario that a run reports its family in `__gameState()` (like `ship`) and that it is one of the four. No tests on how the enemies look or on their sizes.
- **Build:** one pull request: the four families with their stages, the colour drift and ideas 48 to 52, the family per run from the seed; the author plays it.
- **Built** (2026-12-20): `scenes/enemies.js` holds the four families' drawings (shapes from the prototype), the shared parts (the shield's bubble, the ranged barrel, the seam, the blinking lights and the pulsing core), the mark (`markOf`, Mk I to III; the 4.11 decisions call it the stage), the colour drift (`palette`) and the run's family (`familyFor(seed)`, through the looks generator with its own salt). The field draws each enemy with it and keeps each one's looks by its id from frame to frame (`marks`): when and where it came in (the warp-in), a ranged one's hull heading and barrel angle, and when its shield cracked; the ranged warning's red sight line is dashed by the field. The ship's pen moved to `scenes/pen.js`, shared by the ship and the enemies, with a scale and an alpha for the warp-in. Numbers in `tuning.js` (`enemy`), the drift's colours in `scenes/look.js` (`ENEMY`). `__gameState()` reports the run's `family`.
- **Choices this build left open, made by the agent for the author's playtest to confirm or change:** (1) a splitter's pieces come from a kill, so they show at once, with no warp-in; (2) the ripple stays where the enemy came in while the enemy moves on; (3) a ranged enemy's barrel starts along its hull, towards the player, and turns from there (the prototype started it off to the side to show the turn); (4) the prototype's soft glows (lights, cores, the cracked shield's flash) are three see-through circles each, as Phaser's Graphics has no gradient fill; (5) the shield's honeycomb shows only the cells wholly inside the bubble, as Graphics cannot clip; (6) the enemies keep moving in a stasis tour, like the ship's lights.

### 4.12 Shot looks (decided 2026-12-21, style A picked from the prototype, built 2026-12-21)
Decided in a Q&A with the author on 2026-12-21, from the visual ideas list (group F: 35 glow on shots, which waited in `POSTPONED.md` as "Glow on shots", 36 muzzle flash, 37 shot colour or shape by the damage level) and the author's own idea, which widens 37: "shot color changes progressively with all shot related upgrades". Looks only: nothing here changes a rule, a hit circle or a number in `sim/tuning.js`. Today a shot is a plain amber line, 2.5 wide and 8 long, with no glow (`scenes/field.js`), the same amber as the strikes.

- **Colour by the shot upgrades (37 and the author's idea):** one colour ramp by the count of shot upgrades taken, whichever they are: **fire rate, damage, pierce and spread** (the author's "shot speed" read as fire rate, confirmed). Move speed and armour do not change the shots. Amber at 0, as today, then gold, pale gold and white-hot; it stops changing after about 6 upgrades. Never the enemy teal (nor its cyan and white-violet drift), the enemy shots' bright red or the stasis violet. One ramp, not a tint per upgrade, so mixed upgrades cannot drift towards red or violet.
- **Shape (37):** damage thickens the shot, and at 3 steps it is a rounded plasma bolt with a bright core; pierce lengthens it with a bright tip (as the ship's barrel lengthens, 4.10). Spread and fire rate change only the colour, as they already show as more shots. The shape stops growing after 3 steps, like the ship's parts.
- **Glow (35):** every shot has a soft glow in its own colour, the same size at every level; only its colour follows the ramp. The field's glow images are a shared pool of 24, so the build may draw shot glows another way (for example a wide faint line under the shot).
- **Muzzle flash (36):** a small flash in the shot's colour at the barrel's tip, at each barrel with spread, for about a twentieth of a second on each shot. None in a stasis tour (the gun is dead).
- **Reduced motion:** no muzzle flash, as at a high fire rate it is a fast blink. The colours, shapes and glow stay, as they do not move.
- **Unchanged:** the enemy shots (idea 41 is not picked), the blade's swing ring, and the ship's own upgrade parts (4.10).
- **Prototype first:** a throwaway page on the branch `prototype/long-tour-shots` (`games/forever-war/prototype-shots.html`, never merged), like the ship and enemy prototypes, which stays as the record of this round: three styles side by side, each at every upgrade level, and a field at game size with upgrade steppers, the four enemy families, a strike and enemy shots. **A** amber → gold → white-hot; **B** a pale yellow-white body with an amber edge; **C** amber → orange plasma. **The author picked A** (2026-12-21): "i pick A".
- **Style A, the first guesses from the prototype** (in world units; checked by the author's playtests, not by tests):
  - **Colour ramp**, by the count of shot upgrades 0 to 6: `#ffb02e` (today's amber), `#ffbc38`, `#ffc846`, `#ffd45e`, `#ffdf80`, `#ffe9a8`, `#fff3d0`. From 1 upgrade on, a thinner core line (0.4 of the width) runs inside the shot, the shot's colour mixed towards white by 0.25 + 0.6 × count / 6.
  - **Width** 2.5, plus 0.7 per damage step (4.6 at 3). At 3 damage steps the shot is a plasma bolt: an oval as long as the shot and 0.8 of the width high each side of its middle, with a core oval in the core colour.
  - **Length** 8, plus 3 per pierce step (17 at 3). With pierce, a white tip dot of radius 0.8 + 0.35 per step at the front, with a small glow in the core colour.
  - **Glow** radius 9, alpha 0.35, at the shot's middle, in the shot's colour.
  - **Muzzle flash** 0.05 s at each barrel tip, fading out: a glow of radius 7 in the shot's colour, three short spikes in the core colour (5 forward, 2.6 to each side) and a core dot of radius 1.8.
- **Tests:** none new: looks only, and no tests on looks or sizes (`../README.md` 9.1); the smoke scenarios already catch console errors in play. (The build added one Node test on wiring, not looks: that the upgrades that colour the shots are the simulation's keys.)
- **Build:** one pull request, style A; sizes in `tuning.js`, colours in `scenes/look.js`. The author plays it.
- **Built** (2026-12-21): `scenes/shots.js` draws the shots with the shared pen: `shotLook` works out the frame's colour, core, width, length, bolt and tip from the upgrade counts, `drawShot` draws one shot and `drawFlash` the muzzle flash. The glows are three see-through circles each, as the enemies' are, so the field's pool of 24 glow images is not used up. The glue keeps the time of the last `fired` event (`view.firedAt`, not counted with reduced motion), and the field draws the flash over the ship at each barrel tip, which `ships.js` works out as it draws the barrels (`barrelTips`). Sizes in `tuning.js` (`shot`), the ramp in `scenes/look.js` (`SHOT`). After the two-axis review: the soft glow is the pen's (`pen.js` `glow`), shared with the enemies; the ship draws its barrels and finds their tips from one list (`barrels` in `ships.js`); the ramp starts at `C.amber`; a Node test checks that the shot upgrades are the simulation's keys.
- **Choices this build left open, made by the agent for the author's playtest to confirm or change:** (1) the flash shows at the barrels drawn on the ship, so at most four with spread (the ship's barrels stop at 3 steps), even when more shots fly; (2) the flash points along the ship's barrels, whose spread angle is the ship's (0.18), not the shots' (0.2); (3) a shot already in flight changes colour and shape at once when an upgrade is picked, as every shot of a frame is drawn alike (there are no shots in flight between tours, so it does not show).

### 4.13 The frame's looks (decided 2026-12-21, layout C picked from the prototype, built 2026-12-21)
Decided in a Q&A with the author on 2026-12-21, from the visual ideas list (group A, ideas 1 to 9, the frame around the play area): "all of them, and yes, prototype first". Looks only: nothing here changes a rule. Before this, the frame (section 5, `frame.css`) was fixed CSS: a top bar with an amber hazard stripe, a riveted steel border 10 px thick, an amber outline on the play area and a collapsar spiral in each corner; nothing in it reacted to play. Every size, speed and duration below is a first guess in `tuning.js` or `frame.css`, checked by the author's playtests, not by tests.

- **All nine ideas:** (1) the hazard stripes scroll slowly, like a moving belt; (2) the corner spirals rotate slowly and spin fast for a moment at each jump; (3) small stencilled serial numbers and markings on the steel (made-up codes, no book names); (4) armour lamps, one per point, a lamp flickering red and going dark on a hit; (5) the play area's amber edge flashes red on a hit; (6) the frame, its stripes, edge and lamps tint violet in a stasis tour; (7) a split-flap "years at home" counter whose digits roll over at each jump; (8) scratches, dents and grime on the steel that grow with each tour; (9) a tech-gap gauge.
- **Layout C** (the author's pick from the prototype): an instrument row under the top bar, with the hazard stripe moving below it: the armour lamps on the left, the counter in the middle, the gauge on the right; the frame's sides stay thin. On a phone on its side the row becomes a column on the right of the play area.
- **The counter never moves** (author: "look for the years not to move right when armor points are more"): the lamps have a fixed slot for 5 lamps, the most armour a player can have; the slots beyond today's armour show as empty sockets, so +1 armour lights a socket.
- **Armour lamps (4) replace the HUD's armour squares**, so armour shows only in the frame.
- **The split-flap counter (7) replaces the years in the top bar** for this game (hidden by `frame.css`); the best score stays in the bar. Five digits.
- **The tech-gap gauge (9): two bars**, YOU (amber) above FOE (the enemy teal), 8 segments each. YOU has a segment per upgrade taken; FOE a segment per **150 years** (`tuning.js`), not per trait, as the traits stop at 4 (700 years) while enemies keep getting faster and more numerous with the years. A jump averages about 160 years, so the bars grow about evenly and a run of long jumps puts FOE ahead. Once either passes 8, both drop by the same amount, so the gap still shows. The prototype's needle was turned down.
- **Motion:** the stripes (1) and spirals (2) move only while playing, stop on pause and the other panels, and stay still with reduced motion, which also skips the spirals' spin, the counter's roll (the digits change at once), the lamp's flicker and the red edge's glow (the edge still turns red). The wear (8) builds up over the tours of one run and is clean again at the start of each run.
- **The engine's hook** (`../README.md` 4.6, built first in its own PR, **built 2026-12-21**; the details in `../engine/README.md`, "The frame's strip and marks"): `start()` gets `frame = {strip, set(name, value)}`. `strip` is an empty row under the top bar that shows only when a game fills it, and moves to a column on the right of the play area on a phone on its side; `set` puts a `data-<name>` attribute on the game screen for `frame.css` to style (removed with `null`). Long Tour fills the strip with the lamps, counter and gauge, and sets `hit`, `stasis`, `jump`, `tour` and `armour`.
- **Prototype:** a throwaway page on the branch `prototype/long-tour-frame` (`games/forever-war/prototype-frame.html`, never merged), which stays as the record of this round: all nine ideas on a fake field, buttons to fake a hit, a jump, a stasis tour, more armour and reduced motion, and three layouts: **A** a bottom strip under the play area, **B** side rails with the counter in the top bar, **C** a row under the top bar. **The author picked C** with bar gauges, the enemy side by the years (2026-12-21).
- **Tests** (wiring only, `../README.md` 9.1): in the shell, a test game fills the strip, the strip shows, and `set` reaches the game screen; in Long Tour, after a hit there is one lit lamp fewer and the hit attribute is set, in a stasis tour the stasis attribute is set, after a jump the counter reads the score, and the gauge's segment counts follow the upgrades and the years.
- **Build:** two pull requests: (1) the engine hook with its shell test (and the engine README), built 2026-12-21 (GM-122 to GM-125); (2) Long Tour's frame, all nine ideas, with the HUD's armour squares and the top bar's years removed. The author plays the second.
- **Choices the hook's build left open, made by the agent for the author to confirm or change:** (1) the engine empties the strip and removes the marks before every run, so Long Tour's wear and lamps start clean without its own reset; (2) `false` removes a mark like `null`, and the engine's own `phase`, `score` and `panel` cannot be set; (3) "a phone on its side" is landscape at most 520 px tall, as in the prototype; (4) the strip shows on every screen (start, pause, game over), not only in play.
- **The column on its side keeps the frame rule** (the author, 2026-12-21: "make the column narrower"): the engine's rule leaves the play area at least the screen width minus 80 px, and the prototype's column was 96 px plus a gap, so Long Tour's column is made narrower than the prototype's to fit inside the rule, with no exception. How the lamps, counter and gauge fit the narrower column is the build's first guess, for the author's playtest to confirm.
- **Built** (2026-12-21, PR 2): `frame.js` fills the strip with the three instruments and sets the marks; the glue hands it each frame's events and draws it with the state. The lamps are five `i.ltf-lamp`, each `data-lamp` `on`, `off` (lost) or `socket`; the counter is five `b.ltf-cell` that roll forward a flap at a time (`flapMs`, each digit `flapStagger` after the one before); the gauge is two `.ltf-bar` rows of 8 segments, worked out by `gaugeCounts()`. The marks: `hit` for `hitSeconds` of play time after an armour hit, `jump` for `jumpSeconds` after a jump, `stasis` while the simulation's stasis flag is on, `tour` and `armour` as numbers. Everything else is `frame.css`: the belt (`ltf-belt`), the spirals (`.gc::before` turns, `.gc` spins on `data-jump`; the turn, the spin and a lamp's flicker all stop outside play), the serials as SVG text in the frame's background, the red edge, the violet tint (a `mix-blend-mode: color` layer over the steel, and the spirals drawn violet), the wear (`.gframe::after`, a layer more per tour), the top bar's years hidden, and the column on its side. The HUD's armour squares are gone and its tour line moved up into their place. Timings in `tuning.js` (`frame`), sizes, colours and speeds in `frame.css`.
- **Choices this build left open, made by the agent for the author's playtest to confirm or change:** (1) a lost lamp goes dark, while a slot beyond the most armour the run has had is an empty dashed socket; (2) on its side the column is 36 px wide with a 4 px gap (the frame's margins and padding take 32, so 72 of the 80): the lamps fill from the bottom, the counter's digits stand one above the other (thousands on top), the gauge's two bars stand side by side growing upwards with their labels written sideways, and the stripes go back under the top bar; (3) the wear adds a layer each tour from tour 2 to tour 6, then stays; (4) the violet stays from a stasis tour's start until the next tour starts, through its jump card, as the simulation's stasis flag does; (5) the counter rolls in page time, not play time, so it rolls while the jump card shows; (6) a gap wider than a bar leaves the bar that is behind empty; (7) the `armour` mark is set but `frame.css` does not use it yet; (8) the serials read "HX-0417 / HULL 3B" (bottom left) and "CL-7 / 22-K" (top right).

### 4.14 Enemy hits and deaths (decided 2026-12-21, style B picked from the prototype)
Decided in a Q&A with the author on 2026-12-21, from the visual ideas list (group I, ideas 54 to 60): "all yes, take your recommendations". Looks only: no rule, hit circle or number in `sim/tuning.js` changes, and hit-stop pauses the game without changing what happens in it. Before this, a kill showed nothing: the enemy vanished, with only the kill sound; a hit that does not kill showed only the shielded enemy's cracking bubble (4.11). Only the shielded enemy has 2 hit points, so it is the only one a hit can leave alive, and with a damage upgrade it too dies in one hit. The simulation already sends `hit` and `killed` with the enemy's kind and position (a splitter's `killed` lists its pieces). Every size, colour and duration below is a first guess in `tuning.js` or `scenes/look.js`, checked by the author's playtests, not by tests.

- **Taken:** 55 a death burst, 56 a shockwave ring that grows and fades, 57 deaths by type, 60 hit-stop. 55 is the postponed "burst when an enemy dies" (P3), taken out of waiting.
- **Not taken:** 54 (a white flash on a hit) folds into the shield's crack flash, which is already the look of the only hit an enemy survives; 59 (a "+1" or kill-counter flash) is dropped, as nothing counts kills and a "+1" would suggest kills score, which is the postponed "score from play"; 58 (wrecks or scorch marks) is postponed, as field clutter beside the strikes' smoke (`POSTPONED.md`).
- **Colour:** the burst and the ring in the enemy's own colour, which drifts with the years (4.11: teal, cyan, white-violet), with a white core; never the player's amber nor the enemy shots' red.
- **Deaths by type (57):** the shielded enemy's bubble shatters into hex shards; the splitter's two halves fly apart towards where its pieces appear. The fragments take the run's family's look: straight edges (Hard geometry), shell bits (Carapace), small parts (Drones), see-through shards (Crystal).
- **Size:** the burst and the ring scale with the enemy's hit circle, so a splitter's death is the largest and a piece's the smallest; a later mark (Mk II, Mk III) is only slightly brighter.
- **Hit-stop (60):** on a kill the whole game, the rules' clock too, freezes for about 2 frames; no rule changes. None when a kill comes within about 0.3 s of the last hit-stop, so spread fire and the blade do not stutter. None in tests (`__gameTest`) and none with reduced motion.
- **Reduced motion:** no burst, ring or hit-stop; the killed enemy fades out over about a fifth of a second.
- **Stasis tours:** the blade's kills look like the rifle's.
- **At a jump:** the enemies still on the field are cleared without a kill, so they vanish with no burst, as today; bursts already going on finish under the jump card.
- **Sound:** unchanged.
- **Prototype first:** a throwaway page on the branch `prototype/long-tour-deaths` (`games/forever-war/prototype-deaths.html`, never merged), like the ship, enemy and shot prototypes, which stays as the record of this round: three death styles, each with the ring, for the four families and the five types plus the piece, and a field at game size where a tap kills an enemy. **A** shards: crisp pieces of the hull's lines fly out, spin and fade; **B** soft burst: soft glows like the strike billows, a white core flash, then a puff in the enemy's colour; **C** sparks: a quick spray of hot points cooling from white to the enemy's colour. **The author picked B** (2026-12-21): "i pick the B soft burst".
- **Style B, the first guesses from the prototype** (in world units and seconds; `sc` is the enemy's hit circle / 9, so a basic enemy is 1; checked by the author's playtests, not by tests):
  - **Life** 0.75 s for the whole death; with reduced motion only a fade of 0.2 s.
  - **Core flash** 0.14 s: a white glow of radius 2.6 × the hit circle at alpha 0.9 and a white dot of 0.45 × the hit circle, both fading out.
  - **Puff:** 6 soft glows in the enemy's colour, from its core colour cooling to its body colour, each starting at radius 3 to 6 × `sc`, drifting out at 10 to 24 × `sc` per second and slowing (drag 3), growing to 2.2 times its size and fading from alpha 0.55 over 0.6 s.
  - **Ring** 0.4 s: from the hit circle out to 2.8 times it, easing out; its line 2.6 × `sc` wide thinning to 0.4 × `sc`, the core colour mixed 0.3 towards white, alpha 0.85 fading out; under it a soft glow from 1.2 to 3 times the hit circle at alpha 0.25.
  - **Fragments:** 4 in the family's look (straight-edged shards, shell bits, parts and rotors, see-through shards), 1.8 to 3.8 × `sc` in size, flying out at 35 to 80 × `sc` per second and slowing (drag 4), spinning, fading over 0.45 to 0.75 s. A splitter keeps only 2 of them.
  - **Shield:** the bubble's six edges fly out at 35 to 65 per second (drag 5) with a little spin, and 7 small hex cells of radius 2.2 drift out with them, all fading over 0.6 s.
  - **Splitter:** the two halves move 8 apart (the pieces' scatter) over 0.25 s, easing out, the seam flashing white with a glow of radius 14, then fade by 0.4 s as the pieces take over.
  - **Mark:** every alpha × (1 + 0.15 per mark above Mk I).
  - **Hit-stop:** 2/60 s, none within 0.3 s of the last.
  - The prototype's soft glows are canvas gradients; in the game they are the shared glow texture, like the strike billows, so the build sees how many a few deaths at once take from a pool.
- **Tests:** none new, as these are looks (`../README.md` 9.1); with no hit-stop under `__gameTest` the scenarios keep their timings. A Node test only if the build adds logic that could break silently (such as the 0.3 s gap).
- **Build:** one pull request after the pick: the chosen style with 55, 56, 57 and 60; sizes and timings in `tuning.js`, colours in `scenes/look.js`. The author plays it.

## 5. Decorative frame
`frame.css`, loaded only when the game opens. CSS and inline SVG only.
- Palette: gunmetal grey, amber, off-white.
- Top bar: amber hazard stripes; the title in stencil capitals.
- Play area: a rivet-plate border over a faint starfield; a small collapsar spiral in each corner.
- From 2026-12-21 the frame reacts to play (4.13): an instrument row under the top bar, moving stripes, turning spirals, serials, a red edge on a hit, violet in a stasis tour and wear that grows over a run.
- Panels: steel plate with an amber rule.

## 6. Tuning
The rule values are in `sim/tuning.js` (world units and seconds); the joystick (CSS pixels), how long the looks last, and the sound levels are in `tuning.js`. Agreed in the Q&A: tour length 45 s, jump 20 to 300 years, 3 armour points, stasis from tour 3 at 1 in 4. Everything else is a first guess, checked by the author's playtests, not by tests.

| Area | Values |
|---|---|
| Player | `speed` 120, `armour` 3 (max 5), `hurtGrace` 1 s, `knock` 34 |
| Tours | `tourSeconds` 45, `graceSeconds` 1.5 (no spawns at the start of a tour), `cardSeconds` 2.6, jump 20–300 years |
| Rifle | `fireEvery` 0.42 s, `range` 230, `shotSpeed` 330, `spreadAngle` 0.2 |
| Blade | `swingEvery` 0.6 s, `reach` 36 (+15% per spread upgrade) |
| Spawning | every 1.35 s / (1 + years/420), never below 0.32 s, and twice as long apart in a stasis tour (`stasisSpawn` 2); enemy speed × (1 + years/2400) |
| Traits unlock at | fast 100 years, shielded 250, ranged 450, splitter 700 |
| Enemies | basic 36 u/s; fast 72; shielded 32, two hits; ranged 34, keeps 140 away, fires every 2.6 s (0.7 s warning); splitter 30, splits into two pieces at 52 |
| Upgrades | fire and swing rate ×0.8 interval, +1 damage, move ×1.15, +1 pierce, +1 shot |
| Joystick | `joyR` 90, `joyDead` 8, `joyCurve` 1.2 |
| Skies build 2 and round 2 | in `tuning.js` `sky`: the veil 0.32; the red shift 0.22, fading over 1.2 s of the jump card; collapsar 0.08 in from its corner, disc radius 10 growing to 30; wreckage 7 to 12 pieces of size 2 to 5 drifting 1 to 3 u/s and turning up to 0.5 rad/s; a debris ring of 36 specks; from stage 2, 6 planets in 10 burn; distant war per 0.5 s slot: 0.15 × (1 + years/300), at most 0.7, a flash 0.35 s of radius 7, a tracer 0.5 s over 60 units, 14 long; a planet edge in 1 tour in 5 and a base's edge in about 1 in 7 (0.14), 0.07 to 0.125 of the short side deep, a planet's circle 2 to 3.5 short sides across, a base's 9 masts. The stages follow the traits' years (`unlock` in `sim/tuning.js`) |
| Travel and skies | `travelSeconds` 2.5 (`sim/tuning.js`); in `tuning.js`: parallax at most `far` 3, `mid` 10, `near` 20 world units, `travelStream` 0.35, `travelFadeOut` 0.3; `sky`: star radius 16 (red dwarf) to 56 (blue giant), 0 to 3 planets of radius 5 to 13 (ring 0.3, moon 0.35 of radius 1.5 to 3), a big planet in 0.34 of systems of radius 38 to 62 (ring 0.4), no nebula 0.35, else 1 or 2 of radius 110 to 200 at alpha 0.16; the colours in `scenes/look.js` (`SKY`), the other alphas in `scenes/field.js` |
| Enemy looks | in `tuning.js` `enemy`: `marks`, Mk II from 300 years, Mk III from 700; colours teal at 0, cyan at 500, white-violet from 1,000 (`scenes/look.js` `ENEMY`); the ranged barrel turns at 3 rad/s; the warp-in grows over 0.45 s with a 0.6 s ripple; the cracked shield flashes for 0.4 s; lights blink 2 times a second; the core pulses at 5, the seam at 4 and a cracked shield flickers at 23 (`rate`); the alive rock 0.07 rad and drift 0.4 world units |
| Strikes | `strike.r` 34, `warn` 1.2 s, `live` 1 s, first volley at 4 s, every 8 s / (1 + years/600), never below 2.5 s; one random strike per 250 years, at most 4; aimed scatter 90 |
| Ship (4.10) | in `tuning.js` `ship`: the nose turns at 9 rad/s, the turret at 14, the travel turn at 5; the flame follows the move amount at 10 per second, 3 + 11 × the amount long, ×(1 + 0.15 per speed step), 1.6 + 0.4 per speed step half wide, flickering 0.24; 3 steps per upgrade on the ship; a barrel 5 long (+1.3 per pierce), 1 wide (+0.35 per damage), 0.18 rad between barrels, the turret's base radius 2.2 (+0.2 per damage); fins 2.2 apart; armour plates 4 × 1.8; the glow 40 across (radius 20) at 0.4; the nav lights swap 1.6 times a second, a light's glow radius 2.4 |
| Shots (4.12) | in `tuning.js` `shot`: the ramp stops at 6 shot upgrades, the shape at 3 steps; width 2.5 (+0.7 per damage), length 8 (+3 per pierce); the core line 0.4 of the width, mixed to white by 0.25 + 0.6 × count / 6; the bolt from 3 damage steps, 0.8 of the width high; the tip radius 0.8 (+0.35 per pierce), its glow 3.5 times that at 0.6; the glow radius 9 at 0.35; the flash 0.05 s, a glow of radius 7 at 0.85, spikes 5 and 2.6, a dot 1.8; the colours in `scenes/look.js` (`SHOT`) |
| Strike looks (4.8) | in `tuning.js` `blast`: the warning's glow 1.1 × the radius at alpha 0.1 rising to 0.3, pulsing at 6 (up to 12 as it nears going live) by 0.3 of its alpha, its four arcs 0.44 rad long, 2 wide, alpha 0.3 rising to 0.8; the flash 1.2 × at 0.8 over 0.1 s; the heat glow 1.15 × at 0.25; 9 puffs 0.035 s apart, 0.3 to 0.7 of the radius out, lasting 0.7 to 1.2 s, 0.55 to 0.75 of the radius reached over 0.3 of their life and 30 % more by the end, fire alpha 0.75 fading by the power 1.6, white-hot to the colour over 0.35 of their life, darkened 0.7 towards space at the end; smoke 1.25 × the puff at 0.4, darkened 0.75, rising 14; reduced motion: 6 puffs 0.45 out of 0.5 at 0.4 and a heart of 0.5 at 0.5; the colours in `scenes/look.js` (`C.blasts`, `C.blastHot`) |
| Frame (4.13) | in `tuning.js` `frame`: the red edge 0.35 s and the spirals' spin 0.9 s of play time; the gauge 8 segments, FOE one per 150 years; the counter 70 ms per flap, each digit 90 ms after the one before. In `frame.css`: the belt 3 s per stripe pair, the spirals 14 s a turn and a spin of three turns, lamps 13 px (11 on its side), counter cells 13 × 20 (14 × 16), gauge segments 7 px, the column 36 px wide, the violet tint 0.75, the wear's grime growing over 5 tours |
| Looks | `swingShow` 0.18 s, `bannerSeconds` 2.5, shake `shakeSeconds` 0.25 and `shakePx` 10 |

Checked before the first playtest only with a bot that stands still: it gets through two tours untouched and dies in the third, so a moving player should last the planned 4 to 6 tours.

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
| — | Author: "i need to change something in the stasis level in the long tour game. I is an interested idea, but it is too hard, especially after the 4-5 run where it it leads almost every time to game over." (2026-12-21) | Half as many enemies in a stasis tour (`stasisSpawn` 2, 4.5), chosen by the author from four options measured in the simulation: at 400 to 600 years a still or circling bot took 9 to 11 hits in a stasis tour against 1 to 9 in a rifle tour, and takes 3 to 4 now; a stronger blade or slower enemies made standing still safe. The nine postponed ideas keep waiting, the author's call; the author plays it next | #181 |
| — | (the frame, 2026-12-21, from the visual ideas 1 to 9, layout C from the prototype) | An instrument row under the top bar with the armour lamps, a split-flap years counter and a tech-gap gauge (a narrow column on a phone on its side); moving stripes, turning spirals that spin at a jump, serials, a red edge on a hit, a violet frame in a stasis tour, wear that grows over a run; the HUD's armour squares and the top bar's years removed (4.13); the author plays it next | Long Tour frame PR |
| — | "It doesn't sit well on landscape mode. Better make it look one and the same like in the portrait mode" (2026-12-20, all games, after the new Settings panel) | Every panel (start, pause, game over, Settings) looks the same on a phone on its side as upright: Settings panes stacked with Done at the bottom, buttons in a column; a panel too tall scrolls; the ornament above a panel shows on its side too and the Ship picture keeps its upright size (`../README.md` 4.8) | this PR |
| — | (shot looks, 2026-12-21, from the visual ideas 35 to 37 and the author's idea, style A from the prototype) | Shots amber to white-hot by the shot upgrades taken, thicker with damage (a plasma bolt at 3), longer with a white tip with pierce, a soft glow, a muzzle flash at each barrel tip (4.12); the author plays it next | Long Tour shot looks PR |
| — | Author: "They look pretty unnatural, starting with circle, then changing background, then the flame like shape starts to grow to the same size, with clean stroke lines between layers instead of some smoot gradient." (2026-12-21, on the blast strikes); from the prototype: "i chose C" | Strikes drawn as soft billows, style C (4.8): a pulsing glow and four short arcs while warning, then a flash, a heat glow and nine soft fire puffs cooling into rising smoke, all soft tinted glows, the fire additive; colours and rules unchanged; the author plays it next | Long Tour strike billows PR |

## 8. Game-specific tests
Rules are tested in Node (`tests/sim/*.test.js`, section 10.7; strikes in `strikes.test.js`; the travel order and its stopped clock in `tours.test.js`; the same system for a seed and tour, and a travel line for each, the sky's stages at the traits' years, and the same distant war for a seed, tour and moment, in `skies.test.js`; Random's ship, the same for a seed and always one of the ten, and the Ship setting's keys matching the ten, in `ships.test.js`; the run's enemy family, the same for a seed and always one of the four, in `enemies.test.js`; the shot upgrades that colour the shots named by the simulation's keys, in `shots.test.js`; the frame's gauge counts, in `frame.test.js`), with `text.test.js` checking that every key the simulation names has words and every game-over heading has its tip. Browser scenarios are in `tests/forever-war.feature` (the Ship stepper's pictures: GM-119) (the shared shell is covered by `tests/features/13-games.feature`, which now drives Icebreaker as its beta example; GM-24 checks that Long Tour shows without the switch). No tests for tuning values.
- GM-25: the keyboard moves the player.
- GM-26: dragging moves the player.
- GM-27: a full run (fixed seed, speed 30) passes the first tour, the jump adds 20 to 300 years to the score, the run ends with "Killed in action" and a tip, and the best score is kept.
- GM-28: tapping an upgrade card (an HTML button, `data-upgrade`) applies it and starts tour 2.
- GM-29: with seed 6 (speed 30), tour 3 is a stasis field and the weapon is the blade. Stasis tours come from their own random stream, so they are the same for a seed whatever happens in play.
- GM-30: turning the phone mid-run keeps the game going.
- GM-31: a full run plays its key sounds, the strike warning and landing included, and vibrates (only that each moment fires).
- Steps that must get through tours (GM-27, GM-28, GM-29, GM-31) dodge strikes: the test player steps away from any strike near it, frame by frame, and otherwise stands still. "I hold my ground until the run ends" still stands still.
- GM-113: Random is the default Ship, and the run flies the ship Random picks for its seed.
- GM-114: a ship picked in Settings during a pause leaves the run's ship as it was and is the ship of the next run; the panel fits an upright phone; on its side it looks the same (panes stacked, Done below) and scrolls to Done.
- GM-121: a run reports its enemy family, the one its seed picks (4.11).
- The frame (4.13): GM-126 walks into a strike at normal speed until a hit, and checks that the strip shows under the top bar, that one lamp fewer is lit and that the screen is marked `hit`; GM-27 checks that the counter rolls to the score after the jump, GM-28 that the gauge's segments follow the upgrades and the years, GM-29 that a stasis tour marks the screen `stasis`, and GM-30 that on its side the strip is a column right of the play area, while the play area still fills the frame rule.
- GM-32 (manual): the playtest checklist on the phone.

The test runs end with a bot that stands still and takes the first upgrade at every jump; it is outgrown by the enemy within a few tours.

## 9. Sound and vibration
Sound effects only, made in code on the engine's audio service; no sound files. Levels are first guesses, balanced in the playtest.

| Moment | Sound | Vibration |
|---|---|---|
| Start screen | A low ship's hum | |
| Shot | Short sharp zap (at most one every 60 ms, so spread shots do not stack) | |
| Enemy hit / killed | Tick / burst | |
| Your armour hit | Dull thud | Short pulse |
| Blade swing (stasis) | Swish | |
| Enemy shot | Rising blip | |
| Jump | Rising whoosh | |
| Upgrade picked | Bright confirm | |
| Killed in action | Low crash, then silence | Long buzz |
| Strike volley shows (4.8) | Soft warning tone | |
| Strike goes live (4.8) | Low thud | |

A hit from a strike uses the armour hit's sound and vibration. The strike levels get their own entries in `S` in `tuning.js`.

## 10. Architecture: the move to Phaser (decided and built 2026-12-19)
Long Tour moves from KAPLAY to Phaser 4, in the three layers of *The Weight of the Living* ([`../doomsday-book/README.md`](../doomsday-book/README.md) section 6, [ADR 0001](../../docs/adr/0001-phaser-and-three-layers.md)). Decided with the author in the wayfinder map [Long Tour on Phaser](https://github.com/factor5/nova-archive/issues/129); each point below links the ticket that holds the reasons.

### 10.1 Why and how far
- **Why** (author): testability (rules in a pure simulation with Node tests), the look (Phaser's richer drawing), and one engine (a first step towards moving every game off KAPLAY).
- **Port only now:** gameplay, tuning, text and sounds stay as in sections 2 to 9. "port only now, redesign and updates after." New ideas go to [`POSTPONED.md`](POSTPONED.md).
- **Long Tour only.** Spice Run and Icebreaker stay on KAPLAY; moving them is a later effort.

### 10.2 Layers and files
- **`sim/`:** pure and seeded, with no Phaser, page or engine. `newRun(seed, {w, h}) → state`, `step(state, action) → {state, events}`, `canDo(state, action)`. Rule numbers (today's `C`) are in `sim/tuning.js`.
- **`scenes/`:** Phaser presentation. Scenes draw the state and play events, and never work out rules. Every player-facing word is in `scenes/text.js` (flavour lines, intel lines, upgrade names, "Killed in action" headings).
- **`shiprow.js`** (package root): the Ship row in Settings, a custom row (4.10); `game.js` exports it as `rows.ship`.
- **`frame.js`** (package root): the frame's instruments in the engine's strip and the marks for `frame.css` (4.13).
- **`input.js`** (package root): the joystick and held keys, shaped into the move value (10.5).
- **`game.js`** (glue): the only file that knows all layers. It runs the tick accumulator, sends actions to `step`, hands each frame's events to the scenes and `sounds.js`, and reports score and game over to the engine.
- **`tuning.js`** (package root) keeps only presentation values: sound levels `S`, `joyR`, `joyDead`, `joyCurve`, `swingShow`, and the banner's and the shake's times and size (`bannerSeconds`, `shakeSeconds`, `shakePx`, literals in the KAPLAY code).
- **`sounds.js`** stays, driven by events; its 60 ms shot throttle is unchanged.

### 10.3 Time: fixed ticks ([ticket](https://github.com/factor5/nova-archive/issues/135), research [time step](https://github.com/factor5/nova-archive/issues/132))
- The simulation moves only in fixed ticks of 1/60 s (a constant in `sim/`) and never gets a `dt`. The engine's `dt` varies (a 10-frame average, high-refresh screens, the test page clock), so only fixed ticks give the same run for the same seed and actions.
- `game.js` adds the engine's `dt` to an accumulator each frame, runs as many ticks as fit and carries the remainder. There is no cap on ticks per frame: the engine already caps `dt` at 0.1 s × speed.
- Pause and the test hook's `speed` change only how much `dt` reaches the accumulator, never the simulation.
- **"Same run"** means the same seed and actions give the same run in the same JavaScript engine. It is not promised across browsers, because the rules use `sin`, `cos`, `atan2` and `hypot`.

### 10.4 State, actions and events ([ticket](https://github.com/factor5/nova-archive/issues/135), [events](https://github.com/factor5/nova-archive/issues/136))
- **Actions:**
  - `{type: 'tick', move: {x, y, amount}}`: aiming, auto-fire, the blade, spawning and the tour timer all run inside it.
  - `{type: 'pick', card: 0|1}`: allowed only in `pick` mode, otherwise `step` throws.
  - `{type: 'resize', w, h}`: scales every position and clamps the player, as turning the phone does today.
- **State** is plain data, copied on every tick (`step` never changes its input). It holds:
  - `w, h`: world units, shorter side 360.
  - `mode`: `fight`, `card`, `pick` or `travel` (4.9); ticks keep running in `card`, `pick` and `travel`, but nothing moves.
  - the jump card's timer, play time `t` (ticks ÷ 60), and the tour and card times.
  - enemies with ids, and shots that keep the ids they have hit.
  - two mulberry32 streams: `rng` (main) and `stasisRng` (one roll per tour, so stasis tours stay the same for a seed).
  - after death, `end: {by, stasis}`; every action then throws and `canDo` is false.
- **No presentation randomness in the state:** the 70 stars and the screen shake move to the scenes, with their own seeded randomness. A seed plays differently from the KAPLAY build; GM-29's seed 6 still holds.
- **Events** are one-off moments, past tense, carrying ids, keys and numbers and never words:
  - `fired`: one per volley, not per bullet.
  - `hit` and `killed`: `{enemy, kind, x, y}`; a splitter's `killed` also has `pieces: [ids]`.
  - `hurt`: `{by, armour}`; `swung`; `enemyFired`.
  - `jumped`: `{years, total, line, traits, offer}`; `picked`: `{upgrade}`.
  - `tourStarted`: `{tour, stasis}`; `died`: `{by, stasis, total}`.

  Anything that lasts (armour, the hurt blink, the blade's ring) is drawn from the state.
- **How the glue uses events:** it collects them from every tick of a frame, in order, and hands that one list to the scenes and `sounds.js`. `jumped` becomes `onScore(total)` and `died` becomes `onGameOver`. `hurt` drives the vibration and the screen shake, with no shake under reduced motion. The sim never says "blade": `died.stasis` makes the text say "cut down".

### 10.5 Input ([ticket](https://github.com/factor5/nova-archive/issues/138))
- **Touch:** the canvas's own pointer events (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`, with pointer capture), positions in CSS pixels, as today. Phaser input is not used. One thumb: a second finger is ignored.
- **Keyboard:** the game's own `window` keydown and keyup listeners, read by `e.key` (arrows, WASD). Held keys are cleared on blur and when play stops. While a finger is on the joystick, the joystick wins. Keys 1 and 2 send `pick`, only while the upgrade choice shows. Reading keys by position (`e.code`) is postponed.
- **`input.js`** returns the shaped move: a unit direction `x, y` (or zero) and `amount` 0 to 1, with the dead zone, curve and keyboard diagonals applied. `game.js` reads it every tick.
- **The joystick lets go** when the jump card appears, on pause, when play stops and on blur (`input.js`: `letGo()` for the card and pause, `release()`, which also clears held keys, when play stops). It is drawn on the HUD's camera, so it never shakes and keeps today's size in CSS pixels.
- `destroy()` removes every listener.

### 10.6 Drawing, HTML layer and look ([HTML or Phaser](https://github.com/factor5/nova-archive/issues/137), [look](https://github.com/factor5/nova-archive/issues/139), research [drawing](https://github.com/factor5/nova-archive/issues/134))
- **The field** is drawn with Phaser `Graphics` or Shapes, each with a direct equivalent of today's KAPLAY calls. The stasis tint stays a rectangle in the background layer; a camera filter would tint the enemies too.
- **The screen shake** is the game's own: it fades over today's time and uses the scenes' seeded randomness. Phaser's `camera.shake` is not used, because it doesn't fade, uses `Math.random` and ignores the test speed.
- **HUD and tour banner:** Phaser, on a camera in CSS pixels (zoom = pixel ratio), with text `resolution` set to the pixel ratio. They show "TOUR n  · s" (the armour is in the frame's lamps from 4.13), "STASIS: BLADE", and "TOUR n" or the stasis warning. Neither shakes.
- **Jump card and upgrade choice:** HTML in the engine's `layer`. The two upgrades are real `<button>`s with `data-upgrade="<key>"`; words come from `scenes/text.js` and styles from `frame.css` (scoped `.game-forever-war`). The layer shows only in play; a pause hides it under the engine's panel.
- **Same look as today:** the shapes, the 14 colours, the sizes and the effects (faded glows behind shots and the player, the swing ring, twinkling stars, the stasis tint, the fading shake). This applies to the HTML card too. Renderer differences in edge smoothing and line joins are fine. In-game text stays `monospace` at today's sizes and colours. Kill bursts and trails are postponed ("Next playtest"); glow on shots was taken out of waiting on 2026-12-21 (4.12).

### 10.7 Tests ([Node](https://github.com/factor5/nova-archive/issues/140), [browser](https://github.com/factor5/nova-archive/issues/141))
- **Node tests in `tests/sim/*.test.js`** (`node --test`, no new dependencies):
  - one file per rule area: tours, traits, stasis, combat, upgrades, end, world. Plus a `helpers.js` (`play`, `change`, `SEEDS`).
  - every state is built by the real simulation and then given a named `change`; numbers come from `sim/tuning.js`, and no statistical tests.
  - a contact during hurt grace knocks back but costs no armour, as today.
  - **Scripted player:** a seeded wander (a new direction and amount every half second from its own stream, a random card), over 20 seeds, capped at about 30 tours, and each run must end before the cap.
  - **Invariants, every tick:** JSON round-trip, `step` never changes its input, same seed and actions give the same run, armour between 0 and `armourMax`, years and tour never go down, the player in bounds, unique enemy ids, no locked kind on the field, an empty field in `card` and `pick`, and a valid `mode`. If the suite takes over about 10 s in CI, the round-trip and no-change checks run every 10th tick, and this section says so. **They do** (2026-12-19): checking every tick took the suite to about 10 s on a 4-core machine already; picks and resizes are still checked every time.
  - every key `text.js` must cover has words.
  - a Node test for `input.js`, on logic only.
- **Browser scenarios:** GM-25 to GM-31 keep their ids and Gherkin text; only `tests/steps.js` changes. (Later, with strikes (4.8), GM-31's sound list gained the strike sounds.)
  - steps read `mode` and `end`; GM-28 clicks the second `[data-upgrade]` button; GM-30 checks the player against `w, h`.
  - `__gameState()` is the simulation state with no `ui` part, plus the run's `ship`, `family` and `seed` (4.10 and 4.11, for GM-113, GM-114 and GM-121); `CLOCKED` stays `__gameState().t > 0`.
  - "fast" and "very fast" both mean speed 30.
  - If GM-27, GM-29 or GM-31 takes over 60 s in CI, it gets a Node-built start state (`tests/start-state.mjs`, as Doomsday has), and only then.
  - No new browser scenarios.

### 10.8 Checks and docs ([research](https://github.com/factor5/nova-archive/issues/133))
- The checks already handle a second game with `sim/`: DI-19, DI-17, the Node test run in `tools/check.sh`, CI, `tools/affected.py`, `bump.py` and `check_bump`.
- **DI-19 also bans** wall-clock and timer calls in `sim/`: `performance.now`, `new Date`, `setTimeout`, `setInterval` and `requestAnimationFrame`.
- **Docs that call Doomsday the only Phaser game** change with the build: `../README.md` (layers and the engine size limit), ADR 0001, and `tests/README.md` (which lists Long Tour under KAPLAY).
- **Checked with the build:** the shared steps' `STEP` (two 16 ms frames) also holds one sure update for a Phaser game, and the engine's `layer` works for the jump card (GM-28 taps it). The shared moving steps read the player's x from `player.x` on a simulation's state (`playerX` in `tests/steps/games.js`), so `__gameState()` stays the simulation state. At speed 30, GM-27, GM-29 and GM-31 each take under 10 s locally, so no Node-built start state is needed.

### 10.9 Build plan and release ([ticket](https://github.com/factor5/nova-archive/issues/142))
Two pull requests, each started with `/implement`:
1. **The simulation** (built): `sim/` with `sim/tuning.js`, `input.js`, their Node tests and the DI-19 additions; the simulation exports the keys `scenes/text.js` covers (`EVENT_TYPES`, `KINDS`, `TRAITS`, `UPGRADES`, `LINES`).
2. **The Phaser build** (built): `scenes/`, the `game.js` glue, `"renderer": "phaser"` in `game.json`, the HTML jump card and upgrade choice, and the new GM-25 to GM-31 steps. It removes the KAPLAY code from the package.

The second PR is merged as the released game, with no side-by-side switch and no move to `beta`. In the author's words: "there is no turning back. Phaser becomes the primary engine, so whats happened to be wrong will be fixed later". The author then plays it on the phone, and anything wrong comes back as playtest notes (`/playtest-notes`).

### 10.10 Changes to sections 1 to 9 (made with the build)
- **1:** the files table gains `sim/`, `scenes/`, `input.js` and the two tuning files.
- **3 and 4.3:** the jump card and upgrade choice are HTML, not drawn in the canvas.
- **6:** the rule values are in `sim/tuning.js`.
- **8:** the test notes (speeds, the bot, the Node tests) change.
