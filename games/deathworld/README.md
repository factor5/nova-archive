# Deadly Zone (*Deathworld*)

This folder is the game's self-contained package. General rules and the process are in [`../README.md`](../README.md); the engine contract is in [`../engine/README.md`](../engine/README.md). The words the game uses are in [`GLOSSARY.md`](GLOSSARY.md), ideas put off for later in [`POSTPONED.md`](POSTPONED.md).

This spec was agreed with the author in a Q&A on 2026-12-25, starting from the author's own concept notes. Rules the build needed (power, guns on vines, broken gates, the drone) were settled in a second Q&A the same day, marked "(build Q&A)" below.

## 1. Overview
| | |
|---|---|
| Book | *Deathworld*, Harry Harrison (`deathworld--harry-harrison`; Hugo finalist 1961) |
| Game | Deadly Zone (the author's title): wave defence of the last city on a planet that answers violence with violence |
| Slug | `deathworld` |
| Status | `beta`: core build (section 9), the author plays it next |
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
  1. "Tap a gate to give it orders: Kill, Guard, Burn or Siren. Change them whenever you like."
  2. "Lights help your guns see, but they also draw things in."
  3. "Lit gates and your drone show moods: a red, beating glow has come to attack, a pale one has not. Tap the jungle to send the drone there."
  4. "Between waves, read the report, repair one gate and get ready."
- **Tip when the city falls:** "Tip: not everything that comes near the wall has come to attack it."

## 4. Rules
Every number is tuning (`sim/tuning.js`), a first guess until the author plays. One table there says how well each order works on each creature and trait, so "stats, effects, dependencies" can be "easily calibrated" (the author, build Q&A) without touching the rules.

### 4.1 A run
- **Six waves, 2 to 5 minutes.** Surviving the last wave wins. This length is for the playtest only; stages come later ([`POSTPONED.md`](POSTPONED.md)).
- The city starts with a number of **people**. When nobody is left, the city has fallen and the run is lost.
- **Score:** people alive at the end, so 0 if the city falls.

### 4.2 The city
The city stands in the centre, seen from above, and is attacked from all sides. It has **four gates**: top, right, bottom and left. Each gate has a wall that takes damage, one order and one light.

### 4.3 Orders
| Order | What the gate does | Price |
|---|---|---|
| **Kill** (every gate starts here) | Shoots everything in range; cuts vines slowly | Needless kills; guns cause armour |
| **Guard** | Shoots only what is attacking the wall, vines that touch it included | The wall takes some damage first |
| **Burn** | Clears vines | Power; fire causes fireproof vines |
| **Siren** | Scares creatures away; does nothing to vines | Power; sirens cause deaf creatures |

- Orders **can be changed at any time, also during an attack**, as often as the player likes. A change is free but takes a moment to take effect, so reading creatures early pays off.
- Scaring creatures off never raises anger.

### 4.4 Lights and power
- Each gate's light can be switched on or off at any time. Lights draw swarms, and predators follow the swarms, so lights move trouble from one gate to another.
- A dark gate shoots late: its guns see only what is close.
- **At least one light must stay on**; the last one cannot be switched off.
- Siren, Burn and lights share **one power supply per wave** (build Q&A; the author: "I am not sure if this power idea would work. It somehow sounds too complicated, but i can try it out", so the first playtest judges it):
  - It is full at the start of every wave. Each light uses a little all the time; Siren and Burn use more, but only while they have something to work on. Kill and Guard are free.
  - When it is gone, sirens and fire stop and all lights but one go out. That last light needs no power; switching on another gate's light then moves it there. Lights the cut switched off come back with the power after the wave (chosen by the agent for the playtest to confirm).

### 4.5 Creatures
| Creature | Habit |
|---|---|
| **Swarm** | Small animals that go towards light |
| **Predator** | Follows swarms; when calm, attacks the wall only if shot at or if its prey is there |
| **Vines** | Grow towards heat, including the city's own guns and fire: at a gate that fires or burns they grow faster |

Each creature is either an **attacker** or a **passer-by**. How many are attackers depends on anger. Attackers go straight and fast for the wall; passers-by drift, stop now and then and turn away before it.

**Mood glow** (build Q&A; replaces "by how it moves, not by a label"): a soft light under a creature shows its mood, red and beating for an attacker, pale and steady for a passer-by. It shows only near a **lit gate** or under the **drone**.

**The drone** flies round the city by itself and sheds light from above. It changes nothing but what the player can see: it draws nothing in, helps no gun and uses no power. A tap on the jungle sends it there; after a while it goes back to its round. Chosen by the agent for the playtest to confirm: one drone (the author: "one or two"; the number is tuning).

**Moods change during a wave:** a passer-by that is shot, or that is near any creature as it is killed, turns on the city.

### 4.6 Anger (hidden)
- A run **starts with high anger**, after generations of war: most creatures are attackers, so Guard alone lets the walls fall and early killing is needed.
- **Needless kills raise it**: killing a passer-by, and burning or cutting vines that have not touched a wall. A passer-by the city itself provoked still counts, until it reaches the wall. A vine that glows red is still a needless kill until it touches a wall. **Self-defence** costs little.
- Each wave without needless killing lowers it. Lower anger turns attackers into passers-by.
- Nothing on screen names or measures it during a run. Its symptoms are the waves and the sound of the jungle (section 6).

### 4.7 Adaptation (visible)
| Used | Brings |
|---|---|
| Guns | Armoured creatures |
| Fire | Fireproof vines |
| Sirens | Deaf creatures |

The trait shows in how creatures look and as one line in the report between waves. It fades when what caused it goes unused.

### 4.8 Waves
- **Before a wave**, icons at the screen edge show which creatures come and from which side, but not how many.
- **What a wave contains** follows fixed rules from anger, adaptation and what the player did. The run's seed decides only the arrival sides. No other chance.
- **A wave ends** when every creature is dead, scared off or gone. Unprovoked creatures lose interest after a while, so the player never has to kill everything. Chosen by the agent for the playtest to confirm: attackers give up too, after a longer while at the wall, so that every wave ends.
- **A broken wall** lets creatures in, and people die until the wave ends or the creatures are driven out. A broken gate can be repaired between waves. Until then its orders work at full strength (build Q&A), so switching orders can still stop some of what gets in; how much depends on the creatures.
- **Between waves:** a short report (losses, what has adapted), repair **one** gate, set orders and lights, then tap Start.

### 4.9 The final report
Shown after a win and after a loss, before the engine's game-over screen. It draws the planet's anger wave by wave, marks the needless kills, and says in one line that the planet was answering the player. After the first run the author knows the secret, so the game must stay fun without the surprise.

## 5. Controls and look
- **Touch:** tap a gate to select it; four large order buttons and the light switch are at the bottom of the screen, always in the same place. A tap on the jungle sends the drone (4.5). Portrait first, playable in landscape. On desktop the same controls work with mouse and keyboard.
- **Look:** a dense, dark jungle with the city as a small pool of warm light. Soft gradients and natural shapes, no outlines or hard lines between layers. Drawn in code.
- **Frame:** its own, in the spirit of the same look: a soft green border with leaves in the corners. The top bar shows no score; the people left are in the game's own status line. For the author to confirm at the playtest.
- **Desktop keys:** arrows choose a gate, 1 to 4 give an order, L switches the light, R repairs, D sends the drone to the chosen gate, Enter starts the wave.

## 6. Sound and vibration
- **Continuous:** jungle noise that grows louder and harsher as anger rises: the only clue to it during a wave besides the creatures.
- **Short:** guns, flames, siren, a wall cracking. The build added quiet cues for a wave's start and end, people lost, the power running out, orders, the light and a repair (for the author to confirm).
- **Vibration:** only when a wall breaks.

## 7. Tests
Rules only, never tuning values (`../README.md` 9.1); no fixed waits.
- **Simulation (Node):** needless kills raise anger and self-defence costs little; each weapon causes its own adaptation, which fades when unused; an order changed during a wave takes effect after the delay; a wave can end without everything being killed; the last light cannot be switched off; without power sirens and fire stop and one light stays; the drone changes nothing but what is seen; the run ends on the last wave or when nobody is left.
- **Browser:** one `@smoke` scenario with a fixed seed: the real game launches, takes an order and can finish.
- **Strategy script** (`node games/deathworld/tests/strategies.mjs`; run by hand, not a test, never served): plays fixed strategies such as Kill everywhere, Guard everywhere or Siren everywhere over many seeds and reports how often each wins. No fixed strategy should always win.
  - At the core build no fixed strategy won any of 20 runs. A scripted careful player (sirens on red crowds, Guard otherwise, fire on vines once they have touched a wall, never a needless kill) won all of them with about 87 people, in about 3 minutes. It reacts faster than a person, so the playtest judges the real difficulty.
  - Killing red crowds early did worse than never killing (20% won), so 4.6's "early killing is needed" does not hold yet with these numbers: a question for the playtest.

## 8. Playtest log
| Round | Feedback | Change | PR |
|---|---|---|---|

## 9. Build plan
1. This spec.
2. **Core build**, one PR, status `beta`: everything in sections 3 to 7, with the strategy script. Built 2026-12-25.
3. **Playtest rounds**, one PR each, recorded in section 8.
4. After two playtests the scope rule lifts (`../README.md` 9.3) and the ideas in [`POSTPONED.md`](POSTPONED.md) come back to the author.

Difficulty and settings are decided only after the game passes the success test (`../README.md` 4.8).
