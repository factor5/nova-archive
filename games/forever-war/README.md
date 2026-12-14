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
| Logic and drawing | `game.js` |
| Tuning | `tuning.js` (`C` for the game, `S` for sound levels) |
| Sound and vibration | `sounds.js` (section 9) |
| Frame | `frame.css` |
| Tests | `tests/forever-war.feature`, `tests/steps.js` (Playwright Test, project `game-forever-war`) (section 8) |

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
- **Jump card** (drawn in the canvas): "+N years at home", the total, one of eight flavour lines from moments 2 to 4 (in `game.js`, for example "Your squad no longer speaks your language."), and an intel line for each enemy trait that the jump unlocked ("Intel: they shoot back now.").
- **Tips** (game-over screen): one way of losing, "Killed in action". The heading names what killed you and picks the tip: *overrun* (basic), *run down* (fast), *shields held* (shielded), *shot down* (ranged), *swarmed* (splitter or its pieces), *cut down* (anything in a stasis tour).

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
- Touching an enemy costs one armour and knocks it back; a red enemy shot costs one too. After a hit you blink and cannot be hit again for 1 s.
- Losing all armour ends the run: "Killed in action: …" (section 3).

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
All values are in `tuning.js` (world units and seconds; joystick values in screen pixels). Agreed in the Q&A: tour length 45 s, jump 20 to 300 years, 3 armour points, stasis from tour 3 at 1 in 4. Everything else is a first guess, checked by the author's playtests, not by tests.

| Area | Values |
|---|---|
| Player | `speed` 120, `armour` 3 (max 5), `hurtGrace` 1 s, `knock` 34 |
| Tours | `tourSeconds` 45, `graceSeconds` 1.5 (no spawns at the start of a tour), `cardSeconds` 2.6, jump 20–300 years |
| Rifle | `fireEvery` 0.42 s, `range` 230, `shotSpeed` 330, `spreadAngle` 0.2 |
| Blade | `swingEvery` 0.6 s, `reach` 36 (+15% per spread upgrade) |
| Spawning | every 1.35 s / (1 + years/420), never below 0.32 s; enemy speed × (1 + years/2400) |
| Traits unlock at | fast 100 years, shielded 250, ranged 450, splitter 700 |
| Enemies | basic 36 u/s; fast 72; shielded 32, two hits; ranged 34, keeps 140 away, fires every 2.6 s (0.7 s warning); splitter 30, splits into two pieces at 52 |
| Upgrades | fire and swing rate ×0.8 interval, +1 damage, move ×1.15, +1 pierce, +1 shot |
| Joystick | `joyR` 90, `joyDead` 8, `joyCurve` 1.2 |

Checked before the first playtest only with a bot that stands still: it gets through two tours untouched and dies in the third, so a moving player should last the planned 4 to 6 tours.

## 7. Playtest log
| Round | Feedback | Change | PR |
|---|---|---|---|
| — | (first build) | Rough playable build | #20 |
| — | Author: "I like it", improvements to come (2026-11-29) | Passed the success test; status `released` | Icebreaker build PR |

## 8. Game-specific tests
In `tests/forever-war.feature` (the shared shell is covered by `tests/features/13-games.feature`, which now drives Icebreaker as its beta example; GM-24 checks that Long Tour shows without the switch). No tests for tuning values.
- GM-25: the keyboard moves the player.
- GM-26: dragging moves the player.
- GM-27: a full run (fixed seed, 3× speed) passes the first tour, the jump adds 20 to 300 years to the score, the run ends with "Killed in action" and a tip, and the best score is kept.
- GM-28: tapping an upgrade card applies it and starts tour 2.
- GM-29: with seed 6 (6× speed), tour 3 is a stasis field and the weapon is the blade. Stasis tours come from their own random stream, so they are the same for a seed whatever happens in play.
- GM-30: turning the phone mid-run keeps the game going.
- GM-31: a full run plays its key sounds and vibrates (only that each moment fires).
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
