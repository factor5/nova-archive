# Deadly Zone (*Deathworld*)

This folder is the game's self-contained package. General rules and the process are in [`../README.md`](../README.md); the engine contract is in [`../engine/README.md`](../engine/README.md). The words the game uses are in [`GLOSSARY.md`](GLOSSARY.md), ideas put off for later in [`POSTPONED.md`](POSTPONED.md).

This spec was agreed with the author in a Q&A on 2026-12-25, starting from the author's own concept notes. Rules the build needed (power, guns on vines, broken gates, the drone) were settled in a second Q&A the same day, marked "(build Q&A)" below; the talk after the first playtest changed some of them, marked "(playtest 1)", and after the second, "(playtest 2)".

## 1. Overview
| | |
|---|---|
| Book | *Deathworld*, Harry Harrison (`deathworld--harry-harrison`; Hugo finalist 1961) |
| Game | Deadly Zone (the author's title): wave defence of the last city on a planet that answers violence with violence |
| Slug | `deathworld` |
| Status | `beta`; being replaced by a new design, agreed 2026-12-29 ([`NEW-DESIGN.md`](NEW-DESIGN.md)). This file describes the game as it is until then |
| Renderer | Phaser 4 (`"renderer": "phaser"`) |
| Layers | `sim/` (rules and their numbers, no Phaser), `scenes/` (drawing, HTML controls and words), `game.js` (glue), `tuning.js` (looks and sound levels), `sounds.js`, `frame.css` |

**Why this game:** the book's twist is itself a game rule. In the author's words: "The player can win an individual battle and still make the overall war worse", and "The objective isn't pacifism. It's controlled coexistence."

### 1.1 Pillars
- **The player's choices decide the next wave.** From the author's notes: "Player behaviour → Ecosystem response → New wave composition → New decisions".
- **Restraint is an order, not waiting.** Gates kill by default; holding back is something the player does, with a risk.
- **Killing is sometimes necessary.** Only needless killing is punished.
- **Consequences can be understood.** Adaptation is always shown. Anger is hidden during a run, but it has symptoms, and the final report explains it.

**The question the first playtest answers:** is holding back tense and satisfying, or does it feel like doing nothing?

## 2. Plot moments (approved by the author, 2026-12-25)
Written in our own words, with no names from the novel (`../README.md` 5). Source: the synopsis in the Wikipedia article on the *Deathworld* series, read as a reference only; it covers the first novel to its end.

| # | Moment | In the game |
|---|---|---|
| 1 | A gambler with unreliable psychic gifts goes to the deadliest settled planet. | Background, not shown |
| 2 | The last city is losing: its people dwindle while the wildlife keeps adapting. | Where a run starts |
| 3 | People outside the walls live safely among the same wildlife. | Hinted at: creatures that pass by |
| 4 | The city destroys what it believes commands the attacks, and they get worse. | The rule that needless killing makes things worse |
| 5 | He learns the truth: all life there unites against whatever kills without need, as it would against a natural disaster. | The final report (4.9) |

## 3. Text in the game
Drafts, corrected at the first playtest. No text before the final report gives away the secret.

- **Title:** Deadly Zone. **Genre:** "Wave defence". **Score label:** "People".
- **Blurb:** "One city left on the deadliest planet ever settled. Four gates, never enough power, and wildlife that learns from everything you do to it."
- **Intro:** "Your people have fought this planet for generations, and every year there are fewer of them. Tonight the walls are yours."
- **How to play:**
  1. "Tap a gate, then give it an order. Kill shoots what comes to it. Guard never shoots, but its wall holds far better. Burn sets fire to everything close to the wall. Siren scares animals away."
  2. "A lit gate's guns shoot as far as its light falls, but light also draws swarms in. Lights need no power; Burn and Siren do."
  3. "Lit gates and your drone show moods: a red, beating glow has come to attack, a pale one has not. Tap the jungle to send the drone there."
  4. "If a wall breaks, your people fight in the streets. After a wave every wall is half mended, and you repair one fully."
- **Tip when the city falls:** "Tip: not everything that comes near the wall has come to attack it."

## 4. Rules
Every number is tuning (`sim/tuning.js`), a first guess until the author plays. One table there says how well each order works on each creature and trait, so "stats, effects, dependencies" can be "easily calibrated" (the author, build Q&A) without touching the rules.

### 4.1 A run
- **Six waves, about 5 minutes** (2 to 5 until playtest 1 slowed the creatures down). Surviving the last wave wins. This length is for the playtest only; stages come later ([`POSTPONED.md`](POSTPONED.md)).
- The city starts with a number of **people**. When nobody is left, the city has fallen and the run is lost.
- **Score:** people alive at the end, so 0 if the city falls.

### 4.2 The city
The city stands in the centre, seen from above, and is attacked from all sides. It has **four gates**: top, right, bottom and left. Each gate has a wall that takes damage, one order and one light.

### 4.3 Orders
| Order | What the gate does | Price |
|---|---|---|
| **Kill** (every gate starts here) | Shoots everything in range that comes to this gate, never what goes to another (playtest 1); cuts vines slowly, until a vine that has lost enough dies | Needless kills; guns cause armour |
| **Guard** | Never shoots (playtest 1). The wall takes much less damage, and what attacks it gives up sooner | Kills nothing; does nothing once the wall is broken, so its button is dimmed there |
| **Burn** | Burns everything close to the wall at once, animals too (playtest 2: "The flame doesnt seem to do anything"): the emergency weapon | The most power of all; needless kills; fire causes fireproof vines |
| **Siren** | Scares away every animal that hears it, whichever gate it goes to; does nothing to vines | Power; sirens cause deaf creatures |

- Orders **can be changed at any time, also during an attack**, as often as the player likes. A change is free but takes a moment to take effect, so reading creatures early pays off.
- Scaring creatures off never raises anger.

### 4.4 Lights and power
- Each gate's light can be switched on or off at any time. Lights draw swarms, and predators follow the swarms, so lights move trouble from one gate to another.
- **The pool of light is what a lit gate can do** (playtest 2: "I dont know what the light is doing now?!"): its guns shoot as far as the light falls, and moods show inside it. A dark gate shoots late: its guns see about half as far. One line on the light's button says what it does now.
- **At least one light must stay on**; the last one cannot be switched off.
- Siren and Burn share **one power supply per wave** (build Q&A; the author: "I am not sure if this power idea would work. It somehow sounds too complicated, but i can try it out", so the first playtest judges it):
  - It is full at the start of every wave. Siren and Burn use it, only while they have something to work on. Kill, Guard and lights are free: until playtest 2 four lights alone emptied it in about 50 seconds, which silenced the sirens and fire in most waves.
  - When it is gone, sirens and fire stop until the next wave. Lights stay on.

### 4.5 Creatures
| Creature | Habit |
|---|---|
| **Swarm** | Small animals that go towards light |
| **Predator** | Follows swarms; when calm, attacks the wall only if shot at or burnt, or if its prey is there |
| **Vines** | Grow towards heat, including the city's own guns and fire: at a gate that fires or burns they grow faster |

Each creature is either an **attacker** or a **passer-by**. How many are attackers depends on anger. Attackers go straight and fast for the wall; passers-by drift, stop now and then and turn away before it.

**Mood glow** (build Q&A; replaces "by how it moves, not by a label"): a small glowing ellipse just below a creature (playtest 2: "tiny glowing circle/ellipse below each one") shows its mood, red and beating for an attacker, pale and steady for a passer-by. It shows only in the light of a **lit gate** or under the **drone**, strongly enough to read at a glance (playtest 1: "i didnt saw their attitude higlight nowhere", "stronger glow").

**The drone** flies round the city by itself and sheds light from above. It changes nothing but what the player can see: it draws nothing in, helps no gun and uses no power. A tap on the jungle sends it there; it circles that place for a while (playtest 1), then goes back to its round. Chosen by the agent for the playtest to confirm: one drone (the author: "one or two"; the number is tuning).

**Moods change during a wave:** a passer-by that is shot or burnt, or that is near any creature as it is killed, turns on the city.

### 4.6 Anger (hidden)
- A run **starts with high anger**, after generations of war: most creatures are attackers, so Guard alone lets the walls fall.
- **Needless kills raise it**: killing a passer-by, and burning or cutting vines that have not touched a wall. A passer-by the city itself provoked still counts, until it reaches the wall. A vine that glows red is still a needless kill until it touches a wall. **Self-defence** costs little.
- Each wave without needless killing lowers it. Lower anger turns attackers into passers-by. Anger also makes waves much larger, so killing everything loses by numbers, not because the guns stop working (playtest 2).
- Nothing on screen names or measures it during a run. Its symptoms are the waves and the sound of the jungle (section 6).

### 4.7 Adaptation (visible)
| Used | Brings |
|---|---|
| Guns | Armoured creatures |
| Fire | Fireproof vines |
| Sirens | Deaf creatures |

The trait shows in how creatures look and as one line in the report between waves. It fades when what caused it goes unused. **It never takes a weapon away** (playtest 2: "The siren scares some creatures the first 2 waves then its meaningless"): it grows slowly, some creatures always stay without the trait, and a trait about halves an order's effect.

### 4.8 Waves
- **Before a wave**, icons at the screen edge show which creatures come and from which side, but not how many.
- **What a wave contains** follows fixed rules from anger, adaptation and what the player did. The run's seed decides only the arrival sides. No other chance.
- **A wave ends** when every creature is dead, scared off or gone. Unprovoked creatures lose interest after a while, so the player never has to kill everything. Chosen by the agent for the playtest to confirm: attackers give up too, after a longer while at the wall, so that every wave ends.
- **A broken wall** lets creatures in, and the city's people fight them (4.10). Kill, Burn and Siren go on working at a broken gate at full strength, also on what came in through it (build Q&A).
- **Repair** (playtest 1: "Repairing a single wall per wave is unfortunate"): after a wave every wall gets half of its damage back by itself, broken ones too, and the player chooses one to repair fully.
- **Between waves:** a short report (losses, what has adapted), the repair, orders and lights, then tap Start.

### 4.9 The final report
Shown after a win and after a loss, before the engine's game-over screen. It draws the planet's anger wave by wave, marks the needless kills, and says in one line that the planet was answering the player. After the first run the author knows the secret, so the game must stay fun without the surprise.

### 4.10 The fight in the city
The author's idea after playtest 1, in place of people dying by the second: "What if there are few people visible inside that start fight creatures comming inside. They have live, and once killed new people come in until there is any left."
- **When something gets in**, a few people come out on the square and run to the nearest creature. They fight by themselves; the player does not control them.
- **They are the people of the city:** each one who dies is one off the People count, shown as "-1" where it happens, and a moment later the next comes out. When nobody is left, the city has fallen.
- **Creatures stay until they are dead or a siren drives them out.** They never leave the city by themselves.
- **The price depends on the creature:** a small one usually costs nobody or one person, a predator several; armour makes it cost more. Vines push in through the gap until people cut them back. There are no levels, and the wave's number changes only how many come.
- **Several at once are much worse,** as only a few people can fight at the same time.
- **Anger:** killing something inside is self-defence.

## 5. Controls and look
- **Touch:** tap a gate to select it; four large order buttons and the light switch are at the bottom of the screen, always in the same place. A tap on the jungle sends the drone (4.5). Portrait first, playable in landscape. On desktop the same controls work with mouse and keyboard.
- **The chosen gate** (playtest 1: "almost undistinguishable"): its whole wall lights up and the other gates' signs dim. A tap anywhere on a side of the city chooses that side.
- **Wall meters** (playtest 1: "a meter only, no numbers"): a small, thin one at each gate (playtest 2: "much smaller"), always all visible, so the player sees which wall will fall first.
- **Size and pace** (playtest 1: "too fast, too close", "too big"): the city is small in a wide field, creatures are small, and an attacker is in sight for long enough to choose an order and see it take effect.
- **Look:** a dense, dark jungle with the city as a small pool of warm light. Soft gradients and natural shapes, no outlines or hard lines between layers. Drawn in code, painted at the screen's own sharpness: leaves with a fold and veins, ferns, palms and layered tree crowns; a city of tiled roofs, chimneys, lit windows and paved streets round a square (playtest 1: "too low detail").
- **Frame:** its own, in the spirit of the same look: a soft green border with leaves in the corners. The top bar shows no score; the people left are in the game's own status line. For the author to confirm at the playtest.
- **Desktop keys:** arrows choose a gate, 1 to 4 give an order, L switches the light, R repairs, D sends the drone to the chosen gate, Enter starts the wave.

## 6. Sound and vibration
- **Continuous:** jungle noise that grows louder and harsher as anger rises: the only clue to it during a wave besides the creatures. Quiet and low, with no high buzz (playtest 2: "too loud and distracting"; the author took the buzz for the drone, which is silent).
- **Short:** guns, flames, siren, a wall cracking. The build added quiet cues for a wave's start and end, people lost, the power running out, orders, the light and a repair (for the author to confirm).
- **Vibration:** only when a wall breaks.

## 7. Tests
Rules only, never tuning values (`../README.md` 9.1); no fixed waits.
- **Simulation (Node):** needless kills raise anger and self-defence costs little; each weapon causes its own adaptation, which fades when unused; an order changed during a wave takes effect after the delay; a wave can end without everything being killed; the last light cannot be switched off; without power sirens and fire stop and the lights stay on; Guard never shoots and a gate works only on what comes to it; fire reaches everything close to the wall; people fight what gets in and it never leaves by itself; the drone changes nothing but what is seen; the run ends on the last wave or when nobody is left.
- **Browser:** one `@smoke` scenario with a fixed seed: the real game launches, takes an order and can finish. The others cover the best score, the taps, the layout and the fight behind a broken wall.
- **Strategy script** (`node games/deathworld/tests/strategies.mjs`; run by hand, not a test, never served): plays fixed strategies such as Kill everywhere, Guard everywhere or Siren everywhere over many seeds and reports how often each wins. No fixed strategy should always win.
  - After playtest round 2's changes (20 runs each): Kill everywhere won 30% with 2 people left on average, Guard everywhere 35% with 9, two sirens beside two Guards 85% with 50; every other fixed strategy 0%. A scripted careful player (sirens on red crowds, Guard otherwise, fire on vines that have touched a wall while no pale animal is in sight there, guns only at a broken wall) won all of them with 95 people; without that look at the pale ones before burning, 35%.
  - Killing red crowds early won none, so the spec no longer says that early killing is needed (4.6).

## 8. Playtest log
| Round | Feedback | Change | PR |
|---|---|---|---|
| 1 (2026-12-25) | "creatures are too fast, too close and are comming to the wall before i can be able to react"; "creatures are too big" | Smaller city, creatures and drone in the same field; an attacker needs about three times as long to reach the wall | #253 |
| 1 | "i didnt saw their attitude higlight nowhere" | A stronger glow, a wider lit area round a gate, dimmer lamps under it | #253 |
| 1 | "the drone is too big too"; sent somewhere, "it freezes at that point"; flies under the signs at the edge; "looks like a flower. This can be improved later" | Smaller; circles where it was sent; drawn above the signs. Its shape is postponed (`POSTPONED.md`) | #253 |
| 1 | "The city should be drawn in greater detail"; "Draw more fine jungle trees. Now they are low detail." | Both painted at the screen's sharpness, with new, finer drawing | #253 |
| 1 | "the selected gate is almost undistinguishable from the other gates" | Its whole wall lights up, the other signs dim, a tap anywhere on a side chooses it | #253 |
| 1 | "guns from the nearest gate start shooting at creatures coming to a gate with siren or lights on" | A gate's guns and fire work only on what comes to that gate | #253 |
| 1 | "it also happens that a gate with guard( shield) action to start shooting" | Guard never shoots; it makes the wall hold better | #253 |
| 1 | "Repairing a single wall per wave is unfortunate." | Every wall is half mended after a wave, and one more is repaired fully | #253 |
| 1 | "it is unclear what happens when a creature enters the city. How many people will be killed." | People come out and fight (4.10) | #253 |
| 1 | "it'd be helpful for the player to know how long a particular wall will survive" | A meter at every gate | #253 |
| 2 (2026-12-25) | "the drone sound is too loud and distracting, also its light is too faint" | The drone is silent: the sound was the jungle's high buzz, now removed, and the jungle is quieter. The drone's light is much brighter and its shape redrawn | #255 |
| 2 | "the health bars for the walls are too big. make them much smaller" | About half as long and half as thick | #255 |
| 2 | "the ballance is horrible": the siren is soon "meaningless" | Adaptation grows slowly, stops well short of all creatures, and about halves an effect | #255 |
| 2 | "The flame doesnt seem to do anything" | Fire burns everything close to the wall at once, animals too, for much power | #255 |
| 2 | "the guns are terribly weak" | More damage a shot, and armour takes less of it; anger answers with larger waves instead | #255 |
| 2 | "I dont know what the light is doing now?!" | Lights use no power; the pool of light is how far the guns shoot and moods show; the button says it | #255 |
| 2 | "make the creature highlight either thinner or like tiny glowing circle/ellipse below each one" | A small glowing ellipse below each creature | #255 |

## 9. Build plan
1. This spec.
2. **Core build**, one PR, status `beta`: everything in sections 3 to 7, with the strategy script. Built 2026-12-25.
3. **Playtest rounds**, one PR each, recorded in section 8.
4. After two playtests the scope rule lifts (`../README.md` 9.3) and the ideas in [`POSTPONED.md`](POSTPONED.md) come back to the author.

Difficulty and settings are decided only after the game passes the success test (`../README.md` 4.8).
