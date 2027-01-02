# Wildward (*Deathworld*)

This folder is the game's self-contained package. General rules and the process are in [`../README.md`](../README.md); the engine contract is in [`../engine/README.md`](../engine/README.md). The words the game uses are in [`GLOSSARY.md`](GLOSSARY.md), every idea, built or not, in [`IDEAS.md`](IDEAS.md).

| | |
|---|---|
| Book | *Deathworld*, Harry Harrison (`deathworld--harry-harrison`; Hugo finalist 1961) |
| Game | Wildward (the author's title, 2026-12-29; until then Deadly Zone, which is now only the name of the first version): reverse tower defence. You protect a town by steering wild creatures |
| Slug | `deathworld` |
| Status | `beta`: built in steps (sections 10 and 20): four chapters of three waves, saved after each chapter |
| Renderer | Phaser 4 (`"renderer": "phaser"`) |

This design was agreed with the author in a Q&A on 2026-12-29, starting from the author's design file on reverse tower defence. The author: "This is a new approach and game design that might be different from the old one." It takes no rules from the first version, a wave defence game, which is kept as it was, with its spec and playtest log, on the branch `archive/deadly-zone-first-version`.

You protect a town by steering wild creatures, not by shooting them. Each creature wants something. Your job is to give it a reason to go somewhere other than the town.

Points marked **(decided)** came from the author or were answered one by one. The rest was proposed by the agent and approved with the whole spec. Every number is a first guess, until the author plays.

## 1. A game

- One game is twelve waves on one map, the first four chapters of a longer story (sections 20, 30, 33 and 34); it was six until 2027-01-01, and nine and then eleven until 2027-01-02. The map stays the same for the whole game, and a new game brings a new map **(decided)**. Since section 27 the people can change two places on it: burn a forest and plant a meadow.
- The town has people. Creatures that get in reduce them. At zero, the game is lost **(decided)**.
- Surviving the last wave wins (wave twelve for now). The score is the number of people left.
- **Gates:** a gate takes some damage before it breaks, and half of the damage is mended between waves. Creatures get in only through a broken gate.
- The town has no guns at first. Your tools and the creatures themselves are the defence; since section 26 the town can choose a turret, at a price.
- Aim for about 45 seconds a wave, to stay close to 5 minutes a game with preparation.

## 2. A wave

1. **Preview.** You see the next wave in full: which creatures, how many and from where. For the wave after it you get only a hint, such as "many Hunters".
2. **Prepare.** You place your tools. There is no timer.
3. **Play.** Creatures move and react. You can switch lights on and off, use siren blasts, close the barricade and move two tools, and one more with each later group (section 22).
4. **Report.** You see people lost, what each creature did and what is recharging.

A wave ends when every creature has left, died, been trapped or been shut in a dead end. Creatures that are shut in leave when the barricade goes.

**As built** (`sim/run.js`, `tuning.js`, 2026-12-29; what the spec leaves open is the agent's choice, for the author to confirm or change after playing; every number is a first guess):

- The town starts with 20 people. A Hunter that gets in costs 5, a herd one for every two Grazers; whatever gets in is gone from the map.
- A Hunter at a gate damages it steadily. A herd pushes against a gate, each Grazer a little, only while something drives it there: a Hunter that follows it, the siren (section 18), or from wave 10 its own anger (section 33). Once a gate breaks, whoever broke it gets in, and others can follow through it for the rest of the wave. A broken gate is mended by half, like any other damage, so it stands again in the next wave.
- Between waves each meadow gets back part of its grass.
- The report says nothing about recharging: the barricade's button says when it comes back (section 29).
- The run is lost at once when nobody is left. After the last wave there is a report too, then the result.
- Played by a script with these numbers: doing nothing loses the town in wave six, and a player who tries many plans for each wave can lose nobody. A wave lasts from half a minute to a little over a minute.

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
| Water | Crossed only at bridges | A bridge is a good place for the barricade |
| Rock | Impassable | Blocks sound |
| Soft soil | Burrowers travel under it | The barricade does not stop them |

**The hand-made map** (`sim/map.js`, built 2026-12-29; the layout is the agent's, for the author to judge on the phone):

- Ways in from the north, west and east; ways out to the southwest and southeast. Twelve junctions. The town stands near the south edge, with a north gate and a west gate.
- A river crosses the whole map between the ways in and the town, with three bridges, so every route to the town uses one of them.
- Two dead ends, both north of the river: a hollow in the northwest and a gorge in the east.
- The soft soil runs from the east edge to the south edge, under the north gate and the town.
- With any one path closed, every way in still has a route to the town. The one exception is a way in's own first path: closing it shuts that way in. The barricade never stands there (section 29).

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
| **Grazers** (a herd moves as one) | Meadows, then the exit | Flee Hunters | A panicked herd runs along the open path, even to a gate |
| **Hunters** | Grazers | Catch one, eat and leave | With no prey to follow, they go for the town |
| **Guardians** (live on the map, **decided**) | Their territory | Attack Hunters and Grazers that enter it | Once enraged, they attack whatever is nearest, the town included |
| **Burrowers** | To cross the map under soft soil | Their tremors scare Grazers | Their route can run under a gate and weaken it |

- **Guardian against Hunter:** a Guardian beats one Hunter but is hurt, and a hurt Guardian loses the next fight. It needs one quiet wave to recover.
- **Creepers,** the spreading plants in the first design, wait until the four animals work.

**Grazers and Hunters as built** (`sim/creatures.js`, 2026-12-29; what the table leaves open is the agent's choice, for the author to confirm or change after watching):

- **A herd** smells meadows from some way off. It goes to the nearest one it has smelled that still has grass, eats it empty, and heads for the nearest way out when it knows of no more or its patience ends. On the way out a new meadow can still draw it. Meadows regrow a little between waves.
- **A frightened herd** runs where the next stretch of path takes it farthest from the Hunters it sees, to a gate if that is the way. At a gate that nothing drives it against, it does no harm and turns back as soon as it sees no Hunter (section 18). It never runs into a dead end or back to a way in, and it stays put at a junction with a Hunter on every path. It fears every Hunter, also one that has eaten.
- **A Hunter** follows the nearest herd it can see. When it loses sight of it, it first goes to where it last saw it, and only then on to the nearest gate. It turns back from the town, and from a gate, if it sees prey. A forest hides only prey that stands in it; trees in between hide nothing, and Grazers see Hunters in a forest.
- **A catch** takes one Grazer out of the herd. The Hunter eats it on the spot and leaves by the nearest way out.
- **At a gate** a Hunter attacks until its patience ends, then leaves, or until the gate breaks (section 2).
- The author watched these on 2026-12-29 and asked for no changes (section 14).
- **The Guardian** is built since 2027-01-01 (section 31), and so are **the Burrowers** (section 32).

## 5. Tools

| Tool | What you have | How it works |
|---|---|---|
| **Light** | Two, every wave | Placed at a junction; switched on and off at any time |
| **Siren** | One, and a second one from wave 8 (section 30), each with three blasts a wave (more by an offer, section 26) | A blast is heard nearby, except behind rock |
| **Barricade** | One at most, from wave 5 | Closes a bridge or a dead end for a while, then is gone **(decided)**; the details are in section 29 |
| **Trap** | One at most, from wave 7; the details are in section 30 | Catches the first animal that steps in, then is gone after the wave **(decided)**. It holds the animal until the wave ends, then lets it go |

- **Recharge (decided):** a used barricade or trap comes back two waves later, each on its own clock.
- **Every wave must be winnable with light and siren alone,** because you will not always have the other two.
- **The player never kills directly,** as the trap only holds.
- **The barricade takes a moment to close** and shows whether the whole group is inside (section 29: the line under the map says who is).

### How creatures react

Traps and barricades never make a creature aggressive towards you or the town **(decided)**.

| Creature | Light | Siren | Barricade | Trap |
|---|---|---|---|---|
| **Grazers** | Come to it | Panic and run | Look for another way | One is caught; its cries draw Hunters |
| **Hunters** | Ignore it | Back off for a moment | Look for another way | Caught |
| **Guardians** | Growl if it shines in their territory, then enraged | Enraged | Ignore it | Caught |
| **Burrowers** | Ignore it | Turn away | Pass under it | Pass under it |

A creature with no other way waits, then turns back.

**Light and siren as built** (`sim/run.js`, `sim/tools.js`, `sim/creatures.js`, 2026-12-29; what the table leaves open is the agent's choice, for the author to confirm or change):

- **Placing:** the siren is placed at a junction too, and a junction holds one tool. Since section 29 a light may also stand in a dead end. Before a wave tools move freely; they stay where they are from wave to wave. "Move a tool" allows two moves in each wave (section 18) and one more with a later group (section 22), also for a tool that had no place yet.
- **A light** draws every calm herd that has seen it, before any meadow, and the nearest one wins. The herd stays there until the light goes out, something frightens it or its patience ends.
- **Seen once is enough:** a herd on its way to a light keeps going when trees come between. It forgets a light that goes out or is moved.
- **Reach** is a circle. A forest blocks light, also for a herd that stands in it; a rock blocks sound. The other way round nothing is blocked.
- **The siren** works on everything it reaches at that moment. Grazers run from it for a few seconds, as from a Hunter. A Hunter forgets its prey and runs from it, then goes on; it never runs to a gate, and runs past the siren if that is the only way (section 16). Since section 23 that holds for every Hunter, also one that eats or is on its way out.
- **Off the map:** a herd or a Hunter that runs from the siren out through a way out is gone.
- **Near a gate the siren can do harm:** a herd runs to the gate if that is the way away from it, and pushes against it while the fright lasts, and a Hunter at the gate comes back once it has calmed down.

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

- **All species share the same states:** travelling, drawn to something, eating, fleeing, fighting, attacking the town, leaving, waiting when the barricade shuts them in (section 29), and sniffing, a Hunter at a trap with a Grazer in it (section 30). The Guardian is no part of a wave and has states of its own (section 31), and so have the Burrowers, which walk on no path: digging, digging at the gate, driven back, leaving (section 32). (Eating was added by the agent in step 3.)
- **Moods so far:** calm and alarmed. A Hunter alarms Grazers. Prey in sight, and a gate it attacks, alarm a Hunter (the agent's choice, step 3). Only the Guardian can be enraged (section 31).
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
- **The look** (section 17) changes from wave to wave: the land darkens, and the town, its bridges and its tools grow.
- Paths are the brightest lines on the map and stay clear of trees and rocks. Orange arrows mark the ways in, pale blue arrows the ways out, and both gates glow. A dead end stops in a round clearing closed off by rocks.
- **The key** names the creatures, the goal's line, the moods, the terrain, the ways in and out, the gates and the dead ends, with pictures cut from the map itself. Since step 4 the button **Key** opens it over the map; a wave waits while it is open.
- **Mood** is the colour of the ring round a herd or a Hunter: pale blue is calm, red is alarmed, and from wave 10 yellow is afraid and red is angry (section 33) (step 3; the agent's choice, like the next two points).
- **Patience** (section 16) is how much of that ring is left: it runs down like a clock from the top of the screen. A creature that is leaving has only a thin ring.
- **Signs** (section 16) are small cartoon marks beside a creature's head for two seconds when it changes its mind: puffs of breath, it is out of patience; a yellow !, it saw prey, or heard the cries from the trap (section 30); red dashes, it heard the siren; lightning, an electric gate gave it a shock (section 27). From wave 10 a red knot stands there for as long as the creature is angry (section 33). A Hunter that sees its herd again while it is still on its trail shows no new mark; one that had turned to the town again does.
- **A herd at a light** stands round the lamp with its heads towards it, and grows restless in the last seconds of its patience.
- **The Guardian** (section 31) has trampled ground with claw marks round it and an amber line round that, broken while it is hurt. A red arc on that line grows while a light annoys it. Its marks are two zigzags for the growl and a red cross for rage.
- **A Burrower** (section 32) is a mound of earth with smaller ones behind it, and at the gate its head comes out. Amber rings run out from it as far as herds feel the ground shake. In the preview it stands where the soft soil meets the edge of the map, and the key names it in the waves that have one.
- **Sam** (section 33) stands beside the north gate from wave 7 and turns towards the nearest animal, but not to the Guardian while it is quiet. The key names him from then on.
- **The goal** is a thin line in the same colour, also for the Guardian when it goes for something and for a Burrower under the soil. It follows the paths the creature will take and ends in a dot at the goal. For a herd that runs, that is the next place where it chooses again.
- **A meadow** turns brown as it is eaten. A Hunter that eats has its catch in front of it.
- **On a phone on its side** the map lies a quarter turn round, with north to the left, so it stays large. The preview stands at the ways in on the map, so it fits both ways of holding the phone.
- **The panel** (step 4; the agent's choice, like the points below) is below the map, or beside it on a wide screen: the wave, the people, the speed button and **Key**, one or two lines of text, the tools in one row, and one large button. It keeps its size, so the map never moves.
- **Preview** (section 16): each way in that is used shows pictures and numbers of who comes from there, with a paler row for each later group. During the wave each stays there until it has come in, and the ways in of a later group blink shortly before it comes (sections 22 and 23). The text gives only the hint for the wave after and what a tap does with the chosen tool.
- **The speed button** (section 16; its place beside **Key** is the agent's choice) lights up while it is held and everything runs at double speed; on a keyboard, Space or Enter holds it.
- **How to play** (section 16) has a picture beside each line, painted with the game's own drawing (`scenes/howto.js`).
- **Placing:** tap a tool, then a dashed ring: a junction, for a light also a dead end, and for the barricade a bridge or the mouth of a dead end. The chosen tool shows its circle, as does the one just put down, and the paths it really reaches are bright. A tap on the chosen light switches it.
- **Dragging** (the author chose it on 2026-12-29, after playing step 4) moves a tool: hold it, on the map or on its button, and let it go on a dashed ring. While it is held the wave stands still (section 21); near a free ring it snaps there and shows its reach. Let go anywhere else, nothing changes. Before a wave this works as often as wanted, during a wave twice, and once more with a later group (section 22), the same moves as the button "Move a tool", which stays for those who prefer tapping.
- **During a wave** a tap on a tool, on its button or on the map, switches a light or sounds the siren at once. The paths a burning light reaches glow faintly, and a ring runs out from the siren. The text tells of a catch, a broken gate and people lost.
- **A damaged gate** has a ring that shows what is left of it, red below half; a broken one has a red cross. While it is attacked, it flashes.
- **The report** shows a picture of each creature of the wave and says what it did. From wave 7 Sam says one sentence below it, which stays in sight while a long report scrolls.
- **The frame** (section 19) has a plant and an animal in its top corners and takes its colours from the land; they grow darker with it.

## 8. The waves

The table is the first plan of 2026-12-29, for a game of six waves; since then the story has chapters (section 20), waves 7 to 9 (section 30), waves 10 and 11 (section 33), and wave 12 with the giant (section 34). All waves use Grazers and Hunters, from wave 6 a Guardian lives on the map (section 31), and waves 9, 11 and 12 have two Burrowers (section 32) (`tuning.js`, `CHAPTERS`; the agent's first guess). Waves 1 to 3 were built after the table, but section 21 changed the first two, and wave 4: in wave 1 a Hunter comes late, on the herd's own trail, and in wave 2 two herds and two Hunters. In wave 3 there is a herd on the map, only far from one of the Hunters. Waves 4 to 9 use Hunters and herds from two or three ways in; of waves 4 to 6, wave 5 has the most Hunters for each herd and wave 6 the most creatures; of waves 7 to 9, wave 9 has the most. Since section 22 they have a second group, and waves 10 to 12 have a third.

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
| You only watch | Lights, siren blasts, the barricade and a few moves during the wave |
| Too much to learn | One new thing per wave |
| Steering is not fun | The checkpoint at build step 4 |

## 10. Build order

1. Copy the old game to its own branch, kept as it is. Done 2026-12-29.
2. The hand-made map and the town. Built 2026-12-29.
3. Grazers and Hunters, with mood and goal visible. Built 2026-12-29.
4. Light, siren and simple waves. Built 2026-12-29. **Checkpoint: is steering creatures fun?** Passed 2026-12-29.
5. Barricade, trap and closing dead ends.
6. Guardians, then Burrowers.
7. The map generator and its checks.
8. Balance, difficulty, sounds and final looks.

Each step is its own pull request, and the author plays it on the phone before the next one. The app shows one game per book, so from step 2 the new game replaces the old one there, still in `beta`.

The checkpoint after step 4 was passed on 2026-12-29 (section 14), and the new game got its own name, Wildward, the same day. The folder and the slug stay `deathworld`, after the book, so saved scores and settings are kept.

## 11. Ideas

Every idea, numbered and in groups, is in [`IDEAS.md`](IDEAS.md): which are done, planned, open, postponed (with return triggers), not recommended or dropped.

## 12. How it is built

| Part | What |
|---|---|
| `sim/map.js` | The map as plain data, and the line each path follows. No drawing (`../README.md` 4.0) |
| `sim/ways.js` | Places, distances and shortest routes along the paths, also with places shut |
| `sim/creatures.js` | What the creatures want and do, and what they do to the gates, in fixed steps of 1/60 second |
| `sim/guardian.js` | The Guardian: when it fights, growls, rages, yields and rests (section 31) |
| `sim/burrowers.js` | The Burrowers: how they dig along the soft soil and at the gate, and what the siren does to them (section 32) |
| `sim/anger.js` | The red waves: whom they reach, how long it is angry, and what a creature shows (section 33) |
| `sim/giant.js` | The giant: its walk, what it treads on, the gate, and its way back (section 34) |
| `sim/peace.js` | The turn: the calm wave, and what an animal does that it has reached (section 34) |
| `sim/sam.js` | What Sam saw in a wave, which decides what he says (section 33) |
| `sim/tools.js` | How far a light and the siren reach, and what blocks them |
| `sim/run.js` | One run: the waves, the people, the player's tools, and when the turn is offered, taken or missed |
| `sim/story.js` | The chapters: where each starts and ends, the people it starts with, and what is saved |
| `sim/offers.js` | What the town picks between waves, the harm it does, and what both change in a wave (section 26) |
| `scenes/paint.js` | Paints the land into a canvas, for each size of the screen and each look |
| `scenes/built.js` | Paints what people have built: the town, the bridges and the tools, in three ages |
| `scenes/map.js` | The Phaser scene: places that picture, the tools and the creatures on it, upright or a quarter turn round |
| `scenes/creatures.js` | Paints and moves the creatures, their rings and lines, and the eaten meadows |
| `scenes/guardian.js` | Paints and moves the Guardian, its marks and its place |
| `scenes/burrower.js` | Paints and moves the Burrowers: the mounds, the shaking ground, the head at the gate |
| `scenes/giant.js` | Paints and moves the giant, its shadow before it comes, and the calm wave |
| `scenes/sam.js` | Paints Sam: his picture on the cards and in the report, and himself on the map |
| `scenes/tools.js` | Draws the lights, the sirens, what they reach, the barricade and its time, the trap and its cries, the turret and its shots, the electric gate, the red waves, and damaged gates |
| `scenes/panel.js` | The HTML: the panel, the places to tap on the map, the preview's labels, the report and the key |
| `scenes/cards.js` | The story's cards over the map: the diary's pages, the offers, the hints |
| `scenes/menu.js` | What the start screen offers: going on, a new game, a chapter (section 28) |
| `scenes/diary.js` | The diary's words: a page before each wave and at the end of each chapter (section 24), what Sam says after a wave, and the words of the offers |
| `scenes/howto.js` | The pictures in How to play and on those cards |
| `scenes/frame.js` | The frame's plant, animal and colours, in the mood of each wave |
| `scenes/text.js` | The words of the preview, the news, the report, the hints and the key, and where on the map each of the key's pictures is cut |
| `game.js` | The glue: the run's time, the scene, the HTML, the engine contract |
| `tuning.js` | Colours, sizes, the look of each wave (`LOOKS`) and its frame (`FRAME`), how the creatures and tools behave, which wave brings each tool (`TOOLS`), the Guardian (`GUARDIAN`), Sam (`SAM`) and the red waves (`FEELINGS`), the chapters with their waves (`CHAPTERS`), and the offers with the Hunters that harm brings (`OFFERS`) |
| `frame.css` | Frame, panels and the layout of the HTML |

There are no sounds of its own yet, the siren included (step 8).

**The best score starts fresh (decided 2026-12-29):** one saved by the first version on a device is ignored. `"edition"` in `game.json` (2, and since the chapters 3) gives the new game its own place for it (`js/games.js`); the old number stays on the device, unused.

## 13. Tests

- **The map** (Node, `tests/sim/map.test.js`): the rules of section 3, such as a route to the town and a route past it from every way in, no single closed path that keeps the town safe, crossings of the river only at bridges, and no path through rock.
- **The creatures** (Node, `tests/sim/creatures.test.js`, with numbers of its own, so tuning never breaks it): herds eat and leave, take fright and calm down; Hunters chase, catch one and leave, lose prey in a forest, and go for a gate without prey; everything leaves in the end; nothing jitters; the same group always plays out the same.
- **The tools, the gates and the waves** (Node, `tests/sim/run.test.js`, also with numbers of its own): the phases of a run, herds come to lights and leave them, what blocks light and sound, the siren's blasts, a Hunter that lets go of a gate and runs past the siren, the reasons a creature shows, the moves in a wave, a herd that pushes against a gate only when driven, gates break and are mended by half, people are lost, meadows regrow, every wave ends, and the same actions always play out the same.
- **The barricade** (Node, in `map.test.js` and `run.test.js`): its spots never shut a way in, a Hunter goes round it, it opens again and comes back later, a herd in a dead end is safe behind it, what is shut in waits and then leaves, and every wave still ends wherever and whenever it closes.
- **The trap and the second siren** (Node, `run.test.js`): what the trap catches and holds, when it comes back, how long its cries hold up a Hunter, each siren sounds with its own blasts, and every wave still ends wherever the trap stands.
- **The Guardian** (Node, `tests/sim/guardian.test.js`, with numbers of its own): the first and the second Hunter, a quiet wave, herds that run and go round it, light, siren, what it attacks and how its rage ends, the trap, and every wave still ends.
- **The Burrowers** (Node, `tests/sim/burrowers.test.js`, with numbers of its own): the way along the soft soil, what digging does to the gate, the first and the second blast, herds that run from it, and every wave still ends.
- **The red waves** (Node, `tests/sim/anger.test.js`, with numbers of its own): whom a blast makes angry and for how long, what an angry Hunter, herd and Burrower do at a gate, which tools send red waves, what each creature shows before and after they begin, and every wave still ends.
- **The giant and the turn** (Node, `tests/sim/giant.test.js`, with numbers of its own): nothing stops it, who runs from it, when the turn is offered, nobody is lost and everything leaves afterwards, and the way back from the dark ending leads to exactly the same moment.
- **Sam** (Node, `tests/sim/sam.test.js`, with numbers of its own; `map.test.js`): what he saw in a wave, which of several things comes first, a sentence for each, and that he stands on no path.
- **The chapters** (Node, `tests/sim/story.test.js`, with numbers of its own): where chapters end, how many people start each, what finishing one again replaces, saved data that makes no sense, a finished chapter that has got one more wave, a chapter starts with whole gates and the tools it has by then, whether people were lost before a chapter, every tool has a hint, and the diary has a page for every wave and every chapter's end.
- **The groups of a wave** (Node, `tests/sim/groups.test.js`, with numbers of its own): the order of the groups, what is still to come, when a later group is announced, and the moves it brings.
- **The offers** (Node, `tests/sim/offers.test.js`, with numbers of its own): a wave waits for the pick, what each offer does and for how long, when harm counts and how many Hunters it brings, whom a turret shoots, what an electric gate does, a burnt forest, a new meadow, mended gates, and what is saved and forgotten.
- **The words** (Node, `tests/sim/text.test.js`): the preview, the hint, the news and the report without compass names, and a picture for every line of How to play.
- **Browser** (`tests/deathworld.feature`): GM-168 (`@smoke`) the map, the panel and the key reach the screen, also after a restart; GM-176 (`@smoke`) a light placed by tapping draws the herd and lets it go; GM-177 the siren's blasts and the two moves; GM-180 moving a tool by dragging it; GM-181 the speed button, only while it is held; GM-182 the pictures in How to play; GM-183 the town, the land, the tools and the frame change their look after a wave, and a new run starts with the first; GM-184 a test run that starts at a later wave, without the saved chapters; GM-185 the diary's pages and the hints behind them, tools one after another, a stop after a chapter and going on later; GM-186 choosing a finished chapter on the start screen, which says what that replaces; GM-193 a forest that the town burns is black on the map; GM-192 an offer between two waves, whose help and harm are still there after a break; GM-191 a new game beside a saved one; GM-204 the barricade's places, a herd shut in a dead end, and a barricade that is used up; GM-206 a Grazer in the trap, a Hunter that sniffs at it, and the second siren; GM-209 the Guardian chases off a Hunter and is hurt, also in the report; GM-210 it growls at a light, calms down when that goes out, and the siren enrages it; GM-212 a Burrower is announced, digs at the gate and is in the report; GM-213 the siren drives it back and then away; GM-214 Sam beside the gate and what he says after a wave; GM-215 his picture in the diary, from the page on which he arrives; GM-217 the siren's red wave makes a herd angry, and the key tells fear from anger; GM-219 the giant breaks the gate, the weapons go down, and everything leaves; GM-220 the dark ending, and back to the moment of the turn; GM-194 the phone's back button, one step at a time; GM-195 from the pause to the start screen, with a question only if something would be lost; GM-187 a lost chapter starts again with its people; GM-190 the start screen is the diary's first page for a new player only, and its last page comes before the result; GM-188 the game waits while a tool is moved; GM-189 a second group stays announced at its way in until it has come; GM-178 a won run ends with its people as a new best score, whatever the first version had; GM-179 a lost run; GM-169 the phone turned on its side and back; GM-175 the creatures come in, a frightened herd runs, and they are drawn where the simulation has them, also on the phone's side.
- What the looks and colours are has no tests, only that they change. The author judges them.

## 14. Playtest log

| Round | Feedback | Change | PR |
|---|---|---|---|
| Step 2, the map and the town (2026-12-29) | "Okay, it looks good. Probably later I'll request some design changes, but for now it looks promising." | None asked for yet; on to step 3 | #302 |
| Step 3, Grazers and Hunters (2026-12-29) | "It looks funny, and it's definitely obvious what each creature wants and why it turns. I like it." | None asked for; on to step 4 | #304 |
| Step 4, light, siren and waves: the checkpoint (2026-12-29) | "It is fun to be played. It will need some adjustments, but I like it. I'll need to get used to the controls and how to move the tools after the wave started. But yeah, I survived with few people lost in the town." | The game gets its own name (#306); a tool can be dragged to another junction. Other adjustments are still to be named | #305 |
| Step 4 again, with dragging (2026-12-29) | "I played the game again, and it feels pretty nice. It has a potential for improvements. I think when we introduce different maps, routes, animals, we will introduce a huge variety of options and replayability." | The author asked for a list of ideas: `IDEAS.md` | #307 |
| Notes after the same playtest (2026-12-29) | The drawn look is good but needs "much more details and animations"; wants a help section, a difficulty setting, cannons or turrets at the gates, a speed button, no compass names; a Hunter "freezes" when the siren sounds near the town; not clear why Grazers sit on a light and leave, or why a creature stops attacking a gate | In `IDEAS.md`, "The author's wishes"; the first of them became section 16 (rows below) | #307 |
| Clear rules, part 1: siren, patience, marks (2026-12-29) | Of the round icons, before the merge: "i dont like these icons". After playing with the marks: "looks good" | Small cartoon marks in place of the icons; on to part 2 | #309 |
| Clear rules, part 2: speed, help, no names (2026-12-30) | "I think that the speed key should be working only while I am pressing it." | The button works only while it is held | #310 |
| The new look (2026-12-30) | "I think that the ballance is a bit against the player at the moment. With 1 siren and just one movement diring the wave leaves the player with no options to defend the town in the later waves." Of herds at a gate: "this thing with the herd was strange to me at first, why would they attack the door when nothing pushes or scares them?!" | Section 18: herds push only when driven, and half as hard; two moves a wave | #321 |
| The frame (2026-12-30) | "yes, the change is noticable and understandable" | None asked for; on to chapters and saving, section 20 | #324 |
| Chapters and saving (2026-12-30) | "moving tools around should be easier during a wave"; "starting with a single light is not ok IMO"; "i want to see some example strategies in practice, because i think that i just do something wrong." | Three recorded strategies; section 21: the game waits while a tool is moved, two lights from the start, waves 1, 2 and 4 ask for the tools, two tricks in How to play | #325 |
| Easier moves and a better start (2026-12-31) | "i have played it. It works for now. It is a process this ballance optimisation." | On to longer waves, section 22 | #326 |
| Longer waves (2026-12-31) | "remove this "later" from the queue"; "it should be visible what and from where will come even after the wave started"; "I have put the siren next to the left exit. Two hunters approached and I blasted the siren, but they didn't react." Of Hunters that have eaten: "it's not I would expect it from the hunters […] I also can have missed it" | Section 23: no word "later", the ways in show what is still to come during the wave, and every Hunter that hears the siren runs | #327 |
| The diary (2026-12-31) | Of the first message of a new game, "The town still stands", after choosing wave 1: "the message which is displayed is very confusing" | Section 25: plain messages at the start; **Start at wave** has an **Off**, and 1 really starts at wave 1 | #329 |
| Messages at the start (2026-12-31) | Of the plan for step 5: "plan 5 is ok, go ahead" | Section 26, part 1: an offer between waves, harm, four offers | #331 |
| Offers, part 1 (2026-12-31) | "what does the turrets do now?" Of the plan for part 2: "all yes, go ahead" | Section 27: four more offers, the turret at the gate that is attacked first | #332 |
| Messages at the start, again (2027-01-01) | "I return to the game next day and want to start a new game, i see only the Start option in the beginning"; "the resume old game option is hidden one step further than expected"; "the lack of option to get back to the start screen"; "The pause -> back sequence throws me away from the game". Of the sketch: "the diary text on the first screen is also confusing […] Otherwise the navigation looks ok this way" | Section 28: every choice on the start screen, and one step back at a time | #331 |
| The barricade and the plan for chapter 3 (2027-01-01) | No notes on how the barricade plays yet. Of chapter 3: "go ahead"; "the newcommer name is Sam Strong" | Section 30: waves 7 to 9, the trap, the second siren | #342 |
| Chapter 3 and the plan for the Guardian (2027-01-01) | No notes on how chapter 3 plays yet. "Sam is short from Samuel, so he is a man". Of the Guardian: "I like A"; "I want to ask if you didnt forget that at some point the map should start to change, either generated or prebuilt versions"; "all yes, go ahead" | The diary says "he" (#345); section 31: the Guardian, and new maps as step 12 of the plan | #344 |
| The Guardian and the plan for the Burrowers (2027-01-01) | No notes on how the Guardian plays yet. Of the Burrowers: "Go with look B. All yes" | Section 32: two Burrowers in wave 9 | #348 |
| The Burrowers and the plan for Sam (2027-01-02) | No notes on how the Burrowers play yet. Of Sam and the feelings: "yes all, go with option B" | Section 33, part 1: Sam in chapter 3 | #352 |
| Sam (2027-01-02) | No notes on how Sam plays yet | Section 33, part 2: the red waves, waves 10 and 11 | #353 |
| The red waves and the plan for the giant (2027-01-02) | No notes on how the red waves play yet. Of the plan for the giant: "go ahead" | Section 34: the giant, the turn, wave 12 | #355 |

## 15. Book and text

Plot moments, approved by the author on 2026-12-25 for the first version, in our own words with no names from the novel. Source: the synopsis in the Wikipedia article on the *Deathworld* series, read as a reference only.

| # | Moment |
|---|---|
| 1 | A gambler with unreliable psychic gifts goes to the deadliest settled planet. |
| 2 | The last city is losing: its people dwindle while the wildlife keeps adapting. |
| 3 | People outside the walls live safely among the same wildlife. |
| 4 | The city destroys what it believes commands the attacks, and they get worse. |
| 5 | He learns the truth: all life there unites against whatever kills without need, as it would against a natural disaster. |

The new game doesn't use these moments: its story is its own (section 24). The words in How to play (`game.json`) are drafts by the agent, for the author to correct.

## 16. Clear rules: decisions of 2026-12-29

From a Q&A with the author after the second playtest. The author: "it is also not clear to me when a creature that currently attacks a gate stops doing that and moves away", and of the siren near the town: "the hunter just stops". Both parts are built (the author approved the plan of part 1 the same day, with the thin ring, and saw the words of How to play while part 2 was built). Every number is a first guess.

**Part 1, the creatures**

- **The siren near a gate:** a Hunter that hears the siren always runs, back the way it came and past the siren if that is the only way. It never stands still because of it, and still never runs to a gate.
- **A Hunter that attacks a gate** lets go of it at once when it hears the siren, and runs in the same way.
- **Several blasts** work equally well on the same Hunter. If the siren turns out too strong when the author plays, each further blast will work for a shorter time.
- **A herd at a light** stays as long as today, until the light goes out, something frightens it or its patience ends. Now it can be seen: the herd stands round the lamp and grazes, and grows restless before it leaves. A shorter stay at each light was turned down for now, because it would make lights much weaker and change every wave.
- **Patience** shows the whole time on every creature: the ring round it runs down like a clock. Its colour is still the mood.
- **Why a creature changes its mind:** a small sign by it for about two seconds, when it is out of patience, saw prey or heard the siren. No text for it under the map. The first signs, round icons of a yawn, an eye and an ear, were too big and not in the game's style ("i dont like these icons"); from three sketches the author chose small cartoon marks by the head ("actually i like the cartoon marks"). Turned down: showing it only with the body, or only with the ring and the line.

**Part 2, the interface**

- **A speed button:** everything in a wave runs at double speed for as long as the button is held, and the wave plays out the same. First built to stay on until tapped again; changed after playing (the author, 2026-12-30: "the speed key should be working only while I am pressing it").
- **How to play:** a button on the start and pause screens, as in Spice Run (`../engine/README.md`, How to play). It explains the animals, the tools, the gates, patience and the signs, with pictures. The start screen keeps two or three lines (since section 24 it is the diary's first page). **Key** stays as the quick look during play.
- **No compass names:** a way in shows only the pictures and numbers of who comes. The report shows each creature's picture. A gate under attack flashes on the map and is not named. The hint for the wave after says what comes, not from where.

Two pull requests, one for each part; the author plays each on the phone.

## 17. The look: decisions of 2026-12-30

From a Q&A with the author. The author: "the town looks like some medieval fortress. While the genre of the book is science fiction"; "I have always imagined the planet and the town more darker and fearsome"; and the story: "in the beginning the planet is bright and peaceful", then "everything becomes darker with time" as the town grows. This step changes only what the six waves look like, no rule. The author chose the steel stronghold from three sketches and approved the plan with "looks good. Dont forget the bridges and everything human made on the map should look follow the town progression too. This includes the tools like lights, the siren, etc. They can look like a real thing and not just a mark on a crossroad."

- **The land** is bright in wave 1 and darker in every wave, to purple forests, teal meadows and blood-red soil in wave 6. Paths and creatures must stay easy to see, so Hunters are painted paler as the land darkens.
- **The town** starts as a landed ship with two modules inside a ring of posts, and is a steel stronghold with a full wall, towers and a landing pad in wave 6.
- **What people have built** comes in three ages, two waves each:

| Age | Waves | Light | Siren | Bridges | Gates |
|---|---|---|---|---|---|
| What came with the ship | 1, 2 | Field lamp on three legs | One horn on three legs | Floating panels | Two beams |
| Steel | 3, 4 | Lamp post | Post with two horns | Steel deck | Bars |
| Stronghold | 5, 6 | Searchlight tower | Tower with two horns and a red beacon | Armoured deck with lights | Heavy bars |

- **The change** comes when a wave is over: the old picture fades into the new one while the report is read. The tools and the pictures on their buttons change at once.
- **A tool stands upright** on the screen, however the map lies, and is a little larger than the round marks were.
- **How to play** and the key show the town, the tools and the Hunter as they look at that moment.
- The river is crossed by bridges, the author's word; until now they were fords with stepping stones. The code still says ford.
- **Left out on purpose:** burnt forests and turrets, because a forest hides herds and blocks light, and a turret that never shoots would mislead; they come when they do something. The bright ending waits for the last chapter, so the land stays dark after wave 6. (Turrets came with section 26, burnt forests with section 27.)

**For testing: Start at wave** (the author, 2026-12-30: "add some option to skip waves ahead for testing purposes") is a playtest setting (`../README.md` 4.8): with **Playtest tools in games** on, on the About page, Settings offers every wave for the next run, with all people and whole gates. Such a run saves no best score. A game with more waves needs more choices in `game.json`.

The colours, what stands where, and the length of the fade are first guesses.

## 18. Fairer later waves: decisions of 2026-12-30

From a Q&A with the author after the playtest of the new look (section 14). Simulated games showed that in waves 4 and 6 frightened herds did most of the damage to the gates, that no tool could stop them, and that more siren blasts changed nothing.

- **Herds at a gate** (the author's rule): "the herd should attack the gate only if the hunter follows them or the siren blasts behind them. Otherwise, the herd reaching the town can just turn back and leave." So a herd pushes only while a Hunter follows it or the siren's fright lasts. Otherwise it leaves the gate alone and turns back as soon as it sees no Hunter; a Hunter that is near but follows somebody else, or has eaten, still frightens it.
- **A driven herd pushes half as hard** as before.
- **Two moves in a wave** instead of one.
- **Not now:** a second siren. It waits for the five chapters, as one of the new tools (the wayfinder map [Wildward in five chapters](https://github.com/factor5/nova-archive/issues/313)).

In the simulated games herds now hardly ever harm a gate, and careful play loses almost nobody. Whether that is too easy, the author's next playtest decides.

## 19. The frame follows the planet's mood: decisions of 2026-12-30

From a Q&A with the author, for the first of the five chapters' steps that is built. The author: "i feel that the frame look can contribute to the overall feeling too"; of two sketches, steel that covers the leaves or leaves that change with the land, the author chose the second, because the map already shows the town growing and the frame can be the voice of the planet.

- **A plant in the top left corner and an animal in the top right one:** "some stylized vegetation on one side and an animal on the other, where initially they look cool and peacefull then darker and scary". They have three moods, two waves each in today's six:

| Mood | Waves | Plant | Animal |
|---|---|---|---|
| Peaceful | 1, 2 | Green leaves, a pink flower | A friendly beast with a flower in its mouth |
| Wary | 3, 4 | Dry leaves, a withered flower | The same beast, frowning, with longer horns |
| Furious | 5, 6 | Thorns, a red mouth with teeth | Purple, with great horns and an open mouth |

- **The frame's colour** changes a little in every wave with the land: green, dry brown, dark purple and red.
- **The change** comes with the land's and the town's, when a wave is over, and takes as long.
- **The bottom corners** have only small leaves or thorns. Nothing covers a path, a number or a button. On a phone on its side both are smaller, and the panel's first row leaves it its place.
- **Nothing moves yet, and the drawing is for now.** The author: "the animal and the plant look too funny at first, they fit at this phase, but later we will do a redesign with much more details".

## 20. Chapters and saving: decisions of 2026-12-30

From the wayfinder map [Wildward in five chapters](https://github.com/factor5/nova-archive/issues/313) and a plan the author approved with "yes all, go ahead". This is the third of its build steps. The story will have five chapters of three waves; for now it ends after wave 12, the last of chapter 4 (section 34).

- **Today's six waves become two chapters:** Arrival (waves 1 to 3) and Steel (waves 4 to 6).
- **Tools come one at a time:** one light in wave 1, the siren in wave 2, the second light in wave 3 (since section 21 both lights are there from the start). A small card with a picture shows each new thing before its wave, and it stays in How to play (since section 24 it is a hint behind a button on the diary's page).
- **After a chapter** a short screen says how many people are left and how many arrive, and offers the next chapter or a stop. The game is saved there, on the device.
- **When the game is opened again** the player goes on where they stopped, or goes back to a finished chapter. The game says first what that would replace (since section 28 on the start screen).
- **Losing everybody:** the chapter starts again with what the player had then.
- **People:** 20 at the start, and 5 more arrive with each chapter. If fewer than 10 would be there, enough arrive to make 10.
- **The look:** all six looks stay in these six waves for now, and are spread when chapters 3 and 4 come (done for chapter 3, section 30).
- **Waves 1 to 3** may be changed only to make them easier, if test runs show that they are too hard with fewer tools (section 21 made one exception).
- **The best score** starts fresh (`edition` 3). It counts the people left at the end of the last chapter, until gentleness joins it.

**As built** (the agent's choices, for the author to confirm or change):

- A new chapter starts with whole gates, full meadows and all tools back in the player's hands, whether the player goes straight on or comes back another day.
- A chapter is saved as soon as its last wave is over, so closing the game during the report loses nothing. Only the last chapter is saved together with its score, by **See the result**. Closing it in the middle of a chapter means playing that chapter from its start.
- After a lost chapter, **Play again** goes straight into it. (Since section 28 both buttons say **Start chapter 2 again** and do the same.)
- The start of a chapter that does not exist yet is saved too, so when the third one comes, whoever has finished the second goes on from there.
- Every card's main answer is the large button under the map; other answers are on the card.
- A run with **Start at wave** (also at 1, since section 25; **Off** is the normal game) is offered no saved chapter, starts with 20 people and saves nothing.

Test runs by a script, with every place for the tools: with one light, 11 of 12 places lose nobody in wave 1; with a light and the siren, about 6 of 7 lose nobody in wave 2; in wave 3 a siren near the right gate saves everybody in about 3 of 4. So the first waves were left as they were, until section 21 changed them.

## 21. Easier moves and a better start: decisions of 2026-12-31

From the author's notes after playing the chapters (section 14). Test runs showed that waves 1, 2 and 4 were survived with no tool placed at all, so the lights had nothing to do there. The author agreed to four changes with "ok, do it".

- **The game stands still while a tool is moved** during a wave: while it is dragged, and while the player chooses with **Move a tool**. Pausing puts a tool in the hand back where it was. Two moves a wave stay for now, because the longer waves will add one with each group.
- **Two lights in wave 1, the siren in wave 2.** Wave 3 brings no new tool; its card explains the Hunter that finds no herd.
- **Waves 1, 2 and 4 give the tools a job:** whoever does nothing loses a few people, and most sensible places for the lights save everybody. This is an exception, agreed by the author, to the rule that the first waves only get easier.
- **Two tricks in How to play,** with pictures: feed the Hunters, and take the siren to the gate that is attacked.

**As built:** the new waves were picked from hundreds of test runs that placed the lights everywhere and left them there. In waves 1, 2 and 4 doing nothing costs 5 people. Nobody is lost with about 7 of 10 pairs of places in wave 1, 8 or 9 of 10 in wave 2 and 9 of 10 in wave 4, without the siren; with a siren that follows the attacks, in every run of wave 2. In wave 1 the Hunter comes after about 23 seconds, so the herd must still be there: a light near the way in, or on the way to a meadow, holds it.

## 22. Longer waves: decisions of 2026-12-31

From the wayfinder ticket "How long is a wave" (#322; the author: "have more lengthier waves, like after some time, more creatures can come") and a plan the author approved with "Go ahead with the build". This is the fourth of the five chapters' build steps.

- **Waves 4, 5 and 6 have a second group** that comes while the first is still on the map. Chapter 1 stays with one group a wave; three groups wait for chapter 4.
- **It always comes about 30 seconds after the start,** so the player can plan for it and learn it.
- **The preview** shows both groups, the second marked "later" (changed in section 23). Its ways in blink shortly before it comes.
- **One more move** when the second group arrives.
- **Still three siren blasts** for the whole wave, so some have to be saved.
- **How hard:** whoever uses both tricks of section 21 loses few people or nobody, and wave 6 stays the hardest.

**As built** (the agent's choices, for the author to confirm or change):

- The second groups were picked from hundreds of test runs. In wave 4 it is one herd and one Hunter, in waves 5 and 6 a herd and two Hunters. The Hunters of a group come some seconds after its herd.
- Doing nothing costs 10 people in wave 4 and 15 in waves 5 and 6. With lights alone nobody is lost with about 3 of 4 pairs of places in wave 4, and 1 of 4 in the others. With a siren that follows the attacks nobody is lost in about 17 of 20 runs of waves 4 and 6 and 18 of 20 of wave 5; a bad run costs the most in wave 6. A wave lasts about a minute and a half.
- The ways in blink for the six seconds before the group comes, and the text says "More are coming!".
- Wave 4 has a card for the second group. The hint for the wave after counts both groups.

## 23. What is still to come, and the siren: decisions of 2026-12-31

From the author's notes after playing the longer waves (playtest log, #327).

- **No word "later"** at the ways in.
- **During a wave** it stays visible what will still come, and from where.
- **The siren** works on every Hunter that hears it.

**As built** (the agent's choices, for the author to confirm or change):

- The siren was no slip in the code: a Hunter that had eaten, or whose patience had ended, was made to ignore it, and nothing showed that. It went against section 16, where a Hunter that hears the siren always runs. Now it leaves its meal and runs too, and then goes on to its way out. It still never goes for the town.
- Each way in shows the pictures and numbers of what has not come in yet, and counts down as creatures come in. The second group has its own row under a thin line, paler until its turn, then blinking for six seconds.
- The script runs of section 22 came out the same after this change.

## 24. The story and the diary: decisions of 2026-12-31

The author: "I want to focus more on the story. The hints should still be accessible for the player if needed, but not to be a central part. The story can begin on the start screen, then gradually revealed with the waves and chapters." And: "I don't want to copy it, but if you can think of something similar?" The author liked the story below ("i like it") and read the texts ([the diary, chapters 1 and 2](https://claude.ai/artifact/Fyi1yrKcanmBEJ1848iHEB)) before the build.

**The story: the town stands on the animals' road.**

1. **Arrival.** Twenty settlers land in a quiet valley and build where the old trails meet. Nobody asks who made the trails.
2. **Fear.** Animals come to the gates, more each time. The settlers take it for attacks, and add lights, sirens and walls.
3. **The dark.** The forest turns black, and they blame the planet. A newcomer who grew up with herds, and understands animals from how they walk and call, says that they only want to get past the town.
4. **The turn.** The herds carry the forest's seeds in their fur and walk through the valley every year. The town has blocked that walk, so the valley is dying. The giant, the oldest one, leads the walk, and no weapon stops it.
5. **The road opens.** The settlers put the weapons down and help the animals through. The valley turns green behind the herds.

Nobody reads minds in it, and no name or person comes from the novel. The valley darkens mainly because the road is blocked, so the planet has no will of its own.

**How it is told:**

- **A diary** by one of the settlers, who writes down clues without understanding them: the trails, the seeds they sweep up and burn, the herds that all want to go south.
- **Where:** its first page is the start screen; a short page comes before every wave, and one at the end of each chapter.
- **The hints** are behind one small button on the page, and all of them are in How to play.
- **Only words** for now; drawings may come with the detailed redesign.

**As built** (the agent's choices, for the author to confirm or change):

- The texts are in `scenes/diary.js`, the first page among them. The start screen shows no rules any more; the three lines are in How to play.
- The last line of a chapter's page depends on whether people were lost. Two lines are new since the author read the texts, because the old ones would not have been true: "There are names on the wall now." (the first losses come in chapter 2) and "There are no new names on the wall." (nobody was lost in chapter 2, but somebody before).
- The end of the last chapter comes between its last report and the result. That chapter is still saved only with the result (section 20), so its page says so.
- **Got it** on a hint goes on to the wave, not back to the page.
- When the town is lost, the game over screen says "The next page is empty." before the wave it was lost in.
- Waves 5 and 6 had no hint at first, because nothing new came in them; since then wave 5 has the barricade (section 29) and wave 6 the Guardian (section 31). A run with **Start at wave** shows the pages too.
- The darkness in the texts follows the looks of these six waves. When the looks are spread over more chapters, the texts of waves 4 to 6 have to be read again (done for chapter 3, section 30).

## 25. Messages at the start of a game: 2026-12-31

From the author's note after the diary (playtest log, #329). Section 28 has replaced the **Welcome back** card. The agent's choices, for the author to confirm or change:

- **Whoever has played all the chapters** saw "The town still stands", the words of a won game, right after pressing Start, and then a second question. Now it is **Welcome back**, with **Play from the beginning** and **Play chapter 2 again**. It says at once what a new result replaces, so nothing more is asked.
- **Whoever stopped between chapters** reads which chapter is next and how many people the town has. Going back to an earlier chapter still asked first, until section 28.
- **Start at wave** chose wave 1 even when nothing was chosen, so picking 1 changed nothing. Now it is **Off** until a wave is picked, and 1 starts a test run at wave 1. The setting starts again at **Off** on every device (its name in the saved data changed).

## 26. Offers and harm: decisions of 2026-12-31

Step 5 of the plan, part 1 of 2. The author approved it with "plan 5 is ok, go ahead":

- **The offer.** After a wave's report the settlers may build one of two things: a strong one that harms the valley, marked with a dark leaf, or a weaker one that harms nothing. The diary's next page mentions the pick.
- **Harm, not anger.** The planet has no will (section 24). Harm makes the valley darker and the Hunters hungrier, so more of them come. The preview shows them like all others.
- **How many more.** At most one extra Hunter in a wave of chapter 1 and two in a wave of chapter 2. A gentle game gets darker too, but less, so a few of the diary's pages have a second version.
- **The turret** stands at a gate and kills what attacks it. What it kills adds harm too.
- **Part 1** has the choice, the harm, saving, and four offers. Harmful: a turret at a gate; a hunting party, which takes one Hunter out of the next wave. Harmless: one more blast of the siren in every wave; one more move in the next wave.
- **Part 2**, a pull request of its own: burning a forest, an electric gate, planting a meadow, mending the gates.

**As built** (the agent's choices, for the author to confirm or change):

- The offer comes right before the diary's page of the wave that it helps in, from wave 2 on. So it also comes at the start of chapter 2, and again when a chapter is played again. The pairs are fixed (since section 27 in another order).
- **A pick helps at once and harms from the wave after.** A harmful pick counts one, each creature shot by a turret a quarter. Each whole one brings a Hunter, up to the limit. Harm never goes away in these two chapters.
- **Which Hunter comes or stays away** was picked by test runs with a player who only chases with the siren, because one Hunter more can make a wave easier, depending on where it comes from. The tables are in `tuning.js` (`OFFERS`). With the offers of part 1 that player lost about as many people with only harmful picks as with only harmless ones (since part 2 no longer, see section 27). The hardest mix in those runs was hunting parties without any turret, in wave 6.
- **The turret** aims for a few seconds at what damages its gate, then shoots: a Hunter first, or else one Grazer of a herd. It aims at the gate, not at one creature, so whoever is there when it is ready is shot. Before that the gate still loses strength. It is silent once its gate is broken. (Which gate: section 27.)
- **Before a wave**, the line about the wave after it ("Then many Hunters.") counts what the pick just made will bring.
- **How dark it is** depends on the share of harmful picks among all so far, and what turrets have killed counts too. Each pick shows from the wave after it, and the last one in the last report. With none the valley still loses some of its green, and the frame's animal gets wary but not furious. The town grows the same in both.
- The two pages with a second version are Day 58 and Day 77. New lines tell what was picked and that the gun has fired. The author has not read these texts yet.
- **Saving.** The picks and the shots are saved with the chapter. A chapter that is played again forgets what was picked in it and after it. Games saved before this have no picks, and go on as gentle ones.
- **Start at wave** begins without any earlier picks, so with a gentle valley.

## 27. Four more offers: decisions of 2026-12-31

Step 5 of the plan, part 2 of 2. The author, of the plan and its three questions: "all yes, go ahead".

- **Burn a forest (harmful).** One forest turns to black stumps for good. It no longer blocks light and no longer hides herds from Hunters. It does not grow back in these chapters; it can turn green again in the bright ending.
- **An electric gate (harmful).** What attacks that gate gets a shock and runs away. It kills nothing, and it needs time to charge again.
- **Plant a meadow.** A new meadow far from the town, one more reason for herds to stay away.
- **Mend the gates.** Both gates are whole again before the next wave.
- **When:** fixed pairs, in place of those of section 26. Wave 2: hunting party or one more move. Wave 3: turret or one more blast. Wave 4: burn a forest or plant a meadow. Wave 5: electric gate or mend the gates. Wave 6: hunting party or one more move. So there is one turret, and the electric gate is the other gate.
- **Where:** the game picks the forest and the meadow's place, and the card shows the place on a small map. The player choosing it could come later.

**As built** (the agent's choices, for the author to confirm or change):

- **The turret now stands at the left gate** and the electric gate is the upper one. In test runs waves 3 and 4 are mostly attacked at the left gate, and waves 5 and 6 at the upper one, so each helps right after it is chosen.
- **The forest** that burns is the one on the left above the river; **the new meadow** lies on the path in the middle, just above the river. Of all four forests only this one changed much in test runs: with it gone the siren-chasing player lost nobody in wave 4, and a few more people in waves 5 and 6. The meadow helps a little in waves 4 and 5.
- **The electric gate** gives a shock at the first touch, to one creature or herd, which runs from it as from the siren, a herd even past the Hunter behind it. Lightning by its head shows why (a fourth sign, section 16). Then it charges for 15 seconds, and meanwhile it is an ordinary gate. Lightning between its posts shows that it is ready, and grows back while it charges. It is dead once the gate is broken.
- **Mended gates** says how much is left of the weaker gate, so nobody mends gates without damage by mistake.
- **The land itself changes** (`sim/offers.js`, `land`): the picks are saved, and the map is made from them, so a chapter that is played again has its forest back.
- When the people have burned a forest, Day 58 says so in its first line. The author has not read the new lines yet.
- Games saved between the two parts go on with what they had picked, but with one turret at most, now at the left gate.
- The line about the second horn (section 26) has new words, because the electric gate's line is close to the old ones.
- **Balance, open for the author:** with only harmful picks the siren-chasing player now loses almost nobody in any wave, in spite of the extra Hunters. With only harmless ones it loses up to three people in wave 3 and up to five in wave 6. So in these two chapters the price of the strong picks is mostly the dark valley.

## 28. Menus that go both ways: decisions of 2027-01-01

From the author's note on the messages at the start (playtest log, #331), a sketch of the menus and the answer "yes, go ahead". It replaces the **Welcome back** card of section 25.

- **Everything is on the start screen.** With a saved game it offers **Continue** (which chapter, how many people), **New game** and **Choose a chapter** at once, and a tap goes straight to the game. Nothing about the choice of a game lies over the map any more.
- **No diary text on the start screen while a game is saved:** the author could not tell whether it belonged to the saved game or to a new one. Without a saved game the first page and **Start** stay there.
- **New game** opens the diary's first page with **Start**. What happens to the saved game is said on that page, so there is no extra question.
- **Pause leads to the start screen,** not out of the game, and so do **Stop here** after a chapter and the result.
- **Leaving in the middle of a chapter** asks first: the chapter will start from its first wave again.
- **Only the start screen closes the game,** with **Leave the game**.
- **The arrow at the top left and the phone's back button** go one step back: from a wave to pause, from pause to the start screen, and from there out of the game.
- **Only Wildward changes now.** The same navigation for all games is the next step, with a plan of its own. (Done the same day: `../README.md` 3.)

**As built** (the agent's choices, for the author to confirm or change):

- **No, stay here** is the answer that goes back to the pause, not "Back", because the arrow on that question goes on to the start screen. So pressing back again and again always leads out of the game.
- The question comes only if something would be lost: not before the first wave of a chapter, and not once the chapter is saved.
- The pause screen says which chapter and wave it is. **Start chapter 2 again** stands in place of Restart, and on the game-over screen in place of Play again.
- **Choose a chapter** says what happens to the saved game on its own screen, so a finished chapter asks nothing more either.
- **Choose a chapter** has the newest chapter first.
- On a device that cannot save, the question says that the game will be lost.
- When all chapters have been played, there is no Continue, and after a won game the main button is **Start screen**.
- A run with **Start at wave** has only **Start** and **Restart**, as if nothing were saved, and never asks.
- The engine draws the menu and takes the steps back (`../engine/README.md`, The game's menu and One step back); `scenes/menu.js` says what is offered.

## 29. The barricade: decisions of 2027-01-01

Step 6 of the plan, part 1 of 2. The author, of the plan, its four questions and a sketch of the tools in one row: "yes all".

- **From wave 5.** Before the wave you place it open. During the wave you tap it and it closes.
- **Where:** only on the three bridges and at the mouths of the two dead ends. So it can never shut a way in, and there are five places to tap.
- **How long:** about 20 seconds, then it opens again. This replaces "for the rest of the wave" (section 5): in rough test runs one bridge that was closed from the start could save everybody without any other tool.
- **Herds and Hunters that meet it** look for another way.
- **After you have used it,** it comes back two waves later.
- **The dead ends:** a light may stand inside one. A herd walks in, you close the barricade behind it, and it is safe from the Hunters for that time.
- **All tools in one row** of buttons, so that the map stays as wide as it is: the picture above the name, short words, and two lines for the text above them. The author asked whether a second row makes the map narrower; it would.
- **Part 2**, a pull request of its own after the author has played this one: chapter 3, "Fire", waves 7 to 9, with the trap in wave 7 and a second siren with its own three blasts in wave 8. The trap holds the first animal that steps in until the wave ends, and the cries of a caught Grazer draw Hunters. The author reads the new diary pages before they are built.

**As built** (the agent's choices, for the author to confirm or change):

- **It takes one second to close,** and until then creatures still pass. A ring round it then shows how much of its 20 seconds is left.
- **A creature finds out when it comes to the barricade,** not before. So a Hunter that is on its way loses time: it walks up to it and turns round. Then it knows until the barricade opens.
- **What is shut in a dead end** waits at the barricade or stays at its light, and its patience runs on. A Hunter can be shut in too. The line under the map says once who is inside, when it has closed.
- **A Hunter that cannot reach the herd it follows** gives it up, and if it sees no other, it goes for the town. A herd between the barricade and a Hunter stays where it is; from the siren alone it runs, past it if that is the only way.
- **Sound goes through it:** the siren works on both sides, and a herd still fears a Hunter it sees behind it.
- **Once it has opened it is gone** and its button says in which wave it comes back. It says only "Used" when that wave is not in the game yet. One that was not used stays where it stands. Moving it during a wave costs a move, as for every tool, and a closed one cannot be moved.
- A chapter that starts, also again, gives it back.
- **A light may stand in a dead end from wave 1,** not only once there is a barricade.
- **A tap means the nearest place,** because a dead end, its mouth and the next junction lie close together.
- The buttons' short words moved "tap to switch it off" into the line above them. On a phone on its side there are up to four tools in a row.
- **Balance, from test runs** of waves 5 and 6 with harmless offers and two lights that are never touched. In wave 6 the town loses 10 to 11 people without the barricade; one well timed on the right bridge, after 24 seconds, brings that to 3, and a badly timed one changes nothing or costs up to 2 more. In wave 5 it saves about one person at best, out of 3, and at a bad moment costs 2 to 3 more. A dead end without a light in it changes nothing. A player who chases every attack with the siren lost nobody in these runs with or without it, so they say nothing about that way of playing.

## 30. Chapter 3, "Fire": decisions of 2027-01-01

Step 6 of the plan, part 2 of 2. The plan itself was approved together with the barricade (section 29). The author got the diary's pages to read ([the diary, chapter 3](https://claude.ai/artifact/Cfg61PHb4aTK8yrSGH7tWa)), named the newcomer and said "go ahead".

- **Three more waves,** 7 to 9, each with two groups. Wave 9 uses everything, also the Burrowers of step 8 (section 32).
- **The trap comes in wave 7.** It holds the first animal that steps in until the wave ends, and then lets it go. Of a herd it takes one Grazer, whose cries draw Hunters. Used, it comes back two waves later (section 5).
- **The second siren comes in wave 8,** as a tool of its own with its own three blasts.
- **The newcomer is called Sam Strong,** short for Samuel, a man. He arrives in the diary before wave 7. What the animals feel, and how Sam looks, come in step 9.

**As built** (the agent's choices, for the author to confirm or change):

- **The trap stands on a junction** and closes by itself on the first animal that steps in, whatever that animal was doing. Until then it can be moved like every tool; a full one cannot. One that caught nothing stays where it is for the next wave.
- **A caught Hunter does no harm in that wave** and does not keep the wave from ending. A herd walks on without the Grazer it lost. The report says so.
- **The cries** carry a little farther than a siren, and rock stops them. A Hunter that sees no herd and follows no trail comes, also from a gate that it attacks, with the yellow ! by its head; one that has eaten, is out of patience or runs from a siren doesn't. It sniffs beside the trap for about 8 seconds, gets nothing to eat, goes on, and no longer listens. So a trap with a Grazer in it costs each Hunter nearby some time and sometimes brings it to a better place; a badly placed one brings it to the town's side.
- **The second siren** is called Siren 2. An offer's extra blast is for the first one only.
- **Two words on the buttons changed:** "Not placed" is now "To place", because six buttons stand in a row on a phone. With six the letters are a little smaller.
- **No new offers** come before waves 7 to 9; what was picked before keeps working, and harm still brings more Hunters, up to three in a wave.
- **The looks are spread** over nine waves: the darkest one is now wave 9, and waves 5 and 6 are a little lighter than before. The diary's pages for waves 4 to 6 were read again beside the new pictures and still fit.
- **Wave 9 had no hint,** because nothing new came in it; since section 32 it has one, for the Burrowers.
- **Balance, from test runs** with harmless picks and 17 pairs of places for the two lights, which are never touched: the town loses about 11, 16 and 15 people in waves 7, 8 and 9. With one siren that chases every attack about 3, 11 and 6; with two sirens 3, 4 and 4; with the trap and the barricade as well 2, 4 and 4. The best place for the trap alone saves 3 to 7 people on average, and a bad one nobody. With only harmful picks and untouched lights the town loses about 7, 14 and 2: in wave 9 the turret and the electric gate still do most of the work (the open question of section 27).
- **Best scores** of the game with six waves stay on the device and count beside the new ones.

## 31. The Guardian: decisions of 2027-01-01

Step 7 of the plan. The author read [the plan with three looks](https://claude.ai/artifact/P14gZyyFYfqL7FTUAgr9At), chose look A and answered "all yes, go ahead".

- **One Guardian from wave 6 on,** just above the middle bridge. Its place is always marked and is part of the map's own data. A new chapter starts with a healthy one.
- **A Hunter that enters** is beaten and runs off the map. Nobody dies, so it does no harm to the valley.
- **The fight hurts the Guardian.** A hurt one limps and its place is marked with a broken line; the next Hunter drives it aside and walks on. It needs one quiet wave to recover.
- **A herd that enters** runs away from it, as from a Hunter, and loses nobody.
- **A light in its place** gives a warning first: it growls, with a mark by its head. If the light still shines after a few seconds, it is enraged. The siren enrages it at once.
- **Enraged,** it leaves its place for about 20 seconds and attacks the nearest animal or gate. Then it goes home.
- **The barricade** doesn't stop it. **The trap** can catch it.
- **Wave 6 can be won without it.**
- **The look:** a horned bull with plates.
- **The diary** gets a new first paragraph before wave 6, with the hint "What lives by the middle bridge?".
- **New maps** become step 12 of the plan: first two or three prebuilt ones, later a generator. One game keeps one map, and a new game brings a new one. The author asked that this is not forgotten.

**As built** (the agent's choices, for the author to confirm or change):

- **Its place** is a circle round the junction above the middle bridge. Tools may stand on that junction, the trap too.
- **Light** annoys it when it reaches that junction, so a forest in between protects it. It growls for 6 seconds before it is enraged; a red arc round its place shows how close it is. With the light off it calms down as slowly as it got angry. When a light or a siren is put down before a wave, or held over a ring, the line under the map says if it reaches the Guardian. It growls only while it is at its place; a light that stays on enrages it again after it comes home.
- **A beaten Hunter** is gone for the rest of the wave. The Guardian also fights Hunters that are already leaving or running from a siren.
- **Driven aside,** it walks past a trap, lies beside the path until the wave ends and does nothing.
- **A herd** that met it goes round its place for the rest of that wave, if there is a way round.
- **One quiet wave** is a wave without a fight and without a shot from the turret.
- **Enraged,** it scatters each herd once. A Hunter it reaches is a fight like any other: the first is chased off, and the next one drives it aside and ends its rage. It rams a gate like a Hunter; if the gate breaks, 5 people are lost and it goes home. The electric gate and the turret end its rage, and the turret hurts it too. This counts as no harm.
- **The wave waits** until its rage is over. Once all other animals are gone, a light no longer annoys it.
- **Balance, from test runs** with harmless picks and 33 pairs of places for the two lights, which are never touched. People lost on average without and with the Guardian: wave 6 9 and 10, wave 7 11 and 8, wave 8 16 and 12, wave 9 15 and 15. With one siren that chases every attack, and lights switched off when it growls: wave 6 1 and 2, wave 7 3 and 0, wave 8 12 and 4, wave 9 6 and 10. Wave 6 can be won without using it.

## 32. The Burrowers: decisions of 2027-01-01

Step 8 of the plan. The author read [the plan with three looks](https://claude.ai/artifact/LtTpzhhe9AJ6UAjzhLZbY4) and answered "Go with look B. All yes".

- **Two Burrowers in wave 9,** one with each group, if the test runs agree that the wave can be won with lights and sirens alone. Otherwise one is taken away.
- **You always see it:** a mound of earth moves along the soft soil, with a line to where it is going. The preview shows it at its way in, the east edge.
- **At the north gate** it stops and digs, and its head comes out. The gate loses strength slowly. After a while it digs on under the town and leaves at the south edge.
- **Nobody is lost to it.** If the gate breaks, Hunters can walk in.
- **The siren** sends it back the way it came for a stretch, and then it tries again. A second blast sends it away for good.
- **Herds** run from the shaking ground. Hunters and the Guardian don't care.
- **Nothing else reaches it:** no light, barricade, trap, turret or electric gate.
- **The look:** a great worm with a ring of teeth.
- **The diary** gets a new first paragraph before wave 9, with the hint "What is under the soft soil?".

**As built** (the agent's choices, for the author to confirm or change):

- **Both Burrowers stay,** because the test runs win wave 9 with lights and two sirens alone. The first comes early in the first group, the second with the second group.
- **At the gate** it digs for about 14 seconds and is as hard on the gate as a Hunter: one that is left alone can break a whole gate. If the gate is already broken, it digs on without stopping.
- **A blast** drives it back for about 4 seconds. Once it has finished at the gate, the siren no longer changes it, because it is on its way out.
- **The shaking ground** reaches herds only a short way from the mound; the amber rings show how far. A herd that has just run from it needs a little more distance to calm down.
- **It stops a little in front of the gate,** so that the ring with the gate's strength doesn't cover its head.
- **Herds that hear a siren** still keep away from the ground that shakes beside them.
- **The Guardian** still minds a light while only Burrowers are left in the wave.
- **The turret** doesn't aim sooner because a Burrower is at its gate, and the electric gate keeps its charge.
- **The words:** the line under the map says when one starts, digs at the gate, turns back and gives up. The report says what each did.
- **Balance, from test runs** of wave 9 with harmless picks and 22 pairs of places for the two lights, which are switched off only when the Guardian growls. Of 20 people the town loses all with the lights alone, with and without the Burrowers. With one siren that chases every attack it loses 5 without them and 7 with them; with two sirens 5 and 7. A player who sounds two sirens at Hunters only and lets the Burrowers dig loses 13. With only harmful picks it loses 9 with the lights alone, nobody with a siren, and 13 if the siren leaves the Burrowers alone.

## 33. Sam and the feelings: decisions of 2027-01-02

Step 9 of the plan. The author read [the plan with three looks](https://claude.ai/artifact/69GmV9wjmaoK58jXR4tUK4) and answered "yes all, go with option B". It is built in two pull requests, so that each part can be played.

- **The story stays in the diary,** with Sam's picture and one sentence after a wave. There are no talking scenes.
- **The look:** a wanderer with a green hood, a red scarf and a pack on his back.

**Part 1, Sam, in chapter 3:**

- **His picture** stands on the diary's pages that speak of him.
- **On the map** he is a small figure beside the north gate from wave 7. Nothing attacks him, and the player can't move him yet; in chapter 5 he becomes a tool.
- **After each wave** the report ends with his picture and one sentence, by what happened in that wave. If several fit, he says the highest one:

| What happened | What Sam says |
|---|---|
| A turret shot an animal | "They were not angry when they came. They are now." |
| The siren sounded | "It hurts their ears. They didn't know where to run." |
| A Grazer was in the trap | "It called the others all night." |
| The Guardian was enraged | "The big one only wants to be left alone." |
| A herd rested at a light | "The herd by the light was calm. It only wanted to rest." |
| None of these | "They were not looking at us. They were looking past us." |

**Part 2, the feelings, in waves 10 and 11:**

- **Red waves** run out from the siren at each blast, and from the turret and the electric gate when they fire.
- **Each animal they reach glows red,** with a small mark of anger by its head, for about 15 seconds.
- **Fear and anger look different** from wave 10: a frightened animal has a yellow ring, and red is only for anger.
- **Anger has a price.** An angry animal that comes to a gate does more harm there, and an angry herd pushes against the gate even when nothing follows it. The siren still turns animals round, so it helps now and costs later.
- **Lights, the barricade and the trap** send out no red waves.
- **Three groups** come in each wave. Test runs must show that both waves can be won, and that few blasts at the right moment do better than many.
- **The diary** gets the pages of day 131 (wave 10, with the hint "What are the red waves?"), day 140 (wave 11) and day 146 (after wave 11, until step 10 replaces it), with the words of the plan.
- **Until step 10 is built,** the story stops after wave 11 (built: section 34).

**Part 1 as built** (the agent's choices, for the author to confirm or change):

- **He stands a few steps left of the north gate** and turns towards the nearest animal, also to a Burrower under the soil, and to the Guardian only while it is enraged. On the map his greens are lighter than in his picture, because the land of chapter 3 is dark.
- **Nothing touches him:** he only watches, and no animal notices him.
- **When a sentence counts:** a herd rested if it reached the lamp, however short it stayed, and left the map in the end. The siren counts if at least one animal heard it. A turret that hits the Guardian does not count as shooting an animal, because the Guardian was enraged before. The electric gate is not in the table, so Sam does not speak of it.
- **The diary's hints** show no picture of him, only the pages that name him.
- **A long report** now scrolls below the frame's corners on an upright phone; before, the plant covered its title.

**Part 2 as built** (the agent's choices, for the author to confirm or change):

- **Anger lasts 18 seconds,** not 15: a Hunter that the siren turned back needs about 14 to be at the gate again, and with 15 the price was almost never paid. An angry animal does three times its usual harm. So a whole angry herd that runs to a gate can break it alone.
- **The siren's red wave** goes as far as its sound, and rock stops it. The one from a turret or an electric gate starts at that gate and goes a little less far.
- **Burrowers** grow angry too, and glow through the ground. **The Guardian** does not: the siren enrages it, as before. Its ring is red while it growls or rages, and from wave 10 blue when it only chases a Hunter from its place.
- **A Hunter that hunts or attacks is blue** from wave 10, because it is only hungry. Yellow is for a herd that runs from a Hunter, the Guardian or a Burrower, and for a Hunter that the Guardian has beaten. What runs from the siren or a shock is red at once, because the same wave made it angry. Waves 1 to 9 keep the red ring for everything.
- **While an animal is angry,** its mark of anger stands for all its other marks. The line under the map says whom the siren's wave made angry, unless the blast also enraged the Guardian or turned a Burrower back, which is said instead.
- **The third group** comes about a minute after the start and brings one more move, like the second. Where three groups come from the same side, its label is smaller, so that it covers no junction. On a phone on its side, the label of the Burrowers stood outside the map, already in wave 9; now it is on it. There the label of the way in on the left has moved too, off the bridge.
- **The chapter** is called "Anger", as in the first draft of the five names.
- **Harm** brings up to three more Hunters in chapter 4, as in chapter 3; for now two. There are no new offers.
- **The land** of a gentle town gets a little darker in these two waves; a harmful one was at its darkest in wave 9 already.
- **Test runs,** with 24 people and 11 places for the lights, by a player that only switches lights and sounds the sirens:

| People lost on average | Lights alone | Siren only when a gate needs it | Siren at every Hunter it reaches | The same, without anger |
|---|---|---|---|---|
| Wave 10, harmless picks | 11 | 0, with 1 blast | 11, with 6 | 1 |
| Wave 10, harmful picks | 10 | 0, with 2 | 17, with 5 | 0 |
| Wave 11, harmless picks | 13 | 2, with 4 | 9, with 6 | 2 |
| Wave 11, harmful picks | 8 | 1, with 3 | 13, with 5 | 11 |

- **A finished chapter 4 is saved as finished** after wave 11. Section 34 says what happens to such a saved game.

## 34. The giant and the turn: decisions of 2027-01-02

Step 10 of the plan. The author read [the plan with three looks](https://claude.ai/artifact/XGnUaVVBvqW2tiGYuGZuZZ) and, told that this means look A and all suggestions, answered "go ahead".

- **The look:** A, a walking hill with a forest on its back. It carries the seeds, and in wave 15 the land will bloom behind it.
- **Wave 12** has three groups, all animals and all tools. Before it, a large shadow with a question mark lies at the way in at the top.
- **The giant comes behind the third group,** walks slowly over the middle bridge to the gate beside Sam, and everything runs from it: herds, Hunters and the Guardian.
- **Nothing stops it.** It breaks a barricade or a trap in its way, lights don't draw it, turrets don't hurt it, and the siren only makes it angry and faster. At the gate it needs one push. So the turn always comes, however well the player plays.
- **The button "Put the weapons down"** appears when the first gate breaks, by the giant or by others, in the place of the large button. The game goes on meanwhile, and people are lost.
- **Pressed:** lamps, sirens and turrets go dark one after another, and a pale blue wave runs out from the town. Each animal it reaches stops, loses its anger and walks to the nearest way out. The giant lowers its head to Sam and goes back up the valley. Nobody is lost after that. The land stays dark until chapter 5.
- **Not pressed:** when five people or fewer are left, they leave in the ship. One page of the diary stands over a black valley, with one button, **Go back to that night**, which returns to the moment when the other button appeared, with the people who were there. It saves no score.
- **A game that had finished chapter 4** after wave 11 gets that chapter again from wave 10, with the people it started it with.
- **The words** of day 152 (wave 12, with the hint "What is coming?"), day 153 (the end of chapter 4, in place of day 146), the dark ending, and Sam's "Did you see? It only wanted to get past." are those of the plan.
- **One pull request,** because wave 12 makes no sense without its button.

**As built** (the agent's choices, for the author to confirm or change):

- **The giant** comes 74 seconds after the start and needs about 40 seconds to the gate. There it leans on the gate for 2 seconds, and then the town loses one person every 2 seconds. A gate that others have broken before does not stop it from coming.
- **The Guardian** runs to the dead end in the east and is back in the next wave. One that a Hunter has driven aside stays where it lies. Burrowers, under the ground, don't mind the giant. A herd that it drives to a gate pushes against that. What sat in a trap that it breaks is free, but not seen again.
- **If the button is pressed before the giant has come,** nothing else comes any more, only the giant, at once and in peace: it breaks nothing, bows and goes.
- **The button can be pressed a second after it appears** (a second of the wave), because it takes the place of "Move a tool", and a tap meant for that could not be taken back. Until it is pressed, the line under the map is Sam's and tells no other news, all tools still work, and a tool can still be moved by dragging.
- **The five people:** a town that has very few when the button appears leaves only once half of those are gone, so there is always time to press it. If the loss that breaks the gate would take the last ones, one person is still there.
- **Going back** plays the wave again from its start with the same calls, unseen and in a moment, so everything stands exactly where it stood.
- **Sam** says his sentence of the turn after wave 12 whatever else happened in it. The report lists the giant first.
- **How to play** has a line about wave 12 that names neither the giant nor the turn. The key shows the giant only while it is on the map.
- **New lines the author has not read:** the hint's three lines, "It is quiet.", "something very big" (only for a screen reader), the line in How to play, "The ground shakes. Something very big is on the trail.", "The giant walked over the barricade." (or the trap), "The Guardian runs from the giant.", and the giant's line in the report.
- **Harm** brings up to two more Hunters in this wave. There is no new offer.
- **Test runs,** with 24 people and 11 places for the lights, by a player that only switches lights and sounds the sirens: with lights alone the first gate breaks after about 33 seconds. Who sounds the siren only when a gate is nearly broken holds out for about 94 seconds, in 8 of 11 runs until the giant itself breaks the gate, and has lost 1 or 2 people by then. Who sounds it at every Hunter loses the gate after about 51 seconds.
- **The best score** counts the people left after wave 12.
