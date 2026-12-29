# Deadly Zone (*Deathworld*)

This folder is the game's self-contained package. General rules and the process are in [`../README.md`](../README.md); the engine contract is in [`../engine/README.md`](../engine/README.md). The words the game uses are in [`GLOSSARY.md`](GLOSSARY.md), ideas put off for later in [`POSTPONED.md`](POSTPONED.md).

| | |
|---|---|
| Book | *Deathworld*, Harry Harrison (`deathworld--harry-harrison`; Hugo finalist 1961) |
| Game | Deadly Zone (the author's title): reverse tower defence. You protect a town by steering wild creatures |
| Slug | `deathworld` |
| Status | `beta`: build step 3 of 8, Grazers and Hunters on the map (section 10); the author watches them next |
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

**Grazers and Hunters as built** (`sim/creatures.js`, 2026-12-29; what the table leaves open is the agent's choice, for the author to confirm or change after watching):

- **A herd** smells meadows from some way off. It goes to the nearest one it has smelled that still has grass, eats it empty, and heads for the nearest way out when it knows of no more or its patience ends. On the way out a new meadow can still draw it. Meadows do not regrow yet; that comes with the waves (step 4).
- **A frightened herd** runs where the next stretch of path takes it farthest from the Hunters it sees, into a gate if that is the way. At a gate it stays until it is safer to come back. It never runs into a dead end or back to a way in, and it stays put at a junction with a Hunter on every path. It fears every Hunter, also one that has eaten.
- **A Hunter** follows the nearest herd it can see. When it loses sight of it, it first goes to where it last saw it, and only then on to the nearest gate. It turns back from the town, and from a gate, if it sees prey. A forest hides only prey that stands in it; trees in between hide nothing, and Grazers see Hunters in a forest.
- **A catch** takes one Grazer out of the herd. The Hunter eats it on the spot and leaves by the nearest way out.
- **At a gate** a Hunter attacks until its patience ends, then leaves. It does no damage yet: gates and people come with the waves (step 4).
- **Until there are waves,** Start brings in a fixed group: two herds and three Hunters, one after another (`tuning.js`, `GROUP`). When they have all left, the map stays empty; Restart brings them again.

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

- **All species share the same states:** travelling, drawn to something, eating, fleeing, fighting, attacking the town, leaving. (Eating was added by the agent in step 3.)
- **Moods so far:** calm and alarmed. A Hunter alarms Grazers. Prey in sight, and a gate it attacks, alarm a Hunter (the agent's choice, step 3). Enraged comes with the Guardians.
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
- **The key** names the creatures, the goal's line, the two moods, the terrain, the ways in and out, the gates and the dead ends, with pictures cut from the map itself. It is below the map, or beside it on a wide screen. It uses the room that the tools will need from step 4 on.
- **Mood** is the colour of the ring round a herd or a Hunter: pale blue is calm, red is alarmed (step 3; the agent's choice, like the next two points).
- **The goal** is a thin line in the same colour. It follows the paths the creature will take and ends in a dot at the goal. For a herd that runs, that is the next place where it chooses again.
- **A meadow** turns brown as it is eaten. A Hunter that eats has its catch in front of it.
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
3. Grazers and Hunters, with mood and goal visible. Built 2026-12-29.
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
| `sim/ways.js` | Places, distances and shortest routes along the paths |
| `sim/creatures.js` | What the creatures want and do, in fixed steps of 1/60 second |
| `scenes/paint.js` | Paints the map into a canvas, once for each size of the screen |
| `scenes/map.js` | The Phaser scene: places that picture and the creatures on it, upright or a quarter turn round |
| `scenes/creatures.js` | Paints and moves the creatures, their rings and lines, and the eaten meadows |
| `scenes/text.js` | The key's words, and where on the map each picture is cut |
| `game.js` | The glue: the creatures' time, the scene, the HTML layer with the key, the engine contract |
| `tuning.js` | Colours, sizes, how the creatures behave and the group that comes in |
| `frame.css` | Frame, panels and the key's layout |

There are no sounds of its own yet, and no score: a run has no end until there are waves (step 4). A best score saved by the first version on a device still shows on the book page; step 4 decides what happens to it, when the new score arrives.

## 13. Tests

- **The map** (Node, `tests/sim/map.test.js`): the rules of section 3, such as a route to the town and a route past it from every way in, no single closed path that keeps the town safe, crossings of the river only at fords, and no path through rock.
- **The creatures** (Node, `tests/sim/creatures.test.js`, with numbers of its own, so tuning never breaks it): herds eat and leave, take fright and calm down; Hunters chase, catch one and leave, lose prey in a forest, and go for a gate without prey; everything leaves in the end; nothing jitters; the same group always plays out the same.
- **Browser** (`tests/deathworld.feature`): GM-168 (`@smoke`) the map and its key reach the screen, also after a restart (a run cannot end yet, so no scenario ends one until step 4); GM-169 the phone turned on its side and back; GM-175 the creatures come in, a frightened herd runs, and they are drawn where the simulation has them, also on the phone's side.
- Looks and colours have no tests. The author judges them.

## 14. Playtest log

| Round | Feedback | Change | PR |
|---|---|---|---|
| Step 2, the map and the town (2026-12-29) | "Okay, it looks good. Probably later I'll request some design changes, but for now it looks promising." | None asked for yet; on to step 3 | #302 |

**To check at step 3, on the phone:** can you tell what each creature wants, and why it turns? Are calm and alarmed easy to tell apart? Do the lines help, or are they too many? Is anything too fast to follow?

## 15. Book and text

Plot moments, approved by the author on 2026-12-25 for the first version, in our own words with no names from the novel. Source: the synopsis in the Wikipedia article on the *Deathworld* series, read as a reference only.

| # | Moment |
|---|---|
| 1 | A gambler with unreliable psychic gifts goes to the deadliest settled planet. |
| 2 | The last city is losing: its people dwindle while the wildlife keeps adapting. |
| 3 | People outside the walls live safely among the same wildlife. |
| 4 | The city destroys what it believes commands the attacks, and they get worse. |
| 5 | He learns the truth: all life there unites against whatever kills without need, as it would against a natural disaster. |

The words on the start screen (`game.json`) are drafts by the agent, for the author to correct. They say that so far you only watch; each build step updates them.
