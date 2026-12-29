# Deadly Zone (*Deathworld*)

This folder is the game's self-contained package. General rules and the process are in [`../README.md`](../README.md); the engine contract is in [`../engine/README.md`](../engine/README.md). The words the game uses are in [`GLOSSARY.md`](GLOSSARY.md), ideas put off for later in [`POSTPONED.md`](POSTPONED.md).

| | |
|---|---|
| Book | *Deathworld*, Harry Harrison (`deathworld--harry-harrison`; Hugo finalist 1961) |
| Game | Deadly Zone (the author's title): reverse tower defence. You protect a town by steering wild creatures |
| Slug | `deathworld` |
| Status | `beta`: build step 2 of 8, the map and the town (section 10); the author looks at it next |
| Renderer | Phaser 4 (`"renderer": "phaser"`) |

This design was agreed with the author in a Q&A on 2026-12-29, starting from the author's design file on reverse tower defence. The author: "This is a new approach and game design that might be different from the old one." It takes no rules from the first version, a wave defence game, which is kept as it was, with its spec and playtest log, on the branch `archive/deadly-zone-first-version`.

You protect a town by steering wild creatures, not by shooting them. Each creature wants something. Your job is to give it a reason to go somewhere other than the town.

Points marked **(decided)** came from the author or were answered one by one. The rest was proposed by the agent and approved with the whole spec. Every number is a first guess, until the author plays.

## 1. A game

- One game is six short waves on one map. The map stays the same for the whole game, and a new game brings a new map **(decided)**.
- The town has people. Creatures that get in reduce them. At zero, the game is lost **(decided)**.
- Surviving wave six wins. The score is the number of people left.
- **Gates:** a gate takes some damage before it breaks, and half of the damage is mended between waves. Creatures get in only through a broken gate.
- The town has no guns. Your tools and the creatures themselves are the only defence.
- Aim for about 45 seconds a wave, to stay close to 5 minutes a game with preparation.

## 2. A wave

1. **Preview.** You see the next wave in full: which creatures, how many and from where. For the wave after it you get only a hint, such as "many Hunters, from the north".
2. **Prepare.** You place your tools. There is no timer.
3. **Play.** Creatures move and react. You can switch lights on and off, use siren blasts, close the barricade and move one tool.
4. **Report.** You see people lost, what each creature did and what is recharging.

A wave ends when every creature has left, died, been trapped or been shut in a dead end. Creatures that are shut in leave when the barricade goes.

## 3. The map

Creatures follow paths that meet at junctions **(decided)**. The first version uses one hand-made map **(decided)**.

- Three entry points at the edges and about 12 junctions.
- The town stands near one edge, with two gates.
- Every entry has a route to the town and a route past it to an exit.
- One or two dead ends, away from the town **(decided)**. Creatures enter one only if something draws them in.
- More routes to the town than one barricade can close.

| Terrain | Effect on creatures | Effect on tools |
|---|---|---|
| Open ground | None | Light and sound carry far |
| Forest | Hunters lose sight of prey | Blocks light |
| Meadow | Grazers stop to eat until it runs out; it regrows slowly between waves | A natural lure |
| Water | Crossed only at fords | A ford is a good place for the barricade |
| Rock | Impassable | Blocks sound |
| Soft soil | Burrowers travel under it | The barricade does not stop them |

**The hand-made map** (`sim/map.js`, built 2026-12-29; the layout is the agent's, for the author to judge on the phone):

- Ways in from the north, west and east; ways out to the southwest and southeast. Twelve junctions. The town stands near the south edge, with a north gate and a west gate.
- A river crosses the whole map between the ways in and the town, with three fords, so every route to the town uses one of them.
- Two dead ends, both north of the river: a hollow in the northwest and a gorge in the east.
- The soft soil runs from the east edge to the south edge, under the north gate and the town.
- With any one path closed, every way in still has a route to the town. The one exception is a way in's own first path: closing it shuts that way in. Whether a barricade may stand there is for the author to decide at step 5.

### Later: generated maps

The generator places the town, the entries and the paths first, then the dead ends, terrain and Guardian territory. It rejects a map if:

- an entry has no way past the town;
- doing nothing wins;
- one barricade protects the whole town;
- the waves cannot be won with light and siren alone.

You can ask for another map before the first wave.

## 4. Creatures

A creature reacts only to what it can see, hear or smell, never to who caused it **(decided)**.

| Creature | Wants | With other creatures | Danger to the town |
|---|---|---|---|
| **Grazers** (a herd moves as one) | Meadows, then the exit | Flee Hunters | A panicked herd runs along the open path, even into a gate |
| **Hunters** | Grazers | Catch one, eat and leave | With no prey to follow, they go for the town |
| **Guardians** (live on the map, **decided**) | Their territory | Attack Hunters and Grazers that enter it | Once enraged, they attack whatever is nearest, the town included |
| **Burrowers** | To cross the map under soft soil | Their tremors scare Grazers | Their route can run under a gate and weaken it |

- **Guardian against Hunter:** a Guardian beats one Hunter but is hurt, and a hurt Guardian loses the next fight. It needs one quiet wave to recover.
- **Creepers,** the spreading plants in the first design, wait until the four animals work.

## 5. Tools

| Tool | What you have | How it works |
|---|---|---|
| **Light** | Two, every wave | Placed at a junction; switched on and off at any time |
| **Siren** | One, with three blasts a wave | A blast is heard nearby, except behind rock |
| **Barricade** | One at most | Closes a path for the rest of the wave, then is gone **(decided)** |
| **Trap** | One at most | Catches the first animal that steps in, then is gone after the wave **(decided)**. It holds the animal until the wave ends, then lets it go |

- **Recharge (decided):** a used barricade or trap comes back after a few waves, each on its own clock. First guess: used in wave 2, back in wave 4.
- **Every wave must be winnable with light and siren alone,** because you will not always have the other two.
- **The player never kills directly,** as the trap only holds.
- **The barricade takes a moment to close** and shows whether the whole group is inside.

### How creatures react

Traps and barricades never make a creature aggressive towards you or the town **(decided)**.

| Creature | Light | Siren | Barricade | Trap |
|---|---|---|---|---|
| **Grazers** | Come to it | Panic and run | Look for another way | One is caught; its cries draw Hunters |
| **Hunters** | Ignore it | Back off for a moment | Look for another way | Caught |
| **Guardians** | Irritated if it shines in their territory | Enraged | Ignore it | Caught |
| **Burrowers** | Ignore it | Turn away | Pass under it | Pass under it |

A creature with no other way waits, then turns back.

## 6. State and behaviour

Every creature has three things:

- **Mood:** calm, alarmed or enraged. Sounds, lights and other creatures raise it, and time lowers it.
- **Goal:** the one thing it is heading for now.
- **Patience:** when it runs out, the creature leaves the map, so every wave ends.

It chooses its goal in a fixed order:

1. Flee from danger.
2. Fight, if enraged.
3. Follow its need: food, prey or territory.
4. Head for the exit.

A Hunter differs in one step: with no prey to follow, its need becomes the town.

- **All species share the same states:** travelling, drawn to something, fleeing, fighting, attacking the town, leaving.
- **A creature chooses again** only at a junction or when something important happens, so it does not jitter between two lures.
- **The same map, waves and actions always give the same result.** Nothing is random once a wave starts.

## 7. What you must be able to see

- Each creature's mood, by colour.
- Each creature's goal, by a thin line to it.
- How far each light and siren reaches, while you place it.
- Guardian territory, always marked.
- No more than about 10 moving units, with a herd counting as one.

**The map screen** (built 2026-12-29; the agent's choices, for the author to confirm or change):

- The whole map is always on the screen, with nothing to scroll.
- Paths are the brightest lines on the map and stay clear of trees and rocks. Orange arrows mark the ways in, pale blue arrows the ways out, and both gates glow. A dead end stops in a round clearing closed off by rocks.
- **The key** names the terrain, the ways in and out, the gates and the dead ends, with pictures cut from the map itself. It is below the map, or beside it on a wide screen. It uses the room that the tools will need from step 4 on.
- **On a phone on its side** the map lies a quarter turn round, with north to the left, so it stays large. When the preview names directions (step 4), its words must fit both ways of holding the phone.
- The frame's dark leaves come from the first version and stay until the final looks (step 8).

## 8. The six waves

This is the order for the full game. Until Guardians and Burrowers are built, all waves use Grazers and Hunters.

| Wave | New | What it asks of you |
|---|---|---|
| 1 | Grazers and one Hunter | Move the prey and the Hunter follows |
| 2 | Two entries at once | Choose which side to handle first |
| 3 | A Hunter with no prey nearby | Bring it prey, turn it away or trap it |
| 4 | A route through Guardian territory | Use the Guardian without enraging it |
| 5 | Burrowers | Use the siren without upsetting the others |
| 6 | Everything together | Use what you saved |

## 9. Ways this could fail

| Risk | Protection |
|---|---|
| It looks random | Visible moods and goals, few units, no chance during a wave |
| One plan wins every wave | Scarce tools, changing entries and mixes, Guardians that get hurt |
| Waves never end | Patience, and meadows that run out |
| You only watch | Lights, siren blasts, the barricade and one move during the wave |
| Too much to learn | One new thing per wave |
| Steering is not fun | The checkpoint at build step 4 |

## 10. Build order

1. Copy the old game to its own branch, kept as it is. Done 2026-12-29.
2. The hand-made map and the town. Built 2026-12-29.
3. Grazers and Hunters, with mood and goal visible.
4. Light, siren and simple waves. **Checkpoint: is steering creatures fun?** If not, the rules change before anything is added.
5. Barricade, trap and closing dead ends.
6. Guardians, then Burrowers.
7. The map generator and its checks.
8. Balance, difficulty, sounds and final looks.

Each step is its own pull request, and the author plays it on the phone before the next one. The app shows one game per book, so from step 2 the new game replaces the old one there, still in `beta`.

The name stays Deadly Zone until the new game has shown its character.

## 11. Postponed

Ideas put off for later are in [`POSTPONED.md`](POSTPONED.md), each with its return trigger.

## 12. How it is built

| Part | What |
|---|---|
| `sim/map.js` | The map as plain data, and the line each path follows. No drawing (`../README.md` 4.0) |
| `scenes/paint.js` | Paints the map into a canvas, once for each size of the screen |
| `scenes/map.js` | The Phaser scene: places that picture, upright or a quarter turn round |
| `scenes/text.js` | The key's words, and where on the map each picture is cut |
| `game.js` | The glue: the scene, the HTML layer with the key, the engine contract |
| `tuning.js` | Colours and the paths' width |
| `frame.css` | Frame, panels and the key's layout |

There are no sounds of its own yet, and no score: a run has no end until there are waves (step 4). A best score saved by the first version on a device still shows on the book page; step 4 decides what happens to it, when the new score arrives.

## 13. Tests

- **The map** (Node, `tests/sim/map.test.js`): the rules of section 3, such as a route to the town and a route past it from every way in, no single closed path that keeps the town safe, crossings of the river only at fords, and no path through rock.
- **Browser** (`tests/deathworld.feature`): GM-168 (`@smoke`) the map and its key reach the screen, also after a restart (a run cannot end yet, so no scenario ends one until step 4); GM-169 the phone turned on its side and back.
- Looks and colours have no tests. The author judges them.

## 14. Playtest log

| Round | Feedback | Change | PR |
|---|---|---|---|

**To check at step 2, on the phone:** is the map readable? Are the paths, the ways in and out and the two gates clear? Are the dead ends recognisable? Does the map on its side work?

## 15. Book and text

Plot moments, approved by the author on 2026-12-25 for the first version, in our own words with no names from the novel. Source: the synopsis in the Wikipedia article on the *Deathworld* series, read as a reference only.

| # | Moment |
|---|---|
| 1 | A gambler with unreliable psychic gifts goes to the deadliest settled planet. |
| 2 | The last city is losing: its people dwindle while the wildlife keeps adapting. |
| 3 | People outside the walls live safely among the same wildlife. |
| 4 | The city destroys what it believes commands the attacks, and they get worse. |
| 5 | He learns the truth: all life there unites against whatever kills without need, as it would against a natural disaster. |

The words on the start screen (`game.json`) are drafts by the agent, for the author to correct. They say that this is only the map; each build step updates them.
