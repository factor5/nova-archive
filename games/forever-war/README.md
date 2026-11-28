# Long Tour (*The Forever War*)

The second book game. This folder will hold its self-contained package; for now it holds only this spec. General rules and the process are in [`../README.md`](../README.md); the engine contract is in [`../engine/README.md`](../engine/README.md). Decisions were settled in a Q&A with the author on 2026-11-28.

## 1. Overview
| | |
|---|---|
| Book | *The Forever War*, Joe Haldeman (`the-forever-war--joe-haldeman`; Hugo 1976, Nebula 1975) |
| Game | Long Tour, top-down auto-fire shooter, endless score run in tours |
| Slug | `forever-war` |
| Status | spec agreed; rough playable build next (will ship as `beta`) |
| Identity and text | `game.json` |
| Logic and drawing | `game.js` |
| Tuning | `tuning.js` |
| Sound and vibration | `sounds.js` (section 9) |
| Frame | `frame.css` |
| Tests | `tests/forever-war.feature`, `tests/steps_forever-war.py` (section 8) |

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
- **How to play** (start screen): drag anywhere to move (keyboard: arrows or WASD); your weapon aims and fires by itself; survive each tour; after each jump, pick one upgrade.
- **Jump card lines:** short flavour lines drawn from moments 2 to 4 (for example "Your squad no longer speaks your language"), written with the build.
- **Tips** (game-over screen): one way of losing, "Killed in action", with the tip picked by what killed you (basic, fast, shielded, ranged, splitter, or a blade in a stasis tour). Written with the build.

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
- After a tour, a **jump card** is drawn in the canvas: "+N years at home" (N random, **20 to 300**) and a flavour line. Then an **upgrade choice**: two cards, tap one (or 1/2).
- About 4 to 6 tours per run, so 3 to 5 minutes.
- The card and the choice are part of the core loop, not levels or menus (section 9.3 of the main spec).

### 4.4 Tech gap
- **Enemy tier** depends on the total years passed. Traits unlock as the years add up, in this order: **more** enemies, **faster**, **shielded** (two hits), **ranged** fire, **splitting** into two when killed.
- **Your tier** depends only on the upgrades you picked, one per tour. A run of long jumps raises the score fast and leaves you outgunned.
- **Upgrades** (two offered at random, pick one): fire rate, damage, move speed, +1 armour, piercing shots, wider spread.

### 4.5 Stasis tour
- From tour 3 on, a tour has a 1 in 4 chance of being a **stasis field**: guns do not work. You swing a blade automatically at short range; enemies come at you hand to hand.
- Shown clearly at the start of the tour (a field tint and a label), so the rule is understandable without explanation.
- Easy to cut if it does not play well.

### 4.6 Health and losing
- **3 armour points.** Each hit takes one. No healing; only the +1 armour upgrade restores any.
- Losing all armour ends the run: "Killed in action".

### 4.7 World and art
- Same world rule as Spice Run: the shorter side of the play area is always 360 units, and positions scale with the screen when the phone turns.
- Shapes drawn in code on a cold palette; enemy traits shown by shape and motion as well as colour (for example a ring for shields, a pulsing core before a ranged shot).
- No screen shake with reduced motion.

## 5. Decorative frame
`frame.css`, loaded only when the game opens. CSS and inline SVG only.
- Palette: gunmetal grey, amber, off-white.
- Top bar: amber hazard stripes; the title in stencil capitals.
- Play area: a rivet-plate border over a faint starfield; a small collapsar spiral in each corner.
- Panels: steel plate with an amber rule.

## 6. Tuning
All values will be in `tuning.js` (world units and seconds). Agreed so far: tour length 45 s, jump 20 to 300 years, 3 armour points, stasis from tour 3 at 1 in 4. Everything else is a first guess in the build and is checked by the author's playtests, not by tests.

## 7. Playtest log
| Round | Feedback | Change | PR |
|---|---|---|---|

## 8. Game-specific tests
Planned for the build, in `tests/forever-war.feature`. No tests for tuning values.
- The keyboard and dragging move the player.
- A full run (fixed seed, sped up) passes tours, adds up years, ends, and keeps the best score.
- Picking an upgrade applies it.
- A stasis tour switches the weapon to the blade.
- A full run plays its key sounds and vibrates (only that each moment fires).

## 9. Sound and vibration
Sound effects only, made in code on the engine's audio service; no sound files. Levels are first guesses, balanced in the playtest.

| Moment | Sound | Vibration |
|---|---|---|
| Shot | Short sharp zap | |
| Enemy hit / killed | Tick / burst | |
| Your armour hit | Dull thud | Short pulse |
| Blade swing (stasis) | Swish | |
| Jump | Rising whoosh | |
| Upgrade picked | Bright confirm | |
| Killed in action | Low crash, then silence | Long buzz |
